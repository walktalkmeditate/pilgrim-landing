#!/usr/bin/env node
'use strict';
/* The roads the homepage's collective trail is drawn on.

     node scripts/bake-trail-roads.js           # write assets/trail-roads.json
     node scripts/bake-trail-roads.js --check   # exit 2 if it differs from a fresh bake

   Reads the sibling ../open-pilgrimages (each road's walked line and its
   stages) and two of this repo's own bakes: assets/daylight/<id>.json for
   each stage's time zone, assets/sunpath/temples.json for Shikoku's 88.
   Writes, per road, its line north-up in a box whose longer side is 1000,
   simplified a stage at a time so that every stage starts on a vertex (and
   on Shikoku every temple stands on one), with each stage's km, the places
   it runs between, its reflection, where it starts and its zone.

   The trail lays the collective's total km on a road by the stages' km, so
   a place named is the place the numbers reach. */

var crypto = require('crypto');
var fs = require('fs');
var path = require('path');
var OpenPilgrimages = require('./open-pilgrimages-source.js');

var REPO_ROOT    = path.resolve(__dirname, '..');
var SIBLING_ROOT = path.resolve(REPO_ROOT, '..', 'open-pilgrimages');
var OUT_PATH     = path.join(REPO_ROOT, 'assets', 'trail-roads.json');
var SCHEMA       = '1.0.0';

var ROUTE_IDS = [
  'camino-frances', 'camino-ingles', 'camino-norte', 'camino-portugues',
  'camino-primitivo', 'kumano-kodo', 'shikoku-88', 'st-olav-ways'
];

/* The passport's names, short enough for a stamp. */
var SHORT_NAMES = {
  'camino-frances': 'Francés', 'camino-ingles': 'Inglés', 'camino-norte': 'Norte',
  'camino-portugues': 'Portugués', 'camino-primitivo': 'Primitivo',
  'kumano-kodo': 'Kumano Kodō', 'shikoku-88': 'Shikoku', 'st-olav-ways': 'St. Olav'
};

var BOX = 1000;
/* Simplification tolerance, in box units: a road keeps every bend wider
   than this, about a pixel and a half where the map is drawn largest. */
var TOLERANCE = 1.4;
/* How far a stage's start, or a temple, may lie from the line it is found
   on, and how far past the last one the search may look for it: a stage
   starts within three of the previous stage's lengths, a temple within
   140 km of the one before (the longest gap, 37 to 38, is under 90). */
var ON_LINE_KM = 2.5;
var SEARCH_KM = { stage: 3, temple: 140 };

function die(reason){ process.stderr.write('bake-trail-roads: ' + reason + '\n'); process.exit(1); }

function readJson(fp, label){
  if (!fs.existsSync(fp)) die('missing or invalid ' + fp + ' — ' + label + ' not found');
  var raw;
  try { raw = fs.readFileSync(fp, 'utf8'); }
  catch (e) { die('missing or invalid ' + fp + ' — could not read: ' + e.message); }
  try { return JSON.parse(raw); }
  catch (e) { die('missing or invalid ' + fp + ' — invalid JSON: ' + e.message); }
}

function field(v, name, fp){
  if (v === undefined || v === null || v === '') die('missing or invalid ' + fp + ' — required field "' + name + '" is absent');
  return v;
}

var RAD = Math.PI / 180;
function km(a, b){
  var dLat = (b[1] - a[1]) * RAD;
  var dLon = (b[0] - a[0]) * RAD * Math.cos((a[1] + b[1]) / 2 * RAD);
  return 6371 * Math.hypot(dLat, dLon);
}

function lineOf(dir){
  var main = path.join(dir, 'route.main.geojson');
  var hasMain = fs.existsSync(main);
  var fp = hasMain ? main : path.join(dir, 'route.geojson');
  var g = readJson(fp, 'the walked line');
  var f = g.features;
  if (!Array.isArray(f) || f.length !== 1 || !f[0].geometry || f[0].geometry.type !== 'LineString')
    die('missing or invalid ' + fp + ' — expected one LineString feature');
  var line = f[0].geometry.coordinates.map(function(c){ return [c[0], c[1]]; });
  return hasMain ? line : withoutSpurs(line);
}

