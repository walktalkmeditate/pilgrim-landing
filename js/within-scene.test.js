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
// Which walks have a lap on the paper that anyone could see.
const marksBy = (s) => s.layers(900, 900, 0).flatMap((L) => L.laps.flatMap((list, key) => (list && list.some((v, i) => i % 6 === 4 && v > 0.02) ? [key >> 2] : [])));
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

console.log('\n=== and is heard ===\n');
for (const road of [shikoku, norte]) for (const name of C.FOLDS) {
  const s = on(road, name); s.t = 0.4; const l = s.loop(), rung = s.chimes(l), at = rung.map((b) => b[0]);
  ok(rung.length >= 3 && at.every((t, i) => t >= 0 && t <= l.seconds + 0.2 && (!i || t >= at[i - 1])) && rung.every((b) => b[1] >= 0 && typeof b[2] === 'boolean'), 'a film of the ' + name + ' on ' + road.id + ' has its bells (' + rung.length + ')');
  ok(rung.length <= l.seconds * 2.4 + 2, 'and never a clatter of them');
}
const talk = Scene.bells({ part: 1, stop: { i: 3, tint: 1 } }), sit = Scene.bells({ part: 1, stop: { i: 3, tint: 2 } }), mark = Scene.bells({ part: 1, stop: { i: 3, tint: 0 } }), temple = Scene.bells({ part: 2, stop: { i: 5 } });
ok(talk.length === 2 && talk[1][0] > 0 && sit[0][1] === 0 && mark[0][2] === false && temple.length === 1 && temple[0][1] === 7, 'talking rings twice, sitting still low, a marked place high, and a temple its own');

console.log('\n=== growing ===\n');
const s = on(shikoku, 'shell'), whole = marks(on(shikoku, 'shell'), [0.3]).length; s.grow(5); s.tick(1000, 0); const begun = marks(s).length; s.tick(3500, 0); const half = marks(s).length; s.tick(6100, 0);
ok(begun < 4 && half > begun && marks(s).length > half && !s.growing, 'from nothing, lap by lap, until it is here');
s.tick(6200, 0.25); ok(s.t > 0.85, 'and then it walks on');
ok(marks(s, [0.3]).length >= whole, 'wound all the way in, as if it had always been there (' + marks(s, [0.3]).length + ' laps)');
s.move(-6); ok(marks(s, [0.3]).length >= whole, 'and however far back one of our roads is walked, there is more of it');
for (const name of ['snow', 'fall']) {
  const m = on(shikoku, 'shell'); m.grow(6); m.tick(0, 0.0002); m.tick(400, 0.0002); const early = marks(m).length; m.fold(name); m.layers(900, 900, 400); const t0 = m.t; let from = JSON.stringify(marks(m)); for (let i = 1; i < 60; i++) m.tick(400 + i * 16, 0.0002);
  ok(m.t - t0 < 0.02 && !m.growing && early < whole, name + ' chosen while a road is growing keeps its own time'); m.layers(900, 900, 5000); m.tick(5000, 0.01); ok(JSON.stringify(marks(m)) !== from, 'and moves');
}

console.log('\n=== walks of your own ===\n');
const DAY = 864e5, walked = (n) => C.journal(Array.from({ length: n }, (_, i) => ({ points: Array.from({ length: 30 }, (_, k) => [k / 10, Math.sin(k / 4 + i) / 3, 0]), stops: [{ at: 0.5, name: 'Talked', kind: 1 }], done: { talked: 1, sat: 0, paused: 0 }, when: Date.UTC(2026, 0, 5) + i * DAY * 300 / n, km: 3, lat: 40 })));
const passes = (n) => { const m = on(walked(n), 'shell'), seen = []; m.grow(8); for (let k = 0; k <= 500; k++) { m.tick(k * 20, 0.0002); const w = m.growing && m.passing(); if (w) seen.push(w.when); } return seen; };
ok([12, 40].every((n) => { const w = passes(n); return w.length > 20 && w.every((v, i) => !i || v >= w[i - 1]); }), 'the months go by once, from the first to the last, however few the walks');
const mine = on(walked(40), 'shell'), all40 = () => new Set(marksBy(mine)).size; mine.t = 0.85; const count = all40(); mine.move(-50);
ok(count === 40 && all40() <= 2 && all40() > 0, 'walked back, they end at the first walk, and not at an empty sheet');
const fold2 = C.pair(walked(40), walked(35)), both = on(fold2, 'whirlpool'); both.t = 0.85; const each = both.layers(1400, 1400, 0).map((L) => new Set(Object.keys(L.laps).filter((k) => L.laps[k]).map((k) => k >> 2)).size); ok(each.every((v) => v > 20), 'two people each have their own walks behind them');

