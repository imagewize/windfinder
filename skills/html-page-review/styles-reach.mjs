#!/usr/bin/env node
// html-page-review styles-reach script.
//
// Checks that a change in Site Editor > Styles reaches the page. A client changes a colour there and
// expects every place that shows it to follow; a raw hex in the theme's CSS or in a block does not.
//
// Two commands. The first makes the changed stylesheets in memory and saves nothing. The second opens
// the page, swaps WordPress's global stylesheet for the changed one, and lists what stays the same:
//
//   wp --path="/abs/site" eval-file styles-reach.php > /tmp/styles.json
//   node styles-reach.mjs https://site.test/ /tmp/styles.json [--width 1280] [--max 12]
//
// Presets:  every palette colour, font size and font family of the theme gets another value.
// Elements: text, background, heading, link and button colour are changed in Styles > Colors.
//
// FAIL  A palette colour on the page that does not follow the palette, or a text, heading, link or button
//       colour that the theme's own CSS keeps back with a raw value. Exit status 1.
// note  A colour, size or font that follows no preset at all, or an element whose colour the theme's CSS
//       sets from the palette. It may be meant: judge it.
//
// Elements that set their own colour in the block or in theme.json are left out: that is how blocks work.
// Node 22+ and Chrome only. It reads the page and changes nothing on the site.

import { readFileSync } from 'node:fs';
import { sleep, withPage } from './chrome.mjs';

const USAGE = 'node styles-reach.mjs <url> <styles.json> [--width 1280] [--max 12]';
const args = process.argv.slice(2);
const o = { width: 1280, max: 12, rest: [] };
for (let i = 0; i < args.length; i++) {
  if (args[i] === '-h' || args[i] === '--help') { console.log(USAGE); process.exit(0); }
  if (args[i] === '--width') o.width = parseInt(args[++i], 10);
  else if (args[i] === '--max') o.max = parseInt(args[++i], 10);
  else o.rest.push(args[i]);
}
if (o.rest.length !== 2 || !(o.width > 0) || !(o.max > 0)) { console.error(USAGE); process.exit(2); }
const [url, file] = o.rest;
let css;
try {
  css = JSON.parse(readFileSync(file, 'utf8'));
  if (!css.base || !css.presets || !css.elements) throw new Error('not the output of styles-reach.php');
} catch (e) { console.error(`styles-reach.mjs: ${file}: ${e.message}`); process.exit(2); }

