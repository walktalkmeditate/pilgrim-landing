/* =============================================
   The walk story — the photos ride the line

   Run via:  node js/walk-story-photos.test.js

   The seven photos of the walk are taken along the walked line and
   remembered on scene 07's summary map. Checked on the shipped page:
   - each geometry carries seven photos, all different, in walk order;
   - each sits on its scene's line exactly where the walker stands when
     it surfaces: the walker rides the line by arc length and reaches
     fraction hold / LINE_INK_END, so a photo at --at sits at arc
     fraction --at / LINE_INK_END;
   - its ink ring holds the photo, pinned on a stem from a foot where it
     was taken (hanging below a wide screen's line, clear of the phones
     above it; rising from a phone's), labelled with its distance; it
     surfaces as a sepia print of itself and develops;
   - the summary map pins the same seven, in the same order, each on
     the summary's path at its own --at;
   - the stylesheet scrubs each photo in on its own --at, and the
     section the photos replace is gone;
   - each opens whole: the summary's relics name the full photo and how
     far into the walk it was taken (its --at of the walk's 3.60 km), a
     lightbox is on the page with its script, and the stacked scenes let
     a tap through to the photos while their links still take theirs.
   ============================================= */

'use strict';

const fs = require('fs');
const path = require('path');
const C = require('./walk-story-core.js');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(ROOT, 'css', 'walk-story.css'), 'utf8');

let passed = 0, failed = 0;
const failures = [];

function ok(cond, label) {
  if (cond) { passed++; console.log('  ✓ ' + label); }
  else { failed++; failures.push(label); console.log('  ✗ ' + label); }
}

function attr(tag, name) {
  const m = new RegExp('\\s' + name + '="([^"]*)"').exec(tag);
  return m ? m[1] : null;
}

// Points along an absolute M/L/C/S path with their running arc length.
function arc(d) {
  const tok = d.match(/[MLCS]|-?\d*\.?\d+/g);
  const pts = [];
  let i = 0, cmd = null, cur = [0, 0], ctrl = null;
  const num = function () { return +tok[i++]; };
  while (i < tok.length) {
    if (/[A-Z]/.test(tok[i])) cmd = tok[i++];
    if (cmd === 'M' || cmd === 'L') {
      cur = [num(), num()];
      pts.push(cur);
      ctrl = null;
      if (cmd === 'M') cmd = 'L';
    } else {
      const p1 = cmd === 'C' ? [num(), num()] : (ctrl ? [2 * cur[0] - ctrl[0], 2 * cur[1] - ctrl[1]] : cur);
      const p2 = [num(), num()], p3 = [num(), num()];
      for (let k = 1; k <= 400; k++) {
        const t = k / 400, u = 1 - t;
        pts.push([0, 1].map(function (a) {
          return u * u * u * cur[a] + 3 * u * u * t * p1[a] + 3 * u * t * t * p2[a] + t * t * t * p3[a];
        }));
      }
      cur = p3;
      ctrl = p2;
    }
  }
  const run = [0];
  for (let k = 1; k < pts.length; k++) {
    run.push(run[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
  }
  return { pts: pts, run: run, length: run[run.length - 1] };
}

function pointAt(a, frac) {
  const want = frac * a.length;
  let k = 1;
  while (k < a.run.length - 1 && a.run[k] < want) k++;
  const seg = a.run[k] - a.run[k - 1] || 1;
  const t = (want - a.run[k - 1]) / seg;
  return [0, 1].map(function (i) { return a.pts[k - 1][i] + (a.pts[k][i] - a.pts[k - 1][i]) * t; });
}

const story = html.slice(html.indexOf('<section class="walk-story"'), html.indexOf('<div id="after-walk-story">'));

function sceneSvg(n, geometry) {
  const from = story.indexOf('id="scene-' + n + '"');
  const at = story.indexOf('walk-story-line--' + geometry, from);
  const open = story.lastIndexOf('<svg', at);
  return story.slice(open, story.indexOf('</svg>', at));
}

// Each photo as the line draws it: its scene, file, --at, place and sizes.
function linePhotos(geometry) {
  const out = [];
  for (let n = 1; n <= C.SCENES.length; n++) {
    const svg = sceneSvg(n, geometry);
    const line = /<path class="ws-line" d="([^"]+)"/.exec(svg);
    const re = /<g class="ws-photo" style="--at:([\d.]+)" transform="translate\(([\d.-]+) ([\d.-]+)\)">/g;
    let m;
    while ((m = re.exec(svg))) {
      // A pin runs to the next pin, or to the walker after the last.
      const rest = svg.slice(m.index + m[0].length);
      const end = rest.search(/<g class="ws-(photo|dot)"/);
      m[4] = end === -1 ? rest : rest.slice(0, end);
      const image = /<image class="ws-photo-image"[^>]*>/.exec(m[4]);
      const print = /<image class="ws-photo-print"[^>]*>/.exec(m[4]);
      const ring = /<circle class="ws-photo-ring"[^>]*>/.exec(m[4]);
      const stem = /<path class="ws-photo-stem" d="M0 0L([\d.-]+) ([\d.-]+)"/.exec(m[4]);
      const lift = /<g transform="translate\(([\d.-]+) ([\d.-]+)\)"><g class="ws-photo-pop">/.exec(m[4]);
      const km = /<text class="ws-photo-km"[^>]*>([\d.]+) km<\/text>/.exec(m[4]);
      out.push({
        stem: stem ? [+stem[1], +stem[2]] : null,
        lift: lift ? [+lift[1], +lift[2]] : null,
        km: km ? km[1] : null,
        foot: /<circle class="ws-photo-foot"/.test(m[4]),
        print: print ? { href: attr(print[0], 'href'), filter: attr(print[0], 'filter') } : null,
        clip: (/<g clip-path="url\(#([\w-]+)\)">/.exec(m[4]) || [])[1],
        scene: n,
        line: line ? line[1] : null,
        at: +m[1],
        x: +m[2],
        y: +m[3],
        file: image ? attr(image[0], 'href') : null,
        half: image ? +attr(image[0], 'width') / 2 : 0,
        ring: ring ? +attr(ring[0], 'r') : 0
      });
    }
  }
  return out;
}

