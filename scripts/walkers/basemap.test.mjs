// Run via: node scripts/walkers/basemap.test.mjs
import { readFileSync, existsSync } from 'node:fs';
import { routeOrigin, projector, rdp, assembleRings, pathD, basemapFromOsm, frameFor } from './basemap.mjs';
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
ok(bm.water.length === 1 && bm.water[0].endsWith('Z'), 'the water relation becomes one closed ring; inner members are skipped');

const slivers = basemapFromOsm({ elements: [
  { type: 'way', tags: { natural: 'water' }, geometry: g([[45, -93], [45.0001, -93]]) },
  { type: 'way', tags: { natural: 'water' }, geometry: g([[45, -93], [45.0004, -93], [45.0004, -92.9996]]) },
  { type: 'relation', tags: { natural: 'water' }, members: [{ role: 'outer', geometry: g([[45, -93], [45.0001, -93]]) }] }
] }, { origin: o, radius: 2000 });
ok(slivers.water.length === 1, 'a water ring with fewer than 3 points is dropped, a triangle kept (' + slivers.water.length + ')');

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
