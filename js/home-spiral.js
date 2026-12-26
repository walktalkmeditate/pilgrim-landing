/* Today's road, the one the collective trail above is walking, drawn as /within draws it
 * and leading there. Nothing of it is fetched until it is nearly in sight, and it rests
 * when it is not. Scrolling past winds it a little. Without WebGL 2 the words still lead there.
 */
(function () {
  'use strict';
  const canvas = document.getElementById('home-spiral'); if (!canvas) return;
  const words = document.getElementById('home-spiral-words'), link = canvas.closest('a'), LAP = 84;
  // The trail's name for a road, where /within has another. A day that leads around the Earth, or to the Moon or the Sun, has no road.
  const SAME = { 'kumano-kodo': 'kumano-nakahechi', 'st-olav-ways': 'st-olav' }, ROUND = 'shikoku-88';
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let C = null, brush = null, hands = null, road = null, P = null, tone = null, t = 0.4, last = 0, wind = 0, seen = false, near = false, lost = false, walking = false, id = '';

  function script(src) { return new Promise(function (done, fail) { const s = document.createElement('script'); s.src = src; s.onload = done; s.onerror = fail; document.head.appendChild(s); }); }
  function draw() {
    const L = C.laps(P, road, t, canvas.width, canvas.height, 1), d = canvas.width / Math.max(1, canvas.clientWidth);
    brush.draw({ width: Math.max(1.1 * d, canvas.width / 420), layers: [L] });
    hands.clearRect(0, 0, canvas.width, canvas.height); window.WithinHands(hands, L, road, t, d, tone);
  }
  function dye() { if (!road || lost) return; tone = C.tone(road.id, document.documentElement.getAttribute('data-theme') !== 'light', true); brush.wash(tone); draw(); }
  function step(now) {
    if (!seen || still || lost) { walking = false; return; }
    requestAnimationFrame(step);
    const dt = Math.min(0.05, (now - last) / 1000); last = now; wind *= Math.exp(-dt * 3); t += dt / LAP + wind * dt; draw();
  }
  function begin() { if (road && seen && !still && !lost && !walking) { walking = true; last = performance.now(); requestAnimationFrame(step); } }

  async function lay() {
    const today = SAME[window.PilgrimRoad] || window.PilgrimRoad;
    const next = /^(shikoku|camino|kumano|st-olav)/.test(today || '') ? today : ROUND;
    if (!near || next === id) return;
    id = next;
    try {
      if (!C) { await Promise.all([script('/js/within-core.js'), script('/js/within-gl.js')]); C = window.WithinCore; }
      if (!brush) {
        const d = Math.min(2, window.devicePixelRatio || 1), size = Math.round(canvas.clientWidth * d); canvas.width = canvas.height = size;
        brush = window.WithinBrush(canvas, true); if (!brush) { link.classList.add('is-bare'); return; }
        const over = canvas.cloneNode(); over.removeAttribute('id'); canvas.after(over); hands = over.getContext('2d');
        canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); lost = true; });
        canvas.addEventListener('webglcontextrestored', function () { lost = false; brush = window.WithinBrush(canvas, true); if (!road) return; brush.road(road); dye(); begin(); });
      }
      const r = await fetch('/assets/within/' + next + '.json'); if (!r.ok) throw new Error(r.status);
      const data = await r.json(); if (id !== next) return;
      road = C.road(data); P = C.fold('shell', road); if (!lost) { brush.road(road); dye(); }
      link.href = '/within#shell-' + next; words.textContent = road.name + ', walked inside itself'; link.classList.add('is-drawn');
      link.classList.remove('is-bare'); begin();
    } catch (e) { if (id === next) id = ''; if (!road) link.classList.add('is-bare'); console.warn('The spiral could not be drawn.', e); }
  }

  new IntersectionObserver(function (e) { if (e[e.length - 1].isIntersecting) { near = true; lay(); } }, { rootMargin: '900px 0px' }).observe(link);
  new IntersectionObserver(function (e) { const v = e[e.length - 1].isIntersecting; if (v === seen) return; seen = v; begin(); }).observe(link);
  new MutationObserver(dye).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  window.addEventListener('pilgrim:road', lay);
  let y = window.scrollY;
  window.addEventListener('scroll', function () { if (seen) wind = Math.max(-0.25, Math.min(0.25, wind + (window.scrollY - y) * 0.0004)); y = window.scrollY; }, { passive: true });
})();
