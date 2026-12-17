/* =============================================
   /walk — the road's pure core

   Run via:  node js/walk-road-core.test.js
   ============================================= */
'use strict';
const fs = require('fs');
const path = require('path');
const R = require('./walk-road-core.js');
const Core = require('./walk-core.js');

let passed = 0, failed = 0;
const failures = [];
function ok(cond, label) {
  if (cond) { passed++; console.log('  ✓ ' + label); }
  else { failed++; failures.push(label); console.log('  ✗ ' + label); }
}
function eq(actual, expected, label) {
  ok(JSON.stringify(actual) === JSON.stringify(expected),
    label + '  (' + JSON.stringify(actual) + ' vs ' + JSON.stringify(expected) + ')');
}
const near = (a, b, tol, label) => ok(Math.abs(a - b) <= tol, label + '  (' + a + ' vs ' + b + ')');

// A road east along the equator, 1 km a sample: 0.01° of longitude ≈ 1.112 km.
const road = (n, m) => Array.from({ length: n }, (_, i) => [i, m ? m(i) : 100, i * 0.009, 0]);

console.log('\n=== kmOnRoad ===\n');
const straight = road(40);
eq(R.kmOnRoad([0.0905, 0.001], straight, 0), 10, 'a place on the road is found at its km');
eq(R.kmOnRoad([0.09, 0.05], straight, 0), null, 'a place 5 km off the road is not on it');
eq(R.kmOnRoad(null, straight, 0), null, 'no coordinates, no place');
eq(R.kmOnRoad([0.09, 0], [], 0), null, 'no road, no place');
// Out 20 km east, then back west 0.5 km to the north: the road passes the same spot twice.
const loop = road(21).concat(Array.from({ length: 20 }, (_, i) => [21 + i, 100, (19 - i) * 0.009, 0.0045]));
eq(R.kmOnRoad([0.045, 0.002], loop, 0), 5, 'on the way out, the first pass');
eq(R.kmOnRoad([0.045, 0.002], loop, 18), 35, 'on the way back, the pass after the last day');
// East to km 6, then back west 1.2 km to the north: the road passes 1.2 km
// below the temple at km 3, and reaches it at km 9.
const side = road(7).concat([7, 8, 9, 10, 11].map((k) => [k, 100, (12 - k) * 0.009, 0.0108]));
eq(R.kmOnRoad([0.027, 0.0108], side, 0), 9, 'a pass within 1.5 km does not beat a real arrival further on');

console.log('\n=== elevationAt ===\n');
const hill = road(5, (i) => [0, 100, 200, 100, 0][i]);
eq([0, 1, 2, 4].map((k) => R.elevationAt(hill, k)), [0, 100, 200, 0], 'exact at every sample');
ok(R.elevationAt(hill, 1.5) > 150 && R.elevationAt(hill, 1.5) < 200, 'curved between samples, rising to the top');
eq([R.elevationAt(hill, -3), R.elevationAt(hill, 99)], [0, 0], 'clamped at both ends');

console.log('\n=== placeDays ===\n');
const at = (km) => ({ coords: [km * 0.009, 0.0005] });
eq(R.placeDays([at(30), at(10), at(5)], straight), [30, 10, 5], 'newest first, each day at its km');
eq(R.placeDays([at(30), { coords: [0.09, 0.05] }, at(5)], straight), [30, null, 5], 'a day off the road has no km, and the others keep theirs');
const spot = { coords: [0.045, 0.002] };
eq(R.placeDays([spot, { coords: [0.162, 0] }, spot], loop), [35, 18, 5], 'a road that passes a place twice puts each day on its own pass');
eq(R.placeDays([at(3)], []), [null], 'no road, no kms');

