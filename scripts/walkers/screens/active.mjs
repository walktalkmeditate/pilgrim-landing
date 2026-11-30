import { htmlText } from '../../sunpath/escape.mjs';
import { turningForDate } from '../turnings.mjs';
import { localDate } from '../walk-schema.mjs';

export const KANJI = { 'spring equinox': '春分', 'summer solstice': '夏至', 'autumn equinox': '秋分', 'winter solstice': '冬至' };
export const WALK_GREETING = {
  clear: 'A clear day for wandering', partlyCloudy: 'Walking under shifting skies', overcast: 'Soft light on the path',
  lightRain: 'Walking into the rain', heavyRain: 'The sky walks with you', thunderstorm: 'Thunder on the horizon',
  snow: 'Snow on the path', fog: 'Walking into the mist', wind: 'The wind at your back', haze: 'A hazy veil over the world'
};
export const SEEK_GREETING = {
  clear: 'A clear day for seeking', partlyCloudy: 'Seeking under shifting skies', overcast: 'Soft light on the search',
  lightRain: 'The rain joins your seeking', heavyRain: 'The sky seeks with you', thunderstorm: 'Thunder over the unknown',
  snow: 'Snow over the hidden way', fog: 'Fog seeking fog', wind: 'The wind knows the way', haze: 'The unknown behind its veil'
};
export const STRINGS = ['every step is enough', 'Distance', 'Steps', 'Ascent', 'Walk', 'Talk', 'Meditate', 'Record', 'Stop', 'End',
  'Time', 'Remaining', 'you walked their way', 'you walked the stage', 'the whole way, in their steps', 'continue',
  '春分', '夏至', '秋分', '冬至', ...Object.values(WALK_GREETING), ...Object.values(SEEK_GREETING)];
const VARIANTS = ['meditating', 'honor', 'seek', 'kanji', 'greeting'];

function distanceZero({ imperial }) { return imperial ? '0.00 mi' : '0.00 km'; }

export const MAP_BUTTONS = '<div class="ph-mbtn ph-mbtn--l">···</div><div class="ph-mbtn ph-mbtn--r">✕</div>';

function mapSvg(extras, tall) {
  return `<svg class="ph-mini${tall ? ' ph-mini--full' : ''}" data-live="mini" viewBox="-170 -170 340 340" preserveAspectRatio="xMidYMid slice"><rect x="-50000" y="-50000" width="100000" height="100000" class="ph-mini-bg"/><use href="#s-base"/><use href="#s-walked"/>${extras}<circle data-live="mini-puck" r="7" class="ph-mini-puck"/></svg>` + MAP_BUTTONS;
}

function expandedSheet({ walk, imperial }, meditating) {
  const zero = imperial ? ['0.00 mi', '0 ft'] : ['0.00 km', '0 m'];
  const walkCol = meditating ? '<div class="ph-walkcol">' : '<div class="ph-walkcol is-act">';
  const medCol = meditating ? '<div class="ph-medcol is-act">' : '<div class="ph-medcol">';
  return `<div class="ph-walk"><div class="ph-grab"></div><div class="ph-timer" data-live="timer">0:00</div>`
    + `<div class="ph-under">${htmlText(walk.intention || 'every step is enough')}</div>`
    + `<div class="ph-row"><div><b data-live="distance">${zero[0]}</b><span>Distance</span></div><div><b data-live="steps">0</b><span>Steps</span></div><div><b data-live="ascent">${zero[1]}</b><span>Ascent</span></div></div>`
    + `<div class="ph-row ph-row--t">${walkCol}<i>🚶</i><b data-live="walk-time">0:00</b><span>Walk</span></div><div class="ph-talkcol"><i>𝄃𝄃</i><b data-live="talk-time">0:00</b><span>Talk</span></div>${medCol}<i>◌</i><b data-live="meditate-time">0:00</b><span>Meditate</span></div></div>`
    + `<div class="ph-btns"><div class="ph-ab ph-med"><svg viewBox="0 0 20 20"><path d="M10 3a5 5 0 0 0-5 5c0 2 1 3 2 4v4h6v-2h2v-3l1.5-.5L15 8a5 5 0 0 0-5-5z"/></svg>Meditate</div>`
    + `<div class="ph-ab ph-rec"><svg viewBox="0 0 20 20"><rect x="7.5" y="2.5" width="5" height="9" rx="2.5"/><path d="M4.5 9a5.5 5.5 0 0 0 11 0M10 14.5V17"/></svg><span data-live="rec-label">Record</span></div>`
    + `<div class="ph-ab ph-end"><svg viewBox="0 0 20 20"><rect x="5" y="5" width="10" height="10" rx="1.5"/></svg>End</div></div></div>`;
}

