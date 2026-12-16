/* =============================================
   /walk — the scroll's pure core

   Run via:  node js/walk-scroll-core.test.js
   ============================================= */
const S = require('./walk-scroll-core.js');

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
eq(S.kmOnRoad([0.0905, 0.001], straight, 0), 10, 'a place on the road is found at its km');
eq(S.kmOnRoad([0.09, 0.05], straight, 0), null, 'a place 5 km off the road is not on it');
eq(S.kmOnRoad(null, straight, 0), null, 'no coordinates, no place');
eq(S.kmOnRoad([0.09, 0], [], 0), null, 'no road, no place');
// Out 20 km east, then back west 0.5 km to the north: the road passes the same spot twice.
const loop = road(21).concat(Array.from({ length: 20 }, (_, i) => [21 + i, 100, (19 - i) * 0.009, 0.0045]));
eq(S.kmOnRoad([0.045, 0.002], loop, 0), 5, 'on the way out, the first pass');
eq(S.kmOnRoad([0.045, 0.002], loop, 18), 35, 'on the way back, the pass after the last day');
// East to km 6, then back west 1.2 km to the north: the road passes 1.2 km
// below the temple at km 3, and reaches it at km 9.
const side = road(7).concat([7, 8, 9, 10, 11].map((k) => [k, 100, (12 - k) * 0.009, 0.0108]));
eq(S.kmOnRoad([0.027, 0.0108], side, 0), 9, 'a pass within 1.5 km does not beat a real arrival further on');

console.log('\n=== elevationAt ===\n');
const hill = road(5, (i) => [0, 100, 200, 100, 0][i]);
eq([0, 1, 2, 4].map((k) => S.elevationAt(hill, k)), [0, 100, 200, 0], 'exact at every sample');
ok(S.elevationAt(hill, 1.5) > 150 && S.elevationAt(hill, 1.5) < 200, 'curved between samples, rising to the top');
eq([S.elevationAt(hill, -3), S.elevationAt(hill, 99)], [0, 0], 'clamped at both ends');

console.log('\n=== small pieces ===\n');
eq([320, 1280, 1440].map(S.columnWidth), [230, 300, 300], 'a column is 230–300 px');
eq(S.columnWidth(1000), 260, 'a quarter of the width between');
eq([1, 2, 8, 130].map(S.holdScreens), [1, 2, 4, 6], 'a rest of n days holds 1 + log2 n screens, at most 6');
eq([[10, 0], [10, 0.55], [10, 1], [130, 0.999]].map(([n, f]) => S.restIndex(n, f)), [0, 5, 9, 129], 'the line a rest shows as it is read');

console.log('\n=== layout ===\n');
const day = (date, coords, kind, extra) => Object.assign({ date, coords, kind: kind || 'offering', stageName: date, paragraphs: [date], weather: 'clear, 5°C' }, extra);
const kumano = road(37, (i) => 100 + 20 * Math.sin(i / 3));
const items = [
  day('2026-12-09', [0, 0], 'threshold'),
  day('2026-12-10', [0, 0], 'offering', { weather: 'light rain, 14°C' }),
  day('2026-12-11', [0.0324, 0]),
  day('2026-12-12', [0.1134, 0], 'meditation'),
  day('2026-12-13', [0.2565, 0], 'offering', { weather: 'light rain, 10°C' }),
  day('2026-12-14', [0.324, 0], 'meditation'),
  day('2026-12-15', [0.9, 0.3], 'meditation'),
  day('2026-12-16', [0.9, 0.31], 'threshold'),
];
const lay = S.layout({ items, profile: kumano, km: 36, W: 1280, H: 720, finished: true });
eq(lay.colW, 300, 'a laptop column');
eq(lay.days.map((p) => p.onRoad), [true, true, true, true, true, true, false, false], 'six days on the road, two off it');
ok(lay.days.every((p, i) => i === 0 || p.d >= lay.days[i - 1].d + lay.colW), 'columns never overlap: each at least a column after the last');
eq(S.kmAt(lay, lay.days[1].at), S.kmAt(lay, lay.days[0].at), 'two days at one place are written a column apart over that one place');
near(lay.ppk, 300 * 1.05 / 9, 1e-9, 'a typical day of walking spans one column (the days snap to whole-km samples: 0, 4, 13, 28, 36; median gap 9)');
ok(lay.days[6].at > lay.trackEnd && lay.days[7].at > lay.days[6].at, 'off the road, the days continue past the end of the track');
eq(lay.today, lay.days[7].at, 'today is the last day\'s place');
ok(lay.colophon > lay.days[7].d && lay.blank.from > lay.colophon && lay.paperW >= lay.blank.to, 'a finished scroll ends in its colophon, then blank paper');
ok(lay.paperW >= 3 * 1280, 'the paper is at least three screens long');
eq(lay.stretches.filter((w) => w.condition === 'rain').length, 2, 'both rainy days are painted as rain, the one that stayed at Takijiri over its own stretch of ground');
eq(lay.holds, [], 'no long rest, no hold');

