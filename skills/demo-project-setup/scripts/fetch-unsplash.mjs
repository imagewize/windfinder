#!/usr/bin/env node
// Searches Unsplash for the photos a project needs and downloads them into images/ under
// Unsplash's own download names (<photographer>-<photo-id>-unsplash.jpg), so step 7 of the
// demo-project-setup skill can fill CREDITS.md from the filenames.
//
//   node scripts/fetch-unsplash.mjs scripts/photo-needs.json
//
// The needs file is a JSON array, one entry per slot in the design:
//   [{ "use": "hero", "query": "leather shoes workshop", "orientation": "landscape", "count": 1 }]
// orientation: landscape | portrait | squarish. count defaults to 1.
//
// The access key is read at runtime from UNSPLASH_ACCESS_KEY in a .env file in the project root
// (gitignored), or from the environment. It is never taken from an argument and never printed.
// Free "Access Key": create an app at https://unsplash.com/oauth/applications. A demo app allows
// 50 requests per hour; this script uses 1 per need plus 1 per photo. No packages, Node 18+.
//
// Official flow: photos/search, then each photo's download_location endpoint (Unsplash asks API
// clients to call it when a photo is used), then the image URL it returns at 1600px wide.
// A re-run adds photos for every need again: delete the files of a need first to replace them.
// Search picks the best match for the query, which is not the same as the right photo: look at
// the result (contact sheet, step 7) before the build uses it.
//
// UNSPLASH_API_BASE overrides https://api.unsplash.com (used to test against a local mock).

import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = resolve(root, 'images');
const api = (process.env.UNSPLASH_API_BASE || 'https://api.unsplash.com').replace(/\/$/, '');
const width = Number(process.env.MAX_WIDTH) || 1600;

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

const key = readEnvFile(resolve(root, '.env')).UNSPLASH_ACCESS_KEY || process.env.UNSPLASH_ACCESS_KEY;
const needsPath = process.argv[2];

if (!needsPath) {
  console.error('Usage: node scripts/fetch-unsplash.mjs <needs.json>');
  process.exit(2);
}
if (!key) {
  console.error('No UNSPLASH_ACCESS_KEY in <project>/.env or the environment.\n' +
    'Create a (demo) app at https://unsplash.com/oauth/applications, put its Access Key in\n' +
    '<project>/.env as UNSPLASH_ACCESS_KEY=..., make sure .env is in .gitignore, and run again.\n' +
    'Without a key, download the photos by hand into images/ (step 7).');
  process.exit(1);
}

const gitignore = existsSync(resolve(root, '.gitignore')) ? readFileSync(resolve(root, '.gitignore'), 'utf8') : '';
if (existsSync(resolve(root, '.env')) && !/^\/?\.env\s*$/m.test(gitignore)) {
  console.error('Refusing to run: .env exists but is not listed in .gitignore. Add ".env" there first.');
  process.exit(2);
}

const needs = JSON.parse(readFileSync(resolve(needsPath), 'utf8'));
const headers = { Authorization: `Client-ID ${key}`, 'Accept-Version': 'v1' };

async function getJson(url) {
  const res = await fetch(url, { headers });
  if (res.status === 403 || res.status === 429) throw new Error(`HTTP ${res.status}: rate limit reached (demo apps allow 50 requests per hour), try again later`);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${new URL(url).pathname}`);
  return res.json();
}

function slug(name) {
  return String(name).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'unknown';
}

mkdirSync(outDir, { recursive: true });
const taken = new Set(readdirSync(outDir).map((f) => (f.match(/-([A-Za-z0-9_-]{11})-unsplash\.jpg$/) || [])[1]).filter(Boolean));
let failed = 0;

for (const need of needs) {
  const count = need.count ?? 1;
  const label = need.use || need.query;
  try {
    const params = new URLSearchParams({ query: need.query, per_page: '15', content_filter: 'high' });
    if (need.orientation) params.set('orientation', need.orientation);
    const { results } = await getJson(`${api}/search/photos?${params}`);
    const picks = results.filter((p) => !taken.has(p.id)).slice(0, count);
    if (picks.length < count) throw new Error(`only ${picks.length} new result(s) for "${need.query}"`);
    for (const p of picks) {
      const { url } = await getJson(p.links.download_location);
      const sep = url.includes('?') ? '&' : '?';
      const res = await fetch(`${url}${sep}w=${width}&q=80&fm=jpg`);
      if (!res.ok) throw new Error(`image HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      if (!(buf[0] === 0xff && buf[1] === 0xd8)) throw new Error(`not a JPEG (${res.headers.get('content-type')})`);
      const name = `${slug(p.user?.name)}-${p.id}-unsplash.jpg`;
      writeFileSync(resolve(outDir, name), buf);
      taken.add(p.id);
      console.log(`ok     ${label}: ${name}  ${(buf.length / 1024).toFixed(0)} kB  ${p.width}x${p.height}  ${p.alt_description ?? ''}`);
    }
  } catch (e) {
    failed++;
    console.error(`FAILED ${label}: ${e.message}`);
  }
}

console.log(failed ? `\n${failed} need(s) failed. Download those by hand (step 7).` : '\nAll photos in images/. Check them by eye (step 7) before the build uses them.');
process.exit(failed ? 1 : 0);
