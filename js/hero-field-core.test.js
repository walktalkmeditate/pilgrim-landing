/* =============================================
   The field — the pure core

   Run via:  node js/hero-field-core.test.js

   The hero's painting is WebGL, which node cannot run, so everything in it
   with a right answer lives in js/hero-field-core.js and is held here:

   - The sky. The moon is the page's real moon, so it must stand where
     its phase puts it — a full moon high at midnight and gone at noon, a
     young crescent low in the west after sunset. Daylight saving moves
     noon to 13:00; a zone without it keeps noon at 12:00.
   - The path. The shader draws it from pathGlsl() and the layout clears
     grass from pathX(); if the two curves drift apart the visitor sees a
     bare lane beside a path through grass. The test translates the GLSL
     back to JS and holds the two equal.
   - The palette. "begin walking" stands on the path, so the path is the
     ground its text must read against, in both themes.
   ============================================= */

'use strict';

process.env.TZ = 'America/Chicago';

const C = require('./hero-field-core.js');

let passed = 0, failed = 0;
const failures = [];

function ok(cond, label) {
  if (cond) { passed++; console.log('  ✓ ' + label); }
  else { failed++; failures.push(label); console.log('  ✗ ' + label); }
}
function near(actual, expected, tol, label) {
  ok(Math.abs(actual - expected) <= tol, label + '  (' + actual.toFixed(3) + ' vs ' + expected + ')');
}

console.log('\n=== the moon stands where its phase puts it ===\n');

// January: Chicago keeps standard time, so solar noon is 12:00.
const full = 0.5, newMoon = 0, firstQuarter = 0.25;
let sky = C.skyBodies(new Date(2027, 0, 20, 0, 0), full);
near(sky.moon.alt, 1, 0.01, 'a full moon is at the top of its arc at midnight');
near(sky.moon.x01, 0.5, 0.01, 'and due south, mid-sky');
sky = C.skyBodies(new Date(2027, 0, 20, 12, 0), full);
ok(!sky.moon.visible && sky.moon.alt < 0, 'a full moon is below the horizon at noon');
sky = C.skyBodies(new Date(2027, 0, 20, 12, 0), newMoon);
near(sky.moon.alt, 1, 0.01, 'a new moon crosses with the sun at noon');
sky = C.skyBodies(new Date(2027, 0, 20, 18, 0), firstQuarter);
near(sky.moon.alt, 1, 0.01, 'a first quarter is highest at 18:00');
sky = C.skyBodies(new Date(2027, 0, 20, 18, 30), 0.1);
ok(sky.moon.visible && sky.moon.x01 > 0.5, 'a young crescent after sunset hangs in the west (right)');
sky = C.skyBodies(new Date(2027, 0, 20, 20, 30), full);
ok(sky.moon.visible && sky.moon.x01 < 0.5, 'a full moon in the evening is rising in the east (left)');
near(C.skyBodies(new Date(2027, 0, 20), full).moon.illumination, 1, 1e-9, 'a full moon is wholly lit');
near(C.skyBodies(new Date(2027, 0, 20), newMoon).moon.illumination, 0, 1e-9, 'a new moon not at all');

console.log('\n=== the sun keeps the clock, daylight saving included ===\n');

near(C.skyBodies(new Date(2027, 0, 20, 12, 0), 0).sun.alt, 1, 0.01, 'January in Chicago: highest at 12:00');
near(C.skyBodies(new Date(2027, 6, 20, 13, 0), 0).sun.alt, 1, 0.01, 'July in Chicago, under daylight saving: highest at 13:00');
ok(C.skyBodies(new Date(2027, 0, 20, 8, 0), 0).sun.x01 < 0.5, 'the morning sun is east (left)');
ok(C.skyBodies(new Date(2027, 0, 20, 16, 0), 0).sun.x01 > 0.5, 'the afternoon sun is west (right)');
ok(!C.skyBodies(new Date(2027, 0, 20, 23, 0), 0).sun.visible, 'at 23:00 the sun is down');
ok(C.skyBodies(new Date(2027, 5, 21, 20, 0), 0).sun.visible, 'at 20:00 on midsummer it is still up');
ok(!C.skyBodies(new Date(2027, 11, 21, 18, 30), 0).sun.visible, 'at 18:30 on midwinter it has set');

process.env.TZ = 'Asia/Tokyo';
near(C.daylightSavingHours(new Date(2027, 6, 20, 13, 0)), 0, 1e-9, 'Tokyo keeps no daylight saving, so noon stays at 12:00');
process.env.TZ = 'America/Chicago';
near(C.daylightSavingHours(new Date(2027, 6, 20, 13, 0)), 1, 1e-9, 'Chicago in July runs an hour ahead');

console.log('\n=== the light the plumes catch ===\n');

const low = C.sheenFor(C.skyBodies(new Date(2027, 0, 20, 16, 50), full));
const high = C.sheenFor(C.skyBodies(new Date(2027, 0, 20, 12, 0), full));
ok(low.warm > high.warm && low.strength > high.strength, 'a low sun lights them warmer and brighter than a high one');
ok(low.rgb[2] < high.rgb[2], 'and gold — less blue');
const fullNight = C.sheenFor(C.skyBodies(new Date(2027, 0, 20, 0, 0), full));
const darkNight = C.sheenFor(C.skyBodies(new Date(2027, 0, 20, 0, 0), newMoon));
ok(fullNight.strength > darkNight.strength, 'a full moon overhead lights them more than no moon');
ok(fullNight.warm === 0, 'moonlight carries no warmth');

