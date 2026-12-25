#!/usr/bin/env node
// html-page-review design token script.
//
// Reads the custom properties a page defines on :root (or html/body) and
//   1. with one URL: prints them as proposed theme.json presets;
//   2. with two URLs: checks that the live WordPress site serves the same values, and says for
//      each token whether the name still means the same, means something else, or is missing.
//
// Values are resolved in Chrome at several widths, so 17px, 1.0625rem and a clamp() compare by
// what they come out as, and a fixed size that WordPress made fluid shows up. Colours compare by
// their pixels, font families by their first family. It only reads the pages and writes nothing.
//
// Usage:
//   node design-tokens.mjs <prototype>                    proposed theme.json presets
//   node design-tokens.mjs <prototype> <live> [--widths 390,820,1440] [--map 'color/secondary=tertiary' …]
//
// --widths  Viewport widths in CSS pixels at which values are compared (default 390,820,1440).
// --map     A deliberate rename: the source token, "=", the slug that carries its value on the
//           site, in the same group, or a full property name such as --wp--custom--color--cream.
//           Repeat it. The value is still checked, under the new name.
//
// Exit code: 0 when the comparison has nothing to judge, 1 when it has, 2 on a usage or page error.
// CHROME    Environment variable with the Chrome binary, if it is not in the default place.

import { sleep, withPage } from './chrome.mjs';

const GROUPS = ['color', 'gradient', 'font-family', 'font-size', 'spacing', 'border-radius', 'shadow'];
const USAGE = "node design-tokens.mjs <prototype> [<live>] [--widths 390,820,1440] [--map 'color/secondary=tertiary' ...]";

function fail(msg) {
  console.error(`design-tokens.mjs: ${msg}`);
  console.error(USAGE);
  process.exit(2);
}

function parseArgs(argv) {
  const o = { urls: [], widths: [390, 820, 1440], map: new Map() };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => { const v = argv[++i]; if (v === undefined) fail(`${a} needs a value`); return v; };
    if (a === '--widths') {
      o.widths = next().split(',').map((n) => parseInt(n, 10));
      if (o.widths.some((n) => !(n > 0))) fail('--widths needs numbers, for example 390,1440');
    } else if (a === '--map') {
      const m = next().match(/^([a-z-]+)\/([^=]+)=(.+)$/);
      if (!m || !GROUPS.includes(m[1])) fail(`--map needs group/slug=slug, with group one of ${GROUPS.join(', ')}`);
      o.map.set(`${m[1]}/${m[2]}`, m[3]);
    } else if (a === '-h' || a === '--help') { console.log(USAGE); process.exit(0); }
    else if (a.startsWith('--')) fail(`unknown option ${a}`);
    else o.urls.push(a);
  }
  if (o.urls.length < 1 || o.urls.length > 2) fail('give one URL to extract, two to compare');
  if (o.map.size && o.urls.length < 2) fail('--map needs a live URL to compare with');
  return o;
}

