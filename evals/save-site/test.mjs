#!/usr/bin/env node
// Checks html-page-review/save-site.mjs against a small site with everything that goes wrong on real ones.
// No model and no WordPress: needs Node 22+ and Chrome, and runs in CI.
//
//   node evals/save-site/test.mjs
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { withPage } from '../../skills/html-page-review/chrome.mjs';

const script = new URL('../../skills/html-page-review/save-site.mjs', import.meta.url).pathname;
const svg = (c, w = 40) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="30"><rect width="${w}" height="30" fill="${c}"/></svg>`;
const hits = []; // every request the site gets
let cdn = '';
let site = '';

const home = () => `<!DOCTYPE html><html><head><title>Bakery</title><meta name="description" content="Bread">
<base href="/shop/"><link rel="stylesheet" href="main.css?ver=1" integrity="sha256-AAAA" crossorigin><link rel="preload" href="never.woff2" as="font">
<style>.inline{background:url('img/inline.svg')}@media (max-width:500px){.inline{background:url(img/phone.svg)}}</style>
<script src="https://www.google-analytics.com/analytics.js"></script><script type="application/ld+json">{"@type":"Bakery"}</script></head>
<body onload="window.x=1"><header><a href="/shop/about/#team">About</a> <a href="/shop/other/">Other</a> <a href="javascript:alert(1)">Menu</a></header>
<main><h1>Fresh bread</h1><p>${'Words about bread and rolls. '.repeat(10)}</p>
<img id="set" alt="" width="40" height="30" srcset="img/small.svg 100w, img/big.svg?a=1,2 800w" sizes="40px" src="img/small.svg">
<picture><source media="(max-width:500px)" srcset="img/crop.svg"><source type="image/webp" srcset="img/other.webp"><img id="pic" alt="" src="img/pic.svg"></picture>
<div style="height:3000px"></div><img id="lazy" alt="" loading="lazy" src="img/lazy.svg"><img id="js" alt="" data-src="img/js.svg"><img id="gone" alt="" src="img/gone.svg">
<div class="inline" style="background-image:url(&quot;img/attr.svg&quot;)">x</div><div id="drawn"></div><div class="cdn">y</div>
<form action="/shop/send" method="post"><input type="hidden" name="_wpnonce" value="secret123"><input name="email"></form>
<iframe src="/shop/frame/"></iframe><video src="film.mp4" autoplay></video></main>
<div id="cookie" style="position:fixed;bottom:0;left:0;width:100%;height:120px;background:#fff">Cookies?</div>
<script>document.getElementById('drawn').textContent='Drawn by a script';
new IntersectionObserver((e,o)=>{if(e[0].isIntersecting){const i=document.getElementById('js');i.src=i.dataset.src;o.disconnect()}}).observe(document.getElementById('js'));
const s=document.createElement('style');document.head.append(s);s.sheet.insertRule('#drawn{color:rgb(1, 2, 3)}');
fetch('/shop/track',{method:'POST',body:'hit'}).catch(()=>{});navigator.sendBeacon('/shop/beacon','hit');</script></body></html>`;

const handler = (req, res) => {
  hits.push(`${req.method} ${req.url}`);
  const send = (type, body, status = 200, more = {}) => { res.writeHead(status, { 'Content-Type': type, ...more }); res.end(body); };
  const path = req.url.split('?')[0];
  if (path === '/shop/') return send('text/html', home());
  if (path === '/shop/about/') return send('text/html', `<!DOCTYPE html><title>About</title><link rel="stylesheet" href="/shop/main.css?ver=1"><h1>About</h1><p>${'We bake. '.repeat(20)}</p><a href="/shop/">Home</a>`);
  if (path === '/shop/noslash') return send('', '', 301, { Location: '/shop/noslash/' });
  if (path === '/shop/noslash/') return send('text/html', `<title>Slash</title><p>${'word '.repeat(30)}</p>`);
  if (path === '/shop/away/') return send('', '', 302, { Location: `${cdn}/elsewhere/` });
  if (path === '/shop/login-only/') return send('', '', 302, { Location: '/shop/about/' });
  if (path === '/shop/error/') return send('text/html', '<p>broken</p>', 500);
  if (path === '/shop/main.css') return send('text/css', `@import "sub/more.css"; /* url(img/comment.svg) */ @font-face{font-family:F;src:url(font.woff2) format("woff2")} h1{color:rgb(200, 0, 0)} .cdn{background:url("${cdn}/photo.svg")}`);
  if (path === '/shop/sub/more.css') return send('text/css', '@import url("../main.css?ver=1"); p{background:url(../img/more.svg)}');
  if (path === '/shop/font.woff2') return send('font/woff2', 'notafont');
  if (path === '/shop/img/gone.svg') return send('text/html', '<p>Not found</p>', 404);
  if (path.endsWith('.svg')) return send('image/svg+xml', svg('#a23', path.includes('big') ? 80 : 40));
  return send('text/html', '<p>Not found</p>', 404);
};
const listen = () => new Promise((r) => { const s = createServer(handler); s.listen(0, '127.0.0.1', () => r(s)); });
const servers = [await listen(), await listen()];
site = `http://127.0.0.1:${servers[0].address().port}/shop/`;
cdn = `http://localhost:${servers[1].address().port}`;

