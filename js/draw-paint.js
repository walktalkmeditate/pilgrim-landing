/* Paints a sheet of drawn walks with the app's own brush (js/brush/, copied from
 * pilgrim-ios docs/superpowers/reference/emaki). Everything drawn stays where it was
 * drawn; the season and the sky come from `when`. Runs in js/draw-worker.js, or on
 * the page where a worker cannot draw.
 */
function drawPaint(strokes, when, seed) {
  const { W, H, mix, clamp, ss, fbm, rng } = Emaki, C = self.DrawCore, X = Scenes.kit, K = Compose.kit;
  const walks = strokes.map((s, i) => ({ s, i, kind: C.kindOf(s) }));
  const lakes = walks.filter((w) => w.kind === 'lake').map((w) => w.s);
  const moon = walks.filter((w) => w.kind === 'moon').map((w) => C.box(w.s)).pop();

  const p = X.begin({ id: seed, doy: when.doy, sun: when.sun, temp: when.temp, walks: [] }, {
    hz: 0.44, skyH: 0.52, y2: 0.36, left: true, nosign: true,
    moon: moon ? { x: moon.cx / W, y: moon.cy / H, r: (moon.w + moon.h) / 4 / W } : { x: -9, y: -9, r: 0.001 },
  });
  const { pig, pig2 } = p.spec, r = rng(seed * 77);
  const hill = (o) => p.ridge({ pig, pig2, sharp: 1.2, mist: 1, ...o });

  hill({ cx: 170, w: 420, h: 150, base: 700, seed: seed + 3.4, tone: 0.3 });
  hill({ cx: 800, w: 460, h: 190, base: 715, seed: seed + 9.2, tone: 0.32 });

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
    moon() {},
  };
  const far = (w) => (w.kind === 'birds' ? 0 : C.depth(w.kind, w.s));
  [...walks].sort((a, b) => far(a) - far(b)).forEach((w) => paint[w.kind](w));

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
