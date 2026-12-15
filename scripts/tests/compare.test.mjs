import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const SCRIPTS = join(HERE, '..');
const BAD_FIXTURE = join(HERE, '..', 'fixtures', 'bad-ux-probe.json');

test('compare.mjs ranks multiple probed sites and generates market reports', () => {
  const work = mkdtempSync(join(tmpdir(), 'uxcompare-test-'));
  try {
    const compareDir = join(work, 'compare');
    const siteA = join(compareDir, 'winner-test');
    const siteB = join(compareDir, 'loser-test');
    mkdirSync(siteA, { recursive: true });
    mkdirSync(siteB, { recursive: true });

    writeFileSync(join(siteA, 'probe.json'), JSON.stringify({
      targetUrl: 'https://winner.test',
      probedAt: '2026-12-15T12:00:00.000Z',
      pagesProbed: 1,
      pages: [{
        url: 'https://winner.test/',
        path: '/',
        slug: 'home',
        viewports: {
          desktop: {
            status: 200, loadTimeMs: 900, screenshot: '', consoleErrors: [], pageErrors: [], failedRequests: [],
            title: 'Winner Roofing', h1Text: 'Same-Day Roof Repair in Austin', wordCount: 180,
            horizontalOverflow: false, aboveFoldCtaCount: 2, navLinks: 5, inputCount: 0, unlabelledInputs: 0,
            brokenImages: [], missingAlt: 0, headingSkips: 0, smallTextCount: 0, lowContrastSamples: [], smallTapTargets: []
          },
          mobile: {
            status: 200, loadTimeMs: 1000, screenshot: '', consoleErrors: [], pageErrors: [], failedRequests: [],
            title: 'Winner Roofing', h1Text: 'Same-Day Roof Repair in Austin', wordCount: 180,
            horizontalOverflow: false, aboveFoldCtaCount: 1, navLinks: 1, inputCount: 0, unlabelledInputs: 0,
            brokenImages: [], missingAlt: 0, headingSkips: 0, smallTextCount: 0, lowContrastSamples: [], smallTapTargets: []
          }
        }
      }]
    }));

    copyFileSync(BAD_FIXTURE, join(siteB, 'probe.json'));

    execFileSync(process.execPath, [join(SCRIPTS, 'diagnose.mjs'), '--dir', siteA], { stdio: 'pipe' });
    execFileSync(process.execPath, [join(SCRIPTS, 'diagnose.mjs'), '--dir', siteB], { stdio: 'pipe' });
    execFileSync(process.execPath, [join(SCRIPTS, 'compare.mjs'), '--from-dir', compareDir, '--topic', 'Roofing in Austin', '--out', work], { stdio: 'pipe' });

    const htmlPath = join(work, 'market-report.html');
    const mdPath = join(work, 'MARKET-BENCHMARK.md');
    assert.ok(existsSync(htmlPath), 'market-report.html should exist');
    assert.ok(existsSync(mdPath), 'MARKET-BENCHMARK.md should exist');

    const md = readFileSync(mdPath, 'utf8');
    assert.match(md, /\| #1 \| https:\/\/winner\.test \| \*\*100\/100\*\* \|/);
    assert.match(md, /\| #2 \| https:\/\/fixture\.test \|/);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
});