const tmp = mkdtempSync(join(tmpdir(), 'save-site-'));
const run = (...args) => new Promise((done) => {
  const p = spawn(process.execPath, [script, ...args]);
  let out = '';
  p.stdout.on('data', (d) => { out += d; });
  p.stderr.on('data', (d) => { out += d; });
  p.on('close', (code) => done({ code, out }));
});
let failed = 0;
const check = (label, ok, detail = '') => { if (!ok) failed++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${ok || !detail ? '' : `\n      ${detail}`}`); };

const refused = await run(site, '--out', join(tmp, 'no'), '--page', '/');
check('without --allowed nothing is fetched', refused.code === 1 && !hits.length && !existsSync(join(tmp, 'no')), refused.out);
mkdirSync(join(tmp, 'mine'));
writeFileSync(join(tmp, 'mine', 'notes.txt'), 'keep');
const other = await run(site, '--out', join(tmp, 'mine'), '--page', '/', '--allowed');
check('a folder with other files is refused', other.code === 1 && !hits.length && readFileSync(join(tmp, 'mine', 'notes.txt'), 'utf8') === 'keep', other.out);
const outside = await run(site, '--out', join(tmp, 'no'), '--page', '../admin/', '--allowed');
check('a page outside the base URL is refused', outside.code === 1 && !hits.length, outside.out);

const out = join(tmp, 'ok');
const good = await run(site, '--out', out, '--page', '/', '--page', '/about/', '--page', '/noslash', '--remove', '#cookie', '--delay', '0', '--allowed');
const html = existsSync(join(out, 'index.html')) ? readFileSync(join(out, 'index.html'), 'utf8') : '';
const made = (f) => existsSync(join(out, 'assets', f));
check('three pages saved, exit 0', good.code === 0 && made('css/main.css') && existsSync(join(out, 'about.html')) && existsSync(join(out, 'noslash.html')), good.out);
const posts = hits.filter((h) => !/^(GET|HEAD) /.test(h));
check('the site got no POST or beacon', !posts.length, posts.join(', '));
check('no script, event handler or javascript: link left', html && !/<script(?! type="application\/ld)/.test(html) && !/onload=|javascript:/.test(html));
check('structured data and text drawn by a script are kept', html.includes('"Bakery"') && html.includes('Drawn by a script'));
check('a style rule that a script added is kept', html.includes('rgb(1, 2, 3)'));
check('the form cannot send and its hidden value is gone', html.includes('action="#"') && !html.includes('secret123'));
check('the largest srcset image, also with a comma in its address', /id="set"[^>]*src="assets\/images\/big\.svg"/.test(html) && !/srcset="img/.test(html), html.match(/<img id="set"[^>]*>/)?.[0]);
check('the phone crop of a picture is kept', made('images/crop.svg') && /media="\(max-width:500px\)" srcset="assets\/images\/crop\.svg"/.test(html));
check('images that load on scroll are saved', made('images/lazy.svg') && made('images/js.svg'));
check('images from CSS, a style attribute, a phone rule and another host', ['inline', 'attr', 'phone', 'more', 'photo'].every((n) => made(`images/${n}.svg`)));
check('an address in a CSS comment is not fetched', !hits.some((h) => h.includes('comment.svg')));
check('a missing image is reported and is no failure', /missing .*gone\.svg: HTTP 404/.test(good.out));
check('links between saved pages are local, others are not', html.includes('href="about.html#team"') && html.includes(`href="${site}other/"`));
check('--remove took the cookie notice out', html && !html.includes('Cookies?'));
check('embed and video are left out and reported', good.out.includes('embed left out') && good.out.includes('video or audio left out'));

const bad = await run(site, '--out', join(tmp, 'bad'), '--page', '/', '--page', '/nothing/', '--page', '/away/', '--page', '/login-only/', '--page', '/error/', '--delay', '0', '--allowed');
check('missing, redirected and broken pages fail, exit 1', bad.code === 1 && /nothing\/: HTTP 404/.test(bad.out) && /away\/: redirects to http:\/\/localhost/.test(bad.out) && /login-only\/: redirects to .*about/.test(bad.out) && /error\/: HTTP 500/.test(bad.out), bad.out);
check('the other site is not contacted for a redirected page', !hits.some((h) => h.includes('elsewhere')));
check('the good page of that run is still saved', existsSync(join(tmp, 'bad', 'index.html')) && !existsSync(join(tmp, 'bad', 'nothing.html')));
check('a cookie notice is pointed out', /floats over the page: #cookie/.test(bad.out), bad.out);

// The copy has to work alone: no request may leave it, at phone width either.
if (html) {
  const asked = [];
  const seen = await withPage(`file://${join(out, 'index.html')}`, { width: 390, height: 800, before: async (c) => c.on('Network.requestWillBeSent', (e) => asked.push(e.request.url)) }, async (c) => (await c.send('Runtime.evaluate', { returnByValue: true, expression: `({ h1: getComputedStyle(document.querySelector('h1')).color, set: document.querySelector('#set').naturalWidth, js: document.querySelector('#js').naturalWidth, pic: document.querySelector('#pic').currentSrc })` })).result.value);
  const left = asked.filter((u) => !/^(file|data|about):/.test(u));
  check('the copy loads nothing from the network', asked.length > 5 && !left.length, left.join(', '));
  check('the copy has its CSS and its images', seen.h1 === 'rgb(200, 0, 0)' && seen.set === 80 && seen.js === 40 && seen.pic.endsWith('crop.svg'), JSON.stringify(seen));
}
for (const s of servers) s.close();
rmSync(tmp, { recursive: true, force: true });
console.log(`\n${failed} check(s) failed`);
process.exit(failed ? 1 : 0);