const walking = S.layout({ items: items.slice(0, 3), profile: kumano, km: 36, W: 1280, H: 720, finished: false });
eq([walking.colophon, walking.blank], [null, null], 'a road still being walked has no colophon');
ok(walking.paperW > walking.trackEnd, 'and its paper runs past the end of the road');

const flat = S.layout({ items, profile: [], km: 0, W: 390, H: 844, finished: true });
eq(flat.colW, 230, 'a phone column');
eq(flat.days.map((p) => p.onRoad), Array(8).fill(false), 'with no profile every day is off the road');
ok(flat.days.every((p, i) => i === 0 || p.at > flat.days[i - 1].at), 'and they still read in order');
ok(flat.days[0].at >= flat.pre, 'after the preface');

const rest = { kind: 'stillness', date: '2026-11-28', coords: [0.9, 0.31], stageName: 'Okunoin', lines: Array.from({ length: 130 }, (_, i) => ({ text: 'line ' + i, date: '2026-07-' + (i % 28 + 1) })) };
const held = S.layout({ items: items.concat([rest]), profile: kumano, km: 36, W: 1280, H: 720, finished: true });
eq(held.holds.length, 1, 'a long rest holds the paper');
eq(held.holds[0].px, 6 * 720, 'for six screens at most');
eq(held.holds[0].item, rest, 'holding the rest');

console.log('\n=== heightAt ===\n');
ok([0, lay.pre / 2, lay.pre, lay.trackEnd, lay.paperW].every((d) => S.heightAt(lay, d) >= 0 && S.heightAt(lay, d) <= 1), 'between 0 and 1 everywhere');
eq(S.heightAt(lay, 10), S.heightAt(lay, lay.pre), 'the preface is level with the road\'s start');
ok(S.heightAt(lay, lay.paperW) < 0.1, 'after the road the ground settles low');
ok(S.heightAt(flat, 100) > 0 && S.heightAt(flat, 100) < 0.2, 'a flat road is low and gentle');

console.log('\n=== scrollMap ===\n');
const toy = { W: 1000, paperW: 3000, holds: [{ pan: 500, px: 800, item: 'R' }] };
const map = S.scrollMap(toy);
eq([map.span, map.total], [2000, 2800], 'the pan, plus the hold');
eq(map.holds, [{ start: 500, end: 1300, item: 'R' }], 'the hold\'s place in the page scroll');
eq(map.at(0), { pan: 0, hold: null }, 'starts at the right edge');
eq(map.at(500), { pan: 500, hold: null }, 'pans to the rest');
eq(map.at(900), { pan: 500, hold: { item: 'R', frac: 0.5 } }, 'then holds still while the scroll goes on');
eq(map.at(1400), { pan: 600, hold: null }, 'then pans on');
eq(map.at(99999), { pan: 2000, hold: null }, 'and stops at the end');

console.log('\n=== duckState ===\n');
const toyLay = { W: 1000, colW: 300, today: 2000, days: [{ item: { kind: 'meditation' }, at: 900 }, { item: { kind: 'offering' }, at: 1400 }] };
eq(S.duckState(toyLay, 0, null), { d: 500, still: false }, 'walks at the middle of the screen');
eq(S.duckState(toyLay, 400, null), { d: 900, still: true }, 'sits at a meditation');
eq(S.duckState(toyLay, 900, null), { d: 1400, still: false }, 'walks past an offering');
eq(S.duckState(toyLay, 1800, null), { d: 2000, still: true }, 'stops at today');
eq(S.duckState(toyLay, 200, { item: 'R', frac: 0.3 }).still, true, 'sits through a rest');

console.log('\n=== words ===\n');
eq(S.dateSpan('2026-12-09', '2026-12-16'), 'December 9 – 16, 2026', 'one month');
eq(S.dateSpan('2026-04-22', '2026-12-08'), 'April 22 – December 8, 2026', 'one year');
eq(S.dateSpan('2026-12-09', '2027-02-05'), 'December 9, 2026 – February 5, 2027', 'two years');
eq(S.dateSpan('2026-12-09', '2026-12-09'), 'December 9, 2026', 'one day');
eq(S.colophonLines({ name: 'Kumano Kodō', nameJa: '熊野古道', startedAt: '2026-12-09', restedAt: '2026-12-16', lastDate: '2026-12-16', km: 36 }),
  ['熊野古道 · Kumano Kodō', 'December 9 – 16, 2026', '36 km · 8 days on the road'], 'Kumano\'s colophon');
