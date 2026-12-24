/* =============================================
   Hidden clearing — index.html wiring

   Run via:  node js/clearing-wiring.test.js

   Static checks on the shipped page, not on proxies. Three of these
   guard traps this repo has already fallen into elsewhere:

   - #0a1624 is the iOS asset's night-ink fill. On the app's parchment
     map it is the drawing; on this page's dark section it is invisible.
     If it appears anywhere in the wiring, the reveal reveals nothing.
   - The reduced-motion block must hide the rider entirely. A crescent
     that rides the viewport IS motion; there is no calmer variant of
     it worth keeping.
   - core before DOM: clearing.js reads window.ClearingCore at parse
     time plus guard. Both defer, so order in the document is order of
     execution.
   ============================================= */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

let passed = 0, failed = 0;
const failures = [];

function ok(cond, label) {
  if (cond) { passed++; console.log('  ✓ ' + label); }
  else { failed++; failures.push(label); console.log('  ✗ ' + label); }
}

console.log('\n=== scripts ===\n');

const coreTag = html.match(/<script[^>]*src="js\/clearing-core\.js"[^>]*>/);
const domTag = html.match(/<script[^>]*src="js\/clearing\.js"[^>]*>/);
ok(coreTag, 'index.html loads js/clearing-core.js');
ok(domTag, 'index.html loads js/clearing.js');
ok(coreTag && /\bdefer\b/.test(coreTag[0]), 'clearing-core.js is deferred');
ok(domTag && /\bdefer\b/.test(domTag[0]), 'clearing.js is deferred');
ok(coreTag && domTag && html.indexOf(coreTag[0]) < html.indexOf(domTag[0]),
  'core loads before the DOM module that reads it');
ok(fs.existsSync(path.join(ROOT, 'js', 'clearing.js')),
  'js/clearing.js exists (a script tag pointing at a 404 is silent)');

console.log('\n=== styles ===\n');

['.clearing-host', '.clearing-fog', '.clearing-glyph', '.clearing-rider'].forEach(function (cls) {
  ok(html.indexOf(cls) !== -1, 'inline style defines ' + cls);
});

const fogRule = html.match(/\.clearing-fog\s*\{[^}]*\}/);
const fogSize = fogRule && fogRule[0].match(/width:\s*(\d+)px/);
ok(fogSize && parseInt(fogSize[1], 10) >= 44,
  'the fog patch is a real tap target (width ≥ 44px)');

const smallRule = html.match(/\.clearing-fog--small\s*\{[^}]*\}/);
const smallSize = smallRule && smallRule[0].match(/width:\s*(\d+)px/);
ok(smallSize && parseInt(smallSize[1], 10) >= 44,
  'the small fallback patch is still a real tap target');

console.log('\n=== the rider wears the season ===\n');

const core = require('./clearing-core.js');

// A zone names its section by classes; the page must wear them together,
// or the clearing quietly loses a place to hide.
core.ZONES.forEach(function (zone) {
  const classes = zone.selector.split('.').filter(Boolean);
  const worn = (html.match(/<[a-z]+ class="[^"]*"/g) || []).some(function (tag) {
    const have = tag.slice(tag.indexOf('"') + 1, -1).split(/\s+/);
    return classes.every(function (c) { return have.indexOf(c) !== -1; });
  });
  ok(worn, 'zone ' + zone.selector + ' names a place the page has');
});
const field = require('./hero-field-core.js');
Object.keys(core.SEASON_COLORS).forEach(function (season) {
  const plume = field.SEASON_COLORS[season] && field.SEASON_COLORS[season].plume;
  ok(core.SEASON_COLORS[season] === plume,
    season + '\'s rider wears the plume the hero\'s field wears that season  (' + core.SEASON_COLORS[season] + ' vs ' + plume + ')');
});
ok(/\.clearing-breath[^}]*seek-door-breath/.test(html),
  'the rider breathes with the door\'s own keyframes, not a copy');

console.log('\n=== reduced motion ===\n');

const rmBlocks = html.match(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[\s\S]*?\n    \}/g) || [];
ok(rmBlocks.some(function (b) {
  return b.indexOf('.clearing-rider') !== -1 && /\.clearing-rider[^}]*display:\s*none/.test(b);
}), 'reduced motion hides the riding crescent entirely');

console.log('\n=== the night-ink trap ===\n');

ok(html.indexOf('#0a1624') === -1, 'index.html carries no hardcoded night-ink fill');
['clearing-core.js', 'clearing.js'].forEach(function (f) {
  const p = path.join(ROOT, 'js', f);
  const src = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
  ok(src.indexOf('#0a1624') === -1, 'js/' + f + ' carries no hardcoded night-ink fill');
});

console.log('\n=== zones and the door ===\n');

