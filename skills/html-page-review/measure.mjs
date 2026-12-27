#!/usr/bin/env node
// html-page-review measure script.
//
// Measures elements on a live page (https:// or file://) at an exact viewport width, in
// headless Chrome, and prints JSON: per selector the box (x, y, w, h, right, bottom), a few
// computed styles and the text, plus the page's scroll width. Each item also reports its
// section's box, containment (does its right edge pass its parent's content edge or its grid
// cell's), the offset of its text inside its box and its index among its siblings — what
// parity.mjs compares beyond size. Optionally clicks or hovers an element first,
// so an open mobile menu or a hover colour can be measured.
//
// No npm packages: Node 22+ (built-in fetch and WebSocket) and Google Chrome or Chromium.
// It starts its own Chrome with a throwaway profile, never touches your browser, writes
// nothing but that profile (deleted on exit), and only reads the page.
//
// Usage:
//   node measure.mjs <url> [--width 390] [--height 844] [--click SEL] [--hover SEL]
//                          [--wait 600] [--props a,b,c] [--all] [--select SEL …]
//                          [--screenshot FILE.png [--full]]
//
// Example (open the mobile menu, measure its links and its CTA):
//   node measure.mjs https://example.test/ --width 390 \
//     --click '.wp-block-navigation__responsive-container-open' \
//     --select '.wp-block-navigation__responsive-container' \
//     --select '.is-menu-open .wp-block-navigation-item__content' --all
//
// --select   CSS selector to measure; repeat it. Reports the first match, or every match
//            with --all. Each item also carries what the parity checks need: the box of its
//            section, its parent's content-box right edge and grid cell right edge (with
//            overflowsParent / overflowsCell flags for containment), the offset of its text
//            inside its box (textOffset), and its index among its parent's children (domIndex).
// --section  Selector (a list is fine) for what counts as a section; each item reports the
//            box of its nearest match (default: section, header, footer, main .alignfull,
//            main > *).
// --click    Click this element (centre) after load, then wait --wait ms.
// --hover    Move the mouse onto this element after load (and after --click), then wait.
// --props    Computed styles to report (default: display, box-sizing, color,
//            background-color, font-size, font-weight, padding, margin, border-radius,
//            justify-content, align-items, transition).
// --width    Viewport width in CSS pixels; any width works, phones included (no 500px floor).
// --screenshot  Save a PNG of the page after the click/hover, at exactly --width CSS pixels,
//            with web fonts loaded and lazy images forced to load. --full captures the whole
//            page height instead of the viewport. Works for https:// and file:// alike, so no
//            frame.html is needed. Combine with --select to get numbers and a picture in one run.
// CHROME     Environment variable with the Chrome binary, if it is not in the default place.

import { writeFileSync } from 'node:fs';
import { sleep, withPage } from './chrome.mjs';

const DEFAULT_PROPS = [
  'display', 'box-sizing', 'color', 'background-color', 'font-size', 'font-weight',
  'padding', 'margin', 'border-radius', 'justify-content', 'align-items', 'transition',
];

// What counts as a section. .alignfull catches block themes whose full-width bands are divs.
const DEFAULT_SECTION = 'section, header, footer, main .alignfull, main > *';

function parseArgs(argv) {
  const o = { url: null, width: 1440, height: 900, click: null, hover: null, wait: 600, props: DEFAULT_PROPS, all: false, select: [], screenshot: null, full: false, section: DEFAULT_SECTION };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => { const v = argv[++i]; if (v === undefined) fail(`${a} needs a value`); return v; };
    if (a === '--width') o.width = parseInt(next(), 10);
    else if (a === '--height') o.height = parseInt(next(), 10);
    else if (a === '--click') o.click = next();
    else if (a === '--hover') o.hover = next();
    else if (a === '--wait') o.wait = parseInt(next(), 10);
    else if (a === '--props') o.props = next().split(',').map((s) => s.trim()).filter(Boolean);
    else if (a === '--select') o.select.push(next());
    else if (a === '--all') o.all = true;
    else if (a === '--section') o.section = next();
    else if (a === '--screenshot') o.screenshot = next();
    else if (a === '--full') o.full = true;
    else if (a === '-h' || a === '--help') { usage(); process.exit(0); }
    else if (a.startsWith('--')) fail(`unknown option ${a}`);
    else if (!o.url) o.url = a;
    else fail(`unexpected argument ${a}`);
  }
  if (!o.url) fail('missing <url>');
  if (!o.select.length && !o.screenshot) fail('give at least one --select, or --screenshot');
  if (o.full && !o.screenshot) fail('--full needs --screenshot');
  return o;
}

