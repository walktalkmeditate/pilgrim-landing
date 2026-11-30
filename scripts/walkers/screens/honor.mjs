import { htmlText } from '../../sunpath/escape.mjs';
import { WEATHER_LABELS } from '../prompt.mjs';
import { render as renderStart } from './start.mjs';
import { CATALOG, ROUTES, MORNINGS } from './pilgrimages.mjs';

export const ROUTE_IDS = { 'Camino Francés': 'camino-frances' };
const WEATHER_WORDS = Object.fromEntries(Object.entries(WEATHER_LABELS).map(([key, label]) => [key, label.toLowerCase()]));
// The app's own estimate before any save (PilgrimageTilesManager.swift): packs × seedBytesPerPack.
// Camino Francés at open-pilgrimages v1.13.0: 62 z11 packs over every stage's 500 m corridor
// (WayGeometry.corridor, PilgrimageTilesDescriptors.tileCount) × 4,000,000 bytes = 248 MB.
const MAPS_ESTIMATE_MB = { 'camino-frances': 248 };
const M_PER_MILE = 1609.344;
const FT_PER_M = 1 / 0.3048;

export const STRINGS = ['Choose a way', 'Close', 'Shared with you', 'no ways yet. Accept a shared walk, or walk one of yours again.',
  'Your own walks', 'Walk one of yours again', 'A pilgrimage', 'Walk a pilgrimage',
  'A route from the open-pilgrimages dataset, walked one stage at a time.', 'From a shared walk', 'paste a walk link', 'Open',
  'A walk someone shared with you, from walk.pilgrimapp.org.', 'Walk again',
  'walk somewhere first. Any walk with a route can be walked again.',
  'Pilgrimages', 'few places marked yet', 'stages', 'On your phone', 'start with stage 1', 'Stages', 'Save maps for the way',
  'up', 'hours', 'to', 'walk', 'maps saved for today', ...Object.values(WEATHER_WORDS),
  ...CATALOG.flatMap((group) => [group.name, ...group.routes.flatMap((r) => [r.name, r.country])]),
  ...Object.values(ROUTES).flatMap((route) => [route.summary, ...route.stages.map(([name]) => name)]),
  ...Object.values(MORNINGS).flatMap((stages) => Object.values(stages).flatMap((m) => [m.theme, m.narrative, ...m.warnings]))];

const grouped = (value) => value.toLocaleString('en-US', { maximumFractionDigits: 2 });
const distance = (km, imperial) => (imperial ? `${grouped(km * 1000 / M_PER_MILE)} mi` : `${grouped(km)} km`);
const altitude = (meters, imperial) => (imperial ? `${grouped(meters * FT_PER_M)} ft` : `${grouped(meters)} m`);

function stageFacts([, km, gain, hoursMin, hoursMax, difficulty], imperial) {
  const hours = hoursMin === hoursMax ? `${hoursMin} hours` : `${hoursMin} to ${hoursMax} hours`;
  return [distance(km, imperial), `${altitude(gain, imperial)} up`, hours, difficulty].filter(Boolean).join(' · ');
}

function weatherParagraph({ weather }, imperial) {
  if (!weather) return '';
  const temperature = imperial ? `${Math.round(weather.tempC * 9 / 5 + 32)}°F` : `${Math.round(weather.tempC)}°C`;
  return `<p class="ph-hfoot">${WEATHER_WORDS[weather.condition]}, ${temperature}</p>`;
}

const bar = (title, { left = 'Close', right = '' } = {}) =>
  `<div class="ph-hbar"><em>${left}</em><div class="ph-sheet-t">${htmlText(title)}</div>${right}</div>`;
const nav = (label) => `<div class="ph-orow"><div><b>${label}</b></div><i>›</i></div>`;
const caption = (text) => `<div class="ph-ocap">${text}</div>`;
const foot = (text) => `<p class="ph-hfoot">${text}</p>`;

function sharedSection(walk, hasWay) {
  const body = hasWay
    ? `<div class="ph-orow"><div><b>${htmlText(walk.honor.wayTitle)}</b></div></div>`
    : foot('no ways yet. Accept a shared walk, or walk one of yours again.');
  return caption('Shared with you') + body;
}

function chooser(walk, hasWay) {
  return `<div class="ph-osheet ph-osheet--large">${bar('Choose a way')}<div class="ph-hlist">`
    + sharedSection(walk, hasWay)
    + caption('Your own walks') + nav('Walk one of yours again')
    + caption('A pilgrimage') + nav('Walk a pilgrimage') + foot('A route from the open-pilgrimages dataset, walked one stage at a time.')
    + caption('From a shared walk')
    + '<div class="ph-orow"><div><b class="ph-ph">paste a walk link</b></div></div><div class="ph-orow is-off"><div><b class="ph-hopen">Open</b></div></div>'
    + foot('A walk someone shared with you, from walk.pilgrimapp.org.')
    + '</div></div>';
}

