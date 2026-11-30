// Run via: node scripts/walkers/plates.test.mjs
import { readFileSync, readdirSync } from 'node:fs';
import { renderPlateSvg, PLATE_TINTS, PLATE_GROUNDS, parsePathD } from './plates.mjs';
import { projector } from './basemap.mjs';
let passed = 0, failed = 0;
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; console.log('  ✗ ' + l); } };

const SRC = new URL('../../walkers/_src/', import.meta.url);
const chapters = readdirSync(SRC, { withFileTypes: true }).filter((d) => d.isDirectory())
  .map((d) => ({
    walk: JSON.parse(readFileSync(new URL(`${d.name}/walk.json`, SRC), 'utf8')),
    basemap: JSON.parse(readFileSync(new URL(`${d.name}/basemap.json`, SRC), 'utf8'))
  })).sort((a, b) => a.walk.chapter - b.walk.chapter);

const pathsOf = (svg, cls) => [...svg.matchAll(new RegExp(`<path class="${cls}" d="([^"]+)"`, 'g'))].map((m) => m[1]);
const pointsOf = (d) => parsePathD(d).flat();
const bbox = (pts) => ({ x0: Math.min(...pts.map((p) => p[0])), x1: Math.max(...pts.map((p) => p[0])), y0: Math.min(...pts.map((p) => p[1])), y1: Math.max(...pts.map((p) => p[1])) });

ok(PLATE_TINTS.length === 12 && Object.keys(PLATE_GROUNDS).length === 5, 'twelve tints, five grounds');
ok(chapters.length === 12, 'twelve chapters');

for (const { walk, basemap } of chapters) {
  const { svg, bytes } = renderPlateSvg(walk, basemap);
  console.log(`\n=== ${walk.slug} (${bytes} B) ===`);
  ok(svg.startsWith('<svg viewBox="0 0 400 300"'), 'a 400x300 svg');
  const everything = [...svg.matchAll(/ d="([^"]+)"/g)].flatMap((m) => pointsOf(m[1]));
  ok(everything.length > 10 && everything.every(([x, y]) => x >= -4.001 && x <= 404.001 && y >= -4.001 && y <= 304.001), 'no coordinate outside -4..404 x -4..304');
  const glow = bbox(pointsOf(svg.match(/<path class="glow" d="([^"]+)"/)[1]));
  ok(glow.x0 >= 0 && glow.x1 <= 400 && glow.y0 >= 0 && glow.y1 <= 300, 'the route is inside the plate');
  ok(Math.abs((glow.x0 + glow.x1) / 2 - 200) <= 60 && Math.abs((glow.y0 + glow.y1) / 2 - 150) <= 45, 'the route is roughly centred (within 15%)');
  ok(bytes <= 9 * 1024, 'under 9 KB');
  ok(/<path class="rt" [^>]*pathLength="1"/.test(svg) && /<circle [^>]*class="st"/.test(svg), 'route path and start dot');
  ok(pathsOf(svg, 'mj').length > 0 || pathsOf(svg, 'rs').length > 0, 'streets are drawn');
  if (walk.slug === 'tomas') {
    ok(pathsOf(svg, 'rs').length === 0 && pathsOf(svg, 'ft').length === 0, 'the long route has no residential and no footpaths');
    ok(pathsOf(svg, 'mj').length > 0, 'the long route keeps major roads');
  }
}

console.log('\n=== a basemap smaller than the padded frame ===');
{
  const origin = { lat: 45, lon: -92 };
  const P = projector(origin);
  const walk = { route: [{ lat: 45, lon: -92 }, { lat: 45.002, lon: -91.998 }, { lat: 45.0035, lon: -92.001 }] };
  const m = (lat, lon) => P(lat, lon);
  const [ax, ay] = m(45.0035, -92.001), [bx, by] = m(45.002, -91.998);
  const cover = { x0: Math.min(ax, bx, 0) - 250, x1: Math.max(ax, bx, 0) + 250, y0: Math.min(ay, by, 0) - 150, y1: Math.max(ay, by, 0) + 150 };
  const line = (pts) => 'M' + pts.map((p) => p.join(' ')).join('L');
  const basemap = { origin, radius: 500, major: [line([[cover.x0, cover.y0], [cover.x1, cover.y1]])], res: [line([[cover.x0, cover.y1], [cover.x1, cover.y0]])], foot: [], water: [], river: [], stream: [] };
  const out = renderPlateSvg(walk, basemap);
  ok(out.frame.shrunk === true, 'the frame was shrunk');
  const f = out.frame;
  ok(f.x0 >= cover.x0 - 1e-6 && f.x1 <= cover.x1 + 1e-6 && f.y0 >= cover.y0 - 1e-6 && f.y1 <= cover.y1 + 1e-6, 'the frame lies within the coverage');
  const pts = [...out.svg.matchAll(/<path class="(?:mj|rs)" d="([^"]+)"/g)].flatMap((m2) => pointsOf(m2[1]));
  ok(pts.length >= 4 && pts.every(([x, y]) => x >= -4.001 && x <= 404.001 && y >= -4.001 && y <= 304.001), 'the streets are drawn and stay inside the plate edge');
  const g = bbox(pointsOf(out.svg.match(/<path class="glow" d="([^"]+)"/)[1]));
  ok(g.x0 >= 0 && g.x1 <= 400 && g.y0 >= 0 && g.y1 <= 300, 'the route still stays fully inside');
}

console.log('\n=== determinism ===');
{
  const a = chapters.map((c) => renderPlateSvg(c.walk, c.basemap).svg).join('\n');
  const b = chapters.map((c) => renderPlateSvg(c.walk, c.basemap).svg).join('\n');
  ok(a === b, 'the same input renders the same output');
}

chapters.forEach((c) => {
  const r = renderPlateSvg(c.walk, c.basemap, { budget: 7000 });
  ok(r.bytes <= 7000 && /class="rt"/.test(r.svg), c.walk.slug + ': a 7 KB budget is kept, and the route survives it (' + r.bytes + ' B)');
});

chapters.forEach((c) => {
  const r = renderPlateSvg(c.walk, c.basemap, { budget: 7000 });
  if (r.long) return;
  const feet = (r.svg.match(/class="ft"/g) || []).length;
  ok(feet >= 1, c.walk.slug + ': a plate that is not a long route keeps at least one footpath (' + feet + ')');
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
