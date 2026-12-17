// The /walk scroll bake's pure geometry. A road's track becomes an elevation
// profile on the duck's km scale (the stage distances, which the duck's own
// kmFromStart uses), its sacred sites snap onto the track, and a pilgrimage
// walked in legs joins into one scroll. No IO: bake-scrolls.mjs feeds it.

const R_KM = 6371.0088;
export const STEP_KM = 1;
// open-pilgrimages lists some sites off the track (Kumano's Nachi and
// Hayatama, 20+ km away); those belong to the duck's closure legs, not here.
export const SITE_SNAP_KM = 0.5;

// Short roads are sampled finer, so a 36 km mountain road keeps its passes.
export function stepFor(km) {
  return Math.max(0.25, Math.min(1, Math.ceil((km / 150) * 4) / 4));
}

// A track much longer than its stages is an unordered set of ways folding
// back on itself; its profile and positions cannot be trusted.
export const FOLD_RATIO = 1.2;

const rad = (d) => (d * Math.PI) / 180;

export function round(v, digits) {
  const k = 10 ** digits;
  return Math.round(v * k) / k;
}

export function haversineKm(a, b) {
  const dLat = rad(b[1] - a[1]);
  const dLon = rad(b[0] - a[0]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[1])) * Math.cos(rad(b[1])) * Math.sin(dLon / 2) ** 2;
  return 2 * R_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function cumulativeKm(coords) {
  const out = [0];
  for (let i = 1; i < coords.length; i++) out.push(out[i - 1] + haversineKm(coords[i - 1], coords[i]));
  return out;
}

export function resample(coords, cum, stepKm) {
  const total = cum[cum.length - 1];
  const out = [];
  let j = 0;
  for (let i = 0; i * stepKm < total; i++) {
    const km = i * stepKm;
    while (cum[j + 1] < km) j++;
    const span = cum[j + 1] - cum[j];
    const t = span > 0 ? (km - cum[j]) / span : 0;
    out.push([km, coords[j][0] + t * (coords[j + 1][0] - coords[j][0]), coords[j][1] + t * (coords[j + 1][1] - coords[j][1])]);
  }
  const last = coords[coords.length - 1];
  out.push([total, last[0], last[1]]);
  return out;
}

export function nearestKm(coords, cum, point, maxOffKm) {
  let best = Infinity;
  let at = -1;
  for (let i = 0; i < coords.length; i++) {
    const d = haversineKm(point, coords[i]);
    if (d < best) { best = d; at = i; }
  }
  return best <= maxOffKm ? cum[at] : null;
}

export function profileFrom(samples, heights, scale) {
  return samples.map((s, i) => [round(s[0] * scale, 1), Math.round(heights[i]), round(s[1], 4), round(s[2], 4)]);
}

export function pickSites(features, rule, coords, cum, scale) {
  const sites = [];
  for (const f of features) {
    const p = f.properties || {};
    if (p.type !== 'sacred_site' || !rule.kinds.includes(p.subtype)) continue;
    if (rule.numbered && typeof p.templeNumber !== 'number') continue;
    const along = nearestKm(coords, cum, f.geometry.coordinates, SITE_SNAP_KM);
    if (along === null) continue;
    const site = { km: round(along * scale, 1), name: p.name, kind: p.subtype };
    const ja = p.nameLocalized && p.nameLocalized.ja;
    if (ja) site.ja = ja;
    if (typeof p.templeNumber === 'number') site.n = p.templeNumber;
    sites.push(site);
  }
  return sites.sort((a, b) => a.km - b.km);
}

export function zonesFor(stages, zoneOf) {
  const zones = [];
  let km = 0;
  for (const stage of stages) {
    const tz = zoneOf(stage.index);
    if (!tz) throw new Error('no time zone for stage ' + stage.index);
    if (!zones.length || zones[zones.length - 1][1] !== tz) zones.push([round(km, 1), tz]);
    km += stage.distanceKm;
  }
  return zones;
}

export function joinLegs(legs) {
  const out = { km: 0, profile: [], sites: [], zones: [], regions: [] };
  for (const leg of legs) {
    const offset = out.km;
    const shift = (km) => round(km + offset, 1);
    leg.profile.forEach((p, i) => {
      if (i === 0 && out.profile.length) return;
      out.profile.push([shift(p[0]), p[1], p[2], p[3]]);
    });
    for (const s of leg.sites) {
      const km = shift(s.km);
      const last = out.sites[out.sites.length - 1];
      if (last && last.name === s.name && Math.abs(last.km - km) < 1) continue;
      out.sites.push(Object.assign({}, s, { km }));
    }
    for (const [from, tz] of leg.zones) {
      if (!out.zones.length || out.zones[out.zones.length - 1][1] !== tz) out.zones.push([shift(from), tz]);
    }
    for (const [from, ja] of leg.regions || []) {
      if (!out.regions.length || out.regions[out.regions.length - 1][1] !== ja) out.regions.push([shift(from), ja]);
    }
    out.km = shift(leg.km);
  }
  return out;
}
