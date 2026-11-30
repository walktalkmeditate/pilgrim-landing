/* Run via: node js/walkers-story-core.test.js */
'use strict';
const C = require('./walkers-story-core.js');
let passed = 0, failed = 0; const failures = [];
function ok(c, l) { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } }
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;

console.log('\n=== route ===\n');
const prep = C.prepare([[0, 0, 200], [100, 0, 210], [100, 100, 205], [0, 100, 220]]);
ok(near(prep.ascent[3], 25), 'ascent counts climbs only (10 + 15)');
ok(prep.bounds.x === 0 && prep.bounds.w === 100 && prep.bounds.h === 100, 'bounds');
let p = C.positionAt(prep, 0); ok(p.x === 0 && p.y === 0, 'start at frac 0');
p = C.positionAt(prep, 1); ok(p.x === 0 && p.y === 100, 'end at frac 1');
p = C.positionAt(prep, 0.5); ok(near(p.x, 100) && near(p.y, 50), 'index-proportional: half way is mid second leg');
const uneven = C.prepare([[0, 0, 0], [300, 0, 0], [300, 100, 0]]);
ok(near(C.drawnFraction(uneven, 0.5), 0.75), 'the walked line is cut where the puck is: half the points in, three quarters of the length');
ok(C.drawnFraction(uneven, 0) === 0 && C.drawnFraction(uneven, 1) === 1 && C.drawnFraction(uneven, NaN) === 0, 'the line runs 0 to 1 and a NaN reads as the start');
ok(C.drawnFraction(C.prepare([[5, 5, 0]]), 0.4) === 0.4, 'a one-point route keeps the fraction');
ok(C.lineScale(1) === 1 && C.lineScale(6) === 1 && C.lineScale(NaN) === 1, 'up to 6 m a pixel (every short walk\'s overview) lines keep their width');
ok(C.lineScale(21) === 3.5 && C.lineScale(12) === 2, 'a long route\'s overview scales with metres per pixel, in quarter steps');
ok(C.lineFade(1) === 0 && C.lineFade(2) === 0.5 && C.lineFade(9) === 1, 'the streets fade out between scale 1 and 3');
p = C.positionAt(prep, 1.7); ok(p.x === 0 && p.y === 100, 'frac past 1 clamps');
p = C.positionAt(prep, NaN); ok(p.x === 0 && p.y === 0 && !Number.isNaN(p.ascent), 'NaN frac reads as the start, never NaN');

console.log('\n=== time from scroll ===\n');
const centers = [100, 600, 1100], times = [0, 420, 900];
ok(C.timeFromScroll(centers, times, 50).t === 0 && C.timeFromScroll(centers, times, 50).index === 0, 'above the first card: t = 0');
ok(C.timeFromScroll(centers, times, 350).t === 210, 'half way between cards 0 and 1');
ok(C.timeFromScroll(centers, times, 600).index === 1, 'on a card centre, that card');
ok(C.timeFromScroll(centers, times, 5000).t === 900, 'past the last card: its time');
ok(C.localProgress(100, 200, 200) === 0.5 && C.localProgress(100, 200, 0) === 0 && C.localProgress(100, 200, 900) === 1, 'local progress clamps');

console.log('\n=== talk ===\n');
const recs = [{ at: 420, seconds: 14 }, { at: 900, seconds: 21 }];
ok(C.talkSeconds(recs, 419) === 0, 'before the first recording');
ok(C.talkSeconds(recs, 427) === 7, 'mid recording');
ok(C.talkSeconds(recs, 2700) === 35, 'after both: their sum');