console.log('\n=== seven photos ride the line, in both geometries ===\n');

const byGeometry = {};
['landscape', 'portrait'].forEach(function (g) {
  const photos = byGeometry[g] = linePhotos(g);
  ok(photos.length === 7, g + ': seven photos on the line  (' + photos.length + ')');
  const files = photos.map(function (p) { return p.file; });
  ok(new Set(files).size === files.length && files.every(Boolean), g + ': every photo is a different picture');
  const ordered = photos.every(function (p, i) {
    const q = photos[i - 1];
    return !q || p.scene > q.scene || (p.scene === q.scene && p.at > q.at);
  });
  ok(ordered, g + ': the photos come in the order the walker reaches them');
  photos.forEach(function (p) {
    const label = g + ' ' + p.file + ' in scene ' + p.scene;
    ok(p.at > 0 && p.at < C.LINE_INK_END, label + ' surfaces while its line is inking  (--at ' + p.at + ')');
    if (!p.line) { ok(false, label + ' has a line to ride'); return; }
    const want = pointAt(arc(p.line), p.at / C.LINE_INK_END);
    const off = Math.hypot(want[0] - p.x, want[1] - p.y);
    ok(off < 1, label + ' sits where the walker stands at its --at  (' + off.toFixed(2) + ' units off)');
    ok(p.ring >= p.half, label + '\'s ring holds the photo  (ring ' + p.ring + ', photo ' + p.half + ')');
  });
});

const sameOrder = byGeometry.landscape.map(function (p) { return p.file; }).join() ===
  byGeometry.portrait.map(function (p) { return p.file; }).join();
ok(sameOrder, 'the desktop and the phone tell the photos in the same order');
ok(byGeometry.landscape.map(function (p) { return p.scene; }).join() === byGeometry.portrait.map(function (p) { return p.scene; }).join(),
  'and in the same scenes');

