import { htmlText } from '../../sunpath/escape.mjs';
import { tabBar } from './start.mjs';
import { RHYTHMS, RHYTHM_SLUGS } from './rhythms.mjs';

// PracticeSummaryHeader (season, "N walks · N mi") is deliberately absent from the top of Settings: its counts are archive-wide.
export const STRINGS = ['Settings', 'Voice', 'Speaking and listening', 'Voice Guide', 'Spoken prompts during walks and meditation', 'Guide Packs',
  'Dynamic Voice', 'Enhance clarity of your voice recordings', 'Auto-transcribe', 'Convert recordings to text after each walk',
  'Thought Threads', 'Weave recurring themes from your recordings into AI prompts',
  'Practice', 'How you walk', 'Begin with intention', 'Set an intention before each walk', 'Celestial awareness',
  'Moon phases, planetary hours, and zodiac during walks', 'Zodiac system', 'Tropical', 'Sidereal', 'Units', 'Metric', 'Imperial',
  'km · min/km · m · °C', 'mi · min/mi · ft · °F', 'Walk with the collective', 'Add your footsteps to the path',
  'Auto-play nearby whispers', 'Hear whispers left by other pilgrims as you walk near them', 'Gather walk photos',
  'Find photos you took along each walk and pin them to the route. Photos stay in Apple Photos — never copied or uploaded.',
  'Atmosphere', 'Look and feel', 'Appearance', 'Auto', 'Light', 'Dark', 'Constellation', 'Sounds', 'Bells, haptics, and ambient soundscapes',
  'Bells & Soundscapes', 'Match the system setting', 'Parchment background, ink text', 'Easy on the eyes for evening walks',
  'A quiet night sky, with drifting stars',
  'Packs', 'Volume', 'Guide Volume', 'Soundscape during guide', 'Breeze', 'Drift', 'Dusk', 'Ember', 'River', 'Sage', 'Stone',
  'A gentle questioner who walks beside you', 'A lighthearted wanderer who doesn\'t take any of this too seriously',
  'A quiet voice drawn to the edges of what you can perceive', 'A warm presence who finds something worth celebrating in every step',
  'A steady narrator who reminds you that everything is moving, including you', 'A wise companion who walks with you in silence and speaks with care',
  'A grounded voice that speaks rarely and means every word',
  'Haptic with bells', 'Walk', 'Start bell', 'End bell', 'Seek', 'Sonar', 'Sonar Volume', 'A quiet ping that guides seek walks, tightening as a clearing nears.',
  'Meditation', 'Soundscape', 'Breath rhythm', ...RHYTHMS.map(([name]) => name), 'Bells', 'Echo Chime', 'Gentle Harp', 'Clear Ring', 'Temple Bell', 'Warm Guitar', 'Burma Bell', 'Yoga Chime',
  'Ocean Waves', 'Morning Birds', 'Crackling Fire', 'Evening Crickets', 'Deep Forest', 'Rain Forest', 'Gentle Stream', 'Recordings', 'recording', 'recordings', ' • ', ' MB',
  'Data', 'Walks', 'Export My Data', 'Import Data',
  'Export creates a .pilgrim archive with all your walks, transcriptions, and settings. Import restores walks from a .pilgrim file.',
  'View My Journey', 'Edit My Journey',
  'View renders your walks at view.pilgrimapp.org. Edit opens edit.pilgrimapp.org for in-browser editing. Your walk data is not uploaded; the JSON is injected into the browser via the JS bridge.'];

const TARGETS = {
  'voice:dynamic-voice': 'dynamic-voice',
  'voice:thought-threads': 'thought-threads',
  'voice:auto-transcribe': 'auto-transcribe',
  'voice-guide:guide-packs': 'guide-packs',
  'practice:celestial-awareness': 'celestial-awareness',
  'practice:auto-play-whispers': 'auto-play-whispers',
  'practice:gather-photos': 'gather-photos',
  'practice:begin-with-intention': 'begin-with-intention',
  'appearance:constellation': 'constellation',
  'sounds:soundscape': 'soundscape',
  'sounds:meditation': 'meditation',
  'data:view-journey': 'view-journey',
  'data:export': 'export'
};

