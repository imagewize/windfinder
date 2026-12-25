#!/usr/bin/env node
// html-page-review parity script.
//
// Compares the same page in two places (a file:// prototype and the live theme URL, or two
// builds) at the same widths and prints what differs: horizontal scroll, headings (count, text,
// font size) and any extra selector pairs you name (count, box width and height).
// It runs measure.mjs from this folder once per page and width, with every selector in that one
// run, so extra pairs cost almost nothing. Progress goes to stderr, the report to stdout. It needs
// nothing beyond Node 22+ and Chrome, like measure.mjs itself. It only reads the pages.
//
// Usage:
//   node parity.mjs <urlA> <urlB> [--widths 390,820,1280] [--headings 'h1,h2,h3']
//                   [--pair 'selA|selB' …] [--tolerance 8]
//
// <urlA> is the reference (the prototype or mockup), <urlB> the page being checked.
// --widths     Viewport widths in CSS pixels (default 390,820,1280).
// --headings   Selector for the headings to compare in order (default: every h1-h3 outside header, footer and nav).
// --pair       A selector on A and the matching selector on B, split by "|". Repeat it. Every
//              match is compared by index (default none).
// --tolerance  Percent difference in box height that is reported (default 8). Box widths are
//              reported at twice that, because the two pages rarely have the same container.
//
// Reading the result: a heading with different text or a different font size is a real
// difference. A box that is wider or taller by a few percent usually comes from the container
// width or a deliberate change (an FAQ item left open); judge those, do not just copy them.
// Differences that are known and wanted are not filtered out: list them in REVIEW.md.

import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const urls = [];
const o = { widths: [390, 820, 1280], headings: ':is(h1, h2, h3):not(:is(header, footer, nav) *)', pairs: [], tol: 8 };
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--widths') o.widths = args[++i].split(',').map((n) => parseInt(n, 10));
  else if (a === '--headings') o.headings = args[++i];
  else if (a === '--pair') o.pairs.push(args[++i].split('|').map((s) => s.trim()));
  else if (a === '--tolerance') o.tol = parseFloat(args[++i]);
  else if (a === '-h' || a === '--help') { console.log(readUsage()); process.exit(0); }
  else urls.push(a);
}
function readUsage() { return 'node parity.mjs <urlA> <urlB> [--widths 390,820,1280] [--headings SEL] [--pair "selA|selB" ...] [--tolerance 8]'; }
if (urls.length !== 2) { console.error(readUsage()); process.exit(2); }

for (const p of o.pairs) if (p.length !== 2 || !p[0] || !p[1]) { console.error(`parity.mjs: --pair needs "selA|selB", got "${p.join('|')}"`); process.exit(2); }

const runs = o.widths.length * 2;
let run = 0;
function measure(name, url, width, selectors) {
  const started = Date.now();
  process.stderr.write(`[${++run}/${runs}] ${name} at ${width}px … `);
  const select = [...new Set(selectors)].flatMap((sel) => ['--select', sel]);
  const out = execFileSync('node', [join(here, 'measure.mjs'), url, '--width', String(width), ...select, '--all', '--props', 'font-size,font-weight,line-height'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  process.stderr.write(`${((Date.now() - started) / 1000).toFixed(1)}s\n`);
  const data = JSON.parse(out);
  for (const [sel, e] of Object.entries(data.elements)) if (e.error) { console.error(`parity.mjs: invalid selector "${sel}"`); process.exit(2); }
  return { scrollWidth: data.scrollWidth, horizontalScroll: data.horizontalScroll, items: (sel) => data.elements[sel].items };
}
const norm = (t) => (t || '').replace(/\s+/g, ' ').trim().toLowerCase();
const pct = (a, b) => (a === 0 ? (b === 0 ? 0 : 100) : Math.round(Math.abs(b - a) / a * 1000) / 10);
const lines = [];
const say = (s = '') => lines.push(s);
let total = 0;

say(`# Parity: A = ${urls[0]}`);
say(`#         B = ${urls[1]}`);
for (const w of o.widths) {
  say();
  say(`## ${w}px`);
  const found = [];
  const pageA = measure('A', urls[0], w, [o.headings, ...o.pairs.map((p) => p[0])]);
  const pageB = measure('B', urls[1], w, [o.headings, ...o.pairs.map((p) => p[1])]);
  if (pageA.horizontalScroll || pageB.horizontalScroll) found.push(`horizontal scroll: A ${pageA.horizontalScroll ? 'yes' : 'no'} (${pageA.scrollWidth}px), B ${pageB.horizontalScroll ? 'yes' : 'no'} (${pageB.scrollWidth}px)`);
  const hA = { items: pageA.items(o.headings) }, hB = { items: pageB.items(o.headings) };
  if (hA.items.length !== hB.items.length) found.push(`heading count: A ${hA.items.length}, B ${hB.items.length}`);
  const n = Math.min(hA.items.length, hB.items.length);
  for (let i = 0; i < n; i++) {
    const a = hA.items[i], b = hB.items[i];
    const label = `heading ${i + 1} "${a.text.slice(0, 40)}"`;
    if (norm(a.text) !== norm(b.text)) found.push(`${label}: text differs, B says "${b.text.slice(0, 60)}"`);
    const fa = parseFloat(a.styles['font-size']), fb = parseFloat(b.styles['font-size']);
    if (Math.abs(fa - fb) > 1) found.push(`${label}: font size A ${fa}px, B ${fb}px`);
    if (a.styles['font-weight'] !== b.styles['font-weight']) found.push(`${label}: font weight A ${a.styles['font-weight']}, B ${b.styles['font-weight']}`);
    const la = parseFloat(a.styles['line-height']), lb = parseFloat(b.styles['line-height']);
    if (Number.isFinite(la) && Number.isFinite(lb) && Math.abs(la - lb) > 2) found.push(`${label}: line height A ${Math.round(la)}px, B ${Math.round(lb)}px`);
  }
  for (const [sa, sb] of o.pairs) {
    const a = { items: pageA.items(sa) }, b = { items: pageB.items(sb) };
    if (a.items.length === 0 && b.items.length === 0) found.push(`pair ${sa} | ${sb}: matches nothing on either page, check the selectors`);
    if (a.items.length !== b.items.length) found.push(`pair ${sa} | ${sb}: count A ${a.items.length}, B ${b.items.length}`);
    const m = Math.min(a.items.length, b.items.length);
    for (let i = 0; i < m; i++) {
      const dh = pct(a.items[i].box.h, b.items[i].box.h), dw = pct(a.items[i].box.w, b.items[i].box.w);
      if (dh > o.tol) found.push(`pair ${sa} | ${sb} #${i + 1}: height A ${Math.round(a.items[i].box.h)}px, B ${Math.round(b.items[i].box.h)}px (${dh}%)`);
      if (dw > o.tol * 2) found.push(`pair ${sa} | ${sb} #${i + 1}: width A ${Math.round(a.items[i].box.w)}px, B ${Math.round(b.items[i].box.w)}px (${dw}%)`);
    }
  }
  total += found.length;
  if (found.length === 0) say('No differences beyond the tolerance.');
  for (const f of found) say(`- ${f}`);
}
say();
say(`${total} difference${total === 1 ? '' : 's'} in total. Container width, open or closed accordions and other known changes show up here too: judge each, do not copy them blindly.`);
console.log(lines.join('\n'));
