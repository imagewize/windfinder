#!/usr/bin/env node
// html-page-review editor parity script.
//
// Compares a page on the front end with the same template or page in the WordPress editor, at
// the same canvas width, and prints what differs per section: the gap above it, its size, and the
// place and size of the elements with a class of their own inside it. A block can pass validation
// and still look broken in the editor, because the editor's HTML is not the front end's:
// <InnerBlocks /> adds two wrapper divs, and the canvas body has no .home or .single class.
//
// It logs in with WP_USER and WP_PASS, from the environment or a .env in the current folder. Use
// it on a local or test site. It opens the editor and never saves. Node 22+ and Chrome only.
//
// Usage:
//   node editor-parity.mjs <front-end-url> (--template theme//slug | --post ID)
//                          [--widths 390,820,1280] [--sections SEL] [--tolerance 8] [--max 6]
//                          [--exact] [--screenshot PREFIX]
//
// Example:
//   node editor-parity.mjs https://example.test/ --template my-theme//front-page
//
// --template    Template to open in the Site Editor, as <theme>//<slug>. Needs WordPress 6.8+.
// --post        Or: the ID of a page or post to open in the post editor.
// --widths      Widths of the editor canvas and of the front end, in CSS pixels (default
//               390,820,1280). One login and one editor load serve them all.
// --sections    Selector for the sections, valid on both sides. Default: the children of <main>
//               (or of the post content), past wrappers that hold a single element.
// --tolerance   Percent of the section's width (or of an element's height) that is reported
//               (default 8). Differences under 16px are not listed either. Every section says how
//               many smaller differences were left out, and how large they are.
// --exact       List every difference of more than 1px. Use it for a last check, or when a section
//               has smaller differences you cannot explain. Replaces --tolerance.
// --max         Elements listed per section (default 6). Outer elements come first.
// --screenshot  Also save PREFIX-<width>-front.png and PREFIX-<width>-editor.png (first screen).
//
// Reading the result: many lines in one section usually have one cause, so start with the first.
// Expected: a form shortcode shows as a text field, empty fields show placeholders.

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { sleep, withPage } from './chrome.mjs';

const USAGE = 'node editor-parity.mjs <front-end-url> (--template theme//slug | --post ID) [--widths 390,820,1280] [--sections SEL] [--tolerance 8] [--max 6] [--exact] [--screenshot PREFIX]';
const MIN_PX = 16;

function fail(msg) {
  console.error(`editor-parity.mjs: ${msg}\n${USAGE}`);
  process.exit(2);
}

function parseArgs(argv) {
  const o = { url: null, template: null, post: null, widths: '390,820,1280', sections: null, tol: 8, max: 6, exact: false, screenshot: null };
  const names = { '--template': 'template', '--post': 'post', '--widths': 'widths', '--sections': 'sections', '--tolerance': 'tol', '--max': 'max', '--screenshot': 'screenshot' };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') { console.log(USAGE); process.exit(0); }
    if (a === '--exact') o.exact = true;
    else if (names[a]) {
      const v = argv[++i];
      if (v === undefined) fail(`${a} needs a value`);
      o[names[a]] = v;
    } else if (a.startsWith('--')) fail(`unknown option ${a}`);
    else if (!o.url) o.url = a;
    else fail(`unexpected argument ${a}`);
  }
  o.widths = o.widths.split(',').map(Number);
  if (o.widths.some((w) => !Number.isInteger(w) || w <= 0)) fail('--widths needs whole numbers, such as 390,820,1280');
  for (const k of ['tol', 'max']) {
    o[k] = Number(o[k]);
    if (!Number.isFinite(o[k]) || o[k] <= 0) fail(`--${k === 'tol' ? 'tolerance' : k} needs a positive number`);
  }
  if (!o.url) fail('missing <front-end-url>');
  if (!o.template === !o.post) fail('give either --template or --post');
  if (o.template && !/^[^/]+\/\/.+$/.test(o.template)) fail('--template needs <theme>//<slug>');
  if (o.post && !/^\d+$/.test(o.post)) fail('--post needs a numeric ID');
  return o;
}

