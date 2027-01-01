/* =============================================
   Labyrinth: the windings, the paths and the chance behind them

   Run via:  node js/labyrinth-core.test.js
   ============================================= */
'use strict';
const C = require('./labyrinth-core.js');
let passed = 0, failed = 0;
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; console.log('  ✗ ' + l); } };
const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const KNOSSOS = '3,2,1,4,7,6,5';

console.log('\n=== every way to wind one path ===\n');
// The counts of simple alternating transit mazes, published by Tony Phillips: 8, 14, 42, 81, 262, 538, 1828.
const counts = [5, 6, 7, 8, 9, 10, 11].map((n) => C.windings(n).length);
ok(counts.join() === '8,14,42,81,262,538,1828', 'five to eleven rings can be wound in ' + counts.join(', ') + ' ways');
ok(C.WAYS === counts.reduce((a, b) => a + b) && C.WAYS === 2773, 'which is 2,773 in all');
ok(C.windings(7).filter((s) => s.join() === KNOSSOS).length === 1, 'the one on the coins of Knossos is among them, once');
ok(C.windings(8).every((s) => s.slice().sort((a, b) => a - b).join() === '1,2,3,4,5,6,7,8'), 'each walks every ring, and none twice');

console.log('\n=== the path itself ===\n');
function closest(path) {
  const step = 4, cells = new Map(); let worst = 9;
  for (let i = 0; i < path.length; i += step) {
    const p = path[i], x = Math.floor(p[0]), y = Math.floor(p[1]);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const j of cells.get((x + a) + ',' + (y + b)) || []) if ((i - j) * C.STEP > 2.2) worst = Math.min(worst, gap(path[j], p));
    const k = x + ',' + y; if (cells.has(k)) cells.get(k).push(i); else cells.set(k, [i]);
  }
  return worst;
}
const some = [5, 6, 7, 8, 9, 10, 11].flatMap((n) => { const all = C.windings(n), by = Math.ceil(all.length / 42); return all.filter((s, i) => i % by === 0).map((s) => [s, C.wind(s, false)]); });
ok(some.every(([, w]) => closest(w.path) > 0.6), 'never touches itself, in ' + some.length + ' of them');
ok(some.every(([, w]) => { const a = w.path[0], b = w.path[w.path.length - 1]; return a[1] < -w.R && Math.hypot(b[0], b[1]) < 0.05; }), 'begins at the door, below, and ends in the middle');
ok(some.every(([s, w]) => w.turns.map((t) => t[1]).join() === s.join()), 'and comes to the rings in the order it says');
ok(some.every(([, w]) => w.path.every((p, i) => !i || gap(p, w.path[i - 1]) < C.STEP * 1.5)), 'without a jump');
const left = C.wind([3, 2, 1, 4, 7, 6, 5], false).path, right = C.wind([3, 2, 1, 4, 7, 6, 5], true).path;
ok(left.every((p, i) => p[0] === -right[i][0] && p[1] === right[i][1]), 'it can be turned over, as in a mirror');

console.log('\n=== the shapes ===\n');
const many = Array.from({ length: 400 }, (_, i) => C.garden(7, C.hash('press ' + i)));
const shaped = C.SHAPES.map((s, i) => C.garden(6, 40 + i, undefined, s)), names = C.SHAPES.join(', ');
ok(C.SHAPES.length === 10 && new Set(Array.from({ length: 400 }, (_, i) => C.garden(6, C.hash('s' + i)).shape)).size === 10, 'ten of them come up: ' + names);
ok(shaped.every((g) => g.shape !== 'round' || g.rim.every((v) => Math.abs(v - 1) < 1e-6)) && shaped.filter((g) => Math.max(...g.rim) - Math.min(...g.rim) > 0.05).length === 9, 'one is round and nine are not');
ok(shaped.every((g) => Math.abs(g.rim.reduce((a, v) => a + v * v, 0) / g.rim.length - 1) < 1e-4), 'each holds as much sand as the round one');
ok(shaped.every((g) => Math.min(...g.rim) > 0.78), 'and nowhere squeezes the path by more than about a fifth');
ok(shaped.every((g) => [[1, 2], [-3, 4], [0.4, -6], [-7, -2], [9, 9], [-14, 3], [30, -4]].every(([x, y]) => { const w = C.bend(g, x, y), b = C.unbend(g, w[0], w[1]); return gap(b, [x, y]) < 0.02; })), 'a place can be found on the shape and back again');
ok(shaped.every((g) => gap(C.bend(g, 60, 20), [60, 20]) < 1e-9), 'and far outside nothing is bent');
const corners = { octagon: 8, hexagon: 6, pentagon: 5, diamond: 4, star: 8, quatrefoil: 4, seed: 6, vesica: 2 };
ok(Object.entries(corners).every(([s, n]) => { const r = C.garden(6, 1, undefined, s).rim, N = r.length; let tips = 0; for (let i = 0; i < N; i++) if (r[i] >= r[(i + 1) % N] && r[i] > r[(i + N - 1) % N] && r[i] > 1.01) tips++; return tips === n; }), 'an octagon has eight corners, a vesica two, a quatrefoil four leaves, and so on');
ok(shaped.every((g) => closest(g.path) > 0.45), 'no path touches itself on any of them');
ok(Array.from({ length: 300 }, (_, i) => C.garden(11, i)).every((g) => Math.min(...g.rim) > 0.84 && g.base < 2 * g.R * 1.34), 'with eleven rings only the gentle ones come up, so that a finger still fits');

