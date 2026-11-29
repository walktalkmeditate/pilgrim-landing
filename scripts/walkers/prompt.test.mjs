// Run via: node scripts/walkers/prompt.test.mjs   (and again under TZ=Pacific/Auckland)
import { assemblePrompt, lunarPhase, promptIngredients } from './prompt.mjs';
let passed = 0, failed = 0; const failures = [];
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } };
const eq = (a, e, l) => {
  if (a === e) return ok(true, l);
  const i = [...a].findIndex((ch, k) => ch !== e[k]);
  ok(false, `${l}\n      first difference at ${i}:\n      got:      ${JSON.stringify(a.slice(Math.max(0, i - 40), i + 60))}\n      expected: ${JSON.stringify(e.slice(Math.max(0, i - 40), i + 60))}`);
};

const durham = {
  locale: 'en-GB', timeZone: 'Europe/London', pronoun: 'she',
  startDate: '2027-03-14T06:40:00Z', durationSec: 2460, distanceM: 4180,
  weather: { condition: 'fog', temperatureC: 3, humidity: 0.9, windSpeedMps: 1.2 },
  mode: 'wander', intention: 'Let the chapter speak.',
  placeNames: { start: 'Prebends Bridge, Durham' },
  routeSpeeds: [], pauses: [], ascentM: 31, descentM: 29,
  waypoints: [{ label: 'Inspired', timestamp: '2027-03-14T07:05:00Z', lat: 54.77412, lon: -1.57943 }],
  photos: [],
  recordings: [{ text: 'the chapter starts at the river, not the kitchen', timestamp: '2027-03-14T06:59:00Z',
                 startCoordinate: { lat: 54.7753, lon: -1.5849 }, wordsPerMinute: 112.4 }],
  meditations: [{ startDate: '2027-03-14T07:10:00Z', endDate: '2027-03-14T07:14:00Z', durationSec: 240 }],
  recentWalks: [], threadsDossier: null, directives: [], detectedLanguageName: 'English'
};

const GOLDEN = [
  "A walker spoke these words into the open air while moving through the world. They are raw material — fragments of observation, feeling, and thought gathered by a body in motion. This was a walk begun before the day claimed its shape, with stillness folded into it.",
  "\n\n---\n\n**Context:** Walk duration: 41 minutes | Distance: 4.2 km | Time: early morning on 14 Mar 2027 at 06:40 | Moon: Waxing Crescent (38% illumination) | Weather: Foggy, 3°C, humidity 90%, calm",
  "\n\n**About this practice:** This walk was a wander — no destination, no goal; the path chose itself.",
  "\n\n**The walker's intention:** \"Let the chapter speak.\"\nThis intention was set deliberately before the walk began. It represents what the walker chose to carry with them. Let it be the lens through which you interpret everything below.",
  "\n\n**Location:** Near Prebends Bridge, Durham",
  "\n\n**Elevation:** climbed 31 m, descended 29 m.",
  "\n\n**Waypoints marked during walk:**\n[07:05, GPS: 54.77412, -1.57943] Inspired",
  "\n\n**Walking Transcription:**\n\n[06:59] [GPS: 54.77530, -1.58490] [~112 wpm, measured] the chapter starts at the river, not the kitchen",
  "\n\n**Detected language:** English",
  "\n\n**Meditation Sessions:**\n\n[07:10 – 07:14] Meditated for 4 min 0 sec",
  "\n\n---\n\nTransform these walking fragments into something creative. You might compose a poem, write a short prose piece, create a series of haiku, or craft a brief narrative. Let the rhythm of the walk inform the rhythm of the writing. Preserve the essence but elevate the expression. Ground your response in the walker's stated intention: 'Let the chapter speak.'. Return to it. Help them see how their walk — its pace, its pauses, its moments — spoke to this purpose.",
  "\n\n**How to respond:**\n- Reply with the piece itself — no introduction, no explanation of your choices.\n- Let the walk's rhythm shape the form; brevity is welcome.\n- Respond in the language the walker speaks in the transcription.\n- If more than one voice appears in the transcription, honor it as a conversation — attend to what happened between the speakers, and never guess at names.\n- Draw only on what this walk actually holds — never invent details, events, or memories that are not in the context above."
].join('');

console.log('\n=== the whole prompt, as the app would copy it ===\n');
eq(assemblePrompt(durham, 'creative'), GOLDEN, 'Durham creative walk matches the hand-assembled golden');

console.log('\n=== moon is the app\'s moon ===\n');
const m = lunarPhase(new Date('2027-03-14T06:40:00Z'));
ok(m.name === 'Waxing Crescent' && Math.round(m.illumination * 100) === 38, 'waxing crescent, 38%');

