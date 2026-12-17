// Run via: node scripts/walk/bake-scrolls.test.mjs
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { readTrack, bakeAll } from './bake-scrolls.mjs';

let passed = 0, failed = 0; const failures = [];
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } };
const eq = (a, b, l) => ok(JSON.stringify(a) === JSON.stringify(b), l + '  (' + JSON.stringify(a) + ' vs ' + JSON.stringify(b) + ')');

const root = mkdtempSync(join(tmpdir(), 'walk-bake-'));
const put = (rel, data) => { const p = join(root, rel); mkdirSync(join(p, '..'), { recursive: true }); writeFileSync(p, JSON.stringify(data)); };
const line = (coords, props) => ({ type: 'Feature', properties: props || {}, geometry: { type: 'LineString', coordinates: coords } });
const site = (lon, lat, props) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [lon, lat, 50] }, properties: Object.assign({ type: 'sacred_site' }, props) });

put('index.json', { release: 'v9.9.9', pilgrimages: [
  { id: 'alt', kind: 'alternatives', name: { en: 'Alt Way', ja: '代道' }, sections: ['alt-a', 'alt-stub', 'alt-fold'] },
  { id: 'legs', kind: 'legs', name: { en: 'Leg Way' }, sections: ['leg-1', 'leg-2'] },
] });
put('routes/alt-a/route.main.geojson', { type: 'FeatureCollection', features: [line([[0, 0], [0.01, 0], [0.02, 0], [0.03, 0]], { type: 'main' })] });
put('routes/alt-a/stages.json', { stages: [{ index: 0, distanceKm: 3 }] });
put('routes/alt-a/metadata.json', { name: { en: 'Alt A' }, cultural: { practices: [{ name: { en: 'Crow' } }] } });
put('routes/alt-a/waypoints.geojson', { features: [
  site(0.0101, 0.0005, { name: 'Gate', subtype: 'oji', nameLocalized: { ja: '門' } }),
  site(0.02, 0, { name: 'A Church', subtype: 'church' }),
  site(0.02, 0.05, { name: 'Off Road', subtype: 'oji' }),
] });
put('routes/alt-stub/metadata.json', { name: { en: 'Stub' } });
put('routes/alt-fold/route.main.geojson', { features: [line([[0, 0], [0.03, 0], [0, 0], [0.03, 0]])] });
put('routes/alt-fold/stages.json', { stages: [{ index: 0, distanceKm: 3 }] });
put('routes/alt-fold/metadata.json', { name: { en: 'Alt Fold' }, cultural: { practices: [{ name: { en: 'Crow' } }] } });
put('routes/leg-1/route.geojson', { features: [line([[0, 0], [0.01, 0], [0.02, 0]], { type: 'main' }), line([[9, 9], [9.1, 9]], { type: 'variant' })] });
put('routes/leg-1/stages.json', { stages: [{ index: 0, distanceKm: 2 }] });
put('routes/leg-1/metadata.json', { name: { en: 'Leg 1' }, overview: { elevationRange: { dataset: 'eudem25m' } } });
put('routes/leg-1/waypoints.geojson', { features: [site(0, 0, { name: 'One', subtype: 'temple', templeNumber: 1 })] });
put('routes/leg-2/route.main.geojson', { features: [line([[0.02, 0], [0.03, 0], [0.04, 0]])] });
put('routes/leg-2/stages.json', { stages: [{ index: 0, distanceKm: 2 }] });
put('routes/leg-2/metadata.json', { name: { en: 'Leg 2' } });
put('routes/leg-2/waypoints.geojson', { features: [site(0.04, 0, { name: 'Two', subtype: 'temple', templeNumber: 2 })] });
put('routes/multi/route.geojson', { features: [line([[0, 0], [1, 0]], { type: 'main' }), line([[1, 0], [2, 0]], { type: 'main' })] });

const roads = {
  alt: { kinds: ['oji'], companion: { id: 'crow', practice: 'Crow' }, regions: { 'alt-a': '甲', 'alt-fold': '折' } },
  legs: { kinds: ['temple'], numbered: true, regions: { 'leg-1': '一', 'leg-2': '二' } },
};
const datasets = [];
const elevate = async (points, dataset) => { datasets.push(dataset); return points.map((_, i) => 100 + i); };
const zoneOf = () => 'Asia/Tokyo';
const logs = [];

