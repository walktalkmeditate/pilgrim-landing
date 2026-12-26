/* =============================================
   Within: the scene, and what is made from it

   Run via:  node js/within-scene.test.js
   ============================================= */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), C = require('./within-core.js'), Scene = require('./within-scene.js');
let passed = 0, failed = 0;
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; console.log('  ✗ ' + l); } };
const get = (id) => C.road(JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/within', id + '.json'), 'utf8')));
const shikoku = get('shikoku-88'), norte = get('camino-norte'), nine = C.together(['camino-ingles', 'st-olav', 'shikoku-88'].map(get));
const on = (road, name) => { const s = Scene(); s.lay(road); s.fold(name); s.settle(); return s; };
// Every mark that shows, as places on the paper, in no order.
function marks(s, dots) {
  const least = dots ? 0.05 : 0.5;
  const all = [];
  s.layers(900, 900, 0).forEach((L) => {
    if (L.falling) { L.copies.forEach((c) => [0.1, 0.33].forEach((f) => { if (f > c.upTo || c.heavy * L.fade < 0.3) return; const p = c.walk.on(f), z = C.apply(c.m, c.flip ? [p[0], -p[1]] : p); all.push([z[0] * L.whole, z[1] * L.whole]); })); return; }
    L.laps.forEach((list, key) => { for (let i = 0; i < list.length; i += 6) (dots || [0.12, 0.61]).forEach((u) => { const w = s.road.many[key >> 2], age = -(list[i] + u); if (age < 0 || list[i + 4] < least) return; const q = C.stand(L.P, w, u), z = C.put(L.P, q.p, age, list[i + 1], q.f, w.round); all.push([z[0] * L.unit + L.mid[0], z[1] * L.unit + L.mid[1]]); }); });
  });
  return all;
}
const apart = (a, b) => Math.max(...a.map((p) => Math.min(...b.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1])))));

console.log('\n=== a moving picture ends as it began ===\n');
for (const road of [shikoku, norte]) for (const name of C.FOLDS) {
  const s = on(road, name); s.t = 0.4; s.layers(900, 900, 0); const l = s.loop(); if (l.scene.name !== name) throw new Error('the copy is not a ' + name); l.at(0); const a = marks(l.scene); l.at(1); const b = marks(l.scene);
  const gap = a.length && b.length ? Math.max(apart(a, b), apart(b, a)) : a.length + b.length ? 0 : 0;
  ok(a.length > (name === 'fall' ? 1 : 20) && gap < 1, name + ' on ' + road.id + ' (' + gap.toFixed(2) + ' of 900)');
}
const flake = on(shikoku, 'snow').loop(), seen = [0, 0.45, 1].map((e) => { flake.at(e); const L = flake.scene.layers(900, 900, 0)[0]; return L ? L.copies.length * L.fade : 0; });
ok(seen[0] > 100 && seen[2] > 100 && seen[1] < seen[0] * 0.5, 'a flake is whole at both ends, so it can be told what it is before it plays');
const g = on(nine, 'shell').loop(); g.at(0); const g0 = marks(g.scene).length; g.at(1); ok(g0 < 3 && marks(g.scene).length > 20 && g.seconds > 10, 'many walks are shown growing instead');

console.log('\n=== all of it on the paper ===\n');
const everyRoad = C.together(fs.readdirSync(path.join(ROOT, 'assets/within')).filter((f) => f.endsWith('.json')).map((f) => get(f.slice(0, -5))));
for (const road of [shikoku, everyRoad]) for (const name of ['shell', 'bloom', 'fern']) {
  const all = on(road, name); all.t = 9.85; const far = Math.max(...marks(all, Array.from({ length: 25 }, (_, i) => i / 25)).flat().map(Math.abs));
  ok(far > 300 && far < 450, 'the ' + name + ' of ' + road.name + ' fills its sheet and stays on it (' + Math.round(far) + ' of 450)');
}

console.log('\n=== growing ===\n');
const s = on(shikoku, 'shell'); s.grow(20, 5); s.tick(1000, 0); const begun = marks(s).length; s.tick(3500, 0); const half = marks(s).length; s.tick(6100, 0);
ok(begun < 4 && half > begun && marks(s).length > half && !s.growing, 'from nothing, lap by lap, until it is here');
s.tick(6200, 0.25); ok(s.t > 0.85, 'and then it walks on');

console.log('\n=== from one pattern to another ===\n');
for (const [a, b] of [['shell', 'fern'], ['fern', 'snow'], ['snow', 'fall'], ['fall', 'ripple']]) { const q = on(shikoku, a); q.fold(b); q.layers(900, 900, 0); const mid = q.layers(900, 900, 1300); q.layers(900, 900, 3000); ok(mid.length >= 1 && !q.busy && q.name === b && q.layers(900, 900, 3100).length === 1, a + ' to ' + b); }
const q = on(shikoku, 'shell'); q.fold('bloom'); q.layers(900, 900, 0); q.layers(900, 900, 900); q.fold('fern'); q.layers(900, 900, 950); ok(q.layers(900, 900, 5000)[0].P.spread > 0, 'a mind may be changed halfway');

console.log('\n=== touching ===\n');
for (const name of ['shell', 'whirlpool', 'bloom', 'fern', 'ripple', 'fall', 'snow']) {
  const s2 = on(shikoku, name); s2.t = 0.5; s2.layers(900, 900, 0); let found = null;
  for (let r = 40; r < 420 && !found; r += 20) for (let a = 0; a < 6.3 && !found; a += 0.3) found = s2.near(r * Math.cos(a), r * Math.sin(a), 20);
  const p = found && found.where(found.f);
  ok(found && found.stop && found.walk === shikoku && p.every(Number.isFinite) && Math.abs(found.stop.at - found.f) < 0.06, 'a place on the ' + name + ' can be touched');
}
ok(on(shikoku, 'shell').near(5000, 5000, 20) === null, 'and nothing where there is nothing');

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);
