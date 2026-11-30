#!/usr/bin/env node
// A walker's real streets and water, from OpenStreetMap, baked once by hand:
//   node scripts/walkers/basemap.mjs sarah
// The build never fetches; it reads the committed basemap.json.
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const M_PER_DEG = 111320;
const MAJOR = /^(motorway|trunk|primary|secondary|tertiary)(_link)?$/;
const RES = /^(residential|unclassified|living_street|service)$/;
const FOOT = /^(footway|path|steps|pedestrian|cycleway|track|bridleway)$/;
const MIRRORS = [
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter'
];

export function routeOrigin(route) {
  const n = route.length;
  const r6 = (v) => Math.round(v * 1e6) / 1e6;
  return { lat: r6(route.reduce((a, p) => a + p.lat, 0) / n), lon: r6(route.reduce((a, p) => a + p.lon, 0) / n) };
}

export function projector(origin) {
  const k = Math.cos(origin.lat * Math.PI / 180);
  return (lat, lon) => [(lon - origin.lon) * k * M_PER_DEG, -(lat - origin.lat) * M_PER_DEG];
}

export function rdp(pts, eps) {
  if (pts.length < 3) return pts;
  const a = pts[0], b = pts[pts.length - 1];
  if (pts.length > 3 && Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.5) {
    let far = 1;
    for (let i = 2; i < pts.length - 1; i++) if (Math.hypot(pts[i][0] - a[0], pts[i][1] - a[1]) > Math.hypot(pts[far][0] - a[0], pts[far][1] - a[1])) far = i;
    return [...rdp(pts.slice(0, far + 1), eps).slice(0, -1), ...rdp(pts.slice(far), eps)];
  }
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
  let dmax = 0, idx = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + b[0] * a[1] - b[1] * a[0]) / len;
    if (d > dmax) { dmax = d; idx = i; }
  }
  if (dmax <= eps) return [a, b];
  return [...rdp(pts.slice(0, idx + 1), eps).slice(0, -1), ...rdp(pts.slice(idx), eps)];
}

const same = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.5;

export function assembleRings(segments) {
  const todo = segments.filter((s) => s.length).map((s) => s.slice());
  const rings = [];
  while (todo.length) {
    let ring = todo.shift();
    for (let grew = true; grew;) {
      grew = false;
      for (let i = 0; i < todo.length; i++) {
        const s = todo[i], end = ring[ring.length - 1];
        if (same(end, s[0])) ring = ring.concat(s.slice(1));
        else if (same(end, s[s.length - 1])) ring = ring.concat(s.slice(0, -1).reverse());
        else continue;
        todo.splice(i, 1); grew = true; break;
      }
    }
    rings.push(ring);
  }
  return rings;
}

export function pathD(pts, close = false) {
  return 'M' + pts.map(([x, y]) => `${Math.round(x)} ${Math.round(y)}`).join('L') + (close ? 'Z' : '');
}

export function basemapFromOsm(osm, { origin, radius }) {
  const P = projector(origin);
  const proj = (geom) => geom.filter(Boolean).map((g) => P(g.lat, g.lon));
  const near = (pts) => pts.some(([x, y]) => Math.abs(x) < radius && Math.abs(y) < radius);
  const out = { major: [], res: [], foot: [], water: [], river: [] };
  for (const e of osm.elements) {
    const t = e.tags || {};
    if (e.type === 'way' && t.highway && e.geometry) {
      const pts = rdp(proj(e.geometry), 1.5);
      if (!near(pts)) continue;
      const key = MAJOR.test(t.highway) ? 'major' : RES.test(t.highway) ? 'res' : FOOT.test(t.highway) ? 'foot' : null;
      if (key) out[key].push(pathD(pts));
    } else if (e.type === 'way' && t.waterway && e.geometry) {
      const pts = rdp(proj(e.geometry), 3);
      if (near(pts)) out.river.push(pathD(pts));
    } else if (e.type === 'way' && t.natural === 'water' && e.geometry) {
      const pts = rdp(proj(e.geometry), 3);
      if (pts.length >= 3 && near(pts)) out.water.push(pathD(pts, true));
    } else if (e.type === 'relation' && t.natural === 'water' && e.members) {
      const outer = e.members.filter((m) => m.role === 'outer' && m.geometry).map((m) => proj(m.geometry));
      for (const ring of assembleRings(outer)) {
        const pts = rdp(ring, 3);
        if (pts.length >= 3 && near(pts)) out.water.push(pathD(pts, true));
      }
    }
  }
  return out;
}

export function frameFor(route) {
  const lats = route.map((p) => p.lat), lons = route.map((p) => p.lon);
  const s = Math.min(...lats), n = Math.max(...lats), w = Math.min(...lons), e = Math.max(...lons);
  const k = Math.cos(((s + n) / 2) * Math.PI / 180);
  const hM = (n - s) * M_PER_DEG, wM = (e - w) * M_PER_DEG * k;
  const margin = Math.max(600, 0.6 * Math.max(hM, wM));
  let H = hM + 2 * margin, W = wM + 2 * margin;
  if (W / H < 16 / 9) W = H * 16 / 9;
  const cy = (s + n) / 2, cx = (w + e) / 2;
  const dLat = H / 2 / M_PER_DEG, dLon = W / 2 / (M_PER_DEG * k);
  return { south: cy - dLat, west: cx - dLon, north: cy + dLat, east: cx + dLon, radius: Math.ceil(Math.max(W, H) / 2) };
}

async function fetchOverpass({ south, west, north, east }) {
  const b = [south, west, north, east].map((v) => v.toFixed(5)).join(',');
  const q = `[out:json][timeout:60];(way["highway"](${b});way["natural"="water"](${b});relation["natural"="water"](${b});way["waterway"~"river|stream|canal"](${b}););out geom(${b});`;
  for (const url of MIRRORS) {
    for (let attempt = 0, wait = 4000; attempt < 3; attempt++, wait *= 2) {
      const res = await fetch(url, { method: 'POST', body: new URLSearchParams({ data: q }), headers: { 'User-Agent': 'pilgrim-landing-basemap' } }).catch(() => null);
      if (res && res.ok) return res.json();
      console.error(`${url}: ${res ? res.status : 'network error'}; retrying in ${wait / 1000}s`);
      await new Promise((r) => setTimeout(r, wait));
    }
  }
  throw new Error('every Overpass mirror failed; try again later');
}

async function main(slug) {
  if (!slug) throw new Error('usage: node scripts/walkers/basemap.mjs <slug>');
  const dir = resolve(dirname(fileURLToPath(import.meta.url)), '../../walkers/_src', slug);
  const walk = JSON.parse(await readFile(resolve(dir, 'walk.json'), 'utf8'));
  const outFile = resolve(dir, 'basemap.json');
  const labels = existsSync(outFile) ? JSON.parse(await readFile(outFile, 'utf8')).labels : [];
  const frame = frameFor(walk.route);
  const origin = routeOrigin(walk.route);
  const osm = await fetchOverpass(frame);
  const bm = basemapFromOsm(osm, { origin, radius: frame.radius });
  const json = JSON.stringify({ origin, radius: frame.radius, labels, ...bm });
  await writeFile(outFile, json + '\n');
  console.log(`wrote ${outFile} (${(json.length / 1024).toFixed(1)} KB; ${bm.res.length} streets, ${bm.water.length} water)`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main(process.argv[2]);