// Runs in the page.
function inPage(css, has) {
  const sheet = document.getElementById('global-styles-inline-css');
  if (!sheet) return { error: 'the page has no global-styles-inline-css: is this a page of a block theme?' };
  const original = sheet.textContent;
  const off = document.createElement('style');
  off.textContent = '*,*::before,*::after{transition:none!important;animation:none!important}';
  document.head.append(off);
  // The theme's own stylesheets, linked or printed inline by WordPress.
  const own = [...document.querySelectorAll('link[rel="stylesheet"], style')].filter((n) => n !== sheet && (
    n.tagName === 'LINK' ? /\/themes\//.test(n.href) : /sourceURL=\S*\/themes\//.test(n.textContent)));
  const ownCss = (on) => { for (const n of own) n.sheet && (n.sheet.disabled = !on); };

  const shown = (el) => { const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
  const hasText = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  const els = [document.body, ...document.body.querySelectorAll('*')].filter((el) => !el.closest('script, style, noscript, svg, #wpadminbar, .skip-link, .screen-reader-text') && (el === document.body || shown(el)));
  const props = ['color', 'background-color', 'border-top-color', 'border-bottom-color', 'font-size', 'font-family'];
  const read = () => els.map((el) => { const cs = getComputedStyle(el); return Object.fromEntries(props.map((p) => [p, cs.getPropertyValue(p)])); });
  const use = (text, theme = true) => { sheet.textContent = text; ownCss(theme); const r = read(); ownCss(true); return r; };

  const now = read();
  const base = use(css.base);
  const presets = use(css.presets), presetsBare = use(css.presets, false);
  const elements = use(css.elements), elementsBare = use(css.elements, false);
  const baseBare = use(css.base, false), core = use('', false);
  const index = new Map(els.map((el, i) => [el, i]));
  // A raw value in the block's own style attribute, or in that of the parent a colour or font comes from.
  const inline = (el, p) => {
    for (let n = el; n && index.has(n) && base[index.get(n)][p] === base[index.get(el)][p]; n = n.parentElement) {
      if (n.style.getPropertyValue(p)) return true;
      if (!/^(color|font)/.test(p)) break;
    }
    return false;
  };
  // The palette as this browser computes it.
  sheet.textContent = css.base;
  const probe = document.createElement('i');
  document.body.append(probe);
  const palette = {};
  for (const [, slug] of css.base.matchAll(/--wp--preset--color--([a-z0-9-]+):/g)) {
    if (!css.presets.match(new RegExp(`--wp--preset--color--${slug}: #0307`)) && !css.presets.match(new RegExp(`--wp--preset--color--${slug}: #03[0-9a-f]{2}0b`))) continue;
    probe.style.color = `var(--wp--preset--color--${slug})`;
    palette[getComputedStyle(probe).color] ??= slug;
  }
  probe.remove();
  sheet.textContent = original;

  const label = (el) => {
    const cls = typeof el.className === 'string' ? el.className.split(/\s+/).filter((c) => c && !/^(is-layout|wp-container|wp-block-[a-z-]+-is-layout|has-global-padding|wp-elements-)/.test(c)).slice(0, 3) : [];
    const text = hasText(el) ? el.textContent.trim().replace(/\s+/g, ' ').slice(0, 30) : '';
    return el.tagName.toLowerCase() + cls.map((c) => `.${c}`).join('') + (text ? ` "${text}"` : '');
  };
  const clear = (v) => /^rgba\(.*, 0\)$/.test(v) || v === 'transparent';
  const fails = [], notes = [];
  const add = (list, key, el) => { const f = list.find((x) => x.key === key); if (f) f.count++; else list.push({ key, count: 1, at: label(el) }); };
  let checked = 0, drift = 0;

  els.forEach((el, i) => {
    const text = hasText(el);
    const cs = getComputedStyle(el);
    for (const p of props) {
      if (now[i][p] !== base[i][p]) drift++;
      if ((p === 'color' || p.startsWith('font')) && !text) continue;
      if (p.startsWith('border') && (cs.getPropertyValue(p.replace('color', 'style')) === 'none' || parseFloat(cs.getPropertyValue(p.replace('color', 'width'))) === 0)) continue;
      const before = base[i][p];
      if (p.includes('color') && (!has.palette || clear(before))) continue;
      if (p === 'font-size' && !has.sizes) continue;
      if (p === 'font-family' && !has.families) continue;
      checked++;
      if (presets[i][p] !== before) continue;
      // Inherited: the parent is reported, not every child.
      const up = index.get(el.parentElement) ?? -1;
      if (/^(color|font)/.test(p) && up >= 0 && base[up][p] === before && presets[up][p] === before && hasText(el.parentElement)) continue;
      const from = presetsBare[i][p] !== baseBare[i][p] ? "the theme's CSS"
        : inline(el, p) ? 'the block' : core[i][p] === before ? "WordPress's own CSS" : 'theme.json';
      const slug = p.includes('color') ? palette[before] : null;
      if (slug && from !== "WordPress's own CSS") add(fails, `${p} ${before} is the palette colour "${slug}" but does not follow it (set by ${from})`, el);
      else add(notes, `${p} ${before.slice(0, 60)} follows no preset (set by ${from})`, el);
    }
    // Styles > Colors. Kept back by the theme's CSS = it would change without that CSS, and does not with it.
    const kind = el === document.body ? ['color', 'background-color', 'Text and background']
      : /^H[1-6]$/.test(el.tagName) ? ['color', 'Headings']
        : el.matches('.wp-element-button') ? ['color', 'background-color', 'Buttons']
          : el.matches('a') && text ? ['color', 'Links'] : null;
    if (kind) for (const p of kind.slice(0, -1)) {
      checked++;
      if (elements[i][p] === base[i][p] && elementsBare[i][p] !== baseBare[i][p]) {
        // A preset in the theme's CSS still follows the palette, so the client has a way to change it.
        const follows = presets[i][p] !== base[i][p];
        add(follows ? notes : fails, `Styles > Colors > ${kind.at(-1)}: the theme's CSS keeps ${p} at ${base[i][p]}${follows ? ', a palette colour' : ''}`, el);
      }
    }
  });
  return { fails, notes, checked, drift, own: own.length, elements: els.length };
}

const result = await withPage(url, { width: o.width, height: 900 }, async (client) => {
  await sleep(600);
  const res = await client.send('Runtime.evaluate', { expression: `(${inPage.toString()})(${JSON.stringify(css)}, ${JSON.stringify(css.has)})`, returnByValue: true });
  if (res.exceptionDetails) throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text);
  return res.result.value;
});
if (result.error) { console.error(`styles-reach.mjs: ${result.error}`); process.exit(2); }

console.log(`# Styles reach: ${url} (${css.theme}) at ${o.width}px`);
console.log(`${result.elements} elements, ${result.checked} values checked, ${result.own} stylesheets of the theme`);
if (result.drift) console.log(`Warning: ${result.drift} values changed when the stylesheet was replaced by an unchanged copy. Make the JSON again for this site, and read the lines below with care.`);
for (const [name, list] of [['FAIL', result.fails], ['note', result.notes]]) {
  list.sort((a, b) => b.count - a.count);
  for (const f of list.slice(0, o.max)) console.log(`${name}  ${f.key}\n      ${f.count}x, first: ${f.at}`);
  if (list.length > o.max) console.log(`${name}  … and ${list.length - o.max} more kinds (--max)`);
}
console.log(`\n${result.fails.length} kind(s) of fault, ${result.notes.length} to judge`);
process.exit(result.fails.length ? 1 : 0);
