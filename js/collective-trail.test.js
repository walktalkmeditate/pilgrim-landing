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
   - Earth, Moon and Sun keep their distances true;
   - since your last visit: how far, between which places, which stretch;
   - tomorrow's road in a sentence;
   - the sun at the lantern's place, its clock, and the line for its light;
   - the streak's days in their photographed skies, and the turnings on it.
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

console.log('\n=== since you were last here ===\n');

var NOW = Date.UTC(2026, 11, 17, 15, 0);
var first = T.visitStep(null, 1253.8, NOW);
ok(first.baseline === null && first.next.km === 1253.8 && first.next.at === NOW, 'a first visit has nothing to measure from, and is remembered');
var back = T.visitStep({ km: 1169.8, at: NOW - 4 * 864e5 }, 1253.8, NOW);
ok(back.baseline.km === 1169.8 && back.next.prevKm === 1169.8 && back.next.km === 1253.8, 'coming back days later measures from the last visit');
var reload = T.visitStep(back.next, 1254.1, NOW + 10 * 60000);
ok(reload.baseline.km === 1169.8 && reload.next.at === NOW + 10 * 60000, 'a reload within half an hour keeps the same line, and the visit goes on');
ok(T.visitStep({ km: 1250, at: NOW - 60000 }, 1253.8, NOW).baseline === null, 'a reload on a first visit still has nothing to measure from');
ok(T.visitStep({ km: NaN, at: NOW }, 1253.8, NOW).baseline === null && T.visitStep({ km: -3, at: NOW - 864e6 }, 1, NOW).baseline === null,
  'what cannot have been stored is read as a first visit');

eq(T.whenAgo(NOW - 3600000, NOW, 'UTC'), 'earlier today', 'an hour ago, the same day');
eq(T.whenAgo(NOW - 864e5, NOW, 'UTC'), 'yesterday', 'the day before');
eq(T.whenAgo(NOW - 4 * 864e5, NOW, 'UTC'), 'four days ago', 'four days, in words');
eq(T.whenAgo(NOW - 12 * 864e5, NOW, 'UTC'), '12 days ago', 'twelve, in figures');
eq(T.whenAgo(Date.UTC(2026, 11, 16, 23, 30), Date.UTC(2026, 11, 17, 0, 30), 'UTC'), 'yesterday', 'by the calendar, not the hours');

var sinceOlav = T.since(olav, olavKm, { km: 1169.8, at: NOW - 4 * 864e5 }, 1253.8, NOW, 'UTC', false);
eq(sinceOlav.text, "Since you were here four days ago, we've walked 84 km, from Hæverstølen to Heggen. Come back, and that stretch will have dried to gold.", 'how far, from where to where, and that its lacquer is still wet');
var from = T.place(olav, olavKm, 1169.8);
ok(sinceOlav.spans.length === 1 && sinceOlav.spans[0][0] === from.arc && sinceOlav.spans[0][1] === today.arc, 'one stretch of the drawn road, from then to now');
eq(sinceOlav.dried.length, 0, 'a first return has nothing dried yet');
var wrap = T.since(olav, olavKm, { km: 600, at: NOW - 864e5 }, 700, NOW, 'UTC', false);
ok(wrap.spans.length === 2 && wrap.spans[0][1] === T.place(olav, olavKm, 600).length && wrap.spans[1][0] === 0, 'across the end of a pass: to the end, then from the start');
ok(/more than the whole road\. Come back/.test(T.since(olav, olavKm, { km: 0, at: NOW - 864e5 }, 700, NOW, 'UTC', false).text), 'more than a whole road, said so');

console.log('\n=== last time\'s stretch, dried to gold ===\n');

