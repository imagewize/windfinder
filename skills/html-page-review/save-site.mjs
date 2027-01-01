#!/usr/bin/env node
// html-page-review: save pages of a live site as plain HTML files, to rebuild or compare them offline.
//
// Opens each page in its own headless Chrome (never yours, so never logged in), scrolls through it, and saves
// what the browser shows: one HTML file per page without scripts, and its CSS, images and fonts in assets/.
// The files use relative paths and open without a server, so the other scripts here can read them.
//
// It only reads. Requests other than GET are blocked while a page is open, forms are disabled in the copy, and
// known statistics and advertising hosts are never contacted. Only use it on a site you own or may rebuild:
// it stops without --allowed.
//
// No npm packages: Node 22+ and Google Chrome or Chromium.
//
// Usage:
//   node save-site.mjs <base-url> --out DIR --page / [--page /about/ …] --allowed
//                      [--remove SEL …] [--width 1280] [--delay 1000]
//
// --page     Path below the base URL. Becomes index.html, about.html, blog-first-post.html.
// --allowed  You confirm that you own the site or have permission to rebuild it.
// --remove   Take this element out of the copy, such as a cookie notice. Repeat it. The report lists elements
//            that float over the page.
// --width    Window width while saving. Styles that a script sets for one width stay in the copy.
// --delay    Pause between pages in ms.
//
// Writes DIR/saved-site.json: pages, files, what failed, what was left out. DIR must be new, empty or made by
// this script. Exits 1 when a page could not be saved; an image the site itself is missing is only reported.

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, posix } from 'node:path';
import { sleep, withPage } from './chrome.mjs';

const MAX_PAGES = 25;
const MAX_BYTES = 25 * 1024 * 1024;
const TRACKERS = /(^|\.)(google-analytics\.com|googletagmanager\.com|googlesyndication\.com|googleadservices\.com|doubleclick\.net|facebook\.net|hotjar\.com|clarity\.ms|segment\.(com|io)|plausible\.io|mixpanel\.com|stats\.wp\.com|pixel\.wp\.com|matomo\.cloud|hs-scripts\.com|hs-analytics\.net|licdn\.com|bat\.bing\.com|analytics\.tiktok\.com)$/;
const EXT = { 'text/css': 'css', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/avif': 'avif', 'image/gif': 'gif', 'image/svg+xml': 'svg', 'image/x-icon': 'ico', 'image/vnd.microsoft.icon': 'ico', 'font/woff2': 'woff2', 'font/woff': 'woff', 'font/ttf': 'ttf', 'font/otf': 'otf', 'application/font-woff2': 'woff2', 'application/font-woff': 'woff' };
const KNOWN = new Set([...Object.values(EXT), 'jpeg', 'eot']);

function stop(message) { console.error(message); process.exit(1); }

function parseArgs(argv) {
  const o = { base: null, out: null, pages: [], allowed: false, remove: [], width: 1280, delay: 1000 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const value = () => argv[++i] ?? stop(`${a} needs a value`);
    if (a === '--out') o.out = value();
    else if (a === '--page') o.pages.push(value());
    else if (a === '--allowed') o.allowed = true;
    else if (a === '--remove') o.remove.push(value());
    else if (a === '--width') o.width = Number(value());
    else if (a === '--delay') o.delay = Number(value());
    else if (!a.startsWith('--') && !o.base) o.base = a;
    else stop(`Unknown argument: ${a}`);
  }
  return o;
}

// Runs in the page. Loads what is lazy, then returns the floating elements.
async function settle() {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  for (const el of document.querySelectorAll('img[loading], iframe[loading]')) el.loading = 'eager';
  for (let y = 0, n = 0; y < document.documentElement.scrollHeight && n < 60; y += innerHeight * 0.8, n++) { scrollTo(0, y); await wait(120); }
  scrollTo(0, 0);
  await Promise.race([Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.complete || new Promise((r) => { i.onload = i.onerror = r; }))]), wait(10000)]);
  await wait(400);
  const floating = [];
  for (const el of document.body.querySelectorAll('*')) {
    if (getComputedStyle(el).position !== 'fixed' || el.parentElement.closest('[data-save-floating]')) continue;
    const r = el.getBoundingClientRect();
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || r.width * r.height < 2500) continue;
    el.setAttribute('data-save-floating', '');
    floating.push((el.id ? `#${CSS.escape(el.id)}` : `${el.localName}${[...el.classList].slice(0, 2).map((c) => `.${CSS.escape(c)}`).join('')}`) + ` (${Math.round(r.width)}x${Math.round(r.height)})`);
  }
  for (const el of document.querySelectorAll('[data-save-floating]')) el.removeAttribute('data-save-floating');
  return floating;
}

