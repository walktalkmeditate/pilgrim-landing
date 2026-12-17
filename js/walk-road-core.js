/* /walk — the road's pure core: where each day stands on the duck's road,
 * how the brush sways with the ground it crossed, which sacred places and
 * regions lie between the days, and the words a finished road closes with.
 * No DOM.
 *
 * y runs down the page and the newest day is at the top, so kilometers
 * fall as y grows. Loaded by walk.html after js/walk-core.js, and by its
 * test in Node.
 */
(function (root) {
  'use strict';

  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'];
  var DAY_MS = 86400000;
  var NEAR_ROAD_KM = 1.5;
  var CLOSE_KM = 0.5;
  var LOOKAHEAD_KM = 150;
  var BACKTRACK_KM = 2;
  // A sacred place this close to a day's own stop belongs to that day.
  var OWN_PLACE_KM = 0.3;
  var MAX_BEADS = 108;
  var CALM_WAVE_PX = 70;
  var CALM_SWAY = 0.12;
  // The brush eases over this many samples either side, so stepping onto
  // or off the track is a bend and not a jump.
  var EASE_SAMPLES = 8;
  // A region's name stands tall beside its stretch; a longer one would run
  // into the next region's.
  var MAX_REGION_CHARS = 4;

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

  // Days arrive newest first; each is looked for after the day before it,
  // so a road that passes near itself puts each day on its own pass.
  function placeDays(items, profile) {
    var kms = new Array(items.length);
    var fromKm = 0;
    for (var i = items.length - 1; i >= 0; i--) {
      var km = kmOnRoad(items[i].coords, profile, fromKm);
      if (km !== null) fromKm = km;
      kms[i] = km;
    }
    return kms;
  }

  function heightScale(profile) {
    if (!profile || !profile.length) return null;
    var lo = Infinity, hi = -Infinity;
    profile.forEach(function (p) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); });
    var span = hi - lo || 1;
    return function (km) { return (elevationAt(profile, km) - lo) / span; };
  }

  function kmAtY(anchors, y) {
    var n = anchors.length;
    if (!n) return null;
    if (y <= anchors[0].y) return anchors[0].km;
    for (var i = 0; i < n - 1; i++) {
      var a = anchors[i], b = anchors[i + 1];
      if (y <= b.y) {
        if (a.km === null || b.km === null) return null;
        return b.y === a.y ? a.km : a.km + (y - a.y) / (b.y - a.y) * (b.km - a.km);
      }
    }
    return anchors[n - 1].km;
  }

  function strokePoints(anchors, height, amp, from, to, step) {
    var raw = [];
    for (var y = from; y <= to + 0.001; y += step) {
      var km = height ? kmAtY(anchors, y) : null;
      var h = km === null ? 0.5 + CALM_SWAY * Math.sin(y / CALM_WAVE_PX) : height(km);
      raw.push([(h - 0.5) * amp, y]);
    }
    return raw.map(function (p, i) {
      var sum = 0, count = 0;
      for (var k = Math.max(0, i - EASE_SAMPLES); k <= Math.min(raw.length - 1, i + EASE_SAMPLES); k++) { sum += raw[k][0]; count++; }
      return [Math.round(sum / count * 10) / 10, p[1]];
    });
  }

  function sitesAlong(sites, anchors, gap) {
    var out = [];
    for (var i = 0; i < anchors.length - 1; i++) {
      var a = anchors[i], b = anchors[i + 1];
      if (a.km === null || b.km === null || a.km <= b.km) continue;
      var here = (sites || []).filter(function (s) {
        return s.km < a.km - OWN_PLACE_KM && s.km > b.km + OWN_PLACE_KM;
      }).sort(function (x, z) { return z.km - x.km; });
      var lo = a.y + gap, hi = b.y - gap;
      if (!here.length || hi <= lo) continue;
      var ys = here.map(function (s) {
        return Math.min(hi, Math.max(lo, a.y + (a.km - s.km) / (a.km - b.km) * (b.y - a.y)));
      });
      var crowded = ys.some(function (y, k) { return k > 0 && y - ys[k - 1] < gap; });
      if (crowded) ys = here.map(function (_, k) { return lo + (k + 1) / (here.length + 1) * (hi - lo); });
      here.forEach(function (s, k) { out.push({ site: s, y: Math.round(ys[k]) }); });
    }
    return out;
  }

  function regionAt(regions, km) {
    var name = null;
    (regions || []).forEach(function (r) { if (km >= r[0]) name = r[1]; });
    return name;
  }

  function regionsAlong(regions, anchors, offName) {
    var off = offName && Array.from(offName).length <= MAX_REGION_CHARS ? offName : null;
    var runs = [];
    anchors.forEach(function (a) {
      var text = a.km === null ? off : regionAt(regions, a.km);
      var last = runs[runs.length - 1];
      if (last && last.text === text) last.bottom = a.y;
      else runs.push({ text: text, top: a.y, bottom: a.y });
    });
    return runs.filter(function (r) { return r.text; });
  }

  function beads(n) {
    var per = Math.max(1, Math.ceil(n / MAX_BEADS));
    var count = Math.ceil(n / per);
    return { count: count, per: per, r: count <= 12 ? 2.6 : count <= 40 ? 1.8 : 1.1 };
  }

  // The lit part of a moon as one path: the limb on its lit side, the
  // terminator as half an ellipse. Phase 0 is new, 0.5 full.
  function moonPath(phase, cx, cy, r) {
    var waxing = phase < 0.5, k = Math.cos(2 * Math.PI * phase), rx = Math.abs(k) * r;
    var limb = waxing ? 1 : 0, term = waxing ? (k > 0 ? 0 : 1) : (k > 0 ? 1 : 0);
    return 'M' + cx + ' ' + (cy - r) + 'A' + r + ' ' + r + ' 0 0 ' + limb + ' ' + cx + ' ' + (cy + r) +
      'A' + rx.toFixed(2) + ' ' + r + ' 0 0 ' + term + ' ' + cx + ' ' + (cy - r) + 'Z';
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

  var BASE_W = 5.2;
  var POOL = { gain: 0.9, reach: 30 };
  var CLIMB = { gain: 1.7, most: 0.9, span: 3 };
  var OFF_TRACK = 0.72;
  var NARROW_W = 0.82;
  // Five quiet washes; the provinces and roads the duck has walked are
  // given ones that differ from their neighbors, any other name is hashed.
  var TINTS = ['122, 139, 111', '112, 134, 168', '196, 149, 106', '150, 120, 160', '160, 104, 78'];
  var REGION_TINT = { '阿波': 0, '土佐': 1, '伊予': 2, '讃岐': 3, '中辺路': 0, '小辺路': 1, '大辺路': 2, '伊勢路': 3, '高野山': 4 };

  // Ink pools where a day begins and thins between, swells where the road
  // climbs, runs lighter off the track, and wobbles like a held brush.
  function brushWidths(pts, stationYs, offTrack, narrow) {
    return pts.map(function (p, i) {
      var y = p[1], near = Infinity;
      for (var k = 0; k < stationYs.length; k++) near = Math.min(near, Math.abs(y - stationYs[k]));
      var a = pts[Math.max(0, i - CLIMB.span)], b = pts[Math.min(pts.length - 1, i + CLIMB.span)];
      var slope = Math.abs((b[0] - a[0]) / Math.max(1, b[1] - a[1]));
      var wobble = 1 + Math.sin(y / 13.7) * 0.1 + Math.sin(y / 5.3) * 0.05;
      return BASE_W * (1 + POOL.gain * Math.exp(-near / POOL.reach)) * (1 + Math.min(CLIMB.most, slope * CLIMB.gain)) *
        (offTrack(y) ? OFF_TRACK : 1) * wobble * (narrow ? NARROW_W : 1);
    });
  }

  function pointList(pts) {
    return pts.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L');
  }

  // The brush's ribbon: the center line widened along its normals.
  function ribbonPath(pts, widths) {
    var left = [], right = [];
    for (var i = 0; i < pts.length; i++) {
      var a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      var dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
      var nx = -dy / len, ny = dx / len, w = widths[i] / 2;
      left.push([pts[i][0] + nx * w, pts[i][1] + ny * w]);
      right.push([pts[i][0] - nx * w, pts[i][1] - ny * w]);
    }
    return 'M' + pointList(left) + 'L' + pointList(right.reverse()) + 'Z';
  }

  function regionTint(name) {
    if (!name) return null;
    if (Object.prototype.hasOwnProperty.call(REGION_TINT, name)) return TINTS[REGION_TINT[name]];
    var h = 0;
    for (var i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
    return TINTS[h % TINTS.length];
  }

  var api = {
    BASE_W: BASE_W,
    brushWidths: brushWidths,
    ribbonPath: ribbonPath,
    regionTint: regionTint,
    kmOnRoad: kmOnRoad,
    elevationAt: elevationAt,
    placeDays: placeDays,
    heightScale: heightScale,
    kmAtY: kmAtY,
    strokePoints: strokePoints,
    sitesAlong: sitesAlong,
    regionsAlong: regionsAlong,
    beads: beads,
    moonPath: moonPath,
    dateSpan: dateSpan,
    colophonLines: colophonLines,
    parseAlmanac: parseAlmanac,
    departureDate: departureDate,
    longDate: longDate,
    quarterMoons: quarterMoons
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.WalkRoadCore = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
