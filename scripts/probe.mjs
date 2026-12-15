#!/usr/bin/env node
/**
 * probe.mjs — Pure-user multi-page, multi-viewport website crawler & UX telemetry extractor.
 * Usage: node probe.mjs <url> [--max-pages 6] [--out .uxprobe] [--wait 600]
 */
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : fallback;
};

const targetUrl = args.find((a, i) => !a.startsWith('--') && !['--max-pages', '--out', '--wait'].includes(args[i - 1]));
if (!targetUrl || !/^https?:\/\//i.test(targetUrl)) {
  console.error('Usage: node probe.mjs <https://example.com> [--max-pages 6] [--out .uxprobe] [--wait 600]');
  process.exit(2);
}

const maxPages = Math.max(1, Math.min(20, Number(flag('max-pages', '6')) || 6));
const outDir = resolve(flag('out', '.uxprobe'));
const screensDir = join(outDir, 'screens');
const waitMs = Number(flag('wait', '600')) || 600;

async function loadPlaywright() {
  const roots = [process.cwd(), join(HERE, '..')];
  try {
    const g = execSync('npm root -g', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    if (g) roots.push(dirname(g));
  } catch {}
  for (const pkg of ['playwright', 'playwright-core']) {
    try { return await import(pkg); } catch {}
    for (const root of roots) {
      try { return createRequire(join(root, 'package.json'))(pkg); } catch {}
    }
  }
  console.error('Playwright is required. Run: npm install -D playwright-core (or playwright)');
  process.exit(1);
}

const CHROMES = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter((p) => p && existsSync(p));

const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900, isMobile: false },
  { name: 'mobile', width: 390, height: 844, isMobile: true },
];

const slugify = (urlStr) => {
  const u = new URL(urlStr);
  const clean = (u.pathname + u.search).replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '');
  return clean || 'home';
};

const PRIORITY_PATHS = /pricing|plans|signup|sign-up|register|login|contact|demo|features|product|about|docs/i;

function pickNextUrls(discovered, visited, origin, limit) {
  const candidates = [...discovered]
    .filter((u) => {
      try {
        const parsed = new URL(u);
        return parsed.origin === origin && !visited.has(parsed.origin + parsed.pathname);
      } catch { return false; }
    })
    .sort((a, b) => (PRIORITY_PATHS.test(b) ? 1 : 0) - (PRIORITY_PATHS.test(a) ? 1 : 0));
  return candidates.slice(0, limit);
}

const { chromium } = await loadPlaywright();
mkdirSync(screensDir, { recursive: true });

const browser = await chromium.launch(CHROMES[0] ? { executablePath: CHROMES[0], headless: true } : { headless: true });

const rootOrigin = new URL(targetUrl).origin;
const queue = [targetUrl];
const visited = new Set();
const pagesData = [];

