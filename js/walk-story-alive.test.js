/* =============================================
   The walk story, alive between scrolls

   Run via:  node js/walk-story-alive.test.js

   js/walk-story-alive.js runs here against a fake story built from the
   shipped scenes' photos, with a clock it can step. Checked:
   - the newest photo the walk has reached is the one marked, in both
     geometries: the active scene's as far as its hold, once surfaced, or
     else the last of an earlier scene;
   - each walked line gets its wet stretch and sheen, keeping the line's
     own ink end;
   - held still for a moment the scene on stage waits, and any move, a
     new scene or leaving wakes it;
   - the line wears its sky: dew at dawn, nothing by day, motes in the
     golden hour, fireflies at dusk and night, on the walked part only of
     the line shown, laid again as the walker goes on, gone with the scene;
   - nothing is marked off the stage, in a hidden tab or under reduced
     motion, and a page opened inside the story starts at once.
   ============================================= */

'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const source = fs.readFileSync(path.join(ROOT, 'js', 'walk-story-alive.js'), 'utf8');

let passed = 0, failed = 0;
const failures = [];
function ok(c, label) { if (c) { passed++; console.log('  ✓ ' + label); } else { failed++; failures.push(label); console.log('  ✗ ' + label); } }
function eq(a, e, label) { ok(a === e, label + '  (' + JSON.stringify(a) + ')'); }

// The shipped scenes: each with its photos' --at and picture, in both
// geometries (the landscape and portrait lines carry the same seven).
const sceneBlocks = html.split('<section class="walk-story-scene"').slice(1);
const SKIES = sceneBlocks.map(function (b) { return /^[^>]*data-sky="(\w+)"/.exec(b)[1]; });
const SCENES = sceneBlocks.map(function (block) {
  const out = [];
  const re = /<g class="ws-photo" style="--at:([\d.]+)"[\s\S]*?<image class="ws-photo-image" href="([^"]+)"/g;
  let m;
  while ((m = re.exec(block))) out.push({ at: m[1], file: m[2] });
  return out;
});

function classList(set) {
  return {
    add: function (c) { set.add(c); }, remove: function (c) { set.delete(c); },
    contains: function (c) { return set.has(c); },
    toggle: function (c, on) { if (on) set.add(c); else set.delete(c); }
  };
}

function story(opts) {
  opts = opts || {};
  const listeners = {}, docListeners = {}, timers = [];
  const rootClasses = new Set(opts.pinned === false ? ['walk-story'] : ['walk-story', 'walk-story--pinned']);
  const bodyClasses = new Set(opts.inside ? ['walk-story-pinned'] : []);
  const photos = [];
  let now = 0;
  const scenes = SCENES.map(function (list, i) {
    const svgs = [0, 1].map(function (geometry) {
      const kids = [];
      const svg = {
        kids: kids, display: geometry === 0 ? 'inline' : 'none',
        insertBefore: function (n, ref) { const at = ref ? kids.indexOf(ref) : -1; if (at === -1) kids.push(n); else kids.splice(at, 0, n); },
        appendChild: function (n) { n.parentNode = svg; kids.push(n); return n; },
        removeChild: function (n) { kids.splice(kids.indexOf(n), 1); n.parentNode = null; }
      };
      // A straight line 1,000 units long, from (0, 0) to (1000, 0).
      const line = {
        classList: classList(new Set(i === 3 ? ['ws-line', 'ws-honor-yours'] : ['ws-line'])),
        getAttribute: function () { return 'M0 0L10 0'; }, parentNode: svg,
        getTotalLength: function () { return 1000; },
        getPointAtLength: function (d) { return { x: d, y: 0 }; }
      };
      kids.push(line, { tag: 'dot' });
      Object.defineProperty(line, 'nextSibling', { get: function () { return kids[kids.indexOf(line) + 1] || null; } });
      svg.querySelector = function () { return line; };
      return svg;
    });
    const style = {};
    const classes = new Set(opts.inside && i === opts.inside ? ['is-active'] : []);
    const g = [];
    list.forEach(function (p) {
      const pc = new Set(['ws-photo']);
      const node = {
        style: { getPropertyValue: function () { return p.at; } },
        classList: classList(pc), classes: pc, file: p.file,
        querySelector: function () { return { getAttribute: function () { return p.file; } }; }
      };
      g.push(node);
      photos.push(node);
    });
    return {
      style: { getPropertyValue: function (k) { return k === '--hold' && style.hold != null ? String(style.hold) : ''; } },
      classList: classList(classes), classes: classes, svgs: svgs,
      getAttribute: function (k) { return k === 'data-sky' ? SKIES[i] : null; },
      querySelectorAll: function (sel) { return sel === '.walk-story-line' ? svgs : g; },
      setHold: function (h) { style.hold = h; }
    };
  });
  const root = {
    classList: classList(rootClasses),
    querySelectorAll: function () { return scenes; },
    addEventListener: function (t, f) { (listeners[t] = listeners[t] || []).push(f); }
  };
  const doc = {
    hidden: false,
    body: { classList: classList(bodyClasses) },
    querySelector: function () { return root; },
    addEventListener: function (t, f) { (docListeners[t] = docListeners[t] || []).push(f); },
    createElementNS: function (ns, tag) {
      const attrs = {}, props = {}, kids = [];
      const n = {
        tag: tag, attrs: attrs, props: props, kids: kids, parentNode: null,
        setAttribute: function (k, v) { attrs[k] = String(v); }, style: { setProperty: function (k, v) { props[k] = v; } },
        appendChild: function (c) { c.parentNode = n; kids.push(c); return c; }
      };
      return n;
    }
  };
  const win = {
    document: doc,
    matchMedia: function () { return { matches: !!opts.reduce, addEventListener: function () {} }; },
    setInterval: function (f) { timers.push(f); return timers.length; },
    clearInterval: function (id) { if (id) timers[id - 1] = null; },
    Date: { now: function () { return now; } },
    getComputedStyle: function (el) { return { display: el.display || 'inline' }; }
  };
  win.window = win;
  vm.createContext(win);
  vm.runInContext(source, win);
  return {
    scenes: scenes, photos: photos, doc: doc,
    fire: function (t, detail) { (listeners[t] || []).forEach(function (f) { f({ detail: detail }); }); },
    tick: function (ms) { now += ms || 200; timers.forEach(function (f) { if (f) f(); }); },
    waiting: function () { return scenes.map(function (sc, i) { return sc.classes.has('is-waiting') ? i : -1; }).filter(function (i) { return i >= 0; }); },
    marked: function () { return Array.from(new Set(photos.filter(function (p) { return p.classes.has('is-newest'); }).map(function (p) { return p.file.slice(-11); }))); },
    markedCount: function () { return photos.filter(function (p) { return p.classes.has('is-newest'); }).length; },
    visible: function (hidden) { doc.hidden = hidden; (docListeners.visibilitychange || []).forEach(function (f) { f(); }); }
  };
}