console.log('\n=== scene 07 remembers the same seven ===\n');

const summary = story.slice(story.indexOf('class="ws-summary-map"'), story.indexOf('class="ws-intention-card"'));
const summaryPath = /<path class="ws-summary-path" d="([^"]+)"/.exec(summary);
const relics = [];
const relicRe = /<img class="ws-relic" style="--at:([\d.]+);left:([\d.]+)%;top:([\d.]+)%" src="([^"]+)"/g;
let rm;
while ((rm = relicRe.exec(summary))) relics.push({ at: +rm[1], left: +rm[2], top: +rm[3], file: rm[4] });

ok(relics.length === 7, 'the summary map pins seven photos  (' + relics.length + ')');
ok(relics.map(function (r) { return r.file; }).join() === byGeometry.landscape.map(function (p) { return p.file; }).join(),
  'the same seven the line carried, in the same order');
ok(relics.every(function (r, i) { return i === 0 || r.at > relics[i - 1].at; }), 'pinned in walk order along the summary\'s line');
if (summaryPath) {
  const box = arc(summaryPath[1]);
  relics.forEach(function (r) {
    const want = pointAt(box, r.at);
    const off = Math.hypot(want[0] - r.left / 100 * 390, want[1] - r.top / 100 * 320);
    ok(off < 1.5, r.file + ' is pinned on the summary\'s line at its --at  (' + off.toFixed(2) + ' units off)');
  });
} else {
  ok(false, 'the summary draws its walked line');
}

console.log('\n=== the stylesheet, and what the photos replace ===\n');

ok(/\.ws-photo \{[^}]*var\(--hold, 1\) - var\(--at\)/.test(css), 'each photo surfaces on its own --at, scrubbed by the hold, whole when the story is stacked');
ok(/<clipPath id="ws-photo-clip-l"><circle r="22"\/><\/clipPath>/.test(story) && /<clipPath id="ws-photo-clip-p"><circle r="18"\/><\/clipPath>/.test(story),
  'the round clips the photos wear are defined in the story, one a geometry');
ok(/<filter id="ws-print"[^>]*><feColorMatrix type="matrix"/.test(story), 'and the sepia print they surface as');
ok(html.indexOf('class="traces reliquary section"') === -1, 'the Reliquary section is gone');
ok(html.indexOf('js/reliquary.js') === -1, 'and its script with it');
ok(!fs.existsSync(path.join(ROOT, 'js', 'reliquary.js')), 'and its file');

console.log('\n=== each pinned where it was taken ===\n');

