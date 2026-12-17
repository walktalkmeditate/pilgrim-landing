#!/usr/bin/env node
// Photographs /walk for review: a static server and headless Chrome driven
// over the DevTools protocol, so each shot sets its theme cookie, viewport,
// reduced motion and moment. Nothing stays running.
//   node scripts/walk/shoot.mjs <outDir> [--only <substring>]
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, extname, dirname, normalize } from 'node:path';
import { tmpdir } from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
const SIZES = { phone: [390, 844, true], laptop: [1280, 720, false], desktop: [1440, 900, false], short: [1280, 540, false], 'phone-landscape': [844, 390, true] };
const JST = (date, hm) => date + 'T' + hm + ':00+09:00';
const DAY = '2026-11-29';

// The Nakahechi fixture puts the duck at Takahara; these are its hours on
// the fixture's own day, so the feed is never stale.
export const SHOTS = [
  { name: 'walking-dawn', at: JST(DAY, '06:35') },
  { name: 'walking-day', at: JST(DAY, '11:00') },
  { name: 'walking-golden', at: JST(DAY, '15:50') },
  { name: 'walking-dusk', at: JST(DAY, '16:55') },
  { name: 'walking-night', at: JST(DAY, '23:00') },
  { name: 'walking-day-phone', at: JST(DAY, '11:00'), size: 'phone' },
  { name: 'arrive-0.5', at: JST(DAY, '23:00'), wait: 500 },
  { name: 'arrive-1.5', at: JST(DAY, '23:00'), wait: 1500 },
  { name: 'arrive-3', at: JST(DAY, '23:00'), wait: 3000 },
  { name: 'walking-night-phone-dark', at: JST(DAY, '23:00'), size: 'phone', theme: 'dark' },
  { name: 'resting-night-star', at: JST(DAY, '23:00'), mode: 'resting', theme: 'star' },
  { name: 'resting-day-dark', at: JST(DAY, '11:00'), mode: 'resting', theme: 'dark' },
  { name: 'weather-rain', at: JST(DAY, '11:00'), weather: 'light rain, 9°C' },
  { name: 'weather-snow', at: JST(DAY, '11:00'), weather: 'snow, -1°C' },
  { name: 'weather-fog', at: JST(DAY, '11:00'), weather: 'fog, 7°C' },
  { name: 'weather-cloud-dusk', at: JST(DAY, '16:55'), weather: 'overcast, 8°C' },
  { name: 'reduced-motion-phone', at: JST(DAY, '11:00'), size: 'phone', reduce: true, weather: 'rain, 9°C' },
  { name: 'stale', at: JST(DAY, '11:00'), stale: true },
  { name: 'no-scroll-file', at: JST(DAY, '11:00'), route: 'a-road-not-baked' },
  { name: 'moon-high', at: JST(DAY, '03:00') },
  { name: 'moon-high-phone-dark', at: JST(DAY, '03:00'), size: 'phone', theme: 'dark' },
  { name: 'night-scrolled', at: JST(DAY, '23:00'), scrollY: 640 },
  { name: 'night-scrolled-phone', at: JST(DAY, '23:00'), size: 'phone', scrollY: 760 },
  { name: 'opening-kumano-views', fixture: 'feed-kumano-views', at: JST('2026-12-19', '11:00') },
  { name: 'road-kumano-top', fixture: 'feed-kumano-views', at: JST('2026-12-19', '11:00'), almanac: 'almanac-kumano-resting', road: 0 },
  { name: 'road-kumano-mid', fixture: 'feed-kumano-views', at: JST('2026-12-19', '11:00'), almanac: 'almanac-kumano-resting', road: 0.5 },
  { name: 'road-kumano-foot', fixture: 'feed-kumano-views', at: JST('2026-12-19', '11:00'), almanac: 'almanac-kumano-resting', road: 1 },
  { name: 'road-kumano-ending', fixture: 'feed-kumano-views', at: JST('2026-12-19', '11:00'), almanac: 'almanac-kumano-resting', road: 1, settle: 4200 },
  { name: 'road-kumano-ending-phone', fixture: 'feed-kumano-views', at: JST('2026-12-19', '11:00'), almanac: 'almanac-kumano-resting', size: 'phone', road: 1, settle: 4200 },
  { name: 'road-kumano-phone-top', fixture: 'feed-kumano-views', at: JST('2026-12-19', '11:00'), almanac: 'almanac-kumano-resting', size: 'phone', road: 0 },
  { name: 'road-kumano-phone-mid', fixture: 'feed-kumano-views', at: JST('2026-12-19', '11:00'), almanac: 'almanac-kumano-resting', size: 'phone', road: 0.5 },
  { name: 'road-kumano-dark-mid', fixture: 'feed-kumano-views', at: JST('2026-12-19', '11:00'), theme: 'dark', road: 0.5 },
  { name: 'road-kumano-star-mid', fixture: 'feed-kumano-views', at: JST('2026-12-19', '23:00'), theme: 'star', road: 0.5 },
  { name: 'road-walking', fixture: 'feed-nakahechi', at: JST(DAY, '11:00'), road: 0 },
  { name: 'road-flat', fixture: 'feed-kumano-resting', at: JST('2026-12-16', '11:00'), route: 'a-road-not-baked', road: 0.4 },
  { name: 'road-shikoku-rest', fixture: 'feed-resting-with-seal', at: JST(DAY, '11:00'), road: 0 },
  { name: 'road-shikoku-mid', fixture: 'feed-resting-with-seal', at: JST(DAY, '11:00'), road: 0.3 },
  { name: 'road-shikoku-phone-mid', fixture: 'feed-resting-with-seal', at: JST(DAY, '11:00'), size: 'phone', road: 0.3 },
  { name: 'road-reduced', fixture: 'feed-kumano-views', at: JST('2026-12-19', '11:00'), reduce: true, road: 0.5 },
  { name: 'road-phone-landscape', fixture: 'feed-kumano-views', at: JST('2026-12-19', '11:00'), size: 'phone-landscape', road: 0.3 },
  { name: 'hero-nachi-day', fixture: 'feed-kumano-views', at: JST('2026-12-19', '11:00'), almanac: 'almanac-kumano-resting' },
  { name: 'hero-nachi-night', fixture: 'feed-kumano-views', at: JST('2026-12-19', '23:00'), almanac: 'almanac-kumano-resting' },
  { name: 'hero-nachi-dusk-phone', fixture: 'feed-kumano-views', at: JST('2026-12-19', '16:55'), almanac: 'almanac-kumano-resting', size: 'phone' },
  { name: 'hero-nachi-day-phone', fixture: 'feed-kumano-views', at: JST('2026-12-19', '11:00'), almanac: 'almanac-kumano-resting', size: 'phone' },
  { name: 'hero-nachi-desktop-night', fixture: 'feed-kumano-views', at: JST('2026-12-19', '23:00'), almanac: 'almanac-kumano-resting', size: 'desktop' },
  { name: 'hero-cedars', fixture: 'feed-kumano-views', at: JST('2026-12-19', '11:00'), watch: 'the cedars of Daimon-zaka', watchJa: '大門坂の杉' },
  { name: 'hero-cedars-night', fixture: 'feed-kumano-views', at: JST('2026-12-19', '23:00'), watch: 'the cedars of Daimon-zaka', watchJa: '大門坂の杉' },
  { name: 'hero-walking-next', fixture: 'feed-nakahechi', at: JST(DAY, '11:00') },
  { name: 'hero-dark-day', fixture: 'feed-kumano-views', at: JST('2026-12-19', '11:00'), theme: 'dark' },
  { name: 'hero-star-night', fixture: 'feed-kumano-views', at: JST('2026-12-19', '23:00'), theme: 'star' },
  { name: 'hero-shikoku', fixture: 'feed-resting-with-seal', at: JST(DAY, '11:00') },
  { name: 'hero-no-scroll-file', fixture: 'feed-kumano-views', at: JST('2026-12-19', '11:00'), route: 'a-road-not-baked' },
  { name: 'life-autumn-day', at: JST(DAY, '11:00') },
  { name: 'life-spring-day', at: JST('2027-04-10', '11:00') },
  { name: 'life-summer-night', at: JST('2027-07-10', '23:00') },
  { name: 'life-winter-night-falls', fixture: 'feed-kumano-views', at: JST('2026-12-19', '23:00'), almanac: 'almanac-kumano-resting', weather: 'clear, 2°C' },
  { name: 'life-rain-night', at: JST(DAY, '23:00'), weather: 'rain, 9°C' },
  { name: 'perf-hero-night-laptop', fixture: 'feed-kumano-views', at: JST('2026-12-19', '23:00'), weather: 'clear, 2°C', perf: 'hero' },
  { name: 'perf-hero-night-phone-4x', fixture: 'feed-kumano-views', at: JST('2026-12-19', '23:00'), weather: 'clear, 2°C', size: 'phone', perf: 'hero', throttle: 4 },
  { name: 'night-light-visitor', fixture: 'feed-kumano-views', at: JST('2026-12-19', '23:00'), almanac: 'almanac-kumano-resting', theme: 'light' },
  { name: 'night-light-visitor-road', fixture: 'feed-kumano-views', at: JST('2026-12-19', '23:00'), theme: 'light', road: 0.3 },
  { name: 'shelf-unfurled', fixture: 'feed-two-seals', at: JST(DAY, '11:00'), shelf: 0 },
  { name: 'perf-shikoku-laptop', fixture: 'feed-resting-with-seal', at: JST(DAY, '11:00'), perf: 'road' },
  { name: 'perf-shikoku-phone-4x', fixture: 'feed-resting-with-seal', at: JST(DAY, '11:00'), size: 'phone', perf: 'road', throttle: 4 },
  { name: 'focus-duck', at: JST(DAY, '23:00'), focus: '#walk-opening-duck', wait: 4600 },
  { name: 'focus-listen', at: JST(DAY, '23:00'), focus: '#walk-listen', wait: 4600 },
  { name: 'focus-listen-phone-dark', at: JST(DAY, '11:00'), size: 'phone', theme: 'dark', focus: '#walk-listen', wait: 4600 },
  // Every hour in every theme, on a phone and a laptop.
  ...[['dawn', '06:35'], ['day', '11:00'], ['golden', '15:50'], ['dusk', '16:55'], ['night', '23:00']].flatMap(([hour, hm]) =>
    ['light', 'dark', 'star'].flatMap((theme) => ['laptop', 'phone'].map((size) => ({ name: `matrix-${hour}-${theme}-${size}`, at: JST(DAY, hm), theme, size, wait: 4600 })))),
].map((s) => Object.assign({ fixture: 'feed-nakahechi', size: 'laptop', theme: 'light' }, s));

