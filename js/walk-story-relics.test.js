/* =============================================
   The walk's photos, opened whole, in a lightbox made of the walk

   Run via:  node js/walk-story-relics.test.js

   js/walk-story-relics.js runs here against a fake page built from the
   shipped scenes, relics and lightbox. Checked:
   - a tap on a photo that shows opens it, in the sky of the scene it was
     taken in, its thumbnail standing as the print until the whole photo
     is decoded; scene 07's button opens the first;
   - it grows out of the pin tapped (a circle the pin's size, clipped from
     the frame's centre square) and closes back into the current photo's
     pin, or fades where none shows; Close, Esc and the backdrop all close
     it that way; nothing moves under reduced motion;
   - never the last photo first: a late photo stepped past shows nothing,
     and the neighbours are fetched ahead;
   - where you stood: the seven pins on scene 07's route, where the relics
     stand, inked to the current one, which is marked; a pin goes there;
   - the arrows, the keys and a swipe step through all seven, round again;
   - a photo not yet reached opens nothing, and a later scene's lying over
     a shown one gives way to it.
   ============================================= */

'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const relicTags = html.match(/<img class="ws-relic"[^>]*>/g);
const summaryD = /<path class="ws-summary-path" d="([^"]+)"/.exec(html)[1];
// Each photo's scene sky, as the page draws it.
const skyByFile = {};
html.split('<section class="walk-story-scene"').slice(1).forEach(function (b) {
  const sky = /^[^>]*data-sky="(\w+)"/.exec(b)[1];
  (b.match(/class="ws-photo-image" href="([^"]+)"/g) || []).forEach(function (m) {
    const f = /href="([^"]+)"/.exec(m)[1];
    if (!skyByFile[f]) skyByFile[f] = sky;
  });
});

let passed = 0, failed = 0;
const failures = [];
function ok(c, label) { if (c) { passed++; console.log('  ✓ ' + label); } else { failed++; failures.push(label); console.log('  ✗ ' + label); } }
function eq(a, e, label) { ok(a === e, label + '  (' + JSON.stringify(a) + ')'); }
function attr(tag, name) { const m = new RegExp('\\s' + name + '="([^"]*)"').exec(tag); return m ? m[1] : null; }

function el(tag, cls, attrs, parent) {
  const props = {};
  const n = {
    nodeType: 1, tag: tag, classes: new Set((cls || '').split(' ').filter(Boolean)), attrs: Object.assign({}, attrs || {}),
    parentNode: parent || null, children: [], listeners: {}, opacity: 1, rect: { left: 0, top: 0, width: 0, height: 0, right: 0, bottom: 0 },
    animations: [], textContent: '',
    style: { getPropertyValue: function (k) { return props[k] || ''; }, setProperty: function (k, v) { props[k] = v; } },
    getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
    setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'class') { this.classes = new Set(String(v).split(' ')); } },
    removeAttribute(k) { delete this.attrs[k]; },
    appendChild(c) { c.parentNode = n; n.children.push(c); return c; },
    addEventListener(t, f) { (this.listeners[t] = this.listeners[t] || []).push(f); },
    fire(t, e) { (this.listeners[t] || []).forEach(function (f) { f(e || {}); }); },
    closest(sel) {
      const want = sel.split(',').map(function (s) { return s.trim().slice(1); });
      for (let x = this; x; x = x.parentNode) if (x.classes && want.some(function (c) { return x.classes.has(c); })) return x;
      return null;
    },
    querySelector(sel) { return all(this).filter(function (x) { return x !== n && matches(x, sel); })[0] || null; },
    querySelectorAll(sel) { return all(this).filter(function (x) { return x !== n && sel.split(',').some(function (s) { return matches(x, s.trim()); }); }); },
    getBoundingClientRect() { return n.rect; },
    animate(frames, opts) {
      const a = { frames: frames, opts: opts, onfinish: null, cancelled: false, cancel: function () { a.cancelled = true; } };
      n.animations.push(a);
      return a;
    },
    getAnimations() { return n.animations.filter(function (a) { return !a.cancelled; }); }
  };
  Object.defineProperty(n, 'className', { get: function () { return Array.from(n.classes).join(' '); }, set: function (v) { n.classes = new Set(String(v).split(' ').filter(Boolean)); } });
  n.classList = {
    add: function (c) { n.classes.add(c); }, remove: function (c) { n.classes.delete(c); },
    contains: function (c) { return n.classes.has(c); },
    toggle: function (c, on) { if (on) n.classes.add(c); else n.classes.delete(c); }
  };
  if (parent) parent.children.push(n);
  return n;
}
function all(n) { return [n].concat(...n.children.map(all)); }
function matches(n, sel) { return sel === n.tag || (sel[0] === '.' && n.classes.has(sel.slice(1))); }
function rect(x, y, w, h) { return { left: x, top: y, width: w, height: h, right: x + w, bottom: y + h }; }