const bodyHtml = html.slice(html.indexOf('<body'));
const classLists = Array.from(bodyHtml.matchAll(/\sclass="([^"]*)"/g)).map(function (m) { return m[1].split(/\s+/); });
core.ZONES.forEach(function (z) {
  const want = z.selector.split('.').filter(Boolean);
  const n = classLists.filter(function (cl) { return want.every(function (c) { return cl.indexOf(c) !== -1; }); }).length;
  ok(n === 1, z.selector + ' matches exactly one element  (' + n + ')');
});
ok((bodyHtml.match(/\sdata-seek-door[\s>]/g) || []).length === 1, 'exactly one element is the seek door');
const clearingSrc = fs.readFileSync(path.join(ROOT, 'js', 'clearing.js'), 'utf8');
ok(clearingSrc.indexOf("querySelector('[data-seek-door]')") !== -1,
  'clearing.js finds the door by data-seek-door, not the retired .seek-door section');

console.log('\n=== it never stands in the way of a link ===\n');

// On every phone it used to land on the links under the story, and went on
// catching their taps after the tree was there.
ok(/\.clearing-fog\.is-revealed\s*\{[^}]*pointer-events:\s*none/.test(html), 'the tree, once there, lets every tap through');
ok(/\.clearing-fog--grazing\s*\{[^}]*pointer-events:\s*none/.test(html) && /clearing-fog--grazing/.test(clearingSrc), 'fog that found no empty place lets every tap through too');

// contentRects over a few hand-made nodes, run as shipped.
const seen = (function () {
  const src = (clearingSrc.match(/  var REPLACED = [\s\S]*?\n  \}\n(?=\n  \/\/ Where the stylesheet hangs it)/) || [''])[0];
  const box = (left, top) => ({ left: left, top: top, right: left + 60, bottom: top + 20, width: 60, height: 20 });
  const el = (tagName, rect) => ({ tagName: tagName, closest: () => null, getClientRects: () => [rect], getBoundingClientRect: () => rect });
  const text = (value, rect) => ({ nodeValue: value, parentElement: { closest: () => null }, rect: rect });
  const texts = [text('  \n ', box(0, 0)), text('iOS source on GitHub ', box(20, 100))];
  const host = { querySelectorAll: () => [el('A', box(20, 100)), el('svg', box(300, 40)), el('DIV', box(0, 900))] };
  const doc = { createTreeWalker: () => ({ nextNode: () => texts.shift() || null }), createRange: () => ({ selectNodeContents(n) { this.n = n; }, getClientRects() { return [this.n.rect]; } }) };
  return new Function('document', 'NodeFilter', src + '; return contentRects;')(doc, { SHOW_TEXT: 4 })(host);
})();
const at = (left, top) => seen.filter((r) => r.left <= left && r.right > left && r.top <= top && r.bottom > top);
ok(at(30, 110).length > 0, 'words that share a link with an icon are seen');
ok(at(30, 110).some((r) => r.link), 'and known to be a link');
ok(at(310, 50).length === 1 && at(10, 10).length === 0 && at(10, 910).length === 0, 'a drawing is seen; blank space and bare boxes are not');

console.log('\n=== the rider reads no layout while the story moves ===\n');

// The door sits on the walk story's pinned stage, which writes every
// frame. Chrome's trace at 4x throttle blamed the rider's per-frame
// door read for a forced layout on nearly every scroll through it.
const riderFrame = (clearingSrc.match(/function frame\(\) \{[\s\S]*?\n    \}\n/) || [''])[0];
const firstRead = riderFrame.indexOf('getBoundingClientRect');
ok(riderFrame.length > 0 && firstRead !== -1, 'the rider\'s frame is found');
ok(riderFrame.indexOf("classList.contains('walk-story-pinned')") !== -1 &&
  riderFrame.indexOf("classList.contains('walk-story-pinned')") < firstRead,
  'while the story is pinned the rider stops at a class check, before any layout read');
ok(/doorWatch\.observe\(door\)/.test(clearingSrc) && /rootMargin: '0px 0px \d{6,}px 0px'/.test(clearingSrc),
  'an observer, not a per-frame read, says when the door has left the viewport upward');
const firstWrite = Math.min.apply(null, ['classList.toggle', '.style.'].map(function (w) {
  const i = riderFrame.indexOf(w);
  return i === -1 ? Infinity : i;
}));
ok(riderFrame.lastIndexOf('getBoundingClientRect') < firstWrite && riderFrame.lastIndexOf('innerHeight') < firstWrite,
  'every read in the rider\'s frame comes before its first write');

console.log('\n---');
if (failed) {
  console.log('FAILED: ' + failed + ' of ' + (passed + failed));
  failures.forEach(function (f) { console.log('  ✗ ' + f); });
  process.exit(1);
} else {
  console.log('ALL PASS: ' + passed);
}
