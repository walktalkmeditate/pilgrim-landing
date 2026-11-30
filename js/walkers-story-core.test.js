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
ok(C.fmtDistance(2400, true) === '1.49 mi' && C.fmtDistance(2400, false) === '2.40 km', 'distance like iOS');
ok(C.fmtElevation(46, true) === '151 ft' && C.fmtElevation(46, false) === '46 m', 'elevation like iOS');
ok(C.revealCount(10, 0) === 0 && C.revealCount(10, 0.4) === 6 && C.revealCount(10, 1) === 10, 'words reveal by two thirds of the card');

console.log(`\npassed: ${passed}\nfailed: ${failed}`);
if (failures.length) { console.log('\nfailures:'); failures.forEach((f) => console.log('  - ' + f)); }
process.exit(failed ? 1 : 0);
