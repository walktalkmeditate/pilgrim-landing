/* Paints the moon we all walked with the app's own brush (js/brush/). js/moon-core.js decides
 * where everything stands; this only draws it, farthest first. `bare` leaves the walker and the
 * seal to the page. The picture says how high the ground under the walker is, every 20 across.
 */
function moonPaint(moon, notes, now, bare) {
  const { W, H, PIG: P, ss, mix, rng } = Emaki, X = Scenes.kit, K = Compose.kit;
  const plan = self.MoonCore.plan(moon, notes, now), snow = moon.month === 11 || moon.month < 2 ? 0.75 : 0;
  const temp = 12 - 13 * Math.cos(((moon.doy - 20) / 365) * 6.283), at = plan.moon;
  const p = X.begin({ id: moon.k, doy: moon.doy, sun: plan.sun, temp, turning: [null, P.rose, P.ochre, P.plum, P.rust][plan.glow], walks: [] }, {
    hz: 0.42, skyH: 0.5, y2: plan.land === 'plain' || plan.land === 'peak' ? 0.46 : 0.38, sky: 0.12 + 0.88 * plan.sky, glow: plan.sky, left: true, nosign: true, moon: at,
  });
  const { pig, pig2 } = p.spec;
  const hill = (o) => p.ridge({ pig, pig2, sharp: 1.2, mist: 1, ...o });

  // The painted moon is as full as the real one, and once the moon is over, it stays full.
  const R = at.r * W, phase = plan.age < 1 ? plan.age : 0.5, bend = Math.cos(2 * Math.PI * phase), waxing = phase < 0.5 ? 1 : -1;
  for (let y = (at.y * H - R - 2) | 0; y < at.y * H + R + 2; y++) {
    const beside = (y * W + ((at.x * W + R * (at.x > 0.5 ? -1.12 : 1.12)) | 0)) * 3, sky = [0, 1, 2].map((c) => p.buf[beside + c] * 0.97);
    for (let x = (at.x * W - R - 2) | 0; x < at.x * W + R + 2; x++) {
      const dx = (x - at.x * W) / R, dy = (y - at.y * H) / R, edge = Math.sqrt(Math.max(0, 1 - dy * dy)) * bend;
      p.lift(y * W + x, 0.9 * (1 - ss(-0.05, 0.05, dx * waxing - edge)) * (1 - ss(0.98, 1.02, Math.hypot(dx, dy))), sky);
    }
  }

  plan.flocks.forEach((f) => K.murmur(p, f.mins, f.x, f.y, { t: 0.4 }, rng(f.seed)));
  const water = plan.water, back = [...plan.hills].sort((a, b) => a.base - b.base);
  const raise = (h) => hill({ ...h, snow: snow * (h.tone < 0.5 ? 1 : h.tone < 0.75 ? 0.45 : 0) });
  const pool = () => {
    const r = rng(water.seed), a = r() * 6, shore = Array.from({ length: 160 }, (_, i) => { const t = (i / 160) * 6.283, q = 1 + 0.11 * Math.sin(3 * t + a) + 0.05 * Math.sin(5 * t + a * 2); return [Math.cos(t) * q, Math.sin(t) * q]; });
    X.lake(p, { route: shore }, water.x, water.y, water.wide, { tilt: water.tilt, deep: 0.5, s: Math.max(0.5, water.wide / 560) });
  };
  // The sea lies under its islands; other water lies in front of the hills.
  if (water && water.kind === 'sea') pool();
  back.forEach(raise);
  if (water && water.kind === 'lake') pool();
  if (water && water.kind === 'river') {
    const r = rng(water.seed), a = r() * 6;
    X.flow(p, Array.from({ length: 160 }, (_, i) => { const t = i / 159; return [water.x + Math.sin(t * 7.5 + a) * (30 + 130 * t) * (1 - 0.35 * t), water.y + t * (H - water.y + 40), mix(3, water.wide, Math.pow(t, 1.6))]; }));
  }
  [...plan.groves].sort((a, b) => a.y - b.y).forEach((g) => X.islet(p, g.x, g.y, 0.6 + 0.62 * ss(1030, 1400, g.y), rng(g.seed), g.n));
  let ground = null;
  if (plan.walker !== null) {
    const top = hill({ cx: plan.flip ? 380 : 620, w: 800, h: 84, base: 1488, seed: moon.k + 71, tone: 1, sharp: 0.1, rough: 2, mist: 0.6 });
    ground = Array.from({ length: 51 }, (_, i) => Math.round(top(Math.min(999, i * 20))) + 5);
    if (!bare) X.pilgrim(p, plan.walker, top(Math.round(plan.walker)) + 5, 104, 1);
  }
  if (snow && notes.length) for (let i = 0, f = rng(moon.k * 13); i < 150; i++) K.dot(p, f() * W, f() * H, 1.3 + f() * f() * 4.5, 0.5 + f() * 0.4, [0.99, 0.985, 0.97]);
  const picture = p.render();
  if (plan.lanterns.length) {
    const g = picture.getContext('2d'), on = self.MoonCore.afloat(water);
    plan.lanterns.map(([u, v]) => on.at(u, v)).sort((a, b) => a.y - b.y).forEach((l) => self.MoonCore.paperLantern(g, l.x, l.y, l.s * 1.1));
  }
  if (plan.sealed && !bare) {
    const g = picture.getContext('2d'), s = plan.seal;
    g.save(); g.translate(s.x, s.y); g.scale(s.wide / 100, s.wide / 100);
    g.fillStyle = '#F3EDE0'; g.fill(new Path2D(self.MoonCore.SEAL.moon));
    g.fillStyle = '#B3271E'; g.fill(new Path2D(self.MoonCore.SEAL.stone), 'evenodd'); g.restore();
  }
  picture.ground = ground;
  return picture;
}