export const TOGGLE_DEFAULTS = {
  'voice-guide': false,
  'dynamic-voice': true,
  'auto-transcribe': false,
  'thought-threads': true,
  'begin-with-intention': false,
  'celestial-awareness': false,
  collective: false,
  'auto-play-whispers': true,
  'gather-photos': false,
  sounds: true,
  haptic: true,
  'seek-sonar': true
};

const PACKS = [
  ['Breeze', 'A gentle questioner who walks beside you', 'wind'],
  ['Drift', 'A lighthearted wanderer who doesn\'t take any of this too seriously', 'cloud'],
  ['Dusk', 'A quiet voice drawn to the edges of what you can perceive', 'moon'],
  ['Ember', 'A warm presence who finds something worth celebrating in every step', 'flame'],
  ['River', 'A steady narrator who reminds you that everything is moving, including you', 'waves'],
  ['Sage', 'A wise companion who walks with you in silence and speaks with care', 'book'],
  ['Stone', 'A grounded voice that speaks rarely and means every word', 'mountain']
];

// UserPreferences.appearanceMode: "system" by default; the row with the check is the chosen mode.
export const APPEARANCE_MODES = ['auto', 'light', 'dark', 'constellation'];
const APPEARANCE = [
  ['Auto', 'Match the system setting', 'half'],
  ['Light', 'Parchment background, ink text', 'sun'],
  ['Dark', 'Easy on the eyes for evening walks', 'moon'],
  ['Constellation', 'A quiet night sky, with drifting stars', 'sparkle']
];

const GLYPH = {
  half: '<circle cx="8" cy="8" r="5.5"/><path class="f" d="M8 2.5a5.5 5.5 0 010 11z"/>',
  sun: '<circle cx="8" cy="8" r="2.8"/><path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M3.4 12.6l1.4-1.4M11.2 4.8l1.4-1.4"/>',
  moon: '<path d="M12.5 10.2A5.6 5.6 0 015.8 3.5a5.6 5.6 0 106.7 6.7z"/>',
  sparkle: '<path d="M8 1.5l1.4 4.6 4.6 1.4-4.6 1.4L8 13.5 6.6 8.9 2 7.5l4.6-1.4z"/>',
  wind: '<path d="M2 6h7.5a2 2 0 10-2-2M2 9.5h10a2 2 0 11-2 2M2 12.5h4"/>',
  cloud: '<path d="M4.5 12a3 3 0 01-.3-6 4 4 0 017.6 1 2.6 2.6 0 01-.3 5z"/>',
  flame: '<path d="M8 14a4 4 0 01-3-6.6c.6 1 1.3 1.3 1.9 1.4C6.5 6.5 7.3 3.6 9 2c0 3 3.1 4.2 3.1 7A4 4 0 018 14z"/>',
  waves: '<path d="M1.5 5.5c1.5-1.5 3-1.5 4.5 0s3 1.5 4.5 0 2.5-1.5 4 0M1.5 9c1.5-1.5 3-1.5 4.5 0s3 1.5 4.5 0 2.5-1.5 4 0M1.5 12.5c1.5-1.5 3-1.5 4.5 0s3 1.5 4.5 0 2.5-1.5 4 0"/>',
  book: '<path d="M2.5 3.5c2-.8 4-.5 5.5.8v9c-1.5-1.3-3.5-1.6-5.5-.8zM13.5 3.5c-2-.8-4-.5-5.5.8v9c1.5-1.3 3.5-1.6 5.5-.8z"/>',
  mountain: '<path d="M1.5 13.5L6 5l3 5.5 1.5-2.5 4 5.5z"/>'
};

const BELLS = { 'echo-chime': 'Echo Chime', 'gentle-harp': 'Gentle Harp', 'clear-ring': 'Clear Ring', 'temple-bell': 'Temple Bell', 'warm-guitar': 'Warm Guitar', 'burma-bell': 'Burma Bell', 'yoga-chime': 'Yoga Chime' };
const SOUNDSCAPES = { 'ocean-waves': 'Ocean Waves', 'morning-birds': 'Morning Birds', 'crackling-fire': 'Crackling Fire', 'evening-crickets': 'Evening Crickets', 'deep-forest': 'Deep Forest', 'rain-forest': 'Rain Forest', 'gentle-stream': 'Gentle Stream' };
export const SOUND_DEFAULTS = { walkStartBell: 'echo-chime', walkEndBell: 'gentle-harp', meditationStartBell: 'temple-bell', meditationEndBell: 'yoga-chime', soundscape: 'gentle-stream' };
export const SOUND_TABLES = { walkStartBell: ['bell', BELLS], walkEndBell: ['bell', BELLS], meditationStartBell: ['bell', BELLS], meditationEndBell: ['bell', BELLS], soundscape: ['soundscape', SOUNDSCAPES] };