console.log('\n=== silence changes every voice ===\n');
const silent = { ...durham, recordings: [], detectedLanguageName: null };
const s = assemblePrompt(silent, 'journaling');
ok(s.startsWith('The following is a walk taken without voice recordings.'), 'silent preamble');
ok(s.includes("written in second person ('You walked...')"), 'silent instruction');
ok(s.includes('- Keep the entry in second person, as a witness would write it.'), 'silent journaling rule');
ok(!s.includes('Respond in the language'), 'no language rule without speech');
ok(!s.includes('**Walking Transcription:**') && !s.includes('**Detected language:**'), 'no transcript sections');

console.log('\n=== a custom style is the standard preamble and the walker\'s own words ===\n');
const c = assemblePrompt(durham, { custom: { title: 'Letter home', instruction: '  Write this walk as a letter to my mother.\t' } });
ok(c.startsWith('These are voice recordings captured during a walk, transcribed as spoken.'), 'standard speech preamble');
ok(c.includes("\n\n---\n\nWrite this walk as a letter to my mother. Ground your response"), 'instruction trimmed of spaces and tabs, intention suffix kept');
ok(!c.includes('Letter home'), 'the title never enters the prompt');
ok(c.includes('**How to respond:**\n- Respond in the language'), 'no style rules, shared lines only');

console.log('\n=== the walk\'s character ===\n');
const night = { ...durham, startDate: '2027-08-12T07:10:00Z', timeZone: 'America/Chicago', durationSec: 3900, meditations: [] };
ok(assemblePrompt(night, 'contemplative').includes('This was a long walk into the night — the kind where thought thins out and something quieter takes over'), 'long, into the night (2:10am in Stillwater)');
const brief = { ...durham, startDate: '2027-03-14T13:00:00Z', durationSec: 600, meditations: [] };
ok(assemblePrompt(brief, 'gratitude').includes('This was a brief walk, taken anyway — brevity is not smallness.'), 'brief walk at midday');
const plain = { ...durham, startDate: '2027-03-14T13:00:00Z', durationSec: 1800, meditations: [] };
ok(!/This was/.test(assemblePrompt(plain, 'gratitude')), 'no note when nothing is notable');

console.log('\n=== practices ===\n');
const seek = { ...durham, mode: 'seek', seekStory: { arrivalTimes: ['2027-03-14T07:00:00Z', '2027-03-14T09:30:00Z'] } };
ok(assemblePrompt(seek, 'reflective').includes(' 2 clearings were found — the first in the early morning, the last in the morning.'), 'seek with two clearings');
const stage = { ...durham, mode: 'honor', honorStory: { wayTitle: null, arrived: true, routeName: 'Camino Francés', stageLabel: 'stage 12 of 33' } };
ok(assemblePrompt(stage, 'contemplative').includes(' The route: Camino Francés. The stage: stage 12 of 33. The end of the stage was reached.'), 'pilgrimage stage');

console.log('\n=== en-US formats ===\n');
const us = { ...durham, locale: 'en-US', timeZone: 'America/Chicago', startDate: '2027-03-14T11:40:00Z', distanceM: 4180, weather: { condition: 'clear', temperatureC: 3 } };
const u = assemblePrompt(us, 'creative');
ok(u.includes('Distance: 2.6 mi'), 'miles for en-US');
ok(u.includes('on Mar 14, 2027 at 6:40 AM'), 'US medium date, " at ", narrow no-break space before AM');
ok(u.includes('Weather: Clear, 37°F'), 'Fahrenheit for en-US');
ok(u.includes('**Elevation:** climbed 102 ft, descended 95 ft.'), 'feet for en-US');

console.log('\n=== what went in, for the page ===\n');
const ing = promptIngredients(durham);
ok(ing[0] === 'Weather and moon' && ing.includes('What she said, transcribed') && ing.includes('Her intention'), 'ingredients name what is present: ' + ing.join(' · '));
ok(!ing.includes('Her pace'), 'and not what is absent');


console.log('\n=== portable directives and pace ===\n');
const speedsOf = (...runs) => runs.flatMap(([n, v]) => Array(n).fill(v));
const words = (n, w) => Array(n).fill(w).join(' ');
const attend = (i) => assemblePrompt(i, 'creative');
const long = { ...durham, durationSec: 3600, meditations: [] };

