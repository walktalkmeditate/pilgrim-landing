/* /labyrinth — hold bare sand for a breath and it becomes a labyrinth; walk in, stay, walk out, and it is gone.
 * Which one, and how its sand lies, is in labyrinth-core.js; labyrinth-gl.js draws it. No walk is sent or kept. A link made here
 * holds the labyrinth itself, as the number it comes from.
 *
 * state: 'in' (walking to the middle), 'middle', 'out' (walking home, the path going behind you), 'bare', 'press' (a breath being
 * held, and the moment after it while the new sand is worked out).
 */
(function () {
  'use strict';
  const C = window.LabyrinthCore, $ = (id) => document.getElementById(id), { PI, sin, cos, min, max, floor, abs, exp } = Math, { smooth, STEP } = C, long = Math.hypot;
  const canvas = $('sand'), over = $('top'), ctx = over.getContext('2d'), reduced = matchMedia('(prefers-reduced-motion: reduce)'), html = document.documentElement;
  const COUNT = ['', '', '', '', '', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven'], BREATH = 11, FADE = 280, DOTS = 1.5e6, FINE = 4e6;
  let gl = window.LabyrinthSand(canvas);
  if (!gl) { document.body.classList.add('is-plain'); return; }
  let season = C.season(new Date()), leaves = window.LabyrinthLeaves(season);

  let g = null, s = 0, way = 1, state = 'press', rake = 0, back = 0, breath = -1, ring = -1, still = 0, idle = 0;
  let held = null, aim = null, key = 0, watching = false, press = null, pulse = null, shake = 0, drift = 0, clock = 0;
  let today = true, given = false, whole = false, moon = 1, lean = [0, 0], want = [0, 0], paused = false, seen = true, awake = false, then = 0, night = false, inks = {}, asked = '', named = '', quietly = 0, veil = 1, ripple = 1.15, gather = 0;
  const calm = () => reduced.matches || paused, many = (n) => n.toLocaleString('en-US');

  // ---- The roads, one at a time as they come up.
  const roads = {};
  async function load(id) {
    if (roads[id]) return;
    try { const r = await fetch('/assets/within/' + id + '.json'); if (!r.ok) throw new Error(r.status); roads[id] = await r.json(); wake(); } catch (e) { console.warn('The road could not be read.', e); }
  }

  // ---- New sand, worked out beside the page where that can be done, and on it where it cannot.
  let worker = null, jobs = 0, asking = 0, coming = null, owed = false; const waiting = {};
  try { worker = new Worker('/js/labyrinth-worker.js'); } catch (e) { worker = null; }
  const here = (j) => C.sand(j.g, j.w, j.h);
  if (worker) {
    worker.onmessage = (e) => { const j = waiting[e.data.id]; delete waiting[e.data.id]; if (j) j.done(e.data.sand); };
    worker.onerror = (e) => { e.preventDefault(); worker = null; Object.keys(waiting).forEach((id) => { const j = waiting[id]; delete waiting[id]; j.done(here(j)); }); };
  }
  function shape(garden) {
    return new Promise((done) => {
      const j = { g: garden, w: canvas.width, h: canvas.height, done }, id = ++jobs; if (!worker) { done(here(j)); return; }
      waiting[id] = j; worker.postMessage({ id, n: garden.n, seed: garden.seed, index: garden.index, shape: garden.shape, w: j.w, h: j.h });
    });
  }
  const pass = (ms) => new Promise((done) => setTimeout(done, ms));
  // `same` when only the size changed, or the graphics card lost it: the walk goes on where it was. That one is owed until it is
  // done, since a press or new sand may come first.
  async function lay(next, same) {
    const mine = ++asking; coming = { g: next, same }; owed = owed || !!same; load(next.road);
    const sand = await shape(next); if (mine !== asking) return;
    if (!same) { canvas.classList.add('is-away'); await pass(calm() ? 0 : FADE); if (mine !== asking) return; }
    coming = null; owed = false; g = C.frame(next, canvas.width / canvas.height); if (gl) gl.lay(g, sand); canvas.classList.remove('is-away'); $('stage').classList.remove('is-away');
    if (!same) { leaves.lay(g); s = 0; way = 1; state = 'in'; ring = -1; breath = -1; still = 0; back = 0; held = aim = null; key = 0; rake = calm() ? 1 : 0; $('road').value = g.road; }
    gather = same ? 2 : 0; if (calm()) for (let i = 0; i < 90; i++) { clock += 0.03; drum(0.03); }
    wake();
  }
  function settle() { if (owed) lay(g, true); }
  function daily() { const [n, seed] = C.daily(new Date()); today = true; given = false; lay(C.garden(n, seed)); }
  function anew() { today = given = false; lay(C.garden(...C.anew(Math.random))); }
  // The one in the link, if someone sent one, and otherwise a new one every time.
  function open() {
    const sent = C.named(location.hash.slice(1)), [n, seed] = C.daily(new Date()); if (!sent) { anew(); return; }
    const next = C.garden(sent[0], sent[1]); if (sent[2]) next.road = sent[2]; today = sent[0] === n && sent[1] === seed; given = !today; lay(next);
  }
  function bare() { if (location.hash) history.replaceState(null, '', location.pathname + location.search); given = false; state = 'bare'; idle = 0; s = 0; held = aim = null; key = 0; breath = -1; back = 0; ring = -1; wake(); }

  // ---- What is drawn.
  // The light comes from where the sun is at this hour, or the moon at night, sways slowly around that place, and leans toward a hand.
  function light() { const d = new Date(), t = ((d.getHours() + d.getMinutes() / 60 + 18) % 24 % 12) / 12, a = PI * (0.2 + 0.6 * t) + 0.62 * sin(clock * 0.21), x = cos(a) + lean[0], y = max(0.3, sin(a)) + lean[1], l = max(0.2, long(x, y)); return [x / l, y / l]; }
  // And how steeply: low at the ends of the day or the night, so that the stones throw long shadows then.
  function rise() { const d = new Date(), t = ((d.getHours() + d.getMinutes() / 60 + 18) % 24 % 12) / 12; return 0.42 + 0.7 * sin(PI * t); }
  // Which figure the middle holds, counted from when the sand begins to leave the one before.
  // The first has a whole breath to itself after the sand has come together.
  const stayed = (t) => max(0, t - 3) / BREATH, turning = (t) => floor(stayed(t) + 0.34);
  const swell = () => 1 + 0.05 * sin(clock / BREATH * 2 * PI);
  function drum(dt) {
    if (!gl) return; const t = stayed(breath), i = floor(t), figure = C.middle(g, i, smooth(0.66, 1, t - i)), v = sung(), gust = ear ? ear.made.gust * 5 : 0;
    // New grains, and those a voice has let go of, are given a moment to find their places.
    gather = max(0, gather - dt);
    // Sand moves only while the skin sounds. When the voice stops it lies where it is, and where a breath has blown it.
    gl.drum(v ? { figure: { figure: figure.figure, chord: C.voiced(v.exact, v.note), drawn: 0 }, voice: true, firm: v.strewn ? v.level * (1 - v.gust) : max(v.level, gather ? 1 : 0), time: clock, dt, shake: shake + gust, swell: 1 } : { figure, firm: ear && ear.made.strewn ? 0 : 1, time: clock, dt, shake: shake + gust, swell: swell() });
  }

  const px = (p) => [(p[0] - g.left) / g.W * over.width, (g.top - p[1]) / g.W * over.width];
  const spotOf = (along) => g.path[min(g.path.length - 1, Math.round(along / STEP))];
  // At night the hat carries a lantern, and in the middle it burns a little higher with every breath.
  function lamp() {
    if (!night || state === 'bare' || state === 'press') return [0, 0, 1, 0];
    const p = spotOf(s), form = state === 'middle' ? min(1, breath / 3) : 0, flicker = calm() ? 1 : 1 + 0.05 * sin(clock * 7.3) * sin(clock * 3.1);
    return [p[0], p[1], (2.3 + form * (1.6 + 0.9 * sin(clock / BREATH * 2 * PI)) + (ear ? 1.8 * ear.made.level : 0)) * flicker, smooth(0, 1, rake)];
  }
  function hat([x, y], r) {
    if (night) { const f = ctx.createRadialGradient(x, y, r * 0.5, x, y, r * 3); f.addColorStop(0, 'rgba(255, 190, 110, .42)'); f.addColorStop(1, 'rgba(255, 170, 80, 0)'); ctx.fillStyle = f; ctx.beginPath(); ctx.arc(x, y, r * 3, 0, 7); ctx.fill(); }
    ctx.fillStyle = 'rgba(20, 14, 8, .3)'; ctx.beginPath(); ctx.arc(x - light()[0] * r * 0.3, y + r * 0.34, r, 0, 7); ctx.fill();
    ctx.fillStyle = inks.hat; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(40, 10, 6, .36)'; ctx.lineWidth = r * 0.08; ctx.beginPath(); for (let i = 0; i < 12; i++) { const t = i * PI / 6 + 0.2; ctx.moveTo(x + r * 0.2 * cos(t), y + r * 0.2 * sin(t)); ctx.lineTo(x + r * 0.9 * cos(t), y + r * 0.9 * sin(t)); } ctx.stroke();
    ctx.fillStyle = 'rgba(255, 236, 220, .55)'; ctx.beginPath(); ctx.arc(x, y, r * 0.18, 0, 7); ctx.fill();
  }
  function draw() {
    if (!g || !gl) return;
    const form = state === 'middle' ? reduced.matches ? 1 : min(1, breath / 3) : back > 0 ? 1 : 0, gone = state !== 'in' && state !== 'middle', quiet = form * (1 - back), gap = press ? g.base * 0.034 : ripple, v = sung(), L = light(), flame = lamp();
    gl.draw(g, {
      night, moon: 0.55 + 0.7 * moon, season, rise: rise(), edges: whole ? 0 : 1, lamp: flame, time: clock, light: L, head: s, rake, floorRake: gone ? s > 0.01 ? s / g.L : -1 : rake, drift, swell: swell(), form, back, leaving: state === 'out', grains: !gone || s > 0.01, hush: quiet * 0.8, gap,
      dim: state === 'middle' ? 1 - 0.94 * form : back > 0 ? 0.06 + 0.94 * smooth(0.2, 1, back) : 1,
      wave: press ? [press.at[0], press.at[1], press.rings * gap, 0.75 * press.fade] : [0, 0, quiet * g.R * 1.05 * max(...g.rim), quiet * (v ? 0.08 + 0.26 * v.level : 0.3 + 0.14 * sin(clock / BREATH * 2 * PI))],
      ring: pulse ? [pulse.x, pulse.y, pulse.t * 3.4, max(0, 1 - pulse.t / 2.4) * 0.9] : [0, 0, 0, 0],
    });
    ctx.clearRect(0, 0, over.width, over.height); leaves.draw(ctx, { q: over.width / g.W, light: L, night, lamp: flame, edges: !whole, veil });
    if (state === 'bare' || state === 'press') return;
    const q = over.width / g.W, road = roads[g.road], shown = gone ? s / g.L : rake;
    if (road) { ctx.fillStyle = inks.ink; ctx.globalAlpha = state === 'middle' ? 0.5 * (1 - form) : 0.62; ctx.beginPath(); for (const [at] of road.stops) if (at <= shown) { const [x, y] = px(spotOf(at * g.L)); ctx.moveTo(x, y); ctx.arc(x, y, q * 0.095, 0, 7); } ctx.fill(); ctx.globalAlpha = 1; }
    hat(px(spotOf(s)), q * (0.4 + 0.018 * sin(clock * 2.2)));
  }

  // ---- Bells: inharmonic partials, the first two a hair apart so that they beat. No sound exists before it is asked for.
  const PARTIALS = [[1, 1, 5], [1.003, 0.6, 5.4], [2.76, 0.4, 2.8], [5.4, 0.16, 1.5], [0.5, 0.35, 6]]; let air = null, ringing = false;
  function bell(hz, loud, wait) {
    if (!ringing) return;
    // A call or a locked phone suspends the sound; notes given to it then would all ring at once when it came back.
    if (air.state !== 'running') { air.resume().catch(() => {}); return; }
    const t = air.currentTime + (wait || 0), out = air.createGain(); out.gain.value = loud; out.connect(air.destination);
    for (const [m, v, lasts] of PARTIALS) { const o = air.createOscillator(), e = air.createGain(); o.frequency.value = hz * m; e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(v, t + 0.012); e.gain.exponentialRampToValueAtTime(0.0001, t + lasts); o.connect(e); e.connect(out); o.start(t); o.stop(t + lasts); }
  }

  // ---- A voice. In the middle the sand can take the shape of a note. The microphone is opened only when that is asked for, what it
  // hears is turned into a note here and forgotten, and it is let go as soon as the middle is left or the page is out of sight.
  const Air = window.AudioContext || window.webkitAudioContext, able = !!(Air && navigator.mediaDevices && navigator.mediaDevices.getUserMedia); let ear = null, opening = 0, waits = false;
  async function listen() {
    const mine = ++opening; let room = null, stream = null; waits = true;
    const drop = () => { if (stream) stream.getTracks().forEach((t) => t.stop()); if (room) room.close().catch(() => {}); if (mine === opening) waits = false; };
    try {
      // Made while the tap still counts, or Safari would keep it silent.
      room = new Air(); stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      if (mine !== opening || state !== 'middle' || !seen) { drop(); return; }
      const reads = room.createAnalyser(); reads.fftSize = C.listens(room.sampleRate); room.createMediaStreamSource(stream).connect(reads); stream.getTracks().forEach((t) => { t.onended = deafen; }); room.resume().catch(() => {});
      ear = { stream, room, reads, wave: new Float32Array(reads.fftSize), due: 0, made: C.EAR }; waits = false; set('tell', ''); wake();
    } catch (e) { drop(); if (mine === opening) set('tell', e.name === 'NotAllowedError' ? 'It cannot hear you without the microphone. The settings your browser keeps for this page can allow it.' : 'No microphone could be opened here.'); }
  }
  function deafen() { opening++; waits = false; if (!ear) return; ear.stream.getTracks().forEach((t) => t.stop()); ear.room.close().catch(() => {}); ear = null; gather = 2.5; wake(); }
  function hear(dt) {
    ear.due += dt; if (ear.due < 0.045) return; let now = { hz: 0, loud: 0 };
    // A call takes the sound away, and the last of it would be read again and again as if it were still being sung.
    if (ear.room.state !== 'running') ear.room.resume().catch(() => {}); else { ear.reads.getFloatTimeDomainData(ear.wave); now = C.pitch(ear.wave, ear.room.sampleRate); }
    ear.made = C.attend(ear.made, now, ear.due); ear.due = 0;
  }
  const sung = () => ear && ear.made.note !== null ? ear.made : null;

  // ---- Words.
  function set(id, text) { const e = $(id); if (e.textContent !== text) e.textContent = text; }
  // On the whole screen a place is named as it is reached, and the name goes again.
  function hush(dt) { const now = $('place').textContent; if (now !== named) { named = now; quietly = 0; } quietly += dt; $('said').classList.toggle('is-quiet', whole && quietly > 4.5); }
  function ask(text) { if (text === asked) return; asked = text; $('asks').classList.toggle('is-away', !text); if (text) $('asks').textContent = text; }
  const name = (stop) => stop[1].replace(/^(\d+) /, 'Temple $1, ');
  function tell() {
    // Spoken aloud, a note's name would be heard as the next note.
    if ($('place').getAttribute('aria-live') !== (ear ? 'off' : 'polite')) $('place').setAttribute('aria-live', ear ? 'off' : 'polite');
    const sing = able && state === 'middle'; $('voice').hidden = !sing; $('way').hidden = sing; set('hears', ear ? 'Only this page hears you' : 'It can hear you here'); set('hum', ear ? 'Stop listening' : waits ? 'One moment' : 'Hum to the sand');
    if (state === 'bare') { set('place', 'Bare sand'); set('far', 'Press anywhere and hold for a slow breath. The longer you hold, the more rings.'); ask('The next one will not be this one.'); return; }
    if (state === 'press') { if (!press) return; const enough = press.rings >= C.FEW; set('place', enough ? COUNT[floor(press.rings)] + ' rings' : 'Hold'); set('far', enough ? 'Let go whenever you like.' : 'Breathe in.'); ask(''); return; }
    const road = roads[g.road], stops = road ? road.stops : [];
    if (state === 'middle' && ear) {
      const { note, gust, strewn } = ear.made; set('place', gust > 0.5 ? 'Wind' : strewn ? 'Scattered' : note === null ? 'Listening' : C.noted(note)); set('far', strewn || note === null ? 'Hum or whistle one long note.' : 'This is its shape. Blow, and it scatters.');
      ask(note === null ? 'In 1885 the singer Margaret Watts Hughes sang to sand on a stretched membrane, and saw it gather into figures.' : 'Slide up slowly. An octave higher it is the same figure, only finer.'); return;
    }
    if (state === 'middle') { const end = road && (road.loop ? stops[0] : stops[stops.length - 1]); set('place', end ? name(end) + (road.loop ? ', again' : '') : 'The middle'); set('far', (turning(breath) % 2 ? 'The middle' : C.CALLED[C.middle(g, turning(breath), 0).figure]) + '. Stay as long as you like.'); ask(!end ? '' : road.loop ? 'You are back at the first gate. Is it the same gate?' : end[2]); return; }
    if (s < 0.3 && state === 'in') {
      set('place', (today || given ? (today ? 'Today’s: ' : 'Sent to you: ') + COUNT[g.n].toLowerCase() : COUNT[g.n]) + ' rings' + (C.SHAPED[g.shape] ? ' in ' + C.SHAPED[g.shape] : ''));
      set('far', g.old ? 'This is the one on the coins of Knossos. It is one of 42 with seven rings.' : 'One of ' + many(g.of) + ' ways to wind them' + (road ? ', with ' + many(road.km) + ' km of road inside.' : '.') + (today ? ' Everyone who comes today walks this one.' : given ? ' It is the very one they had.' : ''));
      ask('Put a finger on the red hat and trace the path, or press anywhere and hold. Where you stop, the place will ask you something.'); return;
    }
    const km = road ? many(Math.round(s / g.L * road.km)) : ''; let stop = null; for (const p of stops) if (p[0] <= s / g.L + 0.003) stop = p;
    set('place', stop ? name(stop) : 'On the way'); set('far', !road ? '' : state === 'out' ? km + ' km from home' : km + ' km of ' + many(road.km)); ask(still > 0.9 && stop ? stop[2] : '');
  }

  // ---- Time.
  function leave() { state = 'out'; way = -1; breath = -1; back = 0.001; }
  function arrive() { state = 'middle'; breath = 0; held = aim = null; key = 0; bell(C.LOW / 2, 0.16); bell(C.LOW, 0.09, 0.2); }
  function stay(dt) {
    if (ear) hear(dt); const was = breath, v = sung(), rest = calm() && breath >= 8 && !watching;
    // Held still, no figure follows another, and only a voice or a breath moves the sand.
    if (rest) shake = 0; else breath += dt; if (!rest || v || gather || (ear && ear.made.gust)) drum(dt);
    // The ripples around the hat are as wide as the note is low.
    ripple += ((v ? max(0.5, 2.3 - v.exact * 0.038) : 1.15) - ripple) * (1 - exp(-dt * 3)); if (ear && ear.made.gust && !calm()) leaves.push(0, 0, g.R * 2, 20 * ear.made.gust * dt);
    // The tune of this labyrinth, once through on arrival, and then a note of it for every new figure.
    g.seq.forEach((r, i) => { const t = 3.2 + i * 0.42; if (was < t && breath >= t && !ear) { bell(C.note(g, r), 0.07); shake = 0.5; } });
    if (!v && turning(breath) > turning(was)) { if (!ear)  bell(C.note(g, g.seq[turning(breath) % g.n]), 0.08); shake = 1; }
    if (watching && breath > BREATH * 2.9 && !(ear && ear.made.quiet < 12)) leave();
    return !rest || !!ear || gather > 0;
  }
  function walk(dt) {
    const pace = g.base * (aim === null ? 0.18 : 1.5) * dt, was = s, go = aim !== null ? max(-pace, min(pace, aim - s)) : key ? key * way * pace : held || watching ? way * pace : 0;
    // Set on the finger's own place at the end, and not added up to it, which can fall a hair short of the middle.
    s = aim !== null && abs(aim - s) <= pace ? aim : max(0, min(g.L, s + go)); still = abs(s - was) > 0.0005 ? 0 : still + dt;
    if (s !== was) {
      let r = 0; for (const [at, n] of g.turns) if (s / STEP >= at) r = n;
      if (r !== ring) { ring = r; if (r) { const p = spotOf(s); bell(C.note(g, r), 0.085); pulse = { x: p[0], y: p[1], t: 0 }; } }
      if (state === 'in' && s > g.L * 0.9) drum(dt);
      if (state === 'in' && s >= g.L) arrive(); else if (state === 'out' && s <= 0) { bell(C.LOW, 0.1); bare(); }
    }
    return !calm() || s !== was || still < 1.2;
  }
  // One step of everything; false when nothing will change by itself.
  function tick(dt) {
    if (!calm()) { clock += dt; drift += dt * (state === 'out' ? -1.5 : 1.5) / g.L; }
    const ease = 1 - exp(-dt * 2.5); lean = lean.map((v, i) => v + (want[i] - v) * ease);
    shake = max(0, shake - dt * 2.2); if (pulse && (pulse.t += dt) > 2.4) pulse = null;
    if (!calm()) { leaves.step(dt); if (state === 'in' || state === 'out') { const p = spotOf(s); leaves.push(p[0], p[1], 1.1, 9 * dt); } }
    if (state === 'bare') { idle += dt; if (watching && idle > 1.6 && !coming) { const a = Math.random() * 2 * PI; down([cos(a) * g.R * 0.5, sin(a) * g.R * 0.5]); press.until = 1.4 + Math.random() * 2.6; } return !calm() || watching; }
    if (state === 'press') {
      if (press && press.held) { press.t += dt; press.rings = C.rings(press.t); if (!calm()) leaves.push(press.at[0], press.at[1], press.rings * g.base * 0.034 + 1, 7 * dt); const r = floor(press.rings); if (r > press.last && r >= C.FEW) { press.last = r; bell(C.LOW * 2 ** ((r - C.FEW) / 5), 0.04); } if (press.until && press.t > press.until) up(); }
      return true;
    }
    if (press) { press.fade = max(0, press.fade - dt * 1.4); const k = exp(-dt * 5); press.at = press.at.map((v) => v * k); if (!press.fade) press = null; }
    if (rake < 1) { rake = calm() ? 1 : min(1, rake + dt * (held || key ? 4 : 1) / (2.4 + g.n * 0.26)); return true; }
    if (back > 0) { back = calm() ? 1 : min(1, back + dt / 1.8); if (back < 1) return true; back = 0; }
    return state === 'middle' ? stay(dt) : walk(dt);
  }
  function loop(now) {
    if (!seen || !g) { awake = false; return; }
    const dt = min(0.05, (now - then) / 1000 || 0), busy = tick(dt); if (ear && state !== 'middle') deafen(); const there = canvas.classList.contains('is-away') ? 0 : 1; then = now;
    // What lies on the sand goes and comes with it.
    veil = calm() ? there : veil + max(-dt * 1000 / FADE, min(dt * 1000 / FADE, there - veil));
    tell(); hush(dt); draw();
    document.body.classList.toggle('going', !!(held || watching || key || state === 'middle' || state === 'press'));
    if (busy || held || watching || key) requestAnimationFrame(loop); else awake = false;
  }
  function wake() { if (awake || !g || !seen) return; awake = true; then = performance.now(); requestAnimationFrame(loop); }

  // ---- Hands.
  // Watching: the sand fills the screen, and goes on by itself from one labyrinth to the next until someone touches it.
  let lock = null;
  function wakeful() { if (navigator.wakeLock) navigator.wakeLock.request('screen').then((l) => { if (lock) lock.release(); lock = null; if (whole) lock = l; else l.release(); }).catch(() => {}); }
  async function watch(on) {
    if (on === whole) { watching = on; return; }
    watching = whole = on; quietly = 0; still = 0; idle = 1; $('stage').classList.add('is-away'); await pass(calm() ? 0 : FADE); if (whole !== on) return;
    document.body.classList.toggle('is-watching', on); fit(); wake();
    if (on) {
      over.focus({ preventScroll: true }); if (html.requestFullscreen) html.requestFullscreen().then(() => { if (!whole) return document.exitFullscreen(); }).catch(() => {});
      wakeful();
    } else { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); if (lock) { lock.release(); lock = null; } $('watch').focus({ preventScroll: true }); }
  }
  // The browser lets go of the screen whenever the page is out of sight.
  document.addEventListener('visibilitychange', () => { if (document.hidden) deafen(); else if (whole) wakeful(); });
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && whole) watch(false); });
  const touch = (e) => { const b = over.getBoundingClientRect(); return [g.left + (e.clientX - b.left) / b.width * g.W, g.top - (e.clientY - b.top) / b.height * g.H]; };
  const follow = (at, from) => C.reach(g.path, Math.round(from / STEP), at, way) * STEP;
  function down(at) { asking++; coming = null; canvas.classList.remove('is-away'); $('stage').classList.remove('is-away'); press = { at, t: 0, rings: 0, fade: 1, held: true, last: 0, until: 0 }; state = 'press'; wake(); }
  function up() {
    held = aim = null; if (state !== 'press' || !press || !press.held) return;
    press.held = false; if (press.rings < C.FEW) { press = null; state = 'bare'; idle = 0; settle(); wake(); return; }
    today = false; lay(C.garden(min(C.MANY, floor(press.rings)), C.hash([press.at, press.t, Date.now(), Math.random()].join(' '))));
  }
  // Ready for a hand: false while new sand is on its way, and for the first breath in the middle. A hand that comes while the path is
  // still being raked hurries it, and walks when it is done.
  function ready() { if (!g || state === 'press') return false; if (state === 'middle') { if (breath < 3) return false; leave(); } return true; }
  over.addEventListener('pointerdown', (e) => {
    if (ringing && air.state !== 'running') air.resume().catch(() => {});
    if (whole) { watch(false); return; }
    if (e.button || !e.isPrimary || !ready()) return;
    try { over.setPointerCapture(e.pointerId); } catch (err) { /* A finger already lifted cannot be held. */ }
    const at = touch(e); if (state === 'bare') { down(at); return; }
    const p = spotOf(s), trace = long(at[0] - p[0], at[1] - p[1]) < 1.3; held = { trace }; aim = trace ? follow(at, s) : null; still = 0; wake();
  });
  over.addEventListener('pointermove', (e) => { const b = over.getBoundingClientRect(); want = [((e.clientX - b.left) / b.width - 0.5) * 2.4, (0.5 - (e.clientY - b.top) / b.height) * 2.4]; if (held && held.trace && e.isPrimary) { aim = follow(touch(e), aim === null ? s : aim); still = min(still, 0.5); wake(); } });
  over.addEventListener('pointerleave', () => { want = [0, 0]; });
  over.addEventListener('pointerup', (e) => { if (e.isPrimary) up(); }); over.addEventListener('pointercancel', up);
  over.addEventListener('contextmenu', (e) => e.preventDefault());
  // A long press on iOS would otherwise select the words nearby.
  over.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  over.addEventListener('keydown', (e) => {
    if (whole) { if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter' || e.key.startsWith('Arrow')) { e.preventDefault(); watch(false); } return; }
    const v = e.key === ' ' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!v || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault(); if (e.repeat || !ready()) return;
    if (state === 'bare') { down([0, 0]); return; } key = v; still = 0; wake();
  });
  const release = () => { key = 0; up(); }; over.addEventListener('keyup', release); over.addEventListener('blur', release);

  $('hum').onclick = () => { if (ear || waits) deafen(); else { set('tell', ''); if (!seen) { over.scrollIntoView({ block: 'center' }); seen = true; wake(); } listen(); } };
  $('watch').onclick = () => { if (g) watch(true); };
  $('bells').onclick = () => { ringing = !ringing; $('bells').classList.toggle('is-on', ringing); if (!ringing) return; air = air || new (window.AudioContext || window.webkitAudioContext)(); air.resume().then(() => bell(ring > 0 ? C.note(g, ring) : C.LOW * 2, 0.085)).catch(() => {}); };
  $('pause').onclick = () => { paused = !paused; $('pause').classList.toggle('is-on', paused); html.classList.toggle('is-still', paused); wake(); };
  // A hand, a link and these three may all ask for other sand; the last one asked is the one that comes.
  const asks = (act) => { if (g && state !== 'press') { set('tell', ''); act(); } };
  $('fresh').onclick = () => asks(() => { if (location.hash) history.replaceState(null, '', location.pathname + location.search); canvas.classList.add('is-away'); anew(); });
  $('today').onclick = () => asks(() => { canvas.classList.add('is-away'); daily(); });
  $('smooth').onclick = () => asks(async () => { over.focus({ preventScroll: true }); if (state === 'bare') return; const mine = ++asking; coming = null; canvas.classList.add('is-away'); await pass(calm() ? 0 : FADE); if (mine !== asking) return; bare(); draw(); canvas.classList.remove('is-away'); settle(); });
  // The link is the labyrinth: nothing about it is stored anywhere.
  $('send').onclick = async () => {
    if (!g || state === 'bare' || state === 'press') { set('tell', 'There is only bare sand. Make one first.'); return; }
    const url = location.origin + '/labyrinth#' + C.name(g);
    if (navigator.share) try { await navigator.share({ title: 'One path, once', text: 'A labyrinth in sand, for you to walk.', url }); return; } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(url); set('tell', 'The link is copied. Whoever opens it walks this same one.'); } catch (e) { set('tell', 'Here is its link: ' + url); }
  };
  $('road').onchange = () => { if (!g) return; g.road = $('road').value; load(g.road); still = 2; tell(); draw(); };

  // ---- The page around it.
  function dress() { const c = getComputedStyle(html); inks = { ink: c.getPropertyValue('--ink').trim(), hat: c.getPropertyValue('--hat').trim() }; night = html.getAttribute('data-theme') === 'dark'; moon = C.moon(new Date()); draw(); }
  let shown = '', resting = 0;
  function fit() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h || w + ' ' + h === shown) { if (!coming) $('stage').classList.remove('is-away'); return; } shown = w + ' ' + h;
    const d = min(2, window.devicePixelRatio || 1), size = (c, most) => { const k = min(d, Math.sqrt(most / (w * h))); c.width = Math.round(w * k); c.height = Math.round(h * k); };
    size(canvas, DOTS); size(over, FINE);
    if (!whole) draw();
    if (coming && !coming.same) lay(coming.g); else if (g) lay(g, true); else open();
  }
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); gl = null; });
  canvas.addEventListener('webglcontextrestored', () => { gl = window.LabyrinthSand(canvas); if (gl && g && !(coming && !coming.same)) lay(g, true); });
  window.addEventListener('hashchange', () => { if (C.named(location.hash.slice(1))) open(); });
  new MutationObserver(dress).observe(html, { attributes: true, attributeFilter: ['data-theme'] });
  new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; if (!seen) deafen(); wake(); }).observe(canvas);
  // Safari runs deferred scripts before the styles are in, when no color can be read yet.
  window.addEventListener('load', dress); dress(); new ResizeObserver(() => { clearTimeout(resting); if (shown) resting = setTimeout(fit, 180); else fit(); }).observe(canvas);

  // For the link card (scripts/render-og-labyrinth.html): one garden, held still, so far along.
  window.Labyrinth = { async show(n, seed, index, along, when, shape) { if (when) { season = when; leaves = window.LabyrinthLeaves(when); } today = false; press = null; await lay(C.garden(n, seed, index, shape)); seen = false; veil = rake = 1; s = along * g.L; for (let i = 0; i < 40; i++) { clock += 0.03; drift += 0.045 / g.L; } tell(); draw(); } };
})();