eq(S.colophonLines({ name: 'Shikoku Henro', startedAt: '2026-04-22', restedAt: '2026-07-29', lastDate: '2026-12-08', km: 1200 }),
  ['Shikoku Henro', 'April 22 – December 8, 2026', '1200 km · 99 days on the road · 132 days at rest'], 'Shikoku\'s, with its rest');
eq(S.prefaceLine('Kumano Kodō', { date: '2026-12-09', stageName: 'Takijiri-oji' }), 'Kumano Kodō · set out December 9, 2026, from Takijiri-oji.', 'the preface');
eq(S.prefaceLine('Kumano Kodō', undefined), 'Kumano Kodō.', 'a preface with no days yet');

console.log('\n=== moonsToDark ===\n');
const base = Date.parse('2026-12-16T12:00:00Z');
const synthetic = (date) => ((0.5 + (date - base) / 86400000 / 29.53) % 1 + 1) % 1;
const moons = S.moonsToDark(base, synthetic, 3);
eq(moons.map((d) => (d - base) / 86400000), [3, 6, 9, 12], 'every third night until the dark moon');

console.log('\n=== spread ===\n');
eq(S.spread([0, 0], 10, -100), [-5, 5], 'two days at one place spread both ways around it');
eq(S.spread([0, 0], 10, 0), [0, 10], 'but never before the start');
eq(S.spread([0, 50, 100], 10, 0), [0, 50, 100], 'days far enough apart sit at their places');
eq(S.spread([0, 4, 8, 100], 10, -100), [-6, 4, 14, 100], 'a crowd centers on its places, the rest stay put');
const crowd = lay.days.slice(0, 6).map((p) => Math.abs(p.d - p.at));
ok(Math.max.apply(null, crowd) < 320, 'Kumano\'s crowded first days stay within about a column of their places (pushing alone moved one 460 px)');

console.log('\n=== the road ahead ===\n');
const longRoad = road(1001);
const early = S.layout({ items: [day('2026-04-22', [0, 0], 'threshold'), day('2026-04-23', [0.09, 0])], profile: longRoad, km: 1000, W: 1280, H: 720, finished: false });
ok(early.trackEnd > early.today + 20 * 1280, 'two days into a 1,000 km road, most of it lies ahead');
ok(early.paperW <= early.today + 1280 * 1.5 + 1280 * 0.6 + early.colW, 'the paper shows a screen and a half of it, not thirty screens of dotted road');
ok(early.paperW >= 3 * 1280, 'and is still three screens long');

console.log('\n=== words above their places (review) ===\n');
ok(lay.days.filter((p) => p.onRoad).every((p) => p.at === p.d), 'every day on the road sits directly below its words');
eq(S.kmAt(lay, lay.days[1].d), S.kmAt(lay, lay.days[0].d), 'two days at one place: the ground between their columns is that one place');
near(lay.trackEnd - lay.days[5].d, (36 - 36) * lay.ppk, 1e-9, 'the road ends at its last day\'s km');
ok(lay.days.filter((p) => p.onRoad).every((p) => Math.abs(S.dAt(lay, S.kmAt(lay, p.d)) - p.d) < 1 || S.kmAt(lay, p.d) === S.kmAt(lay, lay.days[0].d)), 'kmAt and dAt agree along the road');
ok([lay.days[2], lay.days[4]].every((p) => Math.abs(S.heightAt(lay, p.d) - (S.elevationAt(kumano, S.kmAt(lay, p.d)) - lay.minM) / (lay.maxM - lay.minM)) < 1e-9), 'the ground under a day is that day\'s height');

