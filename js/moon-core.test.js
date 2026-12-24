/* =============================================
   The moon we all walked: whose moon a night is, and what its walks paint

   Run via:  node js/moon-core.test.js
   ============================================= */
'use strict';
const C = require('./moon-core.js');
let passed = 0, failed = 0;
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; console.log('  ✗ ' + l); } };
const DAY = 864e5, same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const night = (moon, i, o) => Object.assign({ date: new Date(moon.start + (i + 1) * 2 * DAY).toISOString().slice(0, 10), walks: 4, km: 12, meditation: 0, talk: 0 }, o);
const nights = (moon, n, o) => Array.from({ length: n }, (_, i) => night(moon, i, o));

console.log('\n=== which moon ===\n');
const jan = C.moonAt(Date.UTC(2027, 0, 20));
ok(Math.abs(jan.start - Date.UTC(2027, 0, 7, 20, 24)) < 5 * 6e4 && Math.abs(jan.end - Date.UTC(2027, 1, 6, 15, 56)) < 5 * 6e4, 'the new moons of January and February 2027 are on time');
let gaps = true, inside = true;
for (let d = 0; d < 4000; d++) { const t = Date.UTC(2026, 11, 1) + d * DAY * 0.71, m = C.moonAt(t); if (!(m.start <= t && t < m.end)) inside = false; if (Math.abs(C.moonAt(m.end + 1000).start - m.end) > 1) gaps = false; }
ok(inside && gaps, 'every moment has one moon, and they follow each other without a gap');
ok(C.moonAt(Date.UTC(2027, 0, 20)).name === 'Wolf Moon' && C.moonAt(Date.UTC(2027, 8, 20)).name === 'Harvest Moon', 'and it is called what it is called');
ok(same(C.nightOf(jan, jan.start + 1), { night: 1, of: 30 }) && same(C.nightOf(jan, jan.end - 1), { night: 30, of: 30 }), 'the first night is one and the last is thirty');

console.log('\n=== whose nights ===\n');
const feb = C.moonAt(jan.end + DAY), both = nights(jan, 5).concat(nights(feb, 2));
ok(C.notesOf(both, jan).length === 5 && C.notesOf(both, feb).length === 2, 'a note belongs to the moon it was written under');
const list = C.moonsOf(both, feb.start + 6 * DAY);
ok(list.length === 2 && list[0].moon.k === feb.k && list[1].notes.length === 5, 'the newest moon is first');
ok(C.moonsOf([], jan.start + DAY).length === 1, 'and tonight\'s is there before anyone has walked');
ok(C.moonsOf(nights(jan, 2), jan.start + 100 * DAY).length === 2, 'a moon nobody walked leaves no empty sheet behind');

console.log('\n=== what the walks paint ===\n');
const busy = nights(jan, 12, { meditation: 8, talk: 12 });
ok(same(C.plan(jan, busy, jan.end), C.plan(jan, busy, jan.end)), 'everyone sees the same painting');
let stays = true;
for (let k = 0; k < 10; k++) {
  const m = C.moonAt(jan.start + (k * 29.6 + 3) * DAY), all = nights(m, 14, { meditation: 8, talk: 12 });
  for (let n = 1; n < 14; n++) {
    const a = C.plan(m, all.slice(0, n), m.end), b = C.plan(m, all.slice(0, n + 1), m.end);
    if (!same(a.hills, b.hills.slice(0, n)) || !same(a.groves, b.groves.slice(0, n)) || !same(a.flocks, b.flocks.slice(0, n)) || b.water.wide <= a.water.wide) stays = false;
  }
}
ok(stays, 'a new night adds to the picture and moves nothing in it');
ok(new Set([0, 1, 2, 3, 4].map((i) => C.plan(C.moonAt(jan.start + (i * 29.6 + 3) * DAY), busy, jan.end).land)).size === 5, 'five moons in a row are five countries');
const tall = (km) => C.plan(jan, [night(jan, 0, { km })], jan.end).hills[0].h;
ok(tall(4) < tall(12) && tall(12) < tall(60) && tall(1e6) < 1000, 'more road is a higher hill, and never one off the sheet');
const none = C.plan(jan, [], jan.start + 3 * DAY);
ok(!none.hills.length && !none.groves.length && !none.flocks.length && !none.water && none.walker === null, 'with no walks there is only the moon');
ok(C.plan(jan, nights(jan, 60, { walks: 40, km: 900, meditation: 600, talk: 900 }), jan.end).groves.every((g) => g.n <= 9 && g.y <= 1365), 'a flood of walks stays on the paper');

console.log('\n=== watching it grow ===\n');
const grown = C.stages(jan, busy, jan.start + 26 * DAY);
ok(grown.length <= 8 && !grown[0].notes.length && grown[grown.length - 1].notes.length === 12, 'from an empty sky to everyone, in a few steps');
ok(grown.every((s, i) => !i || (s.now > grown[i - 1].now && s.notes.length > grown[i - 1].notes.length)), 'each step is later and has more in it');
ok(grown[grown.length - 1].now === jan.start + 26 * DAY, 'and it ends tonight');
ok(C.stages(jan, [], jan.start + DAY).length === 1, 'nothing to watch, one picture');
ok(C.stages(jan, nights(jan, 2), jan.end + 90 * DAY).pop().now === jan.end, 'a moon that is over ends when it ended');