function page(opts) {
  opts = opts || {};
  const doc = el('html');
  const root = el('section', 'walk-story', {}, doc);
  const later = el('section', 'walk-story-scene', { 'data-sky': 'night' }, root);
  const scenes = {};
  function scene(sky) { return scenes[sky] || (scenes[sky] = el('section', 'walk-story-scene', { 'data-sky': sky }, root)); }
  // The shipped relics, on scene 07's map.
  const map = el('div', 'ws-summary-map', {}, scene('dusk'));
  el('path', 'ws-summary-path', { d: summaryD }, map);
  const relics = relicTags.map(function (t) {
    const r = el('img', 'ws-relic', { src: attr(t, 'src'), 'data-full': attr(t, 'data-full'), 'data-km': attr(t, 'data-km') }, map);
    const style = attr(t, 'style');
    r.style.setProperty('--at', /--at:([\d.]+)/.exec(style)[1]);
    r.style.left = /left:([\d.]+%)/.exec(style)[1];
    r.style.top = /top:([\d.]+%)/.exec(style)[1];
    return r;
  });
  // Every photo on a line, in the scene it was taken in.
  const lines = {};
  Object.keys(skyByFile).forEach(function (f) {
    const g = el('g', 'ws-photo', {}, scene(skyByFile[f]));
    el('image', 'ws-photo-image', { href: f }, g);
    const ring = el('circle', 'ws-photo-ring', {}, g);
    ring.rect = rect(100, 700, 40, 40);
    lines[f] = { g: g, image: g.children[0], ring: ring };
  });
  const over = el('g', 'ws-photo', {}, later);
  el('image', 'ws-photo-image', { href: 'assets/reliquary/photo-7.jpg' }, over);
  over.opacity = 0;
  const opener = el('button', 'ws-photos-open', {}, scene('dusk'));

  const box = el('dialog', 'ws-lightbox', {}, doc);
  const sky = el('div', 'ws-lightbox-sky', {}, box);
  const prev = el('button', 'ws-lightbox-step ws-lightbox-prev', {}, box);
  const fig = el('figure', '', {}, box);
  const frame = el('div', 'ws-lightbox-frame', {}, fig);
  frame.rect = rect(460, 40, 520, 693.3);
  const printImg = el('img', 'ws-lightbox-print', {}, frame);
  const img = el('img', 'ws-lightbox-image', {}, frame);
  const where = el('figcaption', 'ws-lightbox-where', {}, fig);
  const mapEl = el('div', 'ws-lightbox-map', {}, where);
  const count = el('span', 'ws-lightbox-count', {}, where);
  const caption = el('span', 'ws-lightbox-caption', {}, where);
  const next = el('button', 'ws-lightbox-step ws-lightbox-next', {}, box);
  const close = el('button', 'ws-lightbox-close', {}, box);
  ['src', 'alt'].forEach(function (k) {
    [printImg, img].forEach(function (n) { Object.defineProperty(n, k, { get: function () { return n.attrs[k]; }, set: function (v) { n.attrs[k] = v; } }); });
  });
  const decodes = [];
  img.decode = function () { let done; const pr = new Promise(function (res, rej) { done = { res: res, rej: rej }; }); decodes.push(done); return pr; };
  box.open = false;
  box.showModal = function () { this.open = true; };
  box.close = function () { this.open = false; };

  let under = [];
  const tracked = [], fetched = [];
  const win = {
    document: {
      querySelector: function (s) { return s === '.walk-story' ? root : null; },
      getElementById: function (id) { return id === 'ws-lightbox' ? box : null; },
      elementsFromPoint: function () { return under; },
      createElement: function (t) { return el(t); },
      createElementNS: function (ns, t) { return el(t); }
    },
    innerWidth: 1440, innerHeight: 900,
    matchMedia: function () { return { matches: !!opts.reduce }; },
    getComputedStyle: function (n) { return { opacity: String(n.opacity) }; },
    Image: function () { Object.defineProperty(this, 'src', { set: function (v) { fetched.push(v); } }); },
    Promise: Promise,
    umami: { track: function (name, data) { tracked.push([name, data]); } }
  };
  win.window = win;
  vm.createContext(win);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', 'walk-story-relics.js'), 'utf8'), win);
  return {
    root: root, box: box, sky: sky, frame: frame, print: printImg, img: img, count: count, caption: caption, map: mapEl,
    prev: prev, next: next, close: close, opener: opener, relics: relics, lines: lines, over: over,
    decodes: decodes, fetched: fetched, tracked: tracked,
    tap: function (target, stack) { under = stack || [target]; root.fire('click', { target: target, clientX: 10, clientY: 10 }); },
    pins: function () { return mapEl.children.filter(function (c) { return c.classes.has('ws-lightbox-pin'); }); }
  };
}

