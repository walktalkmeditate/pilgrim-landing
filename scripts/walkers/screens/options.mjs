import { htmlText } from '../../sunpath/escape.mjs';
import { recordingScreen } from './active.mjs';

export const ENERGIES = [['Presence', '#1C3B4A'], ['Lightness', '#C2A68C'], ['Wonder', '#A8B8BF'], ['Gratitude', '#C7A14F'],
  ['Compassion', '#A8D9D1'], ['Courage', '#C7B887'], ['Stillness', '#B8946B'], ['Play', '#EB8252']];
const EXPIRY = [['1 day', '日', 1], ['1 week', '週', 7], ['1 month', '月', 30]];
const DEFAULT_EXPIRY_DAYS = 7;
const CHIPS = [['Peaceful', 'leaf'], ['Beautiful', 'eye'], ['Grateful', 'heart'], ['Resting', 'seated'], ['Inspired', 'sparkles'], ['Arrived', 'flag']];
export const WAYPOINT_MAX = 50;
const CAIRN_TIERS = [[108, 'eternal'], [77, 'sacred'], [42, 'great'], [12, 'large'], [7, 'medium'], [3, 'small'], [0, 'faint']];
const DEFAULT_STONES = 4;

export const STRINGS = ['Options', 'Drop Waypoint', 'Traces', 'Leave a Whisper', 'Place a Stone', 'Unlocks at 7 min', 'Unlocks at 12 min',
  'Seek', 'Sonar', 'Sonar Volume', 'Seek Anew',
  'Duration', '1 day', '1 week', '1 month', '日', '週', '月', 'Choose an energy', ...ENERGIES.map(([n]) => n),
  'Your location is shared anonymously. Whispers expire after the chosen duration. A random message from this category will be placed.', 'Leave Whisper',
  'Start a new cairn here', 'Other pilgrims who pass this way can add their stones', 'Your location is shared anonymously. Cairns are permanent landmarks.',
  'Place Stone', 'Add your stone to this cairn', 'stone', 'stones',
  'Drop a Waypoint', ...CHIPS.map(([n]) => n), 'Custom note', 'Mark', 'Cancel'];

const ICON = {
  waypoint: '<path d="M10 17s-5-4.5-5-8.5a5 5 0 0 1 10 0C15 12.5 10 17 10 17z"/><circle cx="10" cy="8.5" r="1.8"/>',
  whisper: '<path d="M3 14c4 1 9-1 12-8M3 10c3 .5 6-.5 8-4"/>',
  stone: '<path d="M2 16l5-9 3 4 3-5 5 10z"/>',
  anew: '<path d="M16 10a6 6 0 0 1-10.4 4M4 10a6 6 0 0 1 10.4-4"/><path d="M14.5 2.5v4h-4M5.5 17.5v-4h4"/>',
  sonar: '<circle cx="10" cy="10" r="1.6"/><path d="M6.5 6.5a5 5 0 0 0 0 7M13.5 6.5a5 5 0 0 1 0 7M4 4a8.5 8.5 0 0 0 0 12M16 4a8.5 8.5 0 0 1 0 12"/>',
  leaf: '<path d="M4 16C4 8 9 4 16 4c0 7-4 12-12 12zM4 16l7-7"/>',
  eye: '<path d="M2 10c3-5 13-5 16 0-3 5-13 5-16 0z"/><circle cx="10" cy="10" r="2.2"/>',
  heart: '<path d="M10 17S3 12 3 7.5A3.5 3.5 0 0 1 10 6a3.5 3.5 0 0 1 7 1.5C17 12 10 17 10 17z"/>',
  seated: '<circle cx="9" cy="4" r="1.6"/><path d="M8 8h3l1 4h3M8 8l-1 5h4l1 4"/>',
  sparkles: '<path d="M10 3l1.6 5.4L17 10l-5.4 1.6L10 17l-1.6-5.4L3 10l5.4-1.6z"/>',
  flag: '<path d="M5 3v14M5 4h10l-2 3 2 3H5"/>',
  check: '<path d="M4.5 10.5l3.5 3.5 7.5-8"/>'
};
const icon = (name) => `<svg class="ph-oi" viewBox="0 0 20 20">${ICON[name]}</svg>`;

function row(name, title, subtitle, { off = false } = {}) {
  return `<div class="ph-orow${off ? ' is-off' : ''}">${icon(name)}<div><b>${title}</b>${subtitle ? `<span>${subtitle}</span>` : ''}</div><i>›</i></div>`;
}

function seekSection() {
  return '<div class="ph-ocap">Seek</div>'
    + `<div class="ph-orow ph-orow--toggle"><svg class="ph-oi" viewBox="0 0 20 20">${ICON.sonar}</svg><div><b>Sonar</b></div><u class="ph-switch"></u></div>`
    + '<div class="ph-orow ph-orow--vol"><div class="ph-vol"><b>Sonar Volume</b><span>50%</span></div><div class="ph-slider"><s></s></div></div>'
    + row('anew', 'Seek Anew');
}

function optionsList(walk) {
  return row('waypoint', 'Drop Waypoint')
    + (walk.mode === 'seek' ? seekSection() : '')
    + '<div class="ph-ocap">Traces</div>'
    + row('whisper', 'Leave a Whisper', 'Unlocks at 7 min', { off: true })
    + row('stone', 'Place a Stone', 'Unlocks at 12 min', { off: true });
}

