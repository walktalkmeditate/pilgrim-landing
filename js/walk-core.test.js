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
eq(C.stateLine(feed({ mode: 'resting', stageName: 'Kōya-san Okunoin' }), 10, now), 'The duck is resting at Kōya-san Okunoin.', 'resting');
eq(C.stateLine(feed({ mode: 'completing', stageName: 'Wakayama' }), 10, now), 'Walking toward closure, near Wakayama.', 'completing');
eq(C.stateLine(feed({ mode: 'walking', stageName: 'Takahara', stage: 2, routeName: 'Kumano Kodo (Nakahechi)' }), 10, now),
  'At Takahara · stage 2 of the Kumano Kodo (Nakahechi).', 'walking');
eq(C.stateLine(feed({ mode: 'beginning', stageName: 'Takijiri-oji', routeName: 'Kumano Kodo (Nakahechi)' }), 10, now),
  'Setting out from Takijiri-oji on the Kumano Kodo (Nakahechi).', 'beginning');
eq(C.stateLine(feed({ mode: 'walking', stageName: 'X' }, '2026-11-01T00:00:00Z'), 10, now), 'The duck is resting elsewhere.', 'stale feed');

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

const M = require('./sunpath-math.js');
const Leaf = require('./turning-leaf-core.js');
const NACHI = [135.89017, 33.66858];

console.log('\n=== sunAltitude, isMorning ===\n');

['2026-12-16T03:00:00Z', '2026-12-16T15:00:00Z', '2027-06-21T22:30:00Z'].forEach((iso) => {
  const d = new Date(iso);
  ok(Math.abs(C.sunAltitude(d, NACHI[1], NACHI[0], M) - Leaf.sunAltAz(d, NACHI[1], NACHI[0]).alt) < 1e-9, 'the turning leaf\'s sun at ' + iso);
});
ok(C.sunAltitude(new Date('2026-12-16T03:00:00Z'), NACHI[1], NACHI[0], M) > 30, 'Nachi at noon in December: about 33° up');
ok(C.sunAltitude(new Date('2026-12-16T15:00:00Z'), NACHI[1], NACHI[0], M) < -70, 'Nachi at midnight: far below');
ok(C.isMorning(new Date('2026-12-16T02:00:00Z'), NACHI[0], M), '11:00 in Japan is morning');
ok(!C.isMorning(new Date('2026-12-16T06:00:00Z'), NACHI[0], M), '15:00 in Japan is not');

console.log('\n=== skyPhase ===\n');

eq([-7, -6, 5.9, 6, 40].map((a) => C.skyPhase(a, true)), ['night', 'dawn', 'dawn', 'day', 'day'], 'morning');
eq([40, 15, 14.9, 6, 5.9, -6, -6.1].map((a) => C.skyPhase(a, false)), ['day', 'day', 'golden', 'golden', 'dusk', 'dusk', 'night'], 'afternoon');

console.log('\n=== duckPose ===\n');

eq(C.duckPose('walking', 'night'), 'asleep', 'every duck sleeps at night');
eq(C.duckPose('resting', 'night'), 'asleep', 'a resting duck too');
eq(C.duckPose('walking', 'day'), 'walking', 'walking by day');
eq(C.duckPose('beginning', 'dawn'), 'walking', 'setting out at dawn');
eq(C.duckPose('walking', 'dusk'), 'sitting', 'sitting at dusk');
eq(C.duckPose('resting', 'day'), 'sitting', 'resting by day');
eq(C.duckPose('walking', 'golden', 'meditation'), 'sitting', 'a meditation day sits');

console.log('\n=== zoneAt, localHour, hourPhrase ===\n');

