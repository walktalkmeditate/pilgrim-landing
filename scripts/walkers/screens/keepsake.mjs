import { createRequire } from 'node:module';
import { htmlText } from '../../sunpath/escape.mjs';
import { sealSvg } from '../template.mjs';
import { dateTitle, shareRow, MARK_GLYPHS } from './summary-sections.mjs';

const Core = createRequire(import.meta.url)('../../../js/walkers-story-core.js');

export const STRINGS = ['Share as postcard', 'pilgrimapp.org', 'Goshuin', 'All', 'Transformative', 'Peaceful', 'Extraordinary', 'Share Goshuin', 'Walk'];

const CANVAS = [1080, 1920];
const ROUTE_BOUNDS = { x: 100, y: 200, w: 880, h: 900 };
const ROUTE_PADDING = 40;
const ROUTE_BAND = [120, 1280];
const SUBDIVISIONS = 8;
const SEAL_CENTER = [160, 1200];
const SEAL_SIZE = 140;
const STANDARD_INK = '#2C241E';
const NIGHT = ['#1A1E2E', '#D0C8B8'];
const PAPER_BY_HOUR = [[5, 7, '#F5E6C8'], [8, 10, '#F5F0E8'], [11, 13, '#FAF8F3'], [14, 16, '#F0E4C8'], [17, 19, '#E8D0C0']];

function colorsFor(hour) {
  const band = PAPER_BY_HOUR.find(([from, to]) => hour >= from && hour <= to);
  return band ? [band[2], STANDARD_INK] : NIGHT;
}

function projectRoute(points) {
  const lats = points.map((p) => p.lat), lons = points.map((p) => p.lon);
  const [minLat, maxLat, minLon, maxLon] = [Math.min(...lats), Math.max(...lats), Math.min(...lons), Math.max(...lons)];
  const inner = { x: ROUTE_BOUNDS.x + ROUTE_PADDING, y: ROUTE_BOUNDS.y + ROUTE_PADDING, w: ROUTE_BOUNDS.w - 2 * ROUTE_PADDING, h: ROUTE_BOUNDS.h - 2 * ROUTE_PADDING };
  const scale = Math.min(inner.w / Math.max(maxLon - minLon, 0.00001), inner.h / Math.max(maxLat - minLat, 0.00001));
  const [midLat, midLon] = [(minLat + maxLat) / 2, (minLon + maxLon) / 2];
  return points.map((p) => [inner.x + inner.w / 2 + (p.lon - midLon) * scale, inner.y + inner.h / 2 - (p.lat - midLat) * scale]);
}