const kmOf = {};
(summary.match(/<img class="ws-relic"[^>]*>/g) || []).forEach(function (t) { kmOf[attr(t, 'src')] = attr(t, 'data-km'); });
['landscape', 'portrait'].forEach(function (g) {
  byGeometry[g].forEach(function (p) {
    const name = g + ' ' + p.file.slice(-11);
    ok(p.foot && p.stem, name + ': a foot on the line and a stem from it');
    if (p.stem && p.lift) {
      const stemLen = Math.hypot(p.stem[0], p.stem[1]);
      const reach = Math.hypot(p.lift[0], p.lift[1]);
      const along = (p.stem[0] * p.lift[0] + p.stem[1] * p.lift[1]) / (stemLen * reach);
      ok(stemLen >= 20 && Math.abs(reach - stemLen - p.ring) < 0.3 && along > 0.999,
        name + ': the photo stands at the stem\'s top, its ring touching it  (stem ' + stemLen.toFixed(1) + ')');
    }
    ok(p.km === kmOf[p.file], name + ': labelled with how far into the walk it was taken  (' + p.km + ' km)');
    if (g === 'landscape' && p.lift) {
      const bottom = p.y + p.lift[1] + p.ring + 1.5;
      ok(bottom <= 900, name + ': its ring stays whole above the stage\'s bottom, where the viewBox ends  (' + bottom.toFixed(1) + ')');
    }
    ok(p.print && p.print.href === p.file && p.print.filter === 'url(#ws-print)', name + ': it surfaces as a print of itself');
    ok(p.clip === 'ws-photo-clip-' + (g === 'landscape' ? 'l' : 'p'), name + ': clipped to its geometry\'s round');
  });
});
ok(/\.ws-photo-stem \{ stroke-dasharray: 1 2; stroke-dashoffset: calc\(1 - clamp\(0, \(var\(--hold, 1\) - var\(--at\)\)/.test(css), 'the stem rises as the walker reaches the foot');
ok(/\.ws-photo-print \{ opacity: calc\(1 - clamp\(0, \(var\(--hold, 1\) - var\(--at\) - [\d.]+\)/.test(css), 'the print develops as the walk goes on, and is gone when the story is stacked');

console.log('\n=== each opens whole ===\n');

const WALK_KM = require('../scripts/bake-story-seal.js').WALK.distance / 1000;
const relicTags = summary.match(/<img class="ws-relic"[^>]*>/g) || [];
relicTags.forEach(function (tag) {
  const at = +/--at:([\d.]+)/.exec(tag)[1];
  const n = /photo-(\d)\.jpg/.exec(attr(tag, 'src'))[1];
  const full = attr(tag, 'data-full');
  ok(full === 'assets/reliquary/full/photo-' + n + '.webp' && fs.existsSync(path.join(ROOT, full)),
    'photo ' + n + ' names its whole self, and it is on disk');
  ok(attr(tag, 'data-km') === (at * WALK_KM).toFixed(2), 'and how far into the walk it was taken  (' + attr(tag, 'data-km') + ' km)');
  if (full && fs.existsSync(path.join(ROOT, full))) {
    const kb = fs.statSync(path.join(ROOT, full)).size / 1024;
    ok(kb < 300, 'and is fetched only when opened, under 300 KB  (' + kb.toFixed(0) + ' KB)');
  }
});

const box = (html.match(/<dialog class="ws-lightbox" id="ws-lightbox"[\s\S]*?<\/dialog>/) || [''])[0];
ok(/class="ws-lightbox-image"/.test(box) && /class="ws-lightbox-caption"/.test(box), 'a lightbox for the photo and its caption');
ok(/class="ws-lightbox-step ws-lightbox-prev" aria-label="Previous photo"/.test(box) && /class="ws-lightbox-step ws-lightbox-next" aria-label="Next photo"/.test(box),
  'with a step back and on, each named');
ok(/class="ws-lightbox-close" aria-label="Close" autofocus/.test(box), 'and a close, which takes the focus when it opens');
const scene7copy = (html.match(/<section class="walk-story-scene" id="scene-7"[\s\S]*?<div class="walk-story-phone"/) || [''])[0];
ok(/<button type="button" class="ws-photos-open">See the seven photos<\/button>/.test(scene7copy),
  "scene 07's copy opens them too, a button a keyboard and a screen reader reach");
const scripts = html.match(/<script src="js\/[^"]+"[^>]*>/g) || [];
const iStory = scripts.findIndex(function (t) { return /walk-story\.js"/.test(t); });
const iRelics = scripts.findIndex(function (t) { return /walk-story-relics\.js"/.test(t); });
ok(iRelics > iStory && / defer>$/.test(scripts[iRelics]), 'its script loads after the story\'s, deferred');

ok(/\.walk-story--pinned \.walk-story-scene \{[^}]*pointer-events: none/.test(css), 'the pinned scenes, stacked the size of the stage, let a tap through');
ok(/\.walk-story--pinned \.walk-story-scene\.is-active \.walk-story-front > \* \{ pointer-events: auto; \}/.test(css), 'what the active scene shows still takes it');
ok(/\.walk-story-line \.ws-photo :is\(image, \.ws-photo-ring\) \{ pointer-events: auto; \}/.test(css), 'and so do the line\'s photos');
ok(/\.walk-story-scene\.is-active ~ \.walk-story-scene \.ws-photo \* \{ pointer-events: none; \}/.test(css), 'except a later scene\'s, not yet reached, lying over the active one');

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) {
  console.log('\nFailures:');
  failures.forEach(function (f) { console.log('  - ' + f); });
  process.exit(1);
}