const portugues = [[0, 'Europe/Lisbon'], [120, 'Europe/Madrid']];
eq([0, 119.9, 120, 300].map((km) => C.zoneAt(portugues, km)), ['Europe/Lisbon', 'Europe/Lisbon', 'Europe/Madrid', 'Europe/Madrid'], 'the zone at a km');
eq(C.zoneAt([], 5), null, 'no zones');
eq(C.localHour(new Date('2026-12-16T14:00:00Z'), 'Asia/Tokyo'), 23, '11 pm in Japan');
eq(C.localHour(new Date('2027-07-01T12:00:00Z'), 'Europe/Madrid'), 14, 'Madrid in summer is UTC+2');
eq(C.localHour(new Date('2027-01-15T12:00:00Z'), 'Europe/Madrid'), 13, 'Madrid in winter is UTC+1');
eq([0, 1, 11, 12, 13, 17, 18, 20, 21, 23].map(C.hourPhrase),
  ['midnight', '1 in the morning', '11 in the morning', 'noon', '1 in the afternoon', '5 in the afternoon',
   '6 in the evening', '8 in the evening', '9 at night', '11 at night'], 'hours as said aloud');

console.log('\n=== openingLine ===\n');

eq(C.openingLine({ hour: 23, place: 'Kumano Nachi Taisha', weather: 'overcast, 10°C', pose: 'asleep', mode: 'resting' }),
  '11 at night at Kumano Nachi Taisha. Overcast, 10°C. The duck is asleep.', 'the example in the spec');
eq(C.openingLine({ hour: 12, place: 'Takahara', weather: 'clear, 6°C', pose: 'walking', mode: 'walking' }),
  'Noon at Takahara. Clear, 6°C. The duck is walking.', 'noon');
eq(C.openingLine({ hour: 0, place: 'X', weather: 'rain, 4°C', pose: 'asleep', mode: 'walking' }),
  'Midnight at X. Rain, 4°C. The duck is asleep.', 'midnight');
eq(C.openingLine({ hour: null, place: 'X', weather: 'unknown', pose: 'sitting', mode: 'walking' }),
  'At X. The duck is sitting.', 'no hour and no weather');
eq(C.openingLine({ hour: 17, place: 'X', pose: 'sitting', mode: 'resting' }),
  '5 in the afternoon at X. The duck is resting.', 'a sitting duck that is resting says so');

console.log('\n=== moonPlacement ===\n');

eq(C.moonPlacement(-1, 180), null, 'below the horizon: no moon');
eq(C.moonPlacement(0, 180), null, 'on the horizon: no moon');
eq(C.moonPlacement(30, 180), { x: 50, y: 50 }, 'due south, 30° up');
eq(C.moonPlacement(30, 90).x, 27.5, 'east is on the left, facing south');
eq(C.moonPlacement(30, 0).x, 6, 'due north, behind the viewer, is kept on the page');
eq(C.moonPlacement(30, 359).x, 94, 'and on the other side too');
eq(C.moonPlacement(90, 180).y, 10, 'overhead is near the top');

console.log('\n=== openingState ===\n');

const nachiFeed = {
  generatedAt: '2026-12-16T07:03:00Z',
  duck: { route: 'kumano-kodo-nakahechi', routeName: 'Nakahechi (Central Route)', stage: 2, stageName: 'Kumano Nachi Taisha',
    coords: NACHI, mode: 'resting', kmFromStart: 36, totalKm: 36, daysOnRoute: 0 },
  entries: [
    { date: '2026-12-16', route: 'kumano-kodo-nakahechi', kind: 'threshold', stageName: 'Kumano Nachi Taisha',
      paragraphs: ['White water falls behind the red pagoda.'], weather: 'overcast, 10°C', heard: 'dharma changes as consciousness changes' },
    { date: '2026-12-15', route: 'kumano-kodo-nakahechi', kind: 'meditation', stageName: 'Kumano Hayatama Taisha',
      paragraphs: ['allow me to be me'], weather: 'overcast, 12°C' }
  ]
};
const tokyo = { zones: [[0, 'Asia/Tokyo']] };
const at23 = Date.parse('2026-12-16T14:00:00Z');
const night = C.openingState(nachiFeed, at23, tokyo, M);
eq([night.sky, night.pose, night.weather], ['night', 'asleep', 'cloud'], 'Nachi at 11 pm: night, asleep, cloud');
eq(night.line, '11 at night at Kumano Nachi Taisha. Overcast, 10°C. The duck is asleep.', 'its line');
eq(night.offering, { text: 'White water falls behind the red pagoda.', heard: 'dharma changes as consciousness changes' }, 'today\'s offering and what was heard');
ok(night.moon === null || (night.moon.altitude > 0 && typeof night.moon.azimuth === 'number'), 'the moon\'s place in the sky when it is up, or none');
const morning = C.openingState(nachiFeed, Date.parse('2026-12-16T02:00:00Z'), tokyo, M);
eq([morning.sky, morning.pose, morning.line], ['day', 'sitting', '11 in the morning at Kumano Nachi Taisha. Overcast, 10°C. The duck is resting.'], 'Nachi at 11 am');
eq(C.openingState(nachiFeed, at23, null, M).line, 'At Kumano Nachi Taisha. Overcast, 10°C. The duck is asleep.', 'no scroll file: no hour, still a line');
eq(C.openingState(Object.assign({}, nachiFeed, { generatedAt: '2026-12-01T07:00:00Z' }), at23, tokyo, M).line,
  'The duck is resting elsewhere.', 'a stale feed promises nothing about tonight');