try {
  while (queue.length > 0 && pagesData.length < maxPages) {
    const currentUrl = queue.shift();
    const parsed = new URL(currentUrl);
    const canonical = parsed.origin + parsed.pathname;
    if (visited.has(canonical)) continue;
    visited.add(canonical);

    const slug = slugify(currentUrl);
    const pageRecord = {
      url: currentUrl,
      path: parsed.pathname || '/',
      slug,
      viewports: {},
      discoveredLinks: [],
    };

    for (const vp of VIEWPORTS) {
      const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: vp.isMobile });
      const page = await context.newPage();

      const consoleErrors = [];
      const pageErrors = [];
      const failedRequests = [];

      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text().slice(0, 240));
      });
      page.on('pageerror', (err) => pageErrors.push(err.message.slice(0, 240)));
      page.on('response', (res) => {
        if (res.status() >= 400) failedRequests.push({ url: res.url(), status: res.status() });
      });

      const start = Date.now();
      let status = 0;
      try {
        const resp = await page.goto(currentUrl, { waitUntil: 'networkidle', timeout: 25000 });
        status = resp ? resp.status() : 0;
      } catch {
        try {
          const resp = await page.goto(currentUrl, { waitUntil: 'domcontentloaded', timeout: 15000 });
          status = resp ? resp.status() : 0;
        } catch (err) {
          pageErrors.push(`Navigation failed: ${err.message}`);
        }
      }

      await page.evaluate(() => document.fonts?.ready).catch(() => {});
      await page.waitForTimeout(waitMs);
      const loadTimeMs = Date.now() - start;

      const screenFile = `${slug}-${vp.name}.png`;
      await page.screenshot({ path: join(screensDir, screenFile), fullPage: false }).catch(() => {});

      const telemetry = await page.evaluate((isMobile) => {
        const vis = (el) => {
          const s = getComputedStyle(el);
          const r = el.getBoundingClientRect();
          return s.display !== 'none' && s.visibility !== 'hidden' && parseFloat(s.opacity) > 0 && r.width > 0 && r.height > 0;
        };

        const pinPct = (el) => {
          const r = el.getBoundingClientRect();
          const cx = r.left + r.width / 2;
          const cy = r.top + r.height / 2;
          if (cy < 0 || cy > window.innerHeight || cx < 0 || cx > window.innerWidth) return null;
          return {
            xPct: Math.max(3, Math.min(97, Math.round((cx / window.innerWidth) * 100))),
            yPct: Math.max(3, Math.min(97, Math.round((cy / window.innerHeight) * 100))),
          };
        };

        const relLum = (rgbStr) => {
          const m = rgbStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
          if (!m) return null;
          const [r, g, b] = [m[1], m[2], m[3]].map((v) => {
            const c = Number(v) / 255;
            return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
          });
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };

        const contrastRatio = (fg, bg) => {
          const l1 = relLum(fg);
          const l2 = relLum(bg);
          if (l1 === null || l2 === null) return null;
          return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
        };

        const h1 = document.querySelector('h1');
        const h1Text = h1 ? h1.innerText.trim().slice(0, 140) : null;
        const horizontalOverflow = document.documentElement.scrollWidth > window.innerWidth + 2;

        // Above-the-fold CTAs
        const interactives = [...document.querySelectorAll('a, button, input[type="submit"], [role="button"]')].filter(vis);
        const aboveFoldCtas = interactives.filter((el) => {
          const r = el.getBoundingClientRect();
          return r.top >= 0 && r.bottom <= window.innerHeight;
        });

        // Mobile tap targets < 44x44
        const smallTapTargets = isMobile
          ? interactives
              .map((el) => {
                const r = el.getBoundingClientRect();
                const pin = pinPct(el);
                return { text: (el.innerText || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 40), w: Math.round(r.width), h: Math.round(r.height), ...(pin || {}) };
              })
              .filter((t) => (t.w < 44 || t.h < 44) && t.w > 0 && t.h > 0)
              .slice(0, 15)
          : [];

        // Top nav links
        const navEl = document.querySelector('header nav, nav');
        const navPin = navEl ? pinPct(navEl) : null;
        const navLinks = [...document.querySelectorAll('header nav a, nav a')].filter(vis).length;

        // Forms & unlabelled inputs
        const inputs = [...document.querySelectorAll('input:not([type="hidden"]), select, textarea')].filter(vis);
        const unlabelledEls = inputs.filter((el) => {
          const id = el.id;
          const hasFor = id && document.querySelector(`label[for="${CSS.escape(id)}"]`);
          const wrapped = el.closest('label');
          const aria = el.getAttribute('aria-label') || el.getAttribute('aria-labelledby');
          return !hasFor && !wrapped && !aria;
        });
        const unlabelledInputs = unlabelledEls.length;
        const unlabelledPin = unlabelledEls[0] ? pinPct(unlabelledEls[0]) : null;

        // Images: broken or missing alt
        const imgs = [...document.querySelectorAll('img')];
        const brokenImages = imgs.filter((img) => img.complete && img.naturalWidth === 0).map((img) => img.src).slice(0, 10);
        const missingAlt = imgs.filter((img) => !img.hasAttribute('alt')).length;

        // Heading hierarchy skips
        const headings = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(vis).map((h) => Number(h.tagName[1]));
        let headingSkips = 0;
        for (let i = 1; i < headings.length; i++) {
          if (headings[i] - headings[i - 1] > 1) headingSkips++;
        }

        // Small text (<12px) & low contrast samples
        let smallTextCount = 0;
        const lowContrastSamples = [];
        for (const el of document.querySelectorAll('p, span, a, button, li, label')) {
          if (!vis(el) || !el.innerText.trim()) continue;
          const cs = getComputedStyle(el);
          if (parseFloat(cs.fontSize) < 12) smallTextCount++;
          if (lowContrastSamples.length < 8 && cs.backgroundColor && !cs.backgroundColor.endsWith(', 0)')) {
            const ratio = contrastRatio(cs.color, cs.backgroundColor);
            if (ratio !== null && ratio < 4.5) {
              const pin = pinPct(el);
              lowContrastSamples.push({
                text: el.innerText.trim().slice(0, 40),
                ratio: Number(ratio.toFixed(2)),
                ...(pin || {}),
              });
            }
          }
        }

        const wordCount = (document.body?.innerText || '').trim().split(/\s+/).filter(Boolean).length;
        const links = [...document.querySelectorAll('a[href]')].map((a) => a.href).filter((h) => h.startsWith('http'));

        return {
          title: document.title || '',
          h1Text,
          wordCount,
          horizontalOverflow,
          aboveFoldCtaCount: aboveFoldCtas.length,
          navLinks,
          navPin,
          inputCount: inputs.length,
          unlabelledInputs,
          unlabelledPin,
          brokenImages,
          missingAlt,
          headingSkips,
          smallTextCount,
          lowContrastSamples,
          smallTapTargets,
          links: [...new Set(links)],
        };
      }, vp.isMobile);

      if (vp.name === 'desktop') {
        pageRecord.discoveredLinks = telemetry.links;
        for (const nextUrl of pickNextUrls(telemetry.links, visited, rootOrigin, maxPages - pagesData.length)) {
          if (!queue.includes(nextUrl)) queue.push(nextUrl);
        }
      }
      delete telemetry.links;

      pageRecord.viewports[vp.name] = {
        status,
        loadTimeMs,
        screenshot: `screens/${screenFile}`,
        consoleErrors,
        pageErrors,
        failedRequests: failedRequests.slice(0, 15),
        ...telemetry,
      };

      await context.close();
    }

    pagesData.push(pageRecord);
    console.log(`Probed ${pageRecord.path} (${pagesData.length}/${maxPages})`);
  }
} finally {
  await browser.close();
}

const probeResult = {
  targetUrl,
  probedAt: new Date().toISOString(),
  pagesProbed: pagesData.length,
  pages: pagesData,
};

writeFileSync(join(outDir, 'probe.json'), JSON.stringify(probeResult, null, 2));
console.log(`Saved ${join(outDir, 'probe.json')}`);
