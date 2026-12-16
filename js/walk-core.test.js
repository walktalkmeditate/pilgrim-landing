/* =============================================
   /walk — pure core: rest folding, header copy, seals, kanji

   Run via:  node js/walk-core.test.js
   ============================================= */
const C = require('./walk-core.js');

let passed = 0, failed = 0;
const failures = [];
function ok(cond, label) {
  if (cond) { passed++; console.log('  ✓ ' + label); }
  else { failed++; failures.push(label); console.log('  ✗ ' + label); }
}
function eq(actual, expected, label) {
  ok(JSON.stringify(actual) === JSON.stringify(expected),
    label + '  (' + JSON.stringify(actual) + ' vs ' + JSON.stringify(expected) + ')');
}

function e(date, kind, stageName, extra) {
  return Object.assign({ date: date, kind: kind, stageName: stageName, route: 'shikoku-88', stage: 4,
    glyph: '◯', paragraphs: [date + ' line'], ageDays: 0 }, extra || {});
}

console.log('\n=== groupRest ===\n');

const rest = [
  e('2026-11-28', 'meditation', 'Kōya-san Okunoin', { glyph: '◯' }),
  e('2026-11-27', 'meditation', 'Kōya-san Okunoin', { glyph: '🌾' }),
  e('2026-07-30', 'meditation', 'Kōya-san Okunoin', { glyph: '△' }),
  e('2026-07-29', 'threshold', 'Kōya-san Okunoin'),
  e('2026-07-28', 'offering', 'Hashimoto', { stage: 3 }),
];
const g = C.groupRest(rest);
eq(g.length, 3, 'three meditations on an arrival fold into one item');
eq(g[0].kind, 'stillness', 'the fold is a stillness item');
eq(g[0].from, '2026-07-29', 'it begins on the arrival day');
eq(g[0].to, '2026-11-28', 'it runs to the newest meditation');
eq(g[0].date, '2026-11-28', 'it sits on the path at its newest date');
eq(g[0].lines.map(function (l) { return l.glyph; }), ['◯', '🌾', '△'], 'lines newest first, glyphs kept');
eq(g[0].lines[0].text, '2026-11-28 line', 'line text is the paragraph');
eq(g[1].kind, 'threshold', 'the arrival stays its own card');
eq(g[2].kind, 'offering', 'walking entries untouched');

const walkingMeditations = [
  e('2026-05-02', 'meditation', 'Dainichi-ji'),
  e('2026-05-01', 'meditation', 'Dainichi-ji'),
  e('2026-04-30', 'offering', 'Dainichi-ji'),
];
eq(C.groupRest(walkingMeditations).length, 3, 'meditations not on a threshold stay cards');

const single = [e('2026-07-30', 'meditation', 'Kōya-san Okunoin'), e('2026-07-29', 'threshold', 'Kōya-san Okunoin')];
eq(C.groupRest(single).length, 2, 'a single rest day stays a card');

const otherPlace = [
  e('2026-08-02', 'meditation', 'Kōya-san Okunoin'),
  e('2026-08-01', 'meditation', 'Kōya-san Okunoin'),
  e('2026-07-29', 'threshold', 'Somewhere else'),
];
eq(C.groupRest(otherPlace).length, 3, 'a threshold elsewhere does not anchor a rest');

eq(C.groupRest([]), [], 'empty in, empty out');

console.log('\n=== stillnessSpan ===\n');

eq(C.stillnessSpan(g[0], true), 'resting here since July 29', 'ongoing rest');
eq(C.stillnessSpan(Object.assign({}, g[0], { to: '2026-12-08' }), false),
  'rested here from July 29 until December 8', 'finished rest');

console.log('\n=== stateLine ===\n');

const now = Date.parse('2026-11-28T14:00:00Z');
function feed(duck, generatedAt) {
  return { generatedAt: generatedAt || '2026-11-28T13:16:30Z', duck: Object.assign({ routeName: 'Shikoku Henro', stage: 4 }, duck) };
}
eq(C.stateLine(feed({ mode: 'resting', stageName: 'Kōya-san Okunoin' }), 10, now), 'the duck is resting at Kōya-san Okunoin', 'resting');
eq(C.stateLine(feed({ mode: 'completing', stageName: 'Wakayama' }), 10, now), 'walking toward closure, near Wakayama', 'completing');
eq(C.stateLine(feed({ mode: 'walking', stageName: 'Takahara', stage: 2, routeName: 'Kumano Kodo (Nakahechi)' }), 10, now),
  'at Takahara · stage 2 of the Kumano Kodo (Nakahechi)', 'walking');
eq(C.stateLine(feed({ mode: 'beginning', stageName: 'Takijiri-oji', routeName: 'Kumano Kodo (Nakahechi)' }), 10, now),
  'setting out from Takijiri-oji on the Kumano Kodo (Nakahechi)', 'beginning');
eq(C.stateLine(feed({ mode: 'walking', stageName: 'X' }, '2026-11-01T00:00:00Z'), 10, now), 'the duck is resting elsewhere', 'stale feed');

console.log('\n=== seals ===\n');