const bare = C.openingState(Object.assign({}, nachiFeed, { entries: [Object.assign({}, nachiFeed.entries[0], { route: 'shikoku-88' })] }), at23, tokyo, M);
eq([bare.offering, bare.weather, bare.line], [null, 'unknown', '11 at night at Kumano Nachi Taisha. The duck is asleep.'], 'no entries on this road yet');

console.log('\n=== review fixes ===\n');

eq([night.darkSky, morning.darkSky], [true, false], 'dusk and night skies have the moon drawn for a dark sky, in any theme');
const aboveWords = { top: 9, bottom: 25 };
eq(C.moonPlacement(0.1, 180, aboveWords).y, 25, 'just risen: at the bottom of the free sky above the words');
eq(C.moonPlacement(90, 180, aboveWords).y, 9, 'overhead: at its top');
eq(C.moonPlacement(45, 180, aboveWords).y, 17, 'halfway up: halfway');
eq(C.moonPlacement(45, 180, { top: 9, bottom: 12 }), null, 'no room above the words: no moon, rather than a moon on the words');
const staleWalking = C.openingState(Object.assign({}, nachiFeed, { generatedAt: '2026-12-01T07:00:00Z', duck: Object.assign({}, nachiFeed.duck, { mode: 'walking' }) }), Date.parse('2026-12-16T02:00:00Z'), tokyo, M);
eq([staleWalking.pose, staleWalking.offering], ['sitting', null], 'a stale feed shows no walking duck, and no old offering as today\'s');
const walkingWith = (date) => Object.assign({}, nachiFeed, { duck: Object.assign({}, nachiFeed.duck, { mode: 'walking' }), entries: [Object.assign({}, nachiFeed.entries[1], { date: date, route: 'kumano-kodo-nakahechi' })] });
eq(C.openingState(walkingWith('2026-12-16'), Date.parse('2026-12-16T02:00:00Z'), tokyo, M).pose, 'sitting', 'a meditation dated today sits');
eq(C.openingState(walkingWith('2026-12-15'), Date.parse('2026-12-16T02:00:00Z'), tokyo, M).pose, 'walking', 'yesterday\'s meditation does not keep the duck sitting');
eq(C.localDate(new Date('2026-12-16T16:00:00Z'), 'Asia/Tokyo'), '2026-12-17', 'the duck\'s date is its own zone\'s');
eq(C.localDate(new Date('2026-12-16T16:00:00Z'), null), '2026-12-16', 'with no zone, UTC');

console.log('\n=== the hour as said aloud ===\n');

eq(C.localHour(new Date('2026-12-16T07:55:00Z'), 'Asia/Tokyo'), 17, '16:55 is about 5');
eq(C.localHour(new Date('2026-12-16T07:29:00Z'), 'Asia/Tokyo'), 16, '16:29 is still 4');
eq(C.localHour(new Date('2026-12-16T14:30:00Z'), 'Asia/Tokyo'), 0, '23:30 is about midnight');
eq(C.localHour(new Date('2026-12-16T14:29:00Z'), 'Asia/Tokyo'), 23, '23:29 is still 11');

