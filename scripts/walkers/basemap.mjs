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
export const BUDGET = 60 * 1024;
const LABEL_ROOM = 1024;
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

// Sutherland–Hodgman against the frame's square. Water is fetched whole,
// because a shoreline cut at the frame by Overpass no longer closes and
// fills as a wedge; the whole ring is cut here instead, along the frame.
export function clipRing(pts, r) {
  const edges = [
    [(p) => p[0] >= -r, (a, b) => { const t = (-r - a[0]) / (b[0] - a[0]); return [-r, a[1] + t * (b[1] - a[1])]; }],
    [(p) => p[0] <= r, (a, b) => { const t = (r - a[0]) / (b[0] - a[0]); return [r, a[1] + t * (b[1] - a[1])]; }],
    [(p) => p[1] >= -r, (a, b) => { const t = (-r - a[1]) / (b[1] - a[1]); return [a[0] + t * (b[0] - a[0]), -r]; }],
    [(p) => p[1] <= r, (a, b) => { const t = (r - a[1]) / (b[1] - a[1]); return [a[0] + t * (b[0] - a[0]), r]; }]
  ];
  let out = pts;
  for (const [inside, cross] of edges) {
    const src = out;
    out = [];
    for (let i = 0; i < src.length; i++) {
      const a = src[(i + src.length - 1) % src.length], b = src[i];
      if (inside(b)) { if (!inside(a)) out.push(cross(a, b)); out.push(b); } else if (inside(a)) out.push(cross(a, b));
    }
    if (!out.length) break;
  }
  return out;
}

export function pathD(pts, close = false) {
  return 'M' + pts.map(([x, y]) => `${Math.round(x)} ${Math.round(y)}`).join('L') + (close ? 'Z' : '');
}

export function basemapFromOsm(osm, { origin, radius }) {
  const P = projector(origin);
  const proj = (geom) => geom.filter(Boolean).map((g) => P(g.lat, g.lon));
  const near = (pts) => pts.some(([x, y]) => Math.abs(x) < radius && Math.abs(y) < radius);
  const out = { major: [], res: [], foot: [], water: [], river: [], stream: [] };
  for (const e of osm.elements) {
    const t = e.tags || {};
    if (e.type === 'way' && t.highway && e.geometry) {
      const pts = rdp(proj(e.geometry), 1.5);
      if (!near(pts)) continue;
      const key = MAJOR.test(t.highway) ? 'major' : RES.test(t.highway) ? 'res' : FOOT.test(t.highway) ? 'foot' : null;
      if (key) out[key].push(pathD(pts));
    } else if (e.type === 'way' && t.waterway && e.geometry) {
      const pts = rdp(proj(e.geometry), 3);
      if (near(pts)) out[t.waterway === 'stream' ? 'stream' : 'river'].push(pathD(pts));
    } else if (e.type === 'way' && t.natural === 'water' && e.geometry) {
      const pts = clipRing(rdp(proj(e.geometry), 3), radius);
      if (pts.length >= 3 && near(pts)) out.water.push(pathD(pts, true));
    } else if (e.type === 'relation' && t.natural === 'water' && e.members) {
      const outer = e.members.filter((m) => m.role === 'outer' && m.geometry).map((m) => proj(m.geometry));
      for (const ring of assembleRings(outer)) {
        const pts = clipRing(rdp(ring, 3), radius);
        if (pts.length >= 3 && near(pts)) out.water.push(pathD(pts, true));
      }
    }
  }
  return out;
}

export function relPathD(pts, close = false) {
  const r = pts.map(([x, y]) => [Math.round(x), Math.round(y)]);
  return `M${r[0][0]} ${r[0][1]}` + (r.length > 1 ? 'l' + r.slice(1).map(([x, y], i) => `${x - r[i][0]} ${y - r[i][1]}`).join(' ') : '') + (close ? 'Z' : '');
}

function segmentDistance(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}

export function distanceToRoute(pts, routePts) {
  let best = Infinity;
  for (const p of pts) for (let i = 1; i < routePts.length; i++) best = Math.min(best, segmentDistance(p, routePts[i - 1], routePts[i]));
  return best;
}

