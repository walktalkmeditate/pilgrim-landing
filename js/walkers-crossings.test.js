/* =============================================
   Walkers crossings — every crossing obeys the app's real rules

   Run via:  node js/walkers-crossings.test.js

   Rules: docs/walkers/calendar.md and the Crossings / Calendar constraints
   sections of docs/superpowers/specs/2026-11-29-twelve-walkers-design.md.
   Chapters that don't exist yet are reported as "pending", not failures.
   ============================================= */
'use strict';
const fs = require('fs');
const path = require('path');
const SRC = path.join(__dirname, '..', 'walkers', '_src');
let passed = 0, failed = 0; const failures = [];
function ok(c, l) { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } }

const EARTH_RADIUS_M = 6371008.8;
const MAX_CROSSING_M = 42;
const DAY_MS = 86400000;

function haversineMeters(a, b) {
  const rad = (d) => d * Math.PI / 180;
  const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

function localParts(walk) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: walk.place.timeZone, year: 'numeric', month: 'numeric', day: 'numeric',
  }).formatToParts(new Date(walk.start));
  const get = (t) => Number(parts.find((p) => p.type === t).value);
  return { year: get('year'), month: get('month'), day: get('day') };
}

function localDate(walk) {
  const p = localParts(walk);
  return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
}

function pointAt(walk, at) {
  const d = walk.durations;
  const active = d.walk + d.talk + d.meditate;
  const n = walk.route.length;
  return walk.route[Math.min(n - 1, Math.max(0, Math.round(at / active * (n - 1))))];
}

const startMs = (walk) => new Date(walk.start).getTime();
const eventMs = (walk, at) => startMs(walk) + at * 1000;

function whisperMatch(source, target) {
  const placed = source.whispers.filter((w) => w.action === 'placed');
  const heard = target.whispers.filter((w) => w.action === 'heard');
  if (!placed.length) return 'places no whisper';
  if (!heard.length) return 'hears no whisper';
  let why = 'no placed/heard pair of the same energy';
  for (const p of placed) for (const h of heard) {
    if (p.energy !== h.energy) continue;
    const placedAt = eventMs(source, p.at);
    const heardAt = startMs(target);
    if (heardAt <= placedAt) { why = 'heard before it was placed'; continue; }
    if (heardAt - placedAt > p.lifetimeDays * DAY_MS) { why = `heard after the ${p.lifetimeDays}-day lifetime`; continue; }
    const metres = haversineMeters(pointAt(source, p.at), pointAt(target, h.at));
    if (metres > MAX_CROSSING_M) { why = `${metres.toFixed(1)} m apart (limit ${MAX_CROSSING_M} m)`; continue; }
    return null;
  }
  return why;
}

function cairnMatch(source, target) {
  if (!source.cairn || source.cairn.action !== 'started') return 'source cairn is not "started"';
  if (!target.cairn || target.cairn.action !== 'added') return 'target cairn is not "added"';
  if (startMs(target) <= startMs(source)) return 'target is not after source';
  const metres = haversineMeters(pointAt(source, source.cairn.at), pointAt(target, target.cairn.at));
  return metres > MAX_CROSSING_M ? `${metres.toFixed(1)} m apart (limit ${MAX_CROSSING_M} m)` : null;
}

function checkCrossings(walks) {
  const bySlug = new Map(walks.map((w) => [w.slug, w]));
  const problems = [];
  const pending = [];

  const seen = new Map();
  for (const w of walks) {
    if (seen.has(w.chapter)) problems.push(`${w.slug} and ${seen.get(w.chapter)} share chapter ${w.chapter}`);
    seen.set(w.chapter, w.slug);
    const month = localParts(w).month;
    if (w.chapter !== month) problems.push(`${w.slug}: chapter ${w.chapter} but local month is ${month}`);
  }

  for (const a of walks) for (const c of a.crossings) {
    const b = bySlug.get(c.with);
    if (!b) { pending.push(`${a.slug} -> ${c.with} (${c.kind}): ${c.with} not written yet`); continue; }
    if (!b.crossings.some((x) => x.with === a.slug && x.kind === c.kind)) {
      problems.push(`${a.slug} -> ${c.with} (${c.kind}) is not mirrored`);
    }
    if (c.kind === 'whisper' && a.whispers.some((w) => w.action === 'placed')) {
      const why = whisperMatch(a, b);
      if (why) problems.push(`${a.slug} -> ${c.with} whisper: ${why}`);
    }
    if (c.kind === 'cairn' && a.cairn && a.cairn.action === 'started') {
      const why = cairnMatch(a, b);
      if (why) problems.push(`${a.slug} -> ${c.with} cairn: ${why}`);
    }
  }

  const fixedDays = { walter: '2026-12-21', amara: '2026-09-22' };
  for (const [slug, day] of Object.entries(fixedDays)) {
    const w = bySlug.get(slug);
    if (w && localDate(w) !== day) problems.push(`${slug} is on ${localDate(w)}, must be ${day} local`);
  }
  return { problems, pending };
}

function loadWalks() {
  return fs.readdirSync(SRC)
    .filter((n) => fs.statSync(path.join(SRC, n)).isDirectory())
    .filter((n) => fs.existsSync(path.join(SRC, n, 'walk.json')))
    .map((n) => JSON.parse(fs.readFileSync(path.join(SRC, n, 'walk.json'), 'utf8')));
}

console.log('walkers/_src walks');
const real = loadWalks();
ok(real.length > 0, `loaded ${real.length} walk.json files`);
const result = checkCrossings(real);
result.pending.forEach((p) => console.log('  pending: ' + p));
ok(result.problems.length === 0, 'real walks obey the crossing rules' + (result.problems.length ? ': ' + result.problems.join('; ') : ''));

console.log('fixtures');
const METRES_PER_DEG_LAT = 111194.9;
function fixtureWalk(slug, chapter, start, extra) {
  return Object.assign({
    slug, chapter, start, place: { timeZone: 'America/Chicago' },
    durations: { walk: 1000, talk: 0, meditate: 0 },
    route: [{ lat: 45, lon: -92.8 }, { lat: 45, lon: -92.8 }],
    whispers: [], cairn: null, crossings: [],
  }, extra);
}
function whisperPair(offsetMetres) {
  const placer = fixtureWalk('priya', 7, '2026-07-24T06:05:00-05:00', {
    whispers: [{ at: 600, action: 'placed', energy: 'stillness', clipId: 'stillness-1', lifetimeDays: 30 }],
    crossings: [{ with: 'daniel', kind: 'whisper', note: 'x' }],
  });
  const hearer = fixtureWalk('daniel', 8, '2026-08-13T02:10:00-05:00', {
    whispers: [{ at: 600, action: 'heard', energy: 'stillness', clipId: 'stillness-1' }],
    crossings: [{ with: 'priya', kind: 'whisper', note: 'x' }],
    route: [{ lat: 45 + offsetMetres / METRES_PER_DEG_LAT, lon: -92.8 }, { lat: 45 + offsetMetres / METRES_PER_DEG_LAT, lon: -92.8 }],
  });
  return [placer, hearer];
}
ok(checkCrossings(whisperPair(10)).problems.length === 0, 'a whisper heard 10 m away, 20 days later, passes');
ok(checkCrossings(whisperPair(60)).problems.some((p) => /60\.\d m apart/.test(p)), 'a whisper heard 60 m away fails');

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) { console.log('Failures:\n  ' + failures.join('\n  ')); process.exit(1); }