console.log('\n=== a rest knows where it is ===\n');

const nachi = [135.89017, 33.66858];
const restAt = C.groupRest([
  e('2026-12-18', 'meditation', 'Kumano Nachi Taisha', { coords: nachi }),
  e('2026-12-17', 'meditation', 'Kumano Nachi Taisha', { coords: nachi }),
  e('2026-12-16', 'threshold', 'Kumano Nachi Taisha', { coords: nachi }),
])[0];
eq([restAt.kind, restAt.coords], ['stillness', nachi], 'a still place carries its coordinates');

console.log('\n=== the walk repo\'s rest views and watch ===\n');

const viewRest = C.groupRest([
  e('2026-12-18', 'meditation', 'Kumano Nachi Taisha', { coords: nachi, paragraphs: ['Mist lifts off the water.'], heard: 'the wise are not learned' }),
  e('2026-12-17', 'meditation', 'Kumano Nachi Taisha', { coords: nachi, paragraphs: ['The falls say the same thing again.'], heard: 'go slowly' }),
  e('2026-12-16', 'threshold', 'Kumano Nachi Taisha', { coords: nachi }),
])[0];
eq(viewRest.lines.map((l) => l.heard), ['the wise are not learned', 'go slowly'], 'a rest view keeps the line the duck heard');
eq(C.groupRest([e('2026-07-31', 'meditation', 'X'), e('2026-07-30', 'meditation', 'X'), e('2026-07-29', 'threshold', 'X')])[0].lines.map((l) => l.heard), [null, null], 'an older rest line has none');
eq(C.openingLine({ hour: 11, place: 'Kumano Nachi Taisha', weather: 'overcast, 10°C', pose: 'sitting', mode: 'resting', watch: 'the Nachi falls' }),
  '11 in the morning at Kumano Nachi Taisha. Overcast, 10°C. The duck is watching the Nachi falls.', 'resting by day, the duck is watching what it watches');
eq(C.openingLine({ hour: 23, place: 'Kumano Nachi Taisha', pose: 'asleep', mode: 'resting', watch: 'the Nachi falls' }),
  '11 at night at Kumano Nachi Taisha. The duck is asleep.', 'asleep is asleep');
const watchingFeed = Object.assign({}, nachiFeed, { duck: Object.assign({}, nachiFeed.duck, { watch: 'the Nachi falls', watchJa: '那智の滝' }) });
ok(/The duck is watching the Nachi falls\.$/.test(C.openingState(watchingFeed, Date.parse('2026-12-16T02:00:00Z'), tokyo, M).line), 'the opening reads the feed\'s watch');

console.log('\n=== seasonOf ===\n');
eq(['2026-03-01', '2026-05-31', '2026-06-01', '2026-08-31', '2026-09-01', '2026-11-30', '2026-12-01', '2027-02-28'].map(C.seasonOf),
  ['spring', 'spring', 'summer', 'summer', 'autumn', 'autumn', 'winter', 'winter'], 'the season by the date\'s month');

console.log('\n=== the hero ===\n');
eq(C.openingState(Object.assign({}, nachiFeed, { generatedAt: '2026-11-01T00:00:00Z' }), at23, tokyo, M).stale, true, 'a feed weeks old is stale, and the opening says so');
eq(night.stale, false, 'a fresh one is not');
eq(['the Nachi falls', 'Nachi waterfall', '那智の滝', 'the cedars of Daimon-zaka', 'the sea', null].map(C.watchKind),
  ['falls', 'falls', 'falls', 'cedars', null, null], 'what the duck watches, as something the opening can paint');
eq(['oji', 'taisha', 'shrine', 'temple', 'cathedral', 'stave_church', 'wayside_cross', 'waterfall'].map(C.siteMark),
  ['torii', 'torii', 'torii', 'roof', 'spire', 'spire', 'cross', null], 'each sacred place by its own mark');
