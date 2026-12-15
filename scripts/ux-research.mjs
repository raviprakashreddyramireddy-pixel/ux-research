#!/usr/bin/env node
/**
 * ux-research.mjs — Single-command runner: probe -> diagnose -> report.
 * Usage: node scripts/ux-research.mjs <https://example.com> [--max-pages 6]
 */
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const url = args.find((a) => /^https?:\/\//i.test(a));

if (!url) {
  console.error('Usage: ux-research <https://example.com> [--max-pages 6]');
  process.exit(2);
}

execFileSync(process.execPath, [join(HERE, 'probe.mjs'), ...args], { stdio: 'inherit' });
execFileSync(process.execPath, [join(HERE, 'diagnose.mjs')], { stdio: 'inherit' });
execFileSync(process.execPath, [join(HERE, 'report.mjs')], { stdio: 'inherit' });