/* A road with no route.main.geojson bundles its variants into one line,
   each walked out and back over the same nodes (the Primitivo's line is
   411 km for 263 km of stages). Where the line comes back to a node it has
   already passed, what lies between is a spur, and is cut. */
function withoutSpurs(line){
  var out = [], seen = {};
  var key = function(p){ return p[0].toFixed(6) + ',' + p[1].toFixed(6); };
  line.forEach(function(p){
    var k = key(p);
    if (Object.prototype.hasOwnProperty.call(seen, k)) {
      var back = seen[k];
      for (var t = back + 1; t < out.length; t++) delete seen[key(out[t])];
      out.length = back + 1;
      return;
    }
    seen[k] = out.length;
    out.push(p);
  });
  return out;
}

/* Nearest vertex to `at`, looking forward from `from` no further than
   `reachKm` along the line: a road that passes the same place twice finds
   the passing that comes next. */
function findOnLine(line, along, at, from, reachKm, what){
  var best = -1, bestKm = Infinity;
  for (var i = from; i < line.length && along[i] - along[from] <= reachKm; i++) {
    var d = km(line[i], at);
    if (d < bestKm) { bestKm = d; best = i; }
  }
  if (best === -1 || bestKm > ON_LINE_KM)
    die(what + ' is ' + (best === -1 ? 'past the end of' : bestKm.toFixed(2) + ' km from') + ' its line');
  return best;
}

/* Ramer–Douglas–Peucker, keeping both ends. */
function simplify(pts, tol){
  if (pts.length < 3) return pts.slice();
  var keep = new Array(pts.length).fill(false);
  keep[0] = keep[pts.length - 1] = true;
  var stack = [[0, pts.length - 1]];
  while (stack.length) {
    var span = stack.pop(), a = pts[span[0]], b = pts[span[1]];
    var dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
    var worst = -1, worstD = tol;
    for (var i = span[0] + 1; i < span[1]; i++) {
      var p = pts[i];
      var d = len < 1e-9 ? Math.hypot(p[0] - a[0], p[1] - a[1])
                         : Math.abs(dy * p[0] - dx * p[1] + b[0] * a[1] - b[1] * a[0]) / len;
      if (d > worstD) { worstD = d; worst = i; }
    }
    if (worst !== -1) { keep[worst] = true; stack.push([span[0], worst], [worst, span[1]]); }
  }
  return pts.filter(function(_, i){ return keep[i]; });
}

/* North up, east right, each degree of longitude shortened by the cosine
   of the road's middle latitude, scaled so the longer side is BOX. */
function projector(line){
  var lon0 = Infinity, lon1 = -Infinity, lat0 = Infinity, lat1 = -Infinity;
  line.forEach(function(c){
    if (c[0] < lon0) lon0 = c[0]; if (c[0] > lon1) lon1 = c[0];
    if (c[1] < lat0) lat0 = c[1]; if (c[1] > lat1) lat1 = c[1];
  });
  var k = Math.cos((lat0 + lat1) / 2 * RAD);
  var w = (lon1 - lon0) * k, h = lat1 - lat0;
  var s = BOX / Math.max(w, h);
  return {
    w: Math.round(w * s), h: Math.round(h * s),
    at: function(c){ return [(c[0] - lon0) * k * s, (lat1 - c[1]) * s]; }
  };
}

function round(n, places){ var f = Math.pow(10, places); return Math.round(n * f) / f; }