eq(C.skyLife({ sky: 'night', weather: 'clear', season: 'winter', star: false }), { stars: true, particles: null }, 'a clear winter night: stars');
eq(C.skyLife({ sky: 'night', weather: 'cloud', season: 'winter', star: false }).stars, false, 'none behind cloud');
eq(C.skyLife({ sky: 'night', weather: 'clear', season: 'winter', star: true }).stars, false, 'none of its own in star mode, which brings its own');
eq(C.skyLife({ sky: 'day', weather: 'clear', season: 'spring', star: false }), { stars: false, particles: 'petals' }, 'spring days drift with petals');
eq(C.skyLife({ sky: 'night', weather: 'unknown', season: 'summer', star: false }), { stars: true, particles: 'fireflies' }, 'summer nights with fireflies');
eq(C.skyLife({ sky: 'day', weather: 'clear', season: 'summer', star: false }).particles, null, 'but not summer days');
eq(C.skyLife({ sky: 'golden', weather: 'rain', season: 'autumn', star: false }).particles, null, 'rain and snow fall instead of leaves');
eq([[36, 36], [1141, 1141], [36, 3], [36, 0.2], [10, 10]].map(([a, b]) => C.ridgeSpan(a, b)),
  [[23.4, 36], [1101, 1141], [0, 3], [0, 1], [4, 10]], 'the middle ridge: about the last third walked, 6 to 40 km of it');
const rising = C.ridgeLine((km) => km / 10, 0, 10, 10);
ok(rising.length === 11 && rising[5] === 0.5 && rising.every((v, i) => i === 0 || v >= rising[i - 1]), 'a ridge samples the ground evenly, softened: ' + JSON.stringify(rising));
eq(C.ridgePath([0, 1, 0.5], 300, 190, 1000, 620), 'M0 300.0L500 110.0L1000 205.0L1000 620L0 620Z', 'and closes to the floor');
const ahead = [{ km: 5.6, name: 'Daimon-oji', ja: '大門王子' }, { km: 12.9, name: 'Chikatsuyu-oji', ja: '近露王子' }];
eq(C.nextSite(ahead, 3.1), { name: 'Daimon-oji', ja: '大門王子', away: '2.5' }, 'walking: the next sacred place ahead, and how far');
eq(C.nextSite(ahead, 12.8), null, 'a place within 200 m is where the duck already is');
eq(C.nextSite([], 3), null, 'none ahead, none named');
eq(C.departureLine('2027-02-06', () => 0.999), 'May set out at the dark moon of February 6.', 'resting: the day it may set out, at the dark moon');
eq(C.departureLine('2027-02-20', () => 0.5), 'May set out on February 20.', 'or simply on its day, when the moon is not dark');
eq(C.departureLine('2027-02-06', require('./moon.js').getMoonPhase), 'May set out at the dark moon of February 6.', 'the almanac\'s day is a real dark moon');
eq(C.placeJa({ mode: 'resting', stageNameJa: '熊野那智大社', watchJa: '那智の滝' }), '熊野那智大社 · 那智の滝', 'the place and what is watched, in kanji');
eq(C.placeJa({ mode: 'walking', stageNameJa: '高原', watchJa: '那智の滝' }), '高原', 'walking, only the place');
eq(C.placeJa({ mode: 'walking' }), null, 'no kanji, no line');

eq(['clear', 'unknown', 'cloud', 'fog', 'rain', 'snow'].map(C.moonVeil), ['clear', 'clear', 'veiled', 'hidden', 'hidden', 'hidden'],
  'the moon through the weather: veiled by cloud, gone in fog, rain and snow');
console.log('\n=== meteorShower ===\n');
const jst = (iso) => Date.parse(iso + ':00+09:00');
eq(C.meteorShower(jst('2026-12-14T21:00')), 'Geminids', 'the Geminids on their peak night');
eq(C.meteorShower(jst('2026-12-11T21:00')), 'Geminids', 'three nights before the peak');
eq(C.meteorShower(jst('2026-12-17T21:00')), 'Geminids', 'three nights after');
eq(C.meteorShower(jst('2026-12-18T02:00')), 'Geminids', 'the small hours belong to the night before');
eq(C.meteorShower(jst('2026-12-18T21:00')), null, 'four nights after, and none between showers');
eq(C.meteorShower(jst('2026-12-19T21:00')), 'Ursids', 'the Ursids three nights before theirs');
eq(C.meteorShower(jst('2026-12-31T21:00')), 'Quadrantids', 'across the new year');
eq(C.meteorShower(jst('2026-03-10T21:00')), null, 'a March night has no shower');

