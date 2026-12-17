/* =============================================
   The walk story, alive between scrolls

   Run via:  node js/walk-story-alive.test.js

   js/walk-story-alive.js runs here against a fake story built from the
   shipped scenes' photos, with a clock it can step. Checked:
   - the newest photo the walk has reached is the one marked, in both
     geometries: the active scene's as far as its hold, once surfaced, or
     else the last of an earlier scene;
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
  const scenes = SCENES.map(function (list, i) {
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
      classList: classList(classes),
      querySelectorAll: function () { return g; },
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
    addEventListener: function (t, f) { (docListeners[t] = docListeners[t] || []).push(f); }
  };
  const win = {
    document: doc,
    matchMedia: function () { return { matches: !!opts.reduce, addEventListener: function () {} }; },
    setInterval: function (f) { timers.push(f); return timers.length; },
    clearInterval: function (id) { if (id) timers[id - 1] = null; }
  };
  win.window = win;
  vm.createContext(win);
  vm.runInContext(source, win);
  return {
    scenes: scenes, photos: photos, doc: doc,
    fire: function (t, detail) { (listeners[t] || []).forEach(function (f) { f({ detail: detail }); }); },
    tick: function () { timers.forEach(function (f) { if (f) f(); }); },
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