console.log('\n=== camera ===\n');
const bounds = { x: -300, y: -500, w: 600, h: 1000 };
const ov = C.cameraTarget('overview', { pos: { x: 0, y: 0 }, start: { x: 0, y: 0 }, bounds, aspect: 900 / 1440, narrow: false });
ok(ov.w * (900 / 1440) >= bounds.h * 1.2, 'overview shows the whole route height');
ok(ov.w >= bounds.w * 2, 'overview leaves room either side for the cards and phone');
const free = { left: 600, right: 1380, top: 70, bottom: 830, vw: 1440, vh: 900 };
const fr = C.cameraTarget('overview', { pos: { x: 0, y: 0 }, start: { x: 0, y: 0 }, bounds: { x: 0, y: 0, w: 15000, h: 2000 }, aspect: 900 / 1440, narrow: false, free });
const pxPer = 1440 / fr.w, sx = (m) => (m - (fr.x - fr.w / 2)) * pxPer;
ok(sx(0) >= free.left && sx(15000) <= free.right, 'a long route\'s overview sits in the free region, clear of the cards (' + Math.round(sx(0)) + '–' + Math.round(sx(15000)) + ' px)');
const sy = (m) => (m - (fr.y - fr.w * 900 / 1440 / 2)) * pxPer;
ok(sy(0) >= free.top && sy(2000) <= free.bottom, 'and clear of the top and the HUD');
const fallback = C.cameraTarget('overview', { pos: { x: 0, y: 0 }, start: { x: 0, y: 0 }, bounds, aspect: 900 / 1440, narrow: true });
const finite = (t) => [t.x, t.y, t.w].every(Number.isFinite);
[['no free region', undefined], ['a free region under 40 px tall (a tall phone Home card)', { left: 0, right: 390, top: 600, bottom: 620, vw: 390, vh: 844 }],
 ['NaN edges', { left: NaN, right: NaN, top: 0, bottom: 800, vw: 390, vh: 844 }], ['a zero-width stage', { left: 0, right: 390, top: 0, bottom: 800, vw: 0, vh: 844 }],
 ['an undefined stage size', { left: 0, right: 390, top: 0, bottom: 800 }]].forEach(([label, fr2]) => {
  const t = C.cameraTarget('overview', { pos: { x: 0, y: 0 }, start: { x: 0, y: 0 }, bounds, aspect: 900 / 1440, narrow: true, free: fr2 });
  ok(finite(t) && t.w === fallback.w, 'overview with ' + label + ' falls back to the plain framing, all finite');
});
ok(finite(C.cameraTarget('overview', { pos: { x: 0, y: 0 }, start: { x: 0, y: 0 }, bounds: { x: 5, y: 5, w: 0, h: 0 }, aspect: 900 / 1440, narrow: false, free })), 'a zero-size route box still frames to finite numbers');
ok(C.cameraTarget('overview', { pos: { x: 0, y: 0 }, start: { x: 0, y: 0 }, bounds: { x: 0, y: 0, w: 10, h: 10 }, aspect: 900 / 1440, narrow: false, free }).w === 2200, 'a tiny route is not zoomed past 2.2 km');
const fo = C.cameraTarget('follow', { pos: { x: 50, y: 60 }, start: { x: 0, y: 0 }, bounds, aspect: 0.6, narrow: false });
ok(fo.w === 1500 && near(fo.x, 110) && near(fo.y, 0), 'follow frames ~1500 m around the puck');
ok(C.cameraTarget('follow', { pos: { x: 0, y: 0 }, start: { x: 0, y: 0 }, bounds, aspect: 2, narrow: true }).w === 900, 'follow is closer on a phone');
const cam = { x: 0, y: 0, w: 100 }; C.ease(cam, { x: 10, y: 0, w: 100 }, 0.5); ok(cam.x === 5, 'ease moves part way');