function credentials() {
  const env = { ...process.env };
  if (existsSync('.env')) {
    for (const line of readFileSync('.env', 'utf8').split('\n')) {
      const m = line.match(/^\s*(WP_USER|WP_PASS)\s*=\s*(.*?)\s*$/);
      if (m && !env[m[1]]) env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
    }
  }
  if (!env.WP_USER || !env.WP_PASS) fail('set WP_USER and WP_PASS in the environment or in .env');
  return { user: env.WP_USER, pass: env.WP_PASS };
}

// The site's root, so a site in a subfolder works: read from the page, not guessed from the URL.
function siteRootInPage() {
  const link = document.querySelector('link[rel="https://api.w.org/"]');
  return link ? link.href.replace(/(wp-json\/?|(index\.php)?\?rest_route=.*)$/, '') : `${location.origin}/`;
}

// Runs in the page, for both sides. Returns plain data only.
function measureInPage(inEditor, sectionSelector) {
  const doc = inEditor ? document.querySelector('iframe[name="editor-canvas"]')?.contentDocument : document;
  if (!doc) return { error: 'no editor canvas' };
  const view = doc.defaultView;
  const real = (el) => (inEditor ? el.matches('.wp-block') : !el.matches('script, style, link, template'));
  const kids = (el) => Array.from(el.children).filter(real);
  let sections;
  if (sectionSelector) sections = Array.from(doc.querySelectorAll(sectionSelector));
  else {
    let root = doc.querySelector('main') || doc.querySelector('.wp-block-post-content') || doc.querySelector('.is-root-container');
    if (!root) return { error: 'no <main> or post content; use --sections' };
    while (kids(root).length === 1 && kids(kids(root)[0]).length > 0) root = kids(root)[0];
    sections = kids(root);
  }
  const ignore = /^(wp-|is-|has-|align|size-|block-|components-|rich-text|editor-|admin-|screen-reader|wpcf7|attachment-)/;
  const box = (el) => { const b = el.getBoundingClientRect(); return { x: b.left + view.scrollX, y: b.top + view.scrollY, w: b.width, h: b.height }; };
  const own = (el) => Array.from(el.classList).filter((c) => !ignore.test(c));
  return {
    width: view.innerWidth,
    height: view.innerHeight,
    sections: sections.map((s) => {
      const byClass = {};
      for (const el of s.querySelectorAll('[class], img')) {
        if (el.closest('form, .wpcf7')) continue; // a form shortcode is not rendered in the editor
        for (const c of el.matches('img') ? ['img'] : own(el)) (byClass[c] ||= []).push(box(el));
      }
      const block = Array.from(s.classList).find((c) => /^wp-block-(?!group$)/.test(c) && !c.includes('is-layout'));
      return { name: own(s).find((c) => !c.includes('--')) || block || s.tagName.toLowerCase(), box: box(s), byClass };
    }),
  };
}