console.log('\n=== the figures ===\n');
const drawn = C.FIGURES.map((f) => [f, C.figure(f)]);
ok(C.FIGURES.length >= 10 && drawn.every(([, f]) => f.data.length === 4096 * 8 && f.data.every(Number.isFinite)), C.FIGURES.length + ' of them: ' + C.FIGURES.join(', '));
ok(drawn.every(([, f]) => { let far = 0; for (let j = 0; j < 4096; j++) far = Math.max(far, Math.hypot(f.data[j * 4], f.data[j * 4 + 1], f.data[j * 4 + 2])); return far <= 1.001 && far > 0.9; }), 'each fills the middle and stays in it');
ok(drawn.every(([, f]) => { for (let j = 0; j < 4096; j++) { const a = f.data[(4096 + j) * 4], n = f.data[(4096 + j) * 4 + 1]; if (!(a <= j && j < a + n && a + n <= 4096)) return false; } return true; }), 'every grain knows the line it is on');
ok(drawn.every(([, f]) => { for (let j = 0; j < 4096; j++) { const a = f.data[(4096 + j) * 4], n = f.data[(4096 + j) * 4 + 1], k = a + (j - a + 1) % n, d = Math.hypot(...[0, 1, 2].map((c) => f.data[j * 4 + c] - f.data[k * 4 + c])); if (d > 0.13) return false; } return true; }), 'and every line closes on itself, so that sand can run along it for ever');
const circles = (f) => new Set(Array.from({ length: 4096 }, (_, j) => f.data[(4096 + j) * 4])).size;
ok(circles(C.figure('flower')) === 19 + 2 && circles(C.figure('seed')) === 7 + 1, 'the Flower of Life has nineteen circles and the Seed seven, inside their rings');
ok(circles(C.figure('fruit')) === 13 + 78, 'Metatron’s Cube has thirteen circles, and every one is joined to every other');
ok(circles(C.figure('cube')) === 12 + 12 && circles(C.figure('icosahedron')) === 30 + 30 && circles(C.figure('tetrahedron')) === 6 + 6, 'the solids have all their edges, each with its dual: 12 and 12, 30 and 30, 6 and 6');
const edges = (() => { const f = C.figure('icosahedron').data, l = new Set(); for (let j = 0; j < 4096; j++) l.add(f[(4096 + j) * 4 + 2].toFixed(3)); return l.size; })(); ok(edges === 2, 'and all the edges of one are the same length');
// The corners of both solids of a pair, read off the two ends of every line: the outer ones lie on the ball of 1.
const corners2 = (f) => { const d = C.figure(f).data, out = []; for (let j = 0; j < 4096; j += d[(4096 + j) * 4 + 1]) { const p = Array.from(d.slice(j * 4, j * 4 + 3)); if (!out.some((q) => Math.hypot(...q.map((v, i) => v - p[i])) < 0.05)) out.push(p); const k = j + Math.round(d[(4096 + j) * 4 + 1] / 2), e = Array.from(d.slice(k * 4, k * 4 + 3)); if (!out.some((q) => Math.hypot(...q.map((v, i) => v - e[i])) < 0.05)) out.push(e); } return [out.filter((q) => Math.hypot(...q) > 0.9), out.filter((q) => Math.hypot(...q) <= 0.9)]; };
ok([['icosahedron', 12, 20, 3], ['cube', 8, 6, 4]].every(([f, a, b, n]) => { const [outer, inner] = corners2(f); return outer.length === a && inner.length === b && inner.every((p) => { const d = outer.map((q) => Math.hypot(...q.map((v, i) => v - p[i]))).sort((x, y) => x - y); return d[n - 1] - d[0] < 0.06 && d[n] - d[n - 1] > 0.2; }); }), 'and the one inside has a corner at the middle of every face of the one around it');
const seeds = (() => { const f = C.figure('sunflower').data, c = new Map(); for (let j = 0; j < 4096; j++) { const k = f[(4096 + j) * 4], v = c.get(k) || [0, 0, 0]; v[0] += f[j * 4]; v[1] += f[j * 4 + 1]; v[2]++; c.set(k, v); } return [...c.values()].map((v) => Math.atan2(v[1], v[0])); })();
ok(seeds.slice(20, 60).every((a, i) => { const d = ((seeds[21 + i] - a) * 180 / Math.PI + 720) % 360; return Math.abs(d - 137.508) < 1.5; }), 'each seed of the sunflower stands 137.5 degrees on from the last');
const turns = Array.from({ length: 21 }, (_, i) => [C.middle(many[0], i, 0), C.middle(many[0], i, 1)]);
ok(turns.every(([a, b], i) => a.drawn === (i % 2 ? 0 : 1) && b.drawn === 1 - a.drawn) && turns.slice(1).every(([a], i) => { const b = turns[i][1]; return b.drawn ? b.figure === a.figure : b.chord.join() === a.chord.join(); }), 'a figure and then the drum, over and over, each handed on without a jump');
ok(new Set(turns.map(([a]) => a.figure)).size === C.FIGURES.length, 'and whoever stays long enough sees them all');
ok(C.FIGURES.every((f) => C.CALLED[f]) && C.SHAPES.every((s) => s === 'round' || C.SHAPED[s]), 'each has a name, and so has each outline');
ok(many.slice(0, 60).every((g) => new Set(g.figures).size === C.FIGURES.length), 'and every garden has them all, in an order of its own');