console.log('\n=== the duck\'s own road: Shikoku ===\n');
const shikokuFeed = JSON.parse(fs.readFileSync(path.join(__dirname, '../scripts/fixtures/walk/feed-resting-with-seal.json'), 'utf8'));
const shikokuScroll = JSON.parse(fs.readFileSync(path.join(__dirname, '../assets/walk/scrolls/shikoku-88.json'), 'utf8'));
const shikokuItems = Core.groupRest(shikokuFeed.entries.filter((e) => e.route === 'shikoku-88'));
const kms = R.placeDays(shikokuItems, shikokuScroll.profile);
const plain = (n) => String(n || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, '');
// Two temples share a name (Dainichi-ji, 4 and 13): a day is matched to the nearer.
const named = (item) => shikokuScroll.sites.filter((x) => plain(x.name) === plain(item.stageName));
const matched = shikokuItems.map((item, i) => ({ item, km: kms[i] })).filter((p) => p.km !== null && named(p.item).length);
const far = matched.filter((p) => Math.min.apply(null, named(p.item).map((x) => Math.abs(p.km - x.km))) > 1.5);
ok(matched.length >= 50, 'most Shikoku days are at a named temple (' + matched.length + ')');
ok(far.length === 0, 'and each stands within 1.5 km of its own temple' + (far.length ? ' — not: ' + far.slice(0, 4).map((p) => p.item.date + ' ' + p.item.stageName).join(', ') : ''));
const onRoad = kms.filter((k) => k !== null);
ok(onRoad.every((k, i) => i === 0 || k <= onRoad[i - 1] + 2), 'down the page the kilometers fall, by at most the 2 km a day may step back');

console.log('\n=== heightScale ===\n');
const h = R.heightScale(hill);
eq([0, 1, 2].map(h), [0, 0.5, 1], 'the lowest ground is 0, the highest 1');
eq(R.heightScale([]), null, 'no profile, no heights');
eq(R.heightScale(road(3))(1), 0, 'level ground is all 0');

console.log('\n=== kmAtY ===\n');
const anchors = [{ y: 0, km: 30 }, { y: 100, km: 20 }, { y: 200, km: null }, { y: 300, km: 5 }];
eq([-10, 0, 50, 100, 150, 250, 400].map((y) => R.kmAtY(anchors, y)), [30, 30, 25, 20, null, null, 5],
  'between two days on the road, in proportion; beside a day off it, none');
eq(R.kmAtY([], 5), null, 'no days, no km');

console.log('\n=== strokePoints ===\n');
const rampH = R.heightScale(road(37, (i) => i * 10));
const ramp = R.strokePoints([{ y: 0, km: 36 }, { y: 360, km: 0 }], rampH, 72, 0, 360, 5);
const xAt = (pts, y) => pts.find((p) => p[1] === y)[0];
eq(ramp.length, 73, 'a point every 5 px from the newest day to the oldest');
near(xAt(ramp, 100), 16, 0.05, 'high ground swings the brush out');
near(xAt(ramp, 260), -16, 0.05, 'and low ground swings it back');
const calm = R.strokePoints([{ y: 0, km: null }, { y: 400, km: null }], rampH, 72, 0, 400, 5);
ok(calm.every((p) => Math.abs(p[0]) <= 72 * 0.12 + 0.05), 'off the road, a calm wave');
ok(R.strokePoints([{ y: 0, km: 3 }, { y: 200, km: 1 }], null, 72, 0, 200, 5).every((p) => Math.abs(p[0]) <= 8.7), 'and with no profile at all');
const onto = R.strokePoints([{ y: 0, km: null }, { y: 200, km: 36 }, { y: 400, km: 26 }], rampH, 72, 0, 400, 5);
const jumps = onto.slice(1).map((p, i) => Math.abs(p[0] - onto[i][0]));
ok(Math.max.apply(null, jumps) <= 2.2, 'stepping onto the road is a gentle bend, never steeper than 1 in 2 (' + Math.max.apply(null, jumps).toFixed(1) + ' px at most)');

