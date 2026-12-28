#!/usr/bin/env node
// Finds the photos a project needs in two steps, so that a person or a model with image support
// chooses them by eye before anything lands in images/:
//
//   node scripts/fetch-photos.mjs search scripts/photo-needs.json
//   node scripts/fetch-photos.mjs get 3 12 17
//
// search  Asks each need's source for candidates and writes photo-candidates/: small previews, a
//         numbered contact sheet (sheet.html) and candidates.json. Nothing goes into images/.
// get     Downloads the chosen tile numbers into images/ and prints one CREDITS.md row per photo.
//         A new search replaces the candidates and their numbers, so get what you want first.
//
// The needs file is a JSON array, one entry per slot in the design:
//   [{ "use": "hero", "query": "leather shoes workshop", "orientation": "landscape" },
//    { "use": "route", "query": "Eilandspolder", "source": "openverse" }]
// orientation: landscape | portrait | squarish. candidates: previews per need (default 8, max 20).
// source:
//   unsplash   (default) Mood photos. Needs UNSPLASH_ACCESS_KEY in the project's gitignored .env, or
//              in the environment; it is never taken from an argument and never printed. Free key:
//              https://unsplash.com/oauth/applications. A demo app allows 50 requests per hour; this
//              script uses 1 per need and 1 per downloaded photo.
//   openverse  Real places, buildings and events: openly licensed photos from Wikimedia Commons,
//              Flickr and others. No key, but only 10 searches a day per address (seen in the
//              response headers, December 2026). Only licences that allow commercial use and editing
//              are searched (CC0, public domain, CC BY, CC BY-SA). CC BY and CC BY-SA require a
//              visible credit on the site, and an edited CC BY-SA photo keeps that licence.
//              Openverse does not check licences itself: open the source page before publishing.
//              minWidth: skip smaller photos (default 1200).
//
// No packages, Node 18+. UNSPLASH_API_BASE and OPENVERSE_API_BASE override the API addresses, to
// test against a local mock.

import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = resolve(root, 'images');
const sheetDir = resolve(root, 'photo-candidates');
const listFile = resolve(sheetDir, 'candidates.json');
const maxWidth = Number(process.env.MAX_WIDTH) || 1600;
const unsplashApi = (process.env.UNSPLASH_API_BASE || 'https://api.unsplash.com').replace(/\/$/, '');
const openverseApi = (process.env.OPENVERSE_API_BASE || 'https://api.openverse.org').replace(/\/$/, '');
const agent = { 'User-Agent': 'windfinder-fetch-photos/1.0 (https://github.com/imagewize/windfinder)' };

function stop(message, code = 2) {
  console.error(message);
  process.exit(code);
}

function readEnvFile(file) {
  if (!existsSync(file)) return {};
  const out = {};
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    const m = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!m || line.trim().startsWith('#')) continue;
    out[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
  return out;
}

function unsplashHeaders() {
  const key = readEnvFile(resolve(root, '.env')).UNSPLASH_ACCESS_KEY || process.env.UNSPLASH_ACCESS_KEY;
  if (!key) {
    throw new Error('no UNSPLASH_ACCESS_KEY in <project>/.env or the environment. Create a (demo) app at ' +
      'https://unsplash.com/oauth/applications and put its Access Key there, or set "source": "openverse"');
  }
  return { ...agent, Authorization: `Client-ID ${key}`, 'Accept-Version': 'v1' };
}

async function getJson(url, headers, limit) {
  const res = await fetch(url, { headers });
  if (res.status === 429 || (res.status === 403 && limit.includes('Unsplash'))) throw new Error(`HTTP ${res.status}: rate limit reached (${limit}), try again later`);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${new URL(url).pathname}`);
  return { data: await res.json(), headers: res.headers };
}

async function getImage(url) {
  const res = await fetch(url, { headers: agent });
  if (!res.ok) throw new Error(`image HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const type = buf[0] === 0xff && buf[1] === 0xd8 ? 'jpg' : buf.subarray(1, 4).toString() === 'PNG' ? 'png' : buf.subarray(8, 12).toString() === 'WEBP' ? 'webp' : null;
  if (!type) throw new Error(`not a JPEG, PNG or WebP (${res.headers.get('content-type')})`);
  return { buf, type };
}

