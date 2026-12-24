/* The moon we all walked: which moon a night belongs to, and what its walks put in the
 * painting. DOM-free, so js/moon-core.test.js runs it under node and js/moon-worker.js
 * runs it beside the brush.
 */
(function (root) {
  'use strict';
  var DAY = 864e5, RAD = Math.PI / 180;
  var NAMES = ['Wolf', 'Snow', 'Worm', 'Pink', 'Flower', 'Strawberry', 'Buck', 'Sturgeon', 'Harvest', "Hunter's", 'Beaver', 'Cold'];

  // The k-th new moon since January 2000 and the full moon after it (Meeus, Astronomical Algorithms, ch. 49, largest terms), within minutes.
  function phase(k, c) {
    var T = k / 1236.85, s = function (d) { return Math.sin(d * RAD); }, E = 1 - 0.002516 * T;
    var M = 2.5534 + 29.1053567 * k, m = 201.5643 + 385.81693528 * k, F = 160.7108 + 390.67050284 * k, O = 124.7746 - 1.56375588 * k;
    var jde = 2451550.09766 + 29.530588861 * k + 0.00015437 * T * T
      + c[0] * s(m) + c[1] * E * s(M) + c[2] * s(2 * m) + c[3] * s(2 * F) + c[4] * E * s(m - M)
      + c[5] * E * s(m + M) + c[6] * E * E * s(2 * M) - 0.00111 * s(m - 2 * F) - 0.00057 * s(m + 2 * F)
      + 0.00056 * E * s(2 * m + M) - 0.00042 * s(3 * m) + 0.00042 * E * s(M + 2 * F) + 0.00038 * E * s(M - 2 * F) - 0.00017 * s(O);
    return (jde - 2440587.5) * DAY - 69e3;
  }
  function newMoon(k) { return phase(k, [-0.4072, 0.17241, 0.01608, 0.01039, 0.00739, -0.00514, 0.00208]); }
  function fullMoon(k) { return phase(k + 0.5, [-0.40614, 0.17302, 0.01614, 0.01043, 0.00734, -0.00515, 0.00209]); }
  /* The night of lanterns. Everyone has the one night of their own, six to six, whose midnight is nearest the full
   * moon: 'soon' during the day before it, 'open' while it lasts. `offset` is Date's getTimezoneOffset, in minutes. */
  function lanternNight(moon, now, offset) {
    var off = offset * 6e4, midnight = Math.round((fullMoon(moon.k) - off) / DAY) * DAY + off, h = (now - midnight) / 36e5;
    return h >= -6 && h < 6 ? 'open' : h >= -18 && h < -6 ? 'soon' : null;
  }
  // The moon a moment falls under: from its new moon to the next one.
  function moonAt(time) {
    var k = Math.floor((time - Date.UTC(2000, 0, 6, 18, 14)) / (29.530588861 * DAY)) - 1;
    while (newMoon(k + 1) <= time) k++;
    var start = newMoon(k), end = newMoon(k + 1), full = new Date((start + end) / 2);
    return {
      k: k, start: start, end: end, name: NAMES[full.getUTCMonth()] + ' Moon', year: full.getUTCFullYear(), month: full.getUTCMonth(),
      doy: Math.round((Date.UTC(full.getUTCFullYear(), full.getUTCMonth(), full.getUTCDate()) - Date.UTC(full.getUTCFullYear(), 0, 0)) / DAY),
    };
  }
  // A note is written at 03:00 UTC, about the walks before it.
  function timeOf(note) { return Date.parse(note.date + 'T03:00:00Z'); }
  function notesOf(notes, moon) {
    return notes.filter(function (n) { var t = timeOf(n); return t > moon.start && t <= moon.end; });
  }
  function totals(notes) {
    return notes.reduce(function (a, n) { return { walks: a.walks + n.walks, km: a.km + n.km, meditation: a.meditation + n.meditation, talk: a.talk + n.talk }; }, { walks: 0, km: 0, meditation: 0, talk: 0 });
  }

  function nightOf(moon, now) {
    var of = Math.ceil((moon.end - moon.start) / DAY);
    return { night: Math.max(1, Math.min(of, Math.floor((now - moon.start) / DAY) + 1)), of: of };
  }
  // Tonight's moon, then every earlier one that someone walked.
  function moonsOf(notes, now, kept) {
    function own(m) { m.lanterns = ((kept && kept[m.k]) || []).map(function (l) { return [l[0] / 100, l[1] / 100]; }); return m; }
    var tonight = moonAt(now), list = [{ moon: tonight, notes: notesOf(notes, tonight) }], seen = {};
    seen[tonight.k] = true;
    notes.slice().reverse().forEach(function (n) {
      var m = moonAt(timeOf(n) - 1);
      if (!seen[m.k]) { seen[m.k] = true; list.push({ moon: m, notes: notesOf(notes, m) }); }
    });
    list.forEach(function (it) { own(it.moon); });
    return list.sort(function (a, b) { return b.moon.k - a.moon.k; });
  }
  // The moments worth watching: the empty sky, a few nights in between, and how it is now.
  function stages(moon, notes, now) {
    var last = Math.min(now, moon.end), steps = Math.min(7, notes.length), out = [];
    if (!steps) return [{ notes: [], now: last }];
    out.push({ notes: [], now: Math.min(timeOf(notes[0]) - DAY / 2, moon.start + DAY) });
    for (var i = 1; i < steps; i++) { var n = Math.round((i / steps) * notes.length); out.push({ notes: notes.slice(0, n), now: timeOf(notes[n - 1]) }); }
    return out.concat([{ notes: notes, now: last }]);
  }

  function count(n, one) { return n.toLocaleString('en-US') + ' ' + one + (n === 1 ? '' : 's'); }
  // What the walks became, one sentence each, and nothing about what is not in the picture.
  function said(moon, notes, now, distance) {
    var p = plan(moon, notes, now), s = p.sum, out = [];
    if (!notes.length) return out;
    out.push((distance ? distance(s.km) : s.km.toLocaleString('en-US') + ' km') + ' of road raised the hills.');
    out.push(count(s.walks, 'walk') + ' planted the pines.');
    if (s.meditation) out.push(count(s.meditation, 'minute') + ' of sitting still filled the ' + p.water.kind + '.');
    if (p.flocks.length) out.push(count(s.talk, 'minute') + ' of talking became the birds.');
    if (p.lanterns.length) out.push('A few lanterns from its full night stayed on the water.');
    return out;
  }
  function describe(moon, notes, now) {
    var p = plan(moon, notes, now), has = ['the moon'];
    if (p.hills.length) has.push('hills');
    if (p.groves.length) has.push('pines');
    if (p.water) has.push('a ' + p.water.kind);
    if (p.flocks.length) has.push('birds');
    if (p.lanterns.length) has.push('lanterns on the water');
    if (p.walker !== null) has.push('a walker in a red hat');
    return 'An ink painting of the ' + moon.name + ': ' + (has.length > 1 ? has.slice(0, -1).join(', ') + ' and ' + has[has.length - 1] : has[0]) + '.';
  }

  function rng(s) {
    return function () { s = (s + 0x6d2b79f5) | 0; var t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  // More of a thing always shows, and no flood of it can fill the page.
  function some(n, much) { return 1 - Math.exp(-Math.max(0, n) / much); }

  /* Where everything stands. Each note has places of its own that depend only on which moon it
   * is and which note, so a new one adds to the picture and moves nothing that is already there. */
  // A hill is [middle, how far below the row, half width, height]; a shore is where a grove stands.
  var VALLEY = [[150, 1130], [850, 1105], [330, 1062], [690, 1052], [70, 1265], [930, 1240], [500, 1040], [185, 1310], [815, 1300], [40, 1120], [965, 1150], [610, 1075], [420, 1095], [90, 1345], [915, 1340]];
  var LANDS = [
    { name: 'valley', moon: [0.3, 0.15, 0.088], water: 'lake', at: [470, 1215, 230, 640, 0.3], shores: VALLEY, rows: [
      { base: 700, tone: 0.3, hills: [[270, 0, 330, 210], [720, 14, 340, 220], [90, 28, 300, 190], [910, 42, 320, 200]] },
      { base: 850, tone: 0.55, hills: [[270, 0, 330, 330], [720, 24, 350, 330], [90, 48, 300, 320], [910, 72, 330, 340]] },
      { base: 1010, tone: 0.8, hills: [[40, 0, 280, 270], [960, 26, 290, 280], [190, 52, 260, 220], [830, 78, 260, 230]] }] },
    { name: 'river', moon: [0.72, 0.13, 0.07], water: 'river', at: [520, 820, 14, 150, 0], rows: [
      { base: 640, tone: 0.3, hills: [[500, 0, 420, 190], [180, 20, 330, 230], [840, 30, 340, 250], [620, 50, 260, 130]] },
      { base: 860, tone: 0.55, hills: [[110, 0, 380, 400], [930, 30, 360, 360], [300, 90, 250, 170], [760, 110, 240, 160]] },
      { base: 1120, tone: 0.8, hills: [[960, 0, 330, 270], [20, 40, 330, 260], [930, 130, 260, 150], [90, 150, 260, 140]] }],
      shores: [[250, 1010], [770, 1030], [180, 1120], [850, 1150], [320, 1180], [120, 1290], [880, 1290], [390, 1060], [660, 950], [230, 1330], [760, 1330], [60, 1200], [945, 1210], [340, 940], [840, 960]] },
    { name: 'islands', moon: [0.5, 0.17, 0.1], water: 'sea', at: [500, 1110, 420, 1250, 0.42], rows: [
      { base: 760, tone: 0.32, hills: [[200, 0, 240, 170], [800, 10, 260, 210], [520, 14, 200, 120], [960, 20, 180, 130]] },
      { base: 900, tone: 0.6, hills: [[660, 0, 210, 260], [240, 16, 200, 190], [880, 34, 170, 150], [450, 50, 130, 90]] },
      { base: 1080, tone: 0.85, hills: [[170, 0, 190, 230], [860, 40, 180, 190], [370, 96, 120, 80], [640, 120, 110, 70]] }],
      shores: [[480, 985], [740, 1010], [300, 1100], [900, 1130], [560, 1130], [120, 1190], [720, 1210], [420, 1260], [930, 1270], [220, 1300], [620, 1310], [60, 1070], [820, 1330], [350, 1000], [960, 1010]] },
    { name: 'peak', moon: [0.24, 0.12, 0.066], water: 'lake', at: [610, 1250, 190, 480, 0.26], rows: [
      { base: 800, tone: 0.3, hills: [[880, 0, 330, 200], [120, 12, 320, 190], [330, 26, 280, 150], [700, 36, 260, 160]] },
      { base: 1010, tone: 0.72, hills: [[540, 0, 560, 680], [250, 40, 300, 260], [840, 50, 300, 280], [60, 60, 260, 230]] },
      { base: 1110, tone: 0.9, hills: [[960, 0, 260, 180], [30, 20, 280, 190], [340, 40, 220, 100], [740, 46, 210, 90]] }],
      shores: [[330, 1190], [880, 1180], [200, 1250], [470, 1160], [960, 1250], [120, 1180], [700, 1150], [270, 1330], [900, 1330], [60, 1300], [580, 1140], [800, 1160], [400, 1280], [160, 1360], [960, 1350]] },
    { name: 'plain', moon: [0.6, 0.25, 0.17], water: 'lake', at: [520, 1200, 300, 720, 0.2], shores: VALLEY.map(function (g) { return [g[0], g[1] + 20]; }), rows: [
      { base: 860, tone: 0.28, hills: [[250, 0, 480, 110], [780, 8, 460, 120], [520, 16, 420, 80], [60, 22, 380, 100]] },
      { base: 930, tone: 0.5, hills: [[860, 0, 440, 150], [140, 14, 430, 140], [480, 30, 360, 80], [960, 40, 300, 120]] },
      { base: 1030, tone: 0.8, hills: [[60, 0, 360, 150], [950, 20, 350, 150], [300, 34, 260, 70], [730, 40, 250, 70]] }] },
  ];
  function plan(moon, notes, now) {
    var land = LANDS[((moon.k % LANDS.length) + LANDS.length) % LANDS.length];
    var r = rng(moon.k * 7919 + 13), flip = r() < 0.5, side = function (x) { return flip ? 1000 - x : x; };
    var age = Math.max(0, Math.min(1, (now - moon.start) / (moon.end - moon.start))), sum = totals(notes);
    var hills = [], groves = [], flocks = [], slots = [], W = land.at;
    // Lanterns need water to stand on, whether anyone sat still that month or not. The page sets moon.lit on their night.
    var kept = now > fullMoon(moon.k) ? moon.lanterns || [] : [], lit = moon.lit || kept.length > 0;
    land.rows.forEach(function (row) {
      row.hills.forEach(function (h, i) {
        slots.push({ cx: side(h[0] + (r() - 0.5) * 90), base: row.base + h[1], w: h[2] * (0.9 + r() * 0.2), h: h[3] * (0.85 + r() * 0.3), tone: row.tone + i * 0.03, seed: (moon.k % 97) + slots.length * 5.83 });
      });
    });
    var birds = land.shores.map(function () { return { x: 0.14 + r() * 0.72, y: 330 + r() * 230, seed: Math.floor(r() * 1e6) }; });
    notes.forEach(function (n, i) {
      var h = slots[i % slots.length], again = Math.floor(i / slots.length), g = land.shores[i % land.shores.length], b = birds[i % birds.length];
      hills.push({ cx: h.cx + again * 130 * (h.cx > 500 ? -1 : 1), base: h.base + again * 9, w: h.w, h: h.h * (0.34 + 0.86 * some(n.km, 11)), tone: h.tone, seed: h.seed + again * 3.1 });
      if (n.walks > 0) groves.push({ x: side(g[0]) + again * 40, y: Math.min(1365, g[1] + again * 12), n: Math.min(9, n.walks), seed: moon.k * 31 + i });
      if (n.talk > 2) flocks.push({ x: b.x, y: b.y, mins: 5 + 40 * some(n.talk, 30), seed: b.seed });
    });
    return {
      age: age, sum: sum, land: land.name, hills: hills, groves: groves, flocks: flocks, flip: flip,
      moon: { x: flip ? 1 - land.moon[0] : land.moon[0], y: land.moon[1], r: land.moon[2] },
      sky: some(notes.length, 3.2), sun: -7 + r() * 15, glow: Math.floor(r() * 5),
      water: sum.meditation || lit ? { kind: land.water, x: side(W[0]), y: W[1], wide: W[2] + W[3] * Math.max(lit ? 0.45 : 0, some(sum.meditation, 38)), tilt: W[4], seed: moon.k } : null,
      lanterns: kept,
      walker: notes.length ? 120 + 760 * age : null,
      // A moon that is over is finished, so it is sealed, in the corner of the sky the moon is not in.
      sealed: age === 1 && notes.length > 0, seal: { x: (flip ? 1 - land.moon[0] : land.moon[0]) < 0.5 ? 834 : 56, y: 60, wide: 110 },
    };
  }

  /* Where a lantern floats. It is kept as a place on the water from -1 to 1 each way, so it stays on it when the water
   * grows. at(u, v) gives that place in the painting and how large things are there; from(x, y) is the nearest one. */
  function afloat(water) {
    function hold(n) { return Math.max(-1, Math.min(1, n)); }
    function big(y) { return 0.62 + 0.5 * Math.max(0, Math.min(1, (y - 1000) / 400)); }
    if (water.kind === 'river') {
      var a = rng(water.seed)() * 6, y0 = water.y;
      var way = function (v) { var t = 0.56 + 0.22 * v; return { x: water.x + Math.sin(t * 7.5 + a) * (30 + 130 * t) * (1 - 0.35 * t), y: y0 + t * (1540 - y0), w: (3 + (water.wide - 3) * Math.pow(t, 1.6)) * 0.62 }; };
      return {
        at: function (u, v) { var p = way(v); return { x: p.x + u * p.w, y: p.y, s: big(p.y) }; },
        from: function (x, y) { var v = hold(((y - y0) / (1540 - y0) - 0.56) / 0.22), p = way(v); return [hold((x - p.x) / p.w), v]; },
      };
    }
    // A sea runs past the edges of the sheet, and its islands stand in the far half of it.
    var sea = water.kind === 'sea', rx = Math.min(water.wide / 2, 430) * 1.04, ry = (water.wide / 2) * water.tilt * (sea ? 0.36 : 0.74), cy = water.y + (sea ? ry * 1.2 : 0);
    function across(v) { return rx * Math.sqrt(1 - 0.8 * v * v); }
    return {
      at: function (u, v) { var y = cy + v * ry; return { x: water.x + u * across(v), y: y, s: big(y) }; },
      from: function (x, y) { var v = hold((y - cy) / ry); return [hold((x - water.x) / across(v)), v]; },
    };
  }

  // A paper lantern by day, in ink and a little ochre, standing on (x, y).
  function paperLantern(g, x, y, s) {
    g.save(); g.translate(x, y); g.scale(s, s); g.lineCap = g.lineJoin = 'round';
    g.strokeStyle = 'rgba(58, 74, 104, 0.35)'; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(-17, 5); g.quadraticCurveTo(0, 9, 18, 4); g.moveTo(-9, 10); g.quadraticCurveTo(1, 12, 10, 10); g.stroke();
    g.fillStyle = 'rgba(214, 142, 62, 0.22)'; g.fillRect(-8, 6, 16, 16);
    g.fillStyle = '#F2D8A0'; g.beginPath(); g.moveTo(-10, -27); g.lineTo(10, -28); g.lineTo(11.5, -2); g.lineTo(-11, -1); g.closePath(); g.fill();
    g.fillStyle = 'rgba(206, 104, 44, 0.5)'; g.beginPath(); g.ellipse(0.5, -11, 6.5, 8, 0, 0, 7); g.fill();
    g.strokeStyle = '#33302E'; g.lineWidth = 1.7; g.beginPath(); g.moveTo(-10, -27); g.lineTo(10, -28); g.lineTo(11.5, -2); g.lineTo(-11, -1); g.closePath(); g.moveTo(0, -27.5); g.lineTo(0.5, -2); g.stroke();
    g.lineWidth = 3; g.beginPath(); g.moveTo(-15, 1); g.lineTo(15, 0); g.stroke();
    g.restore();
  }

  // The seal, cut in a stone 100 wide: the walker inside a full moon. `moon` is the paper showing through.
  var SEAL = { moon: 'M50 13C71 12 87 29 87 50C88 71 71 87 50 87C29 88 13 71 13 50C12 29 29 13 50 13Z' };
  SEAL.stone = 'M7 8C24 4 71 7 93 5C97 25 93 70 96 93C74 97 27 93 7 96C3 73 8 30 7 8Z' + SEAL.moon
    + 'M45 21C50 30 60 38 70 42C54 46 36 46 20 42C30 38 40 30 45 21Z'
    + 'M37 47C31 56 28 66 28 76L39 76L41 69L49 69L51 76L62 76C62 66 59 56 53 47Z'
    + 'M73 30L77 30L77 75L73 75ZM58 53L73 57L73 61L60 57.5Z';

  var api = { newMoon: newMoon, fullMoon: fullMoon, lanternNight: lanternNight, afloat: afloat, paperLantern: paperLantern, moonAt: moonAt, nightOf: nightOf, notesOf: notesOf, timeOf: timeOf, totals: totals, moonsOf: moonsOf, stages: stages, said: said, describe: describe, plan: plan, SEAL: SEAL };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MoonCore = api;
})(typeof self !== 'undefined' ? self : this);
