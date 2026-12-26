#!/usr/bin/env node
/* Bakes the roads /within draws, from the sibling ../open-pilgrimages:
 *   assets/within/<road>.json   { id, name, km, loop, parts, line, stops }
 * line is x0, y0 and then steps, in whole numbers, on a map 8000 wide with its
 * middle at 0, 0. stops are the temples, the oji or the nights' rests, each
 * [how far along the line from 0 to 1, name, question, Japanese name, a line about it], the
 * last ones only where there are any. The questions are the ones the collective trail asks
 * on each day of the road (assets/trail-roads.json), so bake that first. km is the route's own figure, the
 * one the rest of the site gives, and a line that does not measure close to it
 * is refused: it has a side road or a jump in it. Deterministic: a second run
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

// A route with no route.main.geojson is every way that goes there, one after another. The road
// walked is the shortest line over those ways that passes each night's rest in turn.
function walked(line, rests) {
  const k = Math.cos((line[0][1] * Math.PI) / 180), dist = (a, b) => Math.hypot((a[0] - b[0]) * k, a[1] - b[1]) * 111.32;
  const at = new Map(), nodes = [], ways = [];
  const node = (c) => { const key = c[0].toFixed(5) + ',' + c[1].toFixed(5); if (!at.has(key)) { at.set(key, nodes.length); nodes.push(c); ways.push([]); } return at.get(key); };
  const join = (a, b, cost) => { ways[a].push([b, cost]); ways[b].push([a, cost]); };
  for (let i = 1; i < line.length; i++) {
    const a = node(line[i - 1]), b = node(line[i]), d = dist(line[i - 1], line[i]);
    if (a !== b) join(a, b, d < 0.3 ? d : d * 20); // a long step is a leap from one way to another
  }
  // Ways that pass within a few steps of each other meet, though they share no point.
  const cells = new Map(), cell = (c, i, j) => Math.round((c[0] * k * 111.32) / 0.03) + i + ',' + (Math.round((c[1] * 111.32) / 0.03) + j);
  nodes.forEach((c, n) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const o of cells.get(cell(c, i, j)) || []) if (dist(c, nodes[o]) < 0.03) join(n, o, dist(c, nodes[o]) * 3 + 0.01); const key = cell(c, 0, 0); cells.set(key, (cells.get(key) || []).concat(n)); });
  function between(from, to) {
    const cost = new Float64Array(nodes.length).fill(Infinity), came = new Int32Array(nodes.length).fill(-1), heap = [[0, from]]; cost[from] = 0;
    const lower = (i) => { while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    while (heap.length) {
      const [c, n] = heap[0], last = heap.pop();
      if (heap.length) { heap[0] = last; for (let i = 0; ;) { let m = i; for (const j of [2 * i + 1, 2 * i + 2]) if (j < heap.length && heap[j][0] < heap[m][0]) m = j; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } }
      if (n === to) break;
      if (c > cost[n]) continue;
      for (const [o, d] of ways[n]) if (c + d < cost[o]) { cost[o] = c + d; came[o] = n; heap.push([c + d, o]); lower(heap.length - 1); }
    }
    const back = []; for (let n = to; n !== -1; n = came[n]) back.push(n);
    return back.reverse();
  }
  const near = rests.map((r) => nodes.reduce((best, c, i) => (dist(c, r) < dist(nodes[best], r) ? i : best), 0)), out = [near[0]];
  for (let i = 1; i < near.length; i++) out.push(...between(near[i - 1], near[i]).slice(1));
  return out.map((n) => nodes[n]);
}

function bake(road, routes, questions) {
  const read = (dir, file) => JSON.parse(fs.readFileSync(path.join(routes, dir, file), 'utf8'));
  const has = (dir, file) => fs.existsSync(path.join(routes, dir, file));
  const raw = [], starts = [], marks = [];
  let declared = 0;
  for (const dir of road.from) {
    const stages = read(dir, 'stages.json'), list = stages.stages || stages, sum = list.reduce((a, s) => a + s.distanceKm, 0);
    starts.push(raw.length); declared += sum;
    raw.push(...(has(dir, 'route.main.geojson') ? read(dir, 'route.main.geojson').features[0].geometry.coordinates
      : walked(read(dir, 'route.geojson').features[0].geometry.coordinates, [list[0].start.coordinates, ...list.map((s) => s.end.coordinates)])));
    if (road.stops === 'nights') {
      let km = 0;
      for (const s of list) { km += s.distanceKm; marks.push({ name: s.end.name.en, near: s.end.coordinates, hint: km / sum }); }
    } else {
      for (const f of read(dir, 'waypoints.geojson').features) {
        const p = f.properties, temple = p.subtype === 'temple' && p.templeNumber;
        if (road.stops === 'temples' && temple && !marks.some((m) => m.n === temple)) marks.push({ n: temple, name: temple + ' ' + p.name, near: f.geometry.coordinates, ja: (p.nameLocalized || {}).ja, note: p.description });
        if (road.stops === 'sacred' && p.type === 'sacred_site' && p.kmFromStart !== undefined) marks.push({ name: p.name, near: f.geometry.coordinates, hint: p.kmFromStart / sum, ja: (p.nameLocalized || {}).ja, note: p.description });
      }
    }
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

  const plain = (v) => (v || '').replace(/\s*—\s*/g, ', ').replace(/(kilo|centi|\b)metre/g, '$1meter').replace(/colour/g, 'color');
  // The question of the day that led to a night's rest, or that reaches any other place, or passes it.
  const days = questions || [], length = days.reduce((a, d) => a + d.km, 0);
  function asks(f, i) { if (road.stops === 'nights' && days.length) return plain(days[i].q); let km = 0; for (const d of days) { km += d.km; if (km / length >= f - 0.004) return plain(d.q); } return days.length ? plain(days[days.length - 1].q) : ''; }

  if (road.stops === 'nights' && days.length && days.length !== marks.length) throw new Error(road.id + ': ' + marks.length + ' nights and ' + days.length + ' questions');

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
    return [+(best / steps).toFixed(5), m.name, asks(best / steps, i), plain(m.ja), plain(m.note)];
  }).map((s) => { while (!s[s.length - 1]) s.pop(); return s; });
  if (Math.abs(total / declared - 1) > 0.06) throw new Error(road.id + ': the line measures ' + Math.round(total) + ' km and the route says ' + Math.round(declared));
  const out = { id: road.id, name: road.name, km: Math.round(declared), loop: !!road.loop };
  if (road.parts) out.parts = road.parts.map((n, i) => [+(s[starts[i]] / total).toFixed(5), n]);
  out.line = whole.flatMap((p, i) => (i ? [p[0] - whole[i - 1][0], p[1] - whole[i - 1][1]] : p));
  out.stops = stops;
  return { out, worst, total };
}

