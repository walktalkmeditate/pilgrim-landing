import { strict as assert } from 'node:assert';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { compareTurnings, directionsFor, localDay, planEvening, stageName } from './sunpath-horizon-model.mjs';

const require = createRequire(import.meta.url);
const math = require('./sunpath-math.js');
const sky = require('./sunpath-sky.js');
const catalog = require('../assets/sunpath/bright-stars.json');
const chicago = { lat: 41.88, lon: -87.63, timeZone: 'America/Chicago' };

test('viewing window keeps the featured star above 20° after the sun passes 12° below the horizon', () => {
  const now = new Date('2026-12-20T19:00:00Z');
  const plan = planEvening(catalog, chicago, now, null, math, sky);
  const { sighting, selected, trail, from, to, sunset } = plan;
  assert.ok(sighting.name);
  assert.ok(+sunset > from && +sunset < to);
  assert.ok(sighting.start >= now && +sighting.end < to);
  assert.ok(sighting.end - sighting.start >= 30 * 60000);
  for (let t = +sighting.start; t <= +sighting.end; t += 60000) {
    const date = new Date(t);
    assert.ok(sky.solarHorizontal(date, chicago.lat, chicago.lon, math.subsolarPoint).altitude <= -12);
    assert.ok(sky.horizontal(selected, date, chicago.lat, chicago.lon).altitude >= 20);
  }
  assert.match(directionsFor(sighting, trail), /west/);
  assert.equal(stageName(sky.solarHorizontal(new Date(+sunset + 140 * 60000),
    chicago.lat, chicago.lon, math.subsolarPoint).altitude), 'Night');
});

test('predawn uses the ongoing evening while it has a viewing window', () => {
  const now = new Date('2026-12-21T10:00:00Z');
  const plan = planEvening(catalog, chicago, now, null, math, sky);
  assert.ok(plan.sunset < now);
  assert.ok(plan.sighting.start >= now);
  assert.equal(plan.day, Date.UTC(2026, 11, 20));
});

test('turning day uses the civil date at the selected place across the date line', () => {
  const date = new Date('2026-06-21T12:00:00Z');
  const place = { lat: 1.87, lon: -157.40, timeZone: 'Pacific/Kiritimati' };
  const plan = planEvening(catalog, place, new Date('2026-12-20T12:00:00Z'), date, math, sky);
  assert.equal(localDay(plan.sunset, place.timeZone), Date.UTC(2026, 5, 22));
  assert.ok(+plan.sunset > plan.from && +plan.sunset < plan.to);
});

test('polar daylight retains a usable slider and offers no dark viewing window', () => {
  const midnightSun = { lat: 69.65, lon: 18.96, timeZone: 'Europe/Oslo' };
  const plan = planEvening(catalog, midnightSun, new Date('2026-06-21T12:00:00Z'), null, math, sky);
  assert.equal(plan.sunset, null);
  assert.equal(plan.daylight, 24);
  assert.ok(plan.to > plan.from);
  assert.equal(plan.sighting.tooBright, true);
  assert.equal(plan.sighting.start, undefined);
});

test('turning comparison reverses the longest day in the Southern Hemisphere', () => {
  const dates = Object.fromEntries([
    ['march', '2026-03-20T14:45:57Z'], ['june', '2026-06-21T08:24:29Z'],
    ['september', '2026-09-23T00:05:11Z'], ['december', '2026-12-21T20:50:13Z']
  ].map(([key, date]) => [key, new Date(date)]));
  const north = compareTurnings(chicago, dates, math, sky);
  const south = compareTurnings({ lat: -33.87, lon: 151.21 }, dates, math, sky);
  assert.ok(north[1].daylight > north[3].daylight);
  assert.ok(south[1].daylight < south[3].daylight);
  assert.ok(north[1].bearing < 90 && north[3].bearing > 90);
  assert.deepEqual(compareTurnings({ lat: 80, lon: 0 }, dates, math, sky)
    .filter(row => row.bearing == null).map(row => row.daylight), [24, 0]);
});
