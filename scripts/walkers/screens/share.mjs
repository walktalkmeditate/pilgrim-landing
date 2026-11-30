import { htmlText } from '../../sunpath/escape.mjs';
import { EXPIRY, ISO_DATE } from './summary-sections.mjs';

export const STRINGS = ['Share Walk', 'Cancel', 'Share these details', 'Distance', 'Duration', 'Elevation', 'Walk / Meditation / Talk', 'Steps',
  'Waypoints', 'place', 'places', 'you marked', 'Reliquary Photos', 'photo', 'photos', 'you pinned', 'Photos will be visible to anyone with the link.',
  'm meditation', 'm reflection',
  'Walk with me', 'Interactive', 'Viewers walk your route on a living map — your recordings play where you made them, photos appear where you took them. Recordings and full-size photos upload over your connection.',
  'Anyone with the link can walk it there.', 'No recordings on this walk — the page will carry your route, photos, and moments.',
  'Trim start & end', 'Keeps the first and last 150 m off the shared map — including photos and waymarkers there.', 'This walk is too short to trim.',
  'Reflection', '“A few words about this walk...', '/ 140', 'This walk lives for', '1 moon', '1 season', '1 cycle', '月', '季', '巡', 'Expires'];

const DEFAULT_EXPIRY = 'season';
const TRIM_METERS = 150;
const TRIM_NEEDS_METERS = TRIM_METERS * 4;
const MIN_TRIM_POINTS = 4;
const THUMB = { w: 254, h: 110 };
const VARIANTS = ['interactive', 'trim', 'photos'];

const fail = (walk, message) => { throw new Error(`${walk.slug}: ${message}`); };

function parseParams(walk, params) {
  const [first, ...rest] = params;
  const variant = VARIANTS.includes(first) ? first : '';
  const keyed = variant ? rest : params;
  const opts = { variant, expires: DEFAULT_EXPIRY };
  const seen = new Set();
  for (const p of keyed) {
    const [key, ...value] = p.split(':');
    const v = value.join(':');
    const valid = (key === 'expires' && v in EXPIRY) || (key === 'on' && ISO_DATE.test(v) && !Number.isNaN(Date.parse(v)));
    if (!valid) fail(walk, `unknown share variant "${params.join(' ')}" (param "${p}")`);
    if (seen.has(key)) fail(walk, `share param "${p}" is not valid (given twice)`);
    seen.add(key);
    opts[key] = v;
  }
  return opts;
}

const activeSeconds = ({ durations }) => durations.walk + durations.talk + durations.meditate;

function detailRows(walk, imperial) {
  const km = walk.distance / 1000;
  const minutes = Math.floor(activeSeconds(walk) / 60);
  const [hours, mins] = [Math.floor(minutes / 60), minutes % 60];
  const breakdown = [walk.durations.meditate > 0 ? `${Math.floor(walk.durations.meditate / 60)}m meditation` : null,
    walk.durations.talk > 0 ? `${Math.floor(walk.durations.talk / 60)}m reflection` : null].filter(Boolean).join(', ');
  const rows = [
    ['Distance', walk.distance > 0 ? (imperial ? `${(walk.distance / 1609.344).toFixed(1)} mi` : `${km.toFixed(1)} km`) : '', true],
    ['Duration', activeSeconds(walk) > 0 ? (hours > 0 ? `${hours}h ${mins}m` : `${mins}m`) : '', true],
    ['Elevation', walk.ascent > 1 ? (imperial ? `${Math.floor(walk.ascent * 3.28084)} ft` : `${Math.floor(walk.ascent)} m`) : '', true],
    ['Walk / Meditation / Talk', breakdown, true],
    ['Steps', walk.steps > 0 ? walk.steps.toLocaleString('en-US') : '', false]
  ];
  if (walk.waypoints.length) rows.push(['Waypoints', `${walk.waypoints.length} ${walk.waypoints.length === 1 ? 'place' : 'places'} you marked`, false]);
  return rows;
}

const toggle = (on) => `<u class="ph-switch ph-switch--moss${on ? '' : ' is-off'}"></u>`;
const label = (text) => `<div class="ph-sl">${htmlText(text)}</div>`;
const detailRow = ([title, value, on]) => `<div class="ph-trow"><div><b>${title}</b>${value ? `<span>${htmlText(value)}</span>` : ''}</div>${toggle(on)}</div>`;

