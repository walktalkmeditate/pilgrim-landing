#!/usr/bin/env node
// Behavioural checks of the unroll in headless Chrome, for what a structural
// test cannot see: a reader keeps their place when the screen turns or
// shrinks past the pinning threshold and back, and keyboard focus inside the
// pinned stage never shifts it.
//   node scripts/walk/check-unroll.mjs
import { createServer } from 'node:http';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, extname, dirname, normalize } from 'node:path';
import { tmpdir } from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const KUMANO = '/walk.html?feed=/scripts/fixtures/walk/feed-kumano-resting.json&at=2026-12-16T11:00:00%2B09:00';
const SHIKOKU = '/walk.html?feed=/scripts/fixtures/walk/feed-resting-with-seal.json&at=2026-11-29T11:00:00%2B09:00';

let passed = 0, failed = 0;
const failures = [];
function ok(cond, label) {
  if (cond) { passed++; console.log('  ✓ ' + label); }
  else { failed++; failures.push(label); console.log('  ✗ ' + label); }
}

function serve() {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const file = normalize(join(ROOT, decodeURIComponent(url.pathname)));
    if (!file.startsWith(ROOT) || !existsSync(file)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
    res.end(await readFile(file));
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

async function launch() {
  const dir = await mkdtemp(join(tmpdir(), 'walk-check-'));
  const proc = spawn(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--remote-debugging-port=0', '--user-data-dir=' + dir, 'about:blank'], { stdio: 'ignore' });
  for (let i = 0; i < 100; i++) {
    const port = join(dir, 'DevToolsActivePort');
    if (existsSync(port)) {
      const lines = (await readFile(port, 'utf8')).trim().split('\n');
      if (lines.length === 2) return { proc, dir, ws: 'ws://127.0.0.1:' + lines[0] + lines[1] };
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  proc.kill();
  throw new Error('Chrome did not open its DevTools port; set CHROME to its binary');
}

function connect(url) {
  const ws = new WebSocket(url);
  let id = 0;
  const pending = new Map();
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) { const p = pending.get(msg.id); pending.delete(msg.id); if (msg.error) p.reject(new Error(msg.error.message)); else p.resolve(msg.result); }
  };
  const opened = new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  const send = (method, params, sessionId) => new Promise((resolve, reject) => { const i = ++id; pending.set(i, { resolve, reject }); ws.send(JSON.stringify({ id: i, method, params: params || {}, sessionId })); });
  return { opened, send, close: () => ws.close() };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function page(c, base, path, w, h, mobile) {
  const { targetId } = await c.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await c.send('Target.attachToTarget', { targetId, flatten: true });
  const s = (m, p) => c.send(m, p, sessionId);
  await s('Network.enable');
  await s('Network.setBlockedURLs', { urls: ['*analytics.walktalkmeditate.org*'] });
  const size = (width, height, isMobile) => s('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: isMobile });
  await size(w, h, mobile);
  await s('Page.navigate', { url: base + path });
  await sleep(3000);
  const run = async (expression) => (await s('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result.value;
  const key = async (type, keyName, code, modifiers) => s('Input.dispatchKeyEvent', { type, key: keyName, code, windowsVirtualKeyCode: 9, modifiers: modifiers || 0 });
  return { run, size, key, close: () => c.send('Target.closeTarget', { targetId }) };
}

// The day a reader is on: pinned, the day nearest the middle of the screen;
// stacked, the journal card across the middle of the screen.
const READING = `(() => {
  if (document.body.classList.contains('walk-unrolled')) { const d = window.WalkScroll.debug(); return d ? 'pinned ' + d.day : 'pinned ?'; }
  const mid = innerHeight / 2;
  const card = [...document.querySelectorAll('.walk-journey [data-date]')].find((el) => { const r = el.getBoundingClientRect(); return r.top <= mid && r.bottom >= mid; })
    || [...document.querySelectorAll('.walk-journey [data-date]')].sort((a, b) => Math.abs(a.getBoundingClientRect().top - mid) - Math.abs(b.getBoundingClientRect().top - mid))[0];
  return 'stacked ' + (card ? card.dataset.date : '?');
})()`;

async function main() {
  const server = await serve();
  const base = 'http://127.0.0.1:' + server.address().port;
  const chrome = await launch();
  const c = connect(chrome.ws);
  try {
    await c.opened;

    console.log('\n=== a phone turning sideways and back ===\n');
    const phone = await page(c, base, KUMANO, 390, 844, true);
    await phone.run(`(() => { const d = window.WalkScroll.debug(); scrollTo({ top: d.top + d.total * 0.4, behavior: 'instant' }); })()`);
    await sleep(1200);
    const before = await phone.run(READING);
    await phone.size(844, 390, true);
    await sleep(900);
    const sideways = await phone.run(READING);
    await phone.size(390, 844, true);
    await sleep(900);
    const back = await phone.run(READING);
    ok(/^pinned \d/.test(before), 'starts pinned on a day: ' + before);
    ok(sideways === 'stacked ' + before.split(' ')[1], 'sideways, the journal shows the same day: ' + sideways);
    ok(back === before, 'upright again, the scroll is back on that day: ' + back);
    await phone.close();

    console.log('\n=== a laptop window made short and tall again ===\n');
    const laptop = await page(c, base, KUMANO, 1280, 720, false);
    await laptop.run(`(() => { const d = window.WalkScroll.debug(); scrollTo({ top: d.top + d.total * 0.55, behavior: 'instant' }); })()`);
    await sleep(1200);
    const tall = await laptop.run(READING);
    await laptop.size(1280, 500, false);
    await sleep(900);
    const short = await laptop.run(READING);
    await laptop.size(1280, 720, false);
    await sleep(900);
    const again = await laptop.run(READING);
    ok(short === 'stacked ' + tall.split(' ')[1], 'short, the journal shows the same day: ' + short);
    ok(again === tall, 'tall again, the scroll is back on that day: ' + again);
    await laptop.close();

    console.log('\n=== keyboard focus inside the pinned stage ===\n');
    const keys = await page(c, base, SHIKOKU, 1280, 720, false);
    await keys.run(`(() => { const d = window.WalkScroll.debug(); scrollTo({ top: d.top + d.total, behavior: 'instant' }); })()`);
    await sleep(1200);
    await keys.run(`document.querySelector('.walk-scroll-steps button:last-of-type').focus()`);
    await sleep(1200);
    const focused = await keys.run(`(() => {
      const b = document.activeElement, r = b.getBoundingClientRect(), stage = document.querySelector('.walk-unroll-stage');
      return { scrollLeft: stage.scrollLeft, onScreen: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, isButton: b.tagName === 'BUTTON' };
    })()`);
    ok(focused.isButton && focused.scrollLeft === 0, 'focusing a rest button never scrolls the stage sideways (scrollLeft ' + focused.scrollLeft + ')');
    ok(focused.onScreen, 'and brings the rest, and its button, onto the screen');
    await keys.run(`(() => { const d = window.WalkScroll.debug(); scrollTo({ top: d.top + d.total * 0.3, behavior: 'instant' }); })()`);
    await sleep(1200);
    const later = await keys.run(`document.querySelector('.walk-unroll-stage').scrollLeft`);
    ok(later === 0, 'scrolling on afterwards, the stage is still aligned (scrollLeft ' + later + ')');
    await keys.close();
  } finally {
    c.close();
    const exited = new Promise((resolve) => chrome.proc.once('exit', resolve));
    chrome.proc.kill();
    await exited;
    server.close();
    await rm(chrome.dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
  console.log('\n' + passed + ' passed, ' + failed + ' failed');
  if (failed) { console.log('\nFailures:\n  ' + failures.join('\n  ')); process.exit(1); }
}

main().catch((e) => { console.error('check-unroll: ' + e.message); process.exit(1); });
