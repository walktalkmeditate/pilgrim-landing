// Runs in the page that bakes: paints one window of one month, cuts the way in, and hands it back.
async function plate({ month, name, window: w, half, cut, fade, thin, hem, alone, layer }) {
  const run = (lens) => { globalThis.LENS = lens; globalThis.DOORS = []; return new Function('WALKERS', `${BRUSH}\n${MONTHS}\nconst w = WALKERS.find((w) => w.slug === ${JSON.stringify(month)});\nconst p = Scenes.paint(YEAR.PLAN[w.slug].scene, YEAR.month(w));\nreturn { p, sheet: p.render(), noise: Emaki.noise, fbm: Emaki.fbm, ss: Emaki.ss };`)(WALKERS); };
  // August's water: first the piece of sky it holds.
  const shore = 760, foot = w.y0 + w.bh / w.z;
  if (month === 'daniel' && foot > shore) { const top = Math.max(w.y0, shore), side = 60; try { run({ x0: w.x0 - side, y0: Math.floor(shore - (foot - shore) * 0.985 - 24), z: w.z, bw: w.bw + 2 * side * w.z, bh: Math.ceil(((foot - top) * 0.985 + 50) * w.z), still: w.still, sky: 1 }); } catch (e) { if (e !== globalThis.SKY) throw e; } }
  const made = run({ ...w, alone, layer, bg: 1 });
  if (layer !== undefined && layer !== 'sky') thinly(made, run({ ...w, alone, layer, bg: 0 }));
  const c = document.createElement('canvas'); c.width = w.bw; c.height = w.bh;
  const g = c.getContext('2d'); g.drawImage(made.sheet, 0, 0);
  // Where a river begins it is hardly there.
  if (thin) { const [x, y, r] = thin.map((v, i) => (i === 2 ? v : v - (i ? w.y0 : w.x0)) * w.z), q = g.createRadialGradient(x, y, 0, x, y, r); [[0, 1], [0.35, 0.86], [0.7, 0.35], [1, 0]].forEach(([at, a]) => q.addColorStop(at, `rgba(241,240,234,${a})`)); g.fillStyle = q; g.fillRect(0, 0, w.bw, w.bh); }
  // Where a painting ends at the foot, it ends in mist.
  if (hem) { const im = g.getImageData(0, 0, w.bw, w.bh), d = im.data; for (let y = 0, i = 0; y < w.bh; y++) for (let x = 0; x < w.bw; x++, i += 4) { const Y = w.y0 + y / w.z; if (Y < 1400) continue; const a = made.ss(hem[0], hem[1], Y + (made.fbm((w.x0 + x / w.z) * 0.012, Y * 0.02, 3) - 0.5) * 70); [241, 240, 234].forEach((v, c) => { d[i + c] += (v - d[i + c]) * a; }); } g.putImageData(im, 0, 0); }
  if (cut) CUTS[cut.kind](c, g, w, cut, made, globalThis.DOORS);
  if (fade) FADES[fade]?.(c, g, w, made);
  let out = c;
  if (half) { out = document.createElement('canvas'); out.width = w.bw / half; out.height = w.bh / half; const o = out.getContext('2d'); o.imageSmoothingQuality = 'high'; o.drawImage(c, 0, 0, out.width, out.height); }
  if (name) { const b = await new Promise((r) => out.toBlob(r, 'image/png')); await fetch('/save/' + name + '.webp', { method: 'POST', body: b }); }
  return globalThis.DOORS;
}

// What was painted twice, on white and on black, tells what is paint and what is nothing. The color is the one it has on paper.
function thinly(white, black) {
  const { bw, bh } = globalThis.LENS, g = white.sheet.getContext('2d'), im = g.createImageData(bw, bh), a = white.p.buf, b = black.p.buf, paper = [0.965, 0.936, 0.882];
  for (let i = 0; i < bw * bh; i++) {
    const m = [0, 1, 2].map((c) => a[i * 3 + c] - b[i * 3 + c]), raw = Math.min(1, Math.max(0, 1 - Math.min(...m))), al = raw > 0.84 ? 1 : raw < 0.03 ? 0 : Math.round(raw * 20) / 20; // even steps, or its grain would weigh more than the picture
    for (let c = 0; c < 3; c++) im.data[i * 4 + c] = al > 0 ? 255 * Math.min(1, Math.max(0, (m[c] * paper[c] + b[i * 3 + c] - (1 - al) * paper[c]) / al)) : 0;
    im.data[i * 4 + 3] = 255 * al;
  }
  g.putImageData(im, 0, 0);
}

