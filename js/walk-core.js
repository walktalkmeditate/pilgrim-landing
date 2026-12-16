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
            glyph: '◯',
            from: arrival.date,
            to: run[0].date,
            ageDays: run[0].ageDays,
            lines: run.map(function (r) { return { text: lineText(r), glyph: r.glyph, date: r.date }; })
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
    if (isStale(feed, staleDays, nowMs)) return 'the duck is resting elsewhere';
    var d = feed.duck;
    if (d.mode === 'resting') return 'the duck is resting at ' + d.stageName;
    if (d.mode === 'completing') return 'walking toward closure, near ' + d.stageName;
    if (d.mode === 'beginning') return 'setting out from ' + d.stageName + ' on the ' + d.routeName;
    return 'at ' + d.stageName + ' · stage ' + d.stage + ' of the ' + d.routeName;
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

  var api = {
    groupRest: groupRest,
    stillnessSpan: stillnessSpan,
    stateLine: stateLine,
    sealFor: sealFor,
    originLine: originLine,
    sealCaption: sealCaption,
    kanjiFor: kanjiFor,
    formatDate: formatDate,
    STALE_DAYS: STALE_DAYS,
    isStale: isStale,
    latestEntry: latestEntry,
    weatherCondition: weatherCondition,
    formatKm: formatKm,
    statsParts: statsParts,
    lineText: lineText
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.WalkCore = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