const shikoku = { route: 'shikoku-88', name: 'Shikoku Henro', sealJa: '高野山', startedAt: '2026-04-22', lastDate: '2026-12-08' };
const camino = { route: 'camino-frances', name: 'Camino de Santiago', startedAt: '2027-02-06', lastDate: '2027-05-05' };
const crossYear = { route: 'kumano-kodo-nakahechi', name: 'Kumano Kodō', sealJa: '那智', startedAt: '2026-12-09', lastDate: '2027-02-05' };
eq(C.sealFor(shikoku), { kind: 'kanji', text: '高野山' }, 'kanji seal');
eq(C.sealFor(camino), { kind: 'name', text: 'Camino' }, 'name seal is the first word of four letters or more');
eq(C.sealFor({ name: 'St Olav Ways' }), { kind: 'name', text: 'Olav' }, 'short leading words are skipped');
eq(C.sealFor({ name: 'Via' }), { kind: 'name', text: 'Via' }, 'falls back to the first word');
eq(C.sealCaption(shikoku), 'Shikoku Henro · April – December 2026', 'same-year caption');
eq(C.sealCaption(crossYear), 'Kumano Kodō · December 2026 – February 2027', 'cross-year caption');
eq(C.sealCaption(Object.assign({}, shikoku, { lastDate: '2026-04-30' })), 'Shikoku Henro · April 2026', 'one-month caption');

console.log('\n=== originLine ===\n');

eq(C.originLine({ date: '2026-04-22', stageName: 'Ryozen-ji' }, { first: true, routeName: 'Shikoku Henro' }),
  'the duck began on April 22, 2026 · Ryozen-ji.', 'first walk');
eq(C.originLine({ date: '2026-12-09', stageName: 'Takijiri-oji' }, { first: false, routeName: 'Kumano Kodo (Nakahechi)' }),
  'set out on the Kumano Kodo (Nakahechi) on December 9, 2026 · Takijiri-oji.', 'later walk');

console.log('\n=== kanjiFor ===\n');

eq(C.kanjiFor({ stageName: 'Takijiri-oji', stageNameJa: '滝尻王子' }), '滝尻王子', 'feed name wins');
eq(C.kanjiFor({ stageName: 'Ryozen-ji' }), null, 'no table: names without stageNameJa get none');
eq(C.kanjiFor({ stageName: 'Santiago' }), null, 'nothing for unknown names');

console.log('\n=== latestEntry ===\n');

eq(C.latestEntry([]), null, 'no entries, no latest');
eq(C.latestEntry([e('2026-12-16', 'offering', 'A'), e('2026-12-15', 'threshold', 'B')]).kind, 'offering', 'the newest date wins');
eq(C.latestEntry([e('2026-12-16', 'meditation', 'A'), e('2026-12-16', 'threshold', 'A')]).kind, 'threshold', 'a threshold outranks a meditation on the same day');

console.log('\n=== weatherCondition ===\n');

eq(['clear', 'overcast', 'fog', 'light rain', 'rain', 'showers', 'thunderstorm', 'snow', 'snow showers'].map((w) => C.weatherCondition(w + ', 3°C')),
  ['clear', 'cloud', 'fog', 'rain', 'rain', 'rain', 'rain', 'snow', 'snow'], 'every word the duck\'s weather script writes');
eq(C.weatherCondition('Light Rain, 3°C'), 'rain', 'case does not matter');
eq(C.weatherCondition('unknown'), 'unknown', 'the pipeline\'s fallback');
eq(C.weatherCondition(undefined), 'unknown', 'no weather');
eq(C.weatherCondition('hail, 1°C'), 'unknown', 'a word not in the set');

console.log('\n=== statsParts ===\n');

eq(C.statsParts({ mode: 'resting', kmFromStart: 36, totalKm: 36, daysOnRoute: 0 }), ['36 km walked'], 'resting: km walked, no day count');
eq(C.statsParts({ mode: 'walking', kmFromStart: 12.6, totalKm: 36, daysOnRoute: 3 }), ['day 3', '13 of 36 km'], 'walking: day and km');
eq(C.statsParts({ mode: 'walking', kmFromStart: 3.6, totalKm: 36, daysOnRoute: 1 }), ['day 1', '3.6 of 36 km'], 'under 10 km keeps a decimal');
eq(C.statsParts({ mode: 'beginning', kmFromStart: 0, totalKm: 36, daysOnRoute: 0 }), ['day 1', '0 of 36 km'], 'departure day is day 1');
eq(C.statsParts({ mode: 'walking', daysOnRoute: 2 }), ['day 2'], 'no km, day only');

console.log('\n=== isStale ===\n');

const DAY = 86400000;
ok(C.STALE_DAYS === 10, 'ten days');
ok(!C.isStale({ generatedAt: '2026-12-16T07:00:00Z' }, 10, Date.parse('2026-12-16T07:00:00Z') + 9 * DAY), 'nine days old is fresh');
ok(C.isStale({ generatedAt: '2026-12-16T07:00:00Z' }, 10, Date.parse('2026-12-16T07:00:00Z') + 10 * DAY), 'ten days old is stale');
ok(!C.isStale({}, 10, Date.now()), 'no generatedAt is not stale');

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) { console.log('\nFailures:\n  ' + failures.join('\n  ')); process.exit(1); }
