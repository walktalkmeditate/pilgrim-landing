/* =============================================
   The walk's photos, opened whole

   Run via:  node js/walk-story-relics.test.js

   js/walk-story-relics.js runs here against a fake page built from the
   shipped summary relics. Checked:
   - a tap on a photo that shows opens it whole, with its place in the walk;
     scene 07's button opens the first;
   - a photo not yet reached opens nothing, and a later scene's lying over
     a shown one gives way to it;
   - the arrows, the buttons and the keys step through all seven in walk
     order, round again at the ends;
   - Close, or a tap beside the photo, closes it;
   - a photo asked for never shows the last one first: it stays hidden
     until it is whole, a late one stepped past shows nothing, and its
     neighbours are fetched ahead;
   - a photo not yet reached shows no pointer.
   ============================================= */

'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const relicTags = html.match(/<img class="ws-relic"[^>]*>/g);

let passed = 0, failed = 0;
const failures = [];
function ok(c, label) { if (c) { passed++; console.log('  ✓ ' + label); } else { failed++; failures.push(label); console.log('  ✗ ' + label); } }
function eq(a, e, label) { ok(a === e, label + '  (' + JSON.stringify(a) + ')'); }
function attr(tag, name) { const m = new RegExp('\\s' + name + '="([^"]*)"').exec(tag); return m ? m[1] : null; }

function el(tag, cls, attrs, parent) {
  const n = {
    nodeType: 1, tag: tag, classes: new Set((cls || '').split(' ').filter(Boolean)), attrs: Object.assign({}, attrs || {}),
    parentNode: parent || null, children: [], listeners: {}, opacity: 1,
    classList: null,
    getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
    addEventListener(t, f) { (this.listeners[t] = this.listeners[t] || []).push(f); },
    fire(t, e) { (this.listeners[t] || []).forEach(function (f) { f(e); }); },
    closest(sel) {
      const want = sel.split(',').map(function (s) { return s.trim().slice(1); });
      for (let x = this; x; x = x.parentNode) if (x.classes && want.some(function (c) { return x.classes.has(c); })) return x;
      return null;
    },
    querySelector(sel) { return all(this).filter(function (x) { return x !== n && matches(x, sel); })[0] || null; },
    querySelectorAll(sel) { return all(this).filter(function (x) { return x !== n && matches(x, sel); }); }
  };
  n.classList = {
    add: function (c) { n.classes.add(c); },
    remove: function (c) { n.classes.delete(c); },
    contains: function (c) { return n.classes.has(c); },
    toggle: function (c, on) { if (on) n.classes.add(c); else n.classes.delete(c); }
  };
  if (parent) parent.children.push(n);
  return n;
}
function all(n) { return [n].concat(...n.children.map(all)); }
function matches(n, sel) { return sel === n.tag || (sel[0] === '.' && n.classes.has(sel.slice(1))); }

function page() {
  const doc = el('html');
  const root = el('section', 'walk-story', {}, doc);
  const later = el('section', 'walk-story-scene', {}, root);
  const scene = el('section', 'walk-story-scene', {}, root);
  const relics = relicTags.map(function (t) {
    return el('img', 'ws-relic', { src: attr(t, 'src'), 'data-full': attr(t, 'data-full'), 'data-km': attr(t, 'data-km') }, scene);
  });
  function photo(file, parent) {
    const g = el('g', 'ws-photo', {}, parent);
    const image = el('image', '', { href: file }, g);
    return { g: g, image: image };
  }
  const shownPhoto = photo('assets/reliquary/photo-4.jpg', scene);
  const unreached = photo('assets/reliquary/photo-3.jpg', scene);
  const over = photo('assets/reliquary/photo-7.jpg', later);
  unreached.g.opacity = 0;
  over.g.opacity = 0;

  const opener = el('button', 'ws-photos-open', {}, scene);
  const box = el('dialog', 'ws-lightbox', {}, doc);
  const img = el('img', 'ws-lightbox-image', {}, box);
  const caption = el('figcaption', 'ws-lightbox-caption', {}, box);
  const prev = el('button', 'ws-lightbox-prev', {}, box);
  const next = el('button', 'ws-lightbox-next', {}, box);
  const close = el('button', 'ws-lightbox-close', {}, box);
  // Each decode waits until the test lets it finish.
  const decodes = [];
  img.decode = function () { let done; const pr = new Promise(function (res, rej) { done = { res: res, rej: rej, src: img.src }; }); decodes.push(done); return pr; };
  const fetched = [];
  box.open = false;
  box.showModal = function () { this.open = true; };
  box.close = function () { this.open = false; };

  let under = [];
  const tracked = [];
  const win = {
    document: {
      querySelector: function (s) { return s === '.walk-story' ? root : null; },
      getElementById: function (id) { return id === 'ws-lightbox' ? box : null; },
      elementsFromPoint: function () { return under; }
    },
    getComputedStyle: function (n) { return { opacity: String(n.opacity) }; },
    Image: function () { const me = this; Object.defineProperty(me, 'src', { set: function (v) { fetched.push(v); } }); },
    Promise: Promise,
    umami: { track: function (name, data) { tracked.push([name, data]); } }
  };
  win.window = win;
  vm.createContext(win);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', 'walk-story-relics.js'), 'utf8'), win);
  return {
    root: root, box: box, img: img, opener: opener, decodes: decodes, fetched: fetched, caption: caption, prev: prev, next: next, close: close, relics: relics, tracked: tracked,
    shownPhoto: shownPhoto, unreached: unreached, over: over,
    tap: function (target, stack) { under = stack || [target]; root.fire('click', { target: target, clientX: 10, clientY: 10 }); }
  };
}

