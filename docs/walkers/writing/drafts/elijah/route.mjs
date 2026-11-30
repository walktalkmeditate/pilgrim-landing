import { readFileSync, writeFileSync } from 'fs';
const d = JSON.parse(readFileSync(new URL('./osm.json', import.meta.url)));
const way = (id) => d.elements.find((e) => e.id === id).geometry.map((p) => ({ lat: p.lat, lon: p.lon }));
const pondPath = way(39857664).reverse(); // east (Riverside end) -> west (footbridge)
const toGalveston = way(40664027);         // footbridge junction -> SW
const lastBit = way(224513517).reverse();  // 44.0572,-121.3231 -> Galveston end
const out = [...pondPath, ...toGalveston.slice(1), ...lastBit.slice(1)];
const hav = (a, b) => { const r = (x) => x * Math.PI / 180; const dLat = r(b.lat - a.lat), dLon = r(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLon / 2) ** 2; return 2 * 6371008.8 * Math.asin(Math.sqrt(h)); };
let outLen = 0; for (let i = 1; i < out.length; i++) outLen += hav(out[i - 1], out[i]);
// elevation, from USGS EPQS samples: Riverside end 1105, pond path ~1097
const altFor = (p) => {
  if (p.lon > -121.3157) return 1105 - (p.lon + 121.3149) / (-0.0008) * 2.2;
  if (p.lon > -121.3179) return 1102.8 - (p.lon + 121.3157) / (-0.0022) * 5.7;
  return 1097;
};
const pick = (pts, n) => { const step = (pts.length - 1) / (n - 1); return Array.from({ length: n }, (_, i) => pts[Math.round(i * step)]); };
const outPts = pick(out, 16);
const back = [...outPts].reverse().slice(1);
const route = [...outPts, ...back].map((p) => ({ lat: +p.lat.toFixed(4), lon: +p.lon.toFixed(4), alt: Math.round(altFor(p)) }));
let total = 0, ascent = 0; for (let i = 1; i < route.length; i++) { total += hav(route[i - 1], route[i]); ascent += Math.max(0, route[i].alt - route[i - 1].alt); }
console.log('raw out length', Math.round(outLen), 'points', route.length, 'rounded total', Math.round(total), 'ascent', ascent);
writeFileSync(new URL('./route.json', import.meta.url), JSON.stringify(route));
