#!/usr/bin/env node
// html-page-review editor CSS script.
//
// Lists the CSS rules of a WordPress theme that can only match on the front end, because their
// selector needs a class the block editor does not have: .entry-content, or a class that
// body_class() puts on <body>, such as .home or .single. The stylesheet is loaded in the editor,
// but these rules do nothing there. Reads files only: no browser, no site, no login. Node 22+.
//
// Usage:
//   node editor-css.mjs <theme-folder | file.css> [more files or folders]
//
// A rule is left out when the editor is covered:
//   - its selector list also has a selector for the same element without such a class:
//     .single .entry-content li, .post-type-post .wp-block-post-content li { … }
//   - or another rule in the files has the same declarations for the same element.
// A class that the theme's own templates, parts or patterns use is the theme's, and is left out.
//
// Not checked: .search, .category, .tag, .author and .date, which are too common as names for
// other things; .logged-in and .admin-bar, which are meant for the front end; and CSS in theme.json.
//
// Reading the result: judge each rule. One for the front end only, such as a reading-progress bar,
// can stay. It always exits 0 unless it cannot read the files.

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';

const USAGE = 'node editor-css.mjs <theme-folder | file.css> [more files or folders]';
const SITE_ONLY = /^(entry-content|home|blog|single|singular|page|archive|privacy-policy|error404|search-results|search-no-results|paged|woocommerce-page|page-template|page-parent|page-child|(page-id|postid|parent-pageid|term)-\d+|(single|page-template|post-template|post-type-archive|tax)-[\w-]+)$/;
const SKIP_DIRS = new Set(['node_modules', 'vendor', '.git', 'tests']);

function fail(msg) {
  console.error(`editor-css.mjs: ${msg}\n${USAGE}`);
  process.exit(2);
}

function walk(dir, ext, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) walk(join(dir, e.name), ext, out); }
    else if (ext.test(e.name)) out.push(join(dir, e.name));
  }
  return out;
}

// Split at a separator that is not inside brackets or quotes.
function split(text, isSep) {
  const parts = [''];
  let depth = 0, quote = '';
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '\\') { parts[parts.length - 1] += c + (text[++i] ?? ''); continue; }
    if (quote) { if (c === quote) quote = ''; }
    else if (c === '"' || c === "'") quote = c;
    else if (c === '(' || c === '[') depth++;
    else if (c === ')' || c === ']') depth--;
    else if (!depth && isSep(c)) { parts.push(''); continue; }
    parts[parts.length - 1] += c;
  }
  return parts.map((p) => p.trim()).filter(Boolean);
}

// The end of the bracket that opens at `from`.
function closing(text, from) {
  let depth = 0;
  for (let i = from; i < text.length; i++) {
    if (text[i] === '(') depth++;
    else if (text[i] === ')' && !--depth) return i;
  }
  return text.length;
}

// :is(.a, .b) x  →  .a x, .b x. An alternative without the class can match in the editor.
function expand(selector) {
  const m = /:(is|where)\(/.exec(selector);
  if (!m) return [selector];
  const open = m.index + m[0].length - 1, end = closing(selector, open);
  return split(selector.slice(open + 1, end), (c) => c === ',')
    .flatMap((alt) => expand(selector.slice(0, m.index) + alt + selector.slice(end + 1)));
}

function withoutNot(selector) {
  for (let i; (i = selector.indexOf(':not(')) >= 0;) selector = selector.slice(0, i) + selector.slice(closing(selector, i + 4) + 1);
  return selector;
}

function siteClasses(selector, own) {
  const names = Array.from(withoutNot(selector).replace(/\[[^\]]*\]/g, '').matchAll(/\.(-?[_a-zA-Z][\w-]*)/g), (m) => m[1]);
  return names.filter((n) => SITE_ONLY.test(n) && !own.has(n));
}

// The element a selector styles: its last part, with the two names of the content wrapper equal.
const subject = (selector) => split(selector, (c) => /[\s>+~]/.test(c)).at(-1)?.replaceAll('.entry-content', '.wp-block-post-content') ?? '';

