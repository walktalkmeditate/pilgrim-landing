// A developer page: every phone screen and variant, beside the app's own
// screenshot where one exists. Not deployed; run by hand:
//   node scripts/walkers/screen-gallery.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { SCREENS, journeyQuote } from './screens/index.mjs';
import { phoneFrame } from './screens/phone.mjs';
import { parseScreen } from './story-cards.mjs';
import { htmlText } from '../sunpath/escape.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

const load = (slug, file) => {
  const f = path.join(ROOT, 'walkers/_src', slug, file);
  return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null;
};

export const GALLERY = [
  { label: 'Start: Wander', slug: 'sarah', screen: 'start', ref: 'assets/screenshots/01_walk_start.png' },
  { label: 'Search transcriptions', slug: 'sarah', screen: 'search hands', screens: { search: load('sarah', 'screens.json')?.search } },
  { label: 'Set Your Intention', slug: 'sarah', screen: 'intent' },
  { label: 'Active walk', slug: 'sarah', screen: 'active', ref: 'assets/screenshots/02_active_walk.png' },
  { label: 'Active walk, starting (the greeting)', slug: 'ben', screen: 'active greeting' },
  { label: 'Active walk, meditating', slug: 'maya', screen: 'active meditating' },
  { label: 'Active walk, Honor', slug: 'john', screen: 'active honor' },
  { label: 'Active walk, Honor on a pilgrimage stage', slug: 'tomas', screen: 'active honor' },
  { label: 'Active walk, Seek', slug: 'amara', screen: 'active seek' },
  { label: 'Active walk, Seek, starting (the greeting)', slug: 'amara', screen: 'active seek greeting' },
  { label: 'Active walk, turning-day kanji', slug: 'walter', screen: 'active kanji' },
  { label: 'Active walk, Seek on a turning day', slug: 'amara', screen: 'active seek kanji' },
  { label: 'Walk Options', slug: 'ben', screen: 'options' },
  { label: 'Walk Options, Seek', slug: 'amara', screen: 'options seek-anew' },
  { label: 'Leave a Whisper, Courage for a week', slug: 'ben', screen: 'options whisper' },
  { label: 'Leave a Whisper, Stillness for a month', slug: 'priya', screen: 'options whisper' },
  { label: 'Place a Stone, new cairn', slug: 'rosa', screen: 'options stone new' },
  { label: 'Place a Stone, add to a cairn', slug: 'ben', screen: 'options stone add' },
  { label: 'Drop a Waypoint', slug: 'rosa', screen: 'options waypoint', screens: { options: { waypoint: 'Grateful' } } },
  { label: 'Meditation', slug: 'maya', screen: 'meditate', ref: 'assets/screenshots/03_meditation.png' },
  { label: 'Meditation Options', slug: 'maya', screen: 'meditate options' },
  { label: 'Meditation Options, Box with Breeze', slug: 'maya', screen: 'meditate options rhythm:box voice:breeze' },
  { label: 'Meditation Options, no rhythm', slug: 'daniel', screen: 'meditate options rhythm:none' },
  { label: 'Honor, Choose a way', slug: 'tomas', screen: 'honor' },
  { label: 'Honor, shared with you', slug: 'john', screen: 'honor shared' },
  { label: 'Honor, walk one of yours again', slug: 'rosa', screen: 'honor mine' },
  { label: 'Honor, the pilgrimage catalog', slug: 'john', screen: 'honor pilgrimage' },
  { label: 'Honor, a pilgrimage route', slug: 'tomas', screen: 'honor pilgrimage' },
  { label: 'Honor, the stage morning card', slug: 'tomas', screen: 'honor morning' },
  { label: 'Seek, how long do you have', slug: 'amara', screen: 'seek duration' },
  { label: 'Seek, the clearings', slug: 'amara', screen: 'seek map' },
  { label: 'Walk summary', slug: 'sarah', screen: 'summary', ref: 'assets/screenshots/04_walk_summary.png' },
  { label: 'Summary, scrolled to the elevation profile', slug: 'elijah', screen: 'summary elevation', ref: 'assets/screenshots/05_walk_stats.png' },
  { label: 'Summary, Insights', slug: 'maya', screen: 'summary insights', ref: 'assets/screenshots/06_walk_activity.png' },
  { label: 'Summary, Mark this walk', slug: 'ben', screen: 'summary mark' },
  { label: 'Summary, Mark this walk, Peaceful', slug: 'elijah', screen: 'summary mark' },
  { label: 'Summary, Reliquary', slug: 'grace', screen: 'summary reliquary' },
  { label: 'Summary, in their steps', slug: 'john', screen: 'summary honor' },
  { label: 'Summary, in their steps, arrival after you', slug: 'john', screen: 'summary honor after:9' },
  { label: 'Summary, the stage you walked', slug: 'tomas', screen: 'summary honor' },
  { label: 'Summary, The Seeking', slug: 'amara', screen: 'summary seek' },
  { label: 'Summary, after sharing', slug: 'elijah', screen: 'summary shared expires:moon on:2026-11-08' },
  { label: 'Etegami postcard', slug: 'tomas', screen: 'keepsake etegami' },
  { label: 'Goshuin, the seal book', slug: 'rosa', screen: 'keepsake goshuin', ref: 'assets/screenshots/08_goshuin.png' },
  { label: 'Goshuin, a ringed seal', slug: 'rosa', screen: 'keepsake goshuin ringed nth:270' },
  { label: 'Share Journey', slug: 'grace', screen: 'share' },
  { label: 'Share Journey, a walk with waypoints', slug: 'rosa', screen: 'share' },
  { label: 'Share Journey, Reliquary Photos on', slug: 'grace', screen: 'share photos expires:season on:2026-10-11' },
  { label: 'Share Journey, Walk with me, Interactive', slug: 'grace', screen: 'share interactive expires:cycle' },
  { label: 'Share Journey, Interactive, with the day it expires', slug: 'grace', screen: 'share interactive expires:cycle on:2026-04-12' },
  { label: 'Share Journey: trim (same form as Interactive, cropped to the trim toggle)', slug: 'grace', screen: 'share trim' },
  { label: 'Create Your Own, empty', slug: 'ben', screen: 'custom' },
  { label: 'Create Your Own, filled', slug: 'grace', screen: 'custom filled', screens: { custom: { title: 'Letter home', instruction: 'Write this walk as a Sunday letter to my mother in Lagos, in my voice. Start with Dear Mummy, like I did at school. Use what I said and what I photographed.' } } },
  { label: 'Create Your Own, typed (a new style)', slug: 'ben', screen: 'custom typed', screens: { custom: load('ben', 'screens.json')?.custom } },
  { label: 'Voice Recordings', slug: 'sarah', screen: 'voice' },
  { label: 'AI Prompts', slug: 'sarah', screen: 'prompts' },
  { label: 'Prompt detail', slug: 'sarah', screen: 'detail' },
  { label: 'Settings, the top', slug: 'rosa', screen: 'settings', ref: 'assets/screenshots/09_settings.png' },
  { label: 'Settings, Voice: Dynamic Voice', slug: 'sarah', screen: 'settings voice:dynamic-voice' },
  { label: 'Settings, Voice: Thought Threads', slug: 'sarah', screen: 'settings voice:thought-threads' },
  { label: 'Settings, Voice: Auto-transcribe', slug: 'priya', screen: 'settings voice:auto-transcribe' },
  { label: 'Settings, Voice: Auto-transcribe on, Voice Guide on (screens.json fixture)', slug: 'priya', screen: 'settings voice:auto-transcribe', screens: { settings: { 'auto-transcribe': true, 'voice-guide': true } } },
  { label: 'Settings, Voice Guide: Guide Packs', slug: 'maya', screen: 'settings voice-guide:guide-packs' },
  { label: 'Settings, Practice: Celestial awareness', slug: 'daniel', screen: 'settings practice:celestial-awareness' },
  { label: 'Settings, Practice: Celestial awareness on (screens.json fixture)', slug: 'daniel', screen: 'settings practice:celestial-awareness', screens: { settings: { 'celestial-awareness': true } } },
  { label: 'Settings, Practice: Auto-play nearby whispers', slug: 'daniel', screen: 'settings practice:auto-play-whispers' },
  { label: 'Settings, Practice: Gather walk photos', slug: 'grace', screen: 'settings practice:gather-photos' },
  { label: 'Settings, Practice: Begin with intention', slug: 'tomas', screen: 'settings practice:begin-with-intention' },
  { label: 'Settings, Appearance: Constellation', slug: 'daniel', screen: 'settings appearance:constellation' },
  { label: 'Settings, Sounds: Soundscape', slug: 'daniel', screen: 'settings sounds:soundscape' },
  { label: 'Settings, Sounds: Soundscape, Evening Crickets (screens.json fixture)', slug: 'daniel', screen: 'settings sounds:soundscape', screens: { settings: { soundscape: 'evening-crickets' } } },
  { label: 'Settings, Voice: Recordings with a count (screens.json fixture)', slug: 'priya', screen: 'settings voice:auto-transcribe', screens: { settings: { recordings: 12, recordingsMB: 31.4 } } },
  { label: 'Settings, Sounds: Meditation bells', slug: 'maya', screen: 'settings sounds:meditation' },
  { label: 'Settings, Data: View My Journey', slug: 'walter', screen: 'settings data:view-journey' },
  { label: 'Settings, Data: Export My Data', slug: 'walter', screen: 'settings data:export' },
];

