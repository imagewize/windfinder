#!/usr/bin/env node
// html-page-review parity script.
//
// Compares the same page in two places (a file:// prototype and the live theme URL, or two
// builds) at the same widths and prints what differs: horizontal scroll, headings (count, text,
// font size, weight, line height) and any selector pairs you name. Named pairs are compared by
// index on count, box width and height, and on position and paint: x offset, y offset inside its
// section (catches reordered blocks), markup order, text colour, background colour, the offset
// of the text inside its box (catches a label sitting at the top of its tap target) and
// containment (an element whose right edge passes its parent's content edge or its grid cell,
// e.g. a content-box input overlapping the next field).
// It runs measure.mjs from this folder once per page and width, with every selector in that one
// run, so extra pairs cost almost nothing. Progress goes to stderr, the report to stdout. It needs
// nothing beyond Node 22+ and Chrome, like measure.mjs itself. It only reads the pages.
//
// Usage:
//   node parity.mjs <urlA> <urlB> [--widths 390,820,1280] [--headings 'h1,h2,h3']
//                   [--pair 'selA|selB' …] [--tolerance 8] [--pos-tolerance 4] [--section SEL]
//
// <urlA> is the reference (the prototype or mockup), <urlB> the page being checked.
// --widths     Viewport widths in CSS pixels (default 390,820,1280).
// --headings   Selector for the headings to compare in order (default: every h1-h3 outside header, footer and nav).
// --pair       A selector on A and the matching selector on B, split by "|". Repeat it. Every
//              match is compared by index (default none).
// --tolerance  Percent difference in box height that is reported (default 8). Box widths are
//              reported at twice that, because the two pages rarely have the same container.
// --pos-tolerance  Pixel difference in x, y-within-section that is reported (default 4). Text
//              offset inside the box is reported at 3px.
// --section    Selector list for what counts as a section on both pages, passed to measure.mjs.
//              Name the band wrappers when y within a section differs only because one page
//              wraps them in plain divs.
//
// Reading the result: a heading with different text or a different font size is a real
// difference, and so is a pair that moved, changed colour or overflows its container — a box
// with the same size in a different place is not a match. A box that is wider or taller by a few
// percent usually comes from the container width or a deliberate change (an FAQ item left
// open); judge those, do not just copy them. Differences that are known and wanted are not
// filtered out: list them in REVIEW.md.

import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const urls = [];
const o = { widths: [390, 820, 1280], headings: ':is(h1, h2, h3):not(:is(header, footer, nav) *)', pairs: [], tol: 8, posTol: 4, section: null };
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--widths') o.widths = args[++i].split(',').map((n) => parseInt(n, 10));
  else if (a === '--headings') o.headings = args[++i];
  else if (a === '--pair') o.pairs.push(args[++i].split('|').map((s) => s.trim()));
  else if (a === '--tolerance') o.tol = parseFloat(args[++i]);
  else if (a === '--section') o.section = args[++i];
  else if (a === '--pos-tolerance') o.posTol = parseFloat(args[++i]);
  else if (a === '-h' || a === '--help') { console.log(readUsage()); process.exit(0); }
  else urls.push(a);
}
function readUsage() { return 'node parity.mjs <urlA> <urlB> [--widths 390,820,1280] [--headings SEL] [--pair "selA|selB" ...] [--tolerance 8] [--pos-tolerance 4] [--section SEL]'; }
if (urls.length !== 2) { console.error(readUsage()); process.exit(2); }

for (const p of o.pairs) if (p.length !== 2 || !p[0] || !p[1]) { console.error(`parity.mjs: --pair needs "selA|selB", got "${p.join('|')}"`); process.exit(2); }