function placedWhisper(walk) {
  const placed = (walk.whispers || []).find((w) => w.action === 'placed');
  if (!placed) return null;
  const energy = ENERGIES.find(([name]) => name.toLowerCase() === placed.energy);
  if (!energy) throw new Error(`${walk.slug}: options whisper: unknown energy "${placed.energy}"`);
  if (!EXPIRY.some(([, , days]) => days === placed.lifetimeDays)) throw new Error(`${walk.slug}: options whisper: lifetimeDays ${placed.lifetimeDays} is not one of the app's durations (1, 7, 30)`);
  return { energy: energy[0], days: placed.lifetimeDays };
}

function whisperSheet(walk) {
  const chosen = placedWhisper(walk);
  const days = chosen ? chosen.days : DEFAULT_EXPIRY_DAYS;
  const picker = EXPIRY.map(([label, kanji, d]) => `<span class="${d === days ? 'is-sel' : ''}"><i>${kanji}</i>${label}</span>`).join('');
  const energies = ENERGIES.map(([name, color]) => `<div class="ph-en${chosen?.energy === name ? ' is-sel' : ''}" style="--en:${color}"><svg class="ph-oi" viewBox="0 0 20 20"><circle cx="10" cy="10" r="7.5"/><path d="M8 6.8l5 3.2-5 3.2z"/></svg>`
    + `<svg class="ph-oi ph-oi--w" viewBox="0 0 20 20">${ICON.whisper}</svg><b>${name}</b>${chosen?.energy === name ? `<svg class="ph-en-ck" viewBox="0 0 20 20">${ICON.check}</svg>` : ''}</div>`).join('');
  return '<div class="ph-osheet ph-osheet--large"><div class="ph-grab"></div><div class="ph-sheet-t">Leave a Whisper</div>'
    + `<div class="ph-ocap">Duration</div><div class="ph-expiry">${picker}</div>`
    + `<div class="ph-ocap">Choose an energy</div><div class="ph-energies">${energies}</div>`
    + '<p class="ph-opriv">Your location is shared anonymously. Whispers expire after the chosen duration. A random message from this category will be placed.</p>'
    + `<div class="ph-obtn${chosen ? '' : ' is-off'}">Leave Whisper</div></div>`;
}

function tierFor(count) { return CAIRN_TIERS.find(([min]) => count >= min)[1]; }

function stoneSheet(add, stones) {
  const body = add
    ? `<img class="ph-cairn" src="/assets/traces/cairn-${tierFor(stones + 1)}.svg" alt=""><div class="ph-count"><b>${stones}</b> <span>${stones === 1 ? 'stone' : 'stones'}</span></div><p class="ph-obody">Add your stone to this cairn</p>`
    : '<img class="ph-cairn ph-cairn--new" src="/assets/traces/cairn-faint.svg" alt=""><p class="ph-obody">Start a new cairn here</p><p class="ph-osub">Other pilgrims who pass this way can add their stones</p>';
  return `<div class="ph-osheet"><div class="ph-grab"></div><div class="ph-sheet-t">Place a Stone</div><div class="ph-stone">${body}`
    + '<p class="ph-opriv">Your location is shared anonymously. Cairns are permanent landmarks.</p><div class="ph-obtn">Place Stone</div></div></div>';
}

function waypointSheet(label) {
  const preset = CHIPS.some(([name]) => name === label);
  const chips = CHIPS.map(([name, glyph]) => `<div class="ph-chip${name === label ? ' is-sel' : ''}">${icon(glyph)}${name}</div>`).join('');
  const typed = label && !preset ? label.slice(0, WAYPOINT_MAX) : '';
  return `<div class="ph-osheet"><div class="ph-grab"></div><div class="ph-sheet-t">Drop a Waypoint</div><div class="ph-chips">${chips}</div>`
    + `<div class="ph-note">${typed ? `<span>${htmlText(typed)}</span>` : '<span class="ph-ph">Custom note</span>'}<em class="${typed ? 'is-on' : ''}">Mark</em></div>`
    + `<div class="ph-notecount">${typed.length}/${WAYPOINT_MAX}</div><div class="ph-ocancel">Cancel</div></div>`;
}

export function render(ctx, params = []) {
  const { walk, screens } = ctx;
  const key = params.join(' ');
  const behind = `<div class="ph-dimmed">${recordingScreen(ctx)}</div><div class="ph-dim"></div>`;
  const listSheet = (large) => `<div class="ph-osheet${large ? ' ph-osheet--large' : ''}"><div class="ph-grab"></div><div class="ph-sheet-t">Options</div><div class="ph-orows">${optionsList(walk)}</div></div>`;
  if (key === '') return behind + listSheet(false);
  if (key === 'whisper') return behind + whisperSheet(walk);
  if (key === 'stone new' || key === 'stone add') return behind + stoneSheet(key === 'stone add', screens?.options?.stones ?? DEFAULT_STONES);
  if (key === 'waypoint') return behind + waypointSheet(screens?.options?.waypoint || '');
  if (key === 'seek-anew') {
    if (walk.mode !== 'seek') throw new Error(`${walk.slug}: options seek-anew needs a Seek walk`);
    return behind + listSheet(true);
  }
  throw new Error(`${walk.slug}: unknown options variant "${key}" (allowed: whisper, stone new, stone add, waypoint, seek-anew, or none)`);
}
