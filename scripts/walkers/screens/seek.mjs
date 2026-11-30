import { createRequire } from 'node:module';
import { htmlText } from '../../sunpath/escape.mjs';
import { projector, routeOrigin } from '../basemap.mjs';
import { render as renderActive, MAP_BUTTONS } from './active.mjs';

const Core = createRequire(import.meta.url)('../../../js/walkers-story-core.js');

const SAFETY_CAPTION = 'Never trespass, and let your own judgment walk above the pulse. Any clearing may be released — seek anew.';
export const STRINGS = ['How long do you have?', '30 minutes', '1 hour', '2 hours', '3 hours', SAFETY_CAPTION, 'Cancel', 'Begin',
  'Time', 'Distance', 'Steps'];
const PRESETS = [30, 60, 120, 180];
const LABELS = { 30: '30 minutes', 60: '1 hour', 120: '2 hours', 180: '3 hours' };
const LAST_USED_MINUTES = 60;
const GLYPH_PX = 26;
const SCREEN_PX = [322, 690];
const OPEN_MAP_PX = 410;
const OPEN_MAP_CENTER = 315 / 690;

const tick = '<svg class="ph-tick ph-tick--stone" viewBox="0 0 12 12"><path d="M2 6.5l3 3 5-7"/></svg>';

function durationSheet() {
  const rows = PRESETS.map((minutes) => {
    const selected = minutes === LAST_USED_MINUTES;
    return `<div class="ph-dur${selected ? ' is-sel' : ''}"><b>${LABELS[minutes]}</b>${selected ? tick : ''}</div>`;
  }).join('');
  return '<div class="ph-osheet ph-osheet--seek"><div class="ph-grab"></div>'
    + `<div class="ph-sheet-t ph-dur-t">How long do you have?</div><div class="ph-durs">${rows}</div>`
    + `<p class="ph-dur-note">${SAFETY_CAPTION}</p>`
    + '<div class="ph-dur-b"><span>Cancel</span><em>Begin</em></div></div>';
}

function pointAt(points, fraction) {
  const f = Math.min(1, fraction) * (points.length - 1);
  const i = Math.min(points.length - 2, Math.floor(f)), k = f - i;
  return [points[i][0] + (points[i + 1][0] - points[i][0]) * k, points[i][1] + (points[i + 1][1] - points[i][1]) * k];
}

const r1 = (v) => Math.round(v * 10) / 10;

function clearingMap(ctx) {
  const { walk, imperial } = ctx;
  const P = projector(routeOrigin(walk.route));
  const points = walk.route.map((p) => P(p.lat, p.lon));
  const total = walk.durations.walk + walk.durations.talk + walk.durations.meditate;
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const pad = Math.max(60, 0.15 * Math.max(x1 - x0, y1 - y0));
  const [width, height] = [x1 - x0 + 2 * pad, y1 - y0 + 2 * pad];
  const viewHeight = Math.max(height * SCREEN_PX[1] / OPEN_MAP_PX, width * SCREEN_PX[1] / SCREEN_PX[0]);
  const viewWidth = viewHeight * SCREEN_PX[0] / SCREEN_PX[1];
  const vb = [(x0 + x1) / 2 - viewWidth / 2, (y0 + y1) / 2 - OPEN_MAP_CENTER * viewHeight, viewWidth, viewHeight];
  const unit = viewHeight / SCREEN_PX[1];
  const size = r1(GLYPH_PX * unit);
  const line = 'M' + points.map(([x, y]) => `${r1(x)} ${r1(y)}`).join('L');
  const glyphs = walk.seek.arrivals.map((sec) => {
    const [x, y] = pointAt(points, sec / total);
    return `<image class="ph-clearing" data-live="clearing" data-at="${sec}" href="/assets/walkers/seek-clearing.svg" x="${r1(x - size / 2)}" y="${r1(y - size / 2)}" width="${size}" height="${size}"/>`;
  }).join('');
  const [px, py] = points[points.length - 1];
  const map = `<svg class="ph-mini ph-mini--full" viewBox="${vb.map(r1).join(' ')}" preserveAspectRatio="xMidYMid meet"><rect x="-50000" y="-50000" width="100000" height="100000" class="ph-mini-bg"/><use href="#s-base"/>`
    + `<path class="ph-seek-line" data-live="seek-line" pathLength="1000" d="${line}" style="stroke-width:${r1(2.2 * unit)}px"/>${glyphs}`
    + `<circle cx="${r1(px)}" cy="${r1(py)}" data-live="mini-puck" class="ph-mini-puck" style="r:${r1(3.5 * unit)}px;stroke-width:${r1(unit)}px"/></svg>`;
  const sheet = '<div class="ph-walk ph-walk--min"><div class="ph-grab"></div>'
    + (walk.intention ? `<div class="ph-under">${htmlText(walk.intention)}</div>` : '')
    + `<div class="ph-row ph-row--min"><div><b data-live="timer">${Core.fmtClock(total)}</b><span>Time</span></div><div><b data-live="distance">${Core.fmtDistance(walk.distance, imperial)}</b><span>Distance</span></div><div><b data-live="steps">${walk.steps}</b><span>Steps</span></div></div></div>`;
  return map + MAP_BUTTONS + sheet;
}

export function render(ctx, params = []) {
  const { walk } = ctx;
  const key = params.join(' ');
  if (!key) throw new Error(`${walk.slug}: seek needs a variant (allowed: duration, map)`);
  if (key !== 'duration' && key !== 'map') throw new Error(`${walk.slug}: unknown seek variant "${key}" (allowed: duration, map)`);
  if (!walk.seek) throw new Error(`${walk.slug}: seek ${key} needs walk.seek`);
  if (key === 'map') return clearingMap(ctx);
  return `<div class="ph-dimmed">${renderActive(ctx, [])}</div><div class="ph-dim"></div>${durationSheet()}`;
}
