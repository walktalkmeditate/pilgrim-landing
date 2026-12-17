#!/usr/bin/env node
// Behavior checks of the road in headless Chrome, for what a structural
// test cannot see: the ink follows the reader and never un-draws, a rest's
// buttons reach every day, and a reader keeps their day when the screen
// turns or narrows. Tasks 5 and 9 add the shelf and the night.
//   node scripts/walk/check-road.mjs
import { createServer } from 'node:http';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, extname, dirname, normalize } from 'node:path';
import { tmpdir } from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readPng, contrast } from './pixels.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ics': 'text/calendar' };
const KUMANO = '/walk.html?feed=/scripts/fixtures/walk/feed-kumano-views.json&almanac=/scripts/fixtures/walk/almanac-kumano-resting.ics&at=2026-12-19T11:00:00%2B09:00';
const SHIKOKU = '/walk.html?feed=/scripts/fixtures/walk/feed-resting-with-seal.json&at=2026-11-29T11:00:00%2B09:00';
const TWO_SEALS = '/walk.html?feed=/scripts/fixtures/walk/feed-two-seals.json&at=2026-11-29T11:00:00%2B09:00';
// Takahara at 11 pm on a night with no weather given, so its sky is clear
// and the opening has stars of its own to give up to star mode.
const NIGHT = '/walk.html?feed=/scripts/fixtures/walk/feed-nakahechi.json&at=2026-12-10T23:00:00%2B09:00';
// The same night ten days on: the moon up, the Ursids falling.
const URSIDS = '/walk.html?feed=/scripts/fixtures/walk/feed-nakahechi.json&at=2026-12-20T23:00:00%2B09:00';
// What the opening's sky has drawn, as one number.
const SKY_PRINT = `(() => { const c = document.getElementById('walk-opening-life'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 0; for (let i = 0; i < d.length; i += 7) h = (h * 31 + d[i]) >>> 0; return h; })()`;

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