const fail = (walk, message) => { throw new Error(`${walk.slug}: ${message}`); };
const text = (value) => htmlText(value);
const glyph = (name) => `<svg class="ph-sti" viewBox="0 0 16 16">${GLYPH[name]}</svg>`;
const check = '<svg class="ph-tick ph-tick--stone" viewBox="0 0 12 12"><path d="M2 6.5l3 3 5-7"/></svg>';
const download = '<svg class="ph-tick ph-tick--dl" viewBox="0 0 12 12"><circle cx="6" cy="6" r="4.6"/><path d="M6 3.6v3.8M4.2 5.8L6 7.6l1.8-1.8"/></svg>';

function parseRow(walk, params) {
  if (params.length > 1) fail(walk, `settings takes one row, got "${params.join(' ')}"`);
  if (!params.length) return '';
  if (!(params[0] in TARGETS)) fail(walk, `unknown settings row "${params[0]}" (allowed: ${Object.keys(TARGETS).join(', ')})`);
  return params[0];
}

function parseToggles(walk, screens) {
  const given = screens?.settings;
  if (given === undefined) return { ...TOGGLE_DEFAULTS };
  if (!given || typeof given !== 'object' || Array.isArray(given)) fail(walk, 'settings in screens.json must be an object: {"settings": {"<row>": true}}');
  for (const [key, value] of Object.entries(given)) {
    if (key in SOUND_DEFAULTS || key === 'recordings' || key === 'recordingsMB' || key === 'appearance' || key === 'breathRhythm') continue;
    if (!(key in TOGGLE_DEFAULTS)) fail(walk, `unknown toggle "${key}" in screens.json "settings" (allowed: ${[...Object.keys(TOGGLE_DEFAULTS), ...Object.keys(SOUND_DEFAULTS), 'recordings', 'recordingsMB'].join(', ')})`);
    if (typeof value !== 'boolean') fail(walk, `settings toggle "${key}" in screens.json must be true or false`);
  }
  const toggles = { ...TOGGLE_DEFAULTS };
  for (const key of Object.keys(TOGGLE_DEFAULTS)) if (key in given) toggles[key] = given[key];
  return toggles;
}

function parseSounds(walk, screens) {
  const given = screens?.settings ?? {};
  const names = {};
  for (const [key, fallback] of Object.entries(SOUND_DEFAULTS)) {
    const [kind, table] = SOUND_TABLES[key];
    const id = key in given ? given[key] : fallback;
    if (!(typeof id === 'string' && Object.hasOwn(table, id))) fail(walk, `unknown ${kind} "${id}" for settings "${key}" in screens.json (allowed: ${Object.keys(table).join(', ')})`);
    names[key] = table[id];
  }
  return names;
}

function parseRecordings(walk, screens) {
  const given = screens?.settings ?? {};
  const [count, size] = [given.recordings, given.recordingsMB];
  if (count === undefined && size === undefined) return '';
  if (!Number.isInteger(count) || count < 0) fail(walk, `settings "recordings" in screens.json must be a whole number, 0 or more (got ${JSON.stringify(count)})`);
  if (typeof size !== 'number' || !Number.isFinite(size) || size <= 0) fail(walk, `settings "recordingsMB" in screens.json must be a positive number, given with "recordings" (got ${JSON.stringify(size)})`);
  return `${count} recording${count === 1 ? '' : 's'} • ${size.toFixed(1)} MB`;
}