console.log('\n=== a voice ===\n');
const RATE = 48000, sound = (f) => Float32Array.from({ length: 2048 }, (_, i) => f(i / RATE, i)), hiss = C.dice(5), noise = Array.from({ length: 2048 }, () => hiss() * 2 - 1);
// A hum is its note and a few above it, and in a small microphone the note itself can be the quietest.
const hum = (hz, loud, rough) => sound((t, i) => loud * (0.5 * Math.sin(2 * Math.PI * hz * t) + 0.8 * Math.sin(4 * Math.PI * hz * t + 1) + 0.5 * Math.sin(6 * Math.PI * hz * t + 2) + (rough || 0) * noise[i])), cents = (a, b) => Math.abs(1200 * Math.log2(a / b));
ok([82, 110, 147, 196, 262, 330, 440, 523].every((hz) => cents(C.pitch(hum(hz, 0.05), RATE).hz, hz) < 15), 'a hum is heard at its own note, and not an octave away');
ok([700, 1000, 1500, 2000].every((hz) => cents(C.pitch(sound((t) => 0.05 * Math.sin(2 * Math.PI * hz * t)), RATE).hz, hz) < 30), 'and so is a whistle');
ok([110, 196, 330].every((hz) => cents(C.pitch(hum(hz, 0.05, 0.25), RATE).hz, hz) < 30) && cents(C.pitch(sound((t) => 0.05 * Math.sin(2 * Math.PI * 220 * t)), 44100).hz, 220 * 44100 / RATE) < 15, 'in a room that is not silent, and on any microphone');
ok([88200, 96000, 192000].every((rate) => [82, 110, 147, 523].every((hz) => cents(C.pitch(Float32Array.from({ length: C.listens(rate) }, (_, i) => 0.05 * (Math.sin(2 * Math.PI * hz * i / rate) + Math.sin(4 * Math.PI * hz * i / rate))), rate).hz, hz) < 15)) && C.listens(44100) === 2048 && C.listens(16000) === 2048, 'even one that listens four times as finely');
ok(C.pitch(new Float32Array(2048), RATE).hz === 0 && C.pitch(sound((t, i) => 0.2 * noise[i]), RATE).hz === 0 && C.pitch(sound((t) => 0.3 * Math.sin(2 * Math.PI * 27 * t)), RATE).hz === 0, 'silence, hiss and the rumble of a breath are not notes');
const listen = (...said) => { let s = C.EAR; for (const [h, seconds] of said) for (let t = 0; t < seconds; t += 0.045) s = C.attend(s, h, 0.045); return s; }, A = { hz: 220, loud: 0.05 }, none = { hz: 0, loud: 0.001 };
ok(listen([A, 0.5]).note === 21 && listen([A, 0.5]).level > 0.7, 'a note held for a moment counts');
ok(listen([A, 0.045]).note === null && listen([A, 0.5], [{ hz: 440, loud: 0.05 }, 0.045]).note === 21, 'and a slip of the voice does not');
ok(listen([A, 0.5], [{ hz: 220 * 2 ** (0.6 / 12), loud: 0.05 }, 0.5]).note === 21 && listen([A, 0.5], [{ hz: 220 * 2 ** (1 / 12), loud: 0.05 }, 0.5]).note === 22, 'it may waver without becoming the next one');
const after = listen([A, 0.5], [none, 2]); ok(after.note === 21 && after.level < 0.02 && after.quiet > 1.8, 'when it stops, the sand lies as it was left');
ok(listen([A, 0.5], [{ hz: 0, loud: 0.15 }, 0.5]).gust > 0.8 && listen([A, 0.5], [{ hz: 0, loud: 0.15 }, 0.5], [none, 2]).gust < 0.05 && listen([A, 3]).gust === 0 && listen([none, 3]).gust === 0, 'a breath blown on it is wind, and a note or a quiet room is not');
const blow = [{ hz: 0, loud: 0.15 }, 0.5]; ok(!listen([A, 0.5]).strewn && listen([A, 0.5], blow, [none, 9]).strewn && !listen([A, 0.5], blow, [none, 1], [A, 0.2]).strewn, 'after it the sand stays scattered, until someone hums again');
ok(listen([{ hz: 220, loud: 0.006 }, 0.6]).level > 0.5 && listen([{ hz: 220, loud: 0.4 }, 0.6]).level <= 1, 'a soft voice is heard as well as a strong one');
const skin = (n) => C.voiced(n, Math.round(n)), kin = (c) => c.filter((v, i) => i % 4 !== 1).join(), twelve = Array.from({ length: 12 }, (_, i) => skin(12 + i));
const table = C.bessel(), J = (n, x) => table[n * C.FINE + Math.round(x / C.REACH * (C.FINE - 1))], lies = (c, by) => { const out = []; for (let r = 0.1; r <= 1; r += 0.075) for (let a = 0; a < 6.28; a += 0.13) { let s = 0; for (let k = 0; k < 16; k += 4) s += c[k + 2] * J(c[k], c[k + 1] * r) * Math.cos(c[k] * (a + by) + c[k + 3]); out.push(s); } return out; };
// As an eye would compare them: turned any way, and with hills for valleys, since sand lies still on the same lines in both.
const apart = (a, b) => { const A = lies(a, 0), size = Math.hypot(...A); let least = 9; for (let t = 0; t < 120; t++) { const B = lies(b, t * Math.PI / 60); for (const s of [1, -1]) least = Math.min(least, Math.hypot(...A.map((v, i) => v - s * B[i])) / size); } return least; };
ok(new Set(twelve.map(kin)).size === 12 && Array.from({ length: 12 }, (_, i) => i).every((i) => Array.from({ length: i }, (_, j) => apart(C.voiced(18, i), C.voiced(18, j))).every((d) => d > 0.3)), 'each of the twelve notes has a figure of its own, and not its neighbor’s turned around');
ok([12, 17, 20].every((n) => kin(skin(n)) === kin(skin(n + 12)) && skin(n + 12)[5] > skin(n)[5] * 1.15), 'an octave up it is the same one, only finer');
ok(Array.from({ length: 70 }, (_, i) => skin(i)).every((c) => [1, 5, 9, 13].every((k) => c[k] === c[1]) && [0, 4, 8, 12].every((k) => c[k] < C.ORDERS && c[1] * 1.06 < C.REACH)) && skin(20.3)[5] !== skin(20)[5], 'whatever is sung can be drawn, in waves of one length, and a wavering voice makes it waver');
ok(C.noted(21) === 'A, 220 Hz' && C.noted(12) === 'C, 131 Hz' && C.noted(18) === 'F sharp, 185 Hz', 'and each is called by its name');