console.log('\n=== readTrack ===\n');
eq(readTrack(join(root, 'routes/leg-1')), [[0, 0], [0.01, 0], [0.02, 0]], 'route.geojson: the one main line, variants ignored');
eq(readTrack(join(root, 'routes/multi')), null, 'two main lines and no route.main.geojson: no track');
eq(readTrack(join(root, 'routes/alt-stub')), null, 'a stub has no track');

console.log('\n=== bakeAll ===\n');
const { files, skipped } = await bakeAll({ opRoot: root, roads, elevate, zoneOf, log: (m) => logs.push(m) });
eq(Object.keys(files).sort(), ['alt-a', 'alt-fold', 'leg-1', 'leg-2', 'legs'], 'every section with a track, and the legs pilgrimage');
eq(skipped.map((s) => s.id), ['alt-stub'], 'the stub is skipped');
ok(/track/.test(skipped[0].reason), 'with a reason');
const a = files['alt-a'];
eq([a.id, a.route, a.name, a.nameJa, a.companion, a.source, a.km], ['alt-a', 'Alt A', 'Alt Way', '代道', 'crow', 'open-pilgrimages v9.9.9', 3], 'names, companion, source and km');
eq(a.profile[0], [0, 100, 0, 0], 'the profile starts at km 0 with the first reading');
eq(a.profile[a.profile.length - 1][0], 3, 'and ends at the stage total');
eq(a.sites, [{ km: 1, name: 'Gate', kind: 'oji', ja: '門' }], 'only listed kinds near the road, projected');
eq(a.zones, [[0, 'Asia/Tokyo']], 'zones');
eq(datasets, ['srtm30m', 'eudem25m', 'srtm30m'], 'SRTM unless the section declares another dataset');
const legs = files.legs;
eq([legs.id, legs.name, legs.companion, legs.km], ['legs', 'Leg Way', null, 4], 'legs join into one scroll');
eq(legs.sites.map((s) => [s.km, s.n]), [[0, 1], [4, 2]], 'with every leg\'s sites on one scale');
ok(legs.profile.every((p, i) => i === 0 || p[0] > legs.profile[i - 1][0]), 'km strictly increasing across the seam');
const fold = files['alt-fold'];
eq([fold.profile, fold.sites, fold.zones], [[], [], [[0, 'Asia/Tokyo']]], 'a folded track is drawn flat, keeping its zones');
ok(/folds back/.test(fold.note) && /3\.\d\d×/.test(fold.note), 'and says why, with its ratio');
eq(datasets.length, 3, 'a folded track asks for no elevations');
eq(a.regions, [[0, '甲']], 'a section named in roads.json carries its ground');
eq(fold.regions, [[0, '折']], 'and keeps it when drawn flat');
eq(files['leg-2'].regions, [[0, '二']], 'a leg on its own scroll starts at 0');
eq(legs.regions, [[0, '一'], [2, '二']], 'joined legs name each stretch from where it starts');
const bare = await bakeAll({ opRoot: root, roads: { alt: { kinds: ['oji'] }, legs: { kinds: ['temple'] } }, elevate, zoneOf, log: () => {} });
eq(bare.files['alt-a'].regions, [], 'a section the table does not name has no region');

console.log('\n=== loud failures ===\n');
let noRoad = false;
try { await bakeAll({ opRoot: root, roads: { alt: roads.alt }, elevate, zoneOf, log: () => {} }); } catch (e) { noRoad = /roads\.json/.test(e.message) && /legs/.test(e.message); }
ok(noRoad, 'a pilgrimage missing from roads.json fails and names it');
let noPractice = false;
try { await bakeAll({ opRoot: root, roads: { alt: { kinds: ['oji'], companion: { id: 'fox', practice: 'Fox' } }, legs: roads.legs }, elevate, zoneOf, log: () => {} }); } catch (e) { noPractice = /Fox/.test(e.message); }
ok(noPractice, 'a companion whose practice is not in the road\'s metadata fails');

rmSync(root, { recursive: true, force: true });
console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) { console.log('\nFailures:\n  ' + failures.join('\n  ')); process.exit(1); }
