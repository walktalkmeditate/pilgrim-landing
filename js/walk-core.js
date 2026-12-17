/* /walk — pure core: rest folding, header copy, seals, kanji. No DOM.
 *
 * Loaded by walk.html only, before js/walk.js, and by its test in Node.
 */

(function (root) {
  'use strict';

  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'];
  var DAY_MS = 86400000;
  var STALE_DAYS = 10;
  var KIND_PRIORITY = { threshold: 4, letter: 3, meditation: 2, stillness: 2, offering: 1 };
  // The duck's weather script (rubberduck-walk src/weather.ts) writes one of
  // these words before the comma; anything else paints as plain ink.
  var WEATHER = {
    clear: 'clear', overcast: 'cloud', fog: 'fog',
    'light rain': 'rain', rain: 'rain', showers: 'rain', thunderstorm: 'rain',
    snow: 'snow', 'snow showers': 'snow'
  };

  function formatDate(iso) {
    return MONTHS[Number(iso.slice(5, 7)) - 1] + ' ' + Number(iso.slice(8, 10));
  }

  function monthYear(iso) {
    return { month: MONTHS[Number(iso.slice(5, 7)) - 1], year: iso.slice(0, 4) };
  }

  function lineText(entry) {
    return (Array.isArray(entry.paragraphs) ? entry.paragraphs : []).join(' ');
  }

  function isStale(feed, staleDays, nowMs) {
    var generated = Date.parse(feed.generatedAt || '');
    return !isNaN(generated) && Math.floor((nowMs - generated) / DAY_MS) >= staleDays;
  }

  function latestEntry(entries) {
    if (!entries || !entries.length) return null;
    var top = entries[0];
    var sameDate = entries.filter(function (x) { return x.date === top.date; });
    if (sameDate.length === 1) return top;
    return sameDate.slice().sort(function (a, b) {
      return (KIND_PRIORITY[b.kind] || 0) - (KIND_PRIORITY[a.kind] || 0);
    })[0];
  }

  function weatherCondition(weather) {
    var word = String(weather || '').split(',')[0].trim().toLowerCase();
    return Object.prototype.hasOwnProperty.call(WEATHER, word) ? WEATHER[word] : 'unknown';
  }

  function formatKm(v) {
    if (v >= 10) return String(Math.round(v));
    return v.toFixed(1).replace(/\.0$/, '');
  }

  // Resting, the road is done: the km walked says it, and "day N" would
  // count a rest as a day on the road.
  function statsParts(duck) {
    var km = duck.kmFromStart;
    if (duck.mode === 'resting') return typeof km === 'number' ? [formatKm(km) + ' km walked'] : [];
    var parts = [];
    if (typeof duck.daysOnRoute === 'number') parts.push('day ' + Math.max(1, duck.daysOnRoute));
    if (typeof km === 'number' && typeof duck.totalKm === 'number') parts.push(formatKm(km) + ' of ' + duck.totalKm + ' km');
    else if (typeof km === 'number') parts.push(formatKm(km) + ' km');
    return parts;
  }

  var RAD = Math.PI / 180;

  // Local solar time in minutes: the same hour angle js/turning-leaf-core.js
  // uses, so the opening's sun and the turning leaf's agree.
  function solarMinutes(date, lon, M) {
    var utcMin = (((date.getTime() % DAY_MS) + DAY_MS) % DAY_MS) / 60000;
    return (((utcMin + M.equationOfTime(date) + 4 * lon) % 1440) + 1440) % 1440;
  }

  function sunAltitude(date, lat, lon, M) {
    var decl = M.declination(date) * RAD;
    var H = (solarMinutes(date, lon, M) / 4 - 180) * RAD;
    var phi = lat * RAD;
    return Math.asin(Math.sin(phi) * Math.sin(decl) + Math.cos(phi) * Math.cos(decl) * Math.cos(H)) / RAD;
  }

  function isMorning(date, lon, M) {
    return solarMinutes(date, lon, M) < 720;
  }

  // The homepage story's five skies, chosen by the sun's height where the
  // duck is: civil twilight (−6°) bounds the night; golden light is the
  // afternoon's last 15°.
  function skyPhase(alt, morning) {
    if (alt < -6) return 'night';
    if (morning) return alt < 6 ? 'dawn' : 'day';
    if (alt < 6) return 'dusk';
    return alt < 15 ? 'golden' : 'day';
  }

  function duckPose(mode, sky, latestKind) {
    if (sky === 'night') return 'asleep';
    if (mode === 'resting' || sky === 'dusk' || latestKind === 'meditation') return 'sitting';
    return 'walking';
  }

  function zoneAt(zones, km) {
    var tz = null;
    (zones || []).forEach(function (z) { if (z[0] <= km) tz = z[1]; });
    return tz;
  }

  // The hour as someone there would say it: the nearest one, so 16:55 is
  // "5 in the afternoon" and 23:30 is "midnight".
  function localHour(date, tz) {
    var parts = new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(date);
    var part = function (type) { return Number(parts.filter(function (p) { return p.type === type; })[0].value); };
    return (part('hour') + (part('minute') >= 30 ? 1 : 0)) % 24;
  }

  function hourPhrase(h) {
    if (h === 0) return 'midnight';
    if (h === 12) return 'noon';
    if (h < 12) return h + ' in the morning';
    if (h < 18) return (h - 12) + ' in the afternoon';
    if (h < 21) return (h - 12) + ' in the evening';
    return (h - 12) + ' at night';
  }

  function capitalize(s) {
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  function openingLine(o) {
    var parts = [o.hour === null || o.hour === undefined
      ? 'At ' + o.place + '.'
      : capitalize(hourPhrase(o.hour)) + ' at ' + o.place + '.'];
    if (weatherCondition(o.weather) !== 'unknown') parts.push(capitalize(String(o.weather).trim()) + '.');
    var resting = o.pose === 'sitting' && o.mode === 'resting';
    var doing = resting ? (o.watch ? 'watching ' + o.watch : 'resting') : o.pose;
    parts.push('The duck is ' + doing + '.');
    return parts.join(' ');
  }

  // Facing south, as a viewer in the northern hemisphere watches the moon
  // cross: east on the left. Height is scaled into the free sky the page
  // gives it (percent of the opening, top to bottom): by default from the
  // horizon at 70% to the zenith at 10%; the opening passes the band above
  // its words so the moon never sits on them.
  var MOON_MIN_BAND = 4;
  function moonPlacement(alt, az, band) {
    var b = band || { top: 10, bottom: 70 };
    if (!(alt > 0) || b.bottom - b.top < MOON_MIN_BAND) return null;
    var x = Math.min(94, Math.max(6, 50 + (az - 180) * 0.25));
    var y = b.bottom - (alt / 90) * (b.bottom - b.top);
    return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
  }

  // The duck's calendar date where it is (the zone of its road), or UTC.
  function localDate(date, tz) {
    return new Intl.DateTimeFormat('en-CA', { timeZone: tz || 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
  }

  // A stale feed says only that the duck is elsewhere: no walking duck and
  // no old offering shown as today's.
  function openingState(feed, nowMs, scroll, M) {
    var duck = feed.duck;
    var now = new Date(nowMs);
    var lon = duck.coords[0];
    var lat = duck.coords[1];
    var sky = skyPhase(sunAltitude(now, lat, lon, M), isMorning(now, lon, M));
    var latest = latestEntry((feed.entries || []).filter(function (x) { return x.route === duck.route; }));
    var tz = scroll ? zoneAt(scroll.zones, duck.kmFromStart || 0) : null;
    var todayKind = latest && latest.date === localDate(now, tz) ? latest.kind : undefined;
    var stale = isStale(feed, STALE_DAYS, nowMs);
    var pose = stale ? 'sitting' : duckPose(duck.mode, sky, todayKind);
    var moon = M.moonAltAzAt(now, lat, lon);
    return {
      sky: sky,
      darkSky: sky === 'dusk' || sky === 'night',
      weather: weatherCondition(latest && latest.weather),
      pose: pose,
      stale: stale,
      line: stale
        ? stateLine(feed, STALE_DAYS, nowMs)
        : openingLine({ hour: tz ? localHour(now, tz) : null, place: duck.stageName, weather: latest && latest.weather, pose: pose, mode: duck.mode, watch: duck.watch }),
      offering: latest && !stale ? { text: lineText(latest), heard: latest.heard || null } : null,
      moon: moon.altitude > 0 ? { altitude: moon.altitude, azimuth: moon.azimuth } : null
    };
  }

  function groupRest(entries) {
    var out = [];
    var i = 0;
    while (i < entries.length) {
      var e = entries[i];
      if (e.kind === 'meditation') {
        var j = i;
        while (j < entries.length && entries[j].kind === 'meditation' && entries[j].stageName === e.stageName) j++;
        var arrival = entries[j];
        if (j - i >= 2 && arrival && arrival.kind === 'threshold' && arrival.stageName === e.stageName) {
          var run = entries.slice(i, j);
          out.push({
            kind: 'stillness',
            date: run[0].date,
            route: e.route,
            stage: e.stage,
            stageName: e.stageName,
            stageNameJa: e.stageNameJa,
            coords: e.coords,
            glyph: '◯',
            from: arrival.date,
            to: run[0].date,
            ageDays: run[0].ageDays,
            lines: run.map(function (r) { return { text: lineText(r), glyph: r.glyph, date: r.date, heard: r.heard || null }; })
          });
          i = j;
          continue;
        }
      }
      out.push(e);
      i++;
    }
    return out;
  }

  function stillnessSpan(item, ongoing) {
    if (ongoing) return 'resting here since ' + formatDate(item.from);
    return 'rested here from ' + formatDate(item.from) + ' until ' + formatDate(item.to);
  }

  function stateLine(feed, staleDays, nowMs) {
    if (isStale(feed, staleDays, nowMs)) return 'The duck is resting elsewhere.';
    var d = feed.duck;
    if (d.mode === 'resting') return 'The duck is resting at ' + d.stageName + '.';
    if (d.mode === 'completing') return 'Walking toward closure, near ' + d.stageName + '.';
    if (d.mode === 'beginning') return 'Setting out from ' + d.stageName + ' on the ' + d.routeName + '.';
    return 'At ' + d.stageName + ' · stage ' + d.stage + ' of the ' + d.routeName + '.';
  }

  function sealFor(p) {
    if (p.sealJa) return { kind: 'kanji', text: p.sealJa };
    var words = p.name.split(/\s+/);
    var word = words.find(function (w) { return w.replace(/[^A-Za-z\u00C0-\u024F]/g, '').length >= 4; });
    return { kind: 'name', text: word || words[0] };
  }

  function longDate(iso) {
    return MONTHS[Number(iso.slice(5, 7)) - 1] + ' ' + Number(iso.slice(8, 10)) + ', ' + iso.slice(0, 4);
  }

  function originLine(oldest, ctx) {
    var where = longDate(oldest.date) + ' · ' + oldest.stageName + '.';
    if (ctx.first) return 'the duck began on ' + where;
    return 'set out on the ' + ctx.routeName + ' on ' + where;
  }

  function sealCaption(p) {
    var a = monthYear(p.startedAt);
    var b = monthYear(p.lastDate);
    var span;
    if (a.year !== b.year) span = a.month + ' ' + a.year + ' – ' + b.month + ' ' + b.year;
    else if (a.month !== b.month) span = a.month + ' – ' + b.month + ' ' + b.year;
    else span = a.month + ' ' + a.year;
    return p.name + ' · ' + span;
  }

  function kanjiFor(entry) {
    return entry.stageNameJa || null;
  }

  // The season of a date by its month, as the iOS app inks its dots.
  function seasonOf(iso) {
    var m = Number(String(iso).slice(5, 7));
    if (m >= 3 && m <= 5) return 'spring';
    if (m >= 6 && m <= 8) return 'summer';
    if (m >= 9 && m <= 11) return 'autumn';
    return 'winter';
  }
  // What the duck watches, as something the opening can paint.
  function watchKind(watch) {
    var w = String(watch || '').toLowerCase();
    if (/\bfalls?\b|waterfall|滝/.test(w)) return 'falls';
    if (/cedar|杉/.test(w)) return 'cedars';
    return null;
  }

  var SITE_MARKS = {
    oji: 'torii', taisha: 'torii', shrine: 'torii', temple: 'roof',
    cathedral: 'spire', church: 'spire', chapel: 'spire', stave_church: 'spire', church_ruins: 'spire',
    cross: 'cross', wayside_cross: 'cross'
  };
  function siteMark(kind) {
    return SITE_MARKS[kind] || null;
  }

  // Stars only in a dark, clear sky (star mode brings its own), and the
  // season's drift unless rain or snow is already falling.
  function skyLife(o) {
    var dark = o.sky === 'dusk' || o.sky === 'night';
    var wet = o.weather === 'rain' || o.weather === 'snow';
    var clear = !wet && o.weather !== 'cloud' && o.weather !== 'fog';
    var particles = null;
    if (!wet && o.season === 'spring') particles = 'petals';
    if (!wet && o.season === 'autumn') particles = 'leaves';
    if (!wet && o.season === 'summer' && dark) particles = 'fireflies';
    return { stars: dark && clear && !o.star, particles: particles };
  }

  // The moon through the weather, as the stars are: a glow behind cloud,
  // gone in fog, rain and snow.
  function moonVeil(weather) {
    if (weather === 'cloud') return 'veiled';
    if (weather === 'fog' || weather === 'rain' || weather === 'snow') return 'hidden';
    return 'clear';
  }

  function round1(x) { return Math.round(x * 10) / 10; }

  // The middle ridge is the ground the duck walked most recently: about a
  // third of the road, never less than 6 km nor more than 40.
  function ridgeSpan(roadKm, duckKm) {
    var to = Math.min(roadKm, Math.max(0, duckKm));
    var from = Math.max(0, to - Math.min(40, Math.max(6, roadKm * 0.35)));
    if (to - from < 1) to = Math.min(roadKm, from + 1);
    return [round1(from), round1(to)];
  }

  // The ground's height across a ridge, softened over a twentieth of its
  // length so a long road reads as hills and not as noise.
  function ridgeLine(height, from, to, steps) {
    var span = to - from, soft = span / 20, out = [];
    for (var i = 0; i <= steps; i++) {
      var km = from + span * i / steps, sum = 0;
      for (var k = -3; k <= 3; k++) sum += height(Math.min(to, Math.max(from, km + k * soft / 3)));
      out.push(Math.round(sum / 7 * 1000) / 1000);
    }
    return out;
  }

  function ridgePath(hs, base, amp, width, floor) {
    var d = hs.map(function (h, i) {
      return (i ? 'L' : 'M') + Math.round(width * i / (hs.length - 1)) + ' ' + (base - h * amp).toFixed(1);
    }).join('');
    return d + 'L' + width + ' ' + floor + 'L0 ' + floor + 'Z';
  }

  function nextSite(sites, km) {
    var list = sites || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].km > km + 0.2) return { name: list[i].name, ja: list[i].ja || null, away: formatKm(list[i].km - km) };
    }
    return null;
  }

  // The almanac sets the duck out at a dark moon; say so only when it is.
  function departureLine(iso, phaseOf) {
    var phase = phaseOf ? phaseOf(new Date(iso + 'T12:00:00Z')) : null;
    var day = MONTHS[Number(iso.slice(5, 7)) - 1] + ' ' + Number(iso.slice(8, 10));
    return phase !== null && (phase < 0.06 || phase > 0.94)
      ? 'May set out at the dark moon of ' + day + '.'
      : 'May set out on ' + day + '.';
  }

  function placeJa(duck) {
    var parts = [duck.stageNameJa, duck.mode === 'resting' ? duck.watchJa : null].filter(Boolean);
    return parts.length ? parts.join(' · ') : null;
  }

  function followsNight(darkSky, theme) {
    return !!darkSky && theme !== 'dark';
  }


  var api = {
    groupRest: groupRest,
    stillnessSpan: stillnessSpan,
    stateLine: stateLine,
    sealFor: sealFor,
    originLine: originLine,
    sealCaption: sealCaption,
    kanjiFor: kanjiFor,
    seasonOf: seasonOf,
    watchKind: watchKind,
    siteMark: siteMark,
    skyLife: skyLife,
    moonVeil: moonVeil,
    ridgeSpan: ridgeSpan,
    ridgeLine: ridgeLine,
    ridgePath: ridgePath,
    nextSite: nextSite,
    departureLine: departureLine,
    placeJa: placeJa,
    followsNight: followsNight,
    formatDate: formatDate,
    STALE_DAYS: STALE_DAYS,
    isStale: isStale,
    latestEntry: latestEntry,
    weatherCondition: weatherCondition,
    formatKm: formatKm,
    statsParts: statsParts,
    lineText: lineText,
    sunAltitude: sunAltitude,
    isMorning: isMorning,
    skyPhase: skyPhase,
    duckPose: duckPose,
    zoneAt: zoneAt,
    localHour: localHour,
    hourPhrase: hourPhrase,
    openingLine: openingLine,
    moonPlacement: moonPlacement,
    openingState: openingState,
    localDate: localDate
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.WalkCore = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