function compare(front, editor, o) {
  const out = [];
  const px = (n) => `${Math.round(n)}px`;
  if (front.sections.length !== editor.sections.length) {
    out.push(`- section count: front ${front.sections.length}, editor ${editor.sections.length}; compared in order, so check --sections first`);
  }
  let total = out.length, small = 0;
  const n = Math.min(front.sections.length, editor.sections.length);
  for (let i = 0; i < n; i++) {
    const f = front.sections[i], e = editor.sections[i];
    const lines = [];
    let hidden = 0, largest = 0;
    const limit = (base) => (o.exact ? 1 : Math.max(MIN_PX, base * o.tol / 100));
    const off = (a, b, base) => Math.abs(a - b) > limit(base);
    // Left out, but counted: a difference within the tolerance can still be a rule that is missing.
    const note = (...diffs) => {
      const d = Math.max(...diffs.map(Math.abs));
      if (d > 1) { hidden++; largest = Math.max(largest, d); }
    };
    // The gap above, not the page position: one tall section would mark every section below it.
    const gap = (side) => side.sections[i].box.y - (i ? side.sections[i - 1].box.y + side.sections[i - 1].box.h : 0);
    // The post editor shows no header, so the top of the page cannot match there.
    if (i || !o.post) {
      if (off(gap(front), gap(editor), 0)) lines.push(`${i ? 'gap above' : 'top of the first section'}: front ${px(gap(front))}, editor ${px(gap(editor))}`);
      else note(gap(front) - gap(editor));
    }
    for (const [name, k] of [['width', 'w'], ['height', 'h']]) {
      if (off(f.box[k], e.box[k], f.box[k])) lines.push(`${name}: front ${px(f.box[k])}, editor ${px(e.box[k])}`);
      else note(f.box[k] - e.box[k]);
    }
    const found = [];
    for (const [cls, boxes] of Object.entries(f.byClass)) {
      const others = e.byClass[cls] || [];
      const name = cls === 'img' ? 'image' : `.${cls}`;
      const seen = boxes.filter((b) => b.w > 0 && b.h > 0).length;
      if (!seen) continue; // hidden on the front end: placeholders in the editor are expected
      if (others.length !== boxes.length) {
        found.push({ area: Infinity, text: `${name}: front ${boxes.length}, editor ${others.length}` });
        continue;
      }
      for (let k = 0; k < boxes.length; k++) {
        const a = boxes[k], b = others[k];
        if (!(a.w > 0 && a.h > 0)) continue;
        const ax = a.x - f.box.x, ay = a.y - f.box.y, bx = b.x - e.box.x, by = b.y - e.box.y;
        if (b.w > 0 && b.h > 0 && !off(ax, bx, f.box.w) && !off(ay, by, f.box.h) && !off(a.w, b.w, f.box.w) && !off(a.h, b.h, a.h)) {
          note(ax - bx, ay - by, a.w - b.w, a.h - b.h);
          continue;
        }
        const show = (x, y, r) => `${Math.round(r.w)}x${Math.round(r.h)} at ${Math.round(x)},${Math.round(y)}`;
        found.push({ area: a.w * a.h, text: `${name}${boxes.length > 1 ? ` #${k + 1}` : ''}: front ${show(ax, ay, a)}, editor ${b.w > 0 && b.h > 0 ? show(bx, by, b) : 'not visible'}` });
      }
    }
    found.sort((a, b) => b.area - a.area);
    lines.push(...found.slice(0, o.max).map((x) => x.text));
    if (found.length > o.max) lines.push(`… and ${found.length - o.max} more elements`);
    total += lines.length;
    small += hidden;
    out.push(`\n## ${i + 1}. ${f.name}`, ...(lines.length ? lines.map((l) => `- ${l}`) : [o.exact ? 'No differences over 1px.' : 'No differences beyond the tolerance.']));
    if (hidden) out.push(`(${hidden} smaller difference${hidden === 1 ? '' : 's'} not listed, up to ${px(largest)})`);
  }
  return { text: out.join('\n'), total, small };
}

async function main() {
  const o = parseArgs(process.argv.slice(2));
  const cred = credentials();
  const results = await withPage(o.url, { width: 1280, height: 900 }, async (client) => {
    const run = async (fn, ...args) => {
      const res = await client.send('Runtime.evaluate', { expression: `(${fn.toString()})(${args.map((a) => JSON.stringify(a)).join(', ')})`, returnByValue: true, awaitPromise: true });
      if (res.exceptionDetails) throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text);
      return res.result.value;
    };
    const goto = async (url) => {
      const loaded = client.once('Page.loadEventFired', 60000);
      const nav = await client.send('Page.navigate', { url });
      if (nav.errorText) throw new Error(`navigation failed: ${nav.errorText}`);
      await loaded;
    };
    const resize = (width, height) => client.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    const shoot = async (file, clip) => {
      const img = await client.send('Page.captureScreenshot', { format: 'png', ...(clip ? { clip: { ...clip, scale: 1 } } : {}) });
      writeFileSync(file, Buffer.from(img.data, 'base64'));
    };

    const root = await run(siteRootInPage);
    // Two logins at the same moment can overwrite each other's session, so try again.
    let loggedIn = false;
    for (let i = 0; i < 3 && !loggedIn; i++) {
      if (i) await sleep(1500);
      await goto(`${root}wp-login.php`);
      const submitted = client.once('Page.loadEventFired', 60000);
      submitted.catch(() => {}); // a form error below must not leave this one unhandled
      await run((user, pass) => {
        const u = document.querySelector('#user_login'), p = document.querySelector('#user_pass');
        if (!u || !p) throw new Error('no login form');
        u.value = user;
        p.value = pass;
        document.querySelector('#wp-submit').click();
      }, cred.user, cred.pass);
      await submitted;
      if (await run(() => !!document.querySelector('#login_error'))) break; // wrong password: do not repeat it
      loggedIn = await run(() => !document.querySelector('#user_login'));
    }
    if (!loggedIn) throw new Error('login failed, check WP_USER and WP_PASS');

    await goto(o.template
      ? `${root}wp-admin/site-editor.php?canvas=edit&p=${encodeURIComponent(`/wp_template/${o.template}`)}`
      : `${root}wp-admin/post.php?post=${o.post}&action=edit`);
    // Patterns, template parts and server-rendered blocks arrive one by one: wait until the
    // canvas has kept the same number of elements and the same height for three seconds.
    const settle = async () => {
      let last = '', same = 0;
      for (let i = 0; i < 120 && same < 6; i++) {
        await sleep(500);
        const now = await run(() => {
          const d = document.querySelector('iframe[name="editor-canvas"]')?.contentDocument;
          if (!d || !d.querySelector('.wp-block') || d.querySelector('.components-spinner')) return '';
          d.querySelectorAll('img[loading="lazy"]').forEach((i) => { i.loading = 'eager'; });
          if (Array.from(d.images).some((i) => !i.complete)) return '';
          return `${d.querySelectorAll('*').length}/${d.documentElement.scrollHeight}`;
        });
        same = now && now === last ? same + 1 : 0;
        last = now;
      }
      if (same < 6) throw new Error('the editor canvas did not load or did not settle (is it iframed, and does the template exist?)');
    };
    await settle();
    const canvas = () => run(() => { const f = document.querySelector('iframe[name="editor-canvas"]'); return { w: f.contentWindow.innerWidth, h: f.contentWindow.innerHeight }; });
    const measured = [];
    for (const width of o.widths) {
      // The canvas is narrower than the window by the sidebars: widen the window by the difference.
      let win = width, size;
      for (let i = 0; i < 5; i++) {
        await resize(win, 1000);
        await sleep(700);
        size = await canvas();
        if (size.w === width) break;
        win += width - size.w;
      }
      await settle();
      size = await canvas();
      const editor = await run(measureInPage, true, o.sections);
      if (editor.error) throw new Error(editor.error);
      if (o.screenshot) {
        const clip = await run(() => {
          document.querySelectorAll('.components-modal__screen-overlay').forEach((m) => { m.style.display = 'none'; });
          const b = document.querySelector('iframe[name="editor-canvas"]').getBoundingClientRect();
          return { x: b.left, y: b.top, width: b.width, height: b.height };
        });
        await shoot(`${o.screenshot}-${width}-editor.png`, clip);
      }
      measured.push({ width, size, editor });
    }

    // Logged out, so the admin bar does not push the page down.
    await client.send('Network.clearBrowserCookies');
    for (const m of measured) {
      await resize(m.size.w, m.size.h);
      await goto(o.url);
      await run(async () => {
        document.querySelectorAll('img[loading="lazy"]').forEach((i) => { i.loading = 'eager'; });
        for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 120));
        }
        window.scrollTo(0, 0);
        await Promise.all(Array.from(document.images).map((i) => i.decode().catch(() => {})));
        await document.fonts.ready;
      });
      await sleep(800);
      m.front = await run(measureInPage, false, o.sections);
      if (m.front.error) throw new Error(m.front.error);
      if (o.screenshot) await shoot(`${o.screenshot}-${m.width}-front.png`);
    }
    return measured;
  });

  console.log(`# Editor parity: ${o.url}\n# Editor: ${o.template || `post ${o.post}`}`);
  let sum = 0, left = 0;
  for (const { width, front, editor } of results) {
    if (!front.sections.length || !editor.sections.length) throw new Error(`no sections found at ${width}px (front ${front.sections.length}, editor ${editor.sections.length}); use --sections`);
    const { text, total, small } = compare(front, editor, o);
    sum += total;
    left += small;
    console.log(`\n# ${width}px${editor.width === width ? '' : ` (the editor canvas came out at ${editor.width}px; both sides measured there)`}`);
    console.log(text.trimStart());
  }
  console.log(`\n${sum} line${sum === 1 ? '' : 's'} in total. Judge each: form shortcodes and placeholders look different in the editor by design.`);
  if (left) console.log(`${left} smaller difference${left === 1 ? '' : 's'} not listed: run again with --exact to see them.`);
}

main().catch((e) => { console.error(`editor-parity.mjs: ${e.message}`); process.exit(1); });