async function page(c, base, path, w, h, mobile, opts) {
  const o = opts || {};
  const { targetId } = await c.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await c.send('Target.attachToTarget', { targetId, flatten: true });
  const s = (m, p) => c.send(m, p, sessionId);
  await s('Network.enable');
  await s('Network.setBlockedURLs', { urls: ['*analytics.walktalkmeditate.org*'].concat(o.block || []) });
  if (o.theme) await s('Network.setCookie', { name: 'theme', value: o.theme, url: base });
  const size = (width, height, isMobile) => s('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: isMobile });
  await size(w, h, mobile);
  if (o.reduce) await s('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  // Errors the page throws, or logs as caught (walk.js keeps a failed part
  // from taking the page down, and says so on the console).
  await s('Page.enable');
  await s('Page.addScriptToEvaluateOnNewDocument', { source: `window.__errors = [];
    addEventListener('error', (e) => __errors.push(String(e.message)));
    addEventListener('unhandledrejection', (e) => __errors.push(String(e.reason)));
    const logged = console.error.bind(console);
    console.error = (...a) => { __errors.push(a.map(String).join(' ')); logged(...a); };` });
  await s('Page.navigate', { url: base + path });
  await sleep(o.wait || 3000);
  const run = async (expression) => (await s('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result.value;
  const shot = async (clip) => Buffer.from((await s('Page.captureScreenshot', { format: 'png', clip: Object.assign({ scale: 1 }, clip) })).data, 'base64');
  return { run, size, shot, close: () => c.send('Target.closeTarget', { targetId }) };
}

// The worst contrast between an element's text and the ground painted under
// it: the text is hidden, the ground under the text's own box photographed,
// and every pixel read.
// The sky's drifting motes are hidden too; they pass, the ground stays.
async function textContrast(p, selector) {
  const box = await p.run(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    const range = document.createRange();
    range.selectNodeContents(el);
    const r = range.getBoundingClientRect(), cs = getComputedStyle(el);
    const color = cs.color.match(/[\\d.]+/g).map(Number);
    el.style.setProperty('color', 'transparent', 'important');
    document.getElementById('walk-opening-life').style.visibility = 'hidden';
    return { x: Math.round(r.left), y: Math.round(r.top), width: Math.max(1, Math.round(r.width)), height: Math.max(1, Math.round(r.height)), color: color.slice(0, 3), alpha: (color[3] === undefined ? 1 : color[3]) * Number(cs.opacity) };
  })()`);
  await sleep(120);
  const im = readPng(await p.shot({ x: box.x, y: box.y, width: box.width, height: box.height }));
  await p.run(`(document.querySelector(${JSON.stringify(selector)}).style.removeProperty('color'), document.getElementById('walk-opening-life').style.visibility = '')`);
  let worst = Infinity;
  for (let y = 0; y < im.h; y++) for (let x = 0; x < im.w; x++) {
    const ground = im.at(x, y);
    const ink = box.color.map((v, k) => v * box.alpha + ground[k] * (1 - box.alpha));
    worst = Math.min(worst, contrast(ink, ground));
  }
  return Math.round(worst * 100) / 100;
}

// The station a reader is on: the first whose dot is below the top bar.
const READING = `(() => {
  const lis = [...document.querySelectorAll('#walk-road .walk-station')];
  const i = lis.findIndex((li) => li.getBoundingClientRect().top + 8 > 72);
  return i < 0 ? null : { i, top: Math.round(lis[i].getBoundingClientRect().top) };
})()`;
const SCROLL_TO = (i) => `(() => {
  const li = document.querySelectorAll('#walk-road .walk-station')[${i}];
  scrollTo({ top: li.getBoundingClientRect().top + scrollY - 160, behavior: 'instant' });
})()`;

async function main() {
  const server = await serve();
  const base = 'http://127.0.0.1:' + server.address().port;
  const chrome = await launch();
  const c = connect(chrome.ws);
  try {
    await c.opened;

    console.log('\n=== the ink follows the reader and never un-draws ===\n');
    const ink = await page(c, base, KUMANO, 1280, 720, false);
    const before = await ink.run(`window.WalkRoad.debug()[0].inked`);
    await ink.run(`(() => { const d = window.WalkRoad.debug()[0]; scrollTo({ top: d.top + d.height, behavior: 'instant' }); })()`);
    await sleep(800);
    const deep = await ink.run(`window.WalkRoad.debug()[0]`);
    await ink.run(`scrollTo({ top: 0, behavior: 'instant' })`);
    await sleep(800);
    const back = await ink.run(`window.WalkRoad.debug()[0].inked`);
    ok(before < deep.stations, 'at the top of the page the road is not yet all inked (' + before + ' of ' + deep.stations + ')');
    ok(deep.inked === deep.stations, 'read to its foot, every station is inked');
    ok(back === deep.stations, 'and scrolling back up leaves the ink where it is');
    ok(await ink.run(`document.querySelectorAll('#walk-road .walk-station.is-inked').length === document.querySelectorAll('#walk-road .walk-station').length`), 'every station carries its ink');
    await ink.close();

    console.log('\n=== a rest\'s buttons reach every day ===\n');
    const nachi = await page(c, base, KUMANO, 1280, 720, false);
    const restState = `(() => {
      const r = document.querySelector('#walk-road .walk-station--rest');
      const [earlier, later] = r.querySelectorAll('.walk-rest-step');
      return { text: r.querySelector('.walk-station-text').textContent, when: r.querySelector('.walk-rest-steps time').dateTime,
        earlier: earlier.getAttribute('aria-disabled'), later: later.getAttribute('aria-disabled'), now: [...r.querySelectorAll('.walk-bead')].findIndex((b) => b.classList.contains('is-now')) };
    })()`;
    const first = await nachi.run(restState);
    ok(first.when === '2026-12-19' && first.later === 'true', 'it opens on the newest day, and later says it is at the end');
    await nachi.run(`(() => { const b = document.querySelector('#walk-road .walk-station--rest .walk-rest-step'); b.click(); b.click(); b.click(); b.click(); })()`);
    const oldest = await nachi.run(restState);
    ok(oldest.earlier === 'true' && oldest.when === '2026-12-17' && oldest.now === 0, 'earlier walks back to the first day of rest, and stops there');
    await nachi.close();
    const shikoku = await page(c, base, SHIKOKU, 1280, 720, false);
    const long = await shikoku.run(`(() => {
      const r = document.querySelector('#walk-road .walk-station--rest');
      const earlier = r.querySelector('.walk-rest-step');
      let n = 0;
      while (earlier.getAttribute('aria-disabled') !== 'true' && n < 400) { earlier.click(); n++; }
      return { steps: n, beads: r.querySelectorAll('.walk-bead').length, now: [...r.querySelectorAll('.walk-bead')].findIndex((b) => b.classList.contains('is-now')) };
    })()`);
    ok(long.steps >= 100 && long.beads <= 108 && long.now === 0, 'a rest of ' + (long.steps + 1) + ' days: every day reachable, ' + long.beads + ' beads, the first lit at the end');
    await shikoku.close();

    console.log('\n=== stepping a rest moves nothing below it (review) ===\n');
    const stepper = await page(c, base, SHIKOKU, 390, 844, true);
    const below = `Math.round(document.querySelectorAll('#walk-road .walk-station')[1].getBoundingClientRect().top + scrollY)`;
    const before1 = await stepper.run(below);
    const buttonTop = `Math.round(document.querySelector('#walk-road .walk-station--rest .walk-rest-step').getBoundingClientRect().top + scrollY)`;
    const buttonBefore = await stepper.run(buttonTop);
    await stepper.run(`(() => { const b = document.querySelector('#walk-road .walk-station--rest .walk-rest-step'); for (let i = 0; i < 6; i++) b.click(); })()`);
    await sleep(400);
    ok(await stepper.run(below) === before1 && await stepper.run(buttonTop) === buttonBefore, 'six steps back through the rest: the next day and the rest\'s own buttons stay where they were');
    await stepper.run(SCROLL_TO(40));
    await sleep(900);
    const yBefore = await stepper.run(`scrollY`);
    await stepper.run(`dispatchEvent(new Event('resize'))`);
    await sleep(700);
    ok(await stepper.run(`scrollY`) === yBefore, 'and iOS hiding its bar afterwards moves nothing');
    await stepper.close();

    console.log('\n=== a phone turning sideways and back ===\n');
    const phone = await page(c, base, SHIKOKU, 390, 844, true);
    await phone.run(SCROLL_TO(40));
    await sleep(900);
    const upright = await phone.run(READING);
    await phone.size(844, 390, true);
    await sleep(1200);
    const sideways = await phone.run(READING);
    await phone.size(390, 844, true);
    await sleep(1200);
    const again = await phone.run(READING);
    ok(upright && upright.i === 40, 'reading day 40: ' + JSON.stringify(upright));
    ok(sideways && sideways.i === upright.i && Math.abs(sideways.top - upright.top) <= 40, 'sideways, still on that day: ' + JSON.stringify(sideways));
    ok(again && again.i === upright.i && Math.abs(again.top - upright.top) <= 40, 'upright again, still on that day: ' + JSON.stringify(again));
    await phone.close();

    console.log('\n=== a laptop window made narrow and wide again ===\n');
    const laptop = await page(c, base, SHIKOKU, 1280, 800, false);
    await laptop.run(SCROLL_TO(25));
    await sleep(900);
    const wide = await laptop.run(READING);
    await laptop.size(700, 800, false);
    await sleep(1200);
    const narrow = await laptop.run(READING);
    ok(narrow && narrow.i === wide.i && Math.abs(narrow.top - wide.top) <= 40, 'narrow, still on day ' + wide.i + ': ' + JSON.stringify(narrow));
    await laptop.close();

    console.log('\n=== the shelf unfurls a finished road and folds it ===\n');
    const shelf = await page(c, base, TWO_SEALS, 1280, 800, false, { block: ['*archive-camino*'] });
    const seals = await shelf.run(`[...document.querySelectorAll('#walk-shelf .walk-shelf-seal')].map((b) => b.textContent)`);
    ok(seals.length === 2, 'two finished roads on the shelf: ' + JSON.stringify(seals));
    await shelf.run(`document.querySelectorAll('#walk-shelf .walk-shelf-seal')[1].click()`);
    await sleep(1200);
    const broken = await shelf.run(`({ note: (document.querySelector('#walk-unfurled .walk-unfurl-note') || {}).textContent, open: document.querySelectorAll('#walk-shelf .walk-shelf-seal')[1].getAttribute('aria-expanded') })`);
    ok(broken.note === 'The road could not be unfurled just now.' && broken.open === 'false', 'an archive that fails says so, and its seal stays closed');
    await shelf.run(`document.querySelectorAll('#walk-shelf .walk-shelf-seal')[0].click()`);
    await sleep(2500);
    const open = await shelf.run(`({ open: document.querySelectorAll('#walk-shelf .walk-shelf-seal')[0].getAttribute('aria-expanded'), stations: document.querySelectorAll('#walk-unfurled .walk-station').length, plate: !!document.querySelector('#walk-unfurled .walk-road-plate'), roads: window.WalkRoad.debug().length })`);
    ok(open.open === 'true' && open.stations > 50 && open.plate && open.roads === 2, 'Shikoku unfurls below, with its plate: ' + JSON.stringify(open));
    ok(await shelf.run(`!!(document.activeElement && document.activeElement.classList.contains('walk-road-plate-title'))`), 'and the reader is taken to its name, not left on the shelf');
    await shelf.run(`document.querySelectorAll('#walk-shelf .walk-shelf-seal')[0].click()`);
    await sleep(600);
    const folded = await shelf.run(`({ open: document.querySelectorAll('#walk-shelf .walk-shelf-seal')[0].getAttribute('aria-expanded'), hidden: document.getElementById('walk-unfurled').hidden, roads: window.WalkRoad.debug().length })`);
    ok(folded.open === 'false' && folded.hidden && folded.roads === 1, 'tapped again, it folds away and stops being drawn');
    await shelf.close();

    console.log('\n=== a road of one day ===\n');
    const one = await page(c, base, '/walk.html?feed=/scripts/fixtures/walk/feed-first-day.json&at=2026-12-10T11:00:00%2B09:00', 1280, 800, false, { theme: 'light' });
    await one.run(`scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })`);
    await sleep(2200);
    const lone = await one.run(`({ errors: window.__errors, stations: document.querySelectorAll('#walk-road .walk-station').length, notes: window.WalkRoad.debug()[0].notes, ended: window.WalkRoad.debug()[0].ended, enso: !!document.querySelector('.walk-origin .walk-road-ending-enso'), trail: !!document.querySelector('#walk-trail .walk-trail-ink') })`);
    ok(lone.stations === 1 && lone.notes === 0 && lone.ended && lone.enso && lone.trail && !lone.errors.length, 'one day: one station, no notes, the ending drawn, the path joined, nothing thrown (review focus 4): ' + JSON.stringify(lone));
    await one.close();

    console.log('\n=== the walker, and a jump without the show ===\n');
    const walker = await page(c, base, SHIKOKU, 1280, 800, false, { theme: 'light' });
    const roadOf = `window.WalkRoad.debug()[0]`;
    await walker.run(`scrollTo({ top: ${roadOf}.top + 400 - innerHeight * 0.74, behavior: 'instant' })`);
    await sleep(900);
    const mid = await walker.run(`${roadOf}.walker`);
    await walker.run(`scrollBy({ top: 500, behavior: 'instant' })`);
    await sleep(900);
    const moved = await walker.run(`${roadOf}.walker`);
    ok(mid && moved && moved.y > mid.y + 300, 'the walker walks with the reader: ' + JSON.stringify([mid, moved]));
    const shown = `document.querySelectorAll('#walk-road .walk-station.is-inked:not(.is-quiet)').length`;
    const stampsBefore = await walker.run(`${roadOf}.stamps`);
    const shownBefore = await walker.run(shown);
    await walker.run(`scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })`);
    await sleep(2200);
    const foot = await walker.run(`({ w: ${roadOf}.walker, stamps: ${roadOf}.stamps, inked: ${roadOf}.inked, stations: ${roadOf}.stations, shown: ${shown} })`);
    ok(foot.inked === foot.stations && foot.stamps === stampsBefore && foot.shown === shownBefore, 'a jump to the foot inks every day at once, with no ceremony (review focus 3): ' + JSON.stringify({ stamps: foot.stamps - stampsBefore, ceremonies: foot.shown - shownBefore, inked: foot.inked, of: foot.stations }));
    ok(foot.w && foot.w.sitting && foot.w.bowed, 'and the walker sits at the foot and bows: ' + JSON.stringify(foot.w));
    await walker.close();
    const glide = await page(c, base, SHIKOKU, 1280, 800, false, { theme: 'light' });
    await glide.run(`scrollTo({ top: ${roadOf}.top + 400 - innerHeight * 0.74, behavior: 'instant' })`);
    await sleep(900);
    const glideBefore = await glide.run(`({ stamps: ${roadOf}.stamps, shown: ${shown} })`);
    await glide.run(`scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' })`);
    await sleep(3000);
    const glided = await glide.run(`({ stamps: ${roadOf}.stamps, shown: ${shown}, inked: ${roadOf}.inked, stations: ${roadOf}.stations })`);
    // Only the first few days write themselves in: those crossed before the
    // pace shows the scroll is a jump; none stamps or rings.
    ok(glided.inked === glided.stations && glided.stamps === glideBefore.stamps && glided.shown - glideBefore.shown <= 5, 'a smooth jump to the foot (the site scrolls smoothly) is a jump too: no stamp, no bell, at most the first days written in (review): ' + JSON.stringify({ stamps: glided.stamps - glideBefore.stamps, ceremonies: glided.shown - glideBefore.shown }));
    await glide.close();
    const stepped = await page(c, base, SHIKOKU, 1280, 800, false, { theme: 'light' });
    await stepped.run(`scrollTo({ top: ${roadOf}.top - innerHeight * 0.5, behavior: 'instant' })`);
    for (let i = 0; i < 6; i++) { await stepped.run(`scrollBy({ top: 120, behavior: 'instant' })`); await sleep(350); }
    ok(await stepped.run(`${roadOf}.stamps`) >= 1, 'read slowly, a day\'s seal stamps as the ink arrives');
    await sleep(1900);
    const settled = await stepped.run(`(() => { const done = [...document.querySelectorAll('#walk-road .walk-station.is-inked:not(.is-quiet) .walk-station-body')]; return { written: done.length, masked: done.filter((b) => getComputedStyle(b).maskImage !== 'none').length }; })()`);
    ok(settled.written > 0 && settled.masked === 0, 'written in, a day keeps no mask, so a focus ring is never clipped (review): ' + JSON.stringify(settled));
    await stepped.close();
    // Where the walker sits, the yellow of its drawn body is read from the
    // pixels and set against the middle of the ensō it sits in.
    const seated = async (p, ring) => {
      const r = await p.run(`(() => { const e = ${ring}.getBoundingClientRect(); return { x: e.left + e.width / 2, y: e.top + e.height / 2 + scrollY, half: Math.round(e.width / 2) }; })()`);
      const left = Math.max(0, Math.round(r.x - r.half)), top = Math.round(r.y - r.half);
      const im = readPng(await p.shot({ x: left, y: top, width: 2 * r.half, height: 2 * r.half }));
      let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
      for (let y = 0; y < im.h; y++) for (let x = 0; x < im.w; x++) {
        const [R, G, B] = im.at(x, y);
        if (R > 200 && G > 140 && B < 110) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      }
      return x1 < 0 ? null : { dx: (x0 + x1) / 2 + left - r.x, dy: (y0 + y1) / 2 + top - r.y };
    };
    const centered = (d) => d && Math.abs(d.dx) <= 2 && Math.abs(d.dy) <= 2;
    for (const [size, w, h, m] of [['laptop', 1280, 800, false], ['phone', 390, 844, true]]) {
      const sits = await page(c, base, KUMANO, w, h, m, { theme: 'dark' });
      const rest = `document.querySelector('#walk-road .walk-station--rest .walk-enso')`;
      await sits.run(`(() => { const e = ${rest}.getBoundingClientRect(); scrollTo({ top: e.top + e.height / 2 + scrollY - innerHeight * 0.74 - 10, behavior: 'instant' }); })()`);
      await sleep(1200);
      const inRest = await seated(sits, rest);
      await sits.run(`scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })`);
      await sleep(4500);
      const atEnd = await seated(sits, `document.querySelector('.walk-road-ending-enso')`);
      ok(centered(inRest) && centered(atEnd), 'on a ' + size + ', the walker sits in the middle of a rest\'s ensō and of the ensō where the road ends: ' + JSON.stringify({ inRest, atEnd }));
      await sits.close();
    }

    console.log('\n=== one road from the duck, through a resize and a theme switch ===\n');
    const joined = `(() => {
      const duck = document.getElementById('walk-opening-duck').getBoundingClientRect();
      const trail = document.querySelector('#walk-trail .walk-trail-glow');
      const dot = document.querySelector('#walk-road .walk-station-dot, #walk-road .walk-enso');
      if (!trail || !dot) return null;
      const a = trail.getPointAtLength(0), b = trail.getPointAtLength(trail.getTotalLength());
      const m = trail.getScreenCTM(), at = (p) => ({ x: p.x * m.a + m.e, y: p.y * m.d + m.f });
      const A = at(a), B = at(b), d = dot.getBoundingClientRect();
      return { fromFeet: Math.round(Math.hypot(A.x - (duck.left + duck.width / 2), A.y - (duck.top + duck.height * 0.84))), toStation: Math.round(Math.hypot(B.x - (d.left + d.width / 2), B.y - (d.top + d.height / 2))) };
    })()`;
    const early = await page(c, base, KUMANO, 1280, 800, false, { theme: 'light', wait: 1400 });
    const drawing = await early.run(`(() => { const r = document.querySelector('.walk-trail-reveal'); const a = r && r.getAnimations()[0]; return a ? a.playState : 'none'; })()`);
    ok(drawing === 'running', 'during arrival the path draws down from the duck\'s feet (review): ' + drawing);
    await early.close();
    const landing = `(() => { const d = document.getElementById('walk-opening-duck'); const placed = d.getBoundingClientRect().left; const left = d.style.left; d.style.left = ''; const before = d.getBoundingClientRect().left; d.style.left = left; return Math.round(Math.abs(placed - before)); })()`;
    const brush = await page(c, base, KUMANO, 1280, 800, false, { theme: 'light' });
    ok(await brush.run(landing) <= 2, 'the duck stands where the door landed it, before any script (review): ' + await brush.run(landing) + ' px');
    const wideJoin = await brush.run(joined);
    ok(wideJoin && wideJoin.fromFeet <= 6 && wideJoin.toStation <= 6, 'the brush leaves the duck\'s feet and meets the first station: ' + JSON.stringify(wideJoin));
    await brush.size(390, 844, true);
    await sleep(900);
    const narrowJoin = await brush.run(joined);
    ok(await brush.run(landing) <= 2, 'and on a phone (review): ' + await brush.run(landing) + ' px');
    ok(narrowJoin && narrowJoin.fromFeet <= 6 && narrowJoin.toStation <= 6, 'and still does after the screen narrows (review focus 2): ' + JSON.stringify(narrowJoin));
    const lightFill = await brush.run(`getComputedStyle(document.querySelector('.walk-road-ribbon')).fill`);
    await brush.run(`document.getElementById('moon-toggle').click()`);
    await sleep(400);
    const switched = await brush.run(`({ fill: getComputedStyle(document.querySelector('.walk-road-ribbon')).fill, trail: getComputedStyle(document.querySelector('.walk-trail-ink')).fill, again: ['is-before', 'is-arriving'].some((c) => document.querySelector('.walk-opening').classList.contains(c)) })`);
    ok(switched.fill !== lightFill && switched.fill === switched.trail && !switched.again, 'a theme switch recolors the brush and the path in place, and the hero does not arrive again (review focus 1): ' + JSON.stringify({ lightFill, switched }));
    await brush.close();

    console.log('\n=== the road\'s margins, and past its foot ===\n');
    const margins = await page(c, base, SHIKOKU, 1280, 800, false, { theme: 'light' });
    const clash = await margins.run(`(() => {
      const hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
      const seasons = [...document.querySelectorAll('#walk-road .walk-road-season')].map((k) => k.getBoundingClientRect());
      const sites = [...document.querySelectorAll('#walk-road .walk-site')].map((m) => m.getBoundingClientRect());
      return { seasons: seasons.length, behind: seasons.filter((a) => sites.some((b) => hit(a, b))).length };
    })()`);
    ok(clash.seasons > 0 && clash.behind === 0, 'a season\'s kanji never sits behind a sacred place\'s name (review): ' + JSON.stringify(clash));
    await margins.close();
    const washed = await page(c, base, KUMANO, 1280, 800, false, { theme: 'light' });
    await washed.run(SCROLL_TO(4));
    await sleep(900);
    const crossing = await washed.run(`document.getElementById('walk-wash').style.opacity`);
    await washed.run(`scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })`);
    await sleep(900);
    const past = await washed.run(`document.getElementById('walk-wash').style.opacity`);
    ok(crossing === '1' && past === '0', 'the province washes the page while the ink crosses it, and lifts past the road\'s foot (review): ' + JSON.stringify({ crossing, past }));
    await washed.close();

    console.log('\n=== what the page shows, said to every reader ===\n');
    const said = await page(c, base, SHIKOKU, 1280, 800, false, { theme: 'light' });
    const notes = await said.run(`(() => {
      const shown = [...document.querySelectorAll('#walk-road .walk-road-gap')].map((n) => n.textContent);
      const read = [...document.querySelectorAll('#walk-road .walk-stations .walk-sr')].filter((n) => !n.closest('[aria-hidden="true"]')).map((n) => n.textContent);
      return { shown, read };
    })()`);
    ok(notes.shown.length > 0 && JSON.stringify(notes.shown) === JSON.stringify(notes.read), 'what passed between days is read in the list, in its place, as it is shown (review): ' + JSON.stringify(notes));
    await said.close();
    const ursids = await page(c, base, URSIDS, 1280, 800, false, { theme: 'light', wait: 1500 });
    const named = await ursids.run(`(() => { const m = document.getElementById('walk-opening-moon'); return { hidden: m.hidden, label: m.getAttribute('aria-label'), note: document.getElementById('walk-opening-note').textContent }; })()`);
    ok(!named.hidden && /Ursids/.test(named.note) && /Ursids/.test(named.label), 'a shower named under the moon is named in the moon\'s label too (review): ' + JSON.stringify(named));
    await ursids.close();
    const unsounded = await page(c, base, KUMANO, 1280, 800, false, { theme: 'light', block: ['*walk-sound.js*'] });
    ok(await unsounded.run(`document.getElementById('walk-listen').hidden`) === true, 'with its sounds unable to load, Listen is not offered (review)');
    await unsounded.close();
    const still = await page(c, base, KUMANO, 1280, 800, false, { theme: 'light', reduce: true });
    const lightSky = await still.run(SKY_PRINT);
    await still.run(`document.getElementById('moon-toggle').click()`);
    await sleep(400);
    const darkSky = await still.run(SKY_PRINT);
    const stillFalls = await still.run(`window.WalkSkyLife.debug()`);
    ok(stillFalls.falls && !stillFalls.running && darkSky !== lightSky, 'with motion reduced, a theme switch repaints the still sky in the new theme (review): ' + JSON.stringify({ lightSky, darkSky, life: stillFalls }));
    await still.close();

    console.log('\n=== text outside the words, read from the pixels ===\n');
    for (const [hour, hm, sizes] of [['golden', '15:50', ['phone']], ['dusk', '16:55', ['laptop', 'phone']], ['night', '23:00', ['laptop', 'phone']]]) {
      for (const size of sizes) {
        const [w, h, m] = size === 'phone' ? [390, 844, true] : [1280, 800, false];
        const lit = await page(c, base, '/walk.html?feed=/scripts/fixtures/walk/feed-nakahechi.json&at=2026-11-29T' + hm + ':00%2B09:00', w, h, m, { theme: 'light', wait: 5200 });
        const listenAt = await textContrast(lit, '#walk-listen');
        const backAt = await textContrast(lit, '.walk-back');
        ok(listenAt >= 4.5 && backAt >= 4.5, 'light ' + hour + ' on a ' + size + ': Listen ' + listenAt + ', the back link ' + backAt + ' (review)');
        await lit.close();
      }
    }

    console.log('\n=== the visitor\'s theme is the page\'s, at any hour ===\n');
    const night = await page(c, base, NIGHT, 1280, 800, false, { theme: 'light' });
    const kept = await night.run(`({ theme: document.documentElement.getAttribute('data-theme'), cookie: document.cookie, sky: document.querySelector('.walk-opening').dataset.sky, bar: document.querySelector('meta[name="theme-color"]').content, label: document.getElementById('moon-toggle').getAttribute('aria-label') })`);
    ok(kept.theme === 'light' && kept.sky === 'night' && /theme=light/.test(kept.cookie), 'at the duck\'s night a light visitor keeps a light page: ' + JSON.stringify(kept));
    ok(kept.label === 'Switch to dark mode' && kept.bar.toLowerCase() === '#f5f0e8', 'and the toggle and the bar say light: ' + kept.label + ' ' + kept.bar);
    const wordsInk = await night.run(`getComputedStyle(document.querySelector('.walk-opening-words')).color`);
    ok(wordsInk === 'rgb(44, 36, 30)', 'the words keep the light theme\'s ink under a night wash: ' + wordsInk);
    const seedsBefore = await night.run(`window.WalkSkyLife.debug().seeds`);
    await night.run(`dispatchEvent(new Event('resize'))`);
    await sleep(600);
    const seedsAfter = await night.run(`window.WalkSkyLife.debug().seeds`);
    ok(typeof seedsBefore === 'number' && seedsAfter === seedsBefore, 'a resize that changes nothing (iOS hiding its bar) leaves every star where it was (review): ' + seedsBefore + ' → ' + seedsAfter);
    await night.run(`document.getElementById('moon-toggle').click()`);
    await sleep(300);
    ok(await night.run(`document.documentElement.getAttribute('data-theme')`) === 'dark', 'the toggle cycles as on every page');
    await night.run(`document.getElementById('moon-toggle').click()`);
    await sleep(600);
    const starred = await night.run(`({ star: document.body.classList.contains('constellation'), life: window.WalkSkyLife.debug() })`);
    ok(starred.star && starred.life.stars === 0, 'in star mode the opening draws no stars of its own: ' + JSON.stringify(starred));
    await night.close();
    const daylight = await page(c, base, KUMANO, 1280, 800, false, { theme: 'light' });
    ok(await daylight.run(`document.documentElement.getAttribute('data-theme')`) === 'light', 'by day the visitor\'s light theme stands');
    const heard = await daylight.run(`(() => { const b = document.getElementById('walk-listen'); const before = b.getAttribute('aria-pressed') + '/' + window.WalkSound.on; b.click(); const on = b.getAttribute('aria-pressed') + '/' + window.WalkSound.on; b.click(); return [before, on, b.getAttribute('aria-pressed') + '/' + window.WalkSound.on, b.textContent]; })()`);
    ok(JSON.stringify(heard) === JSON.stringify(['false/false', 'true/true', 'false/false', 'Listen']), 'Listen is off until pressed, says when it is on, and keeps its name: ' + JSON.stringify(heard));
    ok(await daylight.run(`document.getElementById('walk-listen').hidden`) === false, 'and it is offered once its sounds have loaded');
    await daylight.close();
    // Chrome keeps the page in its back-forward cache: a page restored from
    // there must not be left hidden or mid-arrival.
    const comeBack = await page(c, base, KUMANO, 1280, 800, false, { theme: 'light' });
    const leaving = await comeBack.run(`(window.__stayed = true, document.querySelector('.walk-opening').classList.contains('is-arriving'))`);
    await comeBack.run(`location.href = '/press.html'`);
    await sleep(1200);
    await comeBack.run(`history.back()`);
    await sleep(400);
    const returned = await comeBack.run(`({ before: document.querySelector('.walk-opening').classList.contains('is-before'), arriving: document.querySelector('.walk-opening').classList.contains('is-arriving'), cached: !!window.__stayed })`);
    ok(leaving && returned.cached && !returned.before && !returned.arriving, 'a page come back to from the cache is whole, never left mid-arrival (review focus 5): ' + JSON.stringify({ leaving, returned }));
    await comeBack.close();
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

main().catch((e) => { console.error('check-road: ' + e.message); process.exit(1); });