var v1 = T.visitStep(null, 1000, NOW - 9 * 864e5);
var v2 = T.visitStep(v1.next, 1100, NOW - 4 * 864e5);
ok(v2.baseline.km === 1000 && v2.baseline.before === null, 'the first return has no stretch before it');
var v3 = T.visitStep(v2.next, 1253.8, NOW);
ok(v3.baseline.km === 1100 && v3.baseline.before === 1000, 'the next return remembers the stretch the last one saw');
var v3r = T.visitStep(v3.next, 1254, NOW + 10 * 60000);
ok(v3r.baseline.km === 1100 && v3r.baseline.before === 1000, 'and a reload within the visit keeps it');
var v4 = T.visitStep(v3r.next, 1300, NOW + 2 * 864e5);
ok(v4.baseline.km === 1254 && v4.baseline.before === 1100, 'the visit after dries what that visit saw, to where it last measured');
ok(T.visitStep({ km: 1254, at: NOW - 864e5, prevKm: null, prevAt: null }, 1300, NOW).baseline.before === null &&
  T.visitStep({ km: 1254, at: NOW - 60000, prevKm: 1100, prevAt: NOW - 864e5 }, 1300, NOW).baseline.before === null,
  'a visit stored before stretches dried has none, and nulls are not numbers');
ok(T.visitStep({ km: 1254, at: NOW - 864e5, prevKm: 1300, prevAt: NOW - 2 * 864e5 }, 1310, NOW).baseline.before === null,
  'a stretch that runs backward was never walked');

var both = T.since(olav, olavKm, { km: 1169.8, at: NOW - 4 * 864e5, before: 1100 }, 1253.8, NOW, 'UTC', false);
eq(both.text, "Since you were here four days ago, we've walked 84 km, from Hæverstølen to Heggen. Last time's stretch has dried to gold.", 'with one dried, it says so');
var dried0 = T.place(olav, olavKm, 1100);
ok(both.dried.length >= 1 && both.dried[0][0] === dried0.arc && both.dried[both.dried.length - 1][1] === from.arc, 'last time\'s stretch, ending where this one begins');
ok(both.spans.length === 1 && both.spans[0][0] === from.arc, 'and this one is the same as without it');
eq(T.since(olav, olavKm, { km: 1169.8, at: NOW - 864e5, before: 1169.6 }, 1253.8, NOW, 'UTC', false).dried.length, 0, 'under half a km last time, nothing dried');
var past = T.since(olav, olavKm, { km: 1253.8 - olavKm - 1, at: NOW - 864e5, before: 1253.8 - olavKm - 90 }, 1253.8, NOW, 'UTC', false);
ok(past.spans.length === 1 && past.spans[0][0] === 0 && past.dried.length === 0 && /Come back/.test(past.text), 'when this stretch covers the whole road, nothing dried shows beneath it');
var far = T.since(null, 384400, { km: 1169.8, at: NOW - 864e5, before: 1100 }, 1253.8, NOW, 'UTC', false);
ok(far.text === "Since you were here yesterday, we've walked 84 km." && far.dried.length === 0, 'toward a horizon there is no road to lacquer');

var line = [[0, 0], [100, 0], [100, 50]];
var dust = T.dustAlong(line, 10, 40);
ok(dust.length === 15 && dust.every(function (p) { return p[0] >= -3 && p[0] <= 103 && p[1] >= -3 && p[1] <= 53; }), 'gold dust every 10 along 150, on the line  (' + dust.length + ')');
eq(JSON.stringify(T.dustAlong(line, 10, 40)), JSON.stringify(dust), 'in the same places every time');
eq(T.dustAlong(line, 1, 40).length, 40, 'never more than asked');
eq(T.dustAlong([[0, 0], [0, 0]], 10, 40).length, 0, 'none on a stretch with no length');
ok(T.since(olav, olavKm, { km: 1253.5, at: NOW - 864e5 }, 1253.8, NOW, 'UTC', false) === null, 'under half a km, nothing said');
eq(T.since(null, 384400, { km: 1169.8, at: NOW - 864e5 }, 1253.8, NOW, 'UTC', true).text, "Since you were here yesterday, we've walked 52 mi.", 'toward a horizon, no places; in miles when asked');
ok(/from Temple \d+ to Temple 19\. Come back/.test(T.since(shikoku, shikokuKm, { km: 1200, at: NOW - 864e5 }, 1253.8, NOW, 'UTC', false).text), 'on Shikoku, by its temples');

