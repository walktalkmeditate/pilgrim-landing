(function (root) {
  'use strict';

  /* Where we are today: everyone's walking, laid on a real road.

     The road is one of assets/trail-roads.json's (scripts/bake-trail-roads.js):
     its line north-up in a box whose longer side is 1000, every stage
     starting on a vertex. The collective's total km over the road's km gives
     the passes already walked and how far into the next; the stage that
     reaches, by the stages' own km, names the place. Within a stage the
     lantern goes by the drawn line's length, so it always stands between the
     two towns the stage runs between.

     Pure: js/collective-trail-view.js draws what this returns. */

  function points(road){
    var out = [];
    for (var i = 0; i < road.pts.length; i += 2) out.push([road.pts[i], road.pts[i + 1]]);
    return out;
  }

  function arcs(pts){
    var at = [0];
    for (var i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return at;
  }

  /* The point `a` along the line, and the segment it lies on. */
  function pointAt(pts, at, a){
    if (a <= 0) return { x: pts[0][0], y: pts[0][1], i: 0 };
    var last = pts.length - 1;
    if (a >= at[last]) return { x: pts[last][0], y: pts[last][1], i: last - 1 };
    var lo = 0, hi = last;
    while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (at[mid] <= a) lo = mid; else hi = mid; }
    var span = at[hi] - at[lo], u = span ? (a - at[lo]) / span : 0;
    return { x: pts[lo][0] + (pts[hi][0] - pts[lo][0]) * u, y: pts[lo][1] + (pts[hi][1] - pts[lo][1]) * u, i: lo };
  }

  /* The line between two lengths along it, as points. */
  function stretch(pts, at, a0, a1){
    var from = pointAt(pts, at, a0), to = pointAt(pts, at, a1);
    var out = [[from.x, from.y]];
    for (var i = from.i + 1; i <= to.i; i++) out.push(pts[i]);
    out.push([to.x, to.y]);
    return out;
  }

  function pathD(pts){
    return 'M' + pts.map(function (p) { return (Math.round(p[0] * 10) / 10) + ' ' + (Math.round(p[1] * 10) / 10); }).join('L');
  }

  /* Where `totalKm` puts us on a road `routeKm` long. */
  function place(road, routeKm, totalKm){
    var pts = points(road), at = arcs(pts), length = at[at.length - 1];
    var times = totalKm > 0 ? totalKm / routeKm : 0;
    var passes = Math.floor(times), frac = times - passes;
    var stageKm = road.stages.reduce(function (a, s) { return a + s.km; }, 0);
    var k = frac * stageKm, s = 0, before = 0;
    while (s < road.stages.length - 1 && before + road.stages[s].km <= k) { before += road.stages[s].km; s++; }
    var stage = road.stages[s];
    var within = Math.min(1, Math.max(0, (k - before) / stage.km));
    var a0 = at[stage.v];
    var a1 = s + 1 < road.stages.length ? at[road.stages[s + 1].v] : length;
    var arc = a0 + within * (a1 - a0);
    var p = pointAt(pts, at, arc);
    return { passes: passes, frac: frac, stage: s, within: within, arc: arc, length: length, point: [p.x, p.y], pts: pts, at: at };
  }

  var ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];
  function ordinal(n){
    if (n >= 1 && n <= 10) return ORDINALS[n - 1];
    var tens = n % 100, ones = n % 10;
    var suffix = tens >= 11 && tens <= 13 ? 'th' : ones === 1 ? 'st' : ones === 2 ? 'nd' : ones === 3 ? 'rd' : 'th';
    return n + suffix;
  }

  /* The last of Shikoku's temples the lantern has reached on this circuit. */
  function templeReached(road, at){
    if (!road.temples) return null;
    var reached = road.temples[0];
    road.temples.forEach(function (t) { if (at.at[t.v] <= at.arc + 1e-6) reached = t; });
    return reached;
  }

  /* The sentence under the milestone: which time round, and where. */
  function placeLine(road, at){
    var nth = ordinal(at.passes + 1);
    var temple = templeReached(road, at);
    if (temple) {
      return temple.n === 1
        ? 'On our ' + nth + ' circuit, we have set out from Temple 1, ' + temple.name + '.'
        : 'On our ' + nth + " circuit, we've passed Temple " + temple.n + ', ' + temple.name + '.';
    }
    var s = road.stages[at.stage];
    return 'On our ' + nth + ", we're between " + s.from + ' and ' + s.to + '.';
  }

  /* A stamp's count: how many times, or how much of the first. */
  function stamp(routeKm, totalKm){
    var times = totalKm > 0 ? totalKm / routeKm : 0;
    if (times >= 1) return { times: Math.floor(times), text: '×' + Math.floor(times) };
    var pct = times * 100;
    var text = pct >= 10 ? Math.floor(pct) + '%'
      : pct >= 1 ? (Math.floor(pct * 10) / 10) + '%'
      : pct > 0 ? Number(pct.toPrecision(2)) + '%'
      : '0%';
    return { times: 0, text: text };
  }

  /* Earth, Moon and Sun, their distances true to scale in a box 1000 wide.
     Around the Earth, the equator is a ring and the lantern goes round it.
     To the Moon or the Sun, the lantern sets off from Earth's surface; the
     bodies' sizes are drawn true too, except where true is too small to
     see, and then the scene says it is drawn larger. */
  var EARTH_R = 6371, MOON_R = 1737, SUN_R = 696000;
  var MIN_R = 2.5;

  function cosmicScene(entry, totalKm){
    var times = totalKm > 0 ? totalKm / entry.km : 0;
    var passes = Math.floor(times), frac = times - passes;
    if (entry.id === 'around-earth') {
      var r = 400, cx = 500, cy = 500, angle = frac * 2 * Math.PI;
      return {
        kind: 'ring', w: 1000, h: 1000, passes: passes, frac: frac,
        ring: { cx: cx, cy: cy, r: r },
        lantern: [cx + r * Math.sin(angle), cy - r * Math.cos(angle)],
        arc: { cx: cx, cy: cy, r: r, angle: angle }
      };
    }
    var far = entry.id === 'to-the-sun' ? SUN_R : MOON_R;
    var unit = 1000 / (EARTH_R + entry.km + far);
    var y = 60, earth = { cx: EARTH_R * unit, cy: y, r: EARTH_R * unit };
    var body = { cx: (EARTH_R + entry.km) * unit, cy: y, r: far * unit };
    var enlarged = [];
    if (earth.r < MIN_R) { earth.r = MIN_R; enlarged.push('Earth'); }
    if (body.r < MIN_R) { body.r = MIN_R; enlarged.push(entry.body); }
    var walked = Math.max(0, Math.min(totalKm - passes * entry.km, entry.km - EARTH_R - far)) * unit;
    var x0 = earth.cx + earth.r;
    return {
      kind: 'line', w: 1000, h: 120, passes: passes, frac: frac,
      earth: earth, body: body, unit: unit, enlarged: enlarged,
      ink: [[x0, y], [x0 + walked, y]],
      lantern: [x0 + walked, y]
    };
  }

  var api = {
    points: points, arcs: arcs, pointAt: pointAt, stretch: stretch, pathD: pathD,
    place: place, ordinal: ordinal, templeReached: templeReached, placeLine: placeLine,
    stamp: stamp, cosmicScene: cosmicScene
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.CollectiveTrail = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