const fs = require('fs');
const path = require('path');
const shikokuFeed = JSON.parse(fs.readFileSync(path.join(__dirname, '../scripts/fixtures/walk/feed-resting-with-seal.json'), 'utf8'));
const shikokuScroll = JSON.parse(fs.readFileSync(path.join(__dirname, '../assets/walk/scrolls/shikoku-88.json'), 'utf8'));
const Core = require('./walk-core.js');
const shikokuItems = Core.groupRest(shikokuFeed.entries.filter((e) => e.route === 'shikoku-88')).slice().reverse();
const sh = S.layout({ items: shikokuItems, profile: shikokuScroll.profile, km: shikokuScroll.km, W: 1280, H: 720, finished: true });
const plain = (n) => String(n || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '');
// Two temples share a name (Dainichi-ji, 4 and 13): a day is matched to the nearer.
const named = (p) => shikokuScroll.sites.filter((x) => plain(x.name) === plain(p.item.stageName));
const offset = (p) => Math.min.apply(null, named(p).map((x) => Math.abs(S.kmAt(sh, p.d) - x.km)));
const matched = sh.days.filter((p) => p.onRoad && named(p).length);
const far = matched.filter((p) => offset(p) > 1.5);
ok(matched.length >= 50, 'most Shikoku days are at a named temple (' + matched.length + ')');
ok(far.length === 0, 'and the ground under each day\'s words is its own temple (within 1.5 km)' + (far.length ? ' — not: ' + far.slice(0, 4).map((p) => p.item.date + ' ' + p.item.stageName).join(', ') : ''));

console.log('\n=== a day off the road mid-walk (review) ===\n');
const midMiss = S.layout({ items: [items[0], day('2026-12-10', [0.09, 0.05], 'offering', { weather: 'rain, 3°C' }), items[3]], profile: kumano, km: 36, W: 1280, H: 720, finished: false });
ok(midMiss.days[1].at > midMiss.days[0].at && midMiss.days[1].at < midMiss.days[2].at, 'stays between its neighbors, in order');
ok(midMiss.days[1].at < midMiss.trackEnd, 'and on the road, not past its end');
eq(midMiss.days[1].onRoad, false, 'still marked as off the road');
ok(midMiss.stretches.some((w) => w.condition === 'rain'), 'and its weather is painted');

console.log('\n=== the preface on a phone (review) ===\n');
const phone = S.layout({ items, profile: kumano, km: 36, W: 390, H: 844, finished: true });
ok(phone.days[0].d - phone.colW / 2 >= phone.preface + 20, 'the first day\'s words clear the preface');

console.log('\n=== back from pan to scroll (review) ===\n');
const toy2 = S.scrollMap({ W: 1000, paperW: 3000, holds: [{ pan: 500, px: 800, item: 'R' }] });
eq([0, 500, 600, 2000].map(toy2.scrollFor), [0, 500, 1400, 2800], 'scrollFor is at()\'s inverse, holds included');
eq(toy2.holds[0].item, 'R', 'each hold knows its rest');
eq(S.dayAt({ W: 1000, days: [{ d: 600 }, { d: 900 }, { d: 1400 }] }, 400), 1, 'the day nearest the middle of the screen');
eq(S.dayAt({ W: 1000, days: [] }, 400), -1, 'no days, no day');

console.log('\n=== the almanac ===\n');
const ics = fs.readFileSync(path.join(__dirname, '../scripts/fixtures/walk/almanac-kumano-resting.ics'), 'utf8');
const events = S.parseAlmanac(ics);
eq(events.map((x) => [x.uid.split('-')[0], x.start, x.end]), [['rest', '2026-12-16', '2027-02-06'], ['departure', '2027-02-06', '2027-02-07']], 'its two events, with their dates');
eq(S.departureDate(events), '2027-02-06', 'the day the duck may set out');
eq(S.departureDate(S.parseAlmanac('BEGIN:VCALENDAR\r\nEND:VCALENDAR\r\n')), null, 'an almanac with no departure has none');
eq(S.parseAlmanac('not a calendar'), [], 'nonsense is no events');
eq(S.parseAlmanac('BEGIN:VEVENT\r\nUID:departure-x@pilgrimapp.org\r\nSUMMARY:the duck may set out from a very long\r\n  place name\r\nDTSTART;VALUE=DATE:20270206\r\nEND:VEVENT\r\n')[0].summary, 'the duck may set out from a very long place name', 'folded lines are joined');
eq(S.longDate('2027-02-06'), 'February 6, 2027', 'a date as written on the paper');

console.log('\n=== moons to the departure ===\n');
const base2 = Date.parse('2026-12-16T12:00:00Z');
const phase2 = (date) => ((0.25 + (date - base2) / 86400000 / 29.53) % 1 + 1) % 1;
const quarters = S.quarterMoons(base2, Date.parse('2027-02-06T12:00:00Z'), phase2);
ok(quarters.length >= 6 && quarters.length <= 8, 'a moon for each quarter between now and the departure (' + quarters.length + ')');
ok(quarters.every((d, i) => i === 0 || d > quarters[i - 1]), 'in order');
eq(quarters[quarters.length - 1].toISOString().slice(0, 10), '2027-02-06', 'ending on the departure\'s dark moon');

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) { console.log('\nFailures:\n  ' + failures.join('\n  ')); process.exit(1); }