async function fixture(name, params) {
  const feed = JSON.parse(await readFile(join(ROOT, 'scripts/fixtures/walk', name + '.json'), 'utf8'));
  if (params.get('mode')) feed.duck.mode = params.get('mode');
  if (params.get('weather') && feed.entries[0]) feed.entries[0].weather = params.get('weather');
  if (params.has('watch')) {
    feed.duck.watch = params.get('watch') || undefined;
    feed.duck.watchJa = params.get('watchJa') || undefined;
  }
  if (params.get('route')) {
    const from = feed.duck.route;
    feed.duck.route = params.get('route');
    feed.entries.forEach((e) => { if (e.route === from) e.route = params.get('route'); });
  }
  if (params.get('generated')) feed.generatedAt = params.get('generated');
  return JSON.stringify(feed);
}

function serve() {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    try {
      if (url.pathname.startsWith('/__fixture/')) {
        const body = await fixture(url.pathname.slice('/__fixture/'.length).replace(/\.json$/, ''), url.searchParams);
        res.writeHead(200, { 'content-type': TYPES['.json'] });
        res.end(body);
        return;
      }
      let rel = decodeURIComponent(url.pathname);
      if (rel.endsWith('/')) rel += 'index.html';
      const file = normalize(join(ROOT, rel));
      if (!file.startsWith(ROOT) || !existsSync(file)) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
      res.end(await readFile(file));
    } catch (e) {
      res.writeHead(500);
      res.end(String(e));
    }
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

async function launch() {
  const dir = await mkdtemp(join(tmpdir(), 'walk-shoot-'));
  const proc = spawn(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--remote-debugging-port=0',
    '--user-data-dir=' + dir, 'about:blank'], { stdio: 'ignore' });
  const portFile = join(dir, 'DevToolsActivePort');
  for (let i = 0; i < 100; i++) {
    if (existsSync(portFile)) {
      const lines = (await readFile(portFile, 'utf8')).trim().split('\n');
      if (lines.length === 2) return { proc, dir, ws: 'ws://127.0.0.1:' + lines[0] + lines[1] };
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  proc.kill();
  throw new Error('Chrome did not open its DevTools port; set CHROME to its binary');
}

function connect(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let id = 0;
  const pending = new Map();
  const listeners = new Set();
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message)); else resolve(msg.result);
    } else {
      listeners.forEach((fn) => fn(msg));
    }
  };
  const opened = new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  const send = (method, params, sessionId) => new Promise((resolve, reject) => {
    const msgId = ++id;
    pending.set(msgId, { resolve, reject });
    ws.send(JSON.stringify({ id: msgId, method, params: params || {}, sessionId }));
  });
  return { opened, send, listen: (fn) => { listeners.add(fn); return () => listeners.delete(fn); }, close: () => ws.close() };
}

