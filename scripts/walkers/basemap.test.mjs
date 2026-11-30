// Run via: node scripts/walkers/basemap.test.mjs
import { readFileSync, existsSync } from 'node:fs';
import { routeOrigin, projector, rdp, assembleRings, clipRing, pathD, relPathD, distanceToRoute, basemapFromOsm, fitBasemap, frameFor } from './basemap.mjs';
let passed = 0, failed = 0; const failures = [];
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } };

console.log('\n=== projection ===\n');
const o = { lat: 45, lon: -93 };
const P = projector(o);
ok(P(45, -93)[0] === 0 && P(45, -93)[1] === 0, 'origin projects to 0,0');
ok(Math.abs(P(45.001, -93)[1] + 111.32) < 0.01, 'north is up (negative y), 111.32 m per millidegree');
ok(Math.abs(P(45, -92.999)[0] - 111.32 * Math.cos(Math.PI / 4)) < 0.01, 'east is +x, scaled by cos(lat)');
const route = [{ lat: 45, lon: -93 }, { lat: 45.002, lon: -93.002 }];
ok(routeOrigin(route).lat === 45.001 && routeOrigin(route).lon === -93.001, 'origin is the mean point');

console.log('\n=== simplification and rings ===\n');
ok(rdp([[0, 0], [5, 0.2], [10, 0]], 1).length === 2, 'a near-straight line drops its middle');
ok(rdp([[0, 0], [5, 4], [10, 0]], 1).length === 3, 'a real bend is kept');
ok(rdp([[0, 0], [10, 0], [10, 10], [0, 0]], 1).length === 4, 'a closed ring keeps its corners instead of collapsing to a line');
const rings = assembleRings([[[0, 0], [10, 0]], [[10, 10], [10, 0]], [[10, 10], [0, 0]]]);
ok(rings.length === 1 && rings[0].length === 4, 'three outer segments, one reversed, join into one ring');
ok(pathD([[0.4, 1.6], [10, 0]], true) === 'M0 2L10 0Z', 'path data in whole metres, closed with Z');

const inner = [[0, 0], [10, 0], [10, 10], [0, 10]];
ok(JSON.stringify(clipRing(inner, 100)) === JSON.stringify(inner), 'a ring inside the frame is untouched');
ok(clipRing([[200, 200], [300, 200], [300, 300]], 100).length === 0, 'a ring outside the frame is dropped');
const cut = clipRing([[-50, -50], [500, -50], [500, 50], [-50, 50]], 100);
ok(cut.length === 4 && cut.every(([x]) => x <= 100) && cut.some(([x]) => x === 100), 'a ring across the frame is cut along it, still closed');

console.log('\n=== OSM elements ===\n');
const g = (pts) => pts.map(([lat, lon]) => ({ lat, lon }));
const osm = { elements: [
  { type: 'way', tags: { highway: 'primary' }, geometry: g([[45, -93], [45.001, -93]]) },
  { type: 'way', tags: { highway: 'residential' }, geometry: g([[45, -93.001], [45.001, -93.001]]) },
  { type: 'way', tags: { highway: 'footway' }, geometry: g([[45, -93.0005], [45.0005, -93.0005]]) },
  { type: 'way', tags: { highway: 'motorway' }, geometry: g([[46, -93], [46.001, -93]]) },
  { type: 'way', tags: { waterway: 'river' }, geometry: g([[45, -92.999], [45.002, -92.999]]) },
  { type: 'relation', tags: { natural: 'water' }, members: [
    { role: 'outer', geometry: g([[45, -93], [45, -92.998]]) },
    { role: 'outer', geometry: g([[45.001, -92.998], [45, -92.998]]) },
    { role: 'outer', geometry: g([[45.001, -92.998], [45, -93]]) },
    { role: 'inner', geometry: g([[45.0004, -92.9994], [45.0006, -92.9994]]) }
  ] }
] };
const bm = basemapFromOsm(osm, { origin: o, radius: 2000 });
ok(bm.major.length === 1, 'primary is a major road; a motorway 111 km away is outside the radius');
ok(bm.res.length === 1 && bm.foot.length === 1, 'residential and footway sorted');
ok(bm.river.length === 1, 'a river line is kept');
const brook = basemapFromOsm({ elements: [{ type: 'way', tags: { waterway: 'stream' }, geometry: g([[45, -92.999], [45.002, -92.999]]) }] }, { origin: o, radius: 2000 });
ok(brook.stream.length === 1 && brook.river.length === 0, 'a stream is drawn as a stream, narrower than a river');
ok(bm.water.length === 1 && bm.water[0].endsWith('Z'), 'the water relation becomes one closed ring; inner members are skipped');

