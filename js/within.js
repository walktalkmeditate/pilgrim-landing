/* /within: the page around the drawing. The math is in within-core.js, what is on the paper
 * in within-scene.js, the ink in within-gl.js, what can be kept in within-keep.js, the reading
 * of a .pilgrim file in pilgrim-file.js, and the bells in walk-sound.js.
 */
(function () {
  'use strict';
  const C = window.WithinCore, $ = function (id) { return document.getElementById(id); };
  const stage = $('stage'), inkCanvas = $('ink'), hands = $('hands'), pen = hands.getContext('2d'), tell = $('tell'), card = $('card');
  const LAP = 84, TAU = Math.PI * 2, OPENING = 6.5, NEW_ROAD = 4, UNFOLD = 950, WANDER = 24000;
  const HOW = {
    shell: 'Every lap they finish grows smaller, winding in toward the first step.',
    whirlpool: 'The road behind them winds into one eye. The road ahead, still in pencil, comes out of the other.',
    bloom: 'Every walk leaves by the same door and comes home to it. The newest petals are the largest.',
    fern: 'Each walk is one frond. The first ones are at the tip, almost too small to see.',
    ripple: 'Each lap spreads outward like a ring on water, until the road is forgotten and only the circle is left.',
    snow: 'The road leaves the middle six ways at once, and at its stops it leaves again. No two flakes are the same.',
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
    all: 'All nine, one after another, each in an ink of its own. Wherever pilgrims stop,' + small,
    own: 'A walk of your own. Wherever you lingered,' + small,
  };
  const NINE = Object.keys(ABOUT).slice(0, 9);
  const DAY = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }), DATE = new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric' }), MONTH = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' });

  let brush = C && window.WithinBrush && window.WithinBrush(inkCanvas);
  if (!brush) {
    tell.textContent = 'The drawing needs WebGL 2, which this browser does not have or has turned off.';
    document.body.classList.add('is-bare');
    ['dragover', 'drop'].forEach(function (n) { document.addEventListener(n, function (e) { e.preventDefault(); }); });
    return;
  }

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, scene = window.WithinScene(), sheet = { ink: inkCanvas, hands: hands, pen: pen, get brush() { return brush; } };
  let tone = null, last = 0, pull = 0, still = calm, stale = true, inSight = true, fine = 1;
  const pace = { sum: 0, n: 0, was: 0, done: false };
  let line = null, hand = null, hold = null, asking = false, wanted = 0, files = 0, lost = false, rang;
  let mine = null, theirs = null, adding = false, held = null, keeping = 0, wander = 0;

  // ---- paper ----

  function dye() {
    tone = C.tone(scene.road ? scene.road.id : 'shikoku-88', document.documentElement.getAttribute('data-theme') !== 'light');
    brush.wash(tone); stale = true;
  }
  function size() {
    const d = Math.min(2, window.devicePixelRatio || 1) * fine, w = Math.max(1, Math.round(stage.clientWidth * d)), h = Math.max(1, Math.round(stage.clientHeight * d));
    stale = true;
    if (inkCanvas.width === w && inkCanvas.height === h) return;
    [inkCanvas, hands].forEach(function (c) { c.width = w; c.height = h; });
    if (!lost) draw(performance.now()); // a new size is a blank sheet, and it would be seen
  }
  const dots = function () { return inkCanvas.width / Math.max(1, stage.clientWidth); };

  function draw(now) {
    const d = dots();
    if (asking) { pen.clearRect(0, 0, hands.width, hands.height); brush.draw({ width: 1, layers: [] }); drawLine(d); return; }
    if (!scene.road) return;
    window.WithinPaint(sheet, scene, tone, now, d);
    if (held) unfold(now, d); else who();
  }

  // Where the four walkers are, and a bell when the first of them stops.
  function who() {
    const rows = $('who').children, road = scene.road;
    for (let k = 0; k < 4; k++) {
      const w = walker(k), q = w.q, b = rows[k].firstElementChild, i = b.children[0], s = b.children[1], c = tone.css[q.part];
      const where = w.walk.when ? DAY.format(w.walk.when) : road.id === 'all' ? '' : w.walk.parts[q.part][1] || (road.id === 'own' ? 'Pause ' + (q.stop.i + 1) : w.u < 0.5 || road.loop ? 'Going' : 'Home');
      const name = road.id === 'all' ? w.walk.name + ', ' + q.stop.name.replace(/^\d+ /, '') : q.stop.name;
      if (i.textContent !== where) i.textContent = where;
      if (s.textContent !== name) s.textContent = name;
      if (rows[k].dataset.c !== c) { rows[k].dataset.c = c; rows[k].style.setProperty('--c', c); }
      if (!k) { if (q.small && q.stop !== rang && rang !== undefined && !scene.growing) ring(q); rang = q.small ? q.stop : null; }
    }
    const added = road.many.length > 8 && scene.passing(), when = added ? MONTH.format(added.when) : '';
    if ($('when').textContent !== when) $('when').textContent = when;
  }
  function walker(k) {
    const two = scene.road.sides && scene.name === 'whirlpool', at = two ? (k % 2) * 2 : k, n = Math.floor(scene.t + at / 4), walkOf = two ? scene.road.sides[k >> 1] : scene.road.walkOf, walk = walkOf(4 * n - at), u = scene.t + at / 4 - n;
    return { walk: walk, u: u, q: walk.at(u) };
  }
  // Marking a place rings high, talking twice, sitting still low and long, a pause in between. A temple rings its province.
  function ring(q) {
    const S = window.WalkSound; if (!S || !S.on) return;
    if (q.stop.tint === undefined) S.bell(q.part + q.stop.i, true);
    else if (q.stop.tint === 1) { S.bell(2, true); setTimeout(function () { S.bell(3, true); }, 190); } else S.bell([4, 0, 0, 1][q.stop.tint], q.stop.tint !== 0);
  }

  // ---- choosing ----

  function lay(road, grow) {
    letGo(true); scene.lay(road); brush.road(road); dye(); rang = undefined; say(); ask(false);
    $('road').value = road.id; remember();
    if (road.mixed) scene.t = 0.85;
    if (still) scene.ripen(); else if (grow) scene.grow(road.ends ? Math.min(24, 7 + road.many.length * 0.12) : grow);
    $('own').hidden = !mine; $('again').disabled = still || !C.PAPER_FOLDS.includes(scene.name);
    if (!mine) $('years').replaceChildren();
    stale = true;
  }
  const kilometers = function (km) { const miles = mine && mine.unit === 'mi', n = miles ? km * 0.621371 : km, said = n.toLocaleString('en-US', { maximumFractionDigits: n < 10 ? 1 : 0 }); return said + (miles ? said === '1' ? ' mile' : ' miles' : ' km'); };
  // A year in which only the second of two people walked.
  const theirsAlone = function () { const r = scene.road; return !!(mine && theirs && r.ends && !r.sides && r.many[0].whose); };
  function say() {
    const road = scene.road, own = road && mine && road.mixed && road.id === 'own', two = own && road.sides, alone = theirsAlone(), made = own && !alone && mine.made;
    $('how').textContent = own && scene.name === 'fall' ? 'At every stop stands another of ' + (two || made ? 'the' : alone ? 'their' : 'your') + ' walks, and on it another. There is no last one.'
      : own && scene.name === 'snow' ? 'Each walk leaves the middle six ways at once, and makes a flake that is only its own.'
      : two && scene.name === 'whirlpool' ? 'You meet in the middle, where today is. Each of you winds back into an eye of your own, to the first walk you have here.' : HOW[scene.name];
    if (!road) return;
    if (!own) { $('about').textContent = ABOUT[road.id]; return; }
    const they = made || alone ? 'they' : 'you', many = (road.latest ? (alone ? 'the latest ' : 'Your latest ') + road.name : road.name) + ', ' + kilometers(road.km);
    $('about').textContent = two ? 'Two people, ' + road.parts[0].name + ' and ' + road.parts[1].name + '. Each road is in the ink of its season, and each stop in the ink of what was done there.'
      : (made ? 'A made-up year: ' : alone ? 'Theirs alone: ' : '') + many + (road.many.length > 1 ? ', the newest at the rim' : '') + '. Wherever ' + they + ' paused, talked or sat still, ' + they + ' walk it again, small. Each road is in the ink of its season, and each stop in the ink of what ' + they + ' did there.';
  }
  async function get(id) { const r = await fetch('/assets/within/' + id + '.json'); if (!r.ok) throw new Error(r.status); return r.json(); }
  async function load(id, grow) {
    const now = ++wanted; // only the last road asked for is laid down
    tell.textContent = '';
    if (id === 'own') { ask(true); return; }
    try {
      const road = id === 'all' ? C.together((await Promise.all(NINE.map(get))).map(function (d) { return C.road(d); })) : C.road(await get(id));
      if (now === wanted) { mine = theirs = null; lay(road, grow || NEW_ROAD); }
    } catch (e) { console.error(e); if (now !== wanted) return; tell.textContent = 'That road could not be opened. Try once more.'; $('road').value = asking || !scene.road ? '' : scene.road.id; }
  }
  function setFold(name) {
    letGo(true); scene.fold(name);
    document.querySelectorAll('#folds button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.fold === name)); });
    say(); if (still) { scene.settle(); scene.ripen(); }
    $('again').disabled = still || !C.PAPER_FOLDS.includes(name);
    stale = true; remember();
  }
  function remember() { const r = scene.road; if (r) history.replaceState(null, '', location.pathname + location.search + (r.id === 'own' ? '' : '#' + scene.name + '-' + r.id)); }

  // ---- a walk of your own ----

  function ask(v) {
    asking = v; line = null; stale = true;
    stage.classList.toggle('is-drawing', v); stage.classList.remove('has-line'); $('ask').hidden = !v; $('who').hidden = v;
    if (v) { letGo(true); $('about').textContent = 'Draw it on the paper, or open a file. Everything happens in your browser, and nothing is uploaded.'; $('road').value = 'own'; }
  }
  function drawLine(d) {
    if (!line) return;
    pen.strokeStyle = 'rgb(' + tone.line + ')'; pen.lineWidth = 2.4 * d; pen.lineCap = pen.lineJoin = 'round';
    pen.beginPath(); line.forEach(function (p, i) { pen[i ? 'lineTo' : 'moveTo'](p[0] * d, p[1] * d); }); pen.stroke();
  }
  function take(points, linger, sorry) {
    const data = points.length > 1 && C.own(points, linger);
    if (!data) { tell.textContent = sorry; if (asking) ask(true); return false; }
    wanted++; tell.textContent = ''; mine = theirs = null; lay(C.road(data), NEW_ROAD); return true;
  }
  // The walks of one file, or of two, of every year or of one.
  function windUp(year) {
    const of = function (walks) { return C.journal(year ? walks.filter(function (w) { return new Date(w.when).getFullYear() === year; }) : walks); };
    const a = of(mine.walks), b = theirs && of(theirs.walks); mine.year = year || 0;
    const row = $('years'), years = C.years(theirs ? mine.walks.concat(theirs.walks) : mine.walks);
    row.replaceChildren.apply(row, years.length < 2 ? [] : [0].concat(years).map(function (y) { const e = document.createElement('button'); e.type = 'button'; e.textContent = y || 'Everything'; e.setAttribute('aria-pressed', String(y === mine.year)); e.addEventListener('click', function () { windUp(y); }); return e; }));
    if (!a && !b) return;
    if (b) b.many.forEach(function (w) { w.whose = 1; });
    lay(a && b ? C.pair(a, b) : a || b, true);
  }

  // Opened and read right here. This script asks the network for our own roads and our own made-up year, and nothing else.
  // It answers whether the file is now on the paper.
  async function openFile(file, made) {
    if (!file) return false;
    // It takes the paper only once it has been read, and not from a road or a file chosen since.
    const at = wanted, now = ++files, late = function () { return at !== wanted || now !== files; }, second = adding && !!mine && !made;
    adding = false; tell.textContent = made ? '' : 'Opening it here, in your browser.';
    try {
      if ((await file.slice(0, 2).text()) !== 'PK') {
        if (late()) return false;
        if (second) { tell.textContent = 'To walk with someone, open the .pilgrim file from their app. Yours is still here.'; return false; }
        const points = C.gpx(await file.text()); if (late()) return false;
        return take(points, { near: 0.03, ms: 120000 }, 'That is not a .pilgrim or .gpx file, or there is no walk in it.');
      }
      if (!window.DecompressionStream) { tell.textContent = 'This browser is too old to open a .pilgrim file. A newer one can.'; return false; }
      const found = await window.PilgrimFile.open(file);
      if (late()) return false;
      if (!C.journal(found.walks)) throw new Error('no walks');
      wanted++; tell.textContent = '';
      if (second) { theirs = found; if (scene.name !== 'whirlpool') setFold('whirlpool'); scene.settle(); } else { mine = found; mine.made = !!made; theirs = null; if (!C.PAPER_FOLDS.includes(scene.name)) { setFold('shell'); scene.settle(); } }
      windUp();
      if (innerWidth <= 900) window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
      return true;
    } catch (e) {
      if (late()) return false;
      tell.textContent = e.message === 'no walks' ? 'There are no walks in that file yet.' : 'That file could not be read. Is it the .pilgrim file from the app?';
      return false;
    }
  }
  async function openTwo(list) { if (await openFile(list[0]) && mine && list[1]) { adding = true; await openFile(list[1]); } }
  async function madeUp() {
    const at = wanted, now = files, late = function () { return at !== wanted || now !== files; }; // something else may be chosen while it comes
    tell.textContent = 'Opening a made-up year.';
    try {
      const r = await fetch('/assets/within/a-year.pilgrim'); if (!r.ok) throw new Error(r.status);
      const year = await r.blob(); if (!late()) await openFile(year, true);
    } catch (e) { console.error(e); if (!late()) tell.textContent = 'The year could not be opened. Try once more.'; }
  }

  // ---- touching a place ----

  const times = function (n) { return n === 1 ? 'once' : n === 2 ? 'twice' : (['three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][n - 3] || n) + ' times'; };
  const list = function (a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; };
  function words(hit) {
    const w = hit.walk, s = hit.stop, road = scene.road;
    if (w.tally) {
      const you = w.whose ? 'They' : mine && mine.made ? 'They' : 'You', did = [];
      if (w.tally.talked) did.push('talked ' + times(w.tally.talked)); if (w.tally.sat) did.push('sat still ' + times(w.tally.sat)); if (w.tally.paused) did.push('paused ' + times(w.tally.paused));
      const marks = Array.from(new Set(w.marks));
      return { name: DATE.format(w.when), said: kilometers(w.km) + '.' + (did.length ? ' ' + you + ' ' + list(did) + '.' : '') + (marks.length ? ' ' + you + ' marked ' + list(marks) + '.' : '') };
    }
    if (road.id === 'own') return { name: 'Pause ' + (s.i + 1), said: 'Where you lingered.' };
    const part = w.data.parts ? w.data.parts.reduce(function (a, p) { return s.at >= p[0] ? p[1] : a; }, '') : '', gone = Math.round((w.loop ? s.at : Math.min(s.at, 1 - s.at) * 2) * w.km);
    return { name: s.name, ja: s.ja, said: (part || w.name) + ', ' + (gone ? gone.toLocaleString('en-US') + ' km from the first step.' : 'where it begins.') + (s.note ? ' ' + s.note : ''), ask: s.ask };
  }
  function touch(hit, byKey) {
    if (!hit || asking) return;
    const say_ = words(hit); scene.settle();
    held = { hit: hit, since: null, back: false, from: null };
    $('card-name').textContent = say_.name; $('card-ja').textContent = say_.ja || ''; $('card-said').textContent = say_.said; $('card-ask').textContent = say_.ask || '';
    $('card-fall').hidden = !!hit.walk.tally; card.hidden = false; stage.classList.add('is-held'); stale = true;
    if (window.WalkSound && window.WalkSound.on) ring({ part: 0, stop: hit.stop });
    if (byKey) $('card-back').focus();
  }
  function letGo(now) {
    if (!held) return;
    stage.classList.remove('is-held'); card.hidden = true; stale = true;
    if (now || calm) held = null; else { held.back = true; held.since = null; }
  }
  // The walk lifts out of the pattern and lies down as it was, north up.
  function unfold(now, d) {
    if (held.since === null) held.since = now;
    const h = held, w = hands.width, H = hands.height, raw = calm ? 1 : Math.min(1, (now - h.since) / (h.back ? UNFOLD * 0.7 : UNFOLD)), s = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2, e = h.back ? 1 - s : s;
    const walk = h.hit.walk, N = 420, end = walk.loop ? 1 : 0.5, fold = function (i) { return i / N * end; };
    if (!h.from) {
      h.from = []; h.flat = [];
      for (let i = 0; i <= N; i++) { h.flat.push(walk.north(walk.on(fold(i)))); h.from.push(h.hit.where(fold(i))); }
      const side = function (i, most) { return h.flat.reduce(function (a, p) { return Math[most](a, p[i]); }, h.flat[0][i]); }; h.box = [side(0, 'min'), side(1, 'min'), side(0, 'max'), side(1, 'max')];
    }
    // On a phone the sheet is still growing taller as it opens.
    if (!h.back && (h.tall !== H || h.wide !== w)) {
      const b = h.box, room = card.offsetHeight * d + 26 * d, k = Math.min(w * 0.74 / (b[2] - b[0] || 1), Math.max(60 * d, H - room - 84 * d) / (b[3] - b[1] || 1)), up = room / 2 - 14 * d; h.tall = H; h.wide = w;
      h.at = function (p) { return [(p[0] - (b[0] + b[2]) / 2) * k, (p[1] - (b[1] + b[3]) / 2) * k + up]; }; h.to = h.flat.map(h.at);
    }
    const xy = function (a, b) { return [w / 2 + a[0] + (b[0] - a[0]) * e, H / 2 - a[1] - (b[1] - a[1]) * e]; }, part = walk.at(0.0001).part;
    pen.clearRect(0, 0, w, H); pen.lineCap = pen.lineJoin = 'round'; pen.lineWidth = (1.4 + 1.1 * e) * d;
    pen.beginPath(); for (let i = 0; i <= N; i++) { const p = xy(h.from[i], h.to[i]); if (i && walk.data.parts && i % 6 === 0) { pen.strokeStyle = tone.css[walk.partOf(fold(i))]; pen.lineTo(p[0], p[1]); pen.stroke(); pen.beginPath(); } pen[i && !(walk.data.parts && i % 6 === 0) ? 'lineTo' : 'moveTo'](p[0], p[1]); }
    pen.strokeStyle = tone.css[part]; pen.stroke();
    walk.stops.forEach(function (stop) {
      if (stop.at > end) return;
      const here = stop === h.hit.stop || (!walk.loop && Math.abs(1 - stop.at - h.hit.stop.at) < 1e-6), p = xy(h.hit.where(stop.at), h.at(walk.north(walk.on(stop.at))));
      pen.fillStyle = stop.tint === undefined ? 'rgba(' + tone.line + ',' + 0.75 * e + ')' : tone.css[stop.tint]; pen.beginPath(); pen.arc(p[0], p[1], (stop.tint === undefined ? 1.7 : 4) * d, 0, TAU); pen.fill();
      if (here && !walk.tally) { pen.strokeStyle = 'rgb(' + tone.seal.map(function (v) { return Math.round(v * 255); }) + ')'; pen.lineWidth = 1.6 * d; pen.beginPath(); pen.arc(p[0], p[1], (9 - 3 * e) * d, 0, TAU); pen.stroke(); }
    });
    const o = xy(h.from[0], h.to[0]); pen.fillStyle = 'rgb(' + tone.seal.map(function (v) { return Math.round(v * 255); }) + ')'; pen.beginPath(); pen.arc(o[0], o[1], 3 * d, 0, TAU); pen.fill();
    if (raw >= 1) { if (h.back) { held = null; stale = true; } } else stale = true;
  }
  function touchWalker(k) {
    const w = walker(k), d = dots(); if (held) letGo(true);
    let hit = null; const L = scene.layers(inkCanvas.width, inkCanvas.height, performance.now())[scene.road.sides && scene.name === 'whirlpool' ? k >> 1 : 0];
    if (L && L.P) { const at = scene.road.sides && scene.name === 'whirlpool' ? (k % 2) * 2 : k, n = Math.floor(scene.t + at / 4), rel = n - at / 4 - scene.t, face = C.facing(L.P, 4 * n - at); hit = { where: function (f) { const z = C.put(L.P, w.walk.on(f), Math.max(0, -(rel + w.walk.clock(f))), face, f, w.walk.round); return [z[0] * L.unit + L.mid[0], z[1] * L.unit + L.mid[1]]; } }; } else hit = { where: function () { return [0, 0]; } };
    touch(Object.assign(hit, { walk: w.walk, stop: w.q.stop, f: w.q.f }), true); return d;
  }

  // ---- hands on the paper ----

  const push = function (v) { pull = Math.max(-0.6, Math.min(0.6, pull + v)); stale = true; };
  let went = 0, down = 0;
  stage.addEventListener('pointerdown', function (e) {
    if (e.button || hand !== null || e.target.closest('#card')) return;
    hand = e.pointerId; stage.setPointerCapture(hand); went = 0; down = e.timeStamp;
    if (asking) { line = [[e.offsetX, e.offsetY, e.timeStamp]]; stage.classList.add('has-line'); stale = true; } else hold = [e.clientX, e.clientY];
  });
  stage.addEventListener('pointermove', function (e) {
    if (e.pointerId !== hand) return;
    if (asking && line) { const b = stage.getBoundingClientRect(); line.push([e.clientX - b.left, e.clientY - b.top, e.timeStamp]); stale = true; return; }
    if (hold) { went += Math.hypot(e.clientX - hold[0], e.clientY - hold[1]); if (!held) push((e.clientX - hold[0]) * 0.0014); hold = [e.clientX, e.clientY]; }
  });
  stage.addEventListener('pointerup', function (e) {
    if (e.pointerId !== hand) return;
    hand = null; const tapped = hold && went < 8 && e.timeStamp - down < 600; hold = null;
    if (tapped && !asking) {
      if (held) { letGo(); return; }
      const b = stage.getBoundingClientRect(), d = dots();
      touch(scene.near((e.clientX - b.left - b.width / 2) * d, -(e.clientY - b.top - b.height / 2) * d, (e.pointerType === 'mouse' ? 18 : 30) * d));
      return;
    }
    if (!asking || !line) return;
    line.push([line[line.length - 1][0], line[line.length - 1][1], e.timeStamp]);
    // Up on the page is up on the map.
    take(line.map(function (p) { return [p[0], -p[1], p[2]]; }), { near: 9, ms: 320 }, 'A little longer. One line, any way you like.');
  });
  stage.addEventListener('pointercancel', function (e) { if (e.pointerId !== hand) return; hand = hold = null; if (asking) ask(true); });
  stage.addEventListener('wheel', function (e) { if (asking || held || e.ctrlKey || (innerWidth <= 900 && !wander)) return; e.preventDefault(); push(-(e.deltaY + e.deltaX) * 0.0003); }, { passive: false });
  stage.addEventListener('keydown', function (e) {
    if (e.target !== stage) return;
    const v = e.key === 'ArrowLeft' ? -0.08 : e.key === 'ArrowRight' ? 0.08 : 0;
    if (v) { push(v); e.preventDefault(); } else if (e.key === 'Enter' && !wander) { e.preventDefault(); if (held) letGo(); else touchWalker(0); }
  });
  $('who').addEventListener('click', function (e) { const b = e.target.closest('button'); if (b) touchWalker([].indexOf.call($('who').children, b.parentElement)); });
  const foldBack = function () { letGo(); stage.focus({ preventScroll: true }); };
  $('card-back').addEventListener('click', foldBack);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && held && !held.back) foldBack(); });
  $('card-fall').addEventListener('click', function () { const h = held.hit, w = scene.road.many.indexOf(h.walk); letGo(true); setFold('fall'); scene.fallBy([h.stop.i], 0, 0, w); });

  // A file can be let go anywhere on the page, and the browser never leaves for it.
  const carries = function (e) { return e.dataTransfer && [].indexOf.call(e.dataTransfer.types, 'Files') !== -1; };
  document.addEventListener('dragover', function (e) { if (!carries(e)) return; e.preventDefault(); document.body.classList.add('is-over'); });
  document.addEventListener('dragleave', function (e) { if (!e.relatedTarget) document.body.classList.remove('is-over'); });
  document.addEventListener('drop', function (e) { document.body.classList.remove('is-over'); if (!carries(e)) return; e.preventDefault(); stroll(false); openTwo(e.dataTransfer.files); });

  $('folds').addEventListener('click', function (e) { const b = e.target.closest('button'); if (b) setFold(b.dataset.fold); });
  $('road').addEventListener('change', function (e) { load(e.target.value); });
  $('redraw').addEventListener('click', function () { load('own'); });
  $('file').addEventListener('change', function (e) { adding = false; openTwo([e.target.files[0], e.target.files[1]]); e.target.value = ''; });
  $('file-two').addEventListener('change', function (e) { adding = true; openFile(e.target.files[0]); e.target.value = ''; });
  $('made').addEventListener('click', madeUp);
  $('again').addEventListener('click', function () { if (mine) windUp(mine.year); else lay(scene.road, OPENING); });
  function pause(v) { still = v; $('still').classList.toggle('is-on', v); $('still').setAttribute('aria-label', v ? 'Walk on' : 'Pause'); if (v) scene.settle(); $('again').disabled = v || !C.PAPER_FOLDS.includes(scene.name); stale = true; }
  $('still').addEventListener('click', function () { pause(!still); });
  $('sound').addEventListener('click', function () { const on = window.WalkSound.toggle(); this.classList.toggle('is-on', on); this.setAttribute('aria-pressed', String(on)); });

  // ---- keeping ----

  // What is written under it. Never how many, or how far.
  function title() {
    const r = scene.road; if (!mine) return r.id === 'own' ? 'A walk' : r.name;
    const y = C.years(r.many.map(function (w) { return { when: w.when }; })); return (r.sides ? 'Two people, ' : mine.made && !theirsAlone() ? 'A made-up year, ' : '') + (y.length > 1 ? y[y.length - 1] + ' to ' + y[0] : y[0]);
  }
  async function keep(what) {
    if (!scene.road || asking) return;
    if (keeping) { keeping = 0; return; }
    const now = keeping = Date.now(), K = window.WithinKeep, name = 'the-walk-inside-the-walk', film = document.querySelector('[data-keep=moving]'), word = film.lastChild, was = word.nodeValue; letGo(true);
    try {
      if (what === 'moving') {
        tell.textContent = 'Drawing it here. Press again to stop.'; film.setAttribute('aria-label', 'Stop the film'); film.classList.add('is-on');
        const made = await K.moving(scene, tone, title(), function (e) { const p = Math.round(e * 100) + '%'; if (word.nodeValue !== p) word.nodeValue = p; }, function () { return keeping !== now; });
        if (!made) { tell.textContent = keeping === now ? 'This device could not make a film.' : ''; return; }
        await K.give(made.blob, name + '.' + made.ext); tell.textContent = '';
      } else if (what === 'print') {
        tell.textContent = 'Drawing it large, here on your device.'; await new Promise(function (r) { setTimeout(r, 60); });
        const p = await K.print(scene, tone, title()); if (!p) throw new Error('no print');
        await K.give(p.blob, name + '-print.png'); tell.textContent = p.width >= 4800 ? 'It is 16 by 20 inches, ready to print.' : 'It is as large as this device can draw, good to ' + Math.floor(p.width / 300) + ' by ' + Math.floor(p.width / 240) + ' inches. A computer can make it larger.';
      } else { const b = await K.picture(scene, tone, title()); if (!b) throw new Error('no picture'); await K.give(b, name + '.png'); tell.textContent = ''; }
    } catch (e) { console.error(e); tell.textContent = 'It could not be saved. Try once more.'; } finally { if (keeping === now) keeping = 0; if (what === 'moving') { word.nodeValue = was; film.setAttribute('aria-label', 'Keep a film'); film.classList.remove('is-on'); } stale = true; }
  }
  document.querySelectorAll('[data-keep]').forEach(function (b) { b.addEventListener('click', function () { keep(b.dataset.keep); }); });
  document.querySelector('[data-keep=moving]').hidden = !window.WithinKeep.canMove();

  // ---- left to itself, it wanders ----

  let awake = null, roaming = 0; // roaming: the road it asked for itself, which is not wanted once it has stopped
  function stroll(on) {
    if (on === !!wander) return;
    document.body.classList.toggle('is-wandering', on); clearInterval(wander); wander = 0;
    if (!on) { if (document.fullscreenElement) document.exitFullscreen().catch(function () {}); if (awake) awake.release().catch(function () {}); awake = null; if (roaming === wanted) wanted++; $('where').textContent = ''; $('wander').focus({ preventScroll: true }); size(); return; }
    letGo(true); if (asking) load('shikoku-88'); if (still) pause(false);
    if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(function () {});
    if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function (l) { if (wander) awake = l; else l.release(); }).catch(function () {});
    const name = function () { const r = scene.road; $('where').textContent = mine ? title() : r ? r.name : ''; }; name();
    let turns = 0; stage.focus({ preventScroll: true });
    wander = setInterval(function () {
      const others = C.FOLDS.filter(function (f) { return f !== scene.name; });
      if (++turns % 3 || mine || !scene.road || scene.road.id === 'own') { setFold(others[Math.floor(Math.random() * others.length)]); return; }
      const roads = NINE.concat('all').filter(function (r) { return r !== scene.road.id; }); stage.classList.add('is-changing');
      setTimeout(async function () { if (!wander) { stage.classList.remove('is-changing'); return; } const coming = load(roads[Math.floor(Math.random() * roads.length)], OPENING); roaming = wanted; await coming; if (wander) name(); stage.classList.remove('is-changing'); }, 900);
    }, WANDER);
    size();
  }
  $('wander').addEventListener('click', function () { stroll(true); });
  ['keydown', 'pointerup'].forEach(function (n) { document.addEventListener(n, function (e) { if (!wander || (n === 'keydown' && /^(Arrow|Shift|Control|Alt|Meta)/.test(e.key))) return; if (n === 'pointerup' && went >= 8) return; e.stopPropagation(); if (e.key === 'Enter' || e.key === ' ') e.preventDefault(); hand = hold = null; stroll(false); }, true); });
  document.addEventListener('fullscreenchange', function () { if (!document.fullscreenElement && wander && document.fullscreenEnabled) stroll(false); });

  // A phone may take the graphics back while the page is away. The road is still here, so it is laid down again.
  inkCanvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); lost = true; });
  inkCanvas.addEventListener('webglcontextrestored', function () { lost = false; brush = window.WithinBrush(inkCanvas); if (scene.road) brush.road(scene.road); dye(); });

  // ---- time ----

  // A slow machine is given coarser paper, twice at most. If that does not help, the paper was never what held it
  // (a phone saving its battery shows 30 frames a second however little there is to draw), and it gets the fine one back.
  function keepPace(gone) {
    if (pace.done || keeping || gone > 0.2) return;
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
    const by = asking || held ? 0 : dt * ((still ? 0 : 1 / LAP) + pull);
    if (Math.abs(pull) < 0.0005) pull = 0; else pull *= Math.exp(-dt * 4);
    if (!by && !stale && !scene.busy) return;
    if (scene.road && !asking && !held) scene.tick(now, by);
    stale = false; draw(now); keepPace(gone);
  }

  const asked = (location.hash.slice(1).match(/^([a-z]+)-(.+)$/) || []).slice(1);
  if (C.FOLDS.includes(asked[0])) setFold(asked[0]);
  dye(); size(); pause(still); $('wander').hidden = calm; say();
  new ResizeObserver(size).observe(stage);
  new IntersectionObserver(function (e) { inSight = e[e.length - 1].isIntersecting; stale = true; }).observe(stage);
  load(ABOUT[asked[1]] && asked[1] !== 'own' ? asked[1] : 'shikoku-88', OPENING);
  requestAnimationFrame(step);
  window.Within = { scene: scene, fold: setFold, load: load, take: take, open: openFile, add: function (f) { adding = true; return openFile(f); }, touch: touchWalker, year: windUp, wander: stroll,
    at: function (t) { scene.settle(); scene.t = t; scene.first = undefined; draw(performance.now()); }, get road() { return scene.road; }, get size() { return [inkCanvas.width, inkCanvas.height, fine]; }, get gl() { return brush.gl; } };
})();
