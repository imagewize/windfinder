#!/usr/bin/env node
// html-page-review speed check.
//
// Loads a page as a phone on a slow connection in headless Chrome and prints JSON: what to fix
// (findings), LCP and the element behind it, layout shifts and what moved, requests and bytes by
// type, render-blocking files, the fonts used above the fold and whether they are preloaded,
// jQuery and slider libraries, and images that are too large. It reads the page, nothing else.
//
// Not a PageSpeed score: a local site has no real server, CDN or cache, so LCP and TTFB are for
// comparing before and after on the same machine. Run PageSpeed on the deployed site as well.
//
// No npm packages: Node 22+ and Google Chrome or Chromium, through chrome.mjs.
//
// Usage:
//   node perf.mjs <url> [--width 390] [--height 844] [--no-throttle] [--budget key=value …]
//
// Conditions: 390x844 at DPR 1.75, 150 ms latency per request, 1.6 Mbps down, CPU 4x slower,
// cache off. --no-throttle drops the network and CPU limits. --budget overrides a limit in
// BUDGET below, for example --budget totalKb=900 (repeat it for more).

import { sleep, withPage } from './chrome.mjs';

// fail = fix before launch, warn = decide. Lab limits, not field data. The weight limits come
// from four block themes built with the toolbox (Dec 2026): the lean ones loaded about 0.5 MB,
// 35 KB of script and 30 KB of CSS.
const BUDGET = {
  clsFail: 0.1, clsWarn: 0.02,
  lcpFail: 4000, lcpWarn: 2500,
  totalKb: 800, jsKb: 100, cssKb: 60, fontKb: 200, fontFiles: 4,
  blockingJsKb: 10, blockingCssFiles: 10, blockingCssKb: 50,
  fontPreloads: 3, domNodes: 1500,
};

function parseArgs(argv) {
  const o = { url: null, width: 390, height: 844, throttle: true, budget: { ...BUDGET } };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => { const v = argv[++i]; if (v === undefined) fail(`${a} needs a value`); return v; };
    if (a === '--width') o.width = parseInt(next(), 10);
    else if (a === '--height') o.height = parseInt(next(), 10);
    else if (a === '--no-throttle') o.throttle = false;
    else if (a === '--budget') {
      const [k, v] = next().split('=');
      if (!(k in BUDGET) || !Number.isFinite(Number(v))) fail(`unknown budget ${k}; keys: ${Object.keys(BUDGET).join(', ')}`);
      o.budget[k] = Number(v);
    } else if (a === '-h' || a === '--help') { usage(); process.exit(0); }
    else if (a.startsWith('--')) fail(`unknown option ${a}`);
    else if (!o.url) o.url = a;
    else fail(`unexpected argument ${a}`);
  }
  if (!o.url) fail('missing <url>');
  if (!/^https?:/.test(o.url)) fail('give the http(s) URL of the built site: network throttling does not apply to file://, so a mockup would look fast');
  return o;
}

function usage() {
  console.log('node perf.mjs <url> [--width N] [--height N] [--no-throttle] [--budget key=value ...]');
}

function fail(msg) {
  console.error(`perf.mjs: ${msg}`);
  usage();
  process.exit(2);
}

// Installed before the page's own scripts: collects the entries as they happen.
function observeInPage() {
  const store = window.__perf = { lcp: null, shifts: [], longTasks: [] };
  const name = (node) => {
    const el = node && (node.nodeType === 1 ? node : node.parentElement);
    if (!el) return null;
    const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/).filter(Boolean).slice(0, 3) : [];
    const text = (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    return el.tagName.toLowerCase() + (el.id ? `#${el.id}` : '') + cls.map((c) => `.${c}`).join('') + (text ? ` "${text}"` : '');
  };
  const watch = (type, fn) => {
    try { new PerformanceObserver((list) => list.getEntries().forEach(fn)).observe({ type, buffered: true }); } catch (e) { /* unsupported */ }
  };
  watch('largest-contentful-paint', (e) => {
    store.lcp = {
      time: e.startTime, element: name(e.element), tag: e.element ? e.element.tagName : null, url: e.url || null,
      loading: e.element ? e.element.getAttribute('loading') : null,
      fetchpriority: e.element ? e.element.getAttribute('fetchpriority') : null,
    };
  });
  watch('layout-shift', (e) => {
    if (e.hadRecentInput) return;
    const box = (r) => [r.x, r.y, r.width, r.height].map(Math.round);
    store.shifts.push({
      time: e.startTime, value: e.value,
      sources: (e.sources || []).slice(0, 3).map((s) => ({ element: name(s.node), from: box(s.previousRect), to: box(s.currentRect) })),
    });
  });
  watch('longtask', (e) => store.longTasks.push({ start: e.startTime, duration: e.duration }));
}

