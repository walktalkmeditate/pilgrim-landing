/* =============================================
   The trail's roads — baked from open-pilgrimages

   Run via:  node scripts/bake-trail-roads.test.js

   Checks the committed assets/trail-roads.json against what the trail
   needs to lay the collective's km on a real road and name the place it
   reaches: every road drawn north-up in its box, every stage starting on a
   vertex in walking order, the drawn line's length shared out between the
   stages as their km are (so a lantern placed by km sits between the towns
   the stage names), and Shikoku's 88 temples in their order. Then that a
   fresh bake gives the same bytes, and that a missing input stops it.
   ============================================= */

'use strict';

var fs = require('fs');
var os = require('os');
var path = require('path');
var spawnSync = require('child_process').spawnSync;
var B = require('./bake-trail-roads.js');

var ROOT = path.resolve(__dirname, '..');
var asset = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets', 'trail-roads.json'), 'utf8'));
var routes = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets', 'collective-routes.json'), 'utf8'));

var passed = 0, failed = 0, failures = [];
function ok(c, label){ if (c) { passed++; console.log('  ✓ ' + label); } else { failed++; failures.push(label); console.log('  ✗ ' + label); } }

function arcAt(pts){
  var at = [0];
  for (var i = 2; i < pts.length; i += 2) at.push(at[at.length - 1] + Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]));
  return at;
}

console.log('\n=== every road the trail can show ===\n');

ok(JSON.stringify(Object.keys(asset.roads).sort()) === JSON.stringify(routes.pilgrimages.map(function(p){ return p.id; }).sort()),
  'one road for each pilgrimage the day can pick');
ok(asset.source.license === 'ODbL-1.0' && /^v\d/.test(asset.source.release), 'it names its source release and licence  (' + asset.source.release + ')');

Object.keys(asset.roads).forEach(function(id){
  var r = asset.roads[id], p = r.pts, n = p.length / 2;
  var route = routes.pilgrimages.filter(function(x){ return x.id === id; })[0];
  console.log('\n--- ' + id + ' ---');
  ok(Math.max(r.w, r.h) === 1000 && Math.min(r.w, r.h) > 0, 'drawn in a box whose longer side is 1000  (' + r.w + '×' + r.h + ')');
  var inside = true;
  for (var i = 0; i < p.length; i += 2) if (p[i] < -1 || p[i] > r.w + 1 || p[i + 1] < -1 || p[i + 1] > r.h + 1) inside = false;
  ok(p.length % 2 === 0 && inside, 'its ' + n + ' points stay in the box');
  ok(n >= 100 && n <= 700, 'simplified, but keeps its bends  (' + n + ' points)');
  ok(r.short === B.SHORT_NAMES[id] && r.short.length <= 12, 'a short name for its stamp  (' + r.short + ')');

  var s = r.stages;
  ok(s[0].v === 0, 'the first stage starts where the line does');
  ok(s.every(function(x, k){ return k === 0 || x.v > s[k - 1].v; }), 'each stage starts further along than the one before');
  ok(s.every(function(x){ return x.v < n - 1; }), 'and every stage has line to walk');
  ok(s.every(function(x){ return typeof x.from === 'string' && x.from && typeof x.to === 'string' && x.to; }), 'every stage names where it runs from and to');
  ok(s.every(function(x){ return typeof x.q === 'string' && /\?\s*$/.test(x.q); }), 'every stage asks its question');
  ok(s.every(function(x){ return /^(Europe|Asia)\/[A-Za-z_]+$/.test(x.tz) && Math.abs(x.lat) <= 90 && Math.abs(x.lon) <= 180; }),
    'and knows where it starts and its clock  (' + Array.from(new Set(s.map(function(x){ return x.tz; }))).join(', ') + ')');
  var total = s.reduce(function(a, x){ return a + x.km; }, 0);
  ok(Math.abs(total - route.km) / route.km < 0.01, 'its stages add up to the road the trail counts  (' + total.toFixed(1) + ' of ' + route.km + ' km)');

  // The drawn line, shared between the stages as their km are: where the
  // trail puts a lantern by km is between the towns that stage names.
  var arc = arcAt(p), len = arc[arc.length - 1], done = 0, worst = 0;
  s.forEach(function(x){ worst = Math.max(worst, Math.abs(arc[x.v] / len - done / total)); done += x.km; });
  ok(worst < 0.03, 'each stage starts where its km put it along the drawn line  (worst ' + (worst * 100).toFixed(1) + '%)');
});

console.log('\n=== Shikoku\'s 88 ===\n');

var shikoku = asset.roads['shikoku-88'];
ok(shikoku.temples && shikoku.temples.length === 88, 'all 88 temples are on the road');
ok(shikoku.temples.every(function(t, i){ return t.n === i + 1 && t.name; }), 'numbered 1 to 88, each with its name');
ok(shikoku.temples[0].v === 0, 'Temple 1 is where the circuit starts');
ok(shikoku.temples.every(function(t, i, all){ return i === 0 || t.v >= all[i - 1].v; }), 'and each is reached after the one before');
ok(Object.keys(asset.roads).every(function(id){ return id === 'shikoku-88' || !asset.roads[id].temples; }), 'only Shikoku carries temples');

console.log('\n=== the simplifier ===\n');

var line = [[0, 0], [1, 0.01], [2, 0], [3, 5], [4, 0]];
var kept = B.simplify(line, 0.5);
ok(kept[0] === line[0] && kept[kept.length - 1] === line[4], 'keeps both ends');
ok(kept.indexOf(line[3]) !== -1 && kept.indexOf(line[1]) === -1, 'keeps the bend, drops the wobble');
ok(B.simplify([[0, 0], [5, 5], [0, 0]], 1).length === 3, 'a loop back to its start keeps its far point');

var bundled = [[0, 0], [1, 0], [1, 1], [1, 2], [1, 1], [1, 0], [2, 0], [3, 0]];
ok(JSON.stringify(B.withoutSpurs(bundled)) === JSON.stringify([[0, 0], [1, 0], [2, 0], [3, 0]]),
  'a variant walked out and back over the same nodes is cut from a bundled line');

console.log('\n=== baked, and nothing else ===\n');

var sibling = path.resolve(ROOT, '..', 'open-pilgrimages');
if (fs.existsSync(path.join(sibling, 'routes'))) {
  var check = spawnSync(process.execPath, [path.join(__dirname, 'bake-trail-roads.js'), '--check'], { encoding: 'utf8' });
  ok(check.status === 0, 'a fresh bake from ../open-pilgrimages gives the committed file');
} else {
  console.log('  · ../open-pilgrimages is not here; the fresh-bake check is skipped');
}

var tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'trail-roads-'));
fs.mkdirSync(path.join(tmp, 'routes', 'camino-frances'), { recursive: true });
fs.writeFileSync(path.join(tmp, 'index.json'), JSON.stringify({ release: 'v0', pilgrimages: [] }));
var missing = spawnSync(process.execPath, ['-e', 'require(' + JSON.stringify(path.join(__dirname, 'bake-trail-roads.js')) + ').buildAsset(' + JSON.stringify(tmp) + ')'], { encoding: 'utf8' });
ok(missing.status === 1 && /bake-trail-roads: missing or invalid .*route\.geojson — the walked line not found/.test(missing.stderr),
  'a road without its line stops the bake, naming the file');
fs.rmSync(tmp, { recursive: true, force: true });

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) {
  console.log('\nFailures:');
  failures.forEach(function(f){ console.log('  - ' + f); });
  process.exit(1);
}