console.log('\n=== a finger on the path ===\n');
const t9 = C.garden(9, 21), end = t9.path.length - 1, px = 400 / t9.W;
// A finger moving at so many pixels a second on a 400 px canvas, told of 60 times a second.
const trace = (from, to, speed) => { let at = from; const by = Math.max(1, Math.round(speed / 60 / px / C.STEP)); for (let i = from; i <= to; i += by) at = C.reach(t9.path, at, t9.path[i], 1); return [at, by]; };
ok([60, 150, 400, 900].every((speed) => { const [at, by] = trace(100, 3000, speed); return at > 2990 - by; }), 'is followed, however fast it goes');
const whole = (x, speed) => { const last = x.path.length - 1, by = Math.max(1, Math.round(speed / 60 / (340 / x.W) / C.STEP)); let at = 0, home = last; for (let i = 0; i <= last; i += by) at = C.reach(x.path, at, x.path[i], 1); for (let i = last; i >= 0; i -= by) home = C.reach(x.path, home, x.path[i], -1); return at === last && home === 0; };
ok([150, 500].every((speed) => shaped.every((x) => whole(x, speed)) && ['star', 'vesica', 'diamond'].every((s) => whole(C.garden(8, 11, undefined, s), speed))), 'all the way in and out again, around the corners of every shape');
const mid = Math.round((t9.turns[3][0] + t9.turns[4][0]) / 2), spot = t9.path[mid], wall = Math.hypot(spot[0], spot[1]), inward = [spot[0] * (1 - 1 / wall), spot[1] * (1 - 1 / wall)];
ok(Math.abs(C.reach(t9.path, mid, inward, 1) - mid) < 1.5 / C.STEP, 'but cannot step over a wall');
ok(C.reach(t9.path, mid, [99, 99], 1) === mid, 'and is waited for when it leaves the path');
ok(C.reach(t9.path, end - 30, t9.path[end - 8], 1) === end && C.reach(t9.path, 30, t9.path[10], -1) === 0, 'once inside the middle, or at the door on the way home, it has arrived');
ok(C.reach(t9.path, end, t9.path[end - 10], 1) === end && C.reach(t9.path, 0, t9.path[10], -1) === 0, 'and no small movement calls it back');
ok(C.reach(t9.path, 0, t9.path[6], 1) === 6 && C.reach(t9.path, end, t9.path[end - 6], -1) === end - 6, 'and it can leave them again');