console.log('\n=== sunAltAz ===\n');
['2026-12-16T03:00:00Z', '2026-12-16T07:30:00Z', '2027-06-21T22:30:00Z'].forEach((iso) => {
  const d = new Date(iso), mine = C.sunAltAz(d, NACHI[1], NACHI[0], M), leaf = Leaf.sunAltAz(d, NACHI[1], NACHI[0]);
  ok(Math.abs(mine.altitude - leaf.alt) < 1e-9 && Math.abs(mine.azimuth - leaf.az) < 1e-9, 'the turning leaf\'s sun at ' + iso + ': ' + JSON.stringify(mine));
});
ok(Math.abs(C.sunAltAz(new Date('2026-12-16T03:00:00Z'), NACHI[1], NACHI[0], M).azimuth - 180) < 5, 'Nachi at noon: the sun stands in the south');
ok(C.sunAltAz(new Date('2026-12-16T07:30:00Z'), NACHI[1], NACHI[0], M).azimuth > 200, 'mid-afternoon: in the south-west');
ok(Math.abs(C.sunAltAz(new Date('2026-12-16T03:00:00Z'), NACHI[1], NACHI[0], M).altitude - C.sunAltitude(new Date('2026-12-16T03:00:00Z'), NACHI[1], NACHI[0], M)) < 1e-9, 'the same altitude the skies are chosen by');

console.log('\n=== gust ===\n');
let gMax = 0, gJump = 0;
for (let t = 0; t < 600; t += 0.016) { gMax = Math.max(gMax, Math.abs(C.gust(t))); gJump = Math.max(gJump, Math.abs(C.gust(t + 0.016) - C.gust(t))); }
ok(gMax <= 1, 'the wind never blows past one: ' + gMax.toFixed(3));
ok(gJump < 0.05, 'and never jumps between frames: ' + gJump.toFixed(4));
ok(Math.abs(C.gust(0) - (0.3 * Math.sin(1) + 0.2 * Math.sin(2))) < 1e-12, 'the same wind for every visitor at the same moment');

console.log('\n=== numberWord, gapNote ===\n');
eq([1, 3, 12, 13].map(C.numberWord), ['one', 'three', 'twelve', '13'], 'small numbers are words');
const day = (date) => ({ kind: 'walking', date: date });
eq(C.gapNote(day('2026-12-14'), day('2026-12-13')), null, 'the next day, in the same season: nothing to say');
eq(C.gapNote(day('2026-12-14'), day('2026-12-10')), { text: 'Three days passed.', season: null }, 'days missing');
eq(C.gapNote(day('2026-12-02'), day('2026-11-30')), { text: 'One day passed, and winter began.', season: 'winter' }, 'days missing and the season turning');
eq(C.gapNote(day('2026-12-01'), day('2026-11-30')), { text: 'Winter began.', season: 'winter' }, 'only the season turning');
eq(C.gapNote(day('2026-12-20'), { kind: 'stillness', from: '2026-12-15', to: '2026-12-18' }), { text: 'One day passed.', season: null }, 'a rest ends on its last day');
eq(C.gapNote({ kind: 'stillness', from: '2026-12-15', to: '2026-12-18' }, day('2026-12-14')), null, 'a rest begins on its first day');
eq(C.gapNote(day('2027-01-20'), day('2026-12-20')), { text: '30 days passed.', season: null }, 'a long gap is a figure, in the same winter');
ok(!('followsNight' in C), 'night no longer darkens the page: followsNight is gone');
console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) { console.log('\nFailures:\n  ' + failures.join('\n  ')); process.exit(1); }
