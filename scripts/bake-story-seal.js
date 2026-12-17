#!/usr/bin/env node
/* Bakes the goshuin that scene 07 of the walk story presses into the
 * line's closing ring: the app's own seal (js/seal-core.js, the one the
 * walkers' pages press), hashed from the story's one walk.
 *
 *   node scripts/bake-story-seal.js           prints each geometry's markup to paste
 *   node scripts/bake-story-seal.js --json    prints the walk, its hash and labels
 *
 * The walk is imaginary but told once: Tanabe, October 16 2026, out at
 * 06:12, 3.60 km, 2:41:08, rising from 92 m to 341 m, the numbers the
 * story's phones show. Its route traces the summary map's line in scene
 * 07, so the seal is the fingerprint of the walk the reader just saw.
 * Baked rather than drawn on load, so the stacked story, which runs no
 * script, shows it too; js/walk-story-markup.test.js holds the page to
 * this output.
 */

'use strict';

const crypto = require('crypto');
const SealCore = require('../js/seal-core.js');
const Moon = require('../js/moon.js');

// SealCore's outer ring is 0.44 of its size; its strokes are fixed
// widths, so the seal is drawn at the size it shows, never scaled down
// to it, or its rings would thin to hairlines beside the line.
const OUTER = 0.44;

// Scene 07's summary map line (index.html, .ws-summary-path), in its
// 390 × 320 box, laid onto the ground at Tanabe at 11.6 m a unit, so
// its 311 units are the walk's 3.60 km.
const SUMMARY = [[72, 262], [90, 250], [106, 244], [120, 230], [138, 222], [154, 206], [172, 198], [186, 184],
  [206, 176], [222, 160], [242, 152], [260, 140], [278, 134], [296, 120], [314, 110], [330, 96]];
const ORIGIN = { lat: 33.7365, lon: 135.3775 };
const M_PER_UNIT = 11.6;
// The elevation the summary draws, 92 m to 341 m, one height per point.
const ALTS = [92, 101, 113, 128, 141, 158, 172, 190, 205, 226, 244, 263, 281, 302, 322, 341];

const WALK = {
  timeZone: 'Asia/Tokyo',
  start: '2026-10-15T21:12:00Z',
  distance: 3600,
  durations: { walk: 8288, talk: 480, meditate: 900 },
  route: SUMMARY.map(function (p, i) {
    const north = (262 - p[1]) * M_PER_UNIT;
    const east = (p[0] - 72) * M_PER_UNIT;
    return {
      lat: +(ORIGIN.lat + north / 110950).toFixed(5),
      lon: +(ORIGIN.lon + east / (111320 * Math.cos(ORIGIN.lat * Math.PI / 180))).toFixed(5),
      alt: ALTS[i]
    };
  })
};

// Each geometry's ring: the centre of scene 07's closing loop, and the
// radius of the seal pressed inside it.
const GEOMETRIES = {
  landscape: { centre: [515, 770], sealR: 38 },
  portrait: { centre: [160, 810], sealR: 17 }
};

function sealWalk(walk) {
  const d = walk.durations;
  return {
    route: walk.route,
    distance: walk.distance,
    activeDuration: d.walk + d.talk + d.meditate,
    meditateDuration: d.meditate,
    talkDuration: d.talk,
    startDate: walk.start
  };
}

function bake(walk) {
  const sw = sealWalk(walk);
  const hash = crypto.createHash('sha256').update(SealCore.hashInput(sw)).digest('hex');
  const labels = SealCore.labels(walk.start, walk.timeZone);
  const phase = Moon.getMoonPhase(new Date(walk.start));
  return { walk: sw, hash: hash, labels: labels, phase: phase };
}

// The seal's own drawing, without its <svg> wrapper or hover tips, set
// in the ring: the outer group places it, .ws-seal takes the press
// (css/walk-story.css), and the inner group centres it.
function svgFor(baked, geometry) {
  const g = GEOMETRIES[geometry];
  const size = +(g.sealR / OUTER).toFixed(2);
  const svg = SealCore.svg(baked.walk, baked.hash, {
    idPrefix: 'ws-seal-' + geometry.charAt(0),
    size: size,
    top: baked.labels.top,
    bottom: baked.labels.bottom,
    moon: { phase: baked.phase, shadow: '#1D1725', shadowClass: 'ws-seal-moon-shadow' }
  });
  const body = svg.slice(svg.indexOf('>') + 1, svg.lastIndexOf('</svg>'))
    .replace(/ data-seal-tip="[^"]*"/g, '')
    .replace(/class="seal-el /g, 'class="')
    .replace(/\n/g, '');
  return '<g transform="translate(' + g.centre[0] + ' ' + g.centre[1] + ')"><g class="ws-seal">' +
    '<g transform="translate(-' + size / 2 + ' -' + size / 2 + ')">' + body + '</g></g></g>';
}

if (require.main === module) {
  const baked = bake(WALK);
  if (process.argv.indexOf('--json') !== -1) {
    console.log(JSON.stringify(baked, null, 2));
  } else {
    Object.keys(GEOMETRIES).forEach(function (geometry) {
      console.log('<!-- ' + geometry + ' -->\n' + svgFor(baked, geometry) + '\n');
    });
  }
}

module.exports = { WALK: WALK, GEOMETRIES: GEOMETRIES, OUTER: OUTER, bake: bake, svgFor: svgFor };
