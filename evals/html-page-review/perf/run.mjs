#!/usr/bin/env node
// Speed-check eval for the html-page-review skill.
//
// Serves faults.html and clean.html on a local port (images, font and script are generated
// here), runs skills/html-page-review/perf.mjs on both without throttling, and checks that
// every planted fault is reported and the clean page has no findings. The font bytes are not a
// real font: the check is about which file was requested. Needs Node 22+ and Chrome.
//
// Usage: node evals/html-page-review/perf/run.mjs
// Exits 0 when both pages report what they should, 1 otherwise.

import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const here = dirname(fileURLToPath(import.meta.url));
const perf = join(here, '..', '..', '..', 'skills', 'html-page-review', 'perf.mjs');

// An uncompressed 24-bit image, so its size on the wire follows from its pixels.
function bmp(width, height) {
  const row = Math.ceil((width * 3) / 4) * 4;
  const data = Buffer.alloc(54 + row * height, 0x88);
  data.fill(0, 0, 54);
  data.write('BM', 0);
  data.writeUInt32LE(data.length, 2);
  data.writeUInt32LE(54, 10);
  data.writeUInt32LE(40, 14);
  data.writeInt32LE(width, 18);
  data.writeInt32LE(height, 22);
  data.writeUInt16LE(1, 26);
  data.writeUInt16LE(24, 28);
  return data;
}

const files = {
  '/faults.html': ['text/html', readFileSync(join(here, 'faults.html'))],
  '/clean.html': ['text/html', readFileSync(join(here, 'clean.html'))],
  '/big.bmp': ['image/bmp', bmp(1600, 1000)],
  '/small.bmp': ['image/bmp', bmp(200, 120)],
  '/display.woff2': ['font/woff2', Buffer.alloc(2000, 1)],
  '/heavy.js': ['text/javascript', `/*${'x'.repeat(20000)}*/`],
};

const server = createServer((req, res) => {
  const file = files[req.url];
  if (!file) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': file[0], 'Content-Length': Buffer.byteLength(file[1]) });
  res.end(file[1]);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;

const run = async (page) => {
  const { stdout } = await promisify(execFile)('node', [perf, `${base}/${page}`, '--no-throttle'], { maxBuffer: 16 * 1024 * 1024 });
  return JSON.parse(stdout).findings;
};

const expected = ['cls', 'lcp-lazy', 'lcp-priority', 'failed-requests', 'jquery', 'slider', 'h1-font', 'blocking-js', 'image-size', 'image-dimensions', 'totalKb'];
let failed = 0;
try {
  const faults = await run('faults.html');
  for (const id of expected) {
    const hit = faults.find((f) => f.id === id);
    if (hit) console.log(`PASS ${id}: ${hit.detail}`);
    else { failed++; console.log(`FAIL ${id}: not reported`); }
  }
  const clean = await run('clean.html');
  if (clean.length) { failed++; console.log(`FAIL control: the clean page reports ${JSON.stringify(clean)}`); }
  else console.log('PASS control: the clean page has no findings');
} finally {
  server.close();
}
process.exit(failed ? 1 : 0);
