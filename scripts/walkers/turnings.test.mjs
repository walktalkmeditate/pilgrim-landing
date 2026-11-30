// Run via: node scripts/walkers/turnings.test.mjs
import { readFileSync, readdirSync } from 'node:fs';
import { turningForDate } from './turnings.mjs';
import { localDate } from './walk-schema.mjs';
let passed = 0, failed = 0;
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; console.log('  ✗ ' + l); } };

const src = new URL('../../walkers/_src/', import.meta.url);
const turningOf = (slug) => {
  const w = JSON.parse(readFileSync(new URL(`${slug}/walk.json`, src), 'utf8'));
  return turningForDate(localDate(w.start, w.place.timeZone), w.place.timeZone);
};
const slugs = readdirSync(src, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);

const amara = turningOf('amara');
ok(amara && amara.key === '2026-autumn-equinox' && amara.name === 'autumn equinox', 'Amara walks on the autumn equinox');
const walter = turningOf('walter');
ok(walter && walter.key === '2026-winter-solstice' && walter.name === 'winter solstice', 'Walter walks on the winter solstice');
const others = slugs.filter((s) => s !== 'amara' && s !== 'walter');
ok(others.length === 10 && others.every((s) => turningOf(s) === null), 'the other ten walk on no turning');
ok(turningForDate('2026-09-22', 'America/New_York') !== null && turningForDate('2026-09-22', 'UTC') === null, 'the date is read in the walk\'s own zone');
console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
