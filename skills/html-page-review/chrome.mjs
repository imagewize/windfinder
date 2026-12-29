// html-page-review: shared headless Chrome helper for measure.mjs, design-tokens.mjs and perf.mjs. Not run directly.
//
// No npm packages: Node 22+ (built-in fetch and WebSocket) and Google Chrome or Chromium.
// It starts its own Chrome with a throwaway profile (deleted afterwards) and never touches yours.
// CHROME     Environment variable with the Chrome binary, if it is not in the default place.

import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function chromePath() {
  const candidates = [
    process.env.CHROME,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);
  const found = candidates.find((p) => existsSync(p));
  if (!found) throw new Error('Chrome not found; set CHROME=/path/to/chrome');
  return found;
}

async function waitForPort(profile, chrome) {
  const file = join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 100; i++) {
    if (chrome.exitCode !== null) throw new Error(`Chrome exited (${chrome.exitCode})`);
    if (existsSync(file)) {
      const port = readFileSync(file, 'utf8').split('\n')[0].trim();
      if (port) return port;
    }
    await sleep(100);
  }
  throw new Error('Chrome did not open a DevTools port');
}

function cdp(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let id = 0;
  const pending = new Map();
  const waiters = [];
  const listeners = new Map();
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(typeof ev.data === 'string' ? ev.data : ev.data.toString());
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(`${msg.error.message} (${msg.error.code})`));
      else resolve(msg.result);
    } else if (msg.method) {
      for (const fn of listeners.get(msg.method) || []) fn(msg.params);
      for (let i = waiters.length - 1; i >= 0; i--) {
        if (waiters[i].method === msg.method) { waiters[i].resolve(msg.params); waiters.splice(i, 1); }
      }
    }
  });
  return {
    open: () => new Promise((resolve, reject) => { ws.addEventListener('open', resolve, { once: true }); ws.addEventListener('error', reject, { once: true }); }),
    send: (method, params = {}) => new Promise((resolve, reject) => { const n = ++id; pending.set(n, { resolve, reject }); ws.send(JSON.stringify({ id: n, method, params })); }),
    once: (method, timeout = 15000) => new Promise((resolve, reject) => {
      // The timer is cleared on success, so a pending timeout never keeps the process alive.
      const timer = setTimeout(() => { const i = waiters.indexOf(w); if (i >= 0) { waiters.splice(i, 1); reject(new Error(`timeout waiting for ${method}`)); } }, timeout);
      const w = { method, resolve: (v) => { clearTimeout(timer); resolve(v); } };
      waiters.push(w);
    }),
    // Every event of a kind, unlike once().
    on: (method, fn) => listeners.set(method, [...(listeners.get(method) || []), fn]),
    close: () => ws.close(),
  };
}

// Opens url at an exact CSS width, runs fn(client) once the page has loaded, then cleans up.
// Optional: before(client) runs ahead of navigation (throttling, event listeners); mobile and
// scale set the emulated device; reducedMotion: false keeps animations as a visitor gets them.
export async function withPage(url, { width, height, mobile = false, scale = 1, reducedMotion = true, loadTimeout = 30000, before }, fn) {
  const profile = mkdtempSync(join(tmpdir(), 'measure-'));
  const chrome = spawn(chromePath(), [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
    ...(reducedMotion ? ['--force-prefers-reduced-motion'] : []), '--allow-file-access-from-files', '--remote-debugging-port=0',
    `--user-data-dir=${profile}`, `--window-size=${Math.max(width, 500)},${height}`, 'about:blank',
  ], { stdio: 'ignore' });
  let client;
  try {
    const port = await waitForPort(profile, chrome);
    const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    const page = targets.find((t) => t.type === 'page');
    if (!page) throw new Error('no page target');
    client = cdp(page.webSocketDebuggerUrl);
    await client.open();
    await client.send('Page.enable');
    await client.send('Runtime.enable');
    // Exact CSS width, also below Chrome's 500px window floor.
    await client.send('Emulation.setDeviceMetricsOverride', { width: width, height: height, deviceScaleFactor: scale, mobile });
    await client.send('Network.enable');
    await client.send('Network.setCacheDisabled', { cacheDisabled: true });
    if (before) await before(client);
    const loaded = client.once('Page.loadEventFired', loadTimeout);
    const nav = await client.send('Page.navigate', { url: url });
    if (nav.errorText) throw new Error(`navigation failed: ${nav.errorText}`);
    await loaded;
    return await fn(client);
  } finally {
    try { client && client.close(); } catch (e) { /* ignore */ }
    chrome.kill();
    await sleep(200);
    try { rmSync(profile, { recursive: true, force: true }); } catch (e) { /* ignore */ }
  }
}