function honorCard(walk, imperial) {
  const { honor } = walk;
  if (!honor.arrived) return '';
  const stage = !!honor.stageLabel;
  const walked = (walk.distance / (imperial ? 1609.344 : 1000)).toFixed(2) + (imperial ? ' mi' : ' km');
  return `<div class="ph-hcard" data-live="hcard"><b>${stage ? 'you walked the stage' : 'you walked their way'}</b>`
    + `<span>${htmlText(stage ? honor.stageLabel : honor.wayTitle)}</span>`
    + `<small>${stage ? walked : 'the whole way, in their steps'}</small><em>continue</em></div>`;
}

function minimizedSheet(ctx, { honor, kanji }) {
  const { walk } = ctx;
  const zero = distanceZero(ctx);
  const full = (walk.distance / (ctx.imperial ? 1609.344 : 1000)).toFixed(2) + (ctx.imperial ? ' mi' : ' km');
  const third = honor ? `<div><b data-live="remaining">${full}</b><span>Remaining</span></div>` : '<div><b data-live="steps">0</b><span>Steps</span></div>';
  return `<div class="ph-walk ph-walk--min">${kanji ? `<div class="ph-kanji">${kanji}</div>` : ''}${honor ? honorCard(walk, ctx.imperial) : ''}<div class="ph-grab"></div>`
    + (walk.intention ? `<div class="ph-under">${htmlText(walk.intention)}</div>` : '')
    + `<div class="ph-row ph-row--min"><div><b data-live="timer">0:00</b><span>Time</span></div><div><b data-live="distance">${zero}</b><span>Distance</span></div>${third}</div></div>`;
}

function turningKanji(walk) {
  const turning = turningForDate(localDate(walk.start, walk.place.timeZone), walk.place.timeZone);
  if (!turning) throw new Error(`${walk.slug}: active kanji, but ${localDate(walk.start, walk.place.timeZone)} is no solstice or equinox`);
  return KANJI[turning.name];
}

function recording(ctx, { honor = false, seek = false, greeting = false, kanji = null } = {}) {
  const { walk } = ctx;
  if (honor && !walk.honor) throw new Error(`${walk.slug}: active honor needs walk.honor`);
  const extras = (seek ? '<circle class="ph-fog-halo" cx="34" cy="-62" r="34"/><circle class="ph-fog" cx="34" cy="-62" r="27"/>' : '')
    + (honor ? '<circle class="ph-companion" cx="-30" cy="-44" r="3"/>' : '');
  return mapSvg(extras, true)
    + (greeting ? `<div class="ph-greet">${(seek ? SEEK_GREETING : WALK_GREETING)[walk.weather.condition]}</div>` : '')
    + minimizedSheet(ctx, { honor, kanji });
}

export const recordingScreen = (ctx) => recording(ctx);

export function render(ctx, params = []) {
  const { walk } = ctx;
  const flags = new Set();
  for (const p of params) {
    if (!VARIANTS.includes(p)) throw new Error(`${walk.slug}: unknown active variant "${p}" (allowed: ${VARIANTS.join(', ')})`);
    flags.add(p);
  }
  if (flags.has('meditating') && flags.size > 1) throw new Error(`${walk.slug}: active meditating does not combine with ${[...flags].filter((f) => f !== 'meditating').join(' ')}`);
  if (flags.has('meditating') || flags.size === 0) return mapSvg('', false) + expandedSheet(ctx, flags.has('meditating'));
  // The greeting fades after 3.5 s (ActiveWalkView.triggerWeatherGreeting), so it is its own variant.
  if (flags.has('greeting') && !walk.weather) throw new Error(`${walk.slug}: active greeting needs walk.weather`);
  return recording(ctx, { honor: flags.has('honor'), seek: flags.has('seek'), greeting: flags.has('greeting'), kanji: flags.has('kanji') ? turningKanji(walk) : null });
}