const slug = (name) => String(name ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '') || 'unknown';
const html = (text) => String(text ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cell = (text) => String(text ?? '').replace(/\s+/g, ' ').replace(/\|/g, '/').trim();
const shape = (w, h) => (w > h * 1.1 ? 'landscape' : h > w * 1.1 ? 'portrait' : 'square');

// Openverse cannot make previews of Wikimedia photos (HTTP 424, December 2026); Wikimedia's own work.
function openversePreviews(p) {
  const m = p.url.match(/^(https:\/\/upload\.wikimedia\.org\/wikipedia\/commons)\/(\w\/\w\w)\/([^/]+)$/);
  return m ? [`${m[1]}/thumb/${m[2]}/${m[3]}/500px-${m[3]}`, p.thumbnail] : [p.thumbnail];
}

async function firstImage(urls) {
  let error;
  for (const url of urls) {
    try { return await getImage(url); } catch (e) { error = e; }
  }
  throw error;
}

async function searchUnsplash(need, count) {
  const params = new URLSearchParams({ query: need.query, per_page: String(count), content_filter: 'high' });
  if (need.orientation) params.set('orientation', need.orientation);
  const { data } = await getJson(`${unsplashApi}/search/photos?${params}`, unsplashHeaders(), 'Unsplash demo apps allow 50 requests per hour');
  return data.results.map((p) => ({
    source: 'unsplash', id: p.id, title: p.alt_description ?? '', creator: p.user?.name ?? '',
    width: p.width, height: p.height, previews: [p.urls.small], download: p.links.download_location,
    page: `https://unsplash.com/photos/${p.id}`, license: 'Unsplash License', licenseUrl: 'https://unsplash.com/license',
  }));
}

async function searchOpenverse(need, count) {
  const params = new URLSearchParams({ q: need.query, license: 'cc0,pdm,by,by-sa', page_size: '20' });
  const ratio = { landscape: 'wide', portrait: 'tall', squarish: 'square' }[need.orientation];
  if (ratio) params.set('aspect_ratio', ratio);
  const { data, headers } = await getJson(`${openverseApi}/v1/images/?${params}`, agent, 'Openverse allows 10 searches a day without registration');
  const left = headers.get('x-ratelimit-available-anon_search');
  if (left !== null) console.log(`       Openverse searches left today: ${left}`);
  const minWidth = need.minWidth ?? 1200;
  const large = data.results.filter((p) => p.width >= minWidth);
  if (large.length < data.results.length) console.log(`       skipped ${data.results.length - large.length} narrower than ${minWidth}px (set "minWidth" to change)`);
  const names = { cc0: 'CC0', pdm: 'Public domain' };
  return large.slice(0, count).map((p) => ({
    source: 'openverse', id: p.id, title: p.title ?? '', creator: p.creator ?? '',
    width: p.width, height: p.height, previews: openversePreviews(p), download: p.url,
    page: p.foreign_landing_url, license: names[p.license] ?? `CC ${p.license.toUpperCase()} ${p.license_version}`, licenseUrl: p.license_url,
  }));
}

async function search(needsPath) {
  if (!needsPath) stop('Usage: node scripts/fetch-photos.mjs search <needs.json>');
  const gitignore = existsSync(resolve(root, '.gitignore')) ? readFileSync(resolve(root, '.gitignore'), 'utf8') : '';
  if (existsSync(resolve(root, '.env')) && !/^\/?\.env\s*$/m.test(gitignore)) stop('Refusing to run: .env exists but is not listed in .gitignore. Add ".env" there first.');

  const needs = JSON.parse(readFileSync(resolve(needsPath), 'utf8'));
  const sources = { unsplash: searchUnsplash, openverse: searchOpenverse };
  for (const need of needs) {
    if (!need.query) stop(`A need has no "query": ${JSON.stringify(need)}`);
    if (!sources[need.source ?? 'unsplash']) stop(`Unknown source "${need.source}": use unsplash or openverse`);
  }

  rmSync(sheetDir, { recursive: true, force: true });
  mkdirSync(sheetDir, { recursive: true });
  const all = [];
  const sections = [];
  let failed = 0;
  for (const need of needs) {
    const label = need.use || need.query;
    const source = need.source ?? 'unsplash';
    const tiles = [];
    try {
      const found = await sources[source](need, Math.min(need.candidates ?? 8, 20));
      if (!found.length) throw new Error(`nothing found for "${need.query}"`);
      for (const photo of found) {
        try {
          const { buf, type } = await firstImage(photo.previews);
          const n = all.length + 1;
          const file = `${n}.${type}`;
          writeFileSync(resolve(sheetDir, file), buf);
          all.push({ n, use: label, ...photo });
          tiles.push(`<figure><img src="${file}" alt=""><figcaption><b>${n}</b> ${photo.width}×${photo.height}<br>${html(photo.creator).slice(0, 60)}<br>${html(photo.license)}</figcaption></figure>`);
        } catch (e) {
          console.error(`       no preview for ${photo.page}: ${e.message}`);
        }
      }
      if (!tiles.length) throw new Error('no preview could be loaded');
      console.log(`ok     ${label}: ${tiles.length} candidates from ${source}, tiles ${all.length - tiles.length + 1}-${all.length}`);
    } catch (e) {
      failed++;
      console.error(`FAILED ${label}: ${e.message}`);
    }
    if (tiles.length) sections.push(`<h2>${html(label)} <small>${html(source)}: ${html(need.query)}</small></h2>\n<div>${tiles.join('\n')}</div>`);
  }
  writeFileSync(listFile, JSON.stringify(all, null, 2));
  writeFileSync(resolve(sheetDir, 'sheet.html'), `<!doctype html><meta charset="utf-8"><title>Photo candidates</title>
<style>body{font:14px/1.35 system-ui,sans-serif;margin:16px;width:1240px}h2{margin:20px 0 8px}small{font-weight:400;color:#555}div{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}figure{margin:0}img{width:100%;height:200px;object-fit:contain;background:#eee}b{font-size:24px}</style>
${sections.join('\n')}
`);
  console.log(`\n${all.length} candidates. Look at ${resolve(sheetDir, 'sheet.html')}, then run: node scripts/fetch-photos.mjs get <numbers>`);
  process.exit(failed ? 1 : 0);
}

async function get(numbers) {
  if (!numbers.length) stop('Usage: node scripts/fetch-photos.mjs get <tile number> [<tile number> …]');
  if (!existsSync(listFile)) stop('No photo-candidates/candidates.json: run "search" first.');
  const all = JSON.parse(readFileSync(listFile, 'utf8'));
  const picks = numbers.map((n) => all.find((p) => String(p.n) === n) ?? stop(`No tile ${n} in photo-candidates/candidates.json`));
  mkdirSync(outDir, { recursive: true });
  const rows = [];
  let failed = 0;
  for (const p of picks) {
    try {
      let url = p.download;
      if (p.source === 'unsplash') {
        // Unsplash asks API clients to call this endpoint when a photo is used.
        const { data } = await getJson(p.download, unsplashHeaders(), 'Unsplash demo apps allow 50 requests per hour');
        url = `${data.url}${data.url.includes('?') ? '&' : '?'}w=${maxWidth}&q=80&fm=jpg`;
      }
      const { buf, type } = await getImage(url);
      const name = `${slug(p.creator)}-${p.source === 'unsplash' ? p.id : p.id.slice(0, 8)}-${p.source}.${type}`;
      writeFileSync(resolve(outDir, name), buf);
      rows.push(`| \`${name}\` | ${shape(p.width, p.height)} | ${cell(p.use)} | ${cell(p.creator)} | ${p.page} | [${p.license}](${p.licenseUrl}) |`);
      console.log(`ok     ${p.n}: ${name}  ${(buf.length / 1024).toFixed(0)} kB`);
    } catch (e) {
      failed++;
      console.error(`FAILED ${p.n}: ${e.message}`);
    }
  }
  if (rows.length) console.log(`\nRows for images/CREDITS.md (fill in what each photo shows):\n\n${rows.join('\n')}`);
  process.exit(failed ? 1 : 0);
}

const [command, ...rest] = process.argv.slice(2);
if (command === 'search') await search(rest[0]);
else if (command === 'get') await get(rest);
else stop('Usage: node scripts/fetch-photos.mjs search <needs.json> | get <tile numbers>');
