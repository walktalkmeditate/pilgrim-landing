// One year in one minute: how far you have come at any moment, for the picture (film.mjs) and the sound (sound.py) alike.
// It begins and ends on December's blank paper, so the last frame runs into the first.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const Way = createRequire(import.meta.url)('../../js/year-way.js');
export const months = JSON.parse(readFileSync(new URL('../../assets/year-fall/way.json', import.meta.url), 'utf8'));

export const SECONDS = 60, FPS = 30, ASPECT = 9 / 16;
// Seconds from each month to the next. December is told in parts: to the blank paper, a rest there, and on.
const SPAN = { rosa: 5.0, ben: 4.3, sarah: 4.2, john: 5.0, tomas: 4.1, maya: 4.7, priya: 4.1, daniel: 4.4, amara: 7.2, grace: 4.3, elijah: 3.9 };
const REST = [2.0, 0.8], ON = 2.9; // on the blank paper at the start, and again at the end; then into January
const DOWN = SECONDS - REST[0] - REST[1] - ON - Object.values(SPAN).reduce((a, b) => a + b);
if (DOWN < 2.5) throw new Error('December has no time left: ' + DOWN);

// [second, months come]. December's blank paper is half way through it.
const POINTS = [[0, -0.5], [REST[0], -0.5], [REST[0] + ON, 0]];
for (const m of months.slice(0, 11)) { const [t, p] = POINTS.at(-1); POINTS.push([t + SPAN[m.slug], p + 1]); }
POINTS.push([SECONDS - REST[1], 11.5], [SECONDS, 11.5]);

export function come(t) {
  let i = 0; while (i < POINTS.length - 2 && t > POINTS[i + 1][0]) i++;
  const [a, p] = POINTS[i], [b, q] = POINTS[i + 1];
  return p + (q - p) * Math.min(1, Math.max(0, (t - a) / (b - a)));
}
// The second at which month k is reached. January is reached twice, a minute apart.
export const arrive = (k) => (k >= 12 ? arrive(k - 12) + SECONDS : k < 0 ? arrive(k + 12) - SECONDS : POINTS.find(([, p]) => p === k)[0]);

const TAU = Math.PI * 2, paced = (u) => u - (Math.sin(u * TAU) / TAU) * 0.86;
// Every painting in view, the same as js/year-fall.js works it out: k, and how near.
export function sights(t) {
  const p = come(t), k = Math.floor(p), at = (j) => months[((j % 12) + 12) % 12], out = [{ k, s: Way.near(at(k), ASPECT, paced(p - k)) }];
  for (let j = 1; j < 3; j++) out.push({ k: k + j, s: out[j - 1].s / Way.sight(at(k + j - 1), ASPECT, 1).S });
  return out.map((q) => ({ ...q, slug: at(q.k).slug, deep: q.s > 1 ? Way.deep(at(q.k), ASPECT, q.s) : 0 }));
}

// The seconds at which the walker's foot comes down: once for every length of their own body. In September, on the steps.
function footfalls() {
  const out = [];
  for (const m of months.filter((q) => q.walk || q.avenue)) {
    const start = arrive(months.indexOf(m)); let last = 0;
    for (let i = 0; i < 800; i++) {
      const t = start + i / 100, q = sights(t).find((e) => e.slug === m.slug); if (!q) break;
      let gone = 0;
      if (m.avenue) gone = (Way.steps(m, q.deep) - m.avenue.walk[0][1]) * 3.1;
      else for (let j = 0; j < m.walk.length - 1; j++) { const [a, b] = [m.walk[j], m.walk[j + 1]], e = Math.min(1, Math.max(0, (q.deep - a[0]) / (b[0] - a[0]))); gone += (Math.hypot(b[1] - a[1], (b[2] - a[2]) * 1.6) / ((a[3] + b[3]) / 2)) * e; }
      if (Math.floor(gone) > last) { last = Math.floor(gone); out.push([m.slug, +t.toFixed(2)]); }
    }
  }
  return out;
}
// The seconds at which you pass each of September's gates.
function gates() {
  const m = months.find((q) => q.avenue), start = arrive(months.indexOf(m)), out = [];
  for (const g of m.gates) for (let i = 0; i < 700; i++) { const q = sights(start + i / 100).find((e) => e.slug === m.slug), v = q && Way.along(m, ASPECT, q.s, g.d); if (!v || v.d < 0.2) { out.push(+(start + i / 100).toFixed(2)); break; } }
  return out;
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const rate = 100, near = Object.fromEntries(months.map((m) => [m.slug, []])), deep = Object.fromEntries(months.map((m) => [m.slug, []]));
  for (let i = 0; i < SECONDS * rate; i++) {
    const q = sights(i / rate);
    for (const m of months) { const e = q.find((x) => x.slug === m.slug); near[m.slug].push(e ? +e.s.toPrecision(4) : 0); deep[m.slug].push(e ? +e.deep.toFixed(4) : 0); }
  }
  writeFileSync(process.argv[2], JSON.stringify({ seconds: SECONDS, rate, near, deep, arrive: Object.fromEntries(months.map((m, i) => [m.slug, arrive(i)])), steps: footfalls(), gates: gates() }));
  console.log(months.map((m, i) => m.slug + ' ' + arrive(i).toFixed(1)).join(', '), '| December goes down in', DOWN.toFixed(2), '| steps', footfalls().length, '| gates', gates().join(' '));
}