// How a painting ends when it is seen from outside.
const FADES = {
  // Met in the mist, it has no edge of its own: it comes out of the paper like a cloud.
  mist(c, g, w, { fbm, ss }) {
    lip(c, g, w, (x, y) => {
      const a = Math.max(0, Math.abs(x - 500) - 1130) / 1050, b = Math.max(0, y < 750 ? 40 - y : y - 1440) / 900, out = Math.hypot(a, b), side = Math.abs(x - 500) / 1200, high = Math.abs(y - 750) / 750;
      if (side < 1 && high < 1) return 1;
      return 1 - ss(0.12, 0.86, out + (fbm(x * 0.0014 + 4, y * 0.0024, 4) - 0.5) * 1.1 * ss(0, 0.12, out) + (Math.hypot(side, high) - 1.2) * 0.35);
    });
  },
  // Met on blank paper it is the same. Met on water, its edge is drawn out sideways.
  paper(...a) { FADES.mist(...a); },
  water(c, g, w, { fbm, ss }) {
    lip(c, g, w, (x, y) => {
      const side = Math.abs(x - 500) / 1200, high = Math.abs(y - 750) / 750;
      if (side < 1 && high < 1) return 1;
      const out = Math.hypot(Math.max(0, Math.abs(x - 500) - 1130) / 1000, Math.max(0, Math.abs(y - 750) - 700) / 800);
      return 1 - ss(0.1, 0.8, out + (fbm(x * 0.0009 + 9, y * 0.011, 4) - 0.5) * 1.2 * ss(0, 0.12, out) + (Math.hypot(side, high) - 1.2) * 0.35);
    });
  },
  // On a lantern the sky thins out before the paper does.
  lantern(c, g, w, { fbm, ss }) { lip(c, g, w, (x, y) => (y > -150 ? 1 : ss(-1420, -250, y + (fbm(x * 0.0016, y * 0.004, 4) - 0.5) * 700))); },
};

