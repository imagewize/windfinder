#!/usr/bin/env node
// Parity-gate eval for the html-page-review skill (issue #199).
//
// Runs skills/html-page-review/parity.mjs on the fixture pair — fixture/source.html (A, the
// reference) against fixture/build.html (B, seven planted faults) — and checks that the report
// names every fault in expected.json, and that source.html against itself reports nothing. Deterministic; needs Node 22+ and Chrome, nothing else.
//
// Usage: node evals/html-page-review/run.mjs
// Exits 0 when every expected fault is reported, 1 otherwise. The full parity report is
// written to evals/html-page-review/last-report.md (gitignored output, safe to re-run).

import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
const skillDir = join(root, 'skills', 'html-page-review');
const fixture = (name) => 'file://' + join(here, 'fixture', name);

const key = JSON.parse(readFileSync(join(here, 'expected.json'), 'utf8'));

const parity = (b) => [
  join(skillDir, 'parity.mjs'), fixture('source.html'), fixture(b),
  '--widths', key.widths.join(','),
  ...key.pairs.flatMap((p) => ['--pair', p]),
];
function compare(b) {
  try {
    return execFileSync('node', parity(b), { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (e) {
    console.error('parity.mjs failed:', e.stderr || e.message);
    process.exit(1);
  }
}
const report = compare('build.html');
writeFileSync(join(here, 'last-report.md'), report);

// Split the report into its per-width sections: "## 390px" …
const sections = {};
let current = null;
for (const line of report.split('\n')) {
  const m = line.match(/^## (\d+)px$/);
  if (m) { current = m[1]; sections[current] = []; }
  else if (current) sections[current].push(line);
}
const text = (w) => w === 'any' ? report : (sections[w] || []).join('\n');

let failed = 0;
for (const exp of key.expected) {
  const re = new RegExp(exp.pattern);
  const hay = text(exp.width);
  const hit = hay.split('\n').find((l) => re.test(l));
  if (hit) console.log(`PASS ${exp.id}\n     ${hit.trim()}`);
  else { failed++; console.log(`FAIL ${exp.id} (width ${exp.width})\n     expected /${exp.pattern}/`); }
}
const control = compare('source.html');
const clean = /^0 differences in total\./m.test(control);
console.log(clean ? 'PASS control: source against itself shows no difference' : `FAIL control: source against itself\n${control}`);
console.log(`\n${key.expected.length - failed} of ${key.expected.length} faults reported. Full report: evals/html-page-review/last-report.md`);
process.exit(failed || !clean ? 1 : 0);
