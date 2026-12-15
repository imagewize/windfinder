#!/usr/bin/env node
// Direct driver for the Real Browser MCP server (github.com/ofershap/real-browser-mcp).
// Use when the real-browser MCP server is not registered in the agent's MCP config (or the
// running session predates the registration): this script spawns the pinned server clone itself,
// speaks MCP over stdio, calls the browser tools, and prints each result. The Chrome extension
// must be loaded (chrome://extensions -> Developer mode -> Load unpacked ->
// <clone>/extension, see the real-browser-control skill).
//
// Usage:
//   node scripts/real-browser-driver.mjs <toolName> '<json args>' [timeoutSec]
//     e.g. node scripts/real-browser-driver.mjs browser_tabs '{"action":"list"}'
//   node scripts/real-browser-driver.mjs --calls <calls.mjs> [timeoutSec]
//     calls.mjs must `export const calls = [{ tool: 'browser_navigate', args: { url } }, ...]`
//     Prints "=== CALL i/n: tool ===" before each result.
//
// The extension reconnects with backoff (max 30s) while no server is listening; this driver
// retries tool calls until the extension lands, so the first call after a cold start can take
// up to ~30s.
//
// Env: REAL_BROWSER_MCP_DIR overrides the clone location (default ~/code/real-browser-mcp).

import { spawn } from 'child_process';
import { pathToFileURL } from 'url';
import { homedir } from 'os';
import { join } from 'path';

const SERVER = join(process.env.REAL_BROWSER_MCP_DIR || join(homedir(), 'code/real-browser-mcp'), 'mcp-server/dist/index.js');

async function main() {
  const argv = process.argv.slice(2);
  let calls;
  let timeoutSec = '600';
  if (argv[0] === '--calls') {
    const mod = await import(pathToFileURL(argv[1]).href);
    calls = mod.calls;
    if (argv[2]) timeoutSec = argv[2];
  } else {
    calls = [{ tool: argv[0], args: argv[1] ? JSON.parse(argv[1]) : {} }];
    if (argv[2]) timeoutSec = argv[2];
  }
  const timeout = parseInt(timeoutSec, 10) * 1000;

  const child = spawn('node', [SERVER], { stdio: ['pipe', 'pipe', 'pipe'] });

  let buf = '';
  const pending = new Map();
  let nextId = 1;

  child.stdout.on('data', (d) => {
    buf += d.toString();
    let idx;
    while ((idx = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, idx);
      buf = buf.slice(idx + 1);
      if (!line.trim()) continue;
      try {
        const msg = JSON.parse(line);
        if (msg.id !== undefined && pending.has(msg.id)) {
          pending.get(msg.id)(msg);
          pending.delete(msg.id);
        }
      } catch { /* not json */ }
    }
  });
  child.stderr.on('data', (d) => {
    if (d.toString().includes('Extension connected')) process.stderr.write('[srv] EXTENSION CONNECTED\n');
  });
  child.on('exit', (code) => {
    if (pending.size) {
      console.error('server exited code=' + code + ' with ' + pending.size + ' pending calls');
      process.exit(2);
    }
  });

  const send = (obj) => child.stdin.write(JSON.stringify(obj) + '\n');
  const call = (method, params) =>
    new Promise((res) => {
      const id = nextId++;
      pending.set(id, res);
      send({ jsonrpc: '2.0', id, method, params });
    });
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  const globalTimer = setTimeout(() => {
    console.error('GLOBAL TIMEOUT');
    child.kill();
    process.exit(3);
  }, timeout);

  const init = await call('initialize', {
    protocolVersion: '2025-06-18',
    capabilities: {},
    clientInfo: { name: 'real-browser-driver', version: '1.0' },
  });
  if (init.error) throw new Error('init error: ' + JSON.stringify(init.error));
  send({ jsonrpc: '2.0', method: 'notifications/initialized' });

  const callToolRetrying = async (tool, args) => {
    const deadline = Date.now() + 90000;
    for (;;) {
      const result = await call('tools/call', { name: tool, arguments: args });
      const errText = result.error ? JSON.stringify(result.error) : '';
      const resErr = result.result && result.result.isError ? JSON.stringify(result.result.content) : '';
      if (!/not connected|Timed out waiting|Extension disconnected/i.test(errText + ' ' + resErr)) return result;
      if (Date.now() > deadline) return result;
      await sleep(4000);
    }
  };

  try {
    for (let i = 0; i < calls.length; i++) {
      const c = calls[i];
      if (calls.length > 1) console.log('\n=== CALL ' + (i + 1) + '/' + calls.length + ': ' + c.tool + ' ' + JSON.stringify(c.args || {}).slice(0, 160) + ' ===');
      const result = await callToolRetrying(c.tool, c.args || {});
      if (result.error) {
        console.log('RPC error: ' + JSON.stringify(result.error));
        continue;
      }
      const r = result.result;
      if (r && r.content) {
        for (const cc of r.content) if (cc.type === 'text') console.log(cc.text);
      } else {
        console.log(JSON.stringify(result, null, 2));
      }
    }
  } finally {
    clearTimeout(globalTimer);
    child.kill();
  }
}

main().catch((e) => {
  console.error('FAIL: ' + (e && e.message ? e.message : e));
  process.exit(1);
});
