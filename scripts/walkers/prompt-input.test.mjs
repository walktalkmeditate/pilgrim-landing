// Run via: node scripts/walkers/prompt-input.test.mjs
import { readFileSync } from 'node:fs';
import { promptInputFromWalk } from './prompt-input.mjs';
import { assemblePrompt } from './prompt.mjs';
let passed = 0, failed = 0; const failures = [];
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } };

const walk = JSON.parse(readFileSync(new URL('../../walkers/_src/sarah/walk.json', import.meta.url), 'utf8'));
const input = promptInputFromWalk(walk);
const active = walk.durations.walk + walk.durations.talk + walk.durations.meditate;

ok(input.durationSec === active, 'duration is the active total');
ok(input.placeNames.start === walk.place.landmark, 'start place is the landmark the geocoder would print');
ok(input.recordings.length === walk.recordings.length, 'every recording is carried');
ok(new Date(input.recordings[0].timestamp).getTime() === new Date(walk.start).getTime() + walk.recordings[0].at * 1000, 'recording time = start + at');
const words = walk.recordings[0].text.match(/\S+/g).length;
ok(Math.abs(input.recordings[0].wordsPerMinute - words / (walk.recordings[0].seconds / 60)) < 1e-9, 'wpm from words and seconds');
ok(input.routeSpeeds.length === walk.route.length - 1 && input.routeSpeeds.every((v) => v >= 0), 'a speed between each pair of route points');
ok(input.detectedLanguageName === (walk.recordings.length ? 'English' : null), 'English when she spoke');
ok(input.pronoun === walk.pronoun, 'pronoun carried for ingredient labels');
ok(typeof assemblePrompt(input, walk.prompt.style || { custom: walk.prompt.custom }) === 'string', 'the assembled prompt builds from real walk data');

console.log(`\npassed: ${passed}\nfailed: ${failed}`);
if (failures.length) { console.log('\nfailures:'); failures.forEach((f) => console.log('  - ' + f)); }
process.exit(failed ? 1 : 0);