const order = relicTags.map(function (t) { return /photo-(\d)/.exec(attr(t, 'src'))[1]; });
const full = function (k) { return 'assets/reliquary/full/photo-' + order[k] + '.webp'; };
function settle() { return new Promise(function (r) { setTimeout(r, 0); }); }

(async function () {
  console.log('\n=== a tap opens it, in its own light ===\n');

  const p = page();
  const k2 = order.indexOf('2');
  p.tap(p.lines['assets/reliquary/photo-2.jpg'].image);
  ok(p.box.open, 'a photo the line has reached opens');
  eq(p.img.src, full(k2), 'whole, not the thumbnail');
  eq(p.box.getAttribute('data-sky'), skyByFile['assets/reliquary/photo-2.jpg'], 'in the sky of the scene it was taken in');
  eq(p.print.src, 'assets/reliquary/photo-2.jpg', 'its thumbnail stands as the print while it loads');
  ok(p.img.classes.has('is-loading'), 'and the photo itself waits until it is whole');
  eq(p.count.textContent, 'Photo ' + (k2 + 1) + ' of 7', 'which of the seven');
  eq(p.caption.textContent, attr(relicTags[k2], 'data-km') + ' km into the walk', 'and how far into the walk');
  ok(/^Photo \d of 7 from the walk, [\d.]+ km in$/.test(p.img.alt), 'said so to a screen reader  (' + p.img.alt + ')');
  ok(p.tracked.length === 1 && p.tracked[0][0] === 'story-photo-open', 'counted, without saying who');
  const skies = Object.keys(skyByFile).map(function (f) { return skyByFile[f]; });
  ok(skies.indexOf('golden') !== -1 && skies.indexOf('dawn') !== -1 && skies.indexOf('day') !== -1, 'the seven come from dawn, day and the golden hour  (' + Array.from(new Set(skies)).join(', ') + ')');

  console.log('\n=== it grows out of its pin, and goes back ===\n');

  const grow = p.frame.animations[0];
  ok(grow && /translate\(.+\) scale\(0\.0\d+\)/.test(grow.frames[0].transform) && /^inset\(86\.6\d*px 0px round 260px\)$/.test(grow.frames[0].clipPath),
    'it starts as a circle the pin\'s size, the frame\'s centre square  (' + (grow && grow.frames[0].clipPath) + ')');
  ok(grow && grow.frames[1].transform === 'none' && grow.frames[1].clipPath === 'inset(0px 0px round 4px)', 'and opens to the whole frame');
  ok(p.sky.animations.length === 1 && p.sky.animations[0].frames[0].opacity === 0, 'the sky comes in around it');
  p.close.fire('click');
  ok(p.box.open, 'Close first takes it back');
  const shrink = p.frame.animations[p.frame.animations.length - 1];
  ok(shrink.frames[0].transform === 'none' && /scale/.test(shrink.frames[1].transform), 'into the pin it came from');
  shrink.onfinish();
  ok(!p.box.open && p.frame.getAnimations().length === 0, 'then closes, leaving nothing running');

  p.opener.fire('click');
  ok(p.box.open && p.img.src === full(0), "scene 07's button opens the first photo, for a keyboard or a screen reader");
  const fade = p.frame.animations[p.frame.animations.length - 1];
  ok(fade.frames[0].transform === 'scale(0.94)' && fade.frames[0].opacity === 0, 'from no pin, it surfaces');
  let stopped = false;
  p.box.fire('cancel', { preventDefault: function () { stopped = true; } });
  ok(stopped && p.box.open, 'Esc closes it the same way, not at once');
  p.frame.animations[p.frame.animations.length - 1].onfinish();
  ok(!p.box.open, 'and then it is closed');

  p.opener.fire('click');
  const opened = p.frame.animations.length;
  p.box.fire('click', { target: p.img });
  ok(p.frame.animations.length === opened && p.box.open, 'a tap on the photo itself does not close it');
  p.box.fire('click', { target: p.sky });
  ok(p.frame.animations.length === opened + 1, 'a tap on the sky around it does');
  p.frame.animations[p.frame.animations.length - 1].onfinish();

  const still = page({ reduce: true });
  still.tap(still.lines['assets/reliquary/photo-2.jpg'].image);
  ok(still.box.open && still.frame.animations.length === 0 && still.sky.animations.length === 0, 'under reduced motion it simply opens');
  still.close.fire('click');
  ok(!still.box.open, 'and simply closes');

  console.log('\n=== never the last photo first ===\n');

  const f = page();
  f.tap(f.relics[0]);
  ok(f.img.classes.has('is-loading'), 'a photo asked for hides the one before it at once');
  f.decodes[0].res();
  await settle();
  ok(!f.img.classes.has('is-loading'), 'and develops once it is whole');
  f.next.fire('click');
  f.next.fire('click');
  ok(f.img.classes.has('is-loading') && f.print.src === 'assets/reliquary/photo-' + order[2] + '.jpg', 'stepping on hides it again, its own print standing in');
  f.decodes[1].rej(new Error('superseded'));
  await settle();
  ok(f.img.classes.has('is-loading'), 'a photo stepped past, finishing late, shows nothing');
  f.decodes[2].res();
  await settle();
  ok(!f.img.classes.has('is-loading') && f.img.src === full(2), 'the one asked for last is the one shown');
  ok(f.fetched.indexOf(full(3)) !== -1 && f.fetched.indexOf(full(1)) !== -1, 'its neighbours are fetched ahead, so a step is instant');
  ok(new Set(f.fetched).size === f.fetched.length, 'each only once');

  console.log('\n=== where you stood ===\n');

  const w = page();
  const pins = w.pins();
  eq(pins.length, 7, 'seven pins on the route');
  const routes = w.map.children.filter(function (c) { return c.tag === 'svg'; });
  ok(routes.length === 1 && routes[0].attrs.viewBox === '60 84 282 190' && routes[0].children.every(function (c) { return c.attrs.d === summaryD && c.attrs.pathLength === '1'; }),
    "scene 07's route, cropped to where it runs");
  ok(pins.every(function (pin, k) {
    const style = attr(relicTags[k], 'style');
    const x = +/left:([\d.]+)%/.exec(style)[1] / 100 * 390, y = +/top:([\d.]+)%/.exec(style)[1] / 100 * 320;
    return Math.abs(parseFloat(pin.style.left) - (x - 60) / 282 * 100) < 0.01 && Math.abs(parseFloat(pin.style.top) - (y - 84) / 190 * 100) < 0.01;
  }), 'each where its relic stands on that map');
  ok(pins.every(function (pin, k) { return pin.children[0].src === 'assets/reliquary/photo-' + order[k] + '.jpg'; }) &&
    pins.every(function (pin) { return /^Photo \d, [\d.]+ km into the walk$/.test(pin.attrs['aria-label']); }),
    'each its own photo, named for a screen reader');
  w.tap(w.relics[3]);
  ok(pins[3].attrs['aria-current'] === 'true' && pins.filter(function (x) { return x.attrs['aria-current']; }).length === 1, 'the current one is marked');
  ok(pins.slice(0, 3).every(function (x) { return x.classes.has('is-walked'); }) && !pins[4].classes.has('is-walked'), 'those before it walked');
  const walkedPath = routes[0].children[1];
  eq(walkedPath.style.strokeDashoffset, String(1 - +/--at:([\d.]+)/.exec(attr(relicTags[3], 'style'))[1]), 'the route inked as far as it');
  pins[5].fire('click');
  ok(w.img.src === full(5) && pins[5].attrs['aria-current'] === 'true', 'a pin goes to its photo');
  const slide = w.frame.animations[w.frame.animations.length - 1];
  ok(/^translateX\(40px\)$/.test(slide.frames[0].transform), 'sliding in from the way it lies');

  console.log('\n=== all seven, by arrow, key and swipe ===\n');

  const r = page();
  r.tap(r.relics[6]);
  r.next.fire('click');
  eq(r.img.src, full(0), 'on from the last comes round to the first');
  r.prev.fire('click');
  eq(r.img.src, full(6), 'and back again');
  let keys = 0;
  r.box.fire('keydown', { key: 'ArrowLeft', preventDefault: function () { keys++; } });
  eq(r.img.src, full(5), 'the left arrow steps back');
  r.box.fire('keydown', { key: 'ArrowRight', preventDefault: function () { keys++; } });
  eq(r.img.src, full(6), 'the right arrow steps on');
  ok(keys === 2, 'and neither scrolls the page behind');
  function swipe(dx, dy) { r.frame.fire('pointerdown', { clientX: 300, clientY: 300, pointerId: 1 }); r.frame.fire('pointerup', { clientX: 300 + dx, clientY: 300 + dy, pointerId: 1 }); }
  swipe(-90, 10);
  eq(r.img.src, full(0), 'a swipe to the left steps on');
  swipe(90, -8);
  eq(r.img.src, full(6), 'to the right, back');
  swipe(-30, 0);
  swipe(-60, 120);
  eq(r.img.src, full(6), 'a nudge, or a swipe that is mostly up or down, does nothing');

  console.log('\n=== only what shows ===\n');

  const q = page();
  const unreached = q.lines['assets/reliquary/photo-3.jpg'];
  unreached.g.opacity = 0;
  q.tap(unreached.image);
  ok(!q.box.open, 'a photo the line has not reached opens nothing');
  q.tap(q.over.children[0], [q.over.children[0], q.lines['assets/reliquary/photo-4.jpg'].image]);
  ok(q.box.open && q.img.src === 'assets/reliquary/full/photo-4.webp', "a later scene's unreached photo, lying over a shown one, gives way to it");
  q.root.fire('pointerover', { target: unreached.image });
  q.root.fire('pointerover', { target: q.lines['assets/reliquary/photo-4.jpg'].image });
  ok(!unreached.g.classes.has('is-openable') && q.lines['assets/reliquary/photo-4.jpg'].g.classes.has('is-openable'), 'only a photo that shows offers a pointer');

  console.log('\n' + passed + ' passed, ' + failed + ' failed');
  if (failed) {
    console.log('\nFailures:');
    failures.forEach(function (x) { console.log('  - ' + x); });
    process.exit(1);
  }
})();
