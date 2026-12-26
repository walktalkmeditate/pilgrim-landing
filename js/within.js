/* /within: the page around the drawing. The road and the paper's movement are in
 * within-core.js, the ink in within-gl.js, the bells in walk-sound.js.
 */
(function () {
  'use strict';
  const C = window.WithinCore, $ = function (id) { return document.getElementById(id); };
  const stage = $('stage'), inkCanvas = $('ink'), hands = $('hands'), pen = hands.getContext('2d'), tell = $('tell');
  const LAP = 84, TURNING = 2600, FALL = 15, TAU = Math.PI * 2;
  const HOW = {
    shell: 'Every lap they finish grows smaller, winding in toward the first step.',
    whirlpool: 'The road behind them winds into one eye. The road ahead, still in pencil, comes out of the other.',
    bloom: 'Every walk leaves by the same door and comes home to it. The newest petals are the largest.',
    fern: 'Each walk is one frond. The first ones are at the tip, almost too small to see.',
    ripple: 'Each lap spreads outward like a ring on water, until the road is forgotten and only the circle is left.',
    fall: 'At every stop stands the whole road, and on it every stop again. There is no last one.',
  };
  const small = ' they walk the whole road again, small.';
  const ABOUT = {
    'shikoku-88': '1,141 km around an island, past 88 temples. At each one the walkers stop and walk the whole island again, small.',
    'camino-frances': '764 km from Saint-Jean-Pied-de-Port to Santiago, and home again. At each night’s rest' + small,
    'camino-norte': '788 km along the coast from Irún to Arzúa, and home again. At each night’s rest' + small,
    'camino-primitivo': '263 km over the mountains from Oviedo to Melide, and home again. At each night’s rest' + small,
    'camino-portugues': '243 km from Porto to Santiago, and home again. At each night’s rest' + small,
    'camino-ingles': '112 km from the harbor at Ferrol to Santiago, and home again. At each night’s rest' + small,
    'kumano-nakahechi': '36 km through the forest to Kumano Hongū, and home again. At each oji, a small shrine beside the road,' + small,
    'kumano-kohechi': '63 km over the passes from Kōyasan to Kumano Hongū, and home again. At each night’s rest' + small,
    'st-olav': '643 km from Oslo to the cathedral in Trondheim, and home again. At each night’s rest' + small,
    own: 'A walk of your own. Wherever you lingered,' + small,
  };

  let brush = C && window.WithinBrush && window.WithinBrush(inkCanvas);
  if (!brush) { tell.textContent = 'The drawing needs WebGL 2, which this browser does not have or has turned off.'; $('folds').hidden = true; return; }

  let road = null, fold = 'shell', P = null, going = null, seen = 1, tone = null;
  let t = 0.1, last = 0, pull = 0, still = matchMedia('(prefers-reduced-motion: reduce)').matches, stale = true, inSight = true, fine = 1;
  const pace = { sum: 0, n: 0, was: 0, done: false };
  let line = null, hand = null, asking = false, wanted = 0, lost = false, hold = null, rang = -1;
  const fall = { way: [], i: 0, x: 0 };

  // ---- paper ----

  function dye() {
    const night = document.documentElement.getAttribute('data-theme') !== 'light', hex = function (h) { return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16) / 255; }); };
    const four = C.inks(road ? road.id : 'shikoku-88', night);
    tone = { night: night, paper: hex(C.PAPER[night ? 'dark' : 'light']), wet: hex(night ? '#FFF6E4' : '#2C241E'), seal: hex(night ? '#E0694A' : '#B8412A'), ink: four.flat() };
    tone.line = night ? '255,246,228' : '44,36,30'; tone.css = four.map(function (c) { return 'rgb(' + c.map(function (v) { return Math.round(v * 255); }) + ')'; });
    brush.wash(tone); stale = true;
  }
  function size() {
    const d = Math.min(2, window.devicePixelRatio || 1) * fine, w = Math.max(1, Math.round(stage.clientWidth * d)), h = Math.max(1, Math.round(stage.clientHeight * d));
    stale = true;
    if (inkCanvas.width === w && inkCanvas.height === h) return;
    [inkCanvas, hands].forEach(function (c) { c.width = w; c.height = h; });
    if (!lost) draw(performance.now()); // a new size is a blank sheet, and it would be seen
  }

  // ---- choosing ----

  function setRoad(data) {
    road = C.road(data); brush.road(road); dye();
    P = fold === 'fall' ? null : C.fold(fold, road); going = null; seen = 1; rang = -1;
    doors = road.stops.map(function (_, i) { const d = C.child(road, i); d.size = C.size(d.a); d.i = i; return d; });
    startFall();
    $('about').textContent = ABOUT[road.id];
    $('road').value = road.id; $('mine').hidden = road.id !== 'own';
    ask(false); remember();
  }
  function load(id) {
    const mine = ++wanted; // only the last road asked for is laid down
    tell.textContent = '';
    if (id === 'own') { ask(true); return; }
    fetch('/assets/within/' + id + '.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) { if (mine === wanted) setRoad(d); })
      .catch(function (e) { console.error(e); if (mine !== wanted) return; tell.textContent = 'That road could not be opened. Try once more.'; $('road').value = asking || !road ? '' : road.id; });
  }
  function setFold(name) {
    const before = fold; fold = name;
    document.querySelectorAll('#folds button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.fold === name)); });
    $('how').textContent = HOW[name];
    if (road && before !== name) {
      if (name === 'fall') { startFall(); going = { since: null, from: P, to: null }; }
      else if (before === 'fall') { P = C.fold(name, road); going = { since: null, from: null, to: P }; }
      else going = { since: null, from: P, to: C.fold(name, road) };
      if (still) settle();
    }
    stale = true; remember();
  }
  function settle() { if (going) { P = going.to; going = null; } }
  function remember() { if (road) history.replaceState(null, '', location.pathname + location.search + (road.id === 'own' ? '' : '#' + fold + '-' + road.id)); }

  // ---- laying out what shows ----

  const thin = function (s, from, to) { return Math.max(0, Math.min(1, (s - from) / (to - from))); };

  function lapsOf(P, fade) {
    const w = inkCanvas.width, h = inkCanvas.height, b = P.box, unit = Math.min(w / (b[2] - b[0]), h / (b[3] - b[1])) * 0.9;
    const sizes = [[], [], [], []], beads = [], full = P.big * unit;
    const centered = P.hub[0] * P.hub[0] + P.hub[1] * P.hub[1] < 0.02; // where every lap crosses the same middle, old ones step back
    for (let k = 0; k < 4; k++) for (let side = -1; side <= (P.ahead > 0.01 ? 1 : 0); side += 2) {
      const n0 = Math.floor(t + k / 4);
      for (let i = 0; i < 80; i++) {
        const n = n0 + (side < 0 ? -i : i), rel = n - k / 4 - t, age = side < 0 ? Math.max(0, -rel - 1) : Math.max(0, rel);
        const s = full * Math.exp(-P.shrink * age); if (s < 1.5 || s > w + h) break;
        const px = P.bend > 0.01 && age < 7 ? full * 2 : s, one = [rel, C.facing(P, 4 * n - k), 0, 0, (side < 0 ? 1 : -P.ahead) * thin(s, 1.5, 5) * (P.shrink < 0 ? Math.pow(1 - thin(s, full, (w + h) * 0.42), 1.4) : centered ? Math.pow(s / full, 0.55) : 1)];
        const list = sizes[px > 95 ? 0 : px > 38 ? 1 : px > 14 ? 2 : 3];
        for (let q = 0; q < 5; q++) list.push(one[q]);
        if (s * (P.bend > 0.5 ? 0.3 : 1) > 26 && side < 0 && P.plain < 0.5) for (let q = 0; q < 5; q++) beads.push(one[q]);
      }
    }
    return { P: P, falling: false, fade: fade, now: t, unit: unit, mid: [-(b[0] + b[2]) / 2 * unit, -(b[1] + b[3]) / 2 * unit], sizes: sizes, beads: beads };
  }

  // Which stop to fall into next: the one the first walker is coming to, so it is never the same way down.
  function nextDoor() { return doors[road.at(t).stop.i]; }
  function startFall() { fall.way = [nextDoor()]; fall.i = 0; fall.x = 0; }
  function sink(by) {
    fall.x += by;
    while (fall.x >= 1) { fall.x -= 1; fall.i++; if (!fall.way[fall.i]) fall.way.push(nextDoor()); if (fall.i > 40) { fall.way.shift(); fall.i--; } }
    while (fall.x < 0) { if (!fall.i) { fall.x = 0; break; } fall.x += 1; fall.i--; }
  }
  let copies = [], doors = [];
  function fallOf(fade) {
    const w = inkCanvas.width, h = inkCanvas.height, S = Math.min(w, h) * 0.45, away = Math.hypot(w, h) / 2, into = fall.way[fall.i], f = fall.x - Math.sin(fall.x * TAU) / TAU * 0.94;
    const sizes = [[], [], [], []], beads = [];
    copies = [];
    // The neighbors of the stop you are falling into step back as you arrive, so it is met alone.
    const alone = 1 - 0.75 * thin(f, 0.45, 0.95), before = fall.i ? fall.way[fall.i - 1] : null, first = before ? -1 : 0;
    (function sow(m, deep, shy) {
      const s = C.size(m.a) * S, x = m.b[0] * S, y = m.b[1] * S;
      const least = S * (shy < 1 ? 0.07 : 0.012); // what is stepping back need not be drawn to its last leaf
      if (s < least || Math.hypot(x, y) - s * 1.45 > away) return;
      const heavy = shy * thin(s, least, least * 2.8) * (1 - thin(s, S * 2.6, S * 9));
      if (heavy > 0.004) {
        const one = [x, y, s, C.angle(m.a), heavy], list = sizes[s > S * 2.4 ? 0 : s > S * 0.5 ? 1 : s > S * 0.09 ? 2 : 3];
        for (let q = 0; q < 5; q++) list.push(one[q]);
        if (s > S * 0.12) { for (let q = 0; q < 5; q++) beads.push(one[q]); copies.push([m, heavy, s]); }
      }
      const next = s * doors[0].size, a = m.a[0], b = m.a[1], room = away + next * 1.45;
      if (deep > 3 || next < least) return;
      for (let i = 0; i < doors.length; i++) {
        const d = doors[i], shyer = deep === -1 && i !== before.i ? 0.25 : deep === 0 && i !== into.i && shy === 1 ? alone : shy;
        const cx = (a * d.b[0] - b * d.b[1] + m.b[0]) * S, cy = (a * d.b[1] + b * d.b[0] + m.b[1]) * S;
        if (cx * cx + cy * cy < room * room && (shyer === shy || next >= S * 0.07 || shyer === 1)) sow(C.then(m, d), deep + 1, shyer);
      }
    })(before ? C.then(C.falling(into, f), C.back(before)) : C.falling(into, f), first, 1);
    return { falling: true, fade: fade, now: t, unit: 1, whole: S, mid: [0, 0], sizes: sizes, beads: beads };
  }

  function draw(now) {
    const ink = inkCanvas, d = ink.width / Math.max(1, stage.clientWidth), layers = [];
    if (asking) { pen.clearRect(0, 0, hands.width, hands.height); brush.draw({ width: 1, layers: [] }); drawLine(d); return; }
    if (!road) return;
    if (going) {
      if (going.since === null) going.since = now;
      const e = Math.min(1, (now - going.since) / TURNING), ease = e < 0.5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2;
      if (going.from && going.to) P = C.mix(going.from, going.to, ease);
      seen = going.to ? (going.from ? 1 : ease) : 1 - ease;
      if (e >= 1) settle();
    }
    const falling = fold === 'fall' ? (going ? 1 - seen : 1) : going && !going.from ? 1 - seen : 0;
    if (P && falling < 1) layers.push(lapsOf(P, 1 - falling));
    if (falling > 0) layers.push(fallOf(falling)); 
    brush.draw({ width: Math.max(1.15 * d, Math.min(2.6 * d, Math.min(ink.width, ink.height) / 400)), layers: layers });
    walkers(layers, d);
  }

  function dot(x, y, r) { pen.beginPath(); pen.arc(x, y, r, 0, TAU); pen.fill(); }
  function feet(x, y, d, g, r) { dot(x + Math.cos(g) * 3 * d * r, y + Math.sin(g) * 2.4 * d * r, 1.8 * d * r); dot(x - Math.cos(g) * 3 * d * r, y - Math.sin(g) * 2.4 * d * r, 1.8 * d * r); }
  function walkers(layers, d) {
    const w = hands.width, h = hands.height, rows = $('who').children;
    pen.clearRect(0, 0, w, h); pen.lineWidth = 0.9 * d;
    layers.forEach(function (L) {
      if (L.falling) {
        const p = road.on(t);
        copies.forEach(function (c) { const z = C.apply(c[0], p); pen.fillStyle = 'rgba(' + tone.line + ',' + c[1] * L.fade + ')'; feet(w / 2 + z[0] * L.whole, h / 2 - z[1] * L.whole, d, t * TAU * 280, Math.min(1, c[2] / (L.whole * 0.4))); });
        return;
      }
      const P = L.P, to = function (z) { return [w / 2 + L.mid[0] + z[0] * L.unit, h / 2 - L.mid[1] - z[1] * L.unit]; };
      const o = to([0, 0]), hub = to(C.bend(P, P.hub));
      pen.strokeStyle = 'rgba(' + tone.line + ',' + 0.36 * L.fade + ')';
      pen.beginPath(); pen.moveTo(o[0], o[1]); pen.lineTo(hub[0], hub[1]); pen.stroke();
      for (let k = 0; k < 4; k++) {
        const n = Math.floor(t + k / 4), q = road.at(t + k / 4 - n), j = 4 * n - k, tip = to(C.place(P, q.p, 0, j, q.f)), arm = to(C.place(P, q.arm, 0, j, q.f));
        pen.beginPath(); pen.moveTo(hub[0], hub[1]); pen.lineTo(arm[0], arm[1]); pen.lineTo(tip[0], tip[1]); pen.stroke();
        pen.fillStyle = 'rgba(' + tone.line + ',' + L.fade + ')'; feet(tip[0], tip[1], d, (t + k / 4) * TAU * 280, 1);
      }
      dot(hub[0], hub[1], 2 * d);
      pen.fillStyle = 'rgba(' + tone.seal.map(function (v) { return Math.round(v * 255); }) + ',' + L.fade + ')'; dot(o[0], o[1], 2.6 * d);
    });
    for (let k = 0; k < 4; k++) {
      const u = t + k / 4 - Math.floor(t + k / 4), q = road.at(u), i = rows[k].children[0], s = rows[k].children[1], c = tone.css[q.part];
      const where = road.parts[q.part][1] || (road.id === 'own' ? 'Pause ' + (q.stop.i + 1) : u < 0.5 || road.loop ? 'Going' : 'Home');
      if (i.textContent !== where) i.textContent = where;
      if (s.textContent !== q.stop.name) s.textContent = q.stop.name;
      if (rows[k].dataset.c !== c) { rows[k].dataset.c = c; rows[k].style.setProperty('--c', c); }
      if (!k && q.small && q.stop.i !== rang) { if (rang !== -1 && window.WalkSound && window.WalkSound.on) window.WalkSound.bell(q.part + q.stop.i, true); rang = q.stop.i; }
    }
  }

  // ---- a walk of your own ----

  function ask(v) {
    asking = v; line = null; stale = true;
    stage.classList.toggle('is-drawing', v); stage.classList.remove('has-line'); $('ask').hidden = !v; $('who').hidden = v;
    if (v) { $('mine').hidden = false; $('about').textContent = 'Draw it on the paper, or open one you recorded. It stays on this device.'; $('road').value = 'own'; }
  }
  function drawLine(d) {
    if (!line) return;
    pen.strokeStyle = 'rgb(' + tone.line + ')'; pen.lineWidth = 2.4 * d; pen.lineCap = pen.lineJoin = 'round';
    pen.beginPath(); line.forEach(function (p, i) { pen[i ? 'lineTo' : 'moveTo'](p[0] * d, p[1] * d); }); pen.stroke();
  }
  function take(points, linger, sorry) {
    const data = points.length > 1 && C.own(points, linger);
    if (!data) { tell.textContent = sorry; ask(true); return; }
    wanted++; tell.textContent = ''; setRoad(data);
  }
  function open(file) {
    if (!file) return;
    file.text().then(function (text) { take(C.gpx(text), { near: 0.03, ms: 120000 }, 'No walk was found in that file.'); })
      .catch(function (e) { tell.textContent = 'That file could not be read.'; console.error(e); });
  }
  const spot = function (e) { const b = stage.getBoundingClientRect(); return [e.clientX - b.left, b.top - e.clientY + 0, e.timeStamp, e.clientY - b.top]; };

  // ---- hands on the paper ----

  const push = function (v) { pull = Math.max(-0.6, Math.min(0.6, pull + v)); stale = true; };
  stage.addEventListener('pointerdown', function (e) {
    if (e.button || hand !== null) return;
    hand = e.pointerId; stage.setPointerCapture(hand);
    if (asking) { line = [[e.offsetX, e.offsetY, e.timeStamp]]; stage.classList.add('has-line'); stale = true; } else hold = e.clientX;
  });
  stage.addEventListener('pointermove', function (e) {
    if (e.pointerId !== hand) return;
    if (asking && line) { const b = stage.getBoundingClientRect(); line.push([e.clientX - b.left, e.clientY - b.top, e.timeStamp]); stale = true; return; }
    if (hold !== null) { push((e.clientX - hold) * 0.0014); hold = e.clientX; }
  });
  stage.addEventListener('pointerup', function (e) {
    if (e.pointerId !== hand) return;
    hand = hold = null;
    if (!asking || !line) return;
    line.push([line[line.length - 1][0], line[line.length - 1][1], e.timeStamp]);
    // Up on the page is up on the map.
    take(line.map(function (p) { return [p[0], -p[1], p[2]]; }), { near: 9, ms: 320 }, 'A little longer. One line, any way you like.');
  });
  stage.addEventListener('pointercancel', function (e) { if (e.pointerId !== hand) return; hand = hold = null; if (asking) ask(true); });
  stage.addEventListener('wheel', function (e) { if (asking || e.ctrlKey || innerWidth <= 900) return; e.preventDefault(); push(-(e.deltaY + e.deltaX) * 0.0003); }, { passive: false });
  stage.addEventListener('keydown', function (e) { const v = e.key === 'ArrowLeft' ? -0.08 : e.key === 'ArrowRight' ? 0.08 : 0; if (v) { push(v); e.preventDefault(); } });
  stage.addEventListener('dragover', function (e) { e.preventDefault(); });
  stage.addEventListener('drop', function (e) { e.preventDefault(); open(e.dataTransfer.files[0]); });

  $('folds').addEventListener('click', function (e) { const b = e.target.closest('button'); if (b) setFold(b.dataset.fold); });
  $('road').addEventListener('change', function (e) { load(e.target.value); });
  $('redraw').addEventListener('click', function () { ask(true); });
  $('file').addEventListener('change', function (e) { open(e.target.files[0]); e.target.value = ''; });
  function pause(v) { still = v; $('still').classList.toggle('is-on', v); $('still').setAttribute('aria-label', v ? 'Walk on' : 'Pause'); if (v) settle(); stale = true; }
  $('still').addEventListener('click', function () { pause(!still); });
  $('sound').addEventListener('click', function () { const on = window.WalkSound.toggle(); this.classList.toggle('is-on', on); this.setAttribute('aria-pressed', String(on)); });

  function picture() {
    const was = fine; fine = 1; size(); draw(performance.now()); // on the fine paper, whatever the screen is given
    const c = document.createElement('canvas'), g = c.getContext('2d'), w = inkCanvas.width, h = inkCanvas.height, foot = Math.round(Math.min(w, h) * 0.06);
    c.width = w; c.height = h + foot;
    g.fillStyle = C.PAPER[tone.night ? 'dark' : 'light']; g.fillRect(0, 0, w, h + foot); g.drawImage(inkCanvas, 0, 0); g.drawImage(hands, 0, 0);
    g.fillStyle = 'rgba(' + tone.line + ',.7)'; g.font = Math.round(foot * 0.42) + 'px "Cormorant Garamond", Georgia, serif'; g.textAlign = 'center'; g.fillText(road.name + '  ·  pilgrimapp.org/within', w / 2, h + foot * 0.45);
    fine = was; size();
    return c;
  }
  $('keep').addEventListener('click', function () {
    if (!road || asking) return;
    picture().toBlob(function (blob) {
      const file = new File([blob], 'the-walk-inside-the-walk.png', { type: 'image/png' });
      if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file] }).catch(function (e) { if (e.name !== 'AbortError') tell.textContent = 'The picture could not be saved. Try once more.'; }); return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 10000);
    }, 'image/png');
  });

  // A phone may take the graphics back while the page is away. The road is still here, so it is laid down again.
  inkCanvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); lost = true; });
  inkCanvas.addEventListener('webglcontextrestored', function () { lost = false; brush = window.WithinBrush(inkCanvas); if (road) brush.road(road); dye(); });

  // ---- time ----

  // A slow machine is given coarser paper, twice at most. If that does not help, the paper was never what held it
  // (a phone saving its battery shows 30 frames a second however little there is to draw), and it gets the fine one back.
  function keepPace(gone) {
    if (pace.done || gone > 0.2) return;
    pace.sum += gone; if (++pace.n < 50) return;
    const now = pace.sum / pace.n; pace.sum = pace.n = 0;
    if (pace.was && now > pace.was * 0.85) { fine = 1; pace.done = true; size(); return; }
    if (now < 0.024) { pace.was = 0; return; }
    if (fine < 0.6) { pace.done = true; return; }
    pace.was = now; fine *= 0.75; size();
  }

  function step(now) {
    requestAnimationFrame(step);
    const gone = (now - last) / 1000, dt = Math.min(0.05, gone); last = now;
    if (!inSight || lost) return;
    const by = asking ? 0 : dt * ((still ? 0 : 1 / LAP) + pull);
    if (Math.abs(pull) < 0.0005) pull = 0; else pull *= Math.exp(-dt * 4);
    if (!by && !stale && !going) return;
    t += by; if (road && fold === 'fall') sink(by * LAP / FALL);
    stale = false; draw(now);
    keepPace(gone);
  }

  const asked = (location.hash.slice(1).match(/^([a-z]+)-(.+)$/) || []).slice(1);
  if (C.FOLDS.indexOf(asked[0]) !== -1) { fold = asked[0]; document.querySelectorAll('#folds button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.fold === fold)); }); $('how').textContent = HOW[fold]; }
  dye(); size(); pause(still);
  new ResizeObserver(size).observe(stage);
  new IntersectionObserver(function (e) { inSight = e[e.length - 1].isIntersecting; stale = true; }).observe(stage);
  load(ABOUT[asked[1]] && asked[1] !== 'own' ? asked[1] : 'shikoku-88');
  requestAnimationFrame(step);
  window.Within = { at: function (v) { t = v; stale = true; draw(performance.now()); }, fall: function (way, i, x) { fall.i = i; fall.way = way.map(function (n) { return doors[n]; }); fall.x = x; draw(performance.now()); }, settle: function () { settle(); stale = true; }, fold: setFold, load: load, take: take, get road() { return road; }, get size() { return [inkCanvas.width, inkCanvas.height, fine]; }, get gl() { return brush.gl; } };
})();
