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

console.log(`\npassed: ${passed}\nfailed: ${failed}`);
if (failures.length) { console.log('\nfailures:'); failures.forEach((f) => console.log('  - ' + f)); }
process.exit(failed ? 1 : 0);
