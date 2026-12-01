'use strict';
var fs = require('fs');
var path = require('path');
var C = require('./collective-trail.js');
var passed = 0, failed = 0, failures = [];
function ok(c, label){ if(c){passed++;console.log('  ✓ '+label);} else {failed++;failures.push(label);console.log('  ✗ '+label);} }
function eq(a, e, label){ ok(a === e, label + '  (' + JSON.stringify(a) + ' vs ' + JSON.stringify(e) + ')'); }

console.log('\n=== trail labels ===\n');
/* The trail's SVG has a fixed 1000×180 viewBox, scaled to fit, so a label's
   box in user units is the same at every width the trail renders. The test
   lays the real asset's routes out along the real path, at collective
   totals from the first kilometre to far past the longest route, and checks
   the boxes with its own measure: 9px Lato runs about 4.3 user units a
   character (4.6 here, to err wide), 9 above the baseline and 2 below. */
var REAL = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'assets', 'collective-routes.json'), 'utf8'));
function flatten(segments){
  var pts = [], len = 0, prev = null;
  segments.forEach(function(s){
    for (var i = 0; i <= 200; i++){
      var t = i / 200, u = 1 - t;
      var x = u*u*u*s[0][0] + 3*u*u*t*s[1][0] + 3*u*t*t*s[2][0] + t*t*t*s[3][0];
      var y = u*u*u*s[0][1] + 3*u*u*t*s[1][1] + 3*u*t*t*s[2][1] + t*t*t*s[3][1];
      if (prev) len += Math.hypot(x - prev[0], y - prev[1]);
      pts.push({ x: x, y: y, at: len }); prev = [x, y];
    }
  });
  return { pts: pts, length: len };
}
function pointAt(flat, frac){
  var target = flat.length * frac;
  for (var i = 0; i < flat.pts.length; i++) if (flat.pts[i].at >= target) return flat.pts[i];
  return flat.pts[flat.pts.length - 1];
}
function textBox(x, baseline, width){ return { x0: x - width / 2, x1: x + width / 2, y0: baseline - 9, y1: baseline + 2 }; }
function dotBox(x, y, r){ return { x0: x - r, x1: x + r, y0: y - r, y1: y + r }; }
function overlaps(a, b){ return a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1; }

var clashes = [], outOfView = [], acrossLine = [], sweeps = 0, crowded = 0;
for (var total = 0; total <= 6000; total += 5) {
  var geo = C.trailGeometry(total);
  var flat = flatten(geo.segments);
  var markers = C.reachedRoutes(REAL, total, geo).map(function(r){
    var p = pointAt(flat, r.frac);
    return { x: p.x, y: p.y, name: r.name, width: r.name.length * 4.6 };
  });
  var head = geo.pts[geo.pts.length - 1];
  var placed = C.layoutTrailLabels(markers, [dotBox(head[0], head[1], 12)].concat(C.trailLineBoxes(geo)));
  sweeps++;
  if (markers.length >= 6) crowded++;
  var boxes = placed.map(function(p, i){ return textBox(p.x, p.y, markers[i].width); });
  var dots = markers.map(function(m){ return dotBox(m.x, m.y, 3); }).concat([dotBox(head[0], head[1], 4)]);
  boxes.forEach(function(b, i){
    if (flat.pts.some(function(p){ return p.x > b.x0 && p.x < b.x1 && p.y > b.y0 && p.y < b.y1; })) acrossLine.push(total + ' km: ' + markers[i].name);
    if (b.y0 < 0 || b.y1 > C.TRAIL_H) outOfView.push(total + ' km: ' + markers[i].name);
    boxes.forEach(function(o, j){ if (j > i && overlaps(b, o)) clashes.push(total + ' km: ' + markers[i].name + ' / ' + markers[j].name); });
    dots.forEach(function(d){ if (overlaps(b, d)) clashes.push(total + ' km: ' + markers[i].name + ' / a marker'); });
  });
}
ok(crowded > 100, 'the sweep is not vacuous: ' + crowded + ' of ' + sweeps + ' totals carry six or more labels');
eq(clashes.slice(0, 5).join('; '), '', 'no two labels, and no label and marker, overlap at any collective total');
eq(acrossLine.length + ' — ' + acrossLine.slice(0, 5).join('; '), '0 — ', 'no label sits across the trail\'s line');
eq(outOfView.slice(0, 5).join('; '), '', 'every label stays inside the 180-unit-tall view');
var g1206 = C.trailGeometry(1206), f1206 = flatten(g1206.segments);
var m1206 = C.reachedRoutes(REAL, 1206, g1206).map(function(r){ var p = pointAt(f1206, r.frac); return { x: p.x, y: p.y, name: r.name, width: r.name.length * 4.6 }; });
var p1206 = C.layoutTrailLabels(m1206, []);
var byName = {}; m1206.forEach(function(m, i){ byName[m.name] = { marker: m, label: p1206[i] }; });
ok(byName['Camino de Santiago'] && byName['Camino del Norte'] &&
   (byName['Camino de Santiago'].label.y < byName['Camino de Santiago'].marker.y) !== (byName['Camino del Norte'].label.y < byName['Camino del Norte'].marker.y),
   'at today\'s 1,206 km, Camino de Santiago and Camino del Norte sit on opposite sides of the trail');
eq(p1206.every(function(p, i){ return p.x === m1206[i].x; }), true, 'labels stay centred over their own markers');

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) { failures.forEach(function(f){console.log('  - '+f);}); process.exit(1); }