function pageUrl(base, shot) {
  const p = new URLSearchParams();
  if (shot.mode) p.set('mode', shot.mode);
  if (shot.weather) p.set('weather', shot.weather);
  if (shot.route) p.set('route', shot.route);
  if (shot.watch !== undefined) { p.set('watch', shot.watch); if (shot.watchJa) p.set('watchJa', shot.watchJa); }
  p.set('generated', shot.stale ? new Date(Date.parse(shot.at) - 12 * 86400000).toISOString() : new Date(Date.parse(shot.at)).toISOString());
  const feed = '/__fixture/' + shot.fixture + '.json?' + p;
  const q = { feed, at: shot.at };
  if (shot.almanac) q.almanac = '/scripts/fixtures/walk/' + shot.almanac + '.ics';
  return base + '/walk.html?' + new URLSearchParams(q);
}

async function shoot(c, base, shot, outDir) {
  const { targetId } = await c.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await c.send('Target.attachToTarget', { targetId, flatten: true });
  const s = (method, params) => c.send(method, params, sessionId);
  const errors = [];
  const stop = c.listen((m) => {
    if (m.sessionId !== sessionId) return;
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value || a.description).join(' '));
  });
  const [w, h, mobile] = SIZES[shot.size];
  await s('Runtime.enable');
  await s('Network.enable');
  await s('Network.setBlockedURLs', { urls: ['*analytics.walktalkmeditate.org*'] });
  await s('Network.setCookie', { name: 'theme', value: shot.theme, url: base });
  await s('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
  await s('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: shot.reduce ? 'reduce' : 'no-preference' }] });
  if (shot.throttle) await s('Emulation.setCPUThrottlingRate', { rate: shot.throttle });
  await s('Page.enable');
  const loaded = new Promise((resolve) => { const off = c.listen((m) => { if (m.sessionId === sessionId && m.method === 'Page.loadEventFired') { off(); resolve(); } }); });
  await s('Page.navigate', { url: pageUrl(base, shot) });
  await loaded;
  await new Promise((r) => setTimeout(r, shot.wait !== undefined ? shot.wait : 1800));
  if (shot.focus) {
    await s('Runtime.evaluate', { expression: 'document.querySelector(' + JSON.stringify(shot.focus) + ').focus()' });
    await new Promise((r) => setTimeout(r, 300));
  }
  if (shot.scrollY) {
    await s('Runtime.evaluate', { expression: 'scrollTo({ top: ' + shot.scrollY + ', behavior: "instant" })' });
    await new Promise((r) => setTimeout(r, 400));
  }
  if (shot.shelf !== undefined) {
    await s('Runtime.evaluate', { expression: `document.querySelectorAll('#walk-shelf .walk-shelf-seal')[${shot.shelf}].click()` });
    await new Promise((r) => setTimeout(r, 2500));
  }
  if (shot.road !== undefined) {
    await s('Runtime.evaluate', { expression: `(() => {
      const d = window.WalkRoad && window.WalkRoad.debug()[0];
      if (!d) return;
      scrollTo({ top: Math.max(0, d.top + d.height * ${shot.road} - innerHeight * 0.3), behavior: 'instant' });
    })()` });
    await new Promise((r) => setTimeout(r, shot.settle || 1500));
  }

  const probe = await s('Runtime.evaluate', { returnByValue: true, expression:
    '({ line: (document.getElementById("walk-state-line") || {}).textContent, overflow: document.documentElement.scrollWidth - innerWidth, next: (document.getElementById("walk-next-line") || {}).textContent, road: window.WalkRoad && window.WalkRoad.debug()[0] })' });
  const { data } = await s('Page.captureScreenshot', { format: 'png' });
  await writeFile(join(outDir, shot.name + '.png'), Buffer.from(data, 'base64'));
  if (shot.perf === 'road') {
    const timing = await s('Runtime.evaluate', { returnByValue: true, awaitPromise: true, expression: `(async () => {
      const d = window.WalkRoad && window.WalkRoad.debug()[0];
      if (!d) return null;
      const times = [];
      let last = performance.now();
      for (let i = 0; i <= 240; i++) {
        scrollTo(0, d.top + d.height * i / 240 - innerHeight / 2);
        await new Promise((r) => requestAnimationFrame(r));
        const now = performance.now();
        times.push(now - last);
        last = now;
      }
      times.sort((a, b) => a - b);
      return { p50: times[120].toFixed(1), p95: times[228].toFixed(1), max: times[times.length - 1].toFixed(1) };
    })()` });
    console.log('    frames: ' + JSON.stringify(timing.result.value));
  }
  if (shot.perf === 'hero') {
    const timing = await s('Runtime.evaluate', { returnByValue: true, awaitPromise: true, expression: `(async () => {
      const times = [];
      let last = performance.now();
      for (let i = 0; i < 180; i++) {
        await new Promise((r) => requestAnimationFrame(r));
        const now = performance.now();
        times.push(now - last);
        last = now;
      }
      times.sort((a, b) => a - b);
      return { p50: times[90].toFixed(1), p95: times[171].toFixed(1), max: times[179].toFixed(1), life: window.WalkSkyLife && window.WalkSkyLife.debug() };
    })()` });
    console.log('    frames: ' + JSON.stringify(timing.result.value));
  }

  stop();
  await c.send('Target.closeTarget', { targetId });
  const v = probe.result.value || {};
  const road = v.road ? '  inked ' + v.road.inked + '/' + v.road.stations + ', ' + v.road.sites + ' sites, ' + v.road.regions + ' regions' : '';
  console.log('  ' + shot.name.padEnd(28) + ' ' + JSON.stringify(v.line) + (v.overflow > 0 ? '  OVERFLOW ' + v.overflow + 'px' : '') + road + (v.next ? '  next ' + JSON.stringify(v.next) : '') + (errors.length ? '  ERRORS ' + errors.join(' | ') : ''));
}

async function main() {
  const outDir = process.argv[2];
  if (!outDir) { console.error('usage: node scripts/walk/shoot.mjs <outDir> [--only <substring>]'); process.exit(1); }
  const i = process.argv.indexOf('--only');
  const only = i > 0 ? process.argv[i + 1] : '';
  await mkdir(outDir, { recursive: true });
  const server = await serve();
  const base = 'http://127.0.0.1:' + server.address().port;
  const chrome = await launch();
  const c = connect(chrome.ws);
  try {
    await c.opened;
    for (const shot of SHOTS.filter((x) => x.name.includes(only))) await shoot(c, base, shot, outDir);
  } finally {
    c.close();
    const exited = new Promise((resolve) => chrome.proc.once('exit', resolve));
    chrome.proc.kill();
    await exited;
    server.close();
    await rm(chrome.dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error('shoot: ' + e.message); process.exit(1); });
}
