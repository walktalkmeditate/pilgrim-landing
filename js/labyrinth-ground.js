/* /labyrinth — the classical labyrinth, drawn in sand one line at a time as you would with a stick, and then walked. */
(function () {
  'use strict';
  const C = window.LabyrinthCore, G = C.GROUND, $ = (id) => document.getElementById(id), { PI, sin, cos, min, max, floor } = Math, long = Math.hypot;
  const canvas = $('drawn'), ctx = canvas.getContext('2d'), done = document.createElement('canvas'), less = matchMedia('(prefers-reduced-motion: reduce)');
  const quiet = () => less.matches || document.documentElement.classList.contains('is-still');
  const VIEW = { left: -15, top: 20, w: 32, h: 30.5 }, LAST = G.lines.length - 1, WALK = 9, PRINT = 7;
  const WORDS = [
    'Start with a cross. Leave more than twice as much room above it as below.',
    'Put a corner in each quarter.',
    'Then a dot outside each corner, so that the whole thing makes a square.',
    'Join the top of the cross to the next end on its right.',
    'Now the next end on the left to the next end on the right, over what you have.',
    'The same again: next on the left, next on the right.',
    'And again.',
    'Again. It starts to look like something.',
    'Again. Your arm will not reach any more, so walk the line as you draw it.',
    'Again, and around the dot at the lower right.',
    'The last one goes around everything. The gap beside the foot of the cross is the way in.',
  ];
  let step = LAST, part = 1, all = false, seen = false, running = false, begun = false, last = 0, rest = 0, s = 0, way = 1, colors = {};

  const noise = (n) => { const x = sin(n * 127.1 + 311.7) * 43758.5453; return x - floor(x); };
  const wave = (x) => { const i = floor(x), f = x - i, u = f * f * (3 - 2 * f); return noise(i) * (1 - u) + noise(i + 1) * u; };
  // A line pressed into sand: deep where the stick went in, lighter by the end.
  function press(c, pts, wide, seed, share) {
    const n = max(2, floor(pts.length * share)), sides = [[], []], r = [];
    for (let i = 0; i < n; i++) {
      const a = pts[max(i - 1, 0)], b = pts[min(i + 1, pts.length - 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = long(dx, dy) || 1;
      const deep = (1.08 - 0.3 * i / pts.length + 0.3 * (wave(i * 0.035 + seed * 9) - 0.5)) * min(1, 0.7 + i * 0.1) * wide / 2; r.push(deep);
      [1, -1].forEach((e, j) => { const q = deep * (1 + 0.2 * (wave(i * 0.3 + j * 40 + seed * 17) - 0.5)) * e; sides[j].push([pts[i][0] - dy / d * q, pts[i][1] + dx / d * q]); });
    }
    c.beginPath(); sides[0].concat(sides[1].reverse()).forEach((p) => c.lineTo(p[0], p[1])); c.closePath(); c.fill();
    [[pts[0], r[0]], [pts[n - 1], r[n - 1]]].forEach(([p, q]) => { c.beginPath(); c.arc(p[0], p[1], q, 0, 7); c.fill(); });
  }
  function plane(c) { const k = canvas.width / VIEW.w; c.setTransform(k, 0, 0, -k, -VIEW.left * k, VIEW.top * k); }
  function groove(c, i, share) {
    c.fillStyle = colors.lip; c.save(); c.translate(0.14, -0.16); G.lines[i].forEach((l, j) => press(c, l, 0.5, i * 5 + j + 3, share)); c.restore();
    c.fillStyle = colors.groove; G.lines[i].forEach((l, j) => press(c, l, 0.5, i * 5 + j + 3, share));
  }
  // Everything but the line being drawn is kept as it is, over a faint sketch of the whole.
  function keep() {
    const c = done.getContext('2d'); done.width = canvas.width; done.height = canvas.height; plane(c);
    c.globalAlpha = 0.13; c.fillStyle = colors.groove; G.lines.flat().forEach((l, i) => press(c, l, 0.3, i, 1)); c.globalAlpha = 1;
    for (let i = 0; i < step; i++) groove(c, i, 1);
  }
  function hat(p) {
    ctx.fillStyle = 'rgba(20, 14, 8, .28)'; ctx.beginPath(); ctx.arc(p[0] + 0.16, p[1] - 0.24, 0.74, 0, 7); ctx.fill();
    ctx.fillStyle = colors.hat; ctx.beginPath(); ctx.arc(p[0], p[1], 0.74, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(40, 10, 6, .36)'; ctx.lineWidth = 0.06; ctx.beginPath(); for (let i = 0; i < 12; i++) { const t = i * PI / 6 + 0.2; ctx.moveTo(p[0] + 0.15 * cos(t), p[1] + 0.15 * sin(t)); ctx.lineTo(p[0] + 0.66 * cos(t), p[1] + 0.66 * sin(t)); } ctx.stroke();
  }
  function draw() {
    if (!canvas.width) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.drawImage(done, 0, 0); plane(ctx);
    groove(ctx, step, part);
    if (step > 2 && (step < LAST || part < 1)) { const l = G.lines[step][0]; ctx.fillStyle = colors.hat; [l[0], l[l.length - 1]].forEach((p) => { ctx.beginPath(); ctx.arc(p[0], p[1], 0.5, 0, 7); ctx.fill(); }); }
    if (step < LAST || part < 1 || quiet()) return;
    const at = Math.round(s / 0.1); ctx.fillStyle = colors.groove;
    for (let i = floor(at / PRINT), n = 0; i >= 0 && n < 46; i--, n++) {
      const j = i * PRINT; if (j < 1) break; const p = G.path[j], q = G.path[j - 1], d = long(p[0] - q[0], p[1] - q[1]) || 1, e = i % 2 ? 0.26 : -0.26;
      ctx.globalAlpha = 0.6 * (1 - n / 46); ctx.beginPath(); ctx.ellipse(p[0] - (p[1] - q[1]) / d * e, p[1] + (p[0] - q[0]) / d * e, 0.24, 0.13, Math.atan2(p[1] - q[1], p[0] - q[0]), 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1; hat(G.path[min(at, G.path.length - 1)]);
  }
  function tell() { $('step').textContent = WORDS[step]; $('count').textContent = (step + 1) + ' of ' + WORDS.length; $('back').disabled = !step; $('next').disabled = step === LAST; }
  function to(i, whole) { step = i; part = whole || quiet() ? 1 : 0; rest = 0; s = 0; way = 1; tell(); keep(); draw(); wake(); }

  function tick(dt) {
    if (part < 1) { part = min(1, part + dt / (0.7 + step * 0.16)); return; }
    if (step < LAST) { if (all && (rest += dt) > 0.7) to(step + 1); return; }
    all = false; if (rest > 0) { rest -= dt; return; }
    s = max(0, min((G.path.length - 1) * 0.1, s + way * WALK * dt)); if (s === 0 || s >= (G.path.length - 1) * 0.1) { way = s ? -1 : 1; rest = s ? 2.5 : 1.2; }
  }
  function loop(now) { if (!seen || quiet()) { running = false; return; } tick(min(0.05, (now - last) / 1000)); last = now; draw(); requestAnimationFrame(loop); }
  function wake() { if (running || !seen || quiet()) return; running = true; last = performance.now(); requestAnimationFrame(loop); }

  $('back').onclick = () => { all = false; $('step').setAttribute('aria-live', 'polite'); if (step) to(step - 1, true); };
  $('next').onclick = () => { all = false; $('step').setAttribute('aria-live', 'polite'); if (step < LAST) to(step + 1); };
  $('again').onclick = () => { $('step').setAttribute('aria-live', 'off'); all = !quiet(); to(quiet() ? LAST : 0); };
  function size() { const w = $('wide').value / 100, r = G.size(w); $('cm').textContent = $('wide').value + ' cm'; $('room').textContent = 'You need a space about ' + r.across + ' meters across. It is ' + r.meters + ' meters to the middle and the same again back, so about ' + r.minutes + (r.minutes === 1 ? ' minute' : ' minutes') + ', slowly.'; }
  $('wide').oninput = size;

  function dress() { const c = getComputedStyle($('ground')); ['groove', 'lip', 'hat'].forEach((k) => { colors[k] = c.getPropertyValue('--' + k).trim(); }); if (canvas.width) { keep(); draw(); } }
  new ResizeObserver(() => { const w = Math.round(canvas.clientWidth * min(2, window.devicePixelRatio || 1)); if (!w || w === canvas.width) return; canvas.width = w; canvas.height = Math.round(w * VIEW.h / VIEW.w); keep(); draw(); }).observe(canvas);
  new MutationObserver(() => { if (quiet()) { part = 1; all = false; } dress(); wake(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
  // It begins to draw itself when someone first comes to it.
  new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; if (seen && !begun && !quiet()) { begun = true; all = true; to(0); } else wake(); }, { threshold: 0.35 }).observe(canvas);
  // Safari runs deferred scripts before the styles are in, when no color can be read yet.
  window.addEventListener('load', dress); dress(); size(); tell();
})();