console.log('\n=== chance ===\n');
const told = (g) => JSON.stringify([g.seq, g.road, g.colors, g.tuning, g.stones, g.fold, g.path[40]]);
ok(told(C.garden(9, 1234)) === told(C.garden(9, 1234)), 'the same number always gives the same sand');
ok(new Set(many.map((g) => g.seq.join())).size === 42, 'all 42 ways to wind seven rings come up');
ok(new Set(many.map((g) => g.road)).size === C.ROADS.length, 'so does every road');
ok(new Set(many.map(told)).size === 400, 'and no two presses of four hundred gave the same garden');
ok(new Set(many.map((g) => g.colors.join())).size === 12 && new Set(many.map((g) => g.tint)).size === C.SANDS, 'twelve sets of colors come up, and every color of sand');
ok([0, 1, 2, 3].every((k) => many.some((g) => Math.floor(g.runs / Math.PI * 4) === k)), 'and the water runs every way');
ok(many.every((g) => g.old === (g.seq.join() === KNOSSOS)) && many.some((g) => g.old), 'the old one knows itself');
ok(many.every((g) => g.stones.every((s) => Array.from({ length: 24 }, (_, i) => C.unbend(g, s.x + s.r * Math.cos(i * 0.262), s.y + s.r * Math.sin(i * 0.262))).every((p) => Math.hypot(p[0], p[1]) > g.R + 0.05))), 'no stone lies on the path');

console.log('\n=== today ===\n');
const day = (y, m, d, h) => C.daily(new Date(y, m - 1, d, h || 9)).join();
ok(day(2027, 1, 1, 0) === day(2027, 1, 1, 23), 'it is the same one all day');
ok(new Set(Array.from({ length: 365 }, (_, i) => day(2027, 1, 1 + i))).size === 365, 'and another one every day of the year');
ok(Array.from({ length: 365 }, (_, i) => C.daily(new Date(2027, 0, 1 + i))[0]).every((n) => n >= C.FEW && n <= C.MANY), 'with as many rings as a breath could make');