// Runs in the page after load, before any scrolling. Returns plain data only.
function collectInPage() {
  const nav = performance.getEntriesByType('navigation')[0] || {};
  const fcp = performance.getEntriesByName('first-contentful-paint')[0];

  // @font-face rules, to know which file a piece of text is set in.
  const faces = [];
  const walk = (rules, base) => {
    for (const rule of rules) {
      if (rule instanceof CSSFontFaceRule) {
        const src = rule.style.getPropertyValue('src');
        faces.push({
          family: rule.style.getPropertyValue('font-family').replace(/["']/g, '').trim().toLowerCase(),
          weight: rule.style.getPropertyValue('font-weight') || '400',
          style: rule.style.getPropertyValue('font-style') || 'normal',
          urls: [...src.matchAll(/url\(["']?([^"')]+)["']?\)/g)].map((m) => new URL(m[1], base).href),
        });
      } else if (rule.styleSheet) {
        try { walk(rule.styleSheet.cssRules, rule.styleSheet.href || base); } catch (e) { /* cross-origin */ }
      } else if (rule.cssRules) walk(rule.cssRules, base);
    }
  };
  for (const sheet of document.styleSheets) {
    try { walk(sheet.cssRules, sheet.href || document.baseURI); } catch (e) { /* cross-origin */ }
  }

  // Font settings of the text in the first screen.
  const used = new Map();
  const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = texts.nextNode(); node; node = texts.nextNode()) {
    const el = node.parentElement;
    if (!el || !node.textContent.trim() || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(el.tagName)) continue;
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const box = el.getBoundingClientRect();
    if (box.width < 2 || box.height < 2 || box.bottom <= 0 || box.top >= innerHeight || box.right <= 0 || box.left >= innerWidth) continue;
    const cs = getComputedStyle(el);
    const family = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim();
    const key = `${family}|${cs.fontWeight}|${cs.fontStyle}`;
    const entry = used.get(key) || { family, weight: Number(cs.fontWeight), style: cs.fontStyle, h1: false };
    if (el.closest('h1')) entry.h1 = true;
    used.set(key, entry);
  }

  const bytes = (sel) => [...document.querySelectorAll(sel)].reduce((n, el) => n + new Blob([el.textContent]).size, 0);
  const jq = window.jQuery;
  return {
    ttfb: nav.responseStart || 0,
    fcp: fcp ? fcp.startTime : null,
    lcp: window.__perf.lcp,
    shifts: window.__perf.shifts,
    longTasks: window.__perf.longTasks,
    blocking: performance.getEntriesByType('resource').filter((e) => e.renderBlockingStatus === 'blocking').map((e) => e.name),
    faces,
    usedFonts: [...used.values()],
    preloads: [...document.querySelectorAll('link[rel="preload"]')].map((l) => ({ as: l.as, href: l.href })),
    inlineCssKb: bytes('style') / 1024,
    inlineJsKb: bytes('script:not([src]):not([type="application/ld+json"])') / 1024,
    domNodes: document.getElementsByTagName('*').length,
    jquery: jq && jq.fn ? jq.fn.jquery : null,
    jqueryMigrate: Boolean(jq && jq.migrateVersion),
    sliders: [jq && jq.fn && jq.fn.slick && 'Slick', window.Swiper && 'Swiper', jq && jq.fn && jq.fn.owlCarousel && 'Owl Carousel', window.Splide && 'Splide'].filter(Boolean),
  };
}

// Runs in the page after scrolling it through, so lazy images have their real size.
async function imagesInPage() {
  for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight) {
    window.scrollTo(0, y);
    await new Promise((r) => setTimeout(r, 150));
  }
  window.scrollTo(0, 0);
  await Promise.all([...document.images].map((i) => Promise.race([i.decode().catch(() => {}), new Promise((r) => setTimeout(r, 5000))])));
  return [...document.images].map((img) => {
    const box = img.getBoundingClientRect();
    const cs = getComputedStyle(img);
    return {
      url: img.currentSrc || img.src,
      width: box.width, height: box.height,
      natural: [img.naturalWidth, img.naturalHeight],
      dpr: devicePixelRatio,
      top: box.top + scrollY,
      loading: img.getAttribute('loading'),
      sized: (img.hasAttribute('width') && img.hasAttribute('height')) || cs.aspectRatio !== 'auto' || /absolute|fixed/.test(cs.position),
    };
  });
}

