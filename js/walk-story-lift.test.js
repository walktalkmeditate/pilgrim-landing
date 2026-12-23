/* =============================================
   The walk story — the lift: the walked line becomes the ridge

   Run via:  node js/walk-story-lift.test.js

   The line must start exactly where it was walked, end exactly on the
   crest the painting shows, and carry the ring home closed up to the
   painted moon. The stage here is one SVG unit to the pixel, so points
   on screen and in the viewBox are the same.
   ============================================= */

'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const C = require('./walk-story-core.js');

const ROOT = path.join(__dirname, '..');
let passed = 0, failed = 0;
function ok(cond, label) {
  if (cond) { passed++; console.log('  ✓ ' + label); } else { failed++; console.log('  ✗ ' + label); }
}

const SAME = { a: 1, inverse: function () { return this; }, multiply: function () { return this; } };
function Point(x, y) { this.x = x; this.y = y; }
Point.prototype.matrixTransform = function () { return this; };

// Seven stretches of a walk, each a straight 100px along the ground.
const LENGTH = 100, RING = 2 * Math.PI * 45;
function stretch(k) {
  return {
    getScreenCTM: function () { return SAME; },
    getTotalLength: function () { return k === 6 ? LENGTH + RING : LENGTH; },
    getPointAtLength: function (l) { return new Point(k * LENGTH + l, 800); }
  };
}
function attrs() { const a = {}; return { a: a, setAttribute: function (k, v) { a[k] = v; } }; }
const line = [attrs(), attrs()], ring = [attrs(), attrs()], clip = attrs();
const SHEET = { left: 900, top: 50, width: 500 };
const svg = {
  getScreenCTM: function () { return SAME; },
  querySelector: function (s) { return s === 'clipPath rect' ? clip : null; },
  querySelectorAll: function (s) { return s === '.ws-lift path' ? line : s === '.ws-lift circle' ? ring : []; }
};
const moonScene = { querySelector: function (s) { return s === '.ws-painting' ? { getBoundingClientRect: function () { return SHEET; } } : svg; } };
const walked = C.SCENES.map(function (_, k) { return { querySelector: function () { return stretch(k); } }; });
const win = {};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'walk-story-lift.js'), 'utf8'), {
  window: win, DOMPoint: Point,
  document: { querySelector: function () { return moonScene; }, querySelectorAll: function () { return walked; } }
});
const L = win.WalkStoryLift;

function drawn(hold) {
  L.draw(hold);
  return line[0].a.d.slice(1).split('L').map(function (p) { return p.split(' ').map(Number); });
}

console.log('\n=== what it lifts, and what it becomes ===\n');

const painted = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts', 'moon-painting', 'crest.json'), 'utf8'));
ok(L.CREST.length === painted.length && painted.every(function (p, i) { return Math.abs(p[1] - L.CREST[i]) <= 0.5; }),
  'the crest is the one the painter drew: repainting it without this file would part line from ridge');
ok(L.REACH.length === C.LIFT_SCENE + 1, 'every scene before the moon\'s gives its stretch of line');
ok(L.REACH[0] === 0 && L.REACH[L.REACH.length - 1] === 1 && L.REACH.every(function (r, i) { return !i || r > L.REACH[i - 1]; }),
  'and together they cross the sheet from edge to edge, in the order they were walked');

L.measure(false);
const from = drawn(0), to = drawn(1);
ok(from.every(function (p) { return p[1] === 800; }) && from[0][0] === 0 && Math.abs(from[from.length - 1][0] - 700) < 0.2,
  'at rest it is the line as walked, without the ring that closes it');
ok(to.every(function (p, i) { return !i || p[0] >= to[i - 1][0]; }) && to[0][0] === 900 && to[to.length - 1][0] === 1400,
  'lifted, it runs across the sheet');
ok(to.every(function (p) {
  const i = (p[0] - 900) / 500 * (L.CREST.length - 1), a = Math.floor(i), b = Math.min(L.CREST.length - 1, a + 1);
  return Math.abs(p[1] - (50 + (L.CREST[a] + (L.CREST[b] - L.CREST[a]) * (i - a)) * 0.5)) < 0.3;
}), 'along the painted crest, to a third of a pixel');
ok(JSON.stringify(drawn(0)) === JSON.stringify(from), 'and scrolling back lays it down where it was');
ok(line[0].a.d === line[1].a.d, 'the light line and the ink one are the same line');

console.log('\n=== the ring becomes the moon ===\n');

const at = function (hold) { L.draw(hold); return [ring[0].a.cx, ring[0].a.cy, ring[0].a.r].map(Number); };
ok(at(0).join() === '515,770,45', 'it starts as the ring closed at home');
ok(at(1).join() === '1035,200,50', 'and ends on the painted moon, at its size');
const painter = fs.readFileSync(path.join(ROOT, 'scripts', 'moon-painting', 'paint.js'), 'utf8');
ok(/moon: has\.moon \? \{ x: 0\.27, y: 0\.2, r: 0\.1,/.test(painter), 'which is where the painter put it');
ok(['x', 'y', 'width', 'height'].map(function (k) { return +clip.a[k]; }).join() === '900,50,500,750', 'the dark ink is kept to the paper');

console.log('\n---\n' + (failed ? 'FAILED: ' + failed : 'ALL PASS: ' + passed));
process.exit(failed ? 1 : 0);