console.log('\n=== one path, drawn and cleared ===\n');

ok([0.5, 3, 7, 11].every(function (d) { return C.pathX(d) === 0; }),
  'the path runs straight out from under "begin walking" for eleven metres');
const offsets = [];
for (let d = 11; d <= 90; d += 0.5) offsets.push(C.pathX(d));
ok(Math.max.apply(null, offsets) > 1 && Math.min.apply(null, offsets) < -1, 'then meanders right and left');

function clampf(v, a, b) { return Math.min(Math.max(v, a), b); }
const glsl = C.pathGlsl()
  .replace(/float (pathX|pathHalf)\(float d\)\{/g, 'function $1(d){')
  .replace(/float settle/g, 'var settle')
  .replace(/(\d)\.0\b/g, '$1')
  .replace(/\bsin\(/g, 'Math.sin(')
  .replace(/\blog\(/g, 'Math.log(')
  .replace(/\bclamp\(/g, 'clampf(');
const shader = new Function('clampf', glsl + '; return { pathX: pathX, pathHalf: pathHalf };')(clampf);
let worst = 0;
for (let d = 0.2; d < 95; d += 0.37) {
  worst = Math.max(worst, Math.abs(shader.pathX(d) - C.pathX(d)), Math.abs(shader.pathHalf(d) - C.pathHalfWidth(d)));
}
ok(worst < 1e-9, 'the shader\'s path is the layout\'s path, to the millimetre and beyond  (worst ' + worst.toExponential(1) + ' m)');

console.log('\n=== the blades ===\n');

const N = 6000;
const proj = C.projection(1440, 900, 0.66);
const a = C.layoutBlades(N, proj.tanHalfX, 7);
const b = C.layoutBlades(N, proj.tanHalfX, 7);
ok(a.length === N * C.FLOATS_PER_BLADE, 'eight floats a blade');
ok(a.every(function (v, i) { return v === b[i]; }), 'the same seed grows the same field');

let inPath = 0, nearBand = 0, farToNear = true, downwind = true;
const windAngle = Math.atan2(C.WIND[1], C.WIND[0]);
const verge = [], open = [];
for (let i = 0; i < N; i++) {
  const k = i * C.FLOATS_PER_BLADE;
  const x = a[k], d = a[k + 1], h = a[k + 2];
  if (C.inPath(x, d)) inPath++;
  if (d < 7) nearBand++;
  if (i > 0 && d > a[k - C.FLOATS_PER_BLADE + 1]) farToNear = false;
  if (Math.abs(a[k + 6] - windAngle) > 1.61) downwind = false;
  const edge = C.fromPath(x, d);
  if (d < 30 && a[k + 5] === 1) {
    if (edge < 0.4) verge.push(h);
    else if (edge > 3) open.push(h);
  }
}
function mean(xs) { return xs.reduce(function (s, v) { return s + v; }, 0) / xs.length; }
ok(inPath === 0, 'no blade grows in the path  (' + inPath + ')');
ok(farToNear, 'blades are written far to near, the order they paint');
ok(nearBand / N > 0.08, 'about a tenth stand close enough to read as single strokes  (' + (100 * nearBand / N).toFixed(1) + '%)');
ok(downwind, 'every blade leans within a right angle of downwind');
ok(verge.length > 10 && mean(verge) < 0.75 * mean(open),
  'plumes on the verge are trodden low  (' + mean(verge).toFixed(2) + ' m vs ' + mean(open).toFixed(2) + ' m in the open)');

console.log('\n=== the season\'s own field ===\n');

const shapes = {};
['spring', 'summer', 'autumn', 'winter'].forEach(function (season) { shapes[season] = C.seasonField(season); });
ok(shapes.autumn.plumeShare > 0.35, 'autumn is the season of plumes  (' + shapes.autumn.plumeShare + ')');
ok(shapes.spring.plumeShare < 0.1, 'spring grass is young: almost no plumes yet');
ok(shapes.summer.plumeShare < shapes.autumn.plumeShare && shapes.summer.heightScale > 1, 'summer is lush and tall, its plumes only beginning');
ok(shapes.winter.bow > 0 && shapes.winter.snow, 'winter stalks are bowed, and the ground is snow');
ok(!shapes.autumn.snow && !shapes.spring.snow && !shapes.summer.snow, 'and only winter is');
ok(C.seasonField('nonsense').plumeShare === shapes.autumn.plumeShare, 'an unknown season paints autumn, the field as first made');

function plumeShareOf(arr) {
  let plumes = 0;
  for (let i = 0; i < arr.length / C.FLOATS_PER_BLADE; i++) plumes += arr[i * C.FLOATS_PER_BLADE + 5];
  return plumes / (arr.length / C.FLOATS_PER_BLADE);
}
const springLayout = C.layoutBlades(4000, proj.tanHalfX, 7, shapes.spring);
const autumnLayout = C.layoutBlades(4000, proj.tanHalfX, 7, shapes.autumn);
ok(Math.abs(plumeShareOf(springLayout) - shapes.spring.plumeShare) < 0.02, 'the layout grows the season\'s share of plumes  (spring ' + plumeShareOf(springLayout).toFixed(3) + ')');
ok(Math.abs(plumeShareOf(autumnLayout) - shapes.autumn.plumeShare) < 0.03, 'autumn\'s too  (' + plumeShareOf(autumnLayout).toFixed(3) + ')');
ok(C.layoutBlades(4000, proj.tanHalfX, 7).every(function (v, i) { return v === autumnLayout[i]; }), 'no shape given grows autumn\'s field, as before');

const night = C.skyBodies(new Date(2027, 6, 15, 23, 0), 0.3);
const noon = C.skyBodies(new Date(2027, 6, 15, 13, 0), 0.3);
ok(C.particlesFor('summer', night).kind === 'fireflies', 'a summer night has fireflies over the grass');
ok(C.particlesFor('summer', noon).count === 0, 'a summer noon has none — fireflies need the dark');
ok(C.particlesFor('winter', noon).kind === 'snow' && C.particlesFor('winter', night).kind === 'snow', 'winter snows by day and by night');
ok(C.particlesFor('spring', noon).kind === 'petals', 'spring petals drift on the wind');
ok(C.particlesFor('autumn', noon).count === 0 && C.particlesFor('autumn', night).count === 0, 'autumn needs nothing but its plumes');
['spring', 'summer', 'winter'].forEach(function (season) {
  const n = C.particlesFor(season, night).count;
  ok(n > 0 && n <= 320, season + ' keeps its particles few  (' + n + ')');
});

console.log('\n=== what drifts is blown, not bounced ===\n');

const TX = proj.tanHalfX;
function drift(kind, n) { return C.driftInit(kind, n, TX, 0, 5); }
function run(st, kind, n, secs, puffsAt) {
  for (let t = 0; t < secs; t += 1 / 60) C.driftStep(st, kind, n, 1 / 60, t, puffsAt ? puffsAt(t) : [], 0, TX);
}
function meanX(st, n) { let m = 0; for (let i = 0; i < n; i++) m += st.pos[i * 5]; return m / n; }

const N2 = 200;
const a1 = drift('snow', N2), a2 = drift('snow', N2);
ok(a1.pos.every(function (v, i) { return v === a2.pos[i]; }), 'the same seed lays the same snow');
let inBand = true;
for (let i = 0; i < N2; i++) {
  const y = a1.pos[i * 5 + 1], dd = a1.pos[i * 5 + 2];
  const reach = dd * TX * 1.1 + 1;
  if (y < 0 || y > 7 || Math.abs(a1.pos[i * 5]) > reach || dd < 2.5 || dd > 36.5) inBand = false;
}
ok(inBand, 'it starts in the air in front of you, across the view');
const y0 = a1.pos[1];
run(a1, 'snow', N2, 0.5);
ok(a1.pos[1] < y0 || a1.pos[1] > 6, 'snow falls');

// One gust, a flick to the right across the middle of the field, then nothing.
function flick(t) {
  return t < 0.3 ? [{ x: -4 + t * 20, d: 14, vx: 20, vd: 0, s: 0.9, r: 3 }] : [];
}
const blown = drift('snow', N2), calm = drift('snow', N2);
// The flakes the flick passed through: its band of depth and its sweep.
const inGust = [];
for (let i = 0; i < N2; i++) {
  const x = blown.pos[i * 5], dd = blown.pos[i * 5 + 2];
  if (Math.abs(dd - 14) < 2 && x > -5 && x < 3) inGust.push(i);
}
run(blown, 'snow', N2, 3.3, flick);
run(calm, 'snow', N2, 3.3);
const shift = inGust.map(function (i) { return blown.pos[i * 5] - calm.pos[i * 5]; });
const kept = mean(shift);
ok(inGust.length >= 3 && kept > 0.6, 'a gust blows the snow it passes through the way it went, and three seconds on those flakes are still where it left them  (' + kept.toFixed(2) + ' m, ' + inGust.length + ' flakes)');
ok(shift.every(function (v) { return v > -0.01; }), 'none of them springs back past where it would have been');
let relaxed = 0;
for (let i = 0; i < N2; i++) relaxed = Math.max(relaxed, Math.abs(blown.vel[i * 3] - calm.vel[i * 3]));
ok(relaxed < 0.6, 'while their speed has settled back to the wind\'s  (' + relaxed.toFixed(2) + ' m/s apart at most)');

const pb = drift('petals', N2), pc = drift('petals', N2);
run(pb, 'petals', N2, 3.3, flick);
run(pc, 'petals', N2, 3.3);
ok(meanX(pb, N2) - meanX(pc, N2) > meanX(blown, N2) - meanX(calm, N2), 'petals are lighter: the same gust carries them farther than snow');

const longRun = drift('snow', N2);
run(longRun, 'snow', N2, 60, function (t) { return t % 5 < 0.3 ? [{ x: 0, d: 10, vx: 25, vd: 0, s: 0.9, r: 4 }] : []; });
let stays = true;
for (let i = 0; i < N2; i++) {
  const x = longRun.pos[i * 5], y = longRun.pos[i * 5 + 1], dd = longRun.pos[i * 5 + 2];
  if (y < -0.01 || y > 7.01 || Math.abs(x) > (dd * TX * 1.1 + 1) + 0.01) stays = false;
}
ok(stays, 'a minute of gusts later, every flake is still in view — blown off one side, it drifts in from the other');

const ff = drift('fireflies', 64);
run(ff, 'fireflies', 64, 60);
let keepsLow = true;
for (let i = 0; i < 64; i++) { const y = ff.pos[i * 5 + 1]; if (y < 0.2 || y > 2.4) keepsLow = false; }
ok(keepsLow, 'fireflies keep low over the grass');
console.log('\n=== a lantern for someone walking ===\n');

ok(C.lanternsFor(null) === 0, 'no word from the trail, no lanterns');
ok(C.lanternsFor({ active: 0, recent: false }) === 0, 'nobody walking, nobody lately: an empty field');
ok(C.lanternsFor({ active: 0, recent: true }) === 1, 'someone walked within the hour: one lantern');
ok(C.lanternsFor({ active: 2, recent: true }) === 2, 'two walking now: two lanterns');
ok(C.lanternsFor({ active: 40, recent: true }) === C.MAX_LANTERNS, 'forty walking: still only ' + C.MAX_LANTERNS + ' — a few lights, not a crowd');

const L0 = C.lanternAt(0, 10, 0);
const L0later = C.lanternAt(0, 20, 0);
ok(L0.d >= C.LANTERN_NEAR && L0.d <= C.LANTERN_FAR, 'a lantern walks the far stretch of the path  (' + L0.d.toFixed(1) + ' m)');
ok(Math.abs(L0.x - C.pathX(L0.d)) < 0.35, 'on the path itself');
const L0walked = C.lanternAt(0, 10, 3);
ok(Math.abs(L0walked.x - C.pathX(L0walked.d)) < 0.35, 'still on it after you have walked — the path stays where it lies');
ok(L0later.d > L0.d, 'walking away from you, slowly  (' + (L0later.d - L0.d).toFixed(2) + ' m in 10 s)');
ok(L0.y > 0.9 && L0.y < 1.4, 'held at a lantern\'s height');
const apart = Math.abs(C.lanternAt(1, 10, 0).d - C.lanternAt(0, 10, 0).d);
ok(apart > 4, 'two lanterns keep their distance  (' + apart.toFixed(1) + ' m)');
ok(C.lanternAt(0, 10, 3).d === C.lanternAt(0, 10, 0).d + 3, 'and walking up the path brings you no closer to them');
let faded = 1;
for (let t = 0; t < 400; t += 0.5) faded = Math.min(faded, C.lanternAt(0, t, 0).alpha);
ok(faded < 0.05, 'at each end of its stretch a lantern fades, rather than blinking out');

console.log('\n=== your path wears in ===\n');

const first = C.pathReach(1);
ok(first.fadeFrom === 22 && first.fadeTo === 40 && first.verge === 1.6, 'a first visit walks the path as it was first laid');
ok(C.pathReach(0).fadeFrom === first.fadeFrom, 'and so does a visit storage would not count');
let rising = true;
for (let dd = 1; dd < 400; dd++) {
  const a1r = C.pathReach(dd), b1r = C.pathReach(dd + 1);
  if (b1r.fadeFrom < a1r.fadeFrom || b1r.verge < a1r.verge) rising = false;
}
ok(rising, 'each day you come back, it reaches a little farther and the verge is trodden wider');
ok(C.pathReach(30).fadeFrom >= 50, 'after a month it runs out toward the horizon  (' + C.pathReach(30).fadeFrom.toFixed(0) + ' m)');
ok(C.pathReach(1e6).fadeFrom <= 62 && C.pathReach(1e6).verge <= 2.8, 'and it never outruns the field');

ok(C.countVisitDay(null, '2027-03-01').days === 1, 'the first day counts as one');
ok(C.countVisitDay({ days: 4, last: '2027-03-01' }, '2027-03-01').days === 4, 'coming back the same day counts nothing more');
ok(C.countVisitDay({ days: 4, last: '2027-03-01' }, '2027-03-02').days === 5, 'the next day counts one more');
ok(C.countVisitDay({ days: 'x', last: '2027-03-01' }, '2027-03-02').days === 1, 'a garbled count starts again at one');
ok(C.localDay(new Date(2027, 2, 1, 23, 59)) === '2027-03-01', 'a day is your local day, not Greenwich\'s');

const worn = C.layoutBlades(4000, proj.tanHalfX, 7, { verge: C.pathReach(60).verge });
const fresh = C.layoutBlades(4000, proj.tanHalfX, 7, { verge: C.pathReach(1).verge });
function vergeMean(arr) {
  const hs = [];
  for (let i = 0; i < arr.length / C.FLOATS_PER_BLADE; i++) {
    const k = i * C.FLOATS_PER_BLADE;
    const e = C.fromPath(arr[k], arr[k + 1]);
    if (e > 0.8 && e < 1.6 && arr[k + 1] < 30) hs.push(arr[k + 2]);
  }
  return mean(hs);
}
ok(vergeMean(worn) < vergeMean(fresh), 'a worn path\'s verge is lower a step from its edge  (' + vergeMean(worn).toFixed(2) + ' vs ' + vergeMean(fresh).toFixed(2) + ' m)');

console.log('\n=== meteors on shower nights ===\n');

function named(d) { const sh = C.showerTonight(d); return sh ? sh.name : null; }
ok(named(new Date(2027, 10, 17, 22, 0)) === 'Leonids', 'the evening of 17 November is the Leonids');
ok(named(new Date(2027, 10, 18, 2, 0)) === 'Leonids', 'and so are the small hours after it — still that night');
ok(named(new Date(2027, 10, 20, 22, 0)) === null, 'three nights on, nothing');
ok(named(new Date(2027, 7, 12, 23, 0)) === 'Perseids', 'mid-August is the Perseids');
ok(named(new Date(2027, 11, 14, 21, 0)) === 'Geminids', 'mid-December the Geminids');
ok(named(new Date(2027, 0, 3, 22, 0)) === 'Quadrantids', 'the Quadrantids open the year');
ok(named(new Date(2027, 0, 1, 1, 0)) === null, 'but one in the morning on New Year\'s Day is still the night of 31 December');
ok(named(new Date(2027, 0, 5, 3, 0)) === 'Quadrantids', 'and their last night runs past midnight into the 5th');
ok(named(new Date(2027, 2, 15, 22, 0)) === null, 'a March night has no shower');

const leonidNight = new Date(2027, 10, 17, 23, 0);
const leonidDay = new Date(2027, 10, 17, 13, 0);
ok(C.meteorsNow(leonidNight, C.skyBodies(leonidNight, 0.5)) !== null, 'meteors fall in the dark of a shower night');
ok(C.meteorsNow(leonidDay, C.skyBodies(leonidDay, 0.5)) === null, 'never by day, even on the day itself');
const quiet = new Date(2027, 2, 15, 23, 0);
ok(C.meteorsNow(quiet, C.skyBodies(quiet, 0.5)) === null, 'and never on an ordinary night');

const leonids = C.showerTonight(leonidNight);
let away = true, inSky = true;
for (let i = 0; i < 50; i++) {
  const m = C.meteorFrom(leonids, (i * 0.37) % 1, (i * 0.61) % 1, 1440, 580);
  const rx = leonids.radiant * 1440;
  if ((m.x0 - rx) * m.dx < 0 || m.dy <= 0) away = false;
  if (m.y0 < 0 || m.y0 > 580 || m.x0 < 0 || m.x0 > 1440) inSky = false;
}
ok(away, 'every meteor streaks down and away from its shower\'s radiant');
ok(inSky, 'and starts in the sky, above the grass');
ok(C.showerLine(leonids) === 'Tonight, the Leonids', 'the hero names it: "Tonight, the Leonids"');

console.log('\n=== your own lantern ===\n');

ok(C.STILL_SECONDS >= 8 && C.STILL_SECONDS <= 20, 'stillness asks a little patience  (' + C.STILL_SECONDS + ' s)');
const litAt = 30;
const kindled = C.ownLanternAt(litAt, litAt);
const settled = C.ownLanternAt(litAt, litAt + 3);
const later = C.ownLanternAt(litAt, litAt + 40);
ok(kindled.alpha === 0 && settled.alpha > 0.95, 'it kindles over a breath or two, rather than snapping on');
ok(kindled.d < 8 && kindled.d > 3, 'it lights just ahead of you, where the path begins  (' + kindled.d.toFixed(1) + ' m)');
ok(Math.abs(kindled.x - C.pathX(kindled.d)) < 0.05 && Math.abs(later.x - C.pathX(later.d)) < 0.3, 'and keeps to the path');
ok(later.d > settled.d + 10, 'then walks away up it, at a walker\'s pace  (' + ((later.d - settled.d) / 37).toFixed(2) + ' m/s)');
ok(C.ownLanternAt(litAt, litAt + 400).alpha === 0, 'until it is lost in the far field');

console.log('\n=== clouds across the moon ===\n');

const nights = [];
for (let d = 1; d <= 60; d++) nights.push(C.cloudsFor(new Date(2027, 0, d, 22, 0)));
ok(C.cloudsFor(new Date(2027, 0, 5, 21, 0)).length === C.cloudsFor(new Date(2027, 0, 5, 23, 30)).length, 'a night keeps its weather all evening');
ok(nights.some(function (n) { return n.length === 0; }), 'some nights are clear');
ok(nights.some(function (n) { return n.length >= 2; }), 'some bring a few clouds');
ok(nights.every(function (n) { return n.length <= C.MAX_CLOUDS; }), 'never more than ' + C.MAX_CLOUDS + ' — a veil, not an overcast');
const fixedNight = nights.filter(function (n) { return n.length > 0; })[0];
const a1c = C.cloudAt(fixedNight[0], 0), a2c = C.cloudAt(fixedNight[0], 20);
ok(a2c.x > a1c.x || a2c.x < a1c.x - 1, 'clouds drift with the wind, left to right');
let cloudsInSky = true;
for (let t = 0; t < 4000; t += 7) {
  const c = C.cloudAt(fixedNight[0], t);
  if (c.x < -0.8 || c.x > 1.8 || c.y < 0 || c.y > 0.95) cloudsInSky = false;
}
ok(cloudsInSky, 'and wrap round, staying in the sky');

const over = { x: 0.3, y: 0.6, w: 0.25, h: 0.08, density: 0.9 };
ok(C.cloudDensity(over, 0.3, 0.6) > 0.85, 'a cloud is dense at its heart');
ok(C.cloudDensity(over, 0.9, 0.6) === 0, 'and nothing well away from it');
ok(C.moonVeil([over], 0.3, 0.6) > 0.8, 'a dense cloud over the moon veils it');
ok(C.moonVeil([over], 0.8, 0.3) === 0, 'a cloud elsewhere does not');
ok(C.moonVeil([over, over], 0.3, 0.6) <= 1, 'two veils never make more than full dark');
ok(/float cloudShape\(vec2 p, vec4 c\)/.test(C.cloudGlsl()), 'the shader draws the clouds with the shape the veil is reckoned from');

console.log('\n=== geese across the moon ===\n');

const dusk = C.skyBodies(new Date(2027, 9, 20, 18, 40), 0.5);
const midday = C.skyBodies(new Date(2027, 9, 20, 12, 0), 0.5);
const dark = C.skyBodies(new Date(2027, 3, 20, 23, 0), 0.5);
ok(C.geeseFly('autumn', dusk), 'autumn evenings: the geese are moving south');
ok(C.geeseFly('spring', dark), 'spring nights: north again');
ok(!C.geeseFly('autumn', midday), 'but not across a noon sky');
ok(!C.geeseFly('summer', dusk) && !C.geeseFly('winter', dark), 'and not in summer or winter, when they stay put');

const target = { x: 0.3, y: 0.55 };
const skein = function (t) { return C.skeinAt(t, 0, 20, 9, target, 1); };
ok(skein(-1).length === 0 && skein(21).length === 0, 'before and after its crossing, the sky is empty');
const mid = skein(10);
ok(mid.length === 9, 'nine geese in the skein');
const lead = mid[0];
ok(mid.every(function (g, i) { return i === 0 || g.x < lead.x; }), 'a leader at the point, the rest trailing behind');
const above = mid.filter(function (g, i) { return i > 0 && g.y < lead.y; }).length;
const below = mid.filter(function (g, i) { return i > 0 && g.y > lead.y; }).length;
ok(above > 0 && below > 0, 'in two arms, one above and one below: a V');
ok(Math.abs(lead.x - target.x) < 0.06 && Math.abs(lead.y - target.y) < 0.06, 'halfway through its crossing, the skein is over the moon');
ok(skein(2)[0].x < skein(18)[0].x, 'flying left to right');
ok(C.skeinAt(2, 0, 20, 9, target, -1)[0].x > C.skeinAt(18, 0, 20, 9, target, -1)[0].x, 'or right to left, the other way in the other season');
ok(mid.every(function (g) { return g.flap >= -1 && g.flap <= 1; }) && mid[0].flap !== mid[3].flap, 'each beats its own wings');

console.log('\n=== the camera ===\n');

[[1440, 900, 0.66], [390, 844, 0.62], [1366, 650, 0.78]].forEach(function (v) {
  const p = C.projection(v[0], v[1], v[2]);
  const farY01 = (1 - p.shift) / 2;
  near(farY01, v[2], 1e-12, v[0] + 'x' + v[1] + ': eye level at infinity lands on the horizon');
  ok(p.tanHalfX >= Math.tan(19 * Math.PI / 180) - 1e-12, v[0] + 'x' + v[1] + ': never narrower than 38° across');
});

const P = C.projection(1440, 900, 0.66);
ok(C.pointerOnField(700, 0.66 * 900 - 20, 1440, 900, P, 0) === null, 'a pointer in the sky touches no grass');
const hit = C.pointerOnField(900, 820, 1440, 900, P, 0);
const backX = (hit.x / (P.tanHalfX * hit.d) + 1) / 2 * 1440;
const backY = (1 - ((1.0 - C.EYE) / (P.tanHalfY * hit.d) + P.shift)) / 2 * 900;
ok(Math.abs(backX - 900) < 1e-6 && Math.abs(backY - 820) < 1e-6, 'a pointer meets the grass tops right under itself');
const uphill = C.pointerOnField(900, 820, 1440, 900, P, 3);
const projected = C.screenOf(uphill.x, 1, uphill.d, 3, 1440, 900, P);
ok(uphill.d - hit.d > 3, 'from the rise the same screen point reaches farther into the field');
ok(Math.abs(projected.x - 900) < 1e-6 && Math.abs(projected.y - 820) < 1e-6,
  'the grass and pointer use the same higher viewpoint during the walk');

ok(C.horizonFraction(400, 900) * 900 >= 400 + 0.13 * 900, 'the horizon leaves room under the words for the moon');
ok(C.horizonFraction(600, 650) === 0.8, 'and on a short screen never leaves less than a fifth for the field');
ok(C.horizonFraction(100, 900) === 0.58, 'nor more than its share on a tall one');

console.log('\n=== your movement is wind ===\n');

ok(C.windStrength(0, 1440) === 0, 'a still cursor is still air');
ok(C.windStrength(144, 1440) < 0.15, 'a slow drift, a tenth of the screen a second, is a breath  (' + C.windStrength(144, 1440).toFixed(2) + ')');
ok(C.windStrength(2880, 1440) > 0.8, 'a flick, two screens a second, is a gust  (' + C.windStrength(2880, 1440).toFixed(2) + ')');
ok(C.windStrength(1e6, 1440) <= C.PUFF_MAX, 'a frantic scribble is capped, and never flattens the field');
ok(C.windStrength(720, 1440) > C.windStrength(360, 1440), 'faster is stronger');
ok(Math.abs(C.windStrength(500, 1000) - C.windStrength(1000, 2000)) < 1e-12, 'strength is measured in screens, so a phone and a monitor agree');

const from = { x: -2, d: 12 }, to = { x: -1, d: 12 };
const puff = C.puffFromMove(from, to, 0.05, 2000, 1440);
ok(puff.vx > 0 && Math.abs(puff.vd) < 1e-9, 'a gust blows the way the cursor travelled, not away from it');
ok(puff.x === to.x && puff.d === to.d, 'and starts where the cursor is now');
ok(Math.abs(puff.s - C.windStrength(2000, 1440)) < 1e-12, 'with the strength of the cursor\'s speed on screen');
const wild = C.puffFromMove({ x: 0, d: 10 }, { x: 0, d: 59 }, 0.016, 3000, 1440);
ok(Math.hypot(wild.vx, wild.vd) <= C.PUFF_TOP_SPEED + 1e-9, 'a jump toward the horizon cannot fling a gust off at a hundred metres a second');

const carried = Object.assign({}, puff);
let alive = true, steps = 0;
const startX = carried.x, startS = carried.s;
while (alive && steps < 600) { alive = C.stepPuff(carried, 1 / 60); steps++; }
ok(carried.x > startX + 0.5, 'a flick\'s gust carries on past the cursor  (' + (carried.x - startX).toFixed(2) + ' m)');
ok(!alive && steps < 240, 'and fades within a few seconds  (' + (steps / 60).toFixed(1) + ' s)');
const half = Object.assign({}, puff);
for (let i = 0; i < 30; i++) C.stepPuff(half, 1 / 60);
ok(half.s < startS && half.s > startS * 0.2, 'half a second on it is weaker, not gone');

const ahead = C.scrollPuff(120, 0.016, 900, 0);
const back = C.scrollPuff(-120, 0.016, 900, 2);
ok(ahead.vd > 0 && Math.abs(ahead.vx) < 1e-9, 'scrolling down sends wind away from you, up the path');
ok(back.vd < 0, 'scrolling up sends it back toward you');
ok(Math.abs(ahead.x - C.pathX(ahead.d)) < 1e-9 && ahead.d > 0, 'it rises on the path, just ahead of where you stand');
ok(back.d > ahead.d, 'and moves with you as you walk');
ok(C.scrollPuff(4, 0.016, 900, 0).s < C.scrollPuff(200, 0.016, 900, 0).s, 'a flung scroll blows harder than a nudge');

console.log('\n=== the budget ===\n');

ok(C.bladeBudget(1440, 900, {}) === 22000, 'a laptop hero grows 22,000 blades');
ok(C.bladeBudget(3840, 2160, {}) === 28000, 'a 4K hero is capped at 28,000');
ok(C.bladeBudget(390, 844, { coarse: true }) === 7000, 'a phone grows the floor, 7,000');
ok(C.bladeBudget(1440, 900, { saveData: true }) < C.bladeBudget(1440, 900, {}), 'Save-Data halves it');
ok(C.bladeBudget(1440, 900, { cores: 4 }) < C.bladeBudget(1440, 900, { cores: 8 }), 'a four-core machine grows fewer');

console.log('\n=== the palette ===\n');

function lum(rgb) {
  const l = rgb.map(function (c) { return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); });
  return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2];
}
function contrast(p, q) {
  const a1 = lum(p), b1 = lum(q);
  return (Math.max(a1, b1) + 0.05) / (Math.min(a1, b1) + 0.05);
}

// The page's own tokens (css/styles.css). "begin walking" is --ink-fog.
const LIGHT = { parchment: '#F5F0E8', ink: '#2C241E', inkFog: '#5E5953' };
const DARK = { parchment: '#1C1914', ink: '#F0EBE1', inkFog: '#908A83' };
['spring', 'summer', 'autumn', 'winter'].forEach(function (season) {
  const l = C.palette(LIGHT, season, false);
  const d = C.palette(DARK, season, true);
  const cl = contrast(C.hexToRgb(LIGHT.inkFog), l.path);
  const cd = contrast(C.hexToRgb(DARK.inkFog), d.path);
  ok(cl >= 4.5, season + ', light: "begin walking" reads on the path  (' + cl.toFixed(2) + ':1)');
  ok(cd >= 4.5, season + ', dark: and in the dark  (' + cd.toFixed(2) + ':1)');
  ok(lum(l.plume) < lum(l.paper), season + ', light: plumes are darker than the paper, or they vanish into it');
  ok(lum(d.plume) > lum(d.paper), season + ', dark: and lighter than night paper');
});
ok(lum(C.palette(LIGHT, 'winter', false).ground) > lum(C.palette(LIGHT, 'autumn', false).ground), 'winter ground is snow, lighter than autumn\'s');
ok(lum(C.palette(DARK, 'winter', true).ground) > lum(C.palette(DARK, 'autumn', true).ground), 'and glows a little in the dark');
ok(C.palette({ parchment: 'nonsense', ink: '' }, 'autumn', false).paper.length === 3,
  'an unreadable token falls back to the paper it should have been');

console.log('\n=== in praise of shadows: the light ===\n');

const noonSky = C.skyBodies(new Date(2027, 0, 20, 12, 0), 0.5);
const goldSky = C.skyBodies(new Date(2027, 0, 20, 16, 40), 0.5);
const fullMidnight = C.skyBodies(new Date(2027, 0, 20, 0, 0), 0.5);
const newMidnight = C.skyBodies(new Date(2027, 0, 20, 0, 0), 0);
const dayWithMoon = C.skyBodies(new Date(2027, 0, 20, 15, 0), 0.2);
ok(C.keyLight(noonSky).kind === 'sun' && C.keyLight(noonSky).low < 0.1, 'at noon the sun lights the field, from high above');
ok(C.keyLight(goldSky).kind === 'sun' && C.keyLight(goldSky).low > 0.7, 'late in the day it lights it from low down');
ok(C.keyLight(fullMidnight).kind === 'moon', 'at midnight under a full moon, the moon does');
ok(C.keyLight(newMidnight).kind === null, 'with no moon at all, nothing does');
ok(C.keyLight(dayWithMoon).kind === 'sun', 'by day the sun outshines a moon that is also up');
ok(C.keyLight(fullMidnight).strength > C.keyLight(C.skyBodies(new Date(2027, 0, 20, 18, 30), 0.12)).strength,
  'a full moon lights the field more than a thin crescent');

const lit = {
  noon: C.fieldLight(C.keyLight(noonSky)), gold: C.fieldLight(C.keyLight(goldSky)),
  moon: C.fieldLight(C.keyLight(fullMidnight)), dark: C.fieldLight(C.keyLight(newMidnight))
};
ok(lit.dark.shadow > lit.moon.shadow && lit.moon.shadow > lit.noon.shadow, 'the field sinks deepest with no moon, less under the moon, least at noon');
ok(lit.dark.lane === 0, 'with no light there is no lane of light');
ok(lit.gold.lane > lit.noon.lane * 1.5, 'a low sun lays a lane of light across the grass; a high one barely does');
ok(lit.gold.rim > lit.noon.rim, 'and rims the grass between you and it');

console.log('\n=== the ink-wash sky keeps the words readable ===\n');

function onWash(paperHex, inkHex, wash, dark) {
  const paper = C.hexToRgb(paperHex), toward = dark ? [0, 0, 0] : C.hexToRgb(inkHex);
  return paper.map(function (v, i) { return v + (toward[i] - v) * wash; });
}
ok(C.bokashiAt(0, false) > 0.3, 'the top of the sky is washed dark, like the band in a woodblock print  (' + C.bokashiAt(0, false).toFixed(2) + ')');
ok(C.bokashiAt(0.55, false) < 0.02, 'and the wash is gone by the horizon, where the light is');
let wordsRead = true, worstFog = 99, worstInk = 99;
for (let y = 0; y <= 0.6; y += 0.01) {
  const bg = onWash(LIGHT.parchment, LIGHT.ink, C.bokashiAt(y, false), false);
  // The hero's padding keeps the title at least 8.6% down, even on a short
  // laptop; above that is the wash's darkest band, which holds no words.
  if (y >= 0.06) {
    const ink = contrast(C.hexToRgb(LIGHT.ink), bg);
    worstInk = Math.min(worstInk, ink);
    if (ink < 7) wordsRead = false;
  }
  if (y >= 0.18) {
    const fog = contrast(C.hexToRgb(LIGHT.inkFog), bg);
    worstFog = Math.min(worstFog, fog);
    if (fog < 4.6) wordsRead = false;
  }
}
ok(wordsRead, 'light: the title holds 7:1 wherever it can sit, the quieter lines 4.6:1 from a fifth of the way down  (ink ' + worstInk.toFixed(2) + ', fog ' + worstFog.toFixed(2) + ')');
let darkRead = true;
for (let y = 0; y <= 0.6; y += 0.01) {
  const bg = onWash(DARK.parchment, DARK.ink, C.bokashiAt(y, true), true);
  if (contrast(C.hexToRgb(DARK.inkFog), bg) < 4.6) darkRead = false;
}
ok(darkRead, 'dark: a darker sky only deepens the contrast of pale words');
ok(/float bokashi\(float y, float dark\)/.test(C.bokashiGlsl()), 'the shader washes the sky with the same curve the test reads');

console.log('\n=== each whisper dries into its own wash ===\n');

const still = C.bloomFor('Be still');
ok(Array.isArray(still) && still.length === 3 && still.every(function (b) { return /^\d+% \d+% at \d+% \d+%$/.test(b); }),
  'a whisper\'s wash is three blooms, each a size and a place  (' + (still || []).join(' | ') + ')');
ok(JSON.stringify(C.bloomFor('Be still')) === JSON.stringify(still), 'the same words always dry into the same shape');
const lines = ['Be still', 'Breathe', 'You are here', 'Take a breath', 'You are spinning through space', 'This moment is a gift', 'Set something down'];
const washes = lines.map(function (t) { return C.bloomFor(t).join(' | '); });
ok(new Set(washes).size === lines.length, 'and no two of these seven whispers share a shape');
// Each bloom is an ellipse (radii, then centre, as % of the wash's box). One
// that reaches past the box is cut off there in a hard straight edge, so
// every bloom must fade out inside it; and the first leans to the start of
// the words, the second to their end, the third between.
let clipped = 0, misplaced = 0;
lines.forEach(function (t) {
  C.bloomFor(t).forEach(function (b, i) {
    const n = b.match(/\d+/g).map(Number), rx = n[0], ry = n[1], x = n[2], y = n[3];
    if (x - rx < 0 || x + rx > 100 || y - ry < 0 || y + ry > 100) clipped++;
    if (!(i === 0 ? x < 40 : i === 1 ? x > 60 : x >= 40 && x <= 60)) misplaced++;
  });
});
ok(clipped === 0, 'every bloom fades out inside the wash, so none is cut into a hard edge  (' + clipped + ' clipped)');
ok(misplaced === 0, 'the first bloom leans to the start of the words, the second to their end, the third between');

console.log('\n=== Summary ===\n');
console.log('passed: ' + passed);
console.log('failed: ' + failed);
if (failures.length) {
  console.log('\nfailures:');
  failures.forEach(function (f) { console.log('  - ' + f); });
}
console.log(failed ? '' : '\nall green');
process.exit(failed ? 1 : 0);
