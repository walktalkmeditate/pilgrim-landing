// Reads the twelve walkers' own walks into what the brush needs: node walkers.mjs > walkers.js
import { readFileSync, readdirSync } from 'node:fs';

const src = new URL('../../walkers/_src/', import.meta.url);
const rad = Math.PI / 180;

export function sunElevation(ms, lat, lon) {
  const d = ms / 864e5 - 10957.5, g = (357.529 + 0.98560028 * d) * rad;
  const L = (280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad, e = 23.439 * rad;
  const dec = Math.asin(Math.sin(e) * Math.sin(L)), ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
  const H = (280.46061837 + 360.98564736629 * d + lon) * rad - ra;
  return Math.asin(Math.sin(lat * rad) * Math.sin(dec) + Math.cos(lat * rad) * Math.cos(dec) * Math.cos(H)) / rad;
}

// The brush bends a walk around the line from its start to its end. One that ends near where it began has
// no such line, so only the way out is painted. The app has the same rule (EmakiStage+River.swift).
export function outward(route) {
  const away = route.map(([x, y]) => Math.hypot(x - route[0][0], y - route[0][1])), far = away.indexOf(Math.max(...away));
  return away[far] > 0 && away.at(-1) < away[far] * 0.35 ? route.slice(0, far + 1) : route;
}

export function summary(w) {
  const t = new Date(w.start), k = Math.cos(w.place.lat * rad), step = Math.max(1, Math.floor(w.route.length / 180));
  const end = t.getTime() + 1000 * (w.durations.walk + w.durations.meditate);
  const round = (x) => +x.toFixed(2);
  const route = w.route.filter((_, i) => i % step === 0).map((p) => [round((p.lon - w.route[0].lon) * k * 1e4), round((p.lat - w.route[0].lat) * 1e4)]);
  return {
    slug: w.slug, chapter: w.chapter,
    doy: Math.round((Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()) - Date.UTC(t.getUTCFullYear(), 0, 0)) / 864e5),
    sun: round(sunElevation((t.getTime() + end) / 2, w.place.lat, w.place.lon)),
    km: w.distance / 1000, climb: w.ascent, sit: round(w.durations.meditate / 60), talk: round(w.durations.talk / 60),
    cond: w.weather.condition, temp: w.weather.tempC, humid: w.weather.humidity * 100, wind: w.weather.windMps, mark: w.mark, honor: !!w.honor,
    route, out: outward(route),
  };
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const all = readdirSync(src).map((d) => { try { return JSON.parse(readFileSync(new URL(`${d}/walk.json`, src))); } catch (e) { if (e.code === 'ENOENT' || e.code === 'ENOTDIR') return null; throw e; } });
  console.log('const WALKERS = ' + JSON.stringify(all.filter(Boolean).sort((a, b) => a.chapter - b.chapter).map(summary)) + ';');
}