const bank = basemapFromOsm({ elements: [{ type: 'relation', tags: { natural: 'water' }, members: [
  { role: 'outer', geometry: g([[44.99, -93.001], [45.05, -93.001], [45.05, -92.999]]) },
  { role: 'outer', geometry: g([[45.05, -92.999], [44.99, -92.999], [44.99, -93.001]]) }
] }] }, { origin: o, radius: 2000 });
const bankYs = bank.water[0].replace(/[MZ]/g, '').split('L').map((q) => Number(q.split(' ')[1]));
ok(bank.water.length === 1 && Math.max(...bankYs) <= 2000 && Math.min(...bankYs) >= -2000, 'a river bank longer than the frame is cut at the frame, not closed across it');

const slivers = basemapFromOsm({ elements: [
  { type: 'way', tags: { natural: 'water' }, geometry: g([[45, -93], [45.0001, -93]]) },
  { type: 'way', tags: { natural: 'water' }, geometry: g([[45, -93], [45.0004, -93], [45.0004, -92.9996]]) },
  { type: 'relation', tags: { natural: 'water' }, members: [{ role: 'outer', geometry: g([[45, -93], [45.0001, -93]]) }] }
] }, { origin: o, radius: 2000 });
ok(slivers.water.length === 1, 'a water ring with fewer than 3 points is dropped, a triangle kept (' + slivers.water.length + ')');

console.log('\n=== fitting a dense or long walk to the budget ===\n');
const absPoints = (d) => {
  const nums = d.replace(/[MZ]/g, '').split('l');
  const [x0, y0] = nums[0].trim().split(' ').map(Number);
  const pts = [[x0, y0]];
  const rest = (nums[1] || '').trim().split(' ').filter(Boolean).map(Number);
  for (let i = 0; i < rest.length; i += 2) pts.push([pts[pts.length - 1][0] + rest[i], pts[pts.length - 1][1] + rest[i + 1]]);
  return pts;
};
const line = [[100.4, -20.6], [130.2, 5.5], [90, 40.49]];
ok(JSON.stringify(absPoints(relPathD(line))) === JSON.stringify(line.map(([x, y]) => [Math.round(x), Math.round(y)])), 'relative path data lands on the same whole-metre points as absolute');
ok(relPathD([[0, 0], [10, 0], [10, 10]], true).endsWith('Z'), 'a relative water ring is closed');
ok(distanceToRoute([[50, 30]], [[0, 0], [100, 0]]) === 30 && distanceToRoute([[-40, 0]], [[0, 0], [100, 0]]) === 40, 'distance to the route is to its nearest segment, clamped at the ends');