const mark = (state, key) => (key && state.sel === key ? ' is-sel' : '');
const row = (state, key, inner, extra = '') => `<div class="ph-str${extra}${mark(state, key)}">${inner}</div>`;
const label = (title, description) => `<div><b>${text(title)}</b>${description ? `<span>${text(description)}</span>` : ''}</div>`;
const toggle = (state, key, title, description) => row(state, key, `${label(title, description)}<u class="ph-switch${state.on[key] ? '' : ' is-off'}"></u>`);
const navRow = (state, key, title, detail = '') => row(state, key, `${label(title)}${detail ? `<span class="ph-stv">${text(detail)}</span>` : ''}<i>›</i>`);
const valueRow = (state, key, title, value) => row(state, key, `${label(title)}<span class="ph-stv">${text(value)}</span><i>›</i>`, ' ph-str--v');
const picker = (title, options, selected) => `<div class="ph-str">${label(title)}<span class="ph-seg">${options.map((o) => `<em${o === selected ? ' class="is-on"' : ''}>${text(o)}</em>`).join('')}</span></div>`;
const caption = (value) => `<p class="ph-scap">${text(value)}</p>`;
const divider = '<div class="ph-mdiv"></div>';
const slider = (title, percent) => `<div class="ph-str ph-str--s"><div class="ph-vol"><b>${text(title)}</b><span>${percent}%</span></div><div class="ph-slider"><s style="width:${percent}%"></s></div></div>`;
const card = (title, subtitle, body) => `<div class="ph-stc"><div class="ph-sth"><b>${text(title)}</b><span>${text(subtitle)}</span></div>${body}</div>`;
const group = (header, body, footer = '', selected = false) => `${header ? `<div class="ph-sl">${text(header)}</div>` : ''}<div class="ph-stg${selected ? ' is-sel' : ''}">${body}</div>${footer ? caption(footer) : ''}`;
const page = (title, body, scrolled = false) => `<div class="ph-hdr">${text(title)}</div><div class="ph-st"><div class="ph-stin${scrolled ? ' is-scrolled' : ''}">${body}</div></div>`;
const root = (body) => `<div class="ph-hdr">Settings</div><div class="ph-st"><div class="ph-stin">${body}</div></div>${tabBar('Settings')}`;

function practiceCard(state) {
  const zodiac = state.on['celestial-awareness'] ? picker('Zodiac system', ['Tropical', 'Sidereal'], 'Tropical') : '';
  const units = state.imperial ? 'mi · min/mi · ft · °F' : 'km · min/km · m · °C';
  return card('Practice', 'How you walk',
    toggle(state, 'begin-with-intention', 'Begin with intention', 'Set an intention before each walk')
    + toggle(state, 'celestial-awareness', 'Celestial awareness', 'Moon phases, planetary hours, and zodiac during walks') + zodiac + divider
    + picker('Units', ['Metric', 'Imperial'], state.imperial ? 'Imperial' : 'Metric') + caption(units) + divider
    + toggle(state, 'collective', 'Walk with the collective', 'Add your footsteps to the path')
    + toggle(state, 'auto-play-whispers', 'Auto-play nearby whispers', 'Hear whispers left by other pilgrims as you walk near them')
    + toggle(state, 'gather-photos', 'Gather walk photos', 'Find photos you took along each walk and pin them to the route. Photos stay in Apple Photos — never copied or uploaded.'));
}

function atmosphereCard(state) {
  const [name, , icon] = APPEARANCE[APPEARANCE_MODES.indexOf(state.appearance)];
  const appearance = `<div class="ph-str"><div><b>Appearance</b></div><span class="ph-stv">${glyph(icon)}${name}</span><i>›</i></div>`;
  return card('Atmosphere', 'Look and feel',
    appearance + divider + toggle(state, 'sounds', 'Sounds', 'Bells, haptics, and ambient soundscapes')
    + (state.on.sounds ? navRow(state, 'bells', 'Bells & Soundscapes') : ''));
}

function voiceCard(state) {
  return card('Voice', 'Speaking and listening',
    toggle(state, 'voice-guide', 'Voice Guide', 'Spoken prompts during walks and meditation')
    + (state.on['voice-guide'] ? navRow(state, 'guide-packs', 'Guide Packs') : '') + divider
    + toggle(state, 'dynamic-voice', 'Dynamic Voice', 'Enhance clarity of your voice recordings')
    + toggle(state, 'auto-transcribe', 'Auto-transcribe', 'Convert recordings to text after each walk')
    + toggle(state, 'thought-threads', 'Thought Threads', 'Weave recurring themes from your recordings into AI prompts') + divider
    + navRow(state, 'recordings', 'Recordings', state.recordings));
}