// Rules with their line number, the at-rules around them and their full selectors.
function parse(css) {
  const blank = (s) => s.replace(/[^\n]/g, ' ');
  const text = css.replace(/\/\*[\s\S]*?(\*\/|$)/g, blank);
  const rules = [], stack = [];
  let start = 0, quote = '', round = 0;
  const declare = (end) => {
    const d = text.slice(start, end).trim();
    const rule = stack.findLast((s) => s.selectors);
    if (d && rule) rule.declarations.push(d.replace(/\s+/g, ' ').replace(/\s*:\s*/, ':'));
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '\\') { i++; continue; }
    if (quote) { if (c === quote) quote = ''; continue; }
    if (c === '"' || c === "'") quote = c;
    else if (c === '(') round++;
    else if (c === ')') round--;
    else if (round > 0) continue;
    else if (c === ';') { declare(i); start = i + 1; }
    else if (c === '{') {
      const head = text.slice(start, i).trim();
      if (head.startsWith('@')) stack.push({ at: head.replace(/\s+/g, ' ') });
      else {
        const parent = stack.findLast((s) => s.selectors)?.selectors;
        const list = split(head, (x) => x === ',');
        const selectors = parent
          ? parent.flatMap((p) => list.map((s) => (s.includes('&') ? s.replaceAll('&', p) : `${p} ${s}`)))
          : list;
        const line = text.slice(0, start + text.slice(start).search(/\S/)).split('\n').length;
        const rule = { line, selectors, declarations: [], at: stack.filter((s) => s.at).map((s) => s.at).join(' ') };
        rules.push(rule);
        stack.push(rule);
      }
      start = i + 1;
    } else if (c === '}') { declare(i); stack.pop(); start = i + 1; }
  }
  return rules.filter((r) => r.declarations.length && !/@(-\w+-)?keyframes/.test(r.at));
}

function main() {
  const args = process.argv.slice(2);
  if (args.includes('-h') || args.includes('--help')) { console.log(USAGE); return; }
  if (!args.length) fail('missing <theme-folder | file.css>');
  const files = [], own = new Set();
  for (const a of args) {
    if (a.startsWith('--')) fail(`unknown option ${a}`);
    if (!existsSync(a)) fail(`not found: ${a}`);
    if (!statSync(a).isDirectory()) { files.push(a); continue; }
    const css = walk(a, /\.css$/i);
    // A minified copy or an RTL copy repeats its source.
    files.push(...css.filter((f) => !['.min.css', '-rtl.css'].some((s) => f.endsWith(s) && css.includes(f.replace(s, '.css')))));
    for (const d of ['templates', 'parts', 'patterns']) {
      if (!existsSync(join(a, d))) continue;
      for (const f of walk(join(a, d), /\.(html|php)$/i)) {
        for (const m of readFileSync(f, 'utf8').matchAll(/(?:class="|"className":")([^"]*)"/g)) m[1].split(/\s+/).forEach((c) => own.add(c));
      }
    }
  }
  if (!files.length) fail('no CSS files found');

  const rules = files.flatMap((file) => parse(readFileSync(file, 'utf8')).map((r) => {
    const items = r.selectors.flatMap((s) => expand(s).map((e) => ({ from: s, classes: siteClasses(e, own), subject: subject(e) })));
    return { ...r, file, items, key: `${r.at}|${[...r.declarations].sort().join(';')}` };
  }));
  // What reaches the editor: per set of declarations, the elements styled without such a class.
  const covered = new Set(rules.flatMap((r) => r.items.filter((i) => !i.classes.length).map((i) => `${r.key}|${i.subject}`)));

  const base = args.length === 1 && statSync(args[0]).isDirectory() ? args[0] : null;
  const counts = {}, lines = [];
  for (const r of rules) {
    const missed = r.items.filter((i) => i.classes.length && !covered.has(`${r.key}|${i.subject}`));
    if (!missed.length) continue;
    const classes = [...new Set(missed.flatMap((i) => i.classes))];
    classes.forEach((c) => { counts[c] = (counts[c] || 0) + 1; });
    const where = base ? relative(base, r.file) : join(basename(dirname(r.file)), basename(r.file));
    lines.push(`- ${where}:${r.line}  ${[...new Set(missed.map((i) => i.from))].join(', ').replace(/\s+/g, ' ')}${r.at ? `  [${r.at}]` : ''}`);
  }
  console.log(`# Editor CSS: ${args.join(' ')}\n${files.length} file${files.length === 1 ? '' : 's'}, ${rules.length} rule${rules.length === 1 ? '' : 's'}`);
  if (!lines.length) { console.log('\nNo rules that only match on the front end.'); return; }
  console.log(`\n## ${lines.length} rule${lines.length === 1 ? '' : 's'} the editor never applies`);
  console.log(`Classes: ${Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([c, n]) => `.${c} (${n})`).join(', ')}\n`);
  console.log(lines.join('\n'));
  console.log('\nJudge each: a rule meant for the front end only can stay. Otherwise add a selector that also matches in the editor.');
}

main();