console.log('\n=== the night of lanterns ===\n');
const min = (a, b) => Math.abs(a - b) / 6e4;
ok(min(C.fullMoon(jan.k), Date.UTC(2027, 0, 22, 12, 17)) < 3 && min(C.fullMoon(feb.k), Date.UTC(2027, 1, 20, 23, 24)) < 3, 'the full moon is where the almanac has it');
const full = C.fullMoon(jan.k), at = (iso, offset) => C.lanternNight(jan, Date.parse(iso), offset);
ok(at('2027-01-22T00:30Z', 360) === 'open' && at('2027-01-22T12:30Z', 360) === null && at('2027-01-21T20:00Z', 360) === 'soon', 'in Chicago it is the night before the full moon');
ok(at('2027-01-22T09:30Z', -540) === 'open' && at('2027-01-22T03:00Z', -540) === 'soon' && at('2027-01-21T12:00Z', -540) === null, 'in Tokyo the night after');
ok(Array.from({ length: 27 }, (_, i) => -840 + i * 60).every((o) => [...Array(96)].map((_, h) => jan.start + 12.5 * DAY + h * 36e5).filter((t) => C.lanternNight(jan, t, o) === 'open').every((t) => Math.abs(t - full) <= 18 * 36e5)), 'nobody\'s night is more than 18 hours from it, which is how long the server waits');
const moonIn = (i) => C.moonAt(jan.start + (i * 29.6 + 3) * DAY), waters = [0, 1, 2, 3, 4].map((i) => C.plan(Object.assign(moonIn(i), { lit: true }), [], moonIn(i).start + 14 * DAY).water);
ok(waters.every(Boolean) && C.plan(moonIn(0), [], jan.end).water === null, 'there is water that night even if nobody sat still');
ok(waters.every((w) => { const f = C.afloat(w); return [[0, 0], [-0.7, 0.4], [1, -1], [0.3, 0.9]].every(([u, v]) => { const p = f.at(u, v), b = f.from(p.x, p.y); return Math.abs(b[0] - u) < 1e-6 && Math.abs(b[1] - v) < 1e-6; }); }), 'a lantern is set down where the water was touched');
ok(waters.every((w) => { const f = C.afloat(w); return [[0, 0], [1000, 1500], [500, 200]].every(([x, y]) => f.from(x, y).every((n) => n >= -1 && n <= 1)); }), 'and a touch beside the water finds its nearest edge');
ok(waters.every((w) => { const f = C.afloat(w); return [-1, 0, 1].every((u) => [-1, 0, 1].every((v) => { const p = f.at(u, v); return p.x > 20 && p.x < 980 && p.y > 900 && p.y < 1400; })); }), 'no lantern leaves the sheet');
const lampy = C.moonsOf(nights(jan, 4), jan.end + DAY, { [jan.k]: [[-60, 30], [20, 0]] })[1];
ok(same(lampy.moon.lanterns, [[-0.6, 0.3], [0.2, 0]]) && C.plan(lampy.moon, lampy.notes, jan.end).lanterns.length === 2 && C.plan(lampy.moon, lampy.notes, jan.start + 5 * DAY).lanterns.length === 0, 'the few that stay are in its painting from that night on');
ok(/lanterns/.test(C.said(lampy.moon, lampy.notes, jan.end).join(' ')) && /lanterns/.test(C.describe(lampy.moon, lampy.notes, jan.end)) && !/0 minutes/.test(C.said(lampy.moon, lampy.notes, jan.end).join(' ')), 'and are spoken of');

console.log('\n=== in words ===\n');
const said = C.said(jan, nights(jan, 3, { walks: 5, km: 20, meditation: 9, talk: 14 }), jan.start + 9 * DAY).join(' ');
ok(/60 km/.test(said) && /15 walks/.test(said) && /27 minutes/.test(said) && /42 minutes/.test(said), 'every number is what was walked');
ok(!C.plan(jan, nights(jan, 3), jan.start + 9 * DAY).sealed && C.plan(jan, nights(jan, 3), jan.end).sealed && !C.plan(jan, [], jan.end).sealed, 'a moon is sealed when it is over, if anyone walked it');
ok(/^37 mi of road/.test(C.said(jan, nights(jan, 3, { km: 20 }), jan.end, () => '37 mi')[0]), 'in whatever unit it is asked for');
ok(!/still|talk/i.test(C.said(jan, nights(jan, 3), jan.end).join(' ')), 'and nothing is said about what is not there');
const kinds = [0, 1, 2, 3, 4].map((i) => { const m = C.moonAt(jan.start + (i * 29.6 + 3) * DAY), a = nights(m, 2, { meditation: 9 }); return [C.plan(m, a, m.end).water.kind, C.said(m, a, m.end).join(' ')]; });
ok(kinds.every(([kind, words]) => words.includes(' ' + kind)), 'a river is called a river');
ok(/1 minute of/.test(C.said(jan, [night(jan, 0, { meditation: 1 })], jan.end).join(' ')), 'one minute is one minute');
ok(C.said(jan, nights(jan, 9, { km: 500 }), jan.end).join(' ').includes('4,500 km'), 'a long road is easy to read');
ok(/birds/.test(C.said(jan, [night(jan, 0, { talk: 9 })], jan.end).join(' ')) && !/birds/.test(C.said(jan, [night(jan, 0, { talk: 1 })], jan.end).join(' ')), 'birds are spoken of only when there are birds');
ok(/Wolf Moon/.test(C.describe(jan, busy, jan.end)) && /hills/.test(C.describe(jan, busy, jan.end)) && !/hills/.test(C.describe(jan, [], jan.end)), 'the painting is described as it is');
ok(!/—/.test(said + C.describe(jan, busy, jan.end)), 'no em dash');

console.log('\npassed: ' + passed + '\nfailed: ' + failed);
process.exit(failed ? 1 : 0);
