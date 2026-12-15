import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, copyFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const SCRIPTS = join(HERE, '..');
const FIXTURE = join(HERE, '..', 'fixtures', 'bad-ux-probe.json');

test('diagnose.mjs and report.mjs detect P0/P1/P2 friction and generate reports', () => {
  const work = mkdtempSync(join(tmpdir(), 'uxprobe-test-'));
  try {
    const uxDir = join(work, '.uxprobe');
    execFileSync(process.execPath, ['-e', `require('fs').mkdirSync(${JSON.stringify(uxDir)}, { recursive: true })`]);
    copyFileSync(FIXTURE, join(uxDir, 'probe.json'));

    execFileSync(process.execPath, [join(SCRIPTS, 'diagnose.mjs'), '--dir', uxDir], { stdio: 'pipe' });

    const diag = JSON.parse(readFileSync(join(uxDir, 'diagnosis.json'), 'utf8'));
    assert.ok(diag.counts.P0 >= 2, `Expected >=2 P0 blockers (overflow + broken img), got ${diag.counts.P0}`);
    assert.ok(diag.counts.P1 >= 5, `Expected >=5 P1 findings, got ${diag.counts.P1}`);
    assert.ok(diag.counts.P2 >= 2, `Expected >=2 P2 findings, got ${diag.counts.P2}`);
    assert.ok(diag.usabilityScore < 50, `Expected low usabilityScore, got ${diag.usabilityScore}`);

    execFileSync(process.execPath, [join(SCRIPTS, 'report.mjs'), '--dir', uxDir, '--out', work], { stdio: 'pipe' });

    const htmlPath = join(work, 'ux-report.html');
    const mdPath = join(work, 'CHANGES.md');
    assert.ok(existsSync(htmlPath), 'ux-report.html should be created');
    assert.ok(existsSync(mdPath), 'CHANGES.md should be created');

    const html = readFileSync(htmlPath, 'utf8');
    const md = readFileSync(mdPath, 'utf8');
    assert.match(html, /Pure User UX Report/);
    assert.match(md, /P0 — Blockers/);
    assert.match(md, /Horizontal scrolling detected on mobile/);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
});