console.log('\n=== meditation and events ===\n');
const meds = [{ at: 420, seconds: 135 }, { at: 1140, seconds: 270 }];
ok(C.meditateSeconds(meds, 419) === 0 && C.meditateSeconds(meds, 420) === 0, 'no meditation time before the first begins');
ok(C.meditateSeconds(meds, 500) === 80, 'mid meditation: seconds since it began');
ok(C.meditateSeconds(meds, 555) === 135 && C.meditateSeconds(meds, 1000) === 135, 'between meditations: the first one, whole');
ok(C.meditateSeconds(meds, 1200) === 195 && C.meditateSeconds(meds, 99999) === 405, 'after both: their sum');
ok(C.meditateSeconds([], 500) === 0 && C.meditateSeconds(undefined, 500) === 0 && C.meditateSeconds(meds, NaN) === 0, 'none, undefined or NaN reads zero');
const evs = [{ at: 0 }, { at: 420 }, { at: 420 }, { at: 900 }];
ok(C.eventsBy(-1, evs) === 0 && C.eventsBy(0, evs) === 1, 'an event at t=0 has occurred at t=0');
ok(C.eventsBy(419, evs) === 1 && C.eventsBy(420, evs) === 3, 'two events at the same instant arrive together');
ok(C.eventsBy(9999, evs) === 4 && C.eventsBy(5, []) === 0 && C.eventsBy(NaN, evs) === 0, 'all of them, none, or NaN');

console.log('\n=== formatting ===\n');
ok(C.fmtClock(0) === '0:00' && C.fmtClock(684) === '11:24' && C.fmtClock(2700) === '45:00' && C.fmtClock(11700) === '3:15:00', 'clock like iOS formatDuration');
ok(C.fmtClock(NaN) === '0:00' && C.fmtClock(-5) === '0:00', 'never NaN or negative');
ok(C.fmtWall(400, 0) === '6:40' && C.fmtWall(400, 2700) === '7:25' && C.fmtWall(770, 0) === '12:50' && C.fmtWall(10, 0) === '12:10', 'status bar, 12-hour');
ok(C.fmtWall(990, 0, true) === '16:30' && C.fmtWall(400, 0, true) === '06:40' && C.fmtWall(10, 0, true) === '00:10' && C.fmtWall(1430, 1200, true) === '00:10', 'status bar, 24-hour (a UK iPhone)');
ok(C.fmtDistance(2400, true) === '1.49 mi' && C.fmtDistance(2400, false) === '2.40 km', 'distance like iOS');
ok(C.fmtElevation(46, true) === '151 ft' && C.fmtElevation(46, false) === '46 m', 'elevation like iOS');
ok(C.revealCount(10, 0) === 0 && C.revealCount(10, 0.4) === 6 && C.revealCount(10, 1) === 10, 'words reveal by two thirds of the card');

console.log('\n=== the HUD clock: m:ss under an hour, H:MM:SS past it ===\n');
ok(C.fmtClock(3599) === '59:59', 'the HUD reads 59:59 a second before the hour');
ok(C.fmtClock(3600) === '1:00:00', 'the HUD reads 1:00:00 on the hour');
ok(C.fmtClock(5 * 3600 + 24 * 60 + 30) === '5:24:30', "Tomas's long walk reads 5:24:30");

console.log('\n=== non-finite input never reaches the page ===\n');
ok(C.talkSeconds([{ at: 10, seconds: 20 }], NaN) === 0, 'talk time at NaN is 0');
ok(C.fmtDistance(NaN, true) === '0.00 mi' && C.fmtDistance(NaN, false) === '0.00 km', 'distance at NaN is zero');
ok(C.fmtElevation(NaN, true) === '0 ft' && C.fmtElevation(undefined, false) === '0 m', 'elevation at NaN is zero');
ok(C.statusClock({ startMinutes: 990, total: 3000, h24: true }, 1200, false) === '16:50' && C.statusClock({ startMinutes: 990, total: 3000, h24: true }, 3000, true) === '17:20', 'the status bar runs with the walk, and stands at its end at Home');
ok(C.statusClock({ startMinutes: 990, total: 3000, h24: true, homeMinutes: 1260 }, 3000, true) === '21:00' && C.statusClock({ startMinutes: 990, total: 3000, homeMinutes: 1260 }, 1200, false) === '4:50', 'a Home the prose places later reads that time, and only at Home');
ok(C.fmtWall(400, NaN) === '6:40' && C.fmtWall(NaN, 60) === '12:01', 'wall clock at NaN keeps the last good value');
ok(C.timeFromScroll([100, 200], [0, 60], NaN).t === 0, 'a NaN scroll probe rests at the first card');
ok(C.revealCount(10, NaN) === 0, 'revealing words at NaN shows none');
const bad = C.positionAt(C.prepare([[0, 0, 0], [10, 0, 0]]), NaN);
ok(bad.x === 0 && bad.y === 0, 'a NaN fraction rests at the start');