console.log('\n=== one to send ===\n');
const sent = many.slice(0, 60).every((g) => { const [n, seed] = C.named(C.name(g)); return told(C.garden(n, seed)) === told(g); });
ok(sent, 'a link holds the whole labyrinth, to the last stone');
ok(C.name(many[0]).length <= 10 && /^[0-9a-z-]+$/.test(C.name(many[0])), 'and is short (' + C.name(many[0]) + ')');
const other = C.garden(7, 5); other.road = C.ROADS[(C.ROADS.indexOf(other.road) + 3) % C.ROADS.length];
ok(C.named(C.name(other))[2] === other.road && C.named(C.name(C.garden(7, 5)))[2] === undefined, 'with the road too, when another was chosen for it');
ok(['', 'x', '4-abc', '12-abc', '7-', '7-ABC', '7-zzzzzzz', '7-1-9', '7-1-2-3', 'stage'].every((t) => C.named(t) === null), 'what is not one of ours opens nothing');

console.log('\n=== the view ===\n');
const inView = (g) => { const d = C.bend(g, -0.5, -(g.R + 1)); return d[1] > g.top - g.H + 0.3 && Array.from({ length: 72 }, (_, i) => C.bend(g, g.R * Math.cos(i * 0.0873), g.R * Math.sin(i * 0.0873))).every(([x, y]) => x > g.left + 0.6 && x < g.left + g.W - 0.6 && y < g.top - 0.6 && y > g.top - g.H + 0.6); };
ok([1 / C.TALL, 390 / 844, 16 / 9].every((a) => shaped.every((g) => inView(C.frame(g, a)))), 'whatever its outline, it is all in the picture');
const shapes = [1 / C.TALL, 390 / 844, 844 / 390, 16 / 9, 1].map((a) => C.frame(C.garden(9, 3, undefined, 'round'), a));
ok(shapes.every((g) => g.left <= -(g.R + 1.3) && g.left + g.W >= g.R + 1.3 && g.top >= g.R + 1.3 && g.top - g.H <= -(g.R + 1.5)), 'the whole labyrinth and its door are in it, on a screen of any shape');
ok([1 / C.TALL, 390 / 844, 844 / 390, 16 / 9, 1].every((a, i) => Math.abs(shapes[i].W / shapes[i].H - a) < 1e-9), 'and nothing is stretched');
const far = C.garden(6, 77, undefined, 'round'), long = C.sand(far, 320, 120), k0 = (Math.round(far.top / far.W * 320) * 320 + 6) * 4;
ok(long.facts.length === 320 * 120 * 4 && long.facts[k0 + 3] === 0, 'on a wide one the sand goes on past it, bare');

console.log('\n=== tonight’s moon ===\n');
const Lux = require('./moon-lux.js'), Turn = require('./sunpath-math.js');
ok(C.moon(new Date(Date.UTC(2027, 0, 22, 12))) > 0.98 && C.moon(new Date(Date.UTC(2027, 0, 7, 20))) < 0.02, 'is full on January 22 and new on January 7, 2027');
ok(Array.from({ length: 30 }, (_, i) => new Date(Date.UTC(2027, 2, 1 + i))).every((d) => Math.abs(C.moon(d) - Lux.kFromPhase(Turn.moonPhaseAtUTC(d))) < 0.001), 'and the same moon as on the rest of the site');

const opened = Array.from({ length: 300 }, (_, i) => C.anew(C.dice(i)));
ok(new Set(opened.map((o) => o.join())).size === 300 && new Set(opened.map((o) => o[0])).size === 7, 'the page opens on another one every time, with any number of rings');

console.log('\n=== a breath ===\n');
ok(C.rings(0) === 0 && C.rings(0.3) < C.FEW, 'a tap makes nothing');
ok(Math.floor(C.rings(1)) === C.FEW && Math.floor(C.rings(60)) === C.MANY, 'a short one makes five rings, and no breath makes more than eleven');
ok([1, 1.5, 2, 2.5, 3, 3.5].every((t) => C.rings(t + 0.5) >= C.rings(t)), 'the longer, the more');