// Runs in the page. Returns every custom property defined on :root, html or body, with its group
// and its resolved value at the current width.
function readTokens() {
  const names = new Set();
  const skipped = [];
  const walk = (rules) => {
    for (const r of rules) {
      if (r.style && /(^|,)\s*(:root|html|body)\s*(,|$)/.test(r.selectorText || '')) {
        for (const p of r.style) if (p.startsWith('--')) names.add(p);
      }
      if (r.styleSheet) { try { walk(r.styleSheet.cssRules); } catch (e) { skipped.push(r.href); } }
      else if (r.cssRules) walk(r.cssRules);
    }
  };
  for (const s of document.styleSheets) {
    try { walk(s.cssRules); } catch (e) { skipped.push(s.href); }
  }

  const probe = document.createElement('div');
  document.body.appendChild(probe);
  const base = { position: 'fixed', display: 'block', padding: '0', border: '0', 'min-width': '0', 'max-width': 'none', transition: 'none', animation: 'none' };
  for (const [k, v] of Object.entries(base)) probe.style.setProperty(k, v, 'important');
  const resolve = (prop, value, read = prop) => {
    probe.style.setProperty(prop, value, 'important');
    const out = getComputedStyle(probe).getPropertyValue(read);
    probe.style.removeProperty(prop);
    return out;
  };
  const ctx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  const pixel = (value) => {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = resolve('color', value);
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    const hex = '#' + [r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('');
    return a === 255 ? hex : `${hex} at ${Math.round(a / 2.55)}%`;
  };
  const groupOf = (name, value) => {
    const preset = name.match(/^--wp--preset--(color|gradient|font-family|font-size|spacing|border-radius|shadow)--(.+)$/);
    if (preset) return { group: preset[1], slug: preset[2], preset: true };
    if (name.startsWith('--wp--') && !name.startsWith('--wp--custom--')) return null;
    const is = (prop) => CSS.supports(prop, value);
    const has = (re) => re.test(name);
    let group = null;
    if (is('color')) group = 'color';
    else if (/gradient\(/.test(value) && is('background-image')) group = 'gradient';
    else if (has(/shadow/i) && is('box-shadow')) group = 'shadow';
    else if (has(/radius|rounded/i) && is('border-radius')) group = 'border-radius';
    else if (has(/font|family|typeface/i) && /[a-z]{3}/i.test(value) && !is('font-size') && /[,"']/.test(value)) group = 'font-family';
    else if (is('width') && /\d/.test(value)) {
      if (has(/line-height|letter|tracking|weight/i)) group = null;
      else if (has(/font-?size|text|type|(^|-)fs-|size-(h\d|body)/i)) group = 'font-size';
      else if (has(/spac|gap|gutter|pad|margin/i)) group = 'spacing';
    }
    const strip = /^(wp--custom--)?((color|colour|clr|gradient|shadow|border-radius|radius|rounded|font-family|font-size|font|text|fs|spacing|space)-+)?/i;
    const slug = name.slice(2).replace(strip, '').split('--').pop().toLowerCase() || 'default';
    return { group, slug, preset: false };
  };

  const css = getComputedStyle(document.body);
  const tokens = [];
  for (const name of names) {
    const value = css.getPropertyValue(name).trim();
    const g = groupOf(name, value);
    if (!g) continue;
    let resolved = value.replace(/\s+/g, ' ');
    if (g.group === 'color') resolved = pixel(value);
    else if (g.group === 'gradient') resolved = resolve('background-image', value);
    else if (g.group === 'shadow') resolved = resolve('box-shadow', value);
    else if (g.group === 'border-radius') resolved = resolve('border-radius', value, 'border-top-left-radius');
    else if (g.group === 'font-family') resolved = value.split(',')[0].replace(/["']/g, '').trim().toLowerCase();
    else if (g.group === 'font-size') resolved = resolve('font-size', value);
    else if (g.group === 'spacing' && CSS.supports('width', value)) resolved = resolve('width', value);
    tokens.push({ name, value: value.replace(/\s+/g, ' '), ...g, resolved });
  }
  probe.remove();
  return { tokens, skipped };
}

// Tokens of one page, each with its resolved value per width.
async function tokensOf(url, widths) {
  return withPage(url, { width: widths[0], height: 900 }, async (client) => {
    const byName = new Map();
    let skipped = [];
    for (const width of widths) {
      await client.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false });
      await sleep(150);
      const res = await client.send('Runtime.evaluate', { expression: `(${readTokens.toString()})()`, returnByValue: true });
      if (res.exceptionDetails) throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text);
      skipped = res.result.value.skipped;
      for (const t of res.result.value.tokens) {
        if (!byName.has(t.name)) byName.set(t.name, { ...t, at: [], raw: [] });
        byName.get(t.name).at.push(t.resolved);
        byName.get(t.name).raw.push(t.value);
      }
    }
    // A web font stylesheet from another origin defines no tokens; anything else might.
    return { tokens: [...byName.values()], skipped: skipped.filter((h) => h && !/fonts\.(googleapis|bunny)|use\.typekit/.test(h)) };
  });
}

const sameOne = (a, b) => {
  const x = a.match(/^(-?[\d.]+)px$/), y = b.match(/^(-?[\d.]+)px$/);
  return x && y ? Math.abs(x[1] - y[1]) <= 0.1 : a === b;
};
const same = (a, b) => a.at.length === b.at.length && a.at.every((v, i) => sameOne(v, b.at[i]));
const short = (v) => v.replace(/(\d+\.\d{2})\d+px/g, '$1px');
const show = (t) => (t.at.every((v) => v === t.at[0]) ? short(t.at[0]) : t.at.map(short).join(' / '));
const label = (t) => (t.preset ? `${t.group}/${t.slug}` : t.name);
// WordPress puts a hyphen between letters and digits in a slug: 2xl is served as 2-xl.
const wpSlug = (s) => s.replace(/([a-z])(\d)/gi, '$1-$2').replace(/(\d)([a-z])/gi, '$1-$2').toLowerCase();
const title = (s) => s.split('-').filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');

function extract({ tokens, skipped }, url, widths) {
  const out = [`# Tokens of ${url}`, ''];
  const by = Object.fromEntries(GROUPS.map((g) => [g, []]));
  const notes = [], left = [];
  for (const t of tokens) {
    if (!t.group) { left.push(t); continue; }
    const slug = wpSlug(t.slug);
    const taken = by[t.group].find((x) => x.slug === slug);
    if (taken) { notes.push(`${t.name}: slug "${slug}" is already used by ${taken.from}; give it another slug by hand (value ${t.value})`); continue; }
    if (!t.preset) notes.push(`${t.name} is not a WordPress preset name; proposed as ${t.group}/${slug}`);
    else if (slug !== t.slug) notes.push(`${t.name}: WordPress serves this slug as "${slug}", so use --wp--preset--${t.group}--${slug} in the CSS`);
    // A token redefined in a media query has several values, a preset has one.
    const value = t.raw[widths.indexOf(Math.max(...widths))];
    if (t.raw.some((v) => v !== value)) notes.push(`${t.name} changes in a media query (${t.raw.map((v, i) => `${v} at ${widths[i]}px`).join(', ')}); the widest is proposed, so write a clamp() or keep it in the CSS`);
    by[t.group].push({ slug, value, from: t.name });
  }
  const list = (g, key) => by[g].map((x) => ({ name: title(x.slug), slug: x.slug, [key]: x.value }));
  const settings = {};
  if (by.color.length || by.gradient.length) {
    settings.color = {};
    if (by.color.length) Object.assign(settings.color, { defaultPalette: false, palette: list('color', 'color') });
    if (by.gradient.length) Object.assign(settings.color, { defaultGradients: false, gradients: list('gradient', 'gradient') });
  }
  if (by['font-size'].length || by['font-family'].length) {
    settings.typography = {};
    if (by['font-size'].length) Object.assign(settings.typography, { fluid: false, defaultFontSizes: false, fontSizes: list('font-size', 'size') });
    if (by['font-family'].length) settings.typography.fontFamilies = list('font-family', 'fontFamily');
  }
  if (by.spacing.length) settings.spacing = { defaultSpacingSizes: false, spacingScale: { steps: 0 }, spacingSizes: list('spacing', 'size') };
  if (by['border-radius'].length) settings.border = { radiusSizes: list('border-radius', 'size') };
  if (by.shadow.length) settings.shadow = { defaultPresets: false, presets: list('shadow', 'shadow') };

  out.push('Proposed theme.json settings. A proposal: merge it by hand, and keep the slugs your blocks read.', '');
  out.push('```json', JSON.stringify({ settings }, null, 2), '```', '');
  const empty = GROUPS.filter((g) => !by[g].length && g !== 'gradient');
  if (empty.length) out.push(`No tokens on :root for: ${empty.join(', ')}. If the design uses them, the values are in its CSS rules; read them there.`, '');
  if (by['font-family'].length) out.push('Font families need their files too: bundle the woff2 and add fontFace to each family.', '');
  if (notes.length) out.push('Names to check:', ...notes.map((n) => `- ${n}`), '');
  if (left.length) out.push('Not proposed, no matching preset group:', ...left.map((t) => `- ${t.name}: ${t.value}`), '');
  if (skipped.length) out.push('Stylesheets from another origin that could not be read:', ...skipped.map((s) => `- ${s}`), '');
  return out.join('\n').trimEnd();
}

function compare(a, b, o) {
  const site = new Map(b.tokens.map((t) => [t.name, t]));
  if (!b.tokens.some((t) => t.preset)) throw new Error(`${o.urls[1]} defines no --wp--preset--* values; is it a WordPress page?`);
  const known = new Set(a.tokens.filter((t) => t.group).map((t) => `${t.group}/${t.slug}`));
  for (const k of o.map.keys()) if (!known.has(k)) throw new Error(`--map ${k}: the prototype has no such token`);

  const r = { clash: [], missing: [], renamed: [], same: [], other: [] };
  for (const t of a.tokens) {
    if (!t.group) { r.other.push(`${t.name}: ${t.value}`); continue; }
    const preset = (slug) => site.get(`--wp--preset--${t.group}--${slug}`);
    const twins = b.tokens.filter((x) => x.group === t.group && same(t, x)).map(label);
    const elsewhere = twins.length ? `the value is on the site as ${twins.join(', ')}` : 'the value is nowhere on the site';
    const mapped = o.map.get(`${t.group}/${t.slug}`);
    const named = site.get(t.name) || (t.preset ? preset(wpSlug(t.slug)) : undefined);
    if (mapped) {
      const x = mapped.startsWith('--') ? site.get(mapped) : preset(mapped);
      const target = mapped.startsWith('--') ? mapped : `${t.group}/${mapped}`;
      if (!x) r.missing.push(`${label(t)} ${show(t)}: mapped to ${target}, which the site does not define; ${elsewhere}`);
      else if (!same(t, x)) r.clash.push(`${label(t)} ${show(t)}: mapped to ${target}, which is ${show(x)}; ${elsewhere}`);
      else r.renamed.push(`${label(t)} ${show(t)} → ${label(x)} (mapped)${named && !same(t, named) ? `; the site's own ${label(named)} is ${show(named)}, so never copy the name` : ''}`);
    } else if (named && same(t, named)) {
      r.same.push(label(t));
    } else if (named) {
      const fixed = t.at.every((v) => v === t.at[0]) && !named.at.every((v) => v === named.at[0]);
      r.clash.push(`${label(t)}: prototype ${show(t)}, site ${show(named)}; ${elsewhere}${fixed && t.group === 'font-size' ? '. A fixed size became fluid: set "fluid": false' : ''}`);
    } else if (twins.length) {
      r.renamed.push(`${label(t)} ${show(t)} → ${twins.join(', ')}`);
    } else {
      r.missing.push(`${label(t)} ${show(t)}`);
    }
  }
  const out = [`# Tokens: prototype = ${o.urls[0]}`, `#         site      = ${o.urls[1]}`, `# Values at ${o.widths.join(' / ')}px where they differ by width`, ''];
  const section = (head, items) => { if (items.length) out.push(`## ${head} (${items.length})`, ...items.map((i) => `- ${i}`), ''); };
  section('Same name, different value: CSS copied by name gets the wrong value', r.clash);
  section('Missing: the site has no token with this name or this value', r.missing);
  section('Same value under another name: use the new name in the design layer', r.renamed);
  if (r.same.length) out.push(`## Same name and value (${r.same.length})`, `- ${r.same.join(', ')}`, '');
  section('Not compared, no matching preset group', r.other);
  section('Stylesheets from another origin that could not be read', [...a.skipped, ...b.skipped]);
  const judge = r.clash.length + r.missing.length;
  out.push(judge
    ? `${judge} to judge. A deliberate rename is confirmed with --map 'group/slug=slug'; a token the build does not need can stay missing.`
    : 'Nothing to judge: every prototype token has its value on the site.');
  return { text: out.join('\n'), judge };
}

async function main() {
  const o = parseArgs(process.argv.slice(2));
  const a = await tokensOf(o.urls[0], o.widths);
  if (!a.tokens.length) throw new Error(`${o.urls[0]} defines no custom properties on :root`);
  if (o.urls.length === 1) { console.log(extract(a, o.urls[0], o.widths)); return; }
  const res = compare(a, await tokensOf(o.urls[1], o.widths), o);
  console.log(res.text);
  process.exitCode = res.judge ? 1 : 0;
}

main().catch((e) => { console.error(`design-tokens.mjs: ${e.message}`); process.exit(2); });
