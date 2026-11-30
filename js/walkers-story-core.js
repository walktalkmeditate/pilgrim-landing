/* Twelve Walkers, the story page's arithmetic. DOM-free, so
 * js/walkers-story-core.test.js runs it under node. Positions follow the
 * route by index, the same mapping the prompt's GPS lines use. */
(function (root) {
  'use strict';
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var finite = function (v, d) { return typeof v === 'number' && isFinite(v) ? v : d; };

  function prepare(route) {
    var pts = [], alt = [], ascent = [0], length = [0];
    var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (var i = 0; i < route.length; i++) {
      var r = route[i];
      pts.push([r[0], r[1]]); alt.push(r[2]);
      if (i > 0) ascent.push(ascent[i - 1] + Math.max(0, r[2] - route[i - 1][2]));
      if (i > 0) length.push(length[i - 1] + Math.hypot(r[0] - route[i - 1][0], r[1] - route[i - 1][1]));
      minX = Math.min(minX, r[0]); maxX = Math.max(maxX, r[0]);
      minY = Math.min(minY, r[1]); maxY = Math.max(maxY, r[1]);
    }
    return { pts: pts, alt: alt, ascent: ascent, length: length, bounds: { x: minX, y: minY, w: maxX - minX, h: maxY - minY } };
  }

  function positionAt(prep, frac) {
    var n = prep.pts.length - 1;
    if (n === 0) return { x: prep.pts[0][0], y: prep.pts[0][1], ascent: 0 };
    var f = clamp(finite(frac, 0), 0, 1) * n;
    var i = Math.min(n - 1, Math.floor(f)), k = f - i;
    var a = prep.pts[i], b = prep.pts[i + 1];
    return {
      x: a[0] + (b[0] - a[0]) * k,
      y: a[1] + (b[1] - a[1]) * k,
      ascent: prep.ascent[i] + (prep.ascent[i + 1] - prep.ascent[i]) * k
    };
  }

  /* The walked line is revealed by length (pathLength), the puck moves by
   * index. On a route with uneven spacing the two part ways unless the line
   * is cut at the puck's share of the route's length. */
  function drawnFraction(prep, frac) {
    var n = prep.pts.length - 1, total = prep.length[n];
    if (n === 0 || !(total > 0)) return clamp(finite(frac, 0), 0, 1);
    var f = clamp(finite(frac, 0), 0, 1) * n;
    var i = Math.min(n - 1, Math.floor(f)), k = f - i;
    return (prep.length[i] + (prep.length[i + 1] - prep.length[i]) * k) / total;
  }

  function timeFromScroll(centers, times, probe) {
    var index = 0;
    probe = finite(probe, -Infinity);
    for (var i = 0; i < centers.length; i++) if (centers[i] <= probe) index = i;
    var next = Math.min(index + 1, centers.length - 1);
    if (next === index || probe <= centers[index]) return { index: index, t: times[index] };
    var f = clamp((probe - centers[index]) / (centers[next] - centers[index]), 0, 1);
    return { index: index, t: times[index] + (times[next] - times[index]) * f };
  }

  function localProgress(top, height, probe) {
    return height > 0 ? clamp((probe - top) / height, 0, 1) : 0;
  }

  function talkSeconds(recordings, t) {
    var sum = 0;
    t = finite(t, 0);
    for (var i = 0; i < recordings.length; i++) sum += clamp(t - recordings[i].at, 0, recordings[i].seconds);
    return sum;
  }

  function meditateSeconds(meditations, t) {
    return talkSeconds(meditations || [], finite(t, 0));
  }

  function eventsBy(t, events) {
    var n = 0;
    if (!isFinite(t)) return 0;
    for (var i = 0; i < events.length; i++) if (events[i].at <= t) n++;
    return n;
  }

  function cameraTarget(mode, ctx) {
    var b = ctx.bounds, narrow = ctx.narrow;
    if (mode === 'follow') {
      return { x: ctx.pos.x + (narrow ? 0 : 60), y: ctx.pos.y + (narrow ? 120 : -60), w: narrow ? 900 : 1500 };
    }
    if (mode === 'start') {
      return { x: ctx.start.x - 80, y: ctx.start.y, w: narrow ? 1400 : 2200 };
    }
    var f = ctx.free;
    if (f && f.vw > 0 && f.vh > 0 && f.right - f.left > 40 && f.bottom - f.top > 40) {
      /* Fit the route's box into the free region (clear of the cards, the
       * phone and the HUD), then centre it there. */
      var px = Math.min((f.right - f.left) * 0.9 / Math.max(b.w, 1), (f.bottom - f.top) * 0.9 / Math.max(b.h, 1));
      var fw = Math.max(f.vw / px, narrow ? 1200 : 2200);
      px = f.vw / fw;
      return { x: b.x + b.w / 2 - ((f.left + f.right) / 2 - f.vw / 2) / px, y: b.y + b.h / 2 - ((f.top + f.bottom) / 2 - f.vh / 2) / px, w: fw };
    }
    var w = Math.max(b.w * (narrow ? 1.6 : 3.0), (b.h * (narrow ? 1.6 : 1.3)) / ctx.aspect, narrow ? 1200 : 2200);
    return { x: b.x + b.w / 2 - (narrow ? 0 : w * 0.06), y: b.y + b.h / 2 + (narrow ? b.h * 0.2 : 0), w: w };
  }

  /* Lines and the puck are drawn in metres. Past 6 map metres per screen
   * pixel (a long route's overview) they would thin below a pixel, so the
   * route keeps its on-screen weight while the streets fade (lineFade) and
   * main roads become a hairline. Quarter steps, so the map restyles
   * rarely. Every overview of a short walk stays at 1. */
  function lineScale(metresPerPixel) {
    return Math.max(1, Math.round(finite(metresPerPixel, 0) / 1.5) / 4);
  }

  function lineFade(scale) {
    return clamp((finite(scale, 1) - 1) / 2, 0, 1);
  }

  /* A voice bubble hangs above its tip: the box runs from y - box to y.
   * The tip wants the route point (anchor); the box must sit in the band
   * between the card's text (top) and the phone (bottom). With no room in
   * the band it docks on the phone, and it never rises off the screen. */
  function bubbleY(anchor, top, bottom, box, edge) {
    var a = finite(anchor, bottom), lo = finite(top, 0) + box, hi = finite(bottom, 0);
    var y = lo <= hi ? clamp(a, lo, hi) : hi;
    return Math.max(y, finite(edge, 0) + box);
  }

  /* A place name is faded when any part of its screen box is under the
   * card column (left of colRight) or past the stage's edge. */
  function labelCovered(x0, y0, x1, y1, colRight, w, h) {
    if (!(isFinite(x0) && isFinite(y0) && isFinite(x1) && isFinite(y1))) return true;
    return x0 < colRight || x1 > w || y0 < 0 || y1 > h;
  }

  function ease(cam, target, k) {
    cam.x += (target.x - cam.x) * k; cam.y += (target.y - cam.y) * k; cam.w += (target.w - cam.w) * k;
    return cam;
  }

  /* The Honor light is the sharer, walking the same route. Its pace is the
   * walker's total over the total plus the sharer's delay, so it arrives
   * `afterMinutes` later. No delay, or one that would never end, keeps the
   * walker's pace. */
  /* Deliberate: a negative delay lets the light lead, and at Home it stays short of the end by the delay. */
  function lightPace(total, afterMinutes) {
    var span = finite(total, 0) + finite(afterMinutes, 0) * 60;
    return total > 0 && span > 0 ? total / span : 1;
  }
  function lightFraction(frac, pace) {
    return clamp(finite(frac, 0) * finite(pace, 1), 0, 1);
  }

  /* The HUD clock keeps m:ss under an hour and moves to H:MM:SS past it, as
   * the app's timer does. The story cards' labels are written H:MM in the
   * chapter and are not formatted here. */
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  function fmtClock(s) {
    s = Math.max(0, Math.floor(finite(s, 0)));
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return h > 0 ? h + ':' + pad(m) + ':' + pad(sec) : m + ':' + pad(sec);
  }
  function fmtWall(startMinutes, t, h24) {
    var total = (finite(startMinutes, 0) + Math.floor(Math.max(0, finite(t, 0)) / 60)) % 1440;
    if (h24) return pad(Math.floor(total / 60)) + ':' + pad(total % 60);
    var h = Math.floor(total / 60) % 12;
    return (h === 0 ? 12 : h) + ':' + pad(total % 60);
  }
  // At Home the walk is over: the clock stands at its end, or at the hour
  // the chapter's Home prose gives (screens.json home.clock).
  function statusClock(D, t, atHome) {
    if (!atHome) return fmtWall(D.startMinutes, t, D.h24);
    return Number.isFinite(D.homeMinutes) ? fmtWall(D.homeMinutes, 0, D.h24) : fmtWall(D.startMinutes, D.total, D.h24);
  }
  function fmtDistance(m, imperial) {
    m = finite(m, 0);
    return imperial ? (m / 1609.344).toFixed(2) + ' mi' : (m / 1000).toFixed(2) + ' km';
  }
  function fmtElevation(m, imperial) {
    m = finite(m, 0);
    return imperial ? Math.round(m * 3.28084) + ' ft' : Math.round(m) + ' m';
  }
  function revealCount(n, local) {
    return Math.ceil(+(Math.min(1, Math.max(0, finite(local, 0)) * 1.5) * n).toFixed(9));
  }

  var api = {
    prepare: prepare, positionAt: positionAt, drawnFraction: drawnFraction, lineScale: lineScale, lineFade: lineFade, timeFromScroll: timeFromScroll, localProgress: localProgress,
    talkSeconds: talkSeconds, meditateSeconds: meditateSeconds, eventsBy: eventsBy, lightPace: lightPace, lightFraction: lightFraction, cameraTarget: cameraTarget, bubbleY: bubbleY, labelCovered: labelCovered, ease: ease, fmtClock: fmtClock, fmtWall: fmtWall, statusClock: statusClock,
    fmtDistance: fmtDistance, fmtElevation: fmtElevation, revealCount: revealCount
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.WalkersStoryCore = api;
})(this);