console.log('\n=== the Honor light ===\n');
ok(C.lightFraction(0.5, 1) === 0.5, 'with no lag the light walks at the walker\'s pace');
ok(C.lightFraction(0.5, 0.8) === 0.4, 'a light that lags covers less of the route');
ok(C.lightFraction(1, 2) === 1 && C.lightFraction(0.9, 2) === 1, 'a light ahead of the walker stops at the end');
ok(C.lightFraction(0.5, NaN) === 0.5 && C.lightFraction(NaN, 0.8) === 0, 'a bad pace falls back to the walker, a bad fraction to the start');
ok(C.lightPace(3600, 9) === 3600 / (3600 + 540) && C.lightPace(3600, 0) === 1, 'pace is total over total plus the delay');
ok(C.lightPace(3600, -10) === 3600 / 3000, 'a sharer who arrived earlier walks faster');
ok(C.lightPace(3600, -60) === 1 && C.lightPace(3600, NaN) === 1, 'a delay that would never end, or a bad one, keeps the walker\'s pace');

console.log('\n=== the voice bubble on a phone: in the band, else on the phone ===\n');
ok(C.bubbleY(500, 300, 600, 120, 16) === 500, 'a tip inside a roomy band stays where the route point is');
ok(C.bubbleY(200, 300, 600, 120, 16) === 420, 'a point under the card text lifts the bubble clear of the text (its top at the card bottom)');
ok(C.bubbleY(900, 300, 600, 120, 16) === 600, 'a point behind the phone comes down to the phone top');
ok(C.bubbleY(400, 550, 600, 120, 16) === 600, 'no band between card and phone: it docks just above the phone');
ok(C.bubbleY(400, -200, 600, 120, 16) === 400, 'a card scrolled away leaves the whole screen as the band');
ok(C.bubbleY(-500, -200, 600, 120, 16) === 136, 'never off the top: the box keeps a 16 px edge');
ok(C.bubbleY(400, 0, 60, 120, 16) === 136, 'a phone so high the dock would cross the top still keeps the bubble on screen');
ok(C.bubbleY(NaN, 300, 600, 120, 16) === 600 && Number.isFinite(C.bubbleY(400, NaN, NaN, 120, 16)), 'non-finite input reads as a dock, never NaN');

console.log('\n=== a place name under the cards or past the edge ===\n');
ok(!C.labelCovered(600, 100, 700, 120, 500, 1440, 900), 'clear of the column and inside the stage: shown');
ok(C.labelCovered(480, 100, 560, 120, 500, 1440, 900), 'starting under the card column: faded');
ok(C.labelCovered(1400, 100, 1460, 120, 500, 1440, 900), 'running off the right edge: faded');
ok(C.labelCovered(600, -4, 700, 16, 500, 1440, 900) && C.labelCovered(600, 890, 700, 910, 500, 1440, 900), 'cut by the top or the bottom: faded');
ok(!C.labelCovered(500, 0, 1440, 900, 500, 1440, 900), 'touching the edges exactly is still inside');
ok(C.labelCovered(NaN, 0, 10, 10, 0, 100, 100), 'a non-finite box is faded, never shown wrong');

console.log(`\npassed: ${passed}\nfailed: ${failed}`);
if (failures.length) { console.log('\nfailures:'); failures.forEach((f) => console.log('  - ' + f)); }
process.exit(failed ? 1 : 0);
