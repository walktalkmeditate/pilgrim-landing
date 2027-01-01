/* Labyrinth: what the season lets fall into the garden, seen from above. Camellias and snow in winter, cherry petals in spring,
 * bamboo leaves in summer, with fireflies at night, and maple in autumn. It is light: a walker's hat and a pressed hand move it.
 * LabyrinthLeaves(season) → { lay(garden), push(x, y, reach, force), step(dt), draw(ctx, view) }
 */
(function () {
  'use strict';
  const C = window.LabyrinthCore, { PI, sin, cos, min, max, floor, exp } = Math, long = Math.hypot, DOT = 112, LAST = 46;
  const KIND = {
    winter: { size: 0.66, every: 9, tones: [['#C4303A', '#8E1B2A'], ['#D4505A', '#A02C3C'], ['#E07F88', '#B04F5C']], shape: camellia },
    spring: { size: 0.34, every: 0.9, tones: [['#F0B4C3', '#D97F99'], ['#F7D0D9', '#E39DB1'], ['#EA9FB3', '#C96A87']], shape: petal },
    summer: { size: 0.68, every: 5, tones: [['#7F9A4A', '#566E2E'], ['#A7AE5C', '#7C8138'], ['#5F8246', '#3F5E30']], shape: bamboo },
    autumn: { size: 0.56, every: 2.6, tones: [['#C8402B', '#8C2318'], ['#DB7A2C', '#A54E17'], ['#D9A53A', '#A97721']], shape: maple },
  };
  function camellia(c, [light, dark]) {
    for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 6; i++) {
      c.save(); c.rotate((i + ring * 0.5) * PI / 3 + ring * 0.2); c.translate(0, -25 + ring * 10); const f = c.createRadialGradient(0, 8, 2, 0, 0, 24); f.addColorStop(0, dark); f.addColorStop(1, light);
      c.fillStyle = f; c.beginPath(); c.ellipse(0, 0, 18 - ring * 4, 21 - ring * 5, 0, 0, 7); c.fill(); c.strokeStyle = dark; c.globalAlpha = 0.5; c.lineWidth = 1; c.stroke(); c.restore();
    }
    c.fillStyle = '#E3B04A'; for (let i = 0; i < 14; i++) { const r = i < 5 ? 3.4 : 7.5; c.beginPath(); c.arc(r * cos(i * 2.4), r * sin(i * 2.4), 2.1, 0, 7); c.fill(); }
  }
  function petal(c, [light, dark]) { const f = c.createLinearGradient(0, 44, 0, -44); f.addColorStop(0, dark); f.addColorStop(0.6, light); c.fillStyle = f; c.beginPath(); c.moveTo(0, 44); c.bezierCurveTo(-34, 22, -32, -26, -12, -42); c.lineTo(0, -32); c.lineTo(12, -42); c.bezierCurveTo(32, -26, 34, 22, 0, 44); c.fill(); }
  function bamboo(c, [light, dark]) { const f = c.createLinearGradient(-9, 0, 9, 0); f.addColorStop(0, light); f.addColorStop(0.5, dark); f.addColorStop(0.55, light); c.fillStyle = f; c.beginPath(); c.moveTo(0, 52); c.bezierCurveTo(-11, 22, -9, -18, 3, -52); c.bezierCurveTo(12, -16, 10, 24, 0, 52); c.fill(); }
  function maple(c, [light, dark]) {
    const f = c.createRadialGradient(0, 12, 4, 0, 0, 50); f.addColorStop(0, dark); f.addColorStop(1, light); c.fillStyle = f; c.beginPath(); c.moveTo(0, 20);
    [[-2.35, 30], [-1.55, 42], [-0.78, 49], [0, 52], [0.78, 49], [1.55, 42], [2.35, 30]].forEach(([a, r], i, all) => { const at = (t, q) => [q * sin(t), 10 - q * cos(t)], tip = at(a, r), into = i < 6 ? at((a + all[i + 1][0]) / 2, 17) : [0, 20], l = at(a - 0.17, r * 0.62), k = at(a + 0.17, r * 0.62); c.lineTo(l[0], l[1]); c.lineTo(tip[0], tip[1]); c.lineTo(k[0], k[1]); c.lineTo(into[0], into[1]); });
    c.fill(); c.strokeStyle = dark; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 8); c.lineTo(2, 50); c.stroke(); c.lineWidth = 1; c.globalAlpha = 0.6; [-1.55, -0.78, 0, 0.78, 1.55].forEach((a) => { c.beginPath(); c.moveTo(0, 10); c.lineTo(38 * sin(a), 10 - 38 * cos(a)); c.stroke(); });
  }

  window.LabyrinthLeaves = function (season) {
    const kind = KIND[season]; let g = null, all = [], clock = 0, due = 1.5;
    const print = (over) => kind.tones.map((t) => { const e = document.createElement('canvas'), c = e.getContext('2d'); e.width = e.height = DOT; c.translate(DOT / 2, DOT / 2); kind.shape(c, t); if (over) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-atop'; c.fillStyle = over; c.fillRect(0, 0, DOT, DOT); } return e; });
    const day = print(), dusk = print('rgba(10, 12, 24, .66)'), shade = print('#1A1008');
    const flakes = Array.from({ length: season === 'winter' ? 46 : 0 }, () => ({ x: Math.random(), y: Math.random(), z: Math.random(), w: Math.random() * 7 })), flies = Array.from({ length: season === 'summer' ? 11 : 0 }, () => ({ a: Math.random() * 7, r: 0.85 + Math.random() * 0.75, w: Math.random() * 7 }));

    function lay(next) { g = next; all = C.litter(g, season).map((q) => Object.assign(q, { z: 0, vx: 0, vy: 0, age: 0, stays: true })); }
    function push(x, y, reach, force) { for (const q of all) { const dx = q.x - x, dy = q.y - y, d = long(dx, dy) || 1; if (q.z || d > reach) continue; const f = force * (1 - d / reach) / d; q.vx += dx * f; q.vy += dy * f; } }
    // Another one lets go: somewhere in view, and not onto the path.
    function fall() {
      for (let i = 0; i < 12; i++) { const x = g.left + Math.random() * g.W, y = g.top - Math.random() * g.H; if (long(...C.unbend(g, x, y)) < g.R + 0.5) continue; all.push({ x, y, turn: Math.random() * 7, size: 0.8 + Math.random() * 0.45, tone: floor(Math.random() * 3), z: 1, vx: 0, vy: 0, age: 0, stays: false, sway: Math.random() * 7 }); return; }
    }
    function step(dt) {
      if (!g) return; clock += dt; if ((due -= dt) < 0) { due = kind.every * (0.5 + Math.random()); fall(); }
      for (const q of all) { q.age += dt; if (q.z) q.z = max(0, q.z - dt / 5.5); const v = long(q.vx, q.vy), k = exp(-dt * 2.6); q.x += q.vx * dt; q.y += q.vy * dt; q.turn += (v * 1.6 + (q.z ? 0.9 : 0)) * dt; q.vx *= k; q.vy *= k; }
      all = all.filter((q) => q.stays || q.age < LAST);
      for (const f of flakes) { f.z -= dt * 0.17; f.x += dt * 0.012 * sin(clock * 0.7 + f.w); f.y += dt * 0.011; if (f.z < 0) { f.x = Math.random(); f.y = Math.random(); f.z = 1; } }
    }
    // view: { q: dots for one width of the path, light, night, lamp, edges: whether the sand runs out at the edge, veil: how much is seen }
    function draw(ctx, view) {
      if (!g) return; const { q: dots, light: [lx, ly], night, lamp, edges, veil } = view, seen = (x, y) => veil * (edges ? C.edge(x / ctx.canvas.width, y / ctx.canvas.height) : 1), unit = kind.size * g.R / 9.5 * dots, W = ctx.canvas.width, H = ctx.canvas.height;
      const put = (pic, x, y, size, turn, a) => { if (a <= 0.01) return; ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.globalAlpha = a; ctx.drawImage(pic, -size / 2, -size / 2, size, size); ctx.restore(); };
      for (const q of all) {
        const z = q.z, drift = z * z, X = (q.x - g.left + drift * (1.6 + sin(clock * 1.3 + (q.sway || 0)))) * dots, Y = (g.top - q.y - drift * 1.9) * dots, size = unit * q.size * (1 + z * 0.9), a = seen(X, Y) * (q.stays ? 1 : max(0, min(1, (1 - z) * 5, (LAST - q.age) / 3))), away = unit * (0.07 + z * 2.1);
        put(shade[q.tone], X - lx * away, Y + ly * away, size * 1.04, q.turn, a * (night ? 0.5 : 0.3) * (1 - z * 0.72)); put((night ? dusk : day)[q.tone], X, Y, size, q.turn, a);
        if (night && lamp[3]) { const d = long(q.x - lamp[0], q.y - lamp[1]) / (lamp[2] * 1.7); put(day[q.tone], X, Y, size, q.turn, a * lamp[3] * exp(-d * d)); }
      }
      for (const f of flakes) { const r = dots * g.R / 9.5 * (0.04 + 0.07 * f.z), x = f.x * W, y = f.y * H, a = seen(x, y) * min(1, (1 - f.z) * 6, f.z * 9 + 0.25); ctx.globalAlpha = a * 0.16; ctx.fillStyle = '#1A1008'; ctx.beginPath(); ctx.arc(x - lx * f.z * dots * 0.7, y + ly * f.z * dots * 0.7, r, 0, 7); ctx.fill(); ctx.globalAlpha = a * (night ? 0.62 : 0.95); ctx.fillStyle = night ? '#C9D3E6' : '#FFFFFF'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
      if (night) for (const f of flies) { const a = f.a + clock * 0.05, r = g.R * (f.r + 0.1 * sin(clock * 0.4 + f.w)), x = (r * cos(a) - g.left + 0.5 * sin(clock * 0.9 + f.w)) * dots, y = (g.top - r * sin(a) + 0.4 * cos(clock * 0.7 + f.w * 2)) * dots, lit = seen(x, y) * max(0, sin(clock * 0.8 + f.w * 3)) ** 2, s = dots * 0.55; if (lit < 0.02) continue; const h = ctx.createRadialGradient(x, y, 0, x, y, s); h.addColorStop(0, 'rgba(220, 255, 140, ' + 0.85 * lit + ')'); h.addColorStop(0.2, 'rgba(190, 240, 110, ' + 0.4 * lit + ')'); h.addColorStop(1, 'rgba(170, 220, 90, 0)'); ctx.globalAlpha = 1; ctx.fillStyle = h; ctx.beginPath(); ctx.arc(x, y, s, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
    return { lay, push, step, draw };
  };
})();
