/* Paints a sheet of drawn walks with the app's own brush (js/brush/, copied from
 * pilgrim-ios docs/superpowers/reference/emaki). Everything drawn stays where it was
 * drawn. The season and the sky come from `when`, and the rest of the country behind it
 * from `seed`, so each new sheet is another place and one sheet stays the same place. Runs in
 * js/draw-worker.js, or on the page where a worker cannot draw. `show`, when given, is handed
 * the unfinished sheet after the far country and after each walk, with which walks were new. `alone`
 * leaves the walker out.
 */
// Far hills as [middle, half width, height, how far below the horizon], and how often snow or mist comes.
const COUNTRIES = [
  [[170, 420, 150, 0], [800, 460, 190, 15]],
  [[690, 520, 330, 20], [180, 330, 110, 0]],
  [[260, 480, 300, 10], [860, 300, 130, 0]],
  [[80, 260, 90, 0], [330, 300, 130, 8], [610, 320, 105, 14], [900, 300, 150, 20]],
  [[500, 700, 210, 0], [140, 380, 170, 60], [900, 400, 150, 80]],
  [[500, 900, 60, 0]],
];
function countryOf(seed, when) {
  const r = Emaki.rng(seed * 4099), P = Emaki.PIG, pick = (a) => a[Math.floor(r() * a.length)];
  const hills = pick(COUNTRIES), flip = r() < 0.5, horizon = 640 + r() * 130;
  const glow = pick([null, null, P.rose, P.ochre, P.plum, P.rust]), sun = when.sun + (r() - 0.5) * 7, w = r();
  const cold = when.temp < 5, weather = w < (cold ? 0.4 : 0) ? 'snow' : w > 0.72 ? 'mist' : 'clear';
  return { hills: hills.map(([x, ...rest]) => [flip ? 1000 - x : x, ...rest]), horizon, glow, sun, weather, gray: weather === 'clear' ? 0 : 0.35 };
}
const PARTS = 7;
function drawPaint(strokes, when, seed, show, alone) {
  const { W, H, mix, clamp, ss, fbm, rng } = Emaki, C = self.DrawCore, X = Scenes.kit, K = Compose.kit;
  const walks = strokes.map((s, i) => ({ s, i, kind: C.kindOf(s) }));
  const lakes = walks.filter((w) => w.kind === 'lake').map((w) => w.s);
  const moon = walks.filter((w) => w.kind === 'moon').map((w) => C.box(w.s)).pop();

  const land = countryOf(seed, when), snow = land.weather === 'snow' ? 0.8 : 0;
  const p = X.begin({ id: seed, doy: when.doy, sun: land.sun, temp: when.temp, turning: land.glow, walks: [] }, {
    hz: 0.44, skyH: 0.52, y2: land.horizon / H - 0.1, grey: land.gray, left: true, nosign: true,
    moon: moon ? { x: moon.cx / W, y: moon.cy / H, r: (moon.w + moon.h) / 4 / W } : { x: -9, y: -9, r: 0.001 },
  });
  const { pig, pig2 } = p.spec, r = rng(seed * 77);
  const hill = (o) => p.ridge({ pig, pig2, sharp: 1.2, mist: 1, ...o });

  // Snow hides a ridge's edge, so it stays on the hills behind: the edge that was drawn is the point.
  land.hills.forEach(([cx, w, h, down], i) => hill({ cx, w, h, base: land.horizon + down, seed: seed + 3.4 + i * 5.8, tone: 0.28 + i * 0.03, snow }));
  if (land.weather === 'mist') X.mist(p, land.horizon - 40, 46, 0.7, seed);
  if (show) show(p.render(), walks.filter((w) => w.kind === 'moon').map((w) => w.i));

  const paint = {
    ridge({ s, i }) {
      const c = C.crest(s), cx = (c.x0 + c.x1) / 2, w = ((c.x1 - c.x0) / 2) * 1.35, sd = seed + i * 7.3;
      // The brush roughens the outline it is given, so what it will do is taken back out: the top stays the drawn line.
      const prof = (v) => {
        const u = v * 2 - 1, x = cx + u * w;
        const env = Math.pow(1 - Math.pow(Math.abs(u), 1.25), 1.475);
        const rough = 0.61 + 0.45 * (1 - Math.abs(2 * fbm((x * 0.0105) / Math.sqrt(w / 300) + sd, sd * 1.7, 5) - 1));
        const want = c.at(x) + (fbm(x * 0.06 + sd, sd, 3) - 0.5) * Math.min(14, c.at(x) * 0.1);
        return want / (c.high * Math.max(0.04, env) * rough);
      };
      hill({ cx, w, h: c.high, base: c.base, seed: sd, tone: mix(0.5, 0.98, ss(750, 1400, c.base)), sharp: 1, rough: 0, prof });
    },
    lake({ s }) {
      const L = C.smooth(C.resample(s, 200), 4), b = C.box(L);
      X.lake(p, { route: L }, b.cx, b.cy, b.w, { tilt: b.h / b.w, deep: 0.5, s: clamp(b.w / 420, 0.35, 1.5) });
    },
    river({ s }) {
      const L = C.smooth(C.resample(C.runOut(C.resample(s, 80), lakes), 160), 6);
      const near = clamp(C.lengthOf(L) * 0.07, 12, 66);
      X.flow(p, L.map(([x, y], i) => [x, y, mix(2.5, near, Math.pow(i / 159, 1.5))]));
    },
    tree({ s, i }) { X.islet(p, s[0][0], s[0][1], mix(0.8, 2.3, ss(500, 1450, s[0][1])), rng(seed + i * 31), 1); },
    birds({ s, i }) { K.murmur(p, 34 + (i % 3) * 12, s[0][0] / W, s[0][1], { t: 0.55 }, rng(seed + i * 17)); },
  };
  const far = (w) => (w.kind === 'birds' ? 0 : C.depth(w.kind, w.s));
  const order = walks.filter((w) => w.kind !== 'moon').sort((a, b) => far(a) - far(b)), several = Math.ceil(order.length / PARTS);
  for (let i = 0; i < order.length; i += several) {
    const part = order.slice(i, i + several);
    part.forEach((w) => paint[w.kind](w));
    if (show) show(p.render(), part.map((w) => w.i));
  }

  if (land.weather === 'mist') X.mist(p, 1010 + (seed % 7) * 22, 34, 0.42, seed + 9);
  if (snow) for (let i = 0, f = rng(seed * 13); i < 190; i++) K.dot(p, f() * W, f() * H, 1.4 + f() * f() * 5, 0.5 + f() * 0.45, [0.99, 0.985, 0.97]);

  // On the homepage the walker is already standing on the paper, so only the ground comes to them.
  if (alone) { hill({ cx: 700, w: 520, h: 60, base: 1501, seed: 71, tone: 1, sharp: 0.1, rough: 2, mist: 0.6 }); return p.render(); }

  // Someone is walking it, on whichever side of the foot of the page has more room.
  const busy = (left) => walks.reduce((n, w) => n + w.s.filter(([x, y]) => y > 1230 && x < 500 === left).length, 0);
  const side = busy(true) < busy(false) ? -1 : 1, cx = 500 + side * 330;
  hill({ cx, w: 340, h: 62, base: 1466, seed: seed + 71, tone: 1, sharp: 0.1, rough: 2, mist: 0.6 });
  X.pilgrim(p, cx - side * 70, 1424, 112, -side);
  if (walks.length > 2) {
    const visitor = when.doy < 75 || when.doy > 340 ? 'fox' : when.doy < 160 ? 'hare' : when.doy < 250 ? 'turtle' : 'deer';
    Marks.animal(p, visitor, cx + side * 70, 1436, 84, -side);
  }
  return p.render();
}