function usage() {
  console.log('node measure.mjs <url> [--width N] [--height N] [--click SEL] [--hover SEL] [--wait MS] [--props a,b] [--all] [--section SEL] [--select SEL ...] [--screenshot FILE.png [--full]]');
}

function fail(msg) {
  console.error(`measure.mjs: ${msg}`);
  usage();
  process.exit(2);
}

// Runs in the page. Returns plain data only.
function measureInPage(selectors, props, all, sectionSel) {
  const r = (n) => Math.round(n * 10) / 10;
  // Right edge of the element's grid cell, from the parent's resolved track sizes, or null
  // when the parent is not a left-packed row-flow grid or the placement does not resolve. A
  // numbered line (negative ones count from the end) gives the start column; an auto-placed
  // item gets the column its own left margin edge is in, so spanning siblings do not shift it.
  function gridCellRight(el) {
    const p = el.parentElement;
    if (!p) return null;
    const pcs = getComputedStyle(p);
    const ecs = getComputedStyle(el);
    if (!/grid/.test(pcs.display) || !/^row/.test(pcs.gridAutoFlow || 'row')) return null;
    if (!/^(normal|start|flex-start|left|stretch)$/.test(pcs.justifyContent)) return null;
    if (/absolute|fixed/.test(ecs.position)) return null;
    const tracks = pcs.gridTemplateColumns.split(/\s+/).map(parseFloat);
    if (!tracks.length || tracks.some((t) => !Number.isFinite(t))) return null;
    const gap = parseFloat(pcs.columnGap) || 0;
    const lefts = [];
    let x = p.getBoundingClientRect().left + (parseFloat(pcs.paddingLeft) || 0) + (parseFloat(pcs.borderLeftWidth) || 0);
    for (const t of tracks) { lefts.push(x); x += t + gap; }
    const parse = (v) => {
      const span = String(v).match(/^span\s+(\d+)$/);
      if (span) return { span: parseInt(span[1], 10) };
      if (v === 'auto') return {};
      if (!/^-?\d+$/.test(v)) return null; // named line or area
      const n = parseInt(v, 10);
      return { line: n < 0 ? tracks.length + 2 + n : n };
    };
    const s = parse(ecs.gridColumnStart), e = parse(ecs.gridColumnEnd);
    if (!s || !e) return null;
    const span = s.line && e.line ? Math.abs(e.line - s.line) || 1 : s.span || e.span || 1;
    let start;
    if (s.line && e.line) start = Math.min(s.line, e.line) - 1;
    else if (s.line) start = s.line - 1;
    else if (e.line) start = e.line - 1 - span;
    else {
      const left = el.getBoundingClientRect().left - (parseFloat(ecs.marginLeft) || 0);
      start = lefts.filter((l) => l <= left + 1).length - 1;
    }
    start = Math.min(Math.max(start, 0), tracks.length - 1);
    const end = Math.min(start + span, tracks.length) - 1;
    return r(lefts[end] + tracks[end]);
  }
  const out = {
    url: location.href,
    viewport: { width: innerWidth, height: innerHeight },
    scrollWidth: document.documentElement.scrollWidth,
    horizontalScroll: document.documentElement.scrollWidth > innerWidth,
    elements: {},
  };
  for (const sel of selectors) {
    let list;
    try { list = Array.from(document.querySelectorAll(sel)); } catch (e) { out.elements[sel] = { error: String(e) }; continue; }
    const take = all ? list : list.slice(0, 1);
    out.elements[sel] = {
      count: list.length,
      items: take.map((el) => {
        const b = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        const styles = {};
        for (const p of props) styles[p] = cs.getPropertyValue(p);
        const section = el.closest(sectionSel);
        const sb = section ? section.getBoundingClientRect() : null;
        const parent = el.parentElement;
        const pb = parent ? parent.getBoundingClientRect() : null;
        const pcs = parent ? getComputedStyle(parent) : null;
        const parentContentRight = pb ? r(pb.right - (parseFloat(pcs.paddingRight) || 0) - (parseFloat(pcs.borderRightWidth) || 0)) : null;
        const cellRight = gridCellRight(el);
        let textOffset = null;
        const range = document.createRange();
        range.selectNodeContents(el);
        const tr = range.getBoundingClientRect();
        if (tr.width > 0 || tr.height > 0) textOffset = { x: r(tr.left - b.left), y: r(tr.top - b.top) };
        return {
          text: (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 60),
          box: { x: r(b.left), y: r(b.top), w: r(b.width), h: r(b.height), right: r(b.right), bottom: r(b.bottom) },
          section: sb ? { x: r(sb.left), y: r(sb.top), w: r(sb.width), h: r(sb.height) } : null,
          containment: {
            parentContentRight,
            cellRight,
            overflowsParent: parentContentRight !== null && b.right > parentContentRight + 0.5,
            overflowsCell: cellRight !== null && b.right > cellRight + 0.5,
          },
          textOffset,
          domIndex: parent ? Array.prototype.indexOf.call(parent.children, el) : null,
          visible: b.width > 0 && b.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none',
          hovered: el.matches(':hover'),
          classes: typeof el.className === 'string' ? el.className.slice(0, 160) : '',
          styles,
        };
      }),
    };
  }
  return out;
}

