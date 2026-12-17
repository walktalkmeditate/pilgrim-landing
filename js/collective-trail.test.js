/* =============================================
   Where we are today — the collective's km, laid on a real road

   Run via:  node js/collective-trail.test.js

   js/collective-trail.js places the lantern by the real stages: the passes
   already walked, then the stage the rest reaches by the stages' own km,
   then how far into it. Checked against the baked roads
   (assets/trail-roads.json) and the routes' km (assets/collective-routes.json):
   - the passes and the place are what the numbers give, never more;
   - the lantern always stands on the line, between its stage's towns;
   - the sentence names the right time round and the right towns, and on
     Shikoku the last temple reached;
   - a stamp counts whole times, or how much of the first;
   - Earth, Moon and Sun keep their distances true.
   ============================================= */

'use strict';

var fs = require('fs');
var path = require('path');
var T = require('./collective-trail.js');

var ROOT = path.join(__dirname, '..');
var roads = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets', 'trail-roads.json'), 'utf8')).roads;
var routes = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets', 'collective-routes.json'), 'utf8'));
function route(id){ return routes.pilgrimages.concat(routes.horizons).filter(function (r) { return r.id === id; })[0]; }

var passed = 0, failed = 0, failures = [];
function ok(c, label){ if (c) { passed++; console.log('  ✓ ' + label); } else { failed++; failures.push(label); console.log('  ✗ ' + label); } }
function eq(a, e, label){ ok(a === e, label + '  (' + JSON.stringify(a) + ')'); }

var olav = roads['st-olav-ways'], olavKm = route('st-olav-ways').km;

console.log('\n=== the passes and the place ===\n');

var today = T.place(olav, olavKm, 1253.8);
eq(today.passes, 1, '1,253.8 km is one St. Olav\'s Way walked');
ok(Math.abs(today.frac - (1253.8 / olavKm - 1)) < 1e-9, 'and the rest is the fraction of the second');
var into = today.frac * olav.stages.reduce(function (a, s) { return a + s.km; }, 0);
var before = olav.stages.slice(0, today.stage).reduce(function (a, s) { return a + s.km; }, 0);
ok(before <= into && into < before + olav.stages[today.stage].km, 'the stage named is the one those km reach  (' + olav.stages[today.stage].from + ' → ' + olav.stages[today.stage].to + ')');
eq(T.placeLine(olav, today), "On our second, we're between Hongslo and Heggen.", 'and the sentence says so');

var zero = T.place(olav, olavKm, 0);
ok(zero.passes === 0 && zero.stage === 0 && zero.arc === 0, 'nothing walked: the lantern waits at the start');
eq(T.placeLine(olav, zero), "On our first, we're between " + olav.stages[0].from + ' and ' + olav.stages[0].to + '.', 'on the first time round');
var whole = T.place(olav, olavKm, olavKm * 3);
ok(whole.passes === 3 && whole.arc === 0, 'exactly three times: the fourth begins at the start');

console.log('\n=== always on the line, between its stage\'s towns ===\n');

Object.keys(roads).forEach(function (id) {
  var r = roads[id], km = route(id).km, onLine = true, between = true, steady = true, prev = -1;
  for (var t = 0; t < km; t += km / 997) {
    var at = T.place(r, km, t);
    var p = T.pointAt(at.pts, at.at, at.arc);
    if (Math.hypot(p.x - at.point[0], p.y - at.point[1]) > 1e-6) onLine = false;
    var lo = at.at[r.stages[at.stage].v];
    var hi = at.stage + 1 < r.stages.length ? at.at[r.stages[at.stage + 1].v] : at.length;
    if (at.arc < lo - 1e-6 || at.arc > hi + 1e-6) between = false;
    if (at.arc < prev - 1e-6) steady = false;
    prev = at.arc;
  }
  ok(onLine && between && steady, id + ': at every km of a pass the lantern is on the line, inside its stage, never stepping back');
});