function ownWalkPicker(title) {
  return '<div class="ph-dim"></div><div class="ph-osheet ph-osheet--nest">' + bar('Walk again')
    + `<div class="ph-hlist"><div class="ph-orow"><div><b>${htmlText(title)}</b></div></div></div></div>`;
}

const plate = (name) => `<span class="ph-hplate">${htmlText(name.slice(0, 1))}</span>`;

function catalogRow(route, imperial) {
  const line = [route.country, distance(route.distanceKm, imperial), `${route.stageCount} stages`].join(' · ');
  return `<div class="ph-hcat">${plate(route.name)}<div><b>${htmlText(route.name)}</b><span>${line}</span>`
    + `${route.sparse ? '<span class="ph-hdim">few places marked yet</span>' : ''}</div></div>`;
}

function catalogSheet(imperial) {
  const groups = CATALOG.map((group) => caption(htmlText(group.name)) + group.routes.map((r) => catalogRow(r, imperial)).join('')).join('');
  return `<div class="ph-dim"></div><div class="ph-osheet ph-osheet--nest">${bar('Pilgrimages')}<div class="ph-hlist">${groups}</div></div>`;
}

function routeSheet(walk, imperial) {
  const id = ROUTE_IDS[walk.honor.routeName];
  const route = ROUTES[id];
  if (!route) throw new Error(`${walk.slug}: honor pilgrimage has no route data for "${walk.honor.routeName}"`);
  const entry = CATALOG.flatMap((g) => g.routes).find((r) => r.id === id);
  const stages = route.stages.map((stage, i) => `<div class="ph-hstage"><i></i><div><b>${i + 1}. ${htmlText(stage[0])}</b><span>${stageFacts(stage, imperial)}</span></div></div>`).join('');
  const card = [entry.country, distance(entry.distanceKm, imperial), `${entry.stageCount} stages`].join(' · ');
  return '<div class="ph-dim"></div><div class="ph-osheet ph-osheet--nest">'
    + bar(entry.name, { left: '‹ Pilgrimages', right: '<u class="ph-hmore">···</u>' })
    + `<div class="ph-hlist"><p class="ph-hsum">${htmlText(route.summary)}</p>`
    + `${entry.sparse ? '<p class="ph-hdim">few places marked yet</p>' : ''}<p class="ph-hfacts">${card}</p>`
    + '<div class="ph-obtn is-fog">On your phone</div>'
    + `<div class="ph-hmaps">Save maps for the way · ~${MAPS_ESTIMATE_MB[id]} MB</div>`
    + '<div class="ph-orow"><div><b>start with stage 1</b><span>' + `${entry.stageCount} stages</span></div></div>`
    + caption('Stages') + stages + '</div></div>';
}

function morningCard(walk, imperial) {
  const { stageLabel, routeName } = walk.honor;
  const [, number] = /^stage (\d+) of \d+$/.exec(stageLabel || '') || [];
  const id = ROUTE_IDS[routeName];
  const morning = MORNINGS[id]?.[number - 1];
  if (!morning) throw new Error(`${walk.slug}: honor morning needs a pilgrimage stage with its words (got "${stageLabel}")`);
  const facts = stageFacts(ROUTES[id].stages[number - 1], imperial);
  const warnings = morning.warnings.map((w) => `<p class="ph-hfoot">${htmlText(w)}</p>`).join('');
  return '<div class="ph-osheet ph-osheet--large ph-osheet--solid"><div class="ph-grab"></div><div class="ph-mcard">'
    + `<div class="ph-mtheme">${htmlText(morning.theme)}</div><p class="ph-mnarr">${htmlText(morning.narrative)}</p>`
    + `<p class="ph-hfoot">${facts}</p>${warnings}${weatherParagraph(walk, imperial)}<p class="ph-hfoot">maps saved for today</p></div>`
    + '<div class="ph-mwalk">walk</div></div>';
}

function needs(walk, feature, key) {
  if (!walk.features.includes(feature)) throw new Error(`${walk.slug}: honor ${key} needs a walk that chose it (${feature})`);
}

export function render(ctx, params = []) {
  const { walk, imperial } = ctx;
  const key = params.join(' ');
  const behind = `<div class="ph-dimmed">${renderStart(ctx)}</div><div class="ph-dim"></div>`;
  if (!walk.honor) throw new Error(`${walk.slug}: honor${key ? ' ' + key : ''} needs walk.honor (an Honor walk)`);
  const isShared = walk.features.includes('mode-honor-shared');
  if (key === '') return behind + chooser(walk, isShared);
  if (key === 'shared') { needs(walk, 'mode-honor-shared', key); return behind + chooser(walk, true); }
  if (key === 'mine') { needs(walk, 'mode-honor-again', key); return behind + chooser(walk, false) + ownWalkPicker(walk.honor.wayTitle); }
  if (key === 'pilgrimage') return behind + chooser(walk, isShared) + (walk.honor.routeName ? routeSheet(walk, imperial) : catalogSheet(imperial));
  if (key === 'morning') return behind + morningCard(walk, imperial);
  throw new Error(`${walk.slug}: unknown honor variant "${key}" (allowed: shared, mine, pilgrimage, morning, or none)`);
}