console.log('\n=== the bells ===\n');
const g7 = C.garden(7, 5);
ok([1, 2, 3, 4, 5, 6].every((r) => C.note(g7, r) < C.note(g7, r + 1)), 'the outer ring is the lowest, and each ring inside it is higher');
ok([5, 8, 11].every((n) => C.TUNINGS.every((t) => { const g = { n, tuning: t }; return C.note(g, 1) > 100 && C.note(g, n) < 1100; })), 'and none is too low or too high for a phone');

console.log('\n=== the sand ===\n');
const g = C.garden(6, 77, undefined, 'round'), W = 220, H = Math.round(W * C.TALL), sand = C.sand(g, W, H), at = (x, y) => (Math.round((g.top - y) / g.W * W) * W + Math.round((x - g.left) / g.W * W)) * 4;
ok(['slopes', 'facts', 'rocks'].every((k) => sand[k].length === W * H * 4), 'every dot has its slopes, its place and its stone');
const along = [0.2, 0.5, 0.8].map((f) => { const p = g.path[Math.floor(f * (g.path.length - 1))], k = at(p[0], p[1]); return [f, (sand.facts[k] * 256 + sand.facts[k + 1]) / 65535, sand.facts[k + 2]]; });
ok(along.every(([f, when]) => Math.abs(f - when) < 0.02), 'and knows how far along the path it lies');
ok(along.every(([, , wall]) => wall < 60), 'there is no wall in the middle of the path');
ok(sand.facts[at(0, g.R) + 2] > 120, 'and there is one around the outside');
const reach = (x, y) => sand.facts[at(x, y) + 3], steps = Array.from({ length: 60 }, (_, i) => reach(0, g.R + i * 0.02));
ok(reach(...g.path[Math.floor(g.path.length / 2)]) === 255 && steps[59] === 0 && steps.every((v, i) => !i || Math.abs(v - steps[i - 1]) < 90), 'around that it runs out softly into the open sand, with no edge');
const turn = (a) => { const k = at(Math.cos(a) * (g.R + 1.1), Math.sin(a) * (g.R + 1.1)); return (sand.facts[k] * 256 + sand.facts[k + 1]) / 65535; }, outer = g.turns.findIndex((t) => t[1] === 1), span = [g.turns[outer][0], (g.turns[outer + 1] || [g.path.length])[0]].map((i) => i / (g.path.length - 1));
ok([0.3, 1, 2, 2.8].every((a) => turn(a) > span[0] - 0.02 && turn(a) < span[1] + 0.02), 'and the open sand is raked as the outermost ring goes by it');

console.log('\n=== the water ===\n');
const isle = [[2, 3, 1.5]], psi = Array.from({ length: 40 }, (_, i) => C.flow(isle, 2 + 1.5 * Math.cos(i * 0.157), 3 + 1.5 * Math.sin(i * 0.157)));
ok(Math.max(...psi) - Math.min(...psi) < 1e-9, 'the raked lines part around whatever stands in them, and never run into it');
ok(Math.abs(C.flow(isle, 400, 7) - 7) < 0.05, 'and far away they lie straight');
const turned = C.garden(7, 12, undefined, 'round'); turned.runs = Math.PI / 2; const upright = C.sand(turned, 300, 324), tilt = (x, y) => { const k = (y * 300 + x) * 4; return [Math.abs(upright.slopes[k + 2] - 128), Math.abs(upright.slopes[k + 3] - 128)]; }, sums = [0, 0]; for (let y = 2; y < 320; y += 3) for (let x = 2; x < 298; x += 3) { const [a, b] = tilt(x, y); sums[0] += a; sums[1] += b; }
ok(sums[0] > sums[1] * 1.5, 'and they can be raked in any direction');

