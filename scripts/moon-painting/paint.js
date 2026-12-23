// The story's own walk, painted in stages: each stage is the whole picture with less in it.
const { W, H, PIG: P, mix, clamp, ss, noise, fbm, rng, Painting } = Emaki, K = Compose.kit, X = Scenes.kit, lerp = K.lerp;
// The walk unfolded: [distance along, height], from scenes 01 to 07 of the page.
const WALK = [[0,.02],[.06,.05],[.12,.13],[.17,.16],[.22,.06],[.27,.1],[.33,.2],[.38,.32],[.43,.44],[.48,.62],[.53,.76],[.57,.92],[.6,1],[.63,.93],[.67,.72],[.72,.52],[.77,.34],[.82,.27],[.87,.33],[.92,.28],[1,.04]];
const prof = (u) => { let i = 0; while (i < WALK.length - 2 && u > WALK[i + 1][0]) i++; const [a, A] = WALK[i], [b, B] = WALK[i + 1]; return 0.2 + 0.95 * mix(A, B, ss(0, 1, clamp((u - a) / (b - a)))); };
const m = { doy: 300, sun: -3.5 }, G = K.along(K.YEAR, m.doy), SK = K.along(K.SKY, m.sun);
let crest;
function paint(has) {
  const sky = has.sky ? { pig: lerp(SK.top, G.high, 0.3), d: SK.d * 1.05, h: 0.56, low: lerp(K.clean(lerp(SK.low, G.air, 0.4)), P.ochre, 0.45), d2: SK.d2 * 0.62, y2: 0.42 } : { pig: P.sumi, d: 0, h: 0.5, d2: 0, y2: 0.4 };
  const spec = { ...G, id: 10, hz: 0.6, paper: [0.955, 0.938, 0.9], damp: 1, sky, moon: has.moon ? { x: 0.27, y: 0.2, r: 0.1, pig: P.ochre, d: 0.16 } : { x: -9, y: -9, r: 0.001 } };
  const p = new Painting(spec); Object.assign(p, { spec, left: true, lean: 0, r: rng(3) });
  const { pig, pig2 } = spec;
  const hill = (cx, w, h, base, seed, tone, o = {}) => p.ridge({ cx, w, h, base, seed, tone, pig, pig2, sharp: 1.2, mist: 1, ...o });
  if (has.others) { hill(120, 420, 270, 830, 12.4, 0.34, { sharp: 1.5 }); hill(930, 380, 330, 850, 31.2, 0.34, { sharp: 1.5 }); hill(420, 460, 200, 850, 44.6, 0.38); }
  if (has.ridge) { const top = hill(505, 640, 500, 985, 8.4, 0.86, { sharp: 0.75, prof }); crest = Array.from({ length: 201 }, (_, i) => [i * 5, +top(Math.min(999, i * 5)).toFixed(1)]); }
  if (has.others) { hill(40, 330, 190, 1100, 52.5, 0.8, { sharp: 0.7 }); hill(985, 380, 200, 1120, 63.4, 0.82, { sharp: 0.7 }); }
  if (has.lake) {
    const shore = []; for (let i = 0; i < 200; i++) { const a = (i / 200) * 6.283, k = 1 + 0.1 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 5); shore.push([Math.cos(a) * k, Math.sin(a) * k]); }
    X.lake(p, { route: shore }, 430, 1200, 1000, { tilt: 0.27, deep: 0.5, tone: 0.95, s: 1.5 });
  }
  if (has.moon) for (let y = 1130; y < 1330; y++) for (let x = 120; x < 420; x++) { const rip = (fbm(x * 0.012, y * 0.3, 2) - 0.5) * 60, e = Math.hypot((x + rip - 270) / 62, (y - 1205) / 58); p.lift(y * W + x, 0.62 * (1 - ss(0.75, 1.15, e)) * ss(0.3, 0.55, noise(x * 0.01, y * 0.33)), [0.97, 0.91, 0.76]); }
  if (has.birds) for (const [x, y, t, n] of [[690, 300, 0.55, 42], [850, 375, 0.2, 18]]) K.murmur(p, n, x / W, y, { t }, rng(x));
  if (has.others) {
    hill(850, 330, 60, 1462, 71, 1.0, { sharp: 0.1, rough: 2, mist: 0.6 });
    const r = rng(9); for (let i = 0; i < 4; i++) p.pine(p.g, 760 + i * 62, 1440 + (i % 2) * 9, [250, 330, 280, 190][i], r, (r() - 0.5) * 0.3); p.press(pig, 1.3, [560, 1000, 1000, 1470], 0.35);
    X.pilgrim(p, 610, 1446, 104, 1);
  }
  if (has.walker) X.pilgrim(p, 610, 1446, 104, 1);
  return p.render();
}
const stages = [{}, { ridge: 1 }, { ridge: 1, lake: 1 }, { ridge: 1, lake: 1, birds: 1 }, { ridge: 1, lake: 1, birds: 1, others: 1 }, { ridge: 1, lake: 1, birds: 1, others: 1, sky: 1, moon: 1 }];
const out = { imgs: [] };
for (const s of stages) { const c = paint(s), v = document.createElement('canvas'); v.width = W; v.height = H; v.getContext('2d').drawImage(c, 0, 0); out.imgs.push(v.toDataURL('image/png')); }
out.crest = crest;
// The walker cut out of the paper, for a sheet where everything else is gone: whatever darkens the paper is ink.
{
  const box = [500, 1290, 220, 180], px = (has) => { const v = document.createElement('canvas'); v.width = W; v.height = H; const g = v.getContext('2d'); g.drawImage(paint(has), 0, 0); return g.getImageData(...box).data; };
  const bare = px({}), on = px({ walker: 1 }), v = document.createElement('canvas'); [, , v.width, v.height] = box;
  const g = v.getContext('2d'), cut = g.createImageData(v.width, v.height);
  for (let i = 0; i < on.length; i += 4) {
    const a = Math.max(...[0, 1, 2].map((c) => 1 - on[i + c] / bare[i + c]));
    if (a < 0.02) continue;
    [0, 1, 2].forEach((c) => { cut.data[i + c] = (on[i + c] - bare[i + c] * (1 - a)) / a; }); cut.data[i + 3] = 255 * a;
  }
  g.putImageData(cut, 0, 0); out.walker = v.toDataURL('image/png');
}
const pre = document.createElement('pre'); pre.id = 'out'; pre.textContent = JSON.stringify(out); document.body.append(pre);
