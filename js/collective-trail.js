(function (root) {
  'use strict';

  /* The trail on the homepage: a hand-drawn line across a 1000×180 viewBox,
     drawn to a fraction of its width that grows with the collective total,
     with a marker for each route the collective has walked the length of. */
  var TRAIL_W = 1000, TRAIL_H = 180, TRAIL_PAD = 40, TRAIL_SEGS = 10;

  function trailGeometry(km){
    var maxKm = Math.max(km * 1.5, 200);
    var progress = Math.max(0.08, Math.min(km / maxKm, 0.92));
    var pts = [];
    for (var i = 0; i <= TRAIL_SEGS; i++) {
      pts.push([TRAIL_PAD + (i / TRAIL_SEGS) * (TRAIL_W - TRAIL_PAD * 2) * progress,
                TRAIL_H / 2 + Math.sin(i * 0.9 + 0.3) * 35 + Math.cos(i * 1.7) * 15]);
    }
    var segments = [], d = 'M ' + pts[0][0] + ' ' + pts[0][1];
    for (var j = 1; j < pts.length; j++) {
      var cx = (pts[j-1][0] + pts[j][0]) / 2;
      segments.push([pts[j-1], [cx, pts[j-1][1]], [cx, pts[j][1]], pts[j]]);
      d += ' C ' + cx + ' ' + pts[j-1][1] + ', ' + cx + ' ' + pts[j][1] + ', ' + pts[j][0] + ' ' + pts[j][1];
    }
    return { maxKm: maxKm, progress: progress, pts: pts, segments: segments, d: d };
  }

  /* The drawn line itself as small boxes, sampled along each curve, so a
     label can be kept from sitting across it. */
  var LINE_SAMPLES = 24, LINE_HALF = 1.5;
  function trailLineBoxes(geo){
    var boxes = [];
    geo.segments.forEach(function(s){
      for (var i = 0; i <= LINE_SAMPLES; i++) {
        var t = i / LINE_SAMPLES, u = 1 - t;
        var x = u*u*u*s[0][0] + 3*u*u*t*s[1][0] + 3*u*t*t*s[2][0] + t*t*t*s[3][0];
        var y = u*u*u*s[0][1] + 3*u*u*t*s[1][1] + 3*u*t*t*s[2][1] + t*t*t*s[3][1];
        boxes.push({ x0: x - LINE_HALF, x1: x + LINE_HALF, y0: y - LINE_HALF, y1: y + LINE_HALF });
      }
    });
    return boxes;
  }

  /* Each route already walked, as a fraction of the drawn line's length. */
  function reachedRoutes(asset, km, geo){
    return ((asset && asset.pilgrimages) || [])
      .filter(function(r){ return r.km <= km && r.km <= geo.maxKm; })
      .map(function(r){ return { name: r.nameEn, km: r.km, frac: Math.min(r.km / geo.maxKm, geo.progress) / geo.progress }; });
  }

  /* Route lengths cluster (Portugués 243, Primitivo 263; St. Olav 643,
     Francés 764, Norte 788), so labels centred on their markers collide.
     Working left to right, each label takes the first free spot of: just
     above its marker, just below it, then a row further out on each side
     in turn. A spot is free when its box clears every label already placed,
     every marker, the obstacles given (the trail's line and head) and the
     view's edges. Where no spot is free, a label keeps the first one. The box is the label's measured width over 9px text: 9 above
     the baseline and 2 below, with a little air either side. Returns each
     marker's label position {x, y}, y the baseline, in the markers' order. */
  var LABEL_ABOVE = 9, LABEL_BELOW = 15, LABEL_ROW = 11, LABEL_ASCENT = 9, LABEL_DESCENT = 2;
  var LABEL_AIR = 3, LABEL_ROWS = 5, MARKER_R = 3;

  function boxesOverlap(a, b){ return a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1; }

  function layoutTrailLabels(markers, obstacles){
    var taken = (obstacles || []).slice();
    markers.forEach(function(m){ taken.push({ x0: m.x - MARKER_R, x1: m.x + MARKER_R, y0: m.y - MARKER_R, y1: m.y + MARKER_R }); });
    var order = markers.map(function(m, i){ return i; }).sort(function(a, b){ return markers[a].x - markers[b].x; });
    var placed = [];
    order.forEach(function(i){
      var m = markers[i], half = m.width / 2 + LABEL_AIR, chosen = null;
      for (var row = 0; row < LABEL_ROWS && !chosen; row++) {
        [m.y - LABEL_ABOVE - row * LABEL_ROW, m.y + LABEL_BELOW + row * LABEL_ROW].forEach(function(y){
          if (chosen) return;
          var box = { x0: m.x - half, x1: m.x + half, y0: y - LABEL_ASCENT, y1: y + LABEL_DESCENT };
          if (box.y0 < 0 || box.y1 > TRAIL_H) return;
          if (taken.some(function(t){ return boxesOverlap(box, t); })) return;
          chosen = { y: y, box: box };
        });
      }
      if (!chosen) chosen = { y: m.y - LABEL_ABOVE, box: { x0: m.x - half, x1: m.x + half, y0: m.y - LABEL_ABOVE - LABEL_ASCENT, y1: m.y - LABEL_ABOVE + LABEL_DESCENT } };
      taken.push(chosen.box);
      placed[i] = { x: m.x, y: chosen.y };
    });
    return placed;
  }

  var api = {
    TRAIL_W: TRAIL_W, TRAIL_H: TRAIL_H, trailGeometry: trailGeometry, reachedRoutes: reachedRoutes,
    trailLineBoxes: trailLineBoxes, layoutTrailLabels: layoutTrailLabels
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.CollectiveTrail = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