console.log('\n=== the stones ===\n');
const gardens = many.slice(0, 80), rocks = gardens.flatMap((x) => x.stones), heights = (s) => Array.from({ length: 31 * 31 }, (_, i) => C.rock(s, (i % 31 / 15 - 1) * s.r, (Math.floor(i / 31) / 15 - 1) * s.r));
ok(rocks.every((s) => { const h = heights(s); return Math.max(...h) > s.high * 0.6 && Math.max(...h) < s.high * 1.5; }), 'each stands as high as it says');
ok(rocks.every((s) => Array.from({ length: 24 }, (_, i) => C.rock(s, 1.02 * s.r * Math.cos(i * 0.262), 1.02 * s.r * Math.sin(i * 0.262))).every((h) => h === 0)), 'and nowhere reaches past its own edge');
ok(new Set(rocks.map((s) => heights(s).map((h) => h.toFixed(3)).join())).size === rocks.length, 'no two of ' + rocks.length + ' are the same');
ok(gardens.every((x) => x.stones.filter((s) => Math.abs(s.x) < x.base / 2 && Math.abs(s.y) < x.base * C.TALL / 2 + 1).length >= 2 && x.groups.length >= 4), 'there are some beside every labyrinth, and more out where a wide screen looks');
const cut = many.flatMap((x) => { const v = C.frame(x, 1 / C.TALL); return x.groups.slice(0, 2).flatMap((q) => q.stones).filter((s) => s.x - s.r < v.left || s.x + s.r > v.left + v.W || s.y + s.r > v.top || s.y - s.r < v.top - v.H); });
ok(cut.length === 0, 'and those beside it are whole, not cut by the edge of the picture (' + cut.length + ' are)');
ok(many.every((x) => { const v = C.frame(x, 1 / C.TALL); return x.groups.slice(2).every((q) => q.x + q.r < v.left || q.x - q.r > v.left + v.W || q.y - q.r > v.top || q.y + q.r < v.top - v.H); }), 'the far ones are out of it altogether, and do not peek in');
ok(C.edge(0, 0.5) === 0 && C.edge(0.5, 0) === 0 && C.edge(1, 0.5) === 0 && C.edge(0.5, 1) === 0 && C.edge(0.5, 0.5) === 1 && C.edge(0.05, 0.5) > 0.3 && C.edge(0.05, 0.5) < 0.7, 'the sand runs out softly toward that edge');
const main = g.stones[0], top = sand.rocks[at(main.x, main.y) + 2], bed = sand.rocks[at(main.x - main.r * 1.15, main.y) + 3];
ok(top > 120 && sand.rocks[at(0, 0) + 2] === 0, 'the sand knows where they stand');
ok(g.groups.every((q) => q.moss > 0) && Array.from({ length: 24 }, (_, i) => sand.rocks[at(main.x + main.r * 1.12 * Math.cos(i * 0.262), main.y + main.r * 1.12 * Math.sin(i * 0.262)) + 3]).some((v) => v > 120), 'and that they stand in moss');

console.log('\n=== the season ===\n');
ok([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((m) => C.season(new Date(2027, m, 15))).join() === 'winter,winter,spring,spring,spring,summer,summer,summer,autumn,autumn,autumn,winter', 'is the one the field on the homepage is in');
ok(['winter', 'spring', 'summer', 'autumn'].every((s) => { const l = C.litter(g, s); return l.length >= 4 && l.every((q) => Math.hypot(...C.unbend(g, q.x, q.y)) > g.R + 0.3) && JSON.stringify(l) === JSON.stringify(C.litter(g, s)); }), 'something has fallen from the trees in each, and none of it on the path');

console.log('\n=== the one to draw on the ground ===\n');
const ends = C.GROUND.seedEnds, used = C.GROUND.lines.slice(3).flatMap((l) => [l[0][0], l[0][l[0].length - 1]]);
ok(C.GROUND.lines.length === 11 && C.GROUND.lines.slice(3).every((l) => l.length === 1), 'three marks and then eight lines');
ok(ends.length === 16 && ends.every((e) => used.filter((u) => gap(u, e) < 0.01).length === 1), 'the eight lines join all sixteen ends, each once');
const walls = C.GROUND.lines.flat(2), way = C.GROUND.path, room = way.filter((p, i) => i % 7 === 0 && p[1] > -3.9).map((p) => Math.min(...walls.map((w) => gap(w, p))));
const DOT = 0.12; ok(Math.min(...room) > 0.99 - DOT && Math.max(...room) < 1.5, 'and leave one path of an even width (' + Math.min(...room).toFixed(2) + ' to ' + Math.max(...room).toFixed(2) + ' from the lines)');
ok(Math.abs(C.GROUND.length - 156.6) < 0.3, 'which is 157 path widths long');
const size = C.GROUND.size(0.5);
ok(size.across === 8 && size.meters === 78 && size.minutes === 4, 'with a path half a meter wide it needs 8 meters, and it is 78 to the middle and 4 minutes there and back');

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);