const still = attend({ ...long, directives: null, routeSpeeds: speedsOf([20, 0.1], [20, 1.2]) });
ok(still.includes('- The route shows about 30 minutes of stillness in one place — ask what held the walker there.'), 'stillness: 3600s x 20/40 = 30 minutes');
const explained = attend({ ...long, directives: null, routeSpeeds: speedsOf([20, 0.1], [20, 1.2]), meditations: [{ startDate: '2027-03-14T07:10:00Z', endDate: '2027-03-14T07:42:00Z', durationSec: 1920 }] });
ok(!explained.includes('minutes of stillness'), 'stillness is suppressed when a 32 min meditation explains it');
ok(!attend({ ...long, directives: null, routeSpeeds: speedsOf([29, 0.1]) }).includes('stillness'), 'stillness needs 30 speeds');

const quick = attend({ ...long, directives: null, routeSpeeds: speedsOf([20, 1.0], [10, 1.5]) });
ok(quick.includes("- The walker's pace quickened by 50% in the final third — something carried them; notice what."), 'paceShift quickened by 50%');
const slow = attend({ ...long, directives: null, routeSpeeds: speedsOf([20, 1.0], [10, 0.6]) });
ok(slow.includes("- The walker's pace slowed by 40% in the final third — something slowed them; notice what."), 'paceShift slowed by 40%');
ok(!attend({ ...long, directives: null, routeSpeeds: speedsOf([20, 1.0], [10, 1.1]) }).includes('final third'), 'paceShift stays quiet under 20%');

const talk = (text, wpm, t) => ({ text, timestamp: t, startCoordinate: { lat: 54.77, lon: -1.58 }, wordsPerMinute: wpm });
const pair = (a, b, wa, wb) => ({ ...long, directives: null, recordings: [talk(a, wa, '2027-03-14T06:50:00Z'), talk(b, wb, '2027-03-14T07:20:00Z')] });
const full = words(26, 'walking');
ok(attend(pair(full, full, 100, 120)).includes('- The walker spoke faster by the last recording than the first — attend to what moved between them.'), 'speaking faster at +20%');
ok(attend(pair(full, full, 100, 80)).includes('- The walker spoke more slowly by the last recording than the first — attend to what moved between them.'), 'speaking more slowly at -20%');
ok(!attend(pair(full, full, 100, 110)).includes('by the last recording than the first'), 'speaking rate stays quiet at +10%');
const contractions13 = words(13, "don't");
const contractions12 = words(12, "don't");
ok(attend(pair(contractions13, full, 100, 120)).includes('spoke faster'), "13 x don't is 26 letter-words, enough to judge");
ok(!attend(pair(contractions12, full, 100, 120)).includes('by the last recording than the first'), "12 x don't is 24 letter-words, too few to judge");

const everything = attend({ ...long, directives: null, routeSpeeds: speedsOf([10, 0.1], [20, 1.0], [10, 1.5]),
  recordings: [talk(full, 100, '2027-03-14T06:50:00Z'), talk(full, 130, '2027-03-14T07:20:00Z')] });
const at = (t) => everything.indexOf(t);
ok(at('about 15 minutes of stillness') > 0 && at('quickened by 50%') > at('about 15 minutes of stillness') && at('spoke faster') > at('quickened by 50%'), 'directives come in order: stillness, paceShift, speaking rate');
ok((everything.match(/\n- (The route shows|The walker's pace|The walker spoke)/g) || []).length === 3, 'all three portable directives, none beyond');

const speedsForStill = speedsOf([20, 0.1], [20, 1.2]);
ok(!attend({ ...long, directives: [], routeSpeeds: speedsForStill }).includes('**Attend to:**'), 'directives: [] means none, even when the route would give one');
ok(attend({ ...long, directives: null, routeSpeeds: speedsForStill }).includes('\n\n**Attend to:**\n- The route shows'), 'directives: null means computed');
ok(attend({ ...long, directives: ['Look at the river.'] }).includes('\n\n**Attend to:**\n- Look at the river.'), 'supplied directives pass through');

const steady = [...speedsOf([5, 1], [5, 2]), 0.1];
const paced = { ...durham, directives: [], routeSpeeds: steady };
ok(attend(paced).includes('\n\n**Pace:** Average 11:06 min/km (range: 8:20 min/km–16:40 min/km)'), 'pace in min/km, fastest first');
ok(attend({ ...paced, locale: 'en-US' }).includes('\n\n**Pace:** Average 17:52 min/mi (range: 13:24 min/mi–26:49 min/mi)'), 'pace in min/mi for en-US');
ok(!attend({ ...paced, routeSpeeds: speedsOf([9, 1], [5, 0.1]) }).includes('**Pace:**'), 'no pace under 10 moving speeds');

console.log(`\npassed: ${passed}\nfailed: ${failed}`);
if (failures.length) { console.log('\nfailures:'); failures.forEach((f) => console.log('  - ' + f)); }
process.exit(failed ? 1 : 0);
