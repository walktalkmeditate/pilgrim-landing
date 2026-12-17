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

  // --- since you were last here ---

  /* A visit is one sitting: loads within 30 minutes of the last continue
     it, so a reload keeps the line it showed. `saved` is what the last
     visit stored ({km, at, prevKm, prevAt, beforeKm}); returns the km to
     measure from (or null on a first visit) with `before`, the km that
     visit measured from in turn, so the stretch it showed can come back
     dried; and what to store now. */
  var SAME_VISIT_MS = 30 * 60 * 1000;
  function num(x) { return typeof x === 'number' && isFinite(x); }
  function visitStep(saved, km, now){
    var valid = saved && num(saved.km) && saved.km >= 0 && num(saved.at);
    if (!valid) return { baseline: null, next: { km: km, at: now } };
    var from, before;
    if (now - saved.at > SAME_VISIT_MS) {
      from = { km: saved.km, at: saved.at };
      before = saved.prevKm;
    } else if (num(saved.prevKm) && num(saved.prevAt)) {
      from = { km: saved.prevKm, at: saved.prevAt };
      before = saved.beforeKm;
    } else {
      return { baseline: null, next: { km: km, at: now } };
    }
    from.before = num(before) && before < from.km ? before : null;
    var next = { km: km, at: now, prevKm: from.km, prevAt: from.at };
    if (from.before !== null) next.beforeKm = from.before;
    return { baseline: from, next: next };
  }

  var NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  function dayKey(ms, tz){
    return new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: tz }).format(new Date(ms));
  }
  /* "earlier today", "yesterday", "four days ago", by the reader's calendar. */
  function whenAgo(at, now, tz){
    var days = Math.round((Date.parse(dayKey(now, tz)) - Date.parse(dayKey(at, tz))) / 864e5);
    if (days <= 0) return 'earlier today';
    if (days === 1) return 'yesterday';
    return (days <= 10 ? NUMBER_WORDS[days] : days) + ' days ago';
  }

  /* The nearest named place to a lantern: its stage's start or end, or on
     Shikoku the last temple reached. */
  function nearPlace(road, at){
    var temple = templeReached(road, at);
    if (temple) return 'Temple ' + temple.n;
    var s = road.stages[at.stage];
    return at.within < 0.5 ? s.from : s.to;
  }

  function distanceText(km, imperial){
    var d = imperial ? km * 0.621371 : km;
    return (d < 10 ? Math.round(d * 10) / 10 : Math.round(d)).toLocaleString('en-US') + (imperial ? ' mi' : ' km');
  }

  /* The stretches of the drawn road between two totals: one, or across the
     end of a pass two, or all of it. */
  function spansBetween(road, routeKm, fromKm, toKm){
    var a = place(road, routeKm, fromKm), b = place(road, routeKm, toKm);
    if (toKm - fromKm >= routeKm) return [[0, b.length]];
    return b.passes === a.passes ? [[a.arc, b.arc]] : [[a.arc, a.length], [0, b.arc]];
  }

  /* The line, and the stretches of the drawn road walked since: `spans`,
     drawn in wet lacquer, and `dried`, the stretch the last visit showed,
     come back gold. `road` is null toward a horizon, where there are no
     places to name and no road to lacquer. */
  var SINCE_MIN_KM = 0.5;
  var WET_LINE = 'Come back, and that stretch will have dried to gold.';
  var DRIED_LINE = "Last time's stretch has dried to gold.";
  function since(road, routeKm, baseline, km, now, tz, imperial){
    if (!baseline || !(km - baseline.km >= SINCE_MIN_KM)) return null;
    var walked = km - baseline.km;
    var head = 'Since you were here ' + whenAgo(baseline.at, now, tz) + ", we've walked " + distanceText(walked, imperial);
    if (!road) return { text: head + '.', spans: [], dried: [] };
    var b = place(road, routeKm, km);
    if (walked >= routeKm) return { text: head + ', more than the whole road. ' + WET_LINE, spans: [[0, b.length]], dried: [] };
    var a = place(road, routeKm, baseline.km);
    var from = nearPlace(road, a), to = nearPlace(road, b);
    var dried = num(baseline.before) && baseline.km - baseline.before >= SINCE_MIN_KM
      ? spansBetween(road, routeKm, baseline.before, baseline.km) : [];
    return {
      text: head + (from === to ? ', near ' + to : ', from ' + from + ' to ' + to) + '. ' + (dried.length ? DRIED_LINE : WET_LINE),
      spans: spansBetween(road, routeKm, baseline.km, km),
      dried: dried
    };
  }

  /* Where gold dust settles along a stretch: every `step` of its length,
     at most `max`, each a little off the line, the same every time. */
  function dustAlong(line, step, max){
    var at = arcs(line), length = at[at.length - 1];
    var n = Math.min(max, Math.floor(length / step));
    var out = [];
    for (var i = 0; i < n; i++) {
      var p = pointAt(line, at, (i + 0.5) * length / n);
      out.push([p.x + ((i * 7) % 5 - 2) * 0.6, p.y + ((i * 3) % 5 - 2) * 0.6]);
    }
    return out;
  }

  // --- tomorrow ---

  function roadName(entry){
    return /'s /.test(entry.nameEn) ? entry.nameEn : 'the ' + entry.nameEn;
  }

  function tomorrowLine(tomorrow, today){
    if (tomorrow.id === today.id) return tomorrow.kind === 'cosmic' ? 'Tomorrow, this horizon again.' : 'Tomorrow, this road again.';
    if (tomorrow.kind === 'cosmic') return 'Tomorrow, ' + (tomorrow.preposition === 'around' ? 'around ' : 'toward ') + tomorrow.body + '.';
    return 'Tomorrow, ' + roadName(tomorrow) + '.';
  }

  // --- the sky over the lantern ---

  /* Where the lantern stands on the earth: between its stage's start and
     the next stage's (or the road's end), by how far into the stage. */
  function lanternWhere(road, at){
    var s = road.stages[at.stage];
    var next = road.stages[at.stage + 1] || road.end;
    return { lat: s.lat + (next.lat - s.lat) * at.within, lon: s.lon + (next.lon - s.lon) * at.within, tz: s.tz };
  }

  /* The sun's altitude in degrees (the low-precision solar position of the
     Astronomical Almanac, good to about a hundredth of a degree's worth of
     a lantern line: well inside a tenth of a degree). */
  var RAD = Math.PI / 180;
  function sunAltitude(ms, lat, lon){
    var d = (ms - Date.UTC(2000, 0, 1, 12)) / 864e5;
    var g = (357.529 + 0.98560028 * d) * RAD;
    var q = 280.459 + 0.98564736 * d;
    var L = (q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * RAD;
    var e = (23.439 - 0.00000036 * d) * RAD;
    var ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
    var dec = Math.asin(Math.sin(e) * Math.sin(L));
    var gmst = (18.697374558 + 24.06570982441908 * d) * 15;
    var H = (gmst + lon) * RAD - ra;
    return Math.asin(Math.sin(lat * RAD) * Math.sin(dec) + Math.cos(lat * RAD) * Math.cos(dec) * Math.cos(H)) / RAD;
  }

  /* js/moon.js's phase names, as the end of "the moon is …". */
  var MOON_WORDS = {
    'waxing crescent': 'a waxing crescent', 'first quarter': 'at first quarter', 'waxing gibbous': 'waxing gibbous',
    'full moon': 'full', 'waning gibbous': 'waning gibbous', 'last quarter': 'at last quarter', 'waning crescent': 'a waning crescent'
  };

  function clock(ms, tz){
    return new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: tz }).format(new Date(ms))
      .replace(/\s?AM$/, ' a.m.').replace(/\s?PM$/, ' p.m.');
  }

  /* The light at the lantern now, and one line for it. `moonName` is
     js/moon.js's phase name; the line says what the moon is, never that it
     is up. */
  function sky(where, ms, moonName){
    var alt = sunAltitude(ms, where.lat, where.lon);
    var rising = sunAltitude(ms + 10 * 60000, where.lat, where.lon) > alt;
    var state = alt > 6 ? 'day' : alt > 0 ? 'low' : alt > -6 ? 'twilight' : 'night';
    var at = 'It is ' + clock(ms, where.tz) + ' there';
    var phase = MOON_WORDS[String(moonName).toLowerCase()];
    var moon = phase ? 'the moon is ' + phase : 'there is no moon';
    var text = state === 'day' ? at + ', the sun ' + Math.round(alt) + '° up.'
      : state === 'low' ? at + (rising ? ', the sun just up.' : ', the sun low and going down.')
      : state === 'twilight' ? at + (rising ? ', the sky lightening before sunrise.' : ', the light going after sunset.')
      : at + ', and dark; ' + moon + '.';
    return { state: state, rising: rising, alt: alt, text: text };
  }

  // --- the sky band ---

  /* The days of the streak, each in its sky: assets/sunpath/sky-days.json
     (the daily sky photos at ig.fz.ax, one colour and clock time a day,
     baked every morning by the Daily sky strip Action). Days before the
     photos began, or without one, are plain. The photos colour days, never
     places: the band says nothing of the road. */
  var DAY_MS = 864e5;
  function isoDay(ms){ return new Date(ms).toISOString().slice(0, 10); }

  function bandDays(streak, lastDay, skyDays){
    var byDate = {};
    (skyDays || []).forEach(function (d) { byDate[d[0]] = d; });
    var began = skyDays && skyDays.length ? skyDays[0][0] : null;
    var end = Date.parse(lastDay + 'T00:00:00Z'), out = [];
    for (var i = streak - 1; i >= 0; i--) {
      var date = isoDay(end - i * DAY_MS), sky = byDate[date];
      out.push(sky ? { date: date, color: sky[1], time: sky[2], state: 'photo' }
        : { date: date, color: null, time: null, state: !began || date < began ? 'before' : 'none' });
    }
    return out;
  }

  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function dayName(iso){
    var d = new Date(iso + 'T00:00:00Z');
    return d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()];
  }

  function bandReadout(day){
    return dayName(day.date) + ' · ' + (day.state === 'photo' ? 'the sky at ' + day.time
      : day.state === 'before' ? 'before the daily sky photos began' : 'no photograph this day');
  }

  /* The turnings that have pages (/sunpath/<year>-<key>/), by the UTC date
     of their instant; js/collective-trail.test.js holds this list to the
     pages, so a new year of pages asks for its dates here. */
  var TURNINGS = [
    ['2026-03-20', '2026-spring-equinox'], ['2026-06-21', '2026-summer-solstice'], ['2026-09-23', '2026-autumn-equinox'], ['2026-12-21', '2026-winter-solstice'],
    ['2027-03-20', '2027-spring-equinox'], ['2027-06-21', '2027-summer-solstice'], ['2027-09-23', '2027-autumn-equinox'], ['2027-12-22', '2027-winter-solstice'],
    ['2028-03-20', '2028-spring-equinox'], ['2028-06-20', '2028-summer-solstice'], ['2028-09-22', '2028-autumn-equinox'], ['2028-12-21', '2028-winter-solstice']
  ];

  function turning(t){
    var key = t[1].slice(5);
    return { date: t[0], slug: t[1], href: '/sunpath/' + t[1] + '/', name: key.replace('-', ' ') };
  }

  /* The turnings inside the band, at their day, and the next one after
     `today`, with how many days off it is. */
  function bandTurnings(days, today){
    var first = days.length ? days[0].date : today, last = days.length ? days[days.length - 1].date : today;
    var inBand = [];
    TURNINGS.forEach(function (t) {
      if (t[0] < first || t[0] > last) return;
      var mark = turning(t);
      mark.i = Math.round((Date.parse(t[0]) - Date.parse(first)) / DAY_MS);
      inBand.push(mark);
    });
    var next = TURNINGS.filter(function (t) { return t[0] > today; })[0];
    var ahead = next ? turning(next) : null;
    if (ahead) ahead.inDays = Math.round((Date.parse(next[0]) - Date.parse(today)) / DAY_MS);
    return { inBand: inBand, next: ahead };
  }

  var api = {
    points: points, arcs: arcs, pointAt: pointAt, stretch: stretch, pathD: pathD,
    place: place, ordinal: ordinal, templeReached: templeReached, placeLine: placeLine,
    stamp: stamp, cosmicScene: cosmicScene,
    visitStep: visitStep, whenAgo: whenAgo, since: since, dustAlong: dustAlong, tomorrowLine: tomorrowLine,
    lanternWhere: lanternWhere, sunAltitude: sunAltitude, sky: sky,
    bandDays: bandDays, bandReadout: bandReadout, bandTurnings: bandTurnings, TURNINGS: TURNINGS
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.CollectiveTrail = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
