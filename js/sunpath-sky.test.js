'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const catalog = require('../assets/sunpath/bright-stars.json');
const math = require('./sunpath-math.js');
const sky = require('./sunpath-sky.js');

function from(instant, lat, lon) {
  return sky.findSighting(catalog, new Date(instant), lat, lon, math.subsolarPoint);
}

test('star coordinates distinguish a rising star in the east from a setting star in the west', () => {
  const j2000 = new Date('2000-01-01T12:00:00Z');
  const longitude = -18.697375 * 15;
  const east = sky.horizontal([6000, 0], j2000, 0, longitude);
  const west = sky.horizontal([30000, 0], j2000, 0, longitude);
  assert.ok(Math.abs(east.altitude - 30) < 0.01);
  assert.ok(Math.abs(west.altitude - 30) < 0.01);
  assert.equal(east.azimuth, 90);
  assert.equal(west.azimuth, 270);
});

test('daytime requests find a star after twilight in both hemispheres', () => {
  for (const [instant, lat, lon] of [
    ['2026-12-20T18:00:00Z', 41.88, -87.63],
    ['2026-06-21T02:00:00Z', -33.87, 151.21]
  ]) {
    const sighting = from(instant, lat, lon);
    assert.ok(catalog.sightings[sighting.name] !== undefined);
    assert.ok(sighting.date > new Date(instant));
    assert.ok(sighting.altitude >= 20);
    const sun = math.subsolarPoint(sighting.date);
    const distance = math.greatCircleKm(lat, lon, sun.lat, sun.lon);
    assert.ok(90 - distance / math.EARTH_R_KM * 180 / Math.PI <= -12);
  }
});

test('a predawn request uses the current night when possible', () => {
  const instant = '2026-12-21T10:00:00Z';
  const sighting = from(instant, 41.88, -87.63);
  assert.ok(sighting.date >= new Date(instant));
  assert.ok(sighting.date < new Date('2026-12-21T12:00:00Z'));
});

test('polar daylight yields no sighting, and polar night can suggest Polaris overhead', () => {
  assert.deepEqual(from('2026-06-21T12:00:00Z', 69.65, 18.96), { tooBright: true });
  const sighting = from('2026-12-20T12:00:00Z', 90, 0);
  assert.equal(sighting.name, 'Polaris');
  assert.ok(sighting.altitude > 85);
});