async function centreOf(client, sel) {
  const res = await client.send('Runtime.evaluate', {
    expression: `(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return null; el.scrollIntoView({block:'center'}); const b = el.getBoundingClientRect(); return {x: b.left + b.width / 2, y: b.top + b.height / 2}; })()`,
    returnByValue: true,
  });
  const v = res.result.value;
  if (!v) throw new Error(`no element matches ${sel}`);
  return v;
}

async function main() {
  const o = parseArgs(process.argv.slice(2));
  await withPage(o.url, { width: o.width, height: o.height }, async (client) => {
    // Load what a real visitor would see: lazy images (they never enter a headless viewport)
    // and web fonts, then back to the top so the layout is the initial one.
    await client.send('Runtime.evaluate', {
      expression: `(async () => {
        document.querySelectorAll('img[loading="lazy"]').forEach((i) => { i.loading = 'eager'; });
        // Scroll through in viewport steps: Chrome starts a lazy image only near the viewport,
        // and a single jump to the bottom skips the ones in between.
        for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 120));
        }
        window.scrollTo(0, 0);
        await Promise.all(Array.from(document.images).map((i) => (i.decode ? i.decode().catch(() => {}) : Promise.resolve())));
        if (document.fonts) await document.fonts.ready;
      })()`,
      awaitPromise: true,
    });
    await sleep(800); // Interactivity API hydration
    if (o.click) {
      const c = await centreOf(client, o.click);
      for (const type of ['mousePressed', 'mouseReleased']) {
        await client.send('Input.dispatchMouseEvent', { type, x: c.x, y: c.y, button: 'left', clickCount: 1 });
      }
      await sleep(o.wait);
    }
    if (o.hover) {
      const c = await centreOf(client, o.hover);
      await client.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: c.x, y: c.y });
      await sleep(Math.max(o.wait, 400)); // let a hover transition finish
    }
    const res = await client.send('Runtime.evaluate', {
      expression: `(${measureInPage.toString()})(${JSON.stringify(o.select)}, ${JSON.stringify(o.props)}, ${o.all}, ${JSON.stringify(o.section)})`,
      returnByValue: true,
    });
    if (res.exceptionDetails) throw new Error(res.exceptionDetails.text);
    const data = res.result.value;
    data.actions = { click: o.click, hover: o.hover };
    if (o.screenshot) {
      const shot = { format: 'png', captureBeyondViewport: o.full };
      if (o.full) {
        const m = await client.send('Page.getLayoutMetrics');
        const h = Math.ceil((m.cssContentSize || m.contentSize).height);
        shot.clip = { x: 0, y: 0, width: o.width, height: h, scale: 1 };
      }
      const img = await client.send('Page.captureScreenshot', shot);
      writeFileSync(o.screenshot, Buffer.from(img.data, 'base64'));
      data.screenshot = { file: o.screenshot, full: o.full };
    }
    console.log(JSON.stringify(data, null, 1));
  });
}

main().catch((e) => { console.error(`measure.mjs: ${e.message}`); process.exit(1); });