console.log('\n=== tomorrow ===\n');

eq(T.tomorrowLine(route('kumano-kodo'), route('st-olav-ways')), 'Tomorrow, the Kumano Kodō.', 'a road');
eq(T.tomorrowLine(route('st-olav-ways'), route('kumano-kodo')), "Tomorrow, St. Olav's Way.", "a name that is someone's takes no article");
eq(T.tomorrowLine(route('to-the-moon'), route('kumano-kodo')), 'Tomorrow, toward the Moon.', 'toward a horizon');
eq(T.tomorrowLine(route('around-earth'), route('kumano-kodo')), 'Tomorrow, around the Earth.', 'or around it');
eq(T.tomorrowLine(route('kumano-kodo'), route('kumano-kodo')), 'Tomorrow, this road again.', 'the same road two days running');

console.log('\n=== the sky over the lantern ===\n');

var where0 = T.lanternWhere(olav, zero);
ok(where0.lat === olav.stages[0].lat && where0.lon === olav.stages[0].lon && where0.tz === 'Europe/Oslo', 'at the start, the first stage\'s place and clock');
var end = T.place(olav, olavKm, olavKm - 1e-9);
var whereEnd = T.lanternWhere(olav, end);
ok(Math.abs(whereEnd.lat - olav.end.lat) < 0.01 && Math.abs(whereEnd.lon - olav.end.lon) < 0.01, 'at the end, the road\'s end');
eq(T.lanternWhere(roads['camino-portugues'], T.place(roads['camino-portugues'], 243, 5)).tz, 'Europe/Lisbon', 'in Portugal, Lisbon\'s clock');
eq(T.lanternWhere(roads['camino-portugues'], T.place(roads['camino-portugues'], 243, 240)).tz, 'Europe/Madrid', 'over the border, Madrid\'s');

var noon = -90;
for (var m = 0; m < 240; m++) noon = Math.max(noon, T.sunAltitude(Date.UTC(2026, 5, 21, 10, 0) + m * 60000, 51.4769, 0));
ok(Math.abs(noon - 61.96) < 0.1, 'the sun at Greenwich, midsummer noon  (' + noon.toFixed(2) + '°, 61.96° expected)');
var north = -90;
for (var n = 0; n < 1440; n++) north = Math.max(north, T.sunAltitude(Date.UTC(2026, 11, 21) + n * 60000, 63.43, 10.40));
ok(Math.abs(north - 3.13) < 0.2, 'and at Nidaros, midwinter noon, barely up  (' + north.toFixed(2) + '°)');

var greenwich = { lat: 51.4769, lon: 0, tz: 'Europe/London' };
eq(T.sky(greenwich, Date.UTC(2026, 5, 21, 12, 2), 'Waxing Crescent').text, 'It is 1:02 p.m. there, the sun 62° up.', 'day: the hour and how high');
eq(T.sky(greenwich, Date.UTC(2026, 11, 17, 23, 0), 'Waxing Crescent').text, 'It is 11:00 p.m. there, and dark; the moon is a waxing crescent.', 'night: what the moon is, never that it is up');
eq(T.sky(greenwich, Date.UTC(2026, 11, 17, 23, 0), 'Full Moon').text, 'It is 11:00 p.m. there, and dark; the moon is full.', 'a full moon');
eq(T.sky(greenwich, Date.UTC(2026, 11, 17, 23, 0), 'New Moon').text, 'It is 11:00 p.m. there, and dark; there is no moon.', 'and none');
eq(['First Quarter', 'Waxing Gibbous', 'Waning Gibbous', 'Last Quarter', 'Waning Crescent'].map(function (name) {
  return T.sky(greenwich, Date.UTC(2026, 11, 17, 23, 0), name).text.replace(/^.*; /, '');
}).join(' | '), 'the moon is at first quarter. | the moon is waxing gibbous. | the moon is waning gibbous. | the moon is at last quarter. | the moon is a waning crescent.',
  'every phase, said as it is said');