function main() {
  const routes = path.join(process.env.OPEN_PILGRIMAGES || path.join(ROOT, '..', 'open-pilgrimages'), 'routes');
  if (!fs.existsSync(routes)) { console.error('bake-within: no routes at ' + routes + '. Set OPEN_PILGRIMAGES to a checkout.'); process.exit(1); }
  const dir = path.join(ROOT, 'assets', 'within'), trail = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets', 'trail-roads.json'), 'utf8')).roads;
  const ON_TRAIL = { 'kumano-nakahechi': 'kumano-kodo', 'st-olav': 'st-olav-ways' };
  fs.mkdirSync(dir, { recursive: true });
  for (const road of ROADS) {
    const { out, worst, total } = bake(road, routes, (trail[ON_TRAIL[road.id] || road.id] || {}).stages), text = JSON.stringify(out) + '\n';
    fs.writeFileSync(path.join(dir, road.id + '.json'), text);
    console.log(road.id.padEnd(18), String(out.km).padStart(5) + ' km', '(drawn ' + Math.round(total) + ')', String(out.stops.length).padStart(3) + ' stops', (text.length / 1024).toFixed(1) + ' KB', 'farthest stop from the line ' + worst.toFixed(1) + ' km');
  }
}

module.exports = { ROADS, bake, even, walked };
if (require.main === module) main();