const runs = o.widths.length * 2;
let run = 0;
function measure(name, url, width, selectors) {
  const started = Date.now();
  process.stderr.write(`[${++run}/${runs}] ${name} at ${width}px … `);
  const select = [...new Set(selectors)].flatMap((sel) => ['--select', sel]);
  const out = execFileSync('node', [join(here, 'measure.mjs'), url, '--width', String(width), ...select, '--all', ...(o.section ? ['--section', o.section] : []), '--props', 'font-size,font-weight,line-height,color,background-color'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  process.stderr.write(`${((Date.now() - started) / 1000).toFixed(1)}s\n`);
  const data = JSON.parse(out);
  for (const [sel, e] of Object.entries(data.elements)) if (e.error) { console.error(`parity.mjs: invalid selector "${sel}"`); process.exit(2); }
  return { scrollWidth: data.scrollWidth, horizontalScroll: data.horizontalScroll, items: (sel) => data.elements[sel].items };
}
const norm = (t) => (t || '').replace(/\s+/g, ' ').trim().toLowerCase();
// rgb()/rgba() to a canonical form; fully transparent becomes "transparent" so a missing
// background and an explicit transparent one compare equal.
const normColor = (c) => {
  if (!c) return '';
  const m = String(c).match(/rgba?\(([^)]+)\)/i);
  if (!m) return String(c).trim().toLowerCase();
  const parts = m[1].split(',').map((s) => parseFloat(s));
  if (parts.length === 4 && parts[3] === 0) return 'transparent';
  const rgb = parts.slice(0, 3).map((n) => Math.round(n)).join(',');
  return parts.length === 4 && parts[3] < 1 ? `rgba(${rgb},${parts[3]})` : `rgb(${rgb})`;
};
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
      const ai = a.items[i], bi = b.items[i];
      const label = `pair ${sa} | ${sb} #${i + 1}`;
      const dh = pct(ai.box.h, bi.box.h), dw = pct(ai.box.w, bi.box.w);
      if (dh > o.tol) found.push(`${label}: height A ${Math.round(ai.box.h)}px, B ${Math.round(bi.box.h)}px (${dh}%)`);
      if (dw > o.tol * 2) found.push(`${label}: width A ${Math.round(ai.box.w)}px, B ${Math.round(bi.box.w)}px (${dw}%)`);
      const dx = Math.abs(ai.box.x - bi.box.x);
      if (dx > o.posTol) found.push(`${label}: x offset A ${Math.round(ai.box.x)}px, B ${Math.round(bi.box.x)}px (${Math.round(dx)}px apart)`);
      const ay = ai.box.y - (ai.section ? ai.section.y : 0), by = bi.box.y - (bi.section ? bi.section.y : 0);
      if (Math.abs(ay - by) > o.posTol) found.push(`${label}: y within its section A ${Math.round(ay)}px, B ${Math.round(by)}px — position or order differs`);
      if (ai.domIndex !== null && bi.domIndex !== null && ai.domIndex !== bi.domIndex) found.push(`${label}: markup order A child ${ai.domIndex + 1}, B child ${bi.domIndex + 1} of its parent`);
      const ca = normColor(ai.styles['color']), cb = normColor(bi.styles['color']);
      if (ca !== cb) found.push(`${label}: text colour A ${ca}, B ${cb}`);
      const ba = normColor(ai.styles['background-color']), bb = normColor(bi.styles['background-color']);
      if (ba !== bb) found.push(`${label}: background A ${ba}, B ${bb}`);
      if (ai.textOffset && bi.textOffset) {
        const tx = Math.abs(ai.textOffset.x - bi.textOffset.x), ty = Math.abs(ai.textOffset.y - bi.textOffset.y);
        if (tx > 3 || ty > 3) found.push(`${label}: text sits A (${Math.round(ai.textOffset.x)}, ${Math.round(ai.textOffset.y)})px, B (${Math.round(bi.textOffset.x)}, ${Math.round(bi.textOffset.y)})px from the box edge`);
      }
      const ac = ai.containment || {}, bc = bi.containment || {};
      const aOver = Math.max(ac.overflowsParent ? ai.box.right - ac.parentContentRight : 0, ac.overflowsCell ? ai.box.right - ac.cellRight : 0);
      const bOver = Math.max(bc.overflowsParent ? bi.box.right - bc.parentContentRight : 0, bc.overflowsCell ? bi.box.right - bc.cellRight : 0);
      if (aOver > 0.5 || bOver > 0.5) {
        const side = (c, over) => (over > 0.5 ? `${Math.round(over)}px past ${c.overflowsCell ? 'its grid cell' : "its parent's content edge"}` : 'no');
        found.push(`${label}: right edge passes its container — A ${side(ac, aOver)}, B ${side(bc, bOver)}`);
      }
    }
  }
  total += found.length;
  if (found.length === 0) say('No differences beyond the tolerance.');
  for (const f of found) say(`- ${f}`);
}
say();
say(`${total} difference${total === 1 ? '' : 's'} in total. Container width, open or closed accordions and other known changes show up here too: judge each, do not copy them blindly. Section heights are not evidence of a match: a pair with equal boxes can still sit in another place, in another order, in another colour, with its text at another offset, or overflow its container.`);
console.log(lines.join('\n'));