for (const [a, b] of [[40, 35], [20, 15]]) for (const [from, to] of [['shell', 'whirlpool'], ['whirlpool', 'shell']]) {
  const m = on(C.pair(walked(a), walked(b)), from); m.t = 0.85; m.move(-60); m.fold(to); m.layers(900, 900, 0); m.layers(900, 900, 4000); ok(marksBy(m).length > 0, 'walked back in the ' + from + ', two people of ' + a + ' and ' + b + ' walks are still there in the ' + to);
}
for (const name of ['shell', 'bloom']) {
  const m = on(walked(40), name); m.t = 0.85; const L = m.layers(900, 900, 0)[0]; let wrong = 0, tried = 0;
  for (let n = 0; n > -4; n--) for (let k = 0; k < 4; k++) for (let i = 1; i < 20; i++) { const j = 4 * n - k, w = m.road.walkOf(j), f = i / 20, z = C.put(L.P, w.on(f), -(n - k / 4 - 0.85 + w.clock(f)), C.facing(L.P, j), f, w.round); if (-(n - k / 4 - 0.85 + w.clock(f)) < 0) continue; const x = z[0] * L.unit + L.mid[0], y = z[1] * L.unit + L.mid[1], hit = m.near(x, y, 18); tried++; if (!hit || (hit.walk !== w && hit.off > 1)) wrong++; }
  ok(tried > 200 && !wrong, 'the walk whose line is touched is the one that opens, in the ' + name + ' (' + wrong + ' of ' + tried + ' wrong)');
}

const year = on(walked(48), 'shell'), film = year.loop(), told = year.chimes(film).filter((b, i, a) => !i || b[0] - a[i - 1][0] > 0.2).map((b) => b[0]);
ok(told.length > 10 && told[0] < 1 && told[4] - told[0] < told[told.length - 1] - told[told.length - 5], 'a year is heard growing, quickly at first and then at a walk');

ok([1, 2, 4].every((n) => { const f = on(walked(n), 'shell'), l = f.loop(), early = f.chimes(l).filter((b) => b[0] < 5); return early.length >= 6; }), 'even where there is only one walk to go round');
const kept = year.loop(), before = JSON.stringify(year.chimes(kept)); year.fold('snow'); year.settle(); ok(JSON.stringify(year.chimes(kept)) === before, 'and a film keeps its own bells, whatever is chosen on the page meanwhile');

console.log('\n=== standing still ===\n');
for (const t of [0.4, 0.33, 0.01]) { const m = on(shikoku, 'snow'); m.t = t; m.ripen(); const L = m.layers(900, 900, 0)[0]; ok(L.fade > 0.99 && L.copies.length > 700, 'a flake chosen while everything is still is a whole one (' + L.copies.length + ')'); }

console.log('\n=== from one pattern to another ===\n');
for (const [a, b] of [['shell', 'fern'], ['fern', 'snow'], ['snow', 'fall'], ['fall', 'ripple']]) { const q = on(shikoku, a); q.fold(b); q.layers(900, 900, 0); const mid = q.layers(900, 900, 1300); q.layers(900, 900, 3000); ok(mid.length >= 1 && !q.busy && q.name === b && q.layers(900, 900, 3100).length === 1, a + ' to ' + b); }
const q = on(shikoku, 'shell'); q.fold('bloom'); q.layers(900, 900, 0); q.layers(900, 900, 900); q.fold('fern'); q.layers(900, 900, 950); ok(q.layers(900, 900, 5000)[0].P.spread > 0, 'a mind may be changed halfway');

console.log('\n=== touching ===\n');
for (const name of ['shell', 'whirlpool', 'bloom', 'fern', 'ripple', 'fall', 'snow']) {
  const s2 = on(shikoku, name); s2.t = 0.5; s2.layers(900, 900, 0); let found = null;
  for (let r = 40; r < 420 && !found; r += 20) for (let a = 0; a < 6.3 && !found; a += 0.3) found = s2.near(r * Math.cos(a), r * Math.sin(a), 20);
  const p = found && found.where(found.f);
  ok(found && found.stop && found.walk === shikoku && p.every(Number.isFinite) && Math.hypot(found.where(found.stop.at)[0] - p[0], found.where(found.stop.at)[1] - p[1]) < 60, 'a place on the ' + name + ' can be touched');
}
const s3 = on(shikoku, 'shell'); s3.t = 0.85; const lap = s3.layers(1400, 1400, 0)[0], face = C.facing(lap.P, -4);
const right = shikoku.stops.filter((stop) => { const z = C.put(lap.P, shikoku.on(stop.at), -(-1 + shikoku.clock(stop.at) - 0.85), face, stop.at, shikoku.round), hit = s3.near(z[0] * lap.unit + lap.mid[0], z[1] * lap.unit + lap.mid[1], 18); return hit && hit.stop === stop; }).length;
ok(right >= 85, 'a temple that is touched is the one that opens (' + right + ' of 88)');
const f3 = on(shikoku, 'fall'); f3.fallBy([10, 10, 10], 1, 0.1); const main = f3.layers(900, 900, 0)[0].copies.reduce((a, c) => (Math.abs(c.s - 405) < Math.abs(a.s - 405) ? c : a)); let missed = 0, tried = 0;
for (let i = 0; i < 500; i++) { const z = C.apply(main.m, shikoku.on(i / 500)), x = z[0] * 405, y = z[1] * 405; if (Math.max(Math.abs(x), Math.abs(y)) > 440) continue; tried++; if (!f3.near(x, y, 6)) missed++; }
ok(tried > 80 && !missed, 'and the line can be touched anywhere along it (' + missed + ' of ' + tried + ' missed)');
ok(on(shikoku, 'shell').near(5000, 5000, 20) === null, 'and nothing where there is nothing');

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);
