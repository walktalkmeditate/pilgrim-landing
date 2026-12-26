#!/usr/bin/env node
/* Bakes the roads /within draws, from the sibling ../open-pilgrimages:
 *   assets/within/<road>.json   { id, name, km, loop, parts, line, stops }
 * line is x0, y0 and then steps, in whole numbers, on a map 8000 wide with its
 * middle at 0, 0. stops are the temples, the oji or the nights' rests, each
 * [how far along the line from 0 to 1, name]. Deterministic: a second run
 * changes nothing. Run it when the routes change: node scripts/bake-within.js
 */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), HALF = 4000, POINTS = 2000;

const ROADS = [
  { id: 'shikoku-88', name: 'Shikoku 88', from: ['shikoku-88-awa', 'shikoku-88-tosa', 'shikoku-88-iyo', 'shikoku-88-sanuki'], loop: true, parts: ['Awa', 'Tosa', 'Iyo', 'Sanuki'], stops: 'temples' },
  { id: 'camino-frances', name: 'Camino Francés', from: ['camino-frances'], stops: 'nights' },
  { id: 'camino-norte', name: 'Camino del Norte', from: ['camino-norte'], stops: 'nights' },
  { id: 'camino-primitivo', name: 'Camino Primitivo', from: ['camino-primitivo'], stops: 'nights' },
  { id: 'camino-portugues', name: 'Camino Portugués', from: ['camino-portugues'], stops: 'nights' },
  { id: 'camino-ingles', name: 'Camino Inglés', from: ['camino-ingles'], stops: 'nights' },
  { id: 'kumano-nakahechi', name: 'Kumano Kodō, Nakahechi', from: ['kumano-kodo-nakahechi'], stops: 'sacred' },
  { id: 'kumano-kohechi', name: 'Kumano Kodō, Kohechi', from: ['kumano-kodo-kohechi'], stops: 'nights' },
  { id: 'st-olav', name: 'St. Olav’s Way', from: ['st-olav-ways-gudbrandsdalsleden'], stops: 'nights' },
];

const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

function along(points) {
  const s = [0];
  for (let i = 1; i < points.length; i++) s.push(s[i - 1] + gap(points[i], points[i - 1]));
  return s;
}
function even(points, n, closed) {
  const s = along(points), total = s[s.length - 1], out = [];
  for (let i = 0, j = 0; i < n; i++) {
    const want = (total * i) / (closed ? n : n - 1);
    while (j < s.length - 2 && s[j + 1] < want) j++;
    const f = s[j + 1] > s[j] ? Math.min(1, (want - s[j]) / (s[j + 1] - s[j])) : 0;
    out.push([points[j][0] + (points[j + 1][0] - points[j][0]) * f, points[j][1] + (points[j + 1][1] - points[j][1]) * f]);
  }
  return out;
}

function bake(road, routes) {
  const read = (dir, file) => JSON.parse(fs.readFileSync(path.join(routes, dir, file), 'utf8'));
  const has = (dir, file) => fs.existsSync(path.join(routes, dir, file));
  const raw = [], starts = [], marks = [];
  let before = 0;
  for (const dir of road.from) {
    starts.push(raw.length);
    raw.push(...read(dir, has(dir, 'route.main.geojson') ? 'route.main.geojson' : 'route.geojson').features[0].geometry.coordinates);
    const stages = read(dir, 'stages.json'), list = stages.stages || stages, sum = list.reduce((a, s) => a + s.distanceKm, 0);
    if (road.stops === 'nights') {
      let km = 0;
      for (const s of list) { km += s.distanceKm; marks.push({ name: s.end.name.en, near: s.end.coordinates, hint: km / sum }); }
    } else {
      for (const f of read(dir, 'waypoints.geojson').features) {
        const p = f.properties, temple = p.subtype === 'temple' && p.templeNumber;
        if (road.stops === 'temples' && temple && !marks.some((m) => m.n === temple)) marks.push({ n: temple, name: temple + ' ' + p.name, near: f.geometry.coordinates });
        if (road.stops === 'sacred' && p.type === 'sacred_site' && p.kmFromStart !== undefined) marks.push({ name: p.name, near: f.geometry.coordinates, hint: p.kmFromStart / sum });
      }
    }
    before += sum;
  }
  marks.sort((a, b) => (a.n || 0) - (b.n || 0) || (a.hint || 0) - (b.hint || 0));

  const lats = raw.map((c) => c[1]), mid = (Math.min(...lats) + Math.max(...lats)) / 2, k = Math.cos((mid * Math.PI) / 180);
  const flat = (c) => [c[0] * k * 111.32, c[1] * 111.32];
  const km = raw.map(flat);
  if (road.loop) km.push(km[0]);
  const s = along(km), total = s[s.length - 1];
  const line = even(km, POINTS, road.loop), xs = line.map((p) => p[0]), ys = line.map((p) => p[1]);
  const box = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], c = [(box[0] + box[1]) / 2, (box[2] + box[3]) / 2];
  const half = Math.max(box[1] - box[0], box[3] - box[2]) / 2;
  const whole = line.map((p) => p.map((v, i) => Math.round(((v - c[i]) / half) * HALF)));

  let from = 0, worst = 0;
  const steps = road.loop ? POINTS : POINTS - 1;
  const stops = marks.map((m, i) => {
    const at = flat(m.near);
    let best = from, far = Infinity;
    if (road.loop && i === 0) { best = 0; far = gap(line[0], at); }
    else for (let j = from; j < POINTS; j++) {
      const d = gap(line[j], at) + (m.hint === undefined ? (j - from) * 0.0005 * total / POINTS : Math.abs(j / steps - m.hint) * total * 0.08);
      if (d < far) { far = d; best = j; }
    }
    from = best; worst = Math.max(worst, gap(line[best], at));
    return [+(best / steps).toFixed(5), m.name];
  });
  const out = { id: road.id, name: road.name, km: Math.round(total), loop: !!road.loop };
  if (road.parts) out.parts = road.parts.map((n, i) => [+(s[starts[i]] / total).toFixed(5), n]);
  out.line = whole.flatMap((p, i) => (i ? [p[0] - whole[i - 1][0], p[1] - whole[i - 1][1]] : p));
  out.stops = stops;
  return { out, worst };
}

function main() {
  const routes = path.join(process.env.OPEN_PILGRIMAGES || path.join(ROOT, '..', 'open-pilgrimages'), 'routes');
  if (!fs.existsSync(routes)) { console.error('bake-within: no routes at ' + routes + '. Set OPEN_PILGRIMAGES to a checkout.'); process.exit(1); }
  const dir = path.join(ROOT, 'assets', 'within');
  fs.mkdirSync(dir, { recursive: true });
  for (const road of ROADS) {
    const { out, worst } = bake(road, routes), text = JSON.stringify(out) + '\n';
    fs.writeFileSync(path.join(dir, road.id + '.json'), text);
    console.log(road.id.padEnd(18), String(out.km).padStart(5) + ' km', String(out.stops.length).padStart(3) + ' stops', (text.length / 1024).toFixed(1) + ' KB', 'farthest stop from the line ' + worst.toFixed(1) + ' km');
  }
}

module.exports = { ROADS, bake, even };
if (require.main === module) main();
