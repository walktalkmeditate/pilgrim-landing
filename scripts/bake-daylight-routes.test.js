'use strict';
var fs = require('fs');
var os = require('os');
var path = require('path');
var spawnSync = require('child_process').spawnSync;
var B = require('./bake-daylight-routes');
var passed = 0, failed = 0, failures = [];
function ok(c, label){ if(c){passed++;console.log('  ✓ '+label);} else {failed++;failures.push(label);console.log('  ✗ '+label);} }
function eq(a, e, label){ ok(a === e, label + '  (' + JSON.stringify(a) + ' vs ' + JSON.stringify(e) + ')'); }

var BAKER       = path.resolve(__dirname, 'bake-daylight-routes');
var REPO        = path.resolve(__dirname, '..');
var ROUTES_DIR  = path.resolve(REPO, '..', 'open-pilgrimages', 'routes');
var DAYLIGHT    = path.join(REPO, 'assets', 'daylight');
var DARKNESS    = path.join(REPO, 'assets', 'darkness');
var COMMITTED_META = JSON.parse(fs.readFileSync(path.join(DAYLIGHT, 'route-meta.json'), 'utf8'));

function inSubprocess(code){
  return spawnSync(process.execPath, ['-e', 'var B = require(' + JSON.stringify(BAKER) + '); ' + code], { encoding: 'utf8' });
}

console.log('\n=== --only ===\n');
eq(B.parseOnly([]), null, 'no --only bakes every route');
eq(JSON.stringify(B.parseOnly(['--only', 'st-olav-ways'])), '["st-olav-ways"]', '--only names one route');
eq(JSON.stringify(B.parseOnly(['--only', 'st-olav-ways,camino-ingles'])), '["st-olav-ways","camino-ingles"]', '--only takes a comma list');
var unknown = inSubprocess("B.parseOnly(['--only', 'camino-nowhere'])");
ok(unknown.status !== 0 && /camino-nowhere/.test(unknown.stderr), 'fail-loud: --only with an unknown id names it');
var bare = inSubprocess("B.parseOnly(['--only'])");
ok(bare.status !== 0 && /--only needs a route id/.test(bare.stderr), 'fail-loud: --only with no id says so');

console.log('\n=== St. Olav Ways ===\n');
ok(B.ROUTE_IDS.indexOf('st-olav-ways') !== -1, 'st-olav-ways is a daylight route');
eq(B.ROUTE_TZ['st-olav-ways'], 'Europe/Oslo', 'st-olav-ways keeps Oslo time');
var olav = B.bakeRoute('st-olav-ways', ROUTES_DIR);
eq(olav.length, 24, 'st-olav-ways resolves through index.json to its 24 Gudbrandsdalsleden stages');
ok(olav.every(function(s, i){ return s.index === i && s.ianaTz === 'Europe/Oslo'; }), 'every stage numbered in order, on Oslo time');
eq(olav[23].nameEn, 'Heggen to Nidarosdomen', 'the last stage ends at Nidaros Cathedral');
ok(olav[23].startLat > 63, 'the last stage starts above 63°N  (' + olav[23].startLat + ')');
ok(olav.some(function(s){ return s.waypoints.length > 0; }), 'its sacred sites are on the stages');
eq(fs.readFileSync(path.join(DAYLIGHT, 'st-olav-ways.json'), 'utf8'), JSON.stringify(olav, null, 2) + '\n',
   'committed st-olav-ways.json is byte-identical to a fresh bake');