// The @font-face rule the browser used for this text: a requested file of the family, the right
// style, then the weight closest to the one asked for.
function fileFor(font, faces, requested) {
  const distance = (face) => {
    const [lo, hi = lo] = face.weight.split(/\s+/).map((w) => (w === 'bold' ? 700 : w === 'normal' ? 400 : Number(w)));
    const gap = font.weight < lo ? lo - font.weight : font.weight > hi ? font.weight - hi : 0;
    return gap + (face.style.startsWith(font.style) ? 0 : 1000);
  };
  const found = faces
    .filter((f) => f.family === font.family.toLowerCase())
    .map((f) => ({ url: f.urls.find((u) => requested.has(u)), d: distance(f) }))
    .filter((f) => f.url)
    .sort((a, b) => a.d - b.d);
  return found.length ? found[0].url : null;
}

// Largest sum of shifts within one session window (gaps under 1 s, at most 5 s), as CLS counts.
function cls(shifts) {
  let best = 0, sum = 0, first = 0, last = 0;
  for (const s of shifts) {
    if (sum && s.time - last < 1000 && s.time - first < 5000) sum += s.value;
    else { sum = s.value; first = s.time; }
    last = s.time;
    best = Math.max(best, sum);
  }
  return best;
}

const kb = (n) => Math.round(n / 102.4) / 10;
const round = (n, d = 0) => (n === null || n === undefined ? null : Math.round(n * 10 ** d) / 10 ** d);

