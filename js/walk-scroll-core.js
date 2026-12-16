/* /walk — the scroll's pure core: where each day sits on the paper, how long
 * the paper is, where scrolling holds still for a long rest, and the words
 * a finished scroll closes with. No DOM.
 *
 * Reading distance d runs from the scroll's right edge (0) leftward, the way
 * an emaki is unrolled. Loaded by walk.html after js/walk-core.js, and by its
 * test in Node.
 */
(function (root) {
  'use strict';

  var Core = root.WalkCore || (typeof require === 'function' ? require('./walk-core.js') : null);
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'];
  var DAY_MS = 86400000;
  var NEAR_ROAD_KM = 1.5;
  var CLOSE_KM = 0.5;
  var LOOKAHEAD_KM = 150;
  var BACKTRACK_KM = 2;
  var MAX_HOLD_SCREENS = 6;

  function rad(d) { return d * Math.PI / 180; }

  function haversineKm(a, b) {
    var dLat = rad(b[1] - a[1]), dLon = rad(b[0] - a[0]);
    var h = Math.pow(Math.sin(dLat / 2), 2) + Math.cos(rad(a[1])) * Math.cos(rad(b[1])) * Math.pow(Math.sin(dLon / 2), 2);
    return 12742.0176 * Math.asin(Math.min(1, Math.sqrt(h)));
  }

  // The road can pass near a place before it arrives (a side path to a
  // temple) and cross its own path (Shikoku is a loop), so a day is looked
  // for only ahead of the last one: the first pass that truly reaches it,
  // else the closest pass within reach.
  function kmOnRoad(coords, profile, fromKm) {
    if (!Array.isArray(coords) || !profile || !profile.length) return null;
    var start = (fromKm || 0) - BACKTRACK_KM;
    var passes = [], cur = null;
    for (var i = 0; i < profile.length; i++) {
      var p = profile[i];
      if (p[0] < start) continue;
      if (p[0] > (fromKm || 0) + LOOKAHEAD_KM && !cur) break;
      var dist = haversineKm(coords, [p[2], p[3]]);
      if (dist <= NEAR_ROAD_KM) {
        if (!cur) { cur = { km: p[0], dist: dist }; passes.push(cur); }
        else if (dist < cur.dist) { cur.km = p[0]; cur.dist = dist; }
      } else {
        cur = null;
      }
    }
    if (!passes.length) return null;
    for (var k = 0; k < passes.length; k++) if (passes[k].dist <= CLOSE_KM) return passes[k].km;
    return passes.reduce(function (a, b) { return b.dist < a.dist ? b : a; }).km;
  }

  function elevationAt(profile, km) {
    var n = profile.length;
    if (km <= profile[0][0]) return profile[0][1];
    if (km >= profile[n - 1][0]) return profile[n - 1][1];
    var lo = 0, hi = n - 1;
    while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (profile[mid][0] <= km) lo = mid; else hi = mid; }
    var p0 = profile[Math.max(0, lo - 1)][1], p1 = profile[lo][1], p2 = profile[hi][1], p3 = profile[Math.min(n - 1, hi + 1)][1];
    var t = (km - profile[lo][0]) / (profile[hi][0] - profile[lo][0]);
    return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
  }

  function columnWidth(W) {
    return Math.round(Math.max(230, Math.min(300, W * 0.26)));
  }

  function holdScreens(days) {
    return Math.min(MAX_HOLD_SCREENS, 1 + Math.log2(Math.max(1, days)));
  }

  function restIndex(n, frac) {
    return Math.min(n - 1, Math.max(0, Math.floor(frac * n)));
  }

  function median(xs) {
    var s = xs.slice().sort(function (a, b) { return a - b; });
    return s[Math.floor(s.length / 2)];
  }

  // Columns sit as near their places as a column apart allows: a crowd of
  // days spreads both ways around its places (least squares, by pooling
  // adjacent violators), and never starts before min.
  function spread(ats, gap, min) {
    var blocks = [];
    ats.forEach(function (x, i) {
      blocks.push({ sum: x - i * gap, n: 1 });
      while (blocks.length > 1) {
        var a = blocks[blocks.length - 2], c = blocks[blocks.length - 1];
        if (a.sum / a.n <= c.sum / c.n) break;
        a.sum += c.sum;
        a.n += c.n;
        blocks.pop();
      }
    });
    var out = [];
    blocks.forEach(function (b) { for (var k = 0; k < b.n; k++) out.push(b.sum / b.n + out.length * gap); });
    for (var j = 0; j < out.length; j++) out[j] = Math.max(out[j], j ? out[j - 1] + gap : min);
    return out;
  }

  // A day found nowhere near the road between two that were (a lodging off
  // the track, a spur to a temple) stays in order: halfway between them.
  // Only days after the last one found are off the end, in the passage.
  function fillMisses(placed) {
    var lastFound = -1;
    placed.forEach(function (p, i) { if (p.km !== null) lastFound = i; });
    var prev = 0;
    placed.forEach(function (p, i) {
      if (p.km !== null) { prev = p.km; return; }
      if (i > lastFound) return;
      var next = null;
      for (var j = i + 1; j < placed.length; j++) if (placed[j].km !== null) { next = placed[j].km; break; }
      p.placedKm = (prev + next) / 2;
    });
  }

  // Every day's words are written in a column above its place. Where days
  // are a column or more apart the road keeps its true scale; where they
  // crowd, the columns spread (spread) and the ground stretches between them,
  // so a word is never written above another day's place. The road's km and
  // the paper's reading distance meet at anchors, one per day on the road.
  function layout(o) {
    var W = o.W, H = o.H, profile = o.profile || [];
    var colW = columnWidth(W);
    var fromKm = 0;
    var placed = o.items.map(function (item) {
      var km = kmOnRoad(item.coords, profile, fromKm);
      if (km !== null) fromKm = km;
      return { item: item, km: km, placedKm: km };
    });
    if (profile.length) fillMisses(placed);
    var kms = placed.filter(function (p) { return p.km !== null; }).map(function (p) { return p.km; })
      .filter(function (k, i, all) { return all.indexOf(k) === i; }).sort(function (a, b) { return a - b; });
    var gaps = kms.slice(1).map(function (k, i) { return k - kms[i]; });
    var ppk = gaps.length ? colW * 1.05 / median(gaps) : colW / 10;
    var pre = Math.max(W * 0.62, colW + 160);
    var preface = pre * 0.55;
    var roadKm = profile.length ? (o.km || 0) : 0;

    var passage = null;
    var ats = placed.map(function (p) {
      if (p.placedKm !== null) return pre + p.placedKm * ppk;
      passage = passage === null ? pre + roadKm * ppk + colW * 0.9 : passage + colW * 1.15;
      return passage;
    });
    var ds = spread(ats, colW, preface + colW / 2 + 24);

    var anchors = [];
    placed.forEach(function (p, i) {
      if (p.placedKm === null) return;
      var km = anchors.length ? Math.max(p.placedKm, anchors[anchors.length - 1][0]) : p.placedKm;
      anchors.push([km, ds[i]]);
    });
    var start = pre, trackEnd = pre + roadKm * ppk;
    if (anchors.length) {
      start = Math.min(anchors[0][1], Math.max(preface + 10, anchors[0][1] - anchors[0][0] * ppk));
      if (anchors[0][0] > 0) anchors.unshift([0, start]);
      var lastA = anchors[anchors.length - 1];
      trackEnd = lastA[1] + Math.max(0, roadKm - lastA[0]) * ppk;
      if (roadKm > lastA[0]) anchors.push([roadKm, trackEnd]);
    }
    var trailStart = trackEnd + colW * 0.9;
    passage = null;
    var days = placed.map(function (p, i) {
      var at;
      if (p.placedKm !== null) at = ds[i];
      else { passage = passage === null ? trailStart : passage + colW * 1.15; at = passage; }
      return { item: p.item, at: at, d: Math.max(ds[i], at === ds[i] ? ds[i] : ds[i]), onRoad: p.km !== null };
    });
    for (var k = 0; k < days.length; k++) if (k && days[k].d < days[k - 1].d + colW) days[k].d = days[k - 1].d + colW;
    days.forEach(function (p) { if (p.item && p.at !== p.d && placed[days.indexOf(p)].placedKm !== null) p.at = p.d; });

    var today = days.length ? days[days.length - 1].at : start;
    var lastD = days.length ? days[days.length - 1].d : start;
    var colophon = null, blank = null, end;
    if (o.finished) {
      colophon = lastD + colW * 1.3;
      blank = { from: colophon + colW * 0.8, to: colophon + colW * 0.8 + W };
      end = blank.to;
    } else {
      // The road ahead is a glimpse, a screen and a half past today, not the
      // rest of the pilgrimage in dotted line.
      end = Math.max(lastD + colW, Math.min(trackEnd, today + W * 1.5)) + W * 0.6;
    }
    var paperW = Math.max(end, 3 * W);
    var span = paperW - W;

    var holds = days.filter(function (p) { return p.item.kind === 'stillness'; }).map(function (p) {
      return { pan: Math.max(0, Math.min(span, p.at - W / 2)), px: Math.round(holdScreens(p.item.lines.length) * H), item: p.item };
    });

    var stretches = [];
    days.forEach(function (p, i) {
      var from = i ? days[i - 1].at : Math.max(0, p.at - colW * 0.6);
      if (p.at > from) stretches.push({ from: from, to: p.at, condition: Core.weatherCondition(p.item.weather) });
    });

    var ms = profile.map(function (q) { return q[1]; });
    return {
      W: W, H: H, colW: colW, ppk: ppk, pre: pre, preface: preface, start: start, trackEnd: trackEnd, paperW: paperW,
      today: today, colophon: colophon, blank: blank, days: days, holds: holds, stretches: stretches, anchors: anchors,
      profile: profile, minM: ms.length ? Math.min.apply(null, ms) : 0, maxM: ms.length ? Math.max.apply(null, ms) : 1
    };
  }

  // Reading distance → km along the road, through the day anchors.
  function kmAt(lay, d) {
    var a = lay.anchors;
    if (!a || !a.length) return 0;
    if (d <= a[0][1]) return a[0][0];
    for (var i = 0; i < a.length - 1; i++) {
      if (d <= a[i + 1][1]) {
        var span = a[i + 1][1] - a[i][1];
        return span > 0 ? a[i][0] + (d - a[i][1]) / span * (a[i + 1][0] - a[i][0]) : a[i + 1][0];
      }
    }
    return a[a.length - 1][0];
  }

  // Km along the road → reading distance; a place where the duck stayed
  // several days is where its first day is written.
  function dAt(lay, km) {
    var a = lay.anchors;
    if (!a || !a.length) return lay.pre + km * lay.ppk;
    if (km <= a[0][0]) return a[0][1] - (a[0][0] - km) * lay.ppk;
    for (var i = 0; i < a.length - 1; i++) {
      if (km <= a[i + 1][0]) {
        var span = a[i + 1][0] - a[i][0];
        return span > 0 ? a[i][1] + (km - a[i][0]) / span * (a[i + 1][1] - a[i][1]) : a[i][1];
      }
    }
    var last = a[a.length - 1];
    return last[1] + (km - last[0]) * lay.ppk;
  }

  function heightAt(lay, d) {
    var profile = lay.profile;
    if (!profile.length) return 0.12 + 0.05 * Math.sin(d / 520);
    var norm = function (m) { return (m - lay.minM) / ((lay.maxM - lay.minM) || 1); };
    if (d <= lay.start) return norm(profile[0][1]);
    if (d <= lay.trackEnd) return norm(elevationAt(profile, kmAt(lay, d)));
    var t = Math.min(1, (d - lay.trackEnd) / (lay.colW * 1.2));
    return norm(profile[profile.length - 1][1]) * (1 - t) + 0.04 * t;
  }

  // Page scroll → pan. The paper pans one pixel per pixel scrolled, except
  // through a long rest, where it holds still while the scroll goes on.
  function scrollMap(lay) {
    var span = Math.max(0, lay.paperW - lay.W);
    var holds = lay.holds.slice().sort(function (a, b) { return a.pan - b.pan; });
    var total = span + holds.reduce(function (sum, h) { return sum + h.px; }, 0);
    var spans = [], used = 0, pan = 0;
    holds.forEach(function (h) { used += h.pan - pan; pan = h.pan; spans.push({ start: used, end: used + h.px, item: h.item }); used += h.px; });
    function at(s) {
      s = Math.max(0, Math.min(total, s));
      var used = 0, pan = 0;
      for (var i = 0; i < holds.length; i++) {
        var h = holds[i];
        if (s - used <= h.pan - pan) return { pan: pan + (s - used), hold: null };
        used += h.pan - pan; pan = h.pan;
        if (s - used < h.px) return { pan: pan, hold: { item: h.item, frac: (s - used) / h.px } };
        used += h.px;
      }
      return { pan: Math.min(span, pan + (s - used)), hold: null };
    }
    // The scroll position that brings the paper to a pan, past any holds before it.
    function scrollFor(p) {
      var used = 0, pan = 0;
      for (var i = 0; i < holds.length; i++) {
        if (p <= holds[i].pan) return used + (p - pan);
        used += holds[i].pan - pan + holds[i].px;
        pan = holds[i].pan;
      }
      return used + (p - pan);
    }
    return { span: span, total: total, holds: spans, at: at, scrollFor: scrollFor };
  }

  // The duck walks at the middle of the screen, sits at a meditation and
  // through a rest, and stops at today's place.
  function duckState(lay, pan, hold) {
    var center = pan + lay.W / 2;
    var d = Math.min(center, lay.today);
    var still = !!hold || center >= lay.today || lay.days.some(function (p) {
      return p.item.kind === 'meditation' && Math.abs(p.at - center) < lay.colW * 0.35;
    });
    return { d: d, still: still };
  }

  // The day whose words are nearest the middle of the screen, or -1.
  function dayAt(lay, pan) {
    var center = pan + lay.W / 2, best = -1, gap = Infinity;
    lay.days.forEach(function (p, i) { var g = Math.abs(p.d - center); if (g < gap) { gap = g; best = i; } });
    return best;
  }

  function parts(iso) { return { y: iso.slice(0, 4), m: MONTHS[Number(iso.slice(5, 7)) - 1], d: Number(iso.slice(8, 10)) }; }

  function dateSpan(a, b) {
    var x = parts(a), y = parts(b);
    if (x.y !== y.y) return x.m + ' ' + x.d + ', ' + x.y + ' – ' + y.m + ' ' + y.d + ', ' + y.y;
    if (x.m !== y.m) return x.m + ' ' + x.d + ' – ' + y.m + ' ' + y.d + ', ' + x.y;
    if (x.d !== y.d) return x.m + ' ' + x.d + ' – ' + y.d + ', ' + x.y;
    return x.m + ' ' + x.d + ', ' + x.y;
  }

  function daysBetween(a, b) { return Math.round((Date.parse(b) - Date.parse(a)) / DAY_MS); }

  function colophonLines(p) {
    var walked = daysBetween(p.startedAt, p.restedAt || p.lastDate) + 1;
    var rested = p.restedAt ? daysBetween(p.restedAt, p.lastDate) : 0;
    var figures = p.km + ' km · ' + walked + ' days on the road' + (rested > 0 ? ' · ' + rested + ' days at rest' : '');
    return [(p.nameJa ? p.nameJa + ' · ' : '') + p.name, dateSpan(p.startedAt, p.lastDate), figures];
  }

  function prefaceLine(name, first) {
    if (!first) return name + '.';
    var x = parts(first.date);
    return name + ' · set out ' + x.m + ' ' + x.d + ', ' + x.y + ', from ' + first.stageName + '.';
  }

  // The nights from tomorrow until the moon goes dark, every few nights.
  function moonsToDark(nowMs, phaseOf, every) {
    var out = [], prev = phaseOf(new Date(nowMs));
    for (var k = 1; k <= 31; k++) {
      var date = new Date(nowMs + k * DAY_MS);
      var phase = phaseOf(date);
      if (phase < prev) break;
      if (k % every === 0) out.push(date);
      prev = phase;
    }
    return out;
  }

  // The duck's almanac (rubberduck-walk's almanac.ics): its knowable near
  // future, as all-day events. Lines folded by iCalendar are joined first.
  function parseAlmanac(text) {
    var lines = String(text || '').replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '').split(/\r?\n/);
    var events = [], cur = null;
    var day = function (v) { return /^\d{8}$/.test(v) ? v.slice(0, 4) + '-' + v.slice(4, 6) + '-' + v.slice(6, 8) : null; };
    lines.forEach(function (line) {
      if (line === 'BEGIN:VEVENT') { cur = {}; return; }
      if (line === 'END:VEVENT') { if (cur && cur.uid && cur.start) events.push(cur); cur = null; return; }
      if (!cur) return;
      var i = line.indexOf(':');
      if (i < 0) return;
      var key = line.slice(0, i).split(';')[0], value = line.slice(i + 1);
      if (key === 'UID') cur.uid = value;
      else if (key === 'SUMMARY') cur.summary = value;
      else if (key === 'DTSTART') cur.start = day(value);
      else if (key === 'DTEND') cur.end = day(value);
    });
    return events;
  }

  // The engine names the day the duck may set out by its uid, not by words.
  function departureDate(events) {
    var e = (events || []).filter(function (x) { return x.uid.indexOf('departure-') === 0; })[0];
    return e ? e.start : null;
  }

  function longDate(iso) {
    var x = parts(iso);
    return x.m + ' ' + x.d + ', ' + x.y;
  }

  // A moon at each quarter (new, first, full, last) from tomorrow until the
  // day the duck may set out, which is itself a dark moon.
  function quarterMoons(nowMs, untilMs, phaseOf) {
    var out = [], prev = Math.floor(phaseOf(new Date(nowMs)) * 4);
    for (var t = nowMs + DAY_MS; t < untilMs; t += DAY_MS) {
      var q = Math.floor(phaseOf(new Date(t)) * 4);
      if (q !== prev) { out.push(new Date(t)); prev = q; }
    }
    if (out.length && untilMs - out[out.length - 1].getTime() < 4 * DAY_MS) out.pop();
    out.push(new Date(untilMs));
    return out;
  }

  var api = {
    NEAR_ROAD_KM: NEAR_ROAD_KM,
    CLOSE_KM: CLOSE_KM,
    LOOKAHEAD_KM: LOOKAHEAD_KM,
    kmOnRoad: kmOnRoad,
    elevationAt: elevationAt,
    columnWidth: columnWidth,
    holdScreens: holdScreens,
    restIndex: restIndex,
    spread: spread,
    layout: layout,
    heightAt: heightAt,
    kmAt: kmAt,
    dAt: dAt,
    dayAt: dayAt,
    scrollMap: scrollMap,
    duckState: duckState,
    dateSpan: dateSpan,
    colophonLines: colophonLines,
    prefaceLine: prefaceLine,
    moonsToDark: moonsToDark,
    parseAlmanac: parseAlmanac,
    departureDate: departureDate,
    longDate: longDate,
    quarterMoons: quarterMoons
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.WalkScrollCore = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