const routeLL = [{ lat: 45, lon: -93 }, { lat: 45.002, lon: -93 }];
const east = (m) => -93 + m / (111320 * Math.cos(Math.PI / 4));
const street = (hw, m, extra = {}) => ({ type: 'way', tags: { highway: hw, ...extra }, geometry: g([[45, east(m)], [45.002, east(m)]]) });
const small = { elements: [street('residential', 50), street('footway', 80)] };
ok(JSON.stringify(fitBasemap(small, { origin: o, radius: 2000, route: routeLL, budget: 60 * 1024 })) === JSON.stringify(basemapFromOsm(small, { origin: o, radius: 2000 })), 'a map within budget is the full map, unchanged (Sarah\'s stays byte-identical)');
const many = [];
for (let m = 20; m <= 1900; m += 20) many.push(street('residential', m));
many.push(street('footway', 30, { footway: 'sidewalk' }), street('service', 50, { service: 'driveway' }), street('primary', 1000));
const dense = { elements: many };
const fullSize = JSON.stringify(basemapFromOsm(dense, { origin: o, radius: 2000 })).length;
const fit = fitBasemap(dense, { origin: o, radius: 2000, route: routeLL, budget: Math.round(fullSize / 3) });
ok(JSON.stringify(fit).length <= Math.round(fullSize / 3), 'an over-budget map is cut to the budget (' + JSON.stringify(fit).length + ' of ' + Math.round(fullSize / 3) + ')');
const xsOf = (list) => list.map((d) => absPoints(d)[0][0]);
ok(xsOf(fit.res).includes(20) && !xsOf(fit.res).includes(1900), 'the streets nearest the route are kept and the farthest dropped');
ok(fit.foot.length === 0 && fit.res.every((d) => absPoints(d)[0][0] !== 50), 'drawn sidewalks and driveways go first: they double the streets');
ok(fit.major.length === 1, 'a main road 1 km out outlasts lanes at a few hundred metres');
ok(Math.max(...xsOf(fit.res)) < 1000, 'and lanes that far are gone');
const north = (m) => 45 + m / 111320;
const pondRing = [];
for (let i = 0; i <= 24; i++) pondRing.push([north(200 + i * 33), east(1500 + 40 * Math.sin(i / 2))]);
for (let i = 24; i >= 0; i--) pondRing.push([north(200 + i * 33), east(1560 + 40 * Math.sin(i / 2))]);
pondRing.push(pondRing[0]);
const withPond = { elements: [...many, { type: 'way', tags: { natural: 'water' }, geometry: g(pondRing) }] };
const pondFit = fitBasemap(withPond, { origin: o, radius: 2000, route: routeLL, budget: Math.round(fullSize / 2) });
const pond = pondFit.water.map(absPoints).find((pts) => pts.some(([x]) => x > 1400));
ok(pond && pond.length >= 8, 'a narrow winding pond 1.5 km out keeps its shape, not a shard (' + (pond ? pond.length : 0) + ' points): tolerance is at most a fortieth of its size');

console.log('\n=== frame ===\n');
const f = frameFor([{ lat: 45, lon: -93 }, { lat: 45.01, lon: -93 }]);
const wM = (f.east - f.west) * 111320 * Math.cos(45 * Math.PI / 180), hM = (f.north - f.south) * 111320;
ok(f.south < 45 && f.north > 45.01, 'frame contains the route with margin');
ok(wM / hM >= 16 / 9 - 0.01, 'frame is at least 16:9 so the stage never shows empty edges (' + (wM / hM).toFixed(2) + ')');

console.log('\n=== Sarah\'s committed basemap ===\n');
const file = new URL('../../walkers/_src/sarah/basemap.json', import.meta.url);
ok(existsSync(file), 'sarah/basemap.json exists');
if (existsSync(file)) {
  const raw = readFileSync(file, 'utf8');
  const b = JSON.parse(raw);
  ok(raw.length <= 60 * 1024, 'within the 60 KB budget (' + (raw.length / 1024).toFixed(1) + ' KB)');
  ok(b.water.length > 0 && b.res.length > 50, 'has the river and the town\'s streets');
  ok(b.labels.some((l) => l.text === 'St. Croix River' && l.kind === 'water'), 'labels the river');
  ok(Math.abs(b.origin.lat - 45.0581) < 0.01, 'origin sits in Stillwater');
}

console.log(`\npassed: ${passed}\nfailed: ${failed}`);
if (failures.length) { console.log('\nfailures:'); failures.forEach((x) => console.log('  - ' + x)); }
process.exit(failed ? 1 : 0);
