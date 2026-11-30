import { readFileSync, readdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { localDate } from './walk-schema.mjs';

const DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', 'assets/sunpath/turnings');
const TURNINGS = readdirSync(DIR).filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(readFileSync(resolve(DIR, f), 'utf8')))
  .map((t) => ({ key: `${t.year}-${t.key}`, name: t.key.replace('-', ' '), instantUTC: t.instantUTC }));

// The turning whose instant falls on this local date in this zone, or null.
export function turningForDate(date, timeZone) {
  const hit = TURNINGS.find((t) => localDate(t.instantUTC, timeZone) === date);
  return hit ? { key: hit.key, name: hit.name } : null;
}