console.log('\n=== a pilgrimage of legs is one numbered sequence ===\n');
var root = fs.mkdtempSync(path.join(os.tmpdir(), 'bd-'));
try {
  var routes = path.join(root, 'routes');
  function leg(id, stageNames, siteStage, siteKm){
    var dir = path.join(routes, id); fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'stages.json'), JSON.stringify({ schemaVersion: '1.0.0', stages: stageNames.map(function(n, i){
      return { index: i, name: { en: n }, start: { coordinates: [133 + i, 33, 0] }, distanceKm: 20, elevationGainMeters: 100 };
    }) }));
    fs.writeFileSync(path.join(dir, 'waypoints.geojson'), JSON.stringify({ type: 'FeatureCollection', features: [
      { type: 'Feature', properties: { type: 'sacred_site', name: id + ' temple', stageIndex: siteStage, kmFromStart: siteKm } },
      { type: 'Feature', properties: { type: 'sacred_site', name: id + ' unplaced shrine', stageIndex: siteStage } }
    ] }));
  }
  leg('shikoku-88-awa', ['a0', 'a1'], 1, 25);
  leg('shikoku-88-tosa', ['t0', 't1', 't2'], 2, 47);
  fs.writeFileSync(path.join(root, 'index.json'), JSON.stringify({ pilgrimages: [
    { id: 'shikoku-88', name: { en: 'Shikoku 88' }, kind: 'legs', sections: ['shikoku-88-awa', 'shikoku-88-tosa'], distanceKm: 100 }
  ] }));
  var sh = B.bakeRoute('shikoku-88', routes);
  eq(sh.map(function(s){ return s.index + ':' + s.nameEn; }).join(' '), '0:a0 1:a1 2:t0 3:t1 4:t2', 'legs: stages run on from leg to leg');
  eq(sh[1].waypoints.length + ':' + sh[4].waypoints.length, '1:1', 'legs: each leg\'s sites stay on its own stages, and a site with no kmFromStart is left out');
  eq(sh[4].waypoints[0] && sh[4].waypoints[0].name, 'shikoku-88-tosa temple', 'legs: the second leg\'s last stage keeps its site');
  eq(sh[1].waypoints[0] && sh[1].waypoints[0].kmFromStart, 5, 'legs: a site 25 km along its leg is 5 km into that leg\'s second 20 km stage');
  eq(sh[4].waypoints[0] && sh[4].waypoints[0].kmFromStart, 7, 'legs: km restart with each leg — 47 km along the second leg is 7 km into its third stage');
} finally { fs.rmSync(root, { recursive: true, force: true }); }

console.log('\n=== sacred sites come from the stage packages ===\n');
var waysRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'bd-ways-'));
try {
  var waysRoutes = path.join(waysRoot, 'routes');
  var dir = path.join(waysRoutes, 'camino-frances');
  fs.mkdirSync(path.join(dir, 'ways'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'stages.json'), JSON.stringify({ schemaVersion: '1.0.0', stages: [0, 1].map(function(i){
    return { index: i, name: { en: 's' + i }, start: { coordinates: [-2, 42, 0] }, distanceKm: 20, elevationGainMeters: 100 };
  }) }));
  fs.writeFileSync(path.join(dir, 'waypoints.geojson'), JSON.stringify({ type: 'FeatureCollection', features: [
    { type: 'Feature', id: 'wp-church', properties: { type: 'sacred_site', name: 'Church', stageIndex: 0, kmFromStart: 99 } },
    { type: 'Feature', id: 'wp-chapel', properties: { type: 'sacred_site', name: 'Chapel', stageIndex: 1, kmFromStart: 99 } },
    { type: 'Feature', id: 'wp-hermitage', properties: { type: 'sacred_site', name: 'Hermitage', stageIndex: 1, kmFromStart: 99 } },
    { type: 'Feature', id: 'wp-town', properties: { type: 'town', name: 'Town', stageIndex: 0, kmFromStart: 5 } }
  ] }));
  function pkg(i, moments){
    fs.writeFileSync(path.join(dir, 'ways', 'stage-0' + i + '.json'), JSON.stringify({ stage: { index: i }, moments: moments }));
  }
  pkg(0, [{ id: 'stage-start', frac: 0 }, { id: 'wp-town', frac: 0.25 }, { id: 'wp-church', frac: 0.5 }]);
  pkg(1, [{ id: 'wp-chapel', frac: 0.1 }, { id: 'wp-hermitage', frac: 0.15 }, { id: 'stage-end', frac: 1 }]);
  var fr = B.bakeRoute('camino-frances', waysRoutes);
  eq(JSON.stringify(fr[0].waypoints), '[{"name":"Church","kmFromStart":10}]',
     'a sacred site is placed at frac × the stage\'s distance, not at its waypoints.geojson km; a town is not a sacred site');
  eq(JSON.stringify(fr[1].waypoints), '[{"name":"Hermitage","kmFromStart":3}]',
     'the 3 km thinning still applies, keeping the later site the stage reaches; a stage-end moment with no waypoint is not a site');
  fs.unlinkSync(path.join(dir, 'ways', 'stage-01.json'));
  var partial = inSubprocess('B.bakeRoute("camino-frances", ' + JSON.stringify(waysRoutes) + ')');
  ok(partial.status !== 0 && /1 stage packages for 2 stages/.test(partial.stderr), 'fail-loud: a partial set of stage packages is refused');
} finally { fs.rmSync(waysRoot, { recursive: true, force: true }); }

