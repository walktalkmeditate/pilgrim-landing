import { writeFileSync } from 'fs';
import { execSync } from 'child_process';
const out = execSync('node docs/walkers/writing/drafts/ben/route.mjs 2760').toString().trim().split('\n');
const route = JSON.parse(out[out.length - 1]);
const instruction = "Ninety days ago at intake I wrote a letter to myself on lined paper. The first line was: Ben, I don't know what to tell you. Write back to that guy for me, from tonight. Use what's in this walk. Keep it plain, like a work order. No slogans, no speeches, no congratulations. He wouldn't believe any of it anyway. Tell him where I walked, what time it was, and that the cold was real.";
const walk = {
  slug: 'ben', name: 'Ben', pronoun: 'he', chapter: 2,
  sentence: 'Ben is ninety days sober.',
  seoTitle: 'Ninety days sober: Ben walks a winter night in Stillwater',
  description: "On his ninetieth sober night, a furnace repairman walks through a Stillwater snowfall at the hour he used to spend at the bar, past its window and up the bluff. A composite story of early sobriety and a winter night walk.",
  firstLine: "Ben Lindqvist spent February on his knees in other people's basements.",
  place: { name: 'Stillwater, Minnesota', landmark: 'Chestnut and Main, by the Stillwater Lift Bridge', lat: 45.0563, lon: -92.8058, timeZone: 'America/Chicago' },
  locale: 'en-US',
  start: '2026-02-26T21:30:00-06:00',
  light: 'night', mode: 'wander', intention: null,
  distance: 3666, ascent: 51, steps: 4880,
  durations: { walk: 2740, talk: 20, meditate: 0 },
  weather: { condition: 'snow', tempC: -9, humidity: 0.86, windMps: 2.2 },
  celestial: null, seek: null, honor: null,
  photos: [], narrativeArc: null, recentWalks: [], threadsDossier: null, directives: null,
  route,
  recordings: [{ at: 1993, seconds: 20, text: "Okay. It's ten o'clock. Bit after. This is about when I'd be ordering another one. I'm up on the hill, by the, uh, the big rock. My feet are cold. That's the report." }],
  meditations: [], waypoints: [],
  whispers: [{ at: 540, action: 'placed', energy: 'courage', clipId: 'courage-1', lifetimeDays: 7 }],
  cairn: { at: 1457, action: 'added' },
  mark: 'transformative',
  sounds: [{ kind: 'whisper', id: 'courage-3', label: 'You already know the answer' }],
  prompt: { custom: { title: 'Letter to day one', instruction } },
  tomorrow: [
    'Go out at the hour that is hardest, and choose Wander.',
    'Walk until the hour is over. The line will bring you home.',
    'Where you nearly turned back, leave a whisper for the next person.',
    'Afterwards, write your own prompt in your own words.'
  ],
  features: ['mode-wander', 'cairn-add', 'whisper-place', 'mark-walk', 'ai-prompt-custom', 'weather', 'voice-record'],
  crossings: [{ with: 'rosa', kind: 'cairn', note: "Ben adds the second stone to the cairn Rosa started at the granite boulder where her road on the bluff turns back, thirty-nine days after her, at night. He doesn't know whose it is." }],
  care: { line: "If you're carrying something like Ben, you don't have to carry it alone.", resource: { name: 'SAMHSA National Helpline', url: 'https://www.samhsa.gov/find-help/national-helpline', text: 'free and confidential, 1-800-662-4357, any hour.' } }
};
console.log('instruction chars', instruction.length);
writeFileSync('walkers/_src/ben/walk.json', JSON.stringify(walk, null, 2) + '\n');