const s2 = SCENES[1].slice(0, SCENES[1].length / 2).map(function (p) { return { at: +p.at, file: p.file.slice(-11) }; });
ok(s2.length === 3 && SCENES[1].length === 6, 'scene 02 carries three photos, in each geometry  (' + s2.map(function (p) { return p.file; }).join(', ') + ')');

console.log('\n=== the newest photo reached ===\n');

const a = story();
a.fire('walkstory:enter');
a.scenes[1].setHold(s2[0].at + 0.02);
a.fire('walkstory:scene', { index: 1 });
eq(a.marked().join(), 'photo-1.jpg', 'a photo not yet surfaced is not the newest: scene 01\'s still is');
a.scenes[1].setHold(s2[1].at + 0.09);
a.tick();
eq(a.marked().join(), s2[1].file, 'once surfaced at the top of its stem, it is');
eq(a.markedCount(), 2, 'in both geometries');
a.scenes[1].setHold(1);
a.tick();
eq(a.marked().join(), s2[2].file, 'the last one reached, as the scene goes on');
a.scenes[2].setHold(0.5);
a.fire('walkstory:scene', { index: 2 });
eq(a.marked().join(), s2[2].file, 'a scene with no photos keeps the last one before it');

console.log('\n=== wet ink ===\n');

const wet = a.scenes[1].svgs[0].kids.map(function (k) { return k.attrs ? k.attrs.class : (k.tag || 'line'); });
eq(wet.join(' '), 'line ws-line-wet ws-line-wet ws-line-wet--fresh ws-line-sheen dot', 'each walked line gets its wet stretch, its fresher end and their sheen, drawn over it and under the walker');
ok(a.scenes[1].svgs[0].kids[1].attrs.pathLength === '1' && a.scenes[1].svgs[0].kids[1].attrs.d === 'M0 0L10 0', 'the same path, measured as the line is');
eq(a.scenes[1].svgs[0].kids[1].props['--ink-end'] + ' ' + a.scenes[3].svgs[1].kids[1].props['--ink-end'], '0.85 0.88', 'ending where its line\'s ink does, Honor\'s later');
const lines = a.scenes.reduce(function (n, sc) { return n + sc.svgs.reduce(function (m, svg) { return m + svg.kids.length; }, 0); }, 0);
a.fire('walkstory:leave'); a.fire('walkstory:enter');
eq(a.scenes.reduce(function (n, sc) { return n + sc.svgs.reduce(function (m, svg) { return m + svg.kids.length; }, 0); }, 0), lines, 'drawn once, however often the reader comes back');

console.log('\n=== the walk waits ===\n');

