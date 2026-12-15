#!/usr/bin/env node
/**
 * compare.mjs — Multi-site competitive UX & conversion-readiness benchmark.
 * Usage:
 *   node scripts/compare.mjs <url1> <url2> [url3 ...] [--topic "Roofing in Austin"] [--max-pages 3]
 *   node scripts/compare.mjs --from-dir .uxprobe/compare --topic "Roofing in Austin"
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);

const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : fallback;
};

const topic = flag('topic', 'Competitive Website Benchmark');
const maxPages = flag('max-pages', '3');
const fromDir = flag('from-dir', null);
const outDir = resolve(flag('out', '.'));
const compareRoot = resolve(fromDir || '.uxprobe/compare');

const urls = args.filter((a, i) => !a.startsWith('--') && !['--topic', '--max-pages', '--from-dir', '--out'].includes(args[i - 1]));

if (!fromDir && urls.length < 2) {
  console.error('Usage: node compare.mjs <url1> <url2> [...] [--topic "..."] [--max-pages 3]');
  process.exit(2);
}

const slugifyHost = (u) => {
  try {
    return new URL(u).hostname.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '');
  } catch {
    return 'site';
  }
};

mkdirSync(compareRoot, { recursive: true });

if (!fromDir) {
  for (const url of urls) {
    const siteDir = join(compareRoot, slugifyHost(url));
    mkdirSync(siteDir, { recursive: true });
    console.log(`\n=== Probing ${url} ===`);
    execFileSync(process.execPath, [join(HERE, 'probe.mjs'), url, '--max-pages', maxPages, '--out', siteDir], { stdio: 'inherit' });
    execFileSync(process.execPath, [join(HERE, 'diagnose.mjs'), '--dir', siteDir], { stdio: 'inherit' });
  }
}

const siteDirs = readdirSync(compareRoot, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => join(compareRoot, d.name))
  .filter((d) => existsSync(join(d, 'probe.json')) && existsSync(join(d, 'diagnosis.json')));

if (siteDirs.length === 0) {
  console.error(`No probed sites found in ${compareRoot}`);
  process.exit(2);
}

const summaries = siteDirs.map((sDir) => {
  const probe = JSON.parse(readFileSync(join(sDir, 'probe.json'), 'utf8'));
  const diag = JSON.parse(readFileSync(join(sDir, 'diagnosis.json'), 'utf8'));
  const home = probe.pages[0] || {};
  const desk = home.viewports?.desktop || {};
  const mob = home.viewports?.mobile || {};

  let deskShot = '';
  if (desk.screenshot && existsSync(join(sDir, desk.screenshot))) {
    deskShot = `data:image/png;base64,${readFileSync(join(sDir, desk.screenshot)).toString('base64')}`;
  }

  const strengths = [];
  if (desk.h1Text) strengths.push(`Clear H1 ("${desk.h1Text.slice(0, 60)}")`);
  if ((desk.aboveFoldCtaCount || 0) > 0) strengths.push(`${desk.aboveFoldCtaCount} CTA(s) visible above fold`);
  if (!mob.horizontalOverflow) strengths.push('Clean mobile fit (no horizontal scroll)');
  if ((desk.navLinks || 0) <= 7 && (desk.navLinks || 0) > 0) strengths.push(`Focused navigation (${desk.navLinks} links)`);

  const topIssues = diag.findings.slice(0, 4).map((f) => `[${f.severity}] ${f.title}`);

  return {
    url: probe.targetUrl,
    score: diag.usabilityScore,
    counts: diag.counts,
    pagesProbed: probe.pagesProbed,
    h1: desk.h1Text || '(Missing H1)',
    navLinks: desk.navLinks ?? 0,
    aboveFoldCtas: desk.aboveFoldCtaCount ?? 0,
    loadMs: desk.loadTimeMs ?? 0,
    strengths,
    topIssues,
    deskShot,
  };
});

summaries.sort((a, b) => b.score - a.score);

const md = [
  `# Market & UX Benchmark — ${topic}`,
  '',
  `Compared **${summaries.length} live websites** across desktop (\`1440×900\`) and mobile (\`390×844\`).`,
  '',
  '| Rank | Website | Usability Score | Blockers (P0) | Friction (P1) | Above-Fold CTAs | Nav Links |',
  '| --- | --- | --- | --- | --- | --- | --- |',
  ...summaries.map((s, idx) => `| #${idx + 1} | ${s.url} | **${s.score}/100** | ${s.counts.P0} | ${s.counts.P1} | ${s.aboveFoldCtas} | ${s.navLinks} |`),
  '',
];

summaries.forEach((s, idx) => {
  md.push(
    `## #${idx + 1} — ${s.url} (${s.score}/100)`,
    `- **Hero H1:** ${s.h1}`,
    `- **Why it works:** ${s.strengths.length ? s.strengths.join(' · ') : 'No standout UX strengths detected'}`,
    `- **Where users struggle:** ${s.topIssues.length ? s.topIssues.join(' · ') : 'No mechanical friction detected'}`,
    ''
  );
});

const mdPath = join(outDir, 'MARKET-BENCHMARK.md');
writeFileSync(mdPath, md.join('\n'));

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Market UX Benchmark — ${esc(topic)}</title>
<style>
  :root { --bg: #f6f6f4; --surface: #fff; --ink: #161615; --muted: #5f5f5a; --line: rgba(22,22,21,0.1); }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--bg); color: var(--ink); font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; line-height: 1.5; }
  .wrap { max-width: 1200px; margin: 0 auto; padding: 32px 24px 64px; }
  header { border-bottom: 1px solid var(--line); padding-bottom: 20px; margin-bottom: 24px; }
  h1 { margin: 0 0 6px; font-size: 28px; font-weight: 600; }
  .meta { color: var(--muted); font-size: 14px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap: 20px; }
  .card { background: var(--surface); border: 1px solid var(--line); border-radius: 12px; padding: 18px; display: flex; flex-direction: column; gap: 10px; }
  .top { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; }
  .rank { font-size: 13px; font-weight: 600; color: var(--muted); }
  .score { font-size: 24px; font-weight: 600; font-variant-numeric: tabular-nums; }
  .shot { width: 100%; height: 190px; object-fit: cover; object-position: top; border-radius: 8px; border: 1px solid var(--line); background: #eee; }
  .url { font-weight: 600; font-size: 15px; word-break: break-all; }
  .good { background: #f0fdf4; border-left: 3px solid #15803d; padding: 8px 10px; font-size: 13px; border-radius: 4px; }
  .bad { background: #fef2f2; border-left: 3px solid #b91c1c; padding: 8px 10px; font-size: 13px; border-radius: 4px; }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <h1>Market &amp; UX Benchmark: ${esc(topic)}</h1>
    <div class="meta">${summaries.length} live websites compared across desktop &amp; mobile</div>
  </header>
  <div class="grid">
    ${summaries.map((s, idx) => `
      <article class="card">
        <div class="top">
          <span class="rank">Rank #${idx + 1}</span>
          <span class="score">${s.score}/100</span>
        </div>
        ${s.deskShot ? `<img class="shot" src="${s.deskShot}" alt="${esc(s.url)}">` : ''}
        <div class="url">${esc(s.url)}</div>
        <div class="meta">P0: ${s.counts.P0} · P1: ${s.counts.P1} · CTAs above fold: ${s.aboveFoldCtas} · Nav links: ${s.navLinks}</div>
        <div class="good"><strong>Why it works:</strong> ${esc(s.strengths.join(' · ') || 'None detected')}</div>
        <div class="bad"><strong>Where users struggle:</strong> ${esc(s.topIssues.join(' · ') || 'No mechanical friction detected')}</div>
      </article>
    `).join('')}
  </div>
</div>
</body>
</html>`;

const htmlPath = join(outDir, 'market-report.html');
writeFileSync(htmlPath, html);
console.log(`Generated ${htmlPath} and ${mdPath}`);