function bakeRoad(routeId, routesDir, temples){
  var source = OpenPilgrimages.sourceFor(routeId, routesDir, die);
  var line = [], stages = [];
  source.stageDirs.forEach(function(dir){
    var leg = lineOf(dir);
    if (line.length && km(line[line.length - 1], leg[0]) < 0.05) leg = leg.slice(1);
    line = line.concat(leg);
    var fp = path.join(dir, 'stages.json');
    var data = readJson(fp, 'stages.json for ' + routeId);
    if (data.schemaVersion !== SCHEMA) die('missing or invalid ' + fp + ' — schemaVersion must be "' + SCHEMA + '", got ' + JSON.stringify(data.schemaVersion));
    field(data.stages, 'stages', fp).forEach(function(s, i){
      var where = fp + ' (stage ' + i + ')';
      stages.push({
        km: field(s.distanceKm, 'distanceKm', where),
        from: field(s.start && s.start.name && s.start.name.en, 'start.name.en', where),
        to: field(s.end && s.end.name && s.end.name.en, 'end.name.en', where),
        q: (s.interior && s.interior.reflection && s.interior.reflection.en) || null,
        start: field(s.start.coordinates, 'start.coordinates', where),
        end: field(s.end && s.end.coordinates, 'end.coordinates', where)
      });
    });
  });

  var daylightPath = path.join(REPO_ROOT, 'assets', 'daylight', routeId + '.json');
  var daylight = readJson(daylightPath, 'the daylight stages for ' + routeId);
  if (daylight.length !== stages.length)
    die('missing or invalid ' + daylightPath + ' — ' + daylight.length + ' stages, but open-pilgrimages has ' + stages.length + '; re-bake /daylight');

  var along = [0];
  for (var i = 1; i < line.length; i++) along.push(along[i - 1] + km(line[i - 1], line[i]));

  var anchors = [];
  // The road starts where its first stage does; a start point a few metres
  // off the line's first node would otherwise leave a stub before stage 1.
  if (km(line[0], stages[0].start) > ON_LINE_KM) die(routeId + "'s line does not start at its first stage's start (" + stages[0].from + ')');
  stages.forEach(function(s, i){
    if (!i) { anchors.push(0); return; }
    var reach = SEARCH_KM.stage * stages[i - 1].km + 5;
    anchors.push(findOnLine(line, along, s.start, anchors[i - 1], reach, routeId + ' stage ' + i + ' (' + s.from + ')'));
  });
  var last = stages[stages.length - 1];
  if (km(line[line.length - 1], last.end) > ON_LINE_KM) die(routeId + "'s line does not end at its last stage's end (" + last.to + ')');

  var templeAnchors = [];
  if (routeId === 'shikoku-88') {
    if (!temples || temples.length !== 88) die('missing or invalid assets/sunpath/temples.json — expected 88 temples');
    temples.forEach(function(t, i){
      var from = i ? templeAnchors[i - 1] : 0;
      templeAnchors.push(findOnLine(line, along, [t.lon, t.lat], from, SEARCH_KM.temple, 'Temple ' + t.n + ' (' + t.name + ')'));
    });
  }

  /* Simplify between every pair of fixed vertices, so each fixed vertex
     survives and its index in the simplified line can be read off. */
  var P = projector(line);
  var fixed = [0].concat(anchors, templeAnchors, [line.length - 1])
    .filter(function(v, i, all){ return all.indexOf(v) === i; })
    .sort(function(a, b){ return a - b; });
  var pts = [], indexOf = {};
  for (var f = 0; f < fixed.length - 1; f++) {
    var chunk = simplify(line.slice(fixed[f], fixed[f + 1] + 1).map(P.at), TOLERANCE);
    if (!pts.length) { indexOf[fixed[f]] = 0; pts.push(chunk[0]); }
    pts = pts.concat(chunk.slice(1));
    indexOf[fixed[f + 1]] = pts.length - 1;
  }

  var road = {
    short: SHORT_NAMES[routeId] || die('no short name for "' + routeId + '" in SHORT_NAMES'),
    w: P.w, h: P.h,
    pts: [].concat.apply([], pts.map(function(p){ return [Math.round(p[0]), Math.round(p[1])]; })),
    stages: stages.map(function(s, i){
      var tz = field(daylight[i].ianaTz, 'ianaTz', daylightPath + ' (stage ' + i + ')');
      return { v: indexOf[anchors[i]], km: s.km, from: s.from, to: s.to, q: s.q,
               lat: round(s.start[1], 3), lon: round(s.start[0], 3), tz: tz };
    }),
    end: { lat: round(last.end[1], 3), lon: round(last.end[0], 3) }
  };
  if (templeAnchors.length) {
    road.temples = temples.map(function(t, i){ return { n: t.n, name: t.name, v: indexOf[templeAnchors[i]] }; });
  }
  return road;
}