console.log('\n=== route-meta ===\n');
var emptyDarkness = fs.mkdtempSync(path.join(os.tmpdir(), 'bd-dark-'));
try {
  var kept = B.buildRouteMeta({ only: ['st-olav-ways'], existing: COMMITTED_META, metaPath: 'route-meta.json',
                                routesDir: ROUTES_DIR, darknessDir: emptyDarkness });
  eq(kept.length, B.ROUTE_IDS.length, 'one entry per route');
  ok(kept.every(function(e){ return e.darkness === false; }), 'darkness is refreshed for every entry, the kept ones too');
  var stripped = kept.filter(function(e){ return e.id !== 'st-olav-ways'; }).map(function(e){ var c = Object.assign({}, e); delete c.darkness; return c; });
  var committedStripped = COMMITTED_META.filter(function(e){ return e.id !== 'st-olav-ways'; }).map(function(e){ var c = Object.assign({}, e); delete c.darkness; return c; });
  eq(JSON.stringify(stripped), JSON.stringify(committedStripped), '--only keeps every other entry exactly as committed');
  var missing = inSubprocess("B.buildRouteMeta({ only: ['st-olav-ways'], existing: [], metaPath: 'route-meta.json', routesDir: " +
                             JSON.stringify(ROUTES_DIR) + ", darknessDir: " + JSON.stringify(emptyDarkness) + " })");
  ok(missing.status !== 0 && /shikoku-88/.test(missing.stderr), 'fail-loud: an entry --only would keep but cannot find names itself');
} finally { fs.rmSync(emptyDarkness, { recursive: true, force: true }); }

var olavMeta = COMMITTED_META.filter(function(e){ return e.id === 'st-olav-ways'; })[0];
ok(olavMeta && olavMeta.nameEn === "St. Olav's Way" && olavMeta.distanceKm === 643 && olavMeta.country === 'NO' && olavMeta.ianaTz === 'Europe/Oslo',
   'committed route-meta carries St. Olav Ways  (' + JSON.stringify(olavMeta) + ')');
ok(COMMITTED_META.every(function(e){ return e.darkness === fs.existsSync(path.join(DARKNESS, e.id + '.json')); }),
   'committed route-meta marks darkness exactly where assets/darkness/<id>.json exists');
eq(olavMeta && olavMeta.darkness, true, 'St. Olav Ways has its darkness artifact since the 2025 re-bake');

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) { failures.forEach(function(f){{
  const D = require('./bake-daylight-routes').decimate;
  const pt = (name, km) => ({ name, kmFromStart: km });
  const k = D({ 3: [pt('Hosshinmon', 0), pt('Mizunomi', 2.5), pt('Fushiogami', 5.1), pt('Oyunohara', 6.9), pt('Hongu Taisha', 7.5)] })[3].map((w) => w.name);
  ok(k[k.length - 1] === 'Hongu Taisha' && k.indexOf('Oyunohara') === -1, 'a stage keeps the site it arrives at, in place of the one just before it  (' + k.join(', ') + ')');
  const two = D({ 0: [pt('Start', 0), pt('End', 1.2)] })[0].map((w) => w.name);
  ok(two.join() === 'Start,End', 'a stage keeps both its opening and arriving site when they are close  (' + two.join() + ')');
  const far = D({ 1: [pt('A', 0), pt('B', 4), pt('C', 9)] })[1].map((w) => w.name);
  ok(far.join() === 'A,B,C', 'spaced sites are all kept');
}

console.log('  - '+f);}); process.exit(1); }
