// Run via: node scripts/walkers/walk-schema.test.mjs
import { readFileSync } from 'node:fs';
import { validateWalk, localTime, localDate, localClock, walkMinutesSpelled, NUMBERS } from './walk-schema.mjs';

let passed = 0, failed = 0; const failures = [];
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } };
const eq = (a, e, l) => ok(a === e, `${l}  (${JSON.stringify(a)} vs ${JSON.stringify(e)})`);

const sarah = JSON.parse(readFileSync(new URL('../../walkers/_src/sarah/walk.json', import.meta.url), 'utf8'));
const clone = () => JSON.parse(JSON.stringify(sarah));

console.log('\n=== a well-formed walk passes ===\n');
eq(validateWalk(sarah).length, 0, 'sarah/walk.json is valid: ' + validateWalk(sarah).join('; '));

console.log('\n=== the app\'s rules are the schema\'s rules ===\n');
let w = clone(); w.whispers = [{ at: 300, action: 'placed', energy: 'stillness', clipId: 'stillness-3', lifetimeDays: 30 }];
ok(validateWalk(w).some((e) => /whispers\[0\].at.*7 min/.test(e)), 'a whisper before 7 minutes is refused');
w = clone(); w.cairn = { at: 600, action: 'started' };
ok(validateWalk(w).some((e) => /cairn.at.*12 min/.test(e)), 'a stone before 12 minutes is refused');
w = clone(); w.whispers = [{ at: 900, action: 'placed', energy: 'stillness', clipId: 'courage-1', lifetimeDays: 30 }];
ok(validateWalk(w).some((e) => /clipId.*stillness/.test(e)), 'a clip from another energy is refused');
w = clone(); w.mode = 'seek'; w.intention = null;
ok(validateWalk(w).some((e) => /intention.*seek/.test(e)), 'seek without an intention is refused');
w = clone(); w.features.push('pause-walk');
ok(validateWalk(w).some((e) => /features.*pause-walk/.test(e)), 'an unknown feature id is refused');
w = clone(); w.pauses = [];
ok(validateWalk(w).some((e) => /unknown key.*pauses/.test(e)), 'an unknown top-level key is refused');
w = clone(); w.meditations = [{ at: 600, seconds: 240, rhythm: 'box', guide: 'Narrator' }];
ok(validateWalk(w).some((e) => /guide/.test(e)), 'a voice guide that does not exist is refused');

console.log('\n=== the later additions are enforced too ===\n');
w = clone(); w.mode = 'seek'; w.seek = null;
ok(validateWalk(w).some((e) => /seek.*required/.test(e)), 'seek mode without a seek object is refused');
w = clone(); w.mode = 'honor'; w.honor = null;
ok(validateWalk(w).some((e) => /honor.*required/.test(e)), 'honor mode without an honor object is refused');
w = clone(); w.route[w.route.length - 1] = { lat: 45.0766, lon: -92.8063, alt: 210 };
ok(validateWalk(w).some((e) => /endLandmark/.test(e)), 'a far end without an endLandmark is refused');
w = clone(); w.route[w.route.length - 1] = { lat: 45.0766, lon: -92.8063, alt: 210 }; w.place.endLandmark = 'Pioneer Park, Stillwater';
eq(validateWalk(w).length, 0, 'a far end with an endLandmark passes');
w = clone(); w.locale = 'fr-FR';
ok(validateWalk(w).some((e) => /locale/.test(e)), 'an unsupported locale is refused');
w = clone(); w.weather.condition = 'sleet';
ok(validateWalk(w).some((e) => /weather.condition/.test(e)), 'an unknown weather condition is refused');
w = clone(); w.recordings[0].seconds = 0;
ok(validateWalk(w).some((e) => /recordings\[0\].seconds/.test(e)), 'a recording of zero seconds is refused');
w = clone(); w.recentWalks = [1, 2, 3, 4].map(() => ({ date: '2027-03-13', weatherCondition: 'clear', preview: 'x' }));
ok(validateWalk(w).some((e) => /recentWalks.*3/.test(e)), 'more than three recent walks is refused');
w = clone(); w.threadsDossier = 'nope';
ok(validateWalk(w).some((e) => /threadsDossier/.test(e)), 'a threads dossier without its header is refused');
w = clone(); w.directives = ['a', 'b', 'c', 'd', 'e'];
ok(validateWalk(w).some((e) => /directives.*4/.test(e)), 'more than four directives is refused');
w = clone(); w.place.timeZone = 'Mars/Olympus';
ok(validateWalk(w).some((e) => /timeZone/.test(e)), 'a bad IANA zone is refused');
w = clone(); w.start = '2027-03-14T06:40:00';
ok(validateWalk(w).some((e) => /start/.test(e)), 'a start without an offset is refused');
w = clone(); w.route = w.route.slice(0, 5);
ok(validateWalk(w).some((e) => /route.*8/.test(e)), 'a route under 8 points is refused');
w = clone(); w.photos = [{}]; w.narrativeArc = null;
ok(validateWalk(w).some((e) => /narrativeArc/.test(e)), 'photos without a narrative arc are refused');
ok(Array.isArray(NUMBERS) && NUMBERS[14] === 'fourteen', 'NUMBERS is exported');

console.log('\n=== start agrees with the place ===\n');
w = clone(); w.start = '2027-03-14T06:40:00-06:00';
ok(validateWalk(w).some((e) => /start.*2027-03-14T06:40:00.*offset there is -05:00/.test(e)), 'a Chicago March 14 start at -06:00 is refused, naming -05:00');
w = clone(); w.start = '2027-02-30T06:40:00-06:00';
ok(validateWalk(w).some((e) => /start/.test(e)), 'an impossible date is refused');
w = clone(); w.pronoun = 'xe';
ok(validateWalk(w).some((e) => /pronoun.*she \| he \| they/.test(e)), 'a pronoun outside she | he | they is refused');
w = clone(); w.route = w.route.slice(0, 1);
ok(validateWalk(w).some((e) => /route.*at least 8/.test(e)), 'a one-point route is refused');

console.log('\n=== time is the walk\'s own, not the build machine\'s ===\n');
eq(localTime('2027-08-12T07:10:00Z', 'America/Chicago'), '2:10', '07:10Z is 2:10 in Stillwater in August');
eq(localDate('2027-08-12T03:10:00Z', 'America/Chicago'), '2027-08-11', 'the local date, not the UTC date');
eq(localClock('2027-03-14T06:40:00-05:00', 'America/Chicago'), '6:40am', 'clock reads like a person');

console.log('\n=== reading time is a walk ===\n');
eq(walkMinutesSpelled(2800), 'A fourteen-minute walk', '2,800 words at 200/min');
eq(walkMinutesSpelled(150), 'A one-minute walk', 'never zero');

console.log(`\npassed: ${passed}\nfailed: ${failed}`);
if (failures.length) { console.log('\nfailures:'); failures.forEach((f) => console.log('  - ' + f)); }
process.exit(failed ? 1 : 0);