var dawn = T.sky(greenwich, Date.UTC(2026, 11, 17, 7, 40), 'New Moon');
ok(dawn.state === 'twilight' && dawn.rising && /lightening before sunrise\.$/.test(dawn.text), 'before sunrise, lightening  (' + dawn.alt.toFixed(1) + '°)');
var dusk = T.sky(greenwich, Date.UTC(2026, 11, 17, 16, 15), 'New Moon');
ok(dusk.state === 'twilight' && !dusk.rising && /light going after sunset\.$/.test(dusk.text), 'after sunset, the light going  (' + dusk.alt.toFixed(1) + '°)');

console.log('\n=== the sky band ===\n');

var skyDays = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets', 'sunpath', 'sky-days.json'), 'utf8')).days;
var band = T.bandDays(270, '2026-12-17', skyDays);
eq(band.length, 270, 'a day for each day of the streak');
ok(band[0].date === '2026-03-23' && band[269].date === '2026-12-17', 'ending on the last day walked  (' + band[0].date + ' to ' + band[269].date + ')');
var began = skyDays[0][0];
ok(band.every(function (d) { return d.date < began ? d.state === 'before' && !d.color : true; }), 'before the photos began, plain  (' + began + ')');
var photo = band.filter(function (d) { return d.state === 'photo'; });
ok(photo.length > 200 && photo.every(function (d) {
  var s = skyDays.filter(function (x) { return x[0] === d.date; })[0];
  return s && s[1] === d.color && s[2] === d.time;
}), 'each photographed day in its own colour, at its own time  (' + photo.length + ' days)');
var gap = T.bandDays(3, '2026-05-06', [['2026-05-04', '#123456', '07:00'], ['2026-05-06', '#654321', '08:00']]);
eq(gap.map(function (d) { return d.state; }).join(), 'photo,none,photo', 'a day without a photo, plain, and said to be');

eq(T.bandReadout(gap[0]), '4 May · the sky at 07:00', 'the readout: the day and the photo\'s time');
eq(T.bandReadout(gap[1]), '5 May · no photograph this day', 'or that there was none');
eq(T.bandReadout(T.bandDays(1, '2026-04-01', skyDays)[0]), '1 April · before the daily sky photos began', 'or that the photos had not begun');

var marks = T.bandTurnings(band, '2026-12-17');
eq(marks.inBand.map(function (m) { return m.slug + '@' + m.i; }).join(' '), '2026-summer-solstice@90 2026-autumn-equinox@184', 'the turnings in the band, at their days');
ok(marks.next.slug === '2026-winter-solstice' && marks.next.inDays === 4 && marks.next.href === '/sunpath/2026-winter-solstice/', 'and the next, four days off, with its page');
eq(marks.next.name, 'winter solstice', 'named in words');

var pages = fs.readdirSync(path.join(ROOT, 'sunpath')).filter(function (d) { return /^\d{4}-/.test(d); }).sort();
var listed = T.TURNINGS.map(function (t) { return t[1]; }).sort();
ok(JSON.stringify(pages) === JSON.stringify(listed), 'every turning page is in the list, and nothing else  (' + pages.length + ' pages)');
ok(T.TURNINGS.every(function (t) {
  var d = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets', 'sunpath', 'turnings', t[1] + '.json'), 'utf8'));
  return d.instantUTC.slice(0, 10) === t[0];
}), 'each at the UTC date of its instant');

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) {
  console.log('\nFailures:');
  failures.forEach(function (f) { console.log('  - ' + f); });
  process.exit(1);
}
