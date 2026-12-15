#!/usr/bin/env node
/**
 * report.mjs — Generates self-contained interactive ux-report.html and engineer-ready CHANGES.md.
 * Usage: node report.mjs [--dir .uxprobe] [--out .]
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : fallback;
};

const dir = resolve(flag('dir', '.uxprobe'));
const outDir = resolve(flag('out', '.'));
const probePath = join(dir, 'probe.json');
const diagPath = join(dir, 'diagnosis.json');
const notesPath = join(dir, 'notes.json');

if (!existsSync(probePath) || !existsSync(diagPath)) {
  console.error(`Missing probe.json or diagnosis.json in ${dir}. Run probe.mjs and diagnose.mjs first.`);
  process.exit(2);
}

const probe = JSON.parse(readFileSync(probePath, 'utf8'));
const diag = JSON.parse(readFileSync(diagPath, 'utf8'));
const notes = existsSync(notesPath) ? JSON.parse(readFileSync(notesPath, 'utf8')) : [];

const allFindings = [...diag.findings, ...notes];
const order = { P0: 0, P1: 1, P2: 2 };
allFindings.sort((a, b) => (order[a.severity] ?? 9) - (order[b.severity] ?? 9));

const counts = { P0: 0, P1: 0, P2: 0 };
for (const f of allFindings) counts[f.severity] = (counts[f.severity] || 0) + 1;
const finalScore = Math.max(0, 100 - counts.P0 * 15 - counts.P1 * 7 - counts.P2 * 2);

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const imgDataUri = (relPath) => {
  const full = join(dir, relPath);
  if (!existsSync(full)) return '';
  return `data:image/png;base64,${readFileSync(full).toString('base64')}`;
};

const pageScreens = probe.pages.map((p) => ({
  path: p.path,
  url: p.url,
  desktop: p.viewports.desktop ? imgDataUri(p.viewports.desktop.screenshot) : '',
  mobile: p.viewports.mobile ? imgDataUri(p.viewports.mobile.screenshot) : '',
}));

// 1. Write CHANGES.md
const mdLines = [
  `# UX Change Report — ${probe.targetUrl}`,
  '',
  `- **Usability Score:** ${finalScore}/100`,
  `- **Pages Tested:** ${probe.pagesProbed} (Desktop 1440×900 & Mobile 390×844)`,
  `- **Findings:** ${counts.P0} P0 Blockers · ${counts.P1} P1 High Friction · ${counts.P2} P2 Polish`,
  `- **Generated:** ${new Date().toISOString()}`,
  '',
];

for (const sev of ['P0', 'P1', 'P2']) {
  const group = allFindings.filter((f) => f.severity === sev);
  if (!group.length) continue;
  const label = sev === 'P0' ? 'P0 — Blockers (Fix Immediately)' : sev === 'P1' ? 'P1 — High Friction' : 'P2 — Polish';
  mdLines.push(`## ${label}`, '');
  for (const f of group) {
    mdLines.push(
      `### [${f.severity}] ${f.title}`,
      `- **Where:** \`${f.page}\` (${f.viewport}) · *${f.dimension}*`,
      `- **What the user experienced:** ${f.userExperience}`,
      `- **Why it hurts:** ${f.whyItHurts}`,
      `- **Exact change to make:** ${f.exactChange}`,
      ''
    );
  }
}

if (allFindings.length === 0) {
  mdLines.push('## No mechanical UX friction detected', '', 'All tested pages passed baseline checks across desktop and mobile.');
}

const mdOut = join(outDir, 'CHANGES.md');
writeFileSync(mdOut, mdLines.join('\n'));

// 2. Write self-contained ux-report.html
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Pure User UX Report — ${esc(probe.targetUrl)}</title>
<style>
  :root {
    --bg: #f6f6f4; --surface: #ffffff; --ink: #161615; --muted: #5f5f5a;
    --line: rgba(22,22,21,0.1); --p0: #b91c1c; --p0-bg: #fef2f2;
    --p1: #b45309; --p1-bg: #fffbeb; --p2: #1d4ed8; --p2-bg: #eff6ff;
    --accent: #161615;
  }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: var(--bg); color: var(--ink); font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; line-height: 1.5; }
  .wrap { max-width: 1200px; margin: 0 auto; padding: 32px 24px 64px; }
  header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 20px; padding-bottom: 24px; border-bottom: 1px solid var(--line); }
  h1 { margin: 0 0 6px; font-size: 28px; font-weight: 600; letter-spacing: -0.02em; }
  .meta { color: var(--muted); font-size: 14px; }
  .score-box { display: flex; align-items: baseline; gap: 16px; background: var(--surface); border: 1px solid var(--line); border-radius: 12px; padding: 14px 20px; }
  .score { font-size: 36px; font-weight: 600; font-variant-numeric: tabular-nums; }
  .pills { display: flex; gap: 8px; flex-wrap: wrap; margin: 20px 0; }
  .pill { border: 1px solid var(--line); background: var(--surface); color: var(--ink); padding: 7px 14px; border-radius: 8px; font-size: 14px; cursor: pointer; font-weight: 500; }
  .pill.active { background: var(--accent); color: #fff; border-color: var(--accent); }
  .grid { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.9fr); gap: 24px; align-items: start; }
  @media (max-width: 900px) { .grid { grid-template-columns: 1fr; } }
  .cards { display: flex; flex-direction: column; gap: 14px; }
  .card { background: var(--surface); border: 1px solid var(--line); border-radius: 12px; padding: 18px 20px; }
  .card-top { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; flex-wrap: wrap; }
  .badge { font-size: 12px; font-weight: 600; padding: 2px 8px; border-radius: 6px; }
  .badge-P0 { background: var(--p0-bg); color: var(--p0); }
  .badge-P1 { background: var(--p1-bg); color: var(--p1); }
  .badge-P2 { background: var(--p2-bg); color: var(--p2); }
  .loc { font-size: 13px; color: var(--muted); font-family: ui-monospace, SFMono-Regular, monospace; }
  .card h3 { margin: 0 0 10px; font-size: 17px; font-weight: 600; }
  .row { font-size: 14px; margin: 6px 0; }
  .row strong { font-weight: 600; }
  .fix { margin-top: 10px; padding: 10px 12px; background: #f8faf8; border-left: 3px solid #15803d; border-radius: 4px; font-size: 14px; }
  .viewer { position: sticky; top: 20px; background: var(--surface); border: 1px solid var(--line); border-radius: 12px; padding: 16px; }
  .viewer-bar { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 12px; flex-wrap: wrap; }
  select { padding: 6px 10px; border-radius: 6px; border: 1px solid var(--line); font-size: 14px; background: var(--surface); }
  .shot-stage { position: relative; display: inline-block; width: 100%; }
  .shot { width: 100%; border-radius: 8px; border: 1px solid var(--line); display: block; background: #eee; }
  .pin { position: absolute; transform: translate(-50%, -50%); width: 24px; height: 24px; border-radius: 999px; border: 2px solid #fff; color: #fff; font-size: 12px; font-weight: 700; display: flex; align-items: center; justify-content: center; cursor: pointer; box-shadow: 0 2px 6px rgba(0,0,0,0.28); }
  .pin-P0 { background: #dc2626; }
  .pin-P1 { background: #d97706; }
  .pin-P2 { background: #2563eb; }
  .card.highlight { outline: 2px solid var(--accent); }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div>
      <h1>Pure User UX Report</h1>
      <div class="meta">${esc(probe.targetUrl)} · ${probe.pagesProbed} page(s) tested across desktop &amp; mobile</div>
    </div>
    <div class="score-box">
      <div>
        <div class="meta">Usability Score</div>
        <div class="score">${finalScore}<span style="font-size:18px;color:var(--muted)">/100</span></div>
      </div>
      <div class="meta">P0: ${counts.P0} · P1: ${counts.P1} · P2: ${counts.P2}</div>
    </div>
  </header>

  <div class="pills" id="filters">
    <button class="pill active" data-sev="ALL">All (${allFindings.length})</button>
    <button class="pill" data-sev="P0">P0 Blockers (${counts.P0})</button>
    <button class="pill" data-sev="P1">P1 High Friction (${counts.P1})</button>
    <button class="pill" data-sev="P2">P2 Polish (${counts.P2})</button>
  </div>

  <div class="grid">
    <div class="cards" id="cards">
      ${allFindings.length === 0 ? '<div class="card"><h3>No friction issues found</h3><p class="meta">All tested pages passed baseline pure-user checks.</p></div>' : allFindings.map((f, idx) => `
        <article class="card" id="card-${idx}" data-idx="${idx}" data-sev="${esc(f.severity)}" data-page="${esc(f.page)}" data-vp="${esc(f.viewport)}">
          <div class="card-top">
            <span class="badge badge-${esc(f.severity)}">#${idx + 1} · ${esc(f.severity)}</span>
            <span class="loc">${esc(f.page)} · ${esc(f.viewport)}</span>
            <span class="meta">${esc(f.dimension)}</span>
          </div>
          <h3>${esc(f.title)}</h3>
          <div class="row"><strong>User experienced:</strong> ${esc(f.userExperience)}</div>
          <div class="row"><strong>Why it hurts:</strong> ${esc(f.whyItHurts)}</div>
          <div class="fix"><strong>Exact change:</strong> ${esc(f.exactChange)}</div>
        </article>
      `).join('')}
    </div>

    <aside class="viewer">
      <div class="viewer-bar">
        <select id="pageSelect">
          ${pageScreens.map((p, idx) => `<option value="${idx}">${esc(p.path)}</option>`).join('')}
        </select>
        <div>
          <button class="pill active" id="vpDesktop" data-vp="desktop">Desktop</button>
          <button class="pill" id="vpMobile" data-vp="mobile">Mobile</button>
        </div>
      </div>
      <div class="shot-stage">
        <img id="shotImg" class="shot" alt="Captured page screenshot" src="${pageScreens[0]?.desktop || ''}">
        <div id="pinLayer"></div>
      </div>
    </aside>
  </div>
</div>

<script>
  const screens = ${JSON.stringify(pageScreens)};
  const findings = ${JSON.stringify(allFindings.map((f, idx) => ({ idx, severity: f.severity, page: f.page, viewport: f.viewport, pin: f.pin || null, title: f.title })))};
  let activeVp = 'desktop';
  const pageSelect = document.getElementById('pageSelect');
  const shotImg = document.getElementById('shotImg');
  const pinLayer = document.getElementById('pinLayer');
  const renderPins = (pagePath) => {
    pinLayer.innerHTML = '';
    findings
      .filter((f) => f.page === pagePath && f.viewport === activeVp && f.pin)
      .forEach((f) => {
        const btn = document.createElement('button');
        btn.className = 'pin pin-' + f.severity;
        btn.style.left = f.pin.xPct + '%';
        btn.style.top = f.pin.yPct + '%';
        btn.textContent = String(f.idx + 1);
        btn.title = f.title;
        btn.addEventListener('click', () => {
          document.querySelectorAll('#cards .card').forEach((c) => c.classList.remove('highlight'));
          const card = document.getElementById('card-' + f.idx);
          if (card) {
            card.classList.add('highlight');
            card.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        });
        pinLayer.appendChild(btn);
      });
  };
  const updateShot = () => {
    const p = screens[Number(pageSelect.value)] || screens[0];
    if (p) {
      shotImg.src = p[activeVp] || p.desktop || p.mobile || '';
      renderPins(p.path);
    }
  };
  updateShot();
  pageSelect.addEventListener('change', updateShot);
  document.querySelectorAll('[data-vp]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeVp = btn.dataset.vp;
      document.querySelectorAll('[data-vp]').forEach((b) => b.classList.toggle('active', b === btn));
      updateShot();
    });
  });
  document.querySelectorAll('#filters .pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sev = btn.dataset.sev;
      document.querySelectorAll('#filters .pill').forEach((b) => b.classList.toggle('active', b === btn));
      document.querySelectorAll('#cards .card').forEach((c) => {
        c.style.display = (sev === 'ALL' || c.dataset.sev === sev) ? '' : 'none';
      });
    });
  });
  document.querySelectorAll('#cards .card').forEach((c) => {
    c.addEventListener('click', () => {
      const idx = screens.findIndex((s) => s.path === c.dataset.page);
      if (idx >= 0) {
        pageSelect.value = String(idx);
        if (c.dataset.vp === 'mobile' || c.dataset.vp === 'desktop') {
          activeVp = c.dataset.vp;
          document.querySelectorAll('[data-vp]').forEach((b) => b.classList.toggle('active', b.dataset.vp === activeVp));
        }
        updateShot();
      }
    });
  });
</script>
</body>
</html>`;

const htmlOut = join(outDir, 'ux-report.html');
writeFileSync(htmlOut, html);
console.log(`Generated ${htmlOut} and ${mdOut}`);
