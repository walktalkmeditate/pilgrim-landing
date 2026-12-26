/* =============================================
   Within: the road, the ways the paper moves, and the fall

   Run via:  node js/within-core.test.js
   ============================================= */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const W = require('./within-core.js');
let passed = 0, failed = 0;
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; console.log('  ✗ ' + l); } };
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const files = fs.readdirSync(path.join(ROOT, 'assets/within')).filter((f) => f.endsWith('.json'));
const roads = files.map((f) => W.road(JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/within', f), 'utf8'))));
const byId = (id) => roads.find((r) => r.id === id);
const shikoku = byId('shikoku-88'), frances = byId('camino-frances');

console.log('\n=== the roads ===\n');
ok(roads.length === 9, 'nine of them');
ok(roads.every((r) => far(r.on(0), r.on(0.999999)) < 0.01), 'every walk ends where it began');
ok(shikoku.stops.length === 88 && shikoku.parts.length === 4, 'Shikoku keeps its 88 temples and four provinces');
ok(far(frances.on(0.25), frances.on(0.75)) < 0.01, 'a road with two ends is walked there and back');
ok(frances.stops.length === 65, 'and slept beside on the way home too, but only once in Santiago');

console.log('\n=== one lap ===\n');
for (const r of [shikoku, frances, byId('kumano-kohechi')]) {
  let jump = 0;
  for (let i = 0; i < 40000; i++) jump = Math.max(jump, far(r.at(i / 40000).p, r.at((i + 1) / 40000).p));
  ok(jump < 0.02, r.id + ' is one line, never lifted (' + jump.toFixed(4) + ')');
}
const stop = shikoku.stops[23], inside = shikoku.at(stop.from + shikoku.each / 2);
ok(inside.stop === stop && inside.small && far(inside.p, shikoku.on(stop.at)) > 0.01, 'at a temple the island is walked again, small');
ok(far(shikoku.at(stop.from).p, shikoku.on(stop.at)) < 0.002, 'starting from the temple itself');

console.log('\n=== the ways the paper moves ===\n');
for (const name of W.FOLDS.filter((n) => W.PAPER_FOLDS.includes(n))) for (const r of [shikoku, frances]) {
  const P = W.fold(name, r), t = 3.37;
  let jump = 0;
  for (let k = 0; k < 4; k++) for (let i = 1; i < 3000; i++) {
    const s = t - i / 1500, a = W.pen(P, r, s, t, k), b = W.pen(P, r, s - 1 / 1500, t, k);
    jump = Math.max(jump, far(a, b));
  }
  ok(jump < 0.09, name + ' holds each walker’s line together on ' + r.id + ' (' + jump.toFixed(3) + ')');
  if (name !== 'ripple') ok([0, 1, 2, 3].every((k) => far(W.pen(P, r, t - 20, t, k), W.pen(P, r, t - 40, t, k)) < 0.35), 'and old laps gather toward one place');
  const b = P.box;
  ok(b[2] > b[0] && b[3] > b[1] && b.every(Number.isFinite), 'and it fits on paper');
}
const S = W.fold('shell', shikoku);
ok([0, 1, 2, 3].every((k) => [0.1, 0.6, 1.3].every((ago) => far(W.pen(S, shikoku, 5 - ago, 5, k), W.pen(S, shikoku, 5.25 - ago, 5.25, (k + 3) % 4)) < 1e-9)), 'a quarter lap later the shell is the same shell');
const H = W.fold('whirlpool', shikoku);
ok(far(W.bend(H, [0, 0]), [0, 0]) < 1e-9 && far(W.bend(H, [1e9, 1e9]), H.hub) < 1e-6, 'the whirlpool has two eyes, the first step and the last');
ok(far(W.bend(H, H.hub), [H.hub[0] / 2, H.hub[1] / 2]) < 1e-9, 'and the walkers are halfway between them');
const heart = shikoku.heart, nearest = Math.min(...Array.from({ length: 2000 }, (_, i) => far(shikoku.on(i / 2000), heart)));
let round = 0; for (let i = 0; i < 2000; i++) { const a = shikoku.on(i / 2000), b = shikoku.on((i + 1) / 2000), d = Math.atan2(b[1] - heart[1], b[0] - heart[0]) - Math.atan2(a[1] - heart[1], a[0] - heart[0]); round += Math.atan2(Math.sin(d), Math.cos(d)); }
ok(Math.abs(Math.abs(round) - 2 * Math.PI) < 0.01 && nearest > 0.15, 'the ripple starts from a place well inside the island (' + nearest.toFixed(2) + ' from the road)');
for (const r of [shikoku, frances]) {
  const P = W.fold('ripple', r), rim = Array.from({ length: 300 }, (_, i) => W.size(W.place(P, r.on(i / 300), 6, 0, i / 300, r.round))), grown = rim.reduce((a, b) => a + b) / 300;
  ok(rim.every((v) => Math.abs(v / grown - 1) < 0.02), 'an old ripple is a circle, whatever the road was (' + r.id + ')');
  ok(far(W.place(P, r.on(0.3), 0, 0, 0.3, r.round), W.mul(W.polar(P.big, P.face), [r.on(0.3)[0] - r.heart[0], r.on(0.3)[1] - r.heart[1]])) < 1e-9, 'and a new one is still the road');
}
const half = W.mix(W.fold('shell', frances), W.fold('fern', frances), 0.5);
ok(Object.values(half).flat().every((v) => typeof v !== 'number' || Number.isFinite(v)), 'one can turn into another');

console.log('\n=== the fall ===\n');
for (const r of [shikoku, frances]) {
  const c = W.child(r, 7);
  const start = W.falling(c, 0), end = W.falling(c, 1);
  const q = [0.3, -0.2], through = W.apply(end, W.apply(c, q));
  ok(far(W.apply(start, q), q) < 1e-9, r.id + ': a fall begins with the whole road in view');
  ok(far(through, q) < 1e-9, 'and ends with the small one exactly where the whole one was');
}

console.log('\n=== what a place says ===\n');
const temple = shikoku.stops[23];
ok(temple.name === '24 Hotsumisaki-ji' && temple.ja === '最御崎寺' && /\?$/.test(temple.ask) && /Cape Muroto/.test(temple.note), 'a temple has its name in both scripts, a question and what is told of it');
ok(frances.stops[0].ask === frances.stops[frances.stops.length - 1].ask, 'a place asks the same on the way home');
for (const r of [shikoku, frances]) ok([0.03, 0.2, 0.41, 0.77].every((f) => far(r.at(r.clock(f)).p, r.on(f)) < 0.01), 'the hour a walker passes a place can be found (' + r.id + ')');
ok(!/—|metre|colour/.test(files.map((f) => fs.readFileSync(path.join(ROOT, 'assets/within', f), 'utf8')).join()), 'in our own spelling');

console.log('\n=== growing ===\n');
const G = W.fold('shell', shikoku), count = (o) => Object.values(o.laps).reduce((a, l) => a + l.length / 6, 0);
ok(count(W.laps(G, shikoku, 0.1, 800, 800, 1, { first: -5 })) === 6 && count(W.laps(G, shikoku, 0.1, 800, 800, 1)) > 60, 'a shell can hold only the laps walked since it began');
ok(count(W.laps(G, shikoku, 3.1, 800, 800, 1, { first: -5 })) === 18, 'and gains one for each that is begun');

console.log('\n=== snow ===\n');
for (const r of [shikoku, frances, byId('kumano-kohechi')]) {
  const a = W.flake(r, 7, 1), b = W.flake(r, 7, 1), c = W.flake(r, 8, 1), key = (q) => [q.m.a, q.m.b].flat().map((v) => v.toFixed(6)).join();
  const where = new Set(a.map((q) => W.size(q.m.b).toFixed(4) + W.size(q.m.a).toFixed(4)));
  ok(a.length === b.length && a.every((q, i) => key(q) === key(b[i])) && a.map(key).join() !== c.map(key).join(), 'every flake is its own, and always the same one (' + r.id + ')');
  ok(a.length % 12 === 0 && where.size <= a.length / 12 + 1, 'and is the same six ways round, and in a mirror');
  ok(a.length <= 2400, 'and is not too much to draw (' + a.length + ')');
  const half = W.flake(r, 7, 0.5); ok(half.every((q) => q.upTo >= 0 && q.upTo <= 1) && half.length < a.length && W.flake(r, 7, 0).length === 0, 'it grows from its middle, and its branches after it');
}

console.log('\n=== nine roads at once ===\n');
const all = W.together(roads);
ok(all.many.length === 9 && new Set(all.many.map((r) => r.at(0.001).part)).size === 9, 'each in its own ink');
ok(all.many.every((r) => W.size(r.on(0)) < 1e-9) && all.many.some((r) => r.stops.length === 88), 'all leaving from one place, with every stop they have');
ok(all.walkOf(0) !== all.walkOf(1) && all.walkOf(0) === all.walkOf(9), 'one after another');

console.log('\n=== a walk of your own ===\n');
const ring = Array.from({ length: 200 }, (_, i) => { const a = (i / 199) * 6.283; return [Math.cos(a) * 300 + 400, Math.sin(a) * 200 + 400, i * 16]; });
const lingered = ring.map((p, i) => [p[0], p[1], p[2] + (i > 60 ? 900 : 0) + (i > 140 ? 900 : 0)]), quick = lingered.filter((_, i) => i % 2 === 0);
const mine = W.own(lingered, { near: 12, ms: 500 });
ok(mine.loop && mine.stops.length === 2, 'a loop stays a loop, and each place the hand lingered is a pause');
ok(Math.abs(mine.stops[0][0] - 0.3) < 0.03 && Math.abs(mine.stops[1][0] - 0.7) < 0.03, 'where it lingered');
ok(W.own(quick, { near: 9, ms: 500 }).stops.length === 2, 'even if the hand then left in a hurry');
ok(!W.own(ring.slice(0, 90), { near: 12, ms: 500 }).loop, 'a line that does not come back is walked home');
ok(W.own(ring, { near: 12, ms: 500 }).stops.length === 7, 'a walk with no pauses is given seven');
ok(W.own([[1, 1, 0], [1, 1, 5]], { near: 12, ms: 500 }) === null, 'a touch is not a walk');
ok(W.road(W.own(lingered, { near: 12, ms: 500 })).at(0.4).p.every(Number.isFinite), 'and it can be walked like any other');

const trk = '<gpx><trk><trkseg>' + Array.from({ length: 120 }, (_, i) => `<trkpt lon="${135 + 0.004 * Math.cos(i / 19)}" lat="${34 + 0.004 * Math.sin(i / 19)}"><ele>1</ele><time>${new Date(1.7e12 + i * 3e4 + (i > 50 ? 6e5 : 0)).toISOString()}</time></trkpt>`).join('') + '</trkseg></trk></gpx>';
const rec = W.own(W.gpx(trk), { near: 0.03, ms: 120000 });
ok(W.gpx(trk).length === 120 && rec.loop && rec.stops.length === 1 && Math.abs(rec.stops[0][0] - 50 / 119) < 0.03, 'a recorded walk opens, with the rest that was taken on it');
ok(W.gpx('not a walk').length === 0, 'and something else does not');

const track = (n, each, time) => '<gpx><trk><trkseg>' + Array.from({ length: n }, (_, i) => `<trkpt lat="${34 + 0.02 * Math.sin((i / n) * 6.2)}" lon="${135 + 0.02 * Math.cos((i / n) * 6.2)}">${time(i) ? `<time>${new Date(1.7e12 + i * each).toISOString()}</time>` : ''}</trkpt>`).join('') + '</trkseg></trk></gpx>';
const far30 = { near: 0.03, ms: 120000 }, seven = (w) => w.stops.length === 7 && Math.abs(w.stops[0][0] - 0.07) < 0.02;
ok(seven(W.own(W.gpx(track(70, 150000, () => true)), far30)), 'a tracker that wakes every 150 seconds does not turn a steady walk into rests');
ok(seven(W.own(W.gpx(track(300, 20000, (i) => i % 50 !== 7)), far30)), 'a point with no time is not a rest');
ok(seven(W.own(W.gpx(track(300, 20000, () => false)), far30)), 'and neither is a whole track without them');
const plan = '<rte>' + Array.from({ length: 50 }, (_, i) => `<rtept lat="${34 + i / 1000}" lon="135"/>`).join('') + '</rte>';
ok(W.gpx(track(40, 20000, () => true).replace('<trk>', plan + '<trk>')).length === 40 && W.gpx('<gpx>' + plan + '</gpx>').length === 50, 'what was walked is read before what was planned');
const many = []; for (let i = 0, ms = 0; i < 1300; i++) { many.push([Math.cos(i / 210) * 5, Math.sin(i / 210) * 5, ms]); ms += 20000 + (i % 13 === 6 ? (i > 650 ? 900000 : 200000) : 0); }
const kept = W.own(many, far30).stops; ok(kept.length === 88 && kept.filter((s) => s[0] > 0.5).length >= 49, 'of too many rests the longest are kept');
const bead = W.beads(shikoku, false); ok(shikoku.stops.every((s, i) => Math.abs((bead[i * 8 + 3] % 0.5) / 0.49 - s.at) < 1e-6), 'a stop knows its place on the ring');

console.log('\n=== the inks ===\n');
const lum = (c) => { const [r, g, b] = c.map((v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4))); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const paper = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
let worst = 99;
for (const id of files.map((f) => f.slice(0, -5)).concat('own', 'all')) for (const dark of [true, false]) for (const c of W.inks(id, dark)) worst = Math.min(worst, contrast(c, paper(W.PAPER[dark ? 'dark' : 'light'])));
ok(worst >= 4.5, 'every ink can be read as a word on its paper (worst ' + worst.toFixed(2) + ':1)');

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);
