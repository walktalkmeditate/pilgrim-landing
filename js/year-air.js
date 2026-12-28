/* Falling through the year: what moves by itself. One quiet thing in each month, drawn over the painting
 * and fixed to it, so it comes nearer as you do. The page (js/year-fall.js) loads this only once someone falls in.
 */
(function (root) {
  'use strict';
  const Way = root.YearWay, TAU = Math.PI * 2;
  const clamp = (v) => Math.min(1, Math.max(0, v)), ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;

  root.YearAir = function (canvas) {
  const g = canvas.getContext('2d');
  let W = 1, H = 1, dpr = 1;
  const chance = (i, a) => { const v = Math.sin(i * 91.7 + a * 47.3) * 43758.5; return v - Math.floor(v); };
  const FLAKES = Array.from({ length: 170 }, (_, i) => ({ x: chance(i, 1), y: chance(i, 2), z: 0.35 + chance(i, 3) * chance(i, 3) * 1.9, w: chance(i, 4) * 6.3 }));
  const DROPS = Array.from({ length: 150 }, (_, i) => ({ x: chance(i, 5), y: chance(i, 6), z: 0.4 + chance(i, 7) * 0.9 }));
  // sights: the paintings in view, each with its month m, what is seen of it v, and how near s.
  function draw(sights, time) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    for (const q of sights) {
      if (q.m.slug === 'rosa') snow(q, time);
      if (q.m.slug === 'priya') rain(q, time);
      const live = ALIVE[q.m.slug], a = q.s >= 1 ? 1 - ss(4, 11, q.s) : ss(0.5, 0.95, q.s); if (!live || a <= 0.01) continue;
      const v = q.v;
      live(q.m, a, time, (x) => ((x - v.cx) / v.w + 0.5) * W, (y) => ((y - v.cy) / v.h + 0.5) * H, H / v.h); g.globalCompositeOperation = 'source-over';
    }
    g.globalAlpha = 1;
  }
  // January's snow begins on the blank paper, where it is blue, and whitens as the painting comes.
  function snow(q, now) {
    const a = q.s >= 1 ? 1 - ss(2.5, 14, q.s) : ss(0.07, 0.5, q.s), near = Math.pow(q.s, 0.35), spread = Math.max(1, near), onPaper = q.s < 1 ? 1 - ss(0.35, 0.85, q.s) : 0;
    if (q.s >= 1) prints(q);
    if (a <= 0) return;
    g.fillStyle = `rgb(${mix(253, 176, onPaper)},${mix(253, 192, onPaper)},${mix(251, 210, onPaper)})`;
    for (const f of FLAKES) {
      let y = (f.y + now * 0.022 * (0.5 + f.z * 0.6)) % 1, x = (f.x + Math.sin(now * 0.35 + f.w) * 0.012 + y * 0.03 + 1) % 1;
      x = (x - 0.5) * spread + 0.5; y = (y * 1.06 - 0.03 - 0.5) * spread + 0.5;
      g.globalAlpha = a * (0.45 + 0.3 * f.z) * (1 - onPaper * 0.45); g.beginPath(); g.arc(x * W, y * H, (0.7 + f.z * 1.15) * Math.max(0.8, H / 900) * near, 0, TAU); g.fill();
    }
  }
  function rain(q, now) {
    const a = q.s >= 1 ? 1 - ss(2, 9, q.s) : ss(0.2, 0.9, q.s); if (a <= 0) return;
    g.strokeStyle = '#2d3b49'; g.lineCap = 'round';
    for (const d of DROPS) {
      const long = (0.1 + 0.13 * d.z) * H, y = ((d.y + now * (0.42 + 0.3 * d.z)) % 1.3) * H - long * 0.6, x = d.x * (W + H * 0.3) - y * 0.22;
      g.globalAlpha = a * (0.12 + 0.16 * d.z); g.lineWidth = 0.5 + 0.6 * d.z; g.beginPath(); g.moveTo(x, y); g.lineTo(x - long * 0.22, y + long); g.stroke();
    }
  }
  // Two strokes, as the brush makes them. up is how high the wings are.
  function bird(x, y, k, up, thick, lean) {
    g.lineWidth = Math.max(0.6, k * thick);
    for (const d of [-1, 1]) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + d * k * 0.5, y - k * up, x + d * k * Math.cos(lean), y - k * up * 0.12 + d * k * Math.sin(lean)); g.stroke(); }
  }
  const glow = document.createElement('canvas'); glow.width = glow.height = 128;
  { const o = glow.getContext('2d'), r = o.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,206,120,1)'); r.addColorStop(0.35, 'rgba(255,176,78,.42)'); r.addColorStop(1, 'rgba(255,150,50,0)'); o.fillStyle = r; o.fillRect(0, 0, 128, 128); }
  const from = (line, u) => { const f = clamp(u) * (line.length - 1), i = Math.min(line.length - 2, Math.floor(f)); return line[i].map((v, c) => mix(v, line[i + 1][c], f - i)); };
  const RINGS = [[930, 1285], [470, 1392], [600, 1152], [175, 1182], [805, 1062], [430, 1040], [590, 738], [330, 880]], SKIPS = [[418, 1393], [540, 1384], [655, 1368], [760, 1351], [852, 1334], [930, 1317]], PADS = [[453, 440], [722, 568], [368, 652], [730, 696], [240, 768], [666, 879]];
  // One quiet thing for each month. x and y turn a place on the painting into one on the screen; z is how large one of its units is.
  const ALIVE = {
    // Every flame has its own breath, and its light breaks on the water.
    ben(m, a, now, x, y, z) {
      g.globalCompositeOperation = 'screen';
      m.lights.forEach(([lx, ly, r], i) => {
        const f = 0.5 + 0.28 * Math.sin(now * 2.1 + i * 2.4) + 0.22 * Math.sin(now * 5.3 + i * 4.1), size = r * (6.4 + 1.6 * f) * z;
        g.globalAlpha = a * (0.1 + 0.34 * f); g.drawImage(glow, x(lx) - size / 2, y(ly) - size / 2, size, size);
        g.strokeStyle = '#ffc46a'; g.lineCap = 'round';
        for (let k = 0; k < 7; k++) { const b = Math.sin(now * 1.7 + i * 1.9 + k * 1.3), Y = ly + r * (1.72 + k * 1.05); if (b < 0.1) continue; g.globalAlpha = a * b * 0.5 * (1 - k / 8); g.lineWidth = r * 0.16 * z; const w = r * (0.35 + 0.5 * b) * z, X = x(lx + Math.sin(now * 0.9 + k * 2 + i) * r * 0.35); g.beginPath(); g.moveTo(X - w, y(Y)); g.lineTo(X + w, y(Y)); g.stroke(); }
      });
    },
    // The ice goes out.
    sarah(m, a, now, x, y, z) {
      g.lineJoin = 'round';
      for (let i = 0; i < 20; i++) {
        const u = (chance(i, 11) + now * 0.0145) % 1, [px, py, half] = from(m.river, 0.1 + u * 0.88), off = (chance(i, 12) - 0.5) * 1.15, k = half * (0.13 + 0.2 * chance(i, 13)), turn = chance(i, 14) * 6 + now * 0.05 * (chance(i, 15) - 0.5), X = x(px + off * half), Y = y(py), n_ = 6;
        if (k * z < 0.6) continue;
        const rim = Array.from({ length: n_ }, (_, c) => { const t = turn + (c / n_) * TAU, r = k * (0.74 + 0.42 * chance(i * 7 + c, 16)) * z; return [X + Math.cos(t) * r, Y + Math.sin(t) * r * 0.42]; });
        const edge = (lift) => { g.beginPath(); rim.forEach((q, c) => { const o = rim[(c + n_ - 1) % n_], e = rim[(c + 1) % n_]; g[c ? 'lineTo' : 'moveTo'](mix(q[0], o[0], 0.28), mix(q[1], o[1], 0.28) - lift); g.quadraticCurveTo(q[0], q[1] - lift, mix(q[0], e[0], 0.28), mix(q[1], e[1], 0.28) - lift); }); g.closePath(); };
        g.globalAlpha = a * ss(0, 0.12, u) * (1 - ss(0.94, 1, u)); const lift = k * 0.13 * z;
        g.fillStyle = '#7fa9ba'; edge(-lift); g.fill(); g.fillStyle = '#f8f8f4'; edge(0); g.fill(); g.strokeStyle = 'rgba(84,122,138,.55)'; g.lineWidth = Math.max(0.5, 0.9 * z); g.stroke();
      }
    },
    // A few petals go with the wind.
    john(m, a, now, x, y, z) {
      for (let i = 0; i < 30; i++) {
        const u = (chance(i, 21) + now * (0.022 + 0.02 * chance(i, 22))) % 1, X = -300 + u * 1700, Y = 640 + chance(i, 23) * 800 - Math.sin(u * 5 + i) * 60 - u * 90, k = (3.5 + 5.5 * chance(i, 24)) * mix(0.6, 1.5, clamp((Y - 600) / 850));
        g.globalAlpha = a * 0.85 * ss(0, 0.08, u) * (1 - ss(0.9, 1, u)); g.fillStyle = i % 3 ? '#7a80dc' : '#5a5fd0'; g.beginPath(); g.ellipse(x(X), y(Y), k * z, k * z * (0.25 + 0.4 * Math.abs(Math.sin(now * 1.6 + i))), now * 0.7 + i, 0, TAU); g.fill();
      }
    },
    // Two kites, going round above the pass.
    tomas(m, a, now, x, y, z) {
      g.strokeStyle = '#3c4744'; g.lineCap = 'round';
      [[470, 372, 118, 25, 17, 0.24, 0], [560, 318, 84, 17, 12, -0.29, 2.4]].forEach(([cx, cy, rx, ry, k, w, o]) => { const t = now * w + o, beat = Math.max(0, Math.sin(now * 0.55 + o)) ** 8; g.globalAlpha = a * 0.88; bird(x(cx + Math.cos(t) * rx), y(cy + Math.sin(t) * ry), k * z, 0.3 + 0.38 * beat * Math.sin(now * 8), 0.13, 0.26 * Math.sign(w) * Math.cos(t)); });
    },
    // She skips a stone. Now and then something else touches the water too.
    maya(m, a, now, x, y, z) {
      const ring = (rx, ry, v, k, n_) => { for (let c = 0; c < n_; c++) { const w = v * 1.3 - c * 0.13; if (w <= 0 || w >= 1) continue; const r = (4 + 58 * Math.sqrt(w)) * k * z; g.globalAlpha = a * 0.78 * (1 - w) ** 1.3; g.strokeStyle = '#33788d'; g.lineWidth = Math.max(0.7, 2.3 * k * z * (1 - w * 0.6)); g.beginPath(); g.ellipse(x(rx), y(ry), r, r * 0.3, 0, 0, TAU); g.stroke(); } };
      RINGS.forEach(([rx, ry], i) => { const n_ = now / (6 + 4 * chance(i, 31)) + chance(i, 32); ring(rx, ry, (n_ % 1) * 1.9, mix(0.36, 0.9, clamp((ry - 650) / 700)), 3); });
      const u = (now % 8.5) - 0.6; let t = 0.42;
      if (u > 0 && u < 0.42) stone(mix(326, SKIPS[0][0], u / 0.42), mix(1302, SKIPS[0][1], (u / 0.42) ** 1.6), 1);
      SKIPS.forEach(([sx, sy], i) => {
        const k = 1 - i * 0.1, hop = 0.5 * k, next = SKIPS[i + 1];
        ring(sx, sy, (u - t) / 2.4, k * 0.95, 3);
        if (next && u >= t && u < t + hop) { const v = (u - t) / hop; stone(mix(sx, next[0], v), mix(sy, next[1], v) - Math.sin(Math.PI * v) * 46 * k, k); }
        t += hop;
      });
      function stone(sx, sy, k) { g.globalAlpha = a; g.fillStyle = '#2b3a40'; g.beginPath(); g.ellipse(x(sx), y(sy), Math.max(1.1, 6.4 * k * z), Math.max(0.8, 3.6 * k * z), -0.2, 0, TAU); g.fill(); }
    },
    // Where the rain lands.
    priya(m, a, now, x, y, z) {
      g.strokeStyle = '#dbe6ee';
      for (let i = 0; i < 90; i++) {
        const n_ = now * (0.95 + 0.5 * chance(i, 41)) + chance(i, 42), u = n_ % 1, c = i + Math.floor(n_) * 131, near = chance(c, 43) < 0.72, Y = near ? 1160 + 330 * chance(c, 44) : 735 + 105 * chance(c, 44), X = -700 + 2400 * chance(c, 45), k = near ? mix(0.7, 1.15, (Y - 1160) / 330) : 0.3, r = (2 + 15 * Math.sqrt(u)) * k * z;
        g.globalAlpha = a * 0.62 * (1 - u); g.lineWidth = Math.max(0.5, 1.3 * k * z); g.beginPath(); g.ellipse(x(X), y(Y), r, r * 0.3, 0, 0, TAU); g.stroke();
      }
    },
    // A star falls, and falls again in the water.
    daniel(m, a, now, x, y, z) {
      g.lineCap = 'round';
      for (let i = 0; i < 2; i++) {
        const every = 4.6 + i * 2.9, n_ = now / every + i * 0.45, c = Math.floor(n_) * 7 + i, u = ((n_ % 1) * every) / 1.15; if (u > 1) continue;
        const X = 260 + 900 * chance(c, 51), Y = 20 + 170 * chance(c, 52), go = u * 330, long = 150 * Math.sin(Math.PI * Math.min(1, u * 1.1)), hx = X - go * 0.86, hy = Y + go * 0.5;
        for (const water of [0, 1]) {
          const F = (v) => (water ? 1520 - v : v), l = g.createLinearGradient(x(hx), y(F(hy)), x(hx + long * 0.86), y(F(hy - long * 0.5))); l.addColorStop(0, 'rgba(255,252,238,1)'); l.addColorStop(1, 'rgba(255,252,238,0)');
          g.globalAlpha = a * (water ? 0.3 : 0.95) * Math.sin(Math.PI * u); g.strokeStyle = l; g.lineWidth = Math.max(0.9, 2.6 * z); g.beginPath(); g.moveTo(x(hx), y(F(hy))); g.lineTo(x(hx + long * 0.86), y(F(hy - long * 0.5))); g.stroke();
        }
      }
    },
    // The blossom lets go.
    amara(m, a, now) {
      for (let i = 0; i < 38; i++) {
        const d = 0.4 + chance(i, 61) * 0.9, y = (chance(i, 62) + now * 0.035 * (0.6 + d)) % 1.1 - 0.05, x = (chance(i, 63) + now * 0.012 * d + Math.sin(now * 0.6 + i) * 0.014 + 1) % 1, k = (2.2 + 3 * d) * Math.max(0.8, H / 900);
        g.globalAlpha = a * (0.5 + 0.35 * d); g.fillStyle = i % 3 ? '#eaa3bb' : '#d9708f'; g.beginPath(); g.ellipse(x * W, y * H, k, k * (0.28 + 0.5 * Math.abs(Math.sin(now * 1.3 + i * 2))), now * 0.8 + i, 0, TAU); g.fill();
      }
    },
    // Among the thousand, some you can see fly.
    grace(m, a, now, x, y, z) {
      g.strokeStyle = '#2a3034'; g.lineCap = 'round';
      for (let i = 0; i < 120; i++) {
        const u = (chance(i, 71) + now * 0.0125) % 1, [px, py] = from(m.path, 1 - u), [qx, qy] = from(m.path, Math.max(0, 1 - u - 0.03)), t = Math.atan2(qy - py, qx - px), off = (chance(i, 72) + chance(i, 73) - 1) * (34 + 120 * Math.sin(Math.PI * clamp(1 - u)) ** 1.3), k = (4 + 4.4 * chance(i, 74)) * mix(1.3, 0.8, u);
        g.globalAlpha = a * ss(0, 0.06, u) * (1 - ss(0.93, 1, u)); bird(x(px - Math.sin(t) * off + Math.sin(now * 0.7 + i) * 7), y(py + Math.cos(t) * off * 0.8 + Math.cos(now * 0.9 + i * 2) * 5), k * z, 0.18 + 0.62 * Math.sin(now * (7.5 + 3 * chance(i, 75)) + i), 0.27, 0.12);
      }
    },
    // Seed on the wind.
    elijah(m, a, now, x, y, z) {
      g.strokeStyle = '#a9592c'; g.lineCap = 'round';
      for (let i = 0; i < 64; i++) {
        const u = (chance(i, 81) + now * (0.045 + 0.035 * chance(i, 82))) % 1, X = -120 + u * 1600, Y = 520 + 560 * chance(i, 83) - u * 170 + Math.sin(u * 9 + i) * 26, l = 7 + 13 * chance(i, 84);
        g.globalAlpha = a * 0.72 * ss(0, 0.1, u) * (1 - ss(0.86, 1, u)); g.lineWidth = Math.max(0.6, 1.8 * z); g.beginPath(); g.moveTo(x(X), y(Y)); g.lineTo(x(X + l), y(Y - l * (0.25 + 0.2 * Math.sin(now * 2 + i)))); g.stroke();
      }
    },
    // Snow slips from a branch, and a crow goes home.
    walter(m, a, now, x, y, z) {
      for (let s = 0; s < 2; s++) {
        const every = 6.2, n_ = now / every + s * 0.5, c = Math.floor(n_), u = ((n_ % 1) * every) / 3.6; if (u > 1) continue;
        const [px, py] = PADS[Math.floor(chance(c * 3 + s, 91) * PADS.length)]; g.fillStyle = '#a9bdd6';
        for (let i = 0; i < 46; i++) { const late = chance(i, 92) * 0.35, v = clamp((u - late) / 0.65); if (v <= 0 || v >= 1) continue; g.globalAlpha = a * 0.85 * (1 - v) ** 0.8; g.beginPath(); g.arc(x(px + (chance(i, 93) - 0.5) * 120 + (chance(i, 94) - 0.4) * 50 * v), y(py + 12 + 250 * v * v * (0.7 + 0.5 * chance(i, 95))), (1.4 + 3.4 * chance(i, 96) ** 2) * z, 0, TAU); g.fill(); }
      }
      const u = ((now + 6) % 26) / 15; if (u < 1) { g.strokeStyle = '#17191c'; g.lineCap = 'round'; const X = -260 + 1500 * u, Y = 372 - 170 * u + Math.sin(u * 14) * 9, beat = Math.sin(now * 7.4) * (Math.sin(now * 0.8) > -0.3 ? 1 : 0.15); g.globalAlpha = a; bird(x(X), y(Y), 25 * z, 0.16 + 0.6 * beat, 0.2, 0.05); g.lineWidth = 6.5 * z; g.beginPath(); g.moveTo(x(X - 11), y(Y + 2)); g.lineTo(x(X + 13), y(Y - 1)); g.stroke(); }
    },
  };
  // The walker's own, behind them in the snow.
  function prints(q) {
    const m = q.m, now = Way.deep(m, W / H, q.s), end = m.walk[2][0], gone = 1 - ss(5, 16, q.s); if (now <= m.walk[0][0] || gone <= 0) return;
    g.fillStyle = '#7d9cc0';
    for (let i = 0; i < 21; i++) {
      const u = mix(m.walk[0][0], end, (i + 0.5) / 21); if (u > now - 0.008) break;
      const w = Way.stride(m, u), z = H / q.v.h, x = ((w.x - q.v.cx) / q.v.w + 0.5) * W, y = ((w.y + (i % 2 ? 1.6 : -1) - q.v.cy) / q.v.h + 0.5) * H;
      g.globalAlpha = 0.62 * gone; g.beginPath(); g.ellipse(x, y, 2.5 * z, 1.4 * z, 0, 0, TAU); g.fill();
    }
  }


  return { draw, size: (w, h, d) => { W = w; H = h; dpr = d; canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); } };
  };
})(window);