function smoothRoute(points) {
  if (points.length < 3) return points;
  const out = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    const [p0, p1, p2, p3] = [points[Math.max(i - 1, 0)], points[i], points[i + 1], points[Math.min(i + 2, points.length - 1)]];
    for (let s = 0; s < SUBDIVISIONS; s += 1) {
      const t = s / SUBDIVISIONS, tt = t * t, ttt = tt * t;
      out.push([0, 1].map((k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * tt + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * ttt)));
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

function routePath(walk) {
  const smoothed = smoothRoute(projectRoute(walk.route));
  const ys = smoothed.map((p) => p[1]);
  const offset = (ROUTE_BAND[0] + ROUTE_BAND[1]) / 2 - (Math.min(...ys) + Math.max(...ys)) / 2;
  const centered = smoothed.map(([x, y]) => [x, y + offset]);
  return { centered, d: 'M' + centered.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L') };
}

function statsWhisper(walk, imperial) {
  const km = walk.distance / 1000;
  const minutes = Math.floor(activeSeconds(walk) / 60);
  const parts = [imperial ? `${(km * 0.621371).toFixed(1)} mi` : `${km.toFixed(1)} km`, minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)}h ${minutes % 60}m`];
  if (walk.ascent > 1) parts.push(imperial ? `${Math.round(walk.ascent * 3.28084)}ft ↑` : `${Math.round(walk.ascent)}m ↑`);
  return parts.join(' · ');
}

const activeSeconds = ({ durations }) => durations.walk + durations.talk + durations.meditate;
const hourIn = (walk) => Number(new Intl.DateTimeFormat('en-US', { hour: '2-digit', hourCycle: 'h23', timeZone: walk.place.timeZone }).format(new Date(walk.start)));

function postcard(walk, imperial) {
  if (!walk.intention) throw new Error(`${walk.slug}: keepsake etegami needs an intention (the app writes a haiku otherwise)`);
  const [paper, ink] = colorsFor(hourIn(walk));
  const id = `kp-${walk.slug}`;
  const { centered, d } = routePath(walk);
  const [start, end] = [centered[0], centered[centered.length - 1]];
  const [cx, cy] = SEAL_CENTER;
  const lines = walk.intention.split('\n').map((text, i) => `<text x="540" y="${1366 + i * 63}" text-anchor="middle" class="ph-pc-t" fill="${ink}" fill-opacity=".85">${htmlText(text)}</text>`).join('');
  const seal = sealSvg(walk, { idPrefix: `seal-${walk.slug}-card`, size: SEAL_SIZE }).svg;
  return `<svg class="ph-pc" viewBox="0 0 ${CANVAS[0]} ${CANVAS[1]}" role="img" aria-label="The walk as an etegami postcard">`
    + `<defs><radialGradient id="${id}-paper" gradientUnits="userSpaceOnUse" cx="${(centered.reduce((a, p) => a + p[0], 0) / centered.length).toFixed(0)}" cy="${(centered.reduce((a, p) => a + p[1], 0) / centered.length).toFixed(0)}" r="1350"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="${paper}" stop-opacity="0"/></radialGradient>`
    + `<radialGradient id="${id}-glow"><stop offset="0" stop-color="${ink}" stop-opacity=".08"/><stop offset="1" stop-color="${ink}" stop-opacity="0"/></radialGradient></defs>`
    + `<rect width="${CANVAS[0]}" height="${CANVAS[1]}" fill="${paper}"/><rect width="${CANVAS[0]}" height="${CANVAS[1]}" fill="url(#${id}-paper)"/>`
    + `<rect x="40" y="40" width="${CANVAS[0] - 80}" height="${CANVAS[1] - 80}" fill="none" stroke="${ink}" stroke-opacity=".08" stroke-width="2"/>`
    + `<path d="${d}" fill="none" stroke="${ink}" stroke-opacity=".12" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/>`
    + `<path d="${d}" fill="none" stroke="${ink}" stroke-opacity=".9" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`
    + `<circle cx="${start[0].toFixed(1)}" cy="${start[1].toFixed(1)}" r="8" fill="${ink}" fill-opacity=".5"/>`
    + `<circle cx="${end[0].toFixed(1)}" cy="${end[1].toFixed(1)}" r="8" fill="none" stroke="${ink}" stroke-opacity=".9" stroke-width="3"/>`
    + `<circle cx="${cx}" cy="${cy}" r="${SEAL_SIZE}" fill="url(#${id}-glow)"/><g transform="translate(${cx - SEAL_SIZE / 2} ${cy - SEAL_SIZE / 2})">${seal}</g>`
    + lines
    + `<text x="540" y="1706" text-anchor="middle" class="ph-pc-s" fill="${ink}" fill-opacity=".4">${htmlText(statsWhisper(walk, imperial))}</text>`
    + `<text x="1020" y="1860" text-anchor="end" class="ph-pc-s" fill="${ink}" fill-opacity=".4">pilgrimapp.org</text></svg>`;
}

function etegami({ walk, imperial }) {
  return `<div class="ph-hdr">${htmlText(dateTitle(walk))}</div><div class="ph-done">Done</div>`
    + `<div class="ph-sum ph-sum--top"><div class="ph-stk"><div class="ph-pcw">${postcard(walk, imperial)}</div><div class="ph-card ph-shc">${shareRow()}</div></div></div>`;
}

const ordinal = (n) => {
  const [ones, tens] = [n % 10, Math.floor(n / 10) % 10];
  const suffix = tens === 1 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' })[ones] || 'th';
  return `${n}${suffix}`;
};

function goshuin({ walk }, { ringed, nth }) {
  const variant = [ringed ? 'ringed' : '', nth ? `nth${nth}` : ''].filter(Boolean).join('-');
  const seal = sealSvg(walk, { idPrefix: `seal-${walk.slug}-book${variant ? '-' + variant : ''}`, size: 128 }).svg;
  const caption = nth ? `<span>${ordinal(nth)} Walk</span>` : '';
  const chips = [['All'], ['Transformative', 'flame'], ['Peaceful', 'leaf'], ['Extraordinary', 'star']].map(([label, glyph], i) =>
    `<b${i === 0 ? ' class="is-on"' : ''}>${glyph ? `<svg viewBox="0 0 16 16">${MARK_GLYPHS[glyph]}</svg>` : ''}${label}</b>`).join('');
  return '<div class="ph-hdr">Goshuin</div><div class="ph-done">Done</div>'
    + `<div class="ph-sum ph-sum--top ph-sum--book"><div class="ph-gchips">${chips}</div>`
    + `<div class="ph-gpage"><div class="ph-gcell"><div class="ph-gdisc${ringed ? ' ph-ringed' : ''}">${seal}</div>${caption}</div></div>`
    + '<div class="ph-gshare">Share Goshuin</div></div>';
}

function parseParams(walk, params) {
  const [name, ...rest] = params;
  const bad = (why) => { throw new Error(`${walk.slug}: unknown keepsake variant "${params.join(' ')}"${why ? ` (${why})` : ''}`); };
  if (!name) throw new Error(`${walk.slug}: keepsake needs a variant (allowed: etegami, goshuin, goshuin ringed, goshuin ringed nth:<n>)`);
  if (name === 'etegami' && !rest.length) return { name };
  if (name !== 'goshuin') bad('allowed: etegami, goshuin, goshuin ringed, goshuin ringed nth:<n>');
  const opts = { name, ringed: false };
  for (const p of rest) {
    if (p === 'ringed' && !opts.ringed) opts.ringed = true;
    else if (/^nth:/.test(p) && opts.nth === undefined) {
      if (!/^[1-9]\d*$/.test(p.slice(4))) bad(`"${p}" must be a positive whole number`);
      opts.nth = Number(p.slice(4));
    } else bad(`param "${p}"`);
  }
  if (opts.nth && !opts.ringed) bad('nth: needs ringed, only a milestone is named');
  return opts;
}

export function render(ctx, params = []) {
  const opts = parseParams(ctx.walk, params);
  return opts.name === 'etegami' ? etegami(ctx) : goshuin(ctx, opts);
}