function report(o, page, images, requests, allSizes) {
  const origin = new URL(page.url).origin;
  const short = (u) => (u.startsWith(origin) ? u.slice(origin.length) : u);
  const list = requests.filter((r) => !/^(data|blob):/.test(r.url));
  const byType = {};
  for (const r of list) {
    const t = byType[r.type] || (byType[r.type] = { requests: 0, bytes: 0 });
    t.requests++;
    t.bytes += r.bytes;
  }
  const size = (type) => kb(byType[type] ? byType[type].bytes : 0);
  const sizeOf = new Map(list.map((r) => [r.url, r.bytes]));
  const total = kb(list.reduce((n, r) => n + r.bytes, 0));

  const blocking = page.blocking.map((u) => ({ file: short(u), kb: kb(sizeOf.get(u) || 0), type: list.find((r) => r.url === u)?.type || null }));
  const blockingCss = blocking.filter((b) => b.type === 'Stylesheet');
  const blockingJs = blocking.filter((b) => b.type === 'Script');

  const requested = new Set(list.map((r) => r.url));
  const preloaded = new Set(page.preloads.filter((p) => p.as === 'font').map((p) => p.href));
  const fonts = page.usedFonts.map((f) => {
    const url = fileFor(f, page.faces, requested);
    return { family: f.family, weight: f.weight, style: f.style, h1: f.h1, file: url ? short(url) : null, preloaded: url ? preloaded.has(url) : null };
  });
  const usedFiles = new Set(fonts.map((f) => f.file));

  const metrics = {
    ttfbMs: round(page.ttfb),
    fcpMs: round(page.fcp),
    lcpMs: page.lcp ? round(page.lcp.time) : null,
    cls: round(cls(page.shifts), 3),
    blockingTimeMs: round(page.longTasks.filter((t) => t.start >= (page.fcp || 0)).reduce((n, t) => n + Math.max(0, t.duration - 50), 0)),
  };

  const big = [], unsized = [];
  for (const img of images) {
    if (!img.width || !img.height) continue;
    // Icons sit in a box set by CSS; photos without dimensions are what shift a page.
    if (!img.sized && !/\.svg(\?|$)/i.test(img.url)) unsized.push(short(img.url));
    const [nw, nh] = img.natural;
    if (!nw || /\.svg(\?|$)/i.test(img.url)) continue;
    // object-fit: cover needs the longer side, so compare against whichever demands more pixels.
    const needed = Math.max(img.width, (img.height * nw) / nh) * img.dpr;
    const bytes = allSizes.get(img.url) || 0;
    if (nw > needed * 1.5 && bytes > 30 * 1024) big.push({ file: short(img.url), kb: kb(bytes), pixels: nw, needed: Math.round(needed) });
  }

  const findings = [];
  const add = (level, id, detail) => findings.push({ level, id, detail });
  const over = (value, limit, failLimit) => (failLimit !== undefined && value > failLimit ? 'fail' : value > limit ? 'warn' : null);
  const b = o.budget;
  const shifted = [...page.shifts].sort((x, y) => y.value - x.value);

  const clsLevel = over(metrics.cls, b.clsWarn, b.clsFail);
  if (clsLevel) add(clsLevel, 'cls', `layout shift ${metrics.cls}; largest moved: ${shifted[0].sources.map((s) => s.element).filter(Boolean).join(', ') || 'unknown'}`);
  const lcp = page.lcp;
  if (lcp) {
    const level = over(metrics.lcpMs, b.lcpWarn, b.lcpFail);
    if (level) add(level, 'lcp', `LCP ${metrics.lcpMs} ms on ${lcp.element}`);
    if (lcp.tag === 'IMG' && lcp.loading === 'lazy') add('fail', 'lcp-lazy', `the LCP image is lazy-loaded: ${lcp.element}`);
    if (lcp.tag === 'IMG' && lcp.fetchpriority !== 'high') add('warn', 'lcp-priority', `the LCP image has no fetchpriority="high": ${short(lcp.url || '')}`);
    if (lcp.tag !== 'IMG' && lcp.url) add('warn', 'lcp-background', `the LCP element is a CSS background image, found late: ${short(lcp.url)}`);
  }
  const remoteFonts = list.filter((r) => /fonts\.(googleapis|gstatic)\.com|use\.typekit\.net/.test(r.url));
  if (remoteFonts.length) add('fail', 'remote-fonts', `${remoteFonts.length} requests to a font host; self-host the files (speed, GDPR)`);
  const failed = list.filter((r) => (r.failed || r.status >= 400) && !r.url.endsWith('/favicon.ico'));
  if (failed.length) add('fail', 'failed-requests', failed.map((r) => `${r.status || 'error'} ${short(r.url)}`).slice(0, 5).join(', '));
  const shop = list.some((r) => r.type === 'Script' && r.url.includes('/plugins/woocommerce/'));
  if (page.jquery) add('warn', 'jquery', `jQuery ${page.jquery}${page.jqueryMigrate ? ' with Migrate' : ''} is loaded; ${shop ? 'WooCommerce scripts use it, so check which pages need them' : 'find the script that depends on it'}`);
  if (page.sliders.length) add('warn', 'slider', `${page.sliders.join(', ')} is loaded; CSS scroll-snap does this without a library`);
  const h1Late = fonts.filter((f) => f.h1 && f.preloaded === false);
  if (h1Late.length) add('warn', 'h1-font', `the H1 font is not preloaded: ${h1Late.map((f) => `${f.family} ${f.weight} (${f.file})`).join(', ')}`);
  const unused = [...preloaded].map(short).filter((f) => !usedFiles.has(f));
  if (unused.length) add('warn', 'preload-unused', `preloaded but not used in the first screen: ${unused.join(', ')}`);
  if (preloaded.size > b.fontPreloads) add('warn', 'preload-count', `${preloaded.size} fonts are preloaded; they compete with the LCP image`);
  if (blockingJs.reduce((n, s) => n + s.kb, 0) > b.blockingJsKb) add('warn', 'blocking-js', `render-blocking scripts: ${blockingJs.map((s) => `${s.file} (${s.kb} KB)`).join(', ')}`);
  const blockingCssKb = round(blockingCss.reduce((n, s) => n + s.kb, 0), 1);
  if (blockingCss.length > b.blockingCssFiles || blockingCssKb > b.blockingCssKb) add('warn', 'blocking-css', `${blockingCss.length} render-blocking stylesheets, ${blockingCssKb} KB`);
  const weights = [['totalKb', total, 'page'], ['jsKb', size('Script'), 'JavaScript'], ['cssKb', size('Stylesheet'), 'CSS'], ['fontKb', size('Font'), 'fonts']];
  for (const [key, value, what] of weights) if (value > b[key]) add('warn', key, `${what}: ${value} KB, budget ${b[key]} KB`);
  const fontFiles = byType.Font ? byType.Font.requests : 0;
  if (fontFiles > b.fontFiles) add('warn', 'fontFiles', `${fontFiles} font files, budget ${b.fontFiles}`);
  if (page.domNodes > b.domNodes) add('warn', 'domNodes', `${page.domNodes} DOM elements, budget ${b.domNodes}`);
  if (big.length) add('warn', 'image-size', `${big.length} image(s) more than 1.5x the pixels shown: ${big.slice(0, 3).map((i) => `${i.file} (${i.pixels}px for ${i.needed}px, ${i.kb} KB)`).join(', ')}`);
  if (unsized.length) add('warn', 'image-dimensions', `no width/height or aspect-ratio: ${unsized.slice(0, 5).join(', ')}`);
  findings.sort((x, y) => (x.level === y.level ? 0 : x.level === 'fail' ? -1 : 1));

  return {
    url: page.url,
    conditions: { width: o.width, height: o.height, throttled: o.throttle },
    findings,
    metrics,
    lcp: lcp ? { element: lcp.element, url: lcp.url ? short(lcp.url) : null, loading: lcp.loading, fetchpriority: lcp.fetchpriority } : null,
    shifts: shifted.slice(0, 3).map((s) => ({ atMs: round(s.time), value: round(s.value, 3), sources: s.sources })),
    weight: {
      totalKb: total, requests: list.length,
      byType: Object.fromEntries(Object.entries(byType).map(([t, v]) => [t, { requests: v.requests, kb: kb(v.bytes) }])),
      inlineCssKb: round(page.inlineCssKb, 1), inlineJsKb: round(page.inlineJsKb, 1), domNodes: page.domNodes,
    },
    renderBlocking: blocking,
    scripts: list.filter((r) => r.type === 'Script').map((r) => ({ file: short(r.url), kb: kb(r.bytes) })),
    fonts,
    thirdParty: [...new Set(list.map((r) => new URL(r.url).origin).filter((x) => x !== origin))],
  };
}