const order = relicTags.map(function (t) { return /photo-(\d)/.exec(attr(t, 'src'))[1]; });

console.log('\n=== a tap opens the photo whole ===\n');

const p = page();
p.tap(p.shownPhoto.image);
ok(p.box.open, 'a photo the line has reached opens');
eq(p.img.src, 'assets/reliquary/full/photo-4.webp', 'whole, not the thumbnail');
const k4 = order.indexOf('4');
eq(p.caption.textContent, 'Photo ' + (k4 + 1) + ' of 7 · ' + attr(relicTags[k4], 'data-km') + ' km into the walk', 'with where in the walk it was taken');
ok(/^Photo \d of 7 from the walk, [\d.]+ km in$/.test(p.img.alt), 'and said so to a screen reader  (' + p.img.alt + ')');
ok(p.tracked.length === 1 && p.tracked[0][0] === 'story-photo-open', 'counted, without saying who');

p.close.fire('click', {});
ok(!p.box.open, 'Close closes it');
p.tap(p.relics[0]);
ok(p.box.open && p.img.src === 'assets/reliquary/full/photo-' + order[0] + '.webp', 'a photo pinned on the summary opens too');
p.box.fire('click', { target: p.box });
ok(!p.box.open, 'a tap beside the photo closes it');
p.box.open = true;
p.box.fire('click', { target: p.img });
ok(p.box.open, 'a tap on the photo itself does not');
p.box.open = false;

const b = page();
b.opener.fire('click', {});
ok(b.box.open && b.img.src === 'assets/reliquary/full/photo-' + relicTags.map(function (t) { return /photo-(\d)/.exec(attr(t, 'src'))[1]; })[0] + '.webp',
  "scene 07's button opens the first photo, for a keyboard or a screen reader");

console.log('\n=== never the last photo first ===\n');

function settle() { return new Promise(function (r) { setTimeout(r, 0); }); }
(async function () {
  const f = page();
  f.tap(f.relics[0]);
  ok(f.img.classes.has('is-loading'), 'a photo asked for hides the one before it at once');
  f.decodes[0].res();
  await settle();
  ok(!f.img.classes.has('is-loading'), 'and shows itself once it is whole');
  f.next.fire('click', {});
  f.next.fire('click', {});
  ok(f.img.classes.has('is-loading'), 'stepping on hides it again');
  f.decodes[1].rej(new Error('superseded'));
  await settle();
  ok(f.img.classes.has('is-loading'), 'a photo stepped past, finishing late, shows nothing');
  f.decodes[2].res();
  await settle();
  ok(!f.img.classes.has('is-loading') && f.img.src === 'assets/reliquary/full/photo-' + order[2] + '.webp', 'the one asked for last is the one shown');
  ok(f.fetched.indexOf('assets/reliquary/full/photo-' + order[3] + '.webp') !== -1 && f.fetched.indexOf('assets/reliquary/full/photo-' + order[1] + '.webp') !== -1,
    'its neighbours are fetched ahead, so a step is instant');
  ok(new Set(f.fetched).size === f.fetched.length, 'each only once');
  finish();
})();

console.log('\n=== only what shows ===\n');

const q = page();
q.tap(q.unreached.image);
ok(!q.box.open, 'a photo the line has not reached opens nothing');
q.tap(q.over.image, [q.over.image, q.shownPhoto.image]);
ok(q.box.open && q.img.src === 'assets/reliquary/full/photo-4.webp', "a later scene's unreached photo, lying over a shown one, gives way to it");
q.root.fire('pointerover', { target: q.unreached.image });
q.root.fire('pointerover', { target: q.shownPhoto.image });
ok(!q.unreached.g.classes.has('is-openable') && q.shownPhoto.g.classes.has('is-openable'), 'only a photo that shows offers a pointer');

console.log('\n=== all seven, in walk order ===\n');

const r = page();
r.tap(r.relics[6]);
r.next.fire('click', {});
eq(r.img.src, 'assets/reliquary/full/photo-' + order[0] + '.webp', 'on from the last comes round to the first');
r.prev.fire('click', {});
eq(r.img.src, 'assets/reliquary/full/photo-' + order[6] + '.webp', 'and back again');
let stopped = 0;
r.box.fire('keydown', { key: 'ArrowLeft', preventDefault: function () { stopped++; } });
eq(r.img.src, 'assets/reliquary/full/photo-' + order[5] + '.webp', 'the left arrow steps back');
r.box.fire('keydown', { key: 'ArrowRight', preventDefault: function () { stopped++; } });
eq(r.img.src, 'assets/reliquary/full/photo-' + order[6] + '.webp', 'the right arrow steps on');
ok(stopped === 2, 'and neither scrolls the page behind');

function finish() {
  console.log('\n' + passed + ' passed, ' + failed + ' failed');
  if (failed) {
    console.log('\nFailures:');
    failures.forEach(function (f) { console.log('  - ' + f); });
    process.exit(1);
  }
}
