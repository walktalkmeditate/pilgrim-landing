/* =============================================
   Falling through the year: where everything is

   Run via:  node js/year-way.test.js

   Each month's painting stands inside the one before it. The page works out
   what is on screen from one number, so these hold for every screen:
   - you begin before the whole painting and end inside the next one, exactly;
   - the next painting fits its way in, so its edges are gone when you arrive;
   - the view is always covered by a plate, and never by one blown up to mush;
   - the walker is ahead of you, and through the gate before you are.
   ============================================= */
'use strict';
const fs = require('fs'), path = require('path');
const Way = require('./year-way.js');
const ROOT = path.join(__dirname, '..'), months = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/year-fall/way.json'), 'utf8'));
let passed = 0; const failures = [];
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failures.push(l); console.log('  ✗ ' + l); } };
const near = (a, b, e) => Math.abs(a - b) <= (e || 1e-6) * Math.max(1, Math.abs(a), Math.abs(b));
const same = (a, b) => ['cx', 'cy', 'w', 'h'].every((k) => near(a[k], b[k]));
const SCREENS = { phone: 0.46, tablet: 0.75, laptop: 1.6, wide: 2.3 }, screens = Object.values(SCREENS);
const each = (f) => months.every((m) => screens.every((a) => f(m, a)));
const along = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);

console.log('\n=== twelve months, one in another ===\n');
ok(months.map((m) => m.slug).join() === 'rosa,ben,sarah,john,tomas,maya,priya,daniel,amara,grace,elijah,walter', 'January to December');
ok(each((m, a) => same(Way.sight(m, a, 1), Way.view(m, a))), 'you begin before the whole painting');
ok(each((m, a) => same(Way.sight(m, a, Way.sight(m, a, 1).S), Way.inner(m, a))), 'and end where the next one stands');
ok(each((m, a) => { const v = Way.view(m, a), r = Way.inner(m, a); return near(v.w / v.h, a) && near(r.w / r.h, a); }), 'both have the shape of the screen');
ok(each((m, a) => along(20).every((t) => near(Way.deep(m, a, Way.near(m, a, t)), t, 1e-4))), 'how far in you are can be told from how near things look');
ok(each((m, a) => along(60).every((t, i, all) => !i || Way.near(m, a, t) > Way.near(m, a, all[i - 1]))), 'the way never turns back');

console.log('\n=== the next one fits its way in ===\n');
const box = (r) => ({ l: r.cx - r.w / 2, r: r.cx + r.w / 2, t: r.cy - r.h / 2, b: r.cy + r.h / 2 });
const at = (kind, f) => months.filter((m) => m.door.kind === kind).every((m) => screens.every((a) => f(m.door, box(Way.inner(m, a)))));
ok(at('gate', (d, r) => r.l >= d.x - 0.29 * d.h && r.r <= d.x + 0.29 * d.h && r.t >= d.y - 0.685 * d.h && r.b <= d.y - 0.1 * d.h), 'between the posts and under the beam');
ok(at('lantern', (d, r) => r.l >= d.x - 0.5 * d.h && r.r <= d.x + 0.5 * d.h && r.t >= d.y - 0.76 * d.h && r.b <= d.y + 0.72 * d.h), 'on the lantern\'s paper');
ok(at('bridge', (d, r) => r.r - r.l <= d.w + 1e-6 && r.b <= d.y + 1e-6 && r.b - r.t <= d.h + 1e-6), 'under the bridge');
ok(['moon', 'ripple'].every((k) => at(k, (d, r) => Math.hypot(r.r - d.x, r.b - d.y) <= d.h)), 'corners and all, in the moon');

