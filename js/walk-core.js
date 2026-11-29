/* /walk — pure core: rest folding, header copy, seals, kanji. No DOM.
 *
 * Loaded by walk.html only, before js/walk.js, and by its test in Node.
 */

(function (root) {
  'use strict';

  // Old feeds carry no stageNameJa; these cover the names they show.
  var LEGACY_KANJI = {
    'Ryozen-ji': '霊山寺', 'Gokuraku-ji': '極楽寺', 'Konsen-ji': '金泉寺',
    'Dainichi-ji': '大日寺', 'Jizo-ji': '地蔵寺', 'Anraku-ji': '安楽寺',
    'Juraku-ji': '十楽寺', 'Kumadani-ji': '熊谷寺', 'Horin-ji': '法輪寺',
    'Kirihata-ji': '切幡寺', 'Fujii-dera': '藤井寺', 'Shozan-ji': '焼山寺',
    'Koya-san Okunoin': '高野山奥之院', 'Kōya-san Okunoin': '高野山奥之院',
    'Wakayama': '和歌山', 'Hashimoto': '橋本', 'Tokushima port': '徳島港'
  };

  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'];
  var DAY_MS = 86400000;

  function formatDate(iso) {
    return MONTHS[Number(iso.slice(5, 7)) - 1] + ' ' + Number(iso.slice(8, 10));
  }

  function monthYear(iso) {
    return { month: MONTHS[Number(iso.slice(5, 7)) - 1], year: iso.slice(0, 4) };
  }

  function lineText(entry) {
    return (Array.isArray(entry.paragraphs) ? entry.paragraphs : []).join(' ');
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
    var generated = Date.parse(feed.generatedAt || '');
    if (!isNaN(generated) && Math.floor((nowMs - generated) / DAY_MS) >= staleDays) {
      return 'the duck is resting elsewhere';
    }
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
    if (entry.stageNameJa) return entry.stageNameJa;
    return LEGACY_KANJI[entry.stageName] || null;
  }

  var api = {
    groupRest: groupRest,
    stillnessSpan: stillnessSpan,
    stateLine: stateLine,
    sealFor: sealFor,
    originLine: originLine,
    sealCaption: sealCaption,
    kanjiFor: kanjiFor,
    formatDate: formatDate
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.WalkCore = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