const CUTS = {
  // Between the posts and under the beam. The snow keeps a soft lip at the foot of it.
  gate(c, g, w, d, { fbm, ss }) {
    const m = document.createElement('canvas'); m.width = w.bw; m.height = w.bh;
    const o = m.getContext('2d'), X = (a) => (d.x + a * d.h - w.x0) * w.z, Y = (b) => (d.y + b * d.h - w.y0) * w.z, S = d.h * w.z;
    o.beginPath(); o.moveTo(X(-0.345), Y(0.02)); o.lineTo(X(-0.31), Y(-0.685)); o.lineTo(X(0.31), Y(-0.685)); o.lineTo(X(0.345), Y(0.02)); o.fill();
    o.globalCompositeOperation = 'destination-out';
    const L = (a, b, e, f, k) => { o.lineWidth = k * S; o.beginPath(); o.moveTo(X(a), Y(b)); o.lineTo(X(e), Y(f)); o.stroke(); };
    L(-0.36, 0, -0.31, -0.93, 0.07); L(0.36, 0, 0.31, -0.93, 0.07); L(-0.43, -0.7, 0.43, -0.7, 0.055);
    L(-0.364, 0.004, -0.359, -0.075, 0.082); L(0.364, 0.004, 0.359, -0.075, 0.082);
    lip(m, o, w, (x, y) => { const b = (y - d.y) / d.h; return 1 - ss(-0.1, -0.015, b + (fbm((x - d.x) / d.h * 9, b * 14, 4) - 0.5) * 0.09); });
    g.globalCompositeOperation = 'destination-out'; g.drawImage(m, 0, 0);
  },
  // Under the bridge, between two of its posts, down to the water.
  bridge(c, g, w, d, { fbm, ss }, doors) {
    const m = document.createElement('canvas'); m.width = w.bw; m.height = w.bh;
    const o = m.getContext('2d'), P = (x, y) => [(x - w.x0) * w.z, (y - w.y0) * w.z], b = doors.find((q) => q.kind === 'bridge'), l = b.posts[2], r = b.posts[3], foot = b.yb + 108;
    const leg = (post, k) => (y) => { const u = (y - post[1]) / (foot - post[1]); return post[0] + k * (17 + 8 * u + 6.02); }, L = leg(l, 1), R = leg(r, -1);
    o.beginPath(); o.moveTo(...P(L(foot), foot));
    b.deck.filter(([x]) => x > L(l[1] + 30) && x < R(r[1] + 30)).forEach(([x, y], i) => { if (!i) o.lineTo(...P(L(y + 30.5), y + 30.5)); o.lineTo(...P(x, y + 30.5)); });
    o.lineTo(...P(R(r[1] + 31), r[1] + 29.5)); o.lineTo(...P(R(foot), foot)); o.fill();
    lip(m, o, w, (x, y) => 1 - ss(foot - 36, foot - 4, y + (fbm(x * 0.03, y * 0.4, 4) - 0.5) * 34));
    g.globalCompositeOperation = 'destination-out'; g.drawImage(m, 0, 0);
  },
  // The sky between the birds. The birds stay, so you pass through them.
  flock(c, g, w, d, { fbm, ss }) {
    const im = g.getImageData(0, 0, w.bw, w.bh), p = im.data;
    for (let i = 0; i < p.length; i += 4) {
      const x = w.x0 + ((i / 4) % w.bw) / w.z, y = w.y0 + Math.floor(i / 4 / w.bw) / w.z, a = Math.abs(x - d.x) / d.h, b = Math.abs(y - d.y) / d.h;
      if (a > 0.82 || b > 0.7) continue;
      const out = Math.hypot(Math.max(0, a - 0.38) / 0.42, Math.max(0, b - 0.28) / 0.36), blob = a < 0.41 && b < 0.315 ? 1 : 1 - ss(0.15, 0.95, out + (fbm(x / d.h * 3 + 2, y / d.h * 6, 4) - 0.5) * 0.7 * ss(0.05, 0.25, out));
      const ink = ss(0.7, 0.46, (p[i] * 0.3 + p[i + 1] * 0.5 + p[i + 2] * 0.2) / 255);
      p[i + 3] *= 1 - blob * (1 - ink);
    }
    g.putImageData(im, 0, 0);
  },
  // The paper of a lantern, all of it.
  lantern(c, g, w, d) {
    const X = (a) => (d.x + a * d.h - w.x0) * w.z, Y = (b) => (d.y + b * d.h - w.y0) * w.z, S = d.h * w.z;
    g.globalCompositeOperation = 'destination-out';
    g.beginPath(); g.roundRect(X(-0.505), Y(-0.76), 1.01 * S, 1.48 * S, 0.13 * S); g.fill();
  },
};
function lip(m, o, w, f) {
  const im = o.getImageData(0, 0, w.bw, w.bh), d = im.data;
  for (let y = 0, i = 3; y < w.bh; y++) for (let x = 0; x < w.bw; x++, i += 4) if (d[i]) d[i] *= f(w.x0 + x / w.z, w.y0 + y / w.z);
  o.putImageData(im, 0, 0);
}

// The walker by themselves, on nothing: standing, then eight parts of a step. Painted on white and on black, which tells how thin the paint is.
async function walker() {
  const size = 512, w = 400, frames = 9, sheet = document.createElement('canvas'); sheet.width = w * frames; sheet.height = 560;
  const s = sheet.getContext('2d');
  for (let f = 0; f < frames; f++) {
    globalThis.STEP = f ? ((f - 1) / 8) * Math.PI * 2 : undefined;
    globalThis.LENS = { x0: 0, y0: 0, z: 1, bw: w, bh: 560 }; globalThis.DOORS = [];
    const [on, off] = [1, 0].map((bg) => new Function(`${BRUSH}\nconst p = Object.create(Emaki.Painting.prototype); p.buf = new Float32Array(${w * 560 * 3}).fill(${bg}); p.sc = new OffscreenCanvas(${w}, 560); p.g = p.sc.getContext('2d', { willReadFrequently: true }); p.m = p.spec = { paper: [0.945, 0.942, 0.92] };\nScenes.kit.pilgrim(p, 186, 540, ${size - 14}, 1); return p.buf;`)());
    const im = s.createImageData(w, 560);
    for (let i = 0; i < w * 560; i++) { const thin = (on[i * 3] - off[i * 3] + on[i * 3 + 1] - off[i * 3 + 1] + on[i * 3 + 2] - off[i * 3 + 2]) / 3, a = Math.min(1, Math.max(0, 1 - thin)); for (let c = 0; c < 3; c++) im.data[i * 4 + c] = a > 0.004 ? 255 * Math.min(1, off[i * 3 + c] / a) : 0; im.data[i * 4 + 3] = 255 * a; }
    s.putImageData(im, f * w, 0);
  }
  globalThis.STEP = undefined;
  const b = await new Promise((r) => sheet.toBlob(r, 'image/png')); await fetch('/save/walker.webp', { method: 'POST', body: b });
}
