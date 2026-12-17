#!/usr/bin/env node
// Bakes /walk's scroll files from open-pilgrimages, by hand, once per release:
//   node scripts/walk/bake-scrolls.mjs [path/to/open-pilgrimages]
// Writes assets/walk/scrolls/<id>.json for every section with a track, and for
// every pilgrimage walked in legs (Shikoku 88), so whichever road the duck
// chooses next already has its landscape. The page never fetches
// open-pilgrimages or OpenTopoData; it reads these files.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { stepFor, FOLD_RATIO, round, cumulativeKm, resample, profileFrom, pickSites, zonesFor, joinLegs } from './scroll-core.mjs';
import { elevations } from './elevation.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..');
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));

export function readTrack(dir) {
  const main = join(dir, 'route.main.geojson');
  const full = join(dir, 'route.geojson');
  const file = existsSync(main) ? main : existsSync(full) ? full : null;
  if (!file) return null;
  const lines = (readJson(file).features || []).filter((f) =>
    f.geometry && f.geometry.type === 'LineString' && (file === main || (f.properties || {}).type === 'main'));
  if (lines.length !== 1) return null;
  return lines[0].geometry.coordinates.map((c) => [c[0], c[1]]);
}

const nameOf = (meta, fallback) => (typeof meta.name === 'string' ? meta.name : (meta.name && meta.name.en) || fallback);
const datasetOf = (meta) => (meta.overview && meta.overview.elevationRange && meta.overview.elevationRange.dataset) || 'srtm30m';
const practicesOf = (meta) => ((meta.cultural && meta.cultural.practices) || []).map((p) => p.name && p.name.en);

async function bakeSection({ dir, id, pilgrimage, road, elevate, zoneOf }) {
  const track = readTrack(dir);
  if (!track) return { skipped: 'no single main track in route.main.geojson or route.geojson' };
  const stagesFile = join(dir, 'stages.json');
  const stages = existsSync(stagesFile) ? readJson(stagesFile).stages || [] : [];
  if (!stages.length) return { skipped: 'no stages' };
  const meta = readJson(join(dir, 'metadata.json'));
  const waypointsFile = join(dir, 'waypoints.geojson');
  const features = existsSync(waypointsFile) ? readJson(waypointsFile).features || [] : [];
  const cum = cumulativeKm(track);
  const km = round(stages.reduce((sum, s) => sum + s.distanceKm, 0), 1);
  const length = cum[cum.length - 1];
  const zones = zonesFor(stages, (i) => zoneOf(id, pilgrimage.id, i));
  // Named from roads.json alone: open-pilgrimages' name.ja can be a whole
  // sentence (the Camino's), too long to stand beside a stretch of road.
  const regions = road.regions && road.regions[id] ? [[0, road.regions[id]]] : [];
  if (length / km > FOLD_RATIO) {
    const note = 'track is ' + (length / km).toFixed(2) + '× its stages and folds back on itself; drawn flat';
    return { meta, scroll: { km, profile: [], sites: [], zones, regions, note } };
  }
  const scale = km / length;
  const samples = resample(track, cum, stepFor(km));
  const heights = await elevate(samples.map((s) => [s[1], s[2]]), datasetOf(meta));
  return {
    meta,
    scroll: { km, profile: profileFrom(samples, heights, scale), sites: pickSites(features, road, track, cum, scale), zones, regions },
  };
}

export async function bakeAll({ opRoot, roads, elevate, zoneOf, log }) {
  const index = readJson(join(opRoot, 'index.json'));
  const source = 'open-pilgrimages ' + (index.release || 'unknown');
  const files = {};
  const skipped = [];
  for (const pilgrimage of index.pilgrimages) {
    const road = roads[pilgrimage.id];
    if (!road) throw new Error('scripts/walk/roads.json has no entry for pilgrimage ' + pilgrimage.id);
    const head = { name: pilgrimage.name.en, nameJa: pilgrimage.name.ja || null, companion: road.companion ? road.companion.id : null, source };
    const legs = [];
    const practices = new Set();
    for (const id of pilgrimage.sections) {
      const result = await bakeSection({ dir: join(opRoot, 'routes', id), id, pilgrimage, road, elevate, zoneOf });
      if (result.skipped) {
        skipped.push({ id, reason: result.skipped });
        log(id + ': skipped, ' + result.skipped);
        continue;
      }
      practicesOf(result.meta).forEach((p) => practices.add(p));
      files[id] = Object.assign({ id, route: nameOf(result.meta, id) }, head, result.scroll);
      legs.push(result.scroll);
      log(id + ': ' + result.scroll.km + ' km, ' + result.scroll.sites.length + ' sites');
    }
    if (road.companion && legs.length && !practices.has(road.companion.practice)) {
      throw new Error(pilgrimage.id + ': companion practice "' + road.companion.practice + '" is not in any section\'s metadata.cultural.practices');
    }
    if (pilgrimage.kind === 'legs') {
      if (legs.length === pilgrimage.sections.length) {
        files[pilgrimage.id] = Object.assign({ id: pilgrimage.id, route: pilgrimage.name.en }, head, joinLegs(legs));
        log(pilgrimage.id + ': ' + legs.length + ' legs joined');
      } else {
        skipped.push({ id: pilgrimage.id, reason: 'a leg has no track' });
      }
    }
  }
  return { files, skipped };
}

async function main() {
  const require = createRequire(import.meta.url);
  const { getStageTz } = require('../bake-daylight-routes');
  const opRoot = process.argv[2] || join(ROOT, '..', 'open-pilgrimages');
  const roads = readJson(join(HERE, 'roads.json'));
  const cacheFile = join(ROOT, '.cache', 'walk-elevation.json');
  const cache = existsSync(cacheFile) ? readJson(cacheFile) : {};
  const fetchJson = async (url) => {
    const res = await fetch(url, { headers: { 'User-Agent': 'pilgrim-landing scroll bake' } });
    if (!res.ok) throw new Error('OpenTopoData HTTP ' + res.status + ' for ' + url.slice(0, 80));
    return res.json();
  };
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const elevate = async (points, dataset) => {
    try {
      return await elevations(points, { dataset, cache, fetchJson, sleep });
    } finally {
      mkdirSync(dirname(cacheFile), { recursive: true });
      writeFileSync(cacheFile, JSON.stringify(cache));
    }
  };
  const zoneOf = (sectionId, pilgrimageId, i) => getStageTz(sectionId, i) || getStageTz(pilgrimageId, i);
  const { files, skipped } = await bakeAll({ opRoot, roads, elevate, zoneOf, log: (m) => console.log('  ' + m) });
  const outDir = join(ROOT, 'assets', 'walk', 'scrolls');
  mkdirSync(outDir, { recursive: true });
  for (const [id, scroll] of Object.entries(files)) writeFileSync(join(outDir, id + '.json'), JSON.stringify(scroll) + '\n');
  console.log('wrote ' + Object.keys(files).length + ' scrolls to assets/walk/scrolls; skipped: ' + (skipped.map((s) => s.id).join(', ') || 'none'));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error('bake-scrolls: ' + e.message); process.exit(1); });
}
