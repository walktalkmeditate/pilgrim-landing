'use strict';
var fs = require('fs');
var path = require('path');

/* A public id names a route folder, or (since open-pilgrimages grouped routes
   into pilgrimages) a pilgrimage in index.json. The site keeps the public id,
   so its links and its baked darkness and daylight assets never move.
   - "alternatives" (Kumano Kodō, St. Olav Ways): different ways to the same
     shrine; the first section is the route walked, so it is the whole entry.
   - "legs" (Shikoku 88): consecutive parts of one circuit; the pilgrimage is
     all of them, so its distance and figures are the pilgrimage's own, and
     every leg's stages belong to it, in order.
   Either way the pilgrimage's own name is the one shown.

   Shared by both node bakers. Each passes its own `fail(reason)`, so a
   failure still carries the prefix of the baker that hit it; the reasons
   read "missing or invalid <path> — …" like every other bake failure.
   scripts/darkness/bake_darkness.py mirrors this in Python. */
function sourceFor(routeId, routesDir, fail){
  var own = path.join(routesDir, routeId);
  if (fs.existsSync(own)) return { metaDir: own, stageDirs: [own], statsDir: own, pilgrimage: null };
  var indexPath = path.join(routesDir, '..', 'index.json');
  if (!fs.existsSync(indexPath)) return fail('missing or invalid ' + own + ' — no such route, and no index.json to find it as a pilgrimage');
  var index = readIndex(indexPath, fail);
  var pilgrimage = (index.pilgrimages || []).filter(function(p){ return p.id === routeId; })[0];
  if (!pilgrimage || !Array.isArray(pilgrimage.sections) || !pilgrimage.sections.length)
    return fail('missing or invalid ' + own + ' — "' + routeId + '" is neither a route folder nor a pilgrimage with sections in ' + indexPath);
  if (!pilgrimage.name || pilgrimage.name.en === undefined || pilgrimage.name.en === null)
    return fail('missing or invalid ' + indexPath + ' (pilgrimage ' + routeId + ') — required field "name.en" is absent');
  var dirs = pilgrimage.sections.map(function(id){ return path.join(routesDir, id); });
  if (pilgrimage.kind === 'alternatives') return { metaDir: dirs[0], stageDirs: [dirs[0]], statsDir: dirs[0], pilgrimage: pilgrimage };
  if (pilgrimage.kind === 'legs') return { metaDir: dirs[0], stageDirs: dirs, statsDir: null, pilgrimage: pilgrimage };
  return fail('missing or invalid ' + indexPath + ' — pilgrimage "' + routeId + '" has kind ' + JSON.stringify(pilgrimage.kind) + '; only "alternatives" and "legs" are understood');
}

function readIndex(indexPath, fail){
  var raw;
  try { raw = fs.readFileSync(indexPath, 'utf8'); }
  catch (e) { return fail('missing or invalid ' + indexPath + ' — could not read: ' + e.message); }
  try { return JSON.parse(raw); }
  catch (e) { return fail('missing or invalid ' + indexPath + ' — invalid JSON: ' + e.message); }
}

/* The name the site shows for a public id, where it differs from upstream's.
   The site's phrases treat a name as one route ("one … complete", "walked
   the … 3 times"), and St. Olav Ways' plural family name reads wrong there;
   the way its figure and stages describe is the Gudbrandsdalsleden, St.
   Olav's Way in English. Shared so the trail and /daylight say the same. */
var DISPLAY_NAMES = { 'st-olav-ways': "St. Olav's Way" };

function displayName(routeId){
  return Object.prototype.hasOwnProperty.call(DISPLAY_NAMES, routeId) ? DISPLAY_NAMES[routeId] : null;
}

module.exports = { sourceFor: sourceFor, displayName: displayName };