async function main() {
  const o = parseArgs(process.argv.slice(2));
  const requests = new Map();
  let pending = 0, quietSince = Date.now();

  const before = async (client) => {
    const done = (id, patch) => {
      const r = requests.get(id);
      if (!r || r.done) return;
      Object.assign(r, patch, { done: true });
      pending--;
      quietSince = Date.now();
    };
    client.on('Network.requestWillBeSent', (e) => {
      const known = requests.get(e.requestId);
      if (known) { known.url = e.request.url; return; } // redirect
      requests.set(e.requestId, { url: e.request.url, type: e.type || 'Other', bytes: 0, status: 0, done: false });
      pending++;
      quietSince = Date.now();
    });
    client.on('Network.responseReceived', (e) => { const r = requests.get(e.requestId); if (r) Object.assign(r, { status: e.response.status, type: e.type }); });
    client.on('Network.loadingFinished', (e) => done(e.requestId, { bytes: e.encodedDataLength }));
    // A cancelled request (a video poster, a replaced srcset candidate) is not an error.
    client.on('Network.loadingFailed', (e) => done(e.requestId, { failed: !e.canceled }));
    await client.send('Page.addScriptToEvaluateOnNewDocument', { source: `(${observeInPage.toString()})()` });
    if (o.throttle) {
      await client.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
      await client.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    }
  };

  const options = { width: o.width, height: o.height, mobile: o.width < 768, scale: o.width < 768 ? 1.75 : 1, reducedMotion: false, loadTimeout: 90000, before };
  await withPage(o.url, options, async (client) => {
    const run = async (fn) => {
      const res = await client.send('Runtime.evaluate', { expression: `(${fn.toString()})()`, awaitPromise: true, returnByValue: true });
      if (res.exceptionDetails) throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text);
      return res.result.value;
    };
    // Late CSS, web fonts and scripts move things after load: wait for two quiet seconds.
    const start = Date.now();
    while ((pending > 0 || Date.now() - quietSince < 2000) && Date.now() - start < 20000) await sleep(200);
    const page = await run(collectInPage);
    page.url = (await run(() => location.href));
    const initial = [...requests.values()].map((r) => ({ ...r }));
    const images = await run(imagesInPage);
    // Weight is what the first load cost; image sizes also need what scrolling fetched.
    const allSizes = new Map([...requests.values()].map((r) => [r.url, r.bytes]));
    const data = report(o, page, images, initial, allSizes);
    console.log(JSON.stringify(data, null, 1));
  });
}

main().catch((e) => { console.error(`perf.mjs: ${e.message}`); process.exit(1); });