console.log('\n=== sitesAlong ===\n');
const days = [{ y: 0, km: 30 }, { y: 300, km: 10 }, { y: 600, km: null }, { y: 900, km: 2 }];
const sites = [31, 29.8, 20, 12, 5, 2.5].map((km) => ({ km, name: 'k' + km }));
eq(R.sitesAlong(sites, days, 26).map((p) => [p.site.km, p.y]), [[20, 150], [12, 270]],
  'between two days on the road at their place; never ahead of the duck, at a day\'s own stop, or beside a day off the road');
eq(R.sitesAlong([6, 5.9, 5.8].map((km) => ({ km })), [{ y: 0, km: 10 }, { y: 200, km: 0 }], 26).map((p) => p.y), [63, 100, 137],
  'crowded places share their stretch evenly, in order');
eq(R.sitesAlong(sites, [{ y: 0, km: 30 }, { y: 200, km: 30 }], 26), [], 'a rest walks no road');

console.log('\n=== regionsAlong ===\n');
const regions = [[0, '阿波'], [100, '土佐']];
const walked = [{ y: 0, km: 150 }, { y: 100, km: 120 }, { y: 200, km: 90 }, { y: 300, km: null }, { y: 400, km: 10 }];
eq(R.regionsAlong(regions, walked, '熊野古道'), [
  { text: '土佐', top: 0, bottom: 100 }, { text: '阿波', top: 200, bottom: 200 },
  { text: '熊野古道', top: 300, bottom: 300 }, { text: '阿波', top: 400, bottom: 400 }],
  'each stretch named by its ground; off the road, by the pilgrimage');
eq(R.regionsAlong(regions, walked, '四国八十八箇所').map((r) => r.text), ['土佐', '阿波', '阿波'], 'a name too long to stand beside its stretch is left out');
eq(R.regionsAlong([], walked, null), [], 'a road with no regions names nothing');

console.log('\n=== beads ===\n');
eq([1, 3, 12, 13, 40, 108, 132].map((n) => { const b = R.beads(n); return [b.count, b.per, b.r]; }),
  [[1, 1, 2.6], [3, 1, 2.6], [12, 1, 2.6], [13, 1, 1.8], [40, 1, 1.8], [108, 1, 1.1], [66, 2, 1.1]],
  'a bead a day, up to a mala\'s 108; a longer rest gives each bead two days');

console.log('\n=== moonPath ===\n');
eq(R.moonPath(0.5, 9, 9, 7), 'M9 2A7 7 0 0 0 9 16A7.00 7 0 0 0 9 2Z', 'full: the whole disc');
eq(R.moonPath(0.25, 9, 9, 7), 'M9 2A7 7 0 0 1 9 16A0.00 7 0 0 0 9 2Z', 'first quarter: the right half');
eq(R.moonPath(0.1, 9, 9, 7), 'M9 2A7 7 0 0 1 9 16A5.66 7 0 0 0 9 2Z', 'a waxing crescent: lit on the right');

console.log('\n=== words ===\n');
eq(R.dateSpan('2026-12-09', '2026-12-16'), 'December 9 – 16, 2026', 'one month');
eq(R.dateSpan('2026-04-22', '2026-12-08'), 'April 22 – December 8, 2026', 'one year');
eq(R.dateSpan('2026-12-09', '2027-02-05'), 'December 9, 2026 – February 5, 2027', 'two years');
eq(R.colophonLines({ name: 'Kumano Kodō', nameJa: '熊野古道', startedAt: '2026-12-09', restedAt: '2026-12-16', lastDate: '2026-12-16', km: 36 }),
  ['熊野古道 · Kumano Kodō', 'December 9 – 16, 2026', '36 km · 8 days on the road'], 'Kumano\'s colophon');
eq(R.colophonLines({ name: 'Shikoku Henro', startedAt: '2026-04-22', restedAt: '2026-07-29', lastDate: '2026-12-08', km: 1200 }),
  ['Shikoku Henro', 'April 22 – December 8, 2026', '1200 km · 99 days on the road · 132 days at rest'], 'Shikoku\'s, with its rest');