function phone(entry, screensFor) {
  const walk = load(entry.slug, 'walk.json');
  const s = parseScreen(entry.screen);
  const ctx = { walk, screens: entry.screens || screensFor(entry.slug) || {}, prompt: 'Your prompt text appears here, exactly as the app writes it.', imperial: walk.locale === 'en-US', journeyQuote: journeyQuote(walk) };
  const body = SCREENS[s.id].render(ctx, s.params);
  const ref = entry.ref ? `<img class="g-ref" src="/${entry.ref}" alt="App screenshot: ${htmlText(entry.label)}">` : '<p class="g-noref">No screenshot: check in the Simulator</p>';
  return `<section class="g-item"><h2>${htmlText(entry.label)} <code>${htmlText(entry.slug)} · ${htmlText(entry.screen)}</code></h2>`
    + `<div class="g-pair"><div class="g-slot">${phoneFrame(`<div class="ph-sc is-on" data-screen="${s.key}">${body}</div>`, { clock: '9:41' })}</div>${ref}</div></section>`;
}

export function renderGallery(entries, { screensFor = () => ({}) } = {}) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Phone screen gallery</title>
<link rel="stylesheet" href="/css/styles.css"><link rel="stylesheet" href="/css/walkers-base.css"><link rel="stylesheet" href="/css/walkers-story.css">
<style>body{background:#15130F;color:#F0EBE1;padding:32px;font-family:Lato,sans-serif}.g-item{margin:0 0 56px}.g-item h2{font:600 15px Lato,sans-serif;margin:0 0 12px}.g-item code{color:#948E88;font-weight:400}
.g-pair{display:flex;gap:32px;align-items:flex-start;flex-wrap:wrap}.g-slot{position:relative;width:322px;height:690px}.g-slot .s-phone{position:relative;right:auto;top:auto;bottom:auto;transform:none;opacity:1}.g-ref{width:300px;border-radius:24px}.g-noref{color:#948E88;font-size:13px;width:300px}</style>
</head><body class="walker walker-story"><svg width="0" height="0" style="position:absolute"><defs><g id="s-base"></g><path id="s-walked" d=""></path></defs></svg>
<h1>Phone screen gallery</h1>${entries.map((e) => phone(e, screensFor)).join('\n')}</body></html>\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = path.join(ROOT, 'docs/walkers/redesign/screen-gallery.html');
  writeFileSync(out, renderGallery(GALLERY, { screensFor: (slug) => load(slug, 'screens.json') || {} }));
  console.log('wrote', path.relative(ROOT, out));
}