function buildAsset(siblingRoot){
  siblingRoot = siblingRoot || SIBLING_ROOT;
  var routesDir = path.join(siblingRoot, 'routes');
  if (!fs.existsSync(routesDir)) die('missing or invalid ' + routesDir + ' — sibling repo not found');
  var index = readJson(path.join(siblingRoot, 'index.json'), 'the open-pilgrimages index');
  var temples = readJson(path.join(REPO_ROOT, 'assets', 'sunpath', 'temples.json'), 'the 88 temples').temples;
  var roads = {};
  ROUTE_IDS.forEach(function(id){ roads[id] = bakeRoad(id, routesDir, temples); });
  var version = crypto.createHash('sha256').update(JSON.stringify(roads)).digest('hex').slice(0, 12);
  return {
    version: version,
    source: { repo: 'walktalkmeditate/open-pilgrimages', release: index.release || null, license: 'ODbL-1.0' },
    roads: roads
  };
}

/* One road per line block, its points on one line, keeps a re-bake's diff
   to the roads that changed. */
function serialize(asset){
  var ids = Object.keys(asset.roads);
  var body = ids.map(function(id){
    var r = asset.roads[id];
    var rest = Object.assign({}, r);
    delete rest.pts; delete rest.stages; delete rest.temples;
    var lines = ['    ' + JSON.stringify(id) + ': {'];
    Object.keys(rest).forEach(function(k){ lines.push('      ' + JSON.stringify(k) + ': ' + JSON.stringify(rest[k]) + ','); });
    lines.push('      "stages": [\n' + r.stages.map(function(s){ return '        ' + JSON.stringify(s); }).join(',\n') + '\n      ],');
    if (r.temples) lines.push('      "temples": ' + JSON.stringify(r.temples) + ',');
    lines.push('      "pts": ' + JSON.stringify(r.pts));
    return lines.join('\n') + '\n    }';
  }).join(',\n');
  return '{\n  "version": ' + JSON.stringify(asset.version) + ',\n  "source": ' + JSON.stringify(asset.source) +
    ',\n  "roads": {\n' + body + '\n  }\n}\n';
}

function main(){
  var text = serialize(buildAsset());
  if (process.argv.indexOf('--check') !== -1) {
    var now = fs.existsSync(OUT_PATH) ? fs.readFileSync(OUT_PATH, 'utf8') : '';
    if (now !== text) { process.stderr.write('bake-trail-roads: assets/trail-roads.json is out of date; run node scripts/bake-trail-roads.js\n'); process.exit(2); }
    process.stdout.write('  trail-roads.json is current\n');
    return;
  }
  fs.writeFileSync(OUT_PATH, text, 'utf8');
  var parsed = JSON.parse(text);
  process.stdout.write('  trail-roads.json — ' + Object.keys(parsed.roads).map(function(id){
    return id + ' ' + parsed.roads[id].pts.length / 2;
  }).join(', ') + ' points @ ' + parsed.version + '\n');
}

if (typeof module !== 'undefined' && module.exports) module.exports = {
  buildAsset: buildAsset, serialize: serialize, simplify: simplify, withoutSpurs: withoutSpurs, ROUTE_IDS: ROUTE_IDS, SHORT_NAMES: SHORT_NAMES
};
if (require.main === module) main();