// Runs in the page. Turns the document into its saved form: @@n@@ stands for file n of the returned list.
function snapshot(remove, saved) {
  const assets = [];
  const notes = { scripts: [], embeds: [], media: [], forms: 0, removed: {} };
  const token = (url, base = document.baseURI) => {
    let abs;
    try { abs = new URL(url, base); } catch { return null; }
    if (!/^https?:$/.test(abs.protocol)) return null;
    abs.hash = '';
    let n = assets.indexOf(abs.href);
    if (n < 0) n = assets.push(abs.href) - 1;
    return `@@${n}@@`;
  };
  const css = (text) => text.replace(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)"']*))\s*\)/g, (all, a, b, c) => {
    const url = (a ?? b ?? c).trim();
    if (!url || /^(data:|#|about:|blob:)/i.test(url)) return all;
    const t = token(url);
    return t ? `url("${t}${url.match(/#.*$/)?.[0] ?? ''}")` : all;
  });
  const largest = (srcset) => {
    // A candidate is a URL without spaces, then an optional size. A comma may be part of the URL.
    const list = [...srcset.matchAll(/\s*(\S*[^\s,])(?:\s+([\d.]+)[wx])?\s*(?:,|$)/g)].map((m) => ({ url: m[1], size: Number(m[2] ?? 1) }));
    return list.sort((a, b) => b.size - a.size)[0]?.url;
  };

  for (const sel of remove) { const found = document.querySelectorAll(sel); notes.removed[sel] = found.length; for (const el of found) el.remove(); }

  // Styles that a script wrote are in the CSSOM only.
  for (const el of document.querySelectorAll('style')) {
    if (!el.textContent.trim() && el.sheet?.cssRules.length) el.textContent = [...el.sheet.cssRules].map((r) => r.cssText).join('\n');
  }
  for (const sheet of document.adoptedStyleSheets) {
    const el = document.createElement('style');
    el.textContent = [...sheet.cssRules].map((r) => r.cssText).join('\n');
    document.head.append(el);
  }
  for (const el of document.querySelectorAll('input, textarea, select, option')) el.removeAttribute('autofocus');

  for (const el of document.querySelectorAll('script')) {
    if (el.type === 'application/ld+json') continue;
    if (el.src) notes.scripts.push(el.src);
    el.remove();
  }
  for (const el of document.querySelectorAll('noscript, base, object, embed, meta[http-equiv="refresh" i], meta[http-equiv="Content-Security-Policy" i]')) el.remove();

  for (const el of document.querySelectorAll('link')) {
    const rel = el.rel.toLowerCase().split(/\s+/);
    if (rel.includes('stylesheet') && el.href) {
      if (el.disabled) { el.remove(); continue; }
      const t = token(el.href);
      if (t) el.setAttribute('href', t); else el.remove();
    } else if (rel.includes('icon')) {
      const t = token(el.href);
      if (t) el.setAttribute('href', t);
    } else if (rel.some((r) => /^(preload|prefetch|preconnect|dns-prefetch|prerender|modulepreload|manifest)$/.test(r))) { el.remove(); continue; }
    el.removeAttribute('integrity');
    el.removeAttribute('crossorigin');
  }
  for (const el of document.querySelectorAll('style')) el.textContent = css(el.textContent);

  for (const source of document.querySelectorAll('picture source')) {
    const url = source.srcset && largest(source.srcset);
    // A source for another width can be another crop. One for another file type only repeats the image.
    if (!source.media || !url) { source.remove(); continue; }
    source.setAttribute('srcset', token(url) ?? '');
    source.removeAttribute('sizes');
  }
  for (const img of document.querySelectorAll('img')) {
    const url = (img.srcset && largest(img.srcset)) || img.currentSrc || img.src;
    if (!url) continue;
    const t = token(url);
    if (t) img.setAttribute('src', t);
    img.removeAttribute('srcset');
    img.removeAttribute('sizes');
  }
  for (const el of document.querySelectorAll('input[type="image"][src]')) { const t = token(el.src); if (t) el.setAttribute('src', t); }
  for (const el of document.querySelectorAll('image[href], use[href]')) {
    const href = el.getAttribute('href');
    if (href.startsWith('#')) continue;
    const t = token(href);
    if (t) el.setAttribute('href', t + (href.match(/#.*$/)?.[0] ?? ''));
  }
  for (const el of document.querySelectorAll('video, audio')) {
    const src = el.currentSrc || el.src || el.querySelector('source')?.src;
    if (src) { notes.media.push(src); el.setAttribute('data-src', src); }
    el.removeAttribute('src');
    el.removeAttribute('autoplay');
    for (const s of el.querySelectorAll('source')) s.remove();
    if (el.poster) { const t = token(el.poster); if (t) el.setAttribute('poster', t); }
  }
  for (const el of document.querySelectorAll('iframe')) {
    if (el.src) { notes.embeds.push(el.src); el.setAttribute('data-src', el.src); }
    el.removeAttribute('src');
    el.removeAttribute('srcdoc');
  }

  for (const form of document.querySelectorAll('form')) { notes.forms++; form.setAttribute('action', '#'); form.setAttribute('method', 'get'); }
  for (const el of document.querySelectorAll('[formaction]')) el.removeAttribute('formaction');
  // Nonces and session tokens.
  for (const el of document.querySelectorAll('input[type="hidden"]')) el.removeAttribute('value');

  for (const a of document.querySelectorAll('a[href], area[href]')) {
    const href = a.getAttribute('href');
    if (href.startsWith('#')) continue;
    if (/^\s*javascript:/i.test(href)) { a.setAttribute('href', '#'); continue; }
    let url;
    try { url = new URL(href, document.baseURI); } catch { continue; }
    const key = (url.origin + url.pathname).replace(/\/$/, '');
    if (saved[key] && !url.search) a.setAttribute('href', saved[key] + url.hash);
    else a.setAttribute('href', url.href);
  }
  for (const el of document.querySelectorAll('*')) {
    for (const { name } of [...el.attributes]) if (/^on/i.test(name) || name === 'nonce') el.removeAttribute(name);
    if (el.hasAttribute('style') && /url\(/i.test(el.getAttribute('style'))) el.setAttribute('style', css(el.getAttribute('style')));
  }
  const shadow = [...document.querySelectorAll('*')].filter((el) => el.shadowRoot).length;
  return { html: `<!DOCTYPE html>\n${document.documentElement.outerHTML}\n`, assets, notes, shadow,
    title: document.title, description: document.querySelector('meta[name="description"]')?.content ?? '', words: (document.body.innerText.match(/\S+/g) ?? []).length };
}

const args = parseArgs(process.argv.slice(2));
if (!args.base || !args.out || !args.pages.length) stop('Usage: node save-site.mjs <base-url> --out DIR --page / [--page /about/ …] --allowed');
if (!args.allowed) stop('Only save a site that you own or have permission to rebuild. If that is so, run it again with --allowed.');
if (args.pages.length > MAX_PAGES) stop(`At most ${MAX_PAGES} pages in one run. Save one page of each kind, not every post.`);
if (!(args.width >= 320) || !(args.delay >= 0)) stop('--width must be 320 or more and --delay 0 or more');
let base;
try { base = new URL(args.base.endsWith('/') ? args.base : `${args.base}/`); } catch { stop(`Not an address: ${args.base}`); }
if (!/^https?:$/.test(base.protocol)) stop('The base URL must start with http:// or https://');

const manifestPath = join(args.out, 'saved-site.json');
if (existsSync(args.out) && readdirSync(args.out).length && !existsSync(manifestPath)) stop(`${args.out} is not empty and was not made by this script. Choose another folder.`);
if (existsSync(manifestPath) && JSON.parse(readFileSync(manifestPath, 'utf8')).base !== base.href) stop(`${args.out} holds another site. Choose another folder.`);

const clean = (s) => s.toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^[-.]+|[-.]+$/g, '').slice(0, 80);
const pages = args.pages.map((path) => {
  const url = new URL(path.replace(/^\/+/, ''), base);
  if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname)) stop(`${path} is not below ${base.href}`);
  const rest = url.pathname.slice(base.pathname.length).replace(/\/$/, '').replace(/\.html?$/, '');
  return { path, url: url.href, file: `${clean((rest + url.search).replace(/\//g, '-')) || 'index'}.html` };
});
const twice = pages.find((p, i) => pages.findIndex((q) => q.file === p.file) !== i);
if (twice) stop(`Two pages would both be saved as ${twice.file}`);
const saved = Object.fromEntries(pages.filter((p) => !new URL(p.url).search).map((p) => [p.url.replace(/\/$/, ''), p.file]));

const files = new Map(); // address -> promise of { file, bytes } or { error }
const names = new Map();

async function download(client, frameId, url) {
  const { resource } = await client.send('Network.loadNetworkResource', { frameId, url, options: { disableCache: false, includeCredentials: false } });
  if (!resource.success || resource.httpStatusCode >= 400) return { error: resource.httpStatusCode ? `HTTP ${resource.httpStatusCode}` : resource.netErrorName };
  const parts = [];
  let size = 0;
  for (;;) {
    const chunk = await client.send('IO.read', { handle: resource.stream });
    const part = Buffer.from(chunk.data, chunk.base64Encoded ? 'base64' : 'utf8');
    parts.push(part);
    size += part.length;
    if (size > MAX_BYTES) { await client.send('IO.close', { handle: resource.stream }); return { error: 'larger than 25 MB' }; }
    if (chunk.eof) break;
  }
  await client.send('IO.close', { handle: resource.stream });
  const type = Object.entries(resource.headers ?? {}).find(([k]) => k.toLowerCase() === 'content-type')?.[1].split(';')[0].trim().toLowerCase() ?? '';
  return { body: Buffer.concat(parts), type };
}

function nameFor(url, type, wanted) {
  const last = clean(decodeURIComponent(new URL(url).pathname.split('/').pop() || '')) || 'file';
  const own = last.match(/\.([a-z0-9]+)$/)?.[1];
  const ext = wanted ?? EXT[type] ?? (KNOWN.has(own) ? own : 'bin');
  const folder = ext === 'css' ? 'css' : /^(woff2?|ttf|otf|eot)$/.test(ext) ? 'fonts' : ext === 'bin' ? 'other' : 'images';
  let name = `assets/${folder}/${last.replace(/\.[a-z0-9]+$/, '')}.${ext}`;
  if (names.has(name) && names.get(name) !== url) name = name.replace(/(\.[a-z0-9]+)$/, `-${createHash('sha1').update(url).digest('hex').slice(0, 6)}$1`);
  names.set(name, url);
  return name;
}

function save(client, frameId, url, css = false) {
  if (!files.has(url)) files.set(url, fetchAndSave(client, frameId, url, css).catch((e) => ({ error: String(e.message ?? e) })));
  return files.get(url);
}

async function fetchAndSave(client, frameId, url, css, chain = []) {
  if (TRACKERS.test(new URL(url).hostname)) return { error: 'statistics host, not fetched' };
  const got = await download(client, frameId, url);
  if (got.error) return got;
  if (!css && /^text\/html/.test(got.type)) return { error: 'the site answers with a web page' };
  const file = nameFor(url, got.type, css ? 'css' : undefined);
  let body = got.body;
  if (css || got.type === 'text/css') {
    const folder = posix.dirname(file);
    // Comments go first: an address in one is not loaded.
    let text = body.toString('utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/@charset[^;]*;/gi, '');
    const found = [];
    const mark = (address, sheet) => {
      if (!address || /^(data:|#|about:|blob:)/i.test(address)) return null;
      try { return found.push({ url: new URL(address, url), sheet }) - 1; } catch { return null; }
    };
    text = text.replace(/@import\s+(?:url\(\s*)?["']?([^"')\s;]+)["']?\s*\)?/gi, (all, address) => { const n = mark(address, true); return n === null ? all : `@import "@@${n}@@"`; });
    text = text.replace(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)"']*))\s*\)/g, (all, a, b, c) => { const n = mark((a ?? b ?? c).trim(), false); return n === null ? all : `url("@@${n}@@")`; });
    for (const f of found) {
      const hash = f.url.hash;
      f.url.hash = '';
      if (f.sheet && (chain.includes(f.url.href) || f.url.href === url)) { f.to = 'about:blank'; continue; }
      if (f.sheet && !files.has(f.url.href)) files.set(f.url.href, fetchAndSave(client, frameId, f.url.href, true, [...chain, url]).catch((e) => ({ error: String(e.message ?? e) })));
      const r = await save(client, frameId, f.url.href, f.sheet);
      f.to = r.error ? missing(f.url.href) : posix.relative(folder, r.file) + hash;
    }
    body = Buffer.from(text.replace(/@@(\d+)@@/g, (_, n) => found[n].to));
  }
  const path = join(args.out, file);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, body);
  return { file, bytes: body.length };
}
// Points at nothing, so the copy never loads from the live site.
const missing = (url) => `missing/${clean(new URL(url).pathname.split('/').pop()) || 'file'}`;

async function savePage(page) {
  let status = 0;
  let refused = null;
  const blocked = new Set();
  return withPage(page.url, { width: args.width, height: 900, loadTimeout: 45000, before: async (client) => {
    client.on('Network.responseReceived', (e) => { if (e.type === 'Document' && !status) status = e.response.status; });
    client.on('Fetch.requestPaused', (e) => {
      const url = new URL(e.request.url);
      const answer = (method, extra = {}) => client.send(method, { requestId: e.requestId, ...extra }).catch(() => {});
      const main = e.resourceType === 'Document' && e.frameId === client.mainFrame;
      if (main && /^https?:$/.test(url.protocol) && (url.origin + url.pathname).replace(/\/$/, '') !== page.url.split('?')[0].replace(/\/$/, '')) {
        refused = url.href;
        return answer('Fetch.failRequest', { errorReason: 'Aborted' });
      }
      if (!/^(GET|HEAD)$/.test(e.request.method) || TRACKERS.test(url.hostname)) { blocked.add(`${e.request.method} ${url.origin}${url.pathname}`); return answer('Fetch.failRequest', { errorReason: 'BlockedByClient' }); }
      return answer('Fetch.continueRequest');
    });
    client.mainFrame = (await client.send('Page.getFrameTree')).frameTree.frame.id;
    await client.send('Fetch.enable', { patterns: [{ urlPattern: '*' }] });
  } }, async (client) => {
    if (status >= 400) throw new Error(`HTTP ${status}`);
    const run = async (fn, ...params) => {
      const r = await client.send('Runtime.evaluate', { expression: `(${fn})(${params.map((p) => JSON.stringify(p)).join(',')})`, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description?.split('\n')[0] ?? 'script error in the page');
      return r.result.value;
    };
    const floating = await run(settle);
    const shot = await run(snapshot, args.remove, saved);
    const sheets = new Set([...shot.html.matchAll(/<link\b[^>]*>/g)].filter((m) => /rel="[^"]*stylesheet/i.test(m[0])).map((m) => Number(m[0].match(/@@(\d+)@@/)?.[1])));
    const results = [];
    const queue = shot.assets.map((url, i) => [url, i]);
    await Promise.all(Array.from({ length: 4 }, async () => { for (let next; (next = queue.shift());) results[next[1]] = await save(client, client.mainFrame, next[0], sheets.has(next[1])); }));
    const html = shot.html.replace(/@@(\d+)@@/g, (_, n) => results[n].error ? missing(shot.assets[n]) : results[n].file);
    writeFileSync(join(args.out, page.file), html);
    return { ...page, title: shot.title, description: shot.description, words: shot.words, forms: shot.notes.forms, embeds: shot.notes.embeds, media: shot.notes.media, scripts: shot.notes.scripts, removed: shot.notes.removed, shadowRoots: shot.shadow, floating, blocked: [...blocked] };
  }).catch((e) => ({ ...page, error: refused ? `redirects to ${refused}` : String(e.message ?? e) }));
}

mkdirSync(args.out, { recursive: true });
const done = [];
for (const page of pages) {
  if (done.length) await sleep(args.delay);
  const r = await savePage(page);
  done.push(r);
  if (r.error) { console.log(`FAILED  ${page.url}: ${r.error}`); continue; }
  console.log(`saved   ${r.file}  ${r.words} words  ${r.title}`);
  for (const f of r.floating) console.log(`        floats over the page: ${f}. Use --remove if it is a cookie notice or a chat button`);
  for (const [sel, n] of Object.entries(r.removed)) if (!n) console.log(`        --remove ${sel}: not found`);
  if (r.words < 20) console.log('        almost no text: check that the page finished loading');
  if (r.shadowRoots) console.log(`        ${r.shadowRoots} element(s) with a shadow root: their content is not in the copy`);
  for (const e of r.embeds) console.log(`        embed left out: ${e}`);
  for (const m of r.media) console.log(`        video or audio left out: ${m}`);
}
const assets = [];
for (const [url, result] of files) assets.push({ url, ...(await result) });
const failed = assets.filter((a) => a.error);
for (const a of failed) console.log(`missing ${a.url}: ${a.error}`);
const fonts = assets.filter((a) => a.file?.startsWith('assets/fonts/')).length;
if (fonts) console.log(`${fonts} font file(s) saved: check their licence before you put them in a theme`);
writeFileSync(manifestPath, `${JSON.stringify({ base: base.href, saved: new Date().toISOString(), width: args.width, pages: done, assets }, null, 2)}\n`);
const bad = done.filter((p) => p.error).length;
console.log(`${done.length - bad} of ${done.length} page(s) saved, ${assets.length - failed.length} file(s), ${failed.length} missing. Details: ${manifestPath}`);
process.exit(bad ? 1 : 0);