console.log('\n=== Shikoku, by its temples ===\n');

var shikoku = roads['shikoku-88'], shikokuKm = route('shikoku-88').km;
var circuit = T.place(shikoku, shikokuKm, 1253.8);
var temple = T.templeReached(shikoku, circuit);
ok(temple && circuit.at[temple.v] <= circuit.arc, 'the temple named has been reached  (Temple ' + temple.n + ')');
var next = shikoku.temples[temple.n];
ok(!next || circuit.at[next.v] > circuit.arc, 'and the next has not');
eq(T.placeLine(shikoku, circuit), "On our second circuit, we've passed Temple " + temple.n + ', ' + temple.name + '.', 'the sentence names it');
eq(T.placeLine(shikoku, T.place(shikoku, shikokuKm, 0)), 'On our first circuit, we have set out from Temple 1, Ryozen-ji.', 'at the very start, Temple 1');

console.log('\n=== the words ===\n');

eq(T.ordinal(1) + ' ' + T.ordinal(2) + ' ' + T.ordinal(10), 'first second tenth', 'first to tenth in words');
eq([11, 12, 13, 21, 22, 23, 35, 101, 111].map(T.ordinal).join(' '), '11th 12th 13th 21st 22nd 23rd 35th 101st 111th', 'then numbers, with the right ending');

console.log('\n=== the passport ===\n');

eq(T.stamp(36, 1253.8).text, '×34', 'the Kumano Kodō, thirty-four times');
eq(T.stamp(1141, 1253.8).text, '×1', 'Shikoku, once');
eq(T.stamp(1141, 700).text, '61%', 'before the first time, how much of it');
eq(T.stamp(40075, 1253.8).text, '3.1%', 'around the Earth, to a tenth');
eq(T.stamp(384400, 1253.8).text, '0.33%', 'to the Moon, two figures');
eq(T.stamp(149600000, 1253.8).text, '0.00084%', 'to the Sun, still two figures');
eq(T.stamp(36, 0).text, '0%', 'nothing walked, nothing claimed');

console.log('\n=== Earth, Moon and Sun ===\n');

var earth = T.cosmicScene(route('around-earth'), 1253.8);
var a = earth.arc.angle;
ok(Math.abs(a / (2 * Math.PI) - 1253.8 / 40075) < 1e-9, 'the arc around the equator is the share walked');
ok(Math.abs(Math.hypot(earth.lantern[0] - 500, earth.lantern[1] - 500) - 400) < 1e-9, 'and the lantern stands on the ring');

var moon = T.cosmicScene(route('to-the-moon'), 1253.8);
ok(Math.abs((moon.body.cx - moon.earth.cx) / moon.unit - 384400) < 1e-6, 'Earth to Moon is 384,400 km at the scene\'s scale');
ok(Math.abs(moon.earth.r / moon.unit - 6371) < 1e-6 && Math.abs(moon.body.r / moon.unit - 1737) < 1e-6 && moon.enlarged.length === 0,
  'and both are drawn their true size');
ok(Math.abs((moon.lantern[0] - (moon.earth.cx + moon.earth.r)) / moon.unit - 1253.8) < 1e-6, 'the lantern is 1,253.8 km off Earth\'s surface');

var sun = T.cosmicScene(route('to-the-sun'), 1253.8);
ok(Math.abs((sun.body.cx - sun.earth.cx) / sun.unit - 149600000) < 1e-3, 'Earth to Sun is 149.6 million km at its scale');
ok(sun.enlarged.join() === 'Earth', 'Earth is too small to see there, so it is drawn larger, and said to be');
ok((sun.lantern[0] - (sun.earth.cx + sun.earth.r)) < 0.01, 'and all we have walked does not move the lantern a hundredth of the scene');

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) {
  console.log('\nFailures:');
  failures.forEach(function (f) { console.log('  - ' + f); });
  process.exit(1);
}