console.log('\n=== the almanac ===\n');
const ics = fs.readFileSync(path.join(__dirname, '../scripts/fixtures/walk/almanac-kumano-resting.ics'), 'utf8');
const events = R.parseAlmanac(ics);
eq(events.map((x) => [x.uid.split('-')[0], x.start, x.end]), [['rest', '2026-12-16', '2027-02-06'], ['departure', '2027-02-06', '2027-02-07']], 'its two events, with their dates');
eq(R.departureDate(events), '2027-02-06', 'the day the duck may set out');
eq(R.departureDate(R.parseAlmanac('BEGIN:VCALENDAR\r\nEND:VCALENDAR\r\n')), null, 'an almanac with no departure has none');
eq(R.parseAlmanac('not a calendar'), [], 'nonsense is no events');
eq(R.longDate('2027-02-06'), 'February 6, 2027', 'a date as written');

console.log('\n=== moons to the departure ===\n');
const base = Date.parse('2026-12-16T12:00:00Z');
const phase = (date) => ((0.25 + (date - base) / 86400000 / 29.53) % 1 + 1) % 1;
const quarters = R.quarterMoons(base, Date.parse('2027-02-06T12:00:00Z'), phase);
ok(quarters.length >= 6 && quarters.length <= 8, 'a moon for each quarter between now and the departure (' + quarters.length + ')');
eq(quarters[quarters.length - 1].toISOString().slice(0, 10), '2027-02-06', 'ending on the departure');

{
console.log('\n=== brushWidths, ribbonPath ===\n');
const straight = Array.from({ length: 41 }, (_, i) => [100, i * 6]);
const flat = R.brushWidths(straight, [0, 240], () => false, false);
ok(flat[0] > flat[20] * 1.6, 'ink pools where a day begins: ' + flat[0].toFixed(2) + ' vs ' + flat[20].toFixed(2));
const climb = Array.from({ length: 41 }, (_, i) => [100 + i * 3, i * 6]);
const climbW = R.brushWidths(climb, [0, 240], () => false, false);
ok(climbW[20] > flat[20] * 1.5, 'and swells where the road climbs: ' + climbW[20].toFixed(2));
const off = R.brushWidths(straight, [0, 240], () => true, false);
ok(Math.abs(off[20] / flat[20] - 0.72) < 1e-9, 'off the track it runs lighter');
const narrowW = R.brushWidths(straight, [0, 240], () => false, true);
ok(Math.abs(narrowW[20] / flat[20] - 0.82) < 1e-9, 'and thinner on a phone');
eq(R.brushWidths([], [0], () => false, false), [], 'no points, no widths');
const rib = R.ribbonPath([[100, 0], [100, 10], [100, 20]], [10, 10, 10]);
ok(/^M/.test(rib) && /Z$/.test(rib), 'the ribbon is one closed shape');
eq(rib.match(/-?\d+\.\d/g).length, 12, 'both edges, three points each');
ok(rib.includes('95.0 10.0') && rib.includes('105.0 10.0'), 'half the width either side of the line');

console.log('\n=== regionTint ===\n');
ok(R.regionTint('阿波') === R.regionTint('阿波'), 'a region keeps its tint');
eq(R.regionTint(null), null, 'no region, no wash');
const walked = ['阿波', '土佐', '伊予', '讃岐'].map(R.regionTint);
ok(walked.every((t, i) => i === 0 || t !== walked[i - 1]), 'each province of Shikoku washes differently from the one before: ' + walked.join(' / '));
const kumano = ['中辺路', '小辺路', '大辺路', '伊勢路'].map(R.regionTint);
ok(new Set(kumano).size === 4, 'and each road of Kumano from the others');
ok(/^\d+, \d+, \d+$/.test(R.regionTint('Camino Francés')), 'an unknown name still gets a tint');
ok(['constructor', 'toString', '__proto__'].every((n) => /^\d+, \d+, \d+$/.test(R.regionTint(n))), 'a name the table does not hold, even one every object answers to, gets a tint of its own (review)');
}

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) { console.log('\nFailures:\n  ' + failures.join('\n  ')); process.exit(1); }
