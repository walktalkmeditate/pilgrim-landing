// Elevations for the /walk scroll bake, from the source open-pilgrimages
// itself uses (scripts/fetch-elevation.ts there): OpenTopoData's public
// instance, SRTM 30 m (public domain) unless a section declares EU-DEM.
// Its published limits are 100 locations per request, one request a second
// and 1,000 a day; every reading is cached so a rerun asks only for points
// it has never seen.

export const BASE = 'https://api.opentopodata.org/v1';
export const BATCH = 100;
export const DELAY_MS = 1000;
export const DATASETS = new Set(['srtm30m', 'eudem25m']);

export const keyOf = ([lon, lat]) => lat.toFixed(5) + ',' + lon.toFixed(5);

export async function elevations(points, { dataset, cache, fetchJson, sleep }) {
  if (!DATASETS.has(dataset)) throw new Error('unknown elevation dataset ' + JSON.stringify(dataset));
  const bucket = cache[dataset] || (cache[dataset] = {});
  const missing = [...new Set(points.map(keyOf))].filter((k) => !(k in bucket));
  for (let i = 0; i < missing.length; i += BATCH) {
    const batch = missing.slice(i, i + BATCH);
    await sleep(DELAY_MS);
    const body = await fetchJson(BASE + '/' + dataset + '?locations=' + batch.join('|'));
    if (!body || body.status !== 'OK' || !Array.isArray(body.results) || body.results.length !== batch.length) {
      throw new Error('OpenTopoData ' + dataset + ' answered ' + JSON.stringify(body && (body.status || body.error)) + ' for ' + batch.length + ' points');
    }
    batch.forEach((k, j) => { bucket[k] = body.results[j].elevation; });
  }
  return fillVoids(points.map((p) => bucket[keyOf(p)]));
}

const isReading = (v) => typeof v === 'number' && Number.isFinite(v);

export function fillVoids(values) {
  const known = [];
  values.forEach((v, i) => { if (isReading(v)) known.push(i); });
  if (!known.length) throw new Error('no elevation readings at all');
  return values.map((v, i) => {
    if (isReading(v)) return v;
    const after = known.find((k) => k > i);
    let before;
    for (const k of known) { if (k < i) before = k; else break; }
    if (before === undefined) return values[after];
    if (after === undefined) return values[before];
    return values[before] + ((i - before) / (after - before)) * (values[after] - values[before]);
  });
}