function voiceGuidePage(state) {
  const packs = PACKS.map(([name, tagline, icon], i) => `<div class="ph-str ph-str--p">${glyph(icon)}${label(name, tagline)}${i ? download : check}</div>`).join('');
  return page('Voice Guide',
    group('', toggle({ ...state, sel: '' }, 'voice-guide', 'Voice Guide', ''))
    + group('Packs', packs, '', true)
    + group('Volume', slider('Guide Volume', 80) + slider('Soundscape during guide', 15)));
}

function appearancePage(state) {
  const rows = APPEARANCE.map(([name, description, icon]) => row(state, name === 'Constellation' ? 'constellation' : '', `${glyph(icon)}${label(name, description)}${name.toLowerCase() === state.appearance ? check : ''}`, ' ph-str--p ph-str--a')).join('');
  return page('Appearance', group('', rows));
}

function soundsPage(state) {
  const sonar = toggle(state, 'seek-sonar', 'Sonar', '') + (state.on['seek-sonar'] ? slider('Sonar Volume', 50) : '');
  const rows = group('', toggle(state, 'sounds', 'Sounds', '') + (state.on.sounds ? toggle(state, 'haptic', 'Haptic with bells', '') : ''));
  if (!state.on.sounds) return page('Sounds', rows);
  return page('Sounds', rows
    + group('Walk', valueRow(state, '', 'Start bell', state.names.walkStartBell) + valueRow(state, '', 'End bell', state.names.walkEndBell))
    + group('Seek', sonar, 'A quiet ping that guides seek walks, tightening as a clearing nears.')
    + group('Meditation', valueRow(state, 'meditation', 'Start bell', state.names.meditationStartBell) + valueRow(state, 'meditation', 'End bell', state.names.meditationEndBell)
      + valueRow(state, 'soundscape', 'Soundscape', state.names.soundscape) + valueRow(state, '', 'Breath rhythm', state.rhythm))
    + group('Volume', slider('Bells', 70) + slider('Soundscape', 40)), true);
}

function dataPage(state) {
  return page('Data',
    group('Walks', row(state, 'export', label('Export My Data')) + row(state, '', label('Import Data')),
      'Export creates a .pilgrim archive with all your walks, transcriptions, and settings. Import restores walks from a .pilgrim file.')
    + group('', navRow(state, 'view-journey', 'View My Journey') + navRow(state, '', 'Edit My Journey'),
      'View renders your walks at view.pilgrimapp.org. Edit opens edit.pilgrimapp.org for in-browser editing. Your walk data is not uploaded; the JSON is injected into the browser via the JS bridge.'));
}

export function render({ walk, screens, imperial }, params = []) {
  const target = parseRow(walk, params);
  const appearance = screens?.settings?.appearance ?? 'auto';
  if (!APPEARANCE_MODES.includes(appearance)) fail(walk, `settings "appearance" in screens.json must be one of ${APPEARANCE_MODES.join(', ')} (got ${JSON.stringify(appearance)})`);
  const rhythmSlug = screens?.settings?.breathRhythm ?? 'calm';
  if (!RHYTHM_SLUGS.includes(rhythmSlug)) fail(walk, `settings "breathRhythm" in screens.json must be one of ${RHYTHM_SLUGS.join(', ')} (got ${JSON.stringify(rhythmSlug)})`);
  const state = { sel: target ? TARGETS[target] : '', appearance, rhythm: RHYTHMS[RHYTHM_SLUGS.indexOf(rhythmSlug)][0], on: parseToggles(walk, screens), names: parseSounds(walk, screens), recordings: parseRecordings(walk, screens), imperial };
  const section = target.split(':')[0];
  if (section === 'voice-guide') return voiceGuidePage({ ...state, on: { ...state.on, 'voice-guide': true } });
  if (section === 'appearance') return appearancePage(state);
  if (section === 'sounds') return soundsPage(state);
  if (section === 'data') return dataPage(state);
  if (section === 'voice') return root(voiceCard(state));
  if (section === 'practice') return root(practiceCard(state));
  return root(practiceCard(state) + atmosphereCard(state) + voiceCard(state));
}
