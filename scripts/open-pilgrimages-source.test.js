'use strict';
var fs = require('fs');
var os = require('os');
var path = require('path');
var S = require('./open-pilgrimages-source.js');
var passed = 0, failed = 0, failures = [];
function ok(c, label){ if(c){passed++;console.log('  ✓ '+label);} else {failed++;failures.push(label);console.log('  ✗ '+label);} }

function Failure(reason){ this.reason = reason; }
function fail(reason){ throw new Failure(reason); }
function failureOf(fn){ try { fn(); return null; } catch (e) { if (e instanceof Failure) return e.reason; throw e; } }

function withSibling(index, fn){
  var root = fs.mkdtempSync(path.join(os.tmpdir(), 'ops-'));
  try {
    var routes = path.join(root, 'routes');
    ['camino-frances', 'kumano-kodo-nakahechi', 'kumano-kodo-iseji', 'shikoku-88-awa', 'shikoku-88-tosa'].forEach(function(id){
      fs.mkdirSync(path.join(routes, id), { recursive: true });
    });
    if (index !== null) fs.writeFileSync(path.join(root, 'index.json'), typeof index === 'string' ? index : JSON.stringify(index));
    fn(routes);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
}
var INDEX = { pilgrimages: [
  { id: 'kumano-kodo', name: { en: 'Kumano Kodō' }, kind: 'alternatives', sections: ['kumano-kodo-nakahechi', 'kumano-kodo-iseji'] },
  { id: 'shikoku-88', name: { en: 'Shikoku 88' }, kind: 'legs', sections: ['shikoku-88-awa', 'shikoku-88-tosa'] },
  { id: 'loop-way', name: { en: 'Loop' }, kind: 'loop', sections: ['camino-frances'] },
  { id: 'nameless', kind: 'alternatives', sections: ['camino-frances'] }
] };

console.log('\n=== open-pilgrimages source resolution ===\n');
withSibling(INDEX, function(routes){
  var own = S.sourceFor('camino-frances', routes, fail);
  ok(own.metaDir === path.join(routes, 'camino-frances') && own.pilgrimage === null, 'a route folder resolves to itself');

  var k = S.sourceFor('kumano-kodo', routes, fail);
  ok(k.metaDir === path.join(routes, 'kumano-kodo-nakahechi'), 'alternatives: metadata from the first section');
  ok(k.stageDirs.length === 1 && k.statsDir === k.metaDir, 'alternatives: only the first section\'s stages and stats');
  ok(k.pilgrimage && k.pilgrimage.name.en === 'Kumano Kodō', 'alternatives: carries the pilgrimage');

  var sh = S.sourceFor('shikoku-88', routes, fail);
  ok(sh.stageDirs.join() === [path.join(routes, 'shikoku-88-awa'), path.join(routes, 'shikoku-88-tosa')].join(), 'legs: every leg\'s stages, in order');
  ok(sh.statsDir === null, 'legs: no single section\'s stats stand for the circuit');

  var loop = failureOf(function(){ S.sourceFor('loop-way', routes, fail); });
  ok(/loop-way/.test(loop || '') && /"loop"/.test(loop || ''), 'an unknown kind names the pilgrimage and the kind');
  ok(/^missing or invalid /.test(loop || ''), 'failures share the bakers\' "missing or invalid" wording');
  var nameless = failureOf(function(){ S.sourceFor('nameless', routes, fail); });
  ok(/name\.en/.test(nameless || ''), 'a pilgrimage without an English name fails');
  var unknown = failureOf(function(){ S.sourceFor('no-such-way', routes, fail); });
  ok(/no-such-way/.test(unknown || '') && /neither a route folder nor a pilgrimage/.test(unknown || ''), 'an unknown id names itself');
});
withSibling(null, function(routes){
  ok(/no index\.json/.test(failureOf(function(){ S.sourceFor('kumano-kodo', routes, fail); }) || ''), 'no index.json: says so');
});
withSibling('{not json', function(routes){
  ok(/invalid JSON/.test(failureOf(function(){ S.sourceFor('kumano-kodo', routes, fail); }) || ''), 'a broken index.json: says so');
});

console.log('\n=== displayName ===\n');
ok(S.displayName('st-olav-ways') === "St. Olav's Way", 'st-olav-ways shows as St. Olav\'s Way, on the trail and on /daylight alike');
ok(S.displayName('camino-frances') === null, 'a route with no override keeps its own name (null)');
ok(S.displayName('toString') === null, 'an id that names an Object.prototype member is not an override');

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) { failures.forEach(function(f){console.log('  - '+f);}); process.exit(1); }