console.log('\n=== there is always something painted there ===\n');
const covers = (p, v) => v.cx - v.w / 2 >= p.x0 && v.cx + v.w / 2 <= p.x0 + p.w && v.cy - v.h / 2 >= p.y0 && v.cy + v.h / 2 <= p.y0 + p.h;
// A phone keeps only the middle 1400 of a plate's 2600 across.
const kept = (p, a) => (a < 0.8 && p.z >= 1 ? { ...p, x0: p.x0 + p.w * (600 / 2600), w: p.w * (1400 / 2600) } : p);
const flat = months.filter((m) => !m.avenue);
const blown = (m, a) => Math.max(...along(80).map((t) => { const s = Way.near(m, a, t), v = Way.sight(m, a, s), z = Math.max(0, ...m.plates.filter((p) => covers(kept(p, a), v)).map((p) => p.z)); return z ? s / z : Infinity; }));
ok(flat.every((m) => screens.every((a) => blown(m, a) < Infinity)), 'no bare edge, at any moment, on any screen');
ok(flat.every((m) => screens.every((a) => blown(m, a) <= 4.2)), 'and nothing drawn at more than four times its size');
const files = months.flatMap((m) => [...m.plates, ...(m.sky || []), ...(m.gates || []).flatMap((g) => g.plates)].map((p) => p.file + '.webp')).concat('walker.webp');
const disk = fs.readdirSync(path.join(ROOT, 'assets/year-fall')).filter((f) => f.endsWith('.webp'));
ok(files.every((f) => disk.includes(f)), 'every plate it asks for is on disk');
ok(disk.every((f) => files.includes(f)), 'and none is there that nobody asks for');
const weigh = (f) => fs.statSync(path.join(ROOT, 'assets/year-fall', f)).size / 1048576, total = files.reduce((s, f) => s + weigh(f), 0);
ok(total < 6.5, `the whole year is under 6.5 MB (${total.toFixed(2)})`);

console.log('\n=== the avenue ===\n');
const amara = months.find((m) => m.avenue), last = 1 + amara.avenue.step * (amara.avenue.gates - 1);
ok(amara.gates.length === amara.avenue.gates && amara.gates.every((g, i) => near(g.d, 1 + amara.avenue.step * i)), 'six gates, each further than the one before');
ok(screens.every((a) => along(20).every((t) => { const s = Way.near(amara, a, t), e = Way.along(amara, a, s, last), v = Way.sight(amara, a, s); return e && same(e, v); })), 'the last gate and what stands in it move as one');
ok(screens.every((a) => amara.gates.every((g) => same(Way.along(amara, a, 1, g.d), Way.view(amara, a)))), 'from the start they are the painting as it was');
ok(screens.every((a) => Way.along(amara, a, Way.near(amara, a, 0.6), 1) === null), 'a gate you have passed is behind you');

console.log('\n=== the walker ===\n');
const walks = months.filter((m) => m.walk), end = (m) => Way.leaves(m);
ok(walks.length === 2 && end(amara) > 0, 'goes ahead in January, April and September');
ok(walks.every((m) => Way.stride(m, 0).f === 0 && Way.stride(m, 0).seen === 1 && near(Way.stride(m, 0).x, m.stand[0])), 'stands until you come');
ok(walks.every((m) => along(10).slice(1, -1).every((u) => { const w = Way.stride(m, m.walk[0][0] + u * (end(m) - m.walk[0][0])); return w.f >= 1 && w.f <= 8; })), 'and then takes steps');
ok(walks.every((m) => { const w = Way.stride(m, m.walk[2][0]); return Math.abs(w.x - m.door.x) < 0.1 * m.door.h && w.h < 0.66 * m.door.h; }), 'fits through the gate');
ok(walks.concat(amara).every((m) => end(m) < 0.8), 'and is through it before you are');
ok(screens.every((a) => along(40).filter((t) => t < end(amara)).every((t) => { const s = Way.near(amara, a, t), e = Way.along(amara, a, s, 1 + amara.avenue.step * Way.steps(amara, t)); return e && e.d > 0.75; })), 'on the avenue, never nearer than arm\'s length');

console.log('\n=== coming back to the scroll ===\n');
ok([[0, 0], [0.4, 0], [0.6, 1], [11.7, 0], [12.2, 0], [27.1, 3]].every(([p, i]) => Way.landing(p, 12) === i), 'you land on the month you were nearest');

console.log(`\npassed: ${passed}\nfailed: ${failures.length}`);
if (failures.length) { failures.forEach((f) => console.log('  - ' + f)); process.exit(1); }