function extentOf(pts) {
  const xs = pts.map(([x]) => x), ys = pts.map(([, y]) => y);
  return Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
}

const CLUTTER_FOOTWAY = /^(sidewalk|crossing|traffic_island)$/;
const CLUTTER_SERVICE = /^(parking_aisle|driveway|drive-through)$/;
const REACH = { major: 8, link: 2, res: 1, foot: 1, river: 8, stream: 2, water: 8 };

// A dense or long walk's full map is over budget. Then the map keeps what is
// nearest the route first, until the budget is spent: drawn sidewalks,
// crossings, driveways and parking aisles go (they double the streets), a
// way's reach is its distance from the route over its weight (a main road
// or a river carries eight times as far as a lane), the line is simplified
// more the further it lies from the route (but a pond or lake never by more
// than a fortieth of its own size, so a narrow pond far off keeps its shape
// instead of collapsing to a shard), and the paths are written in relative
// coordinates.
export function fitBasemap(osm, { origin, radius, route, budget }) {
  const full = basemapFromOsm(osm, { origin, radius });
  if (JSON.stringify(full).length <= budget) return full;
  const P = projector(origin);
  const proj = (geom) => geom.filter(Boolean).map((g) => P(g.lat, g.lon));
  const routePts = route.map((p) => P(p.lat, p.lon));
  const items = [];
  const add = (key, kind, raw) => { if (raw.length >= 2) items.push({ key, raw, d: distanceToRoute(raw, routePts), reach: REACH[kind] }); };
  for (const e of osm.elements) {
    const t = e.tags || {};
    if (e.type === 'way' && t.highway && e.geometry) {
      if (CLUTTER_FOOTWAY.test(t.footway || '') || CLUTTER_SERVICE.test(t.service || '')) continue;
      const key = MAJOR.test(t.highway) ? 'major' : RES.test(t.highway) ? 'res' : FOOT.test(t.highway) ? 'foot' : null;
      if (key) add(key, key === 'major' && /_link$/.test(t.highway) ? 'link' : key, proj(e.geometry));
    } else if (e.type === 'way' && t.waterway && e.geometry) {
      add(t.waterway === 'stream' ? 'stream' : 'river', t.waterway === 'stream' ? 'stream' : 'river', proj(e.geometry));
    } else if (e.type === 'way' && t.natural === 'water' && e.geometry) {
      add('water', 'water', clipRing(rdp(proj(e.geometry), 3), radius));
    } else if (e.type === 'relation' && t.natural === 'water' && e.members) {
      for (const ring of assembleRings(e.members.filter((m) => m.role === 'outer' && m.geometry).map((m) => proj(m.geometry)))) add('water', 'water', clipRing(rdp(ring, 3), radius));
    }
  }
  items.sort((a, b) => a.d / a.reach - b.d / b.reach);
  const out = { major: [], res: [], foot: [], water: [], river: [], stream: [] };
  let size = JSON.stringify(out).length;
  for (const it of items) {
    const closed = it.key === 'water';
    const pts = rdp(it.raw, Math.max(closed || it.key === 'river' || it.key === 'stream' ? 3 : 1.5, closed ? Math.min(it.d / 10, extentOf(it.raw) / 40) : it.d / 10));
    if (closed && pts.length < 3) continue;
    if (!pts.some(([x, y]) => Math.abs(x) < radius && Math.abs(y) < radius)) continue;
    const d = relPathD(pts, closed);
    if (size + d.length + 3 > budget) break;
    out[it.key].push(d);
    size += d.length + 3;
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
  const q = `[out:json][timeout:120];(way["highway"](${b});way["waterway"~"river|stream|canal"](${b}););out geom(${b});(way["natural"="water"](${b});relation["natural"="water"](${b}););out geom;`;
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
  const bm = fitBasemap(osm, { origin, radius: frame.radius, route: walk.route, budget: BUDGET - LABEL_ROOM });
  const json = JSON.stringify({ origin, radius: frame.radius, labels, ...bm });
  await writeFile(outFile, json + '\n');
  console.log(`wrote ${outFile} (${(json.length / 1024).toFixed(1)} KB; ${bm.res.length} streets, ${bm.water.length} water)`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main(process.argv[2]);