function thumbnail(walk) {
  const lats = walk.route.map((p) => p.lat), lons = walk.route.map((p) => p.lon);
  const [minLat, maxLat, minLon, maxLon] = [Math.min(...lats), Math.max(...lats), Math.min(...lons), Math.max(...lons)];
  const scale = Math.min(THUMB.w / (maxLon - minLon || Infinity), THUMB.h / (maxLat - minLat || Infinity));
  const [offX, offY] = [(THUMB.w - (maxLon - minLon) * scale) / 2, (THUMB.h - (maxLat - minLat) * scale) / 2];
  const pts = walk.route.map((p) => [offX + (p.lon - minLon) * scale, offY + (maxLat - p.lat) * scale]);
  const [start, end] = [pts[0], pts[pts.length - 1]];
  return `<div class="ph-rthumb"><svg viewBox="0 0 ${THUMB.w} ${THUMB.h}" role="img" aria-label="The shape of the walk">`
    + `<path d="M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}" class="ph-rl"/>`
    + `<circle cx="${start[0].toFixed(1)}" cy="${start[1].toFixed(1)}" r="4" class="ph-rs"/><circle cx="${end[0].toFixed(1)}" cy="${end[1].toFixed(1)}" r="4" class="ph-re"/></svg></div>`;
}

function haversine(a, b) {
  const rad = Math.PI / 180;
  const h = Math.sin((b.lat - a.lat) * rad / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lon - a.lon) * rad / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}

function canTrim(route) {
  if (route.length < MIN_TRIM_POINTS) return false;
  const total = route.slice(1).reduce((sum, p, i) => sum + haversine(route[i], p), 0);
  return total >= TRIM_NEEDS_METERS;
}

function details(walk, imperial, interactive) {
  const photos = walk.photos.length;
  const reliquary = photos
    ? `<div class="ph-trow"><div><b>Reliquary Photos</b><span>${photos} ${photos === 1 ? 'photo' : 'photos'} you pinned</span></div>${toggle(interactive)}</div>`
      + (interactive ? '<p class="ph-scap">Photos will be visible to anyone with the link.</p>' : '')
    : '';
  return label('Share these details') + detailRows(walk, imperial).map(detailRow).join('') + reliquary;
}

const switchRow = (title, caption, on, disabled = false) => `<div class="ph-swr${disabled ? ' is-off' : ''}"><div><b>${title}</b><span>${caption}</span></div>${toggle(on)}</div>`;

const INTERACTIVE_CAPTION = 'Viewers walk your route on a living map — your recordings play where you made them, photos appear where you took them. Recordings and full-size photos upload over your connection.';

function interactiveHead(on) {
  return label('Walk with me') + switchRow('Interactive', INTERACTIVE_CAPTION, on);
}

function interactiveBody(walk, on) {
  if (!on) return '';
  const trimmable = canTrim(walk.route);
  const noRecordings = walk.recordings.length ? '' : '<p class="ph-scap">No recordings on this walk — the page will carry your route, photos, and moments.</p>';
  return '<p class="ph-scap">Anyone with the link can walk it there.</p>' + noRecordings
    + switchRow('Trim start &amp; end', trimmable ? 'Keeps the first and last 150 m off the shared map — including photos and waymarkers there.' : 'This walk is too short to trim.', trimmable, !trimmable);
}

const journal = () => label('Reflection') + '<div class="ph-jr"><span>“A few words about this walk...</span></div><div class="ph-notecount">0 / 140</div>';

function expiryPicker(walk, opts) {
  const chips = Object.entries(EXPIRY).map(([key, [text, , kanji]]) => `<span${key === opts.expires ? ' class="is-sel"' : ''}><i>${kanji}</i>${text}</span>`).join('');
  const days = EXPIRY[opts.expires][1];
  const date = opts.on ? new Intl.DateTimeFormat(walk.locale, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(Date.parse(opts.on) + days * 86400000)) : '';
  return label('This walk lives for') + `<div class="ph-expiry">${chips}</div>` + (date ? `<div class="ph-exl">Expires ${date}</div>` : '');
}

export function render({ walk, imperial }, params = []) {
  const opts = parseParams(walk, params);
  // The Reliquary Photos row exists only for a walk with pinned photos (WalkShareView.swift:232, hasPinnedPhotos).
  if (opts.variant === 'photos' && !walk.photos.length) fail(walk, 'share photos needs pinned photos on the walk (the app shows no Reliquary Photos row without them)');
  const interactive = opts.variant !== '';
  const tail = journal() + expiryPicker(walk, opts) + '<div class="ph-obtn">Share Walk</div>';
  const body = {
    '': thumbnail(walk) + details(walk, imperial, false) + interactiveHead(false) + tail,
    interactive: interactiveHead(true) + interactiveBody(walk, true) + tail,
    // The app's trim is a toggle in the Interactive section (InteractiveShareSection.swift:63-77), so this is that state cropped to it.
    trim: interactiveBody(walk, true) + tail,
    // Reliquary Photos switched on by hand (WalkShareView.swift:233-242), scrolled to the details so its caption is in view.
    photos: details(walk, imperial, true) + interactiveHead(false) + tail
  }[opts.variant];
  return '<div class="ph-hdr">Share Walk</div><div class="ph-cancel">Cancel</div>'
    + `<div class="ph-sum ph-sum--top"><div class="ph-sv">${body}</div></div>`;
}