const w = story();
w.fire('walkstory:enter');
w.scenes[1].setHold(0.4);
w.fire('walkstory:scene', { index: 1 });
w.tick(1000);
eq(w.waiting().length, 0, 'a moment\'s pause is not yet waiting');
w.tick(1000);
eq(w.waiting().join(), '1', 'held still, the scene on stage waits');
w.scenes[1].setHold(0.41);
w.tick();
eq(w.waiting().length, 0, 'any move wakes it');
w.tick(2000);
eq(w.waiting().join(), '1', 'and it waits again');
w.scenes[2].setHold(0);
w.fire('walkstory:scene', { index: 2 });
eq(w.waiting().length, 0, 'a new scene starts awake');
w.tick(2000); w.tick();
eq(w.waiting().join(), '2', 'and waits in its turn');
w.fire('walkstory:leave');
eq(w.waiting().length, 0, 'leaving the story ends the wait');

console.log('\n=== the line wears its sky ===\n');

function lifeOf(t, i) {
  const svg = t.scenes[i].svgs[0];
  return svg.kids.filter(function (k) { return k.attrs && /\bws-life\b/.test(k.attrs.class || ''); });
}
function at(t, i, hold) { t.scenes[i].setHold(hold); t.fire('walkstory:scene', { index: i }); return lifeOf(t, i); }

eq(SKIES.join(' '), 'dawn dawn day day day golden dusk dusk night night night', 'the scenes\' skies, as the page gives them');
const l = story();
l.fire('walkstory:enter');
const dawn = at(l, 1, 0.5);
ok(dawn.length === 1 && dawn[0].attrs.class === 'ws-life ws-life--dew' && dawn[0].kids.length === 7, 'dawn: seven glints of dew');
const ink = 0.5 / 0.85 * 1000;
ok(dawn[0].kids.every(function (c) { return +c.attrs.cx <= ink && +c.attrs.cy === 0; }), 'each on the line, and only on the part already walked');
ok(l.scenes[1].svgs[1].kids.every(function (k) { return !/ws-life/.test((k.attrs || {}).class || ''); }), 'on the line that is shown, not the other geometry\'s');
eq(at(l, 2, 0.5).length + lifeOf(l, 1).length, 0, 'by day, nothing; and dawn\'s go with their scene');
const gold = at(l, 5, 0.5);
ok(gold.length === 1 && gold[0].kids.length === 9 && gold[0].kids.every(function (c) { return c.attrs.class === 'ws-mote' && +c.attrs.cy < 0; }), 'the golden hour: nine motes, drifting above the line');
const dusk = at(l, 6, 0.5);
ok(dusk.length === 1 && dusk[0].kids.length === 6 && dusk[0].kids.every(function (f) { return f.attrs.class === 'ws-firefly' && f.kids.length === 2; }), 'dusk: six fireflies, each a glow and a core');
eq(at(l, 8, 0.5)[0].kids.length, 7, 'night: seven');
eq(at(l, 8, 0.03).length, 0, 'none before the line is walked at all');
eq(at(l, 8, 0.07)[0].kids.length, 2, 'a short walked line has only a couple, not a swarm');
l.scenes[8].setHold(0.5); l.tick();
const first = lifeOf(l, 8)[0];
l.scenes[8].setHold(0.55); l.tick();
ok(lifeOf(l, 8)[0] === first, 'a step on keeps them where they are');
l.scenes[8].setHold(0.7); l.tick();
ok(lifeOf(l, 8).length === 1 && lifeOf(l, 8)[0] !== first, 'further on, they are laid again along the longer line, and the old ones go');
l.fire('walkstory:leave');
eq(lifeOf(l, 8).length, 0, 'leaving the story takes them away');

console.log('\n=== only while the story is on stage ===\n');

a.fire('walkstory:leave');
eq(a.markedCount(), 0, 'leaving the story lets it rest');
a.fire('walkstory:enter');
eq(a.marked().join(), s2[2].file, 'and coming back takes it up again');
a.visible(true);
eq(a.markedCount(), 0, 'a hidden tab rests');
a.visible(false);
ok(a.markedCount() === 2, 'and a shown one wakes');

const still = story({ reduce: true });
still.fire('walkstory:enter');
still.scenes[1].setHold(1);
still.fire('walkstory:scene', { index: 1 });
eq(still.markedCount(), 0, 'under reduced motion, nothing moves');
ok(still.scenes[1].svgs[0].kids.length === 2, 'and no wet ink is drawn, nor any dew');

const stacked = story({ pinned: false });
stacked.fire('walkstory:enter');
stacked.scenes[1].setHold(1);
stacked.fire('walkstory:scene', { index: 1 });
eq(stacked.markedCount(), 0, 'nor when the story is stacked, every scene whole');

const opened = story({ inside: 1 });
opened.scenes[1].setHold(1);
opened.tick();
eq(opened.marked().join(), s2[2].file, 'a page opened inside the story starts at once');

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) {
  console.log('\nFailures:');
  failures.forEach(function (f) { console.log('  - ' + f); });
  process.exit(1);
}
