/* =============================================
   Store placements — every App Store / Google Play link says where it sits

   Run via:  node js/store-placement.test.js

   The event names (click-app-store, click-google-play, seek-*) carry two
   years of history, so they stay. Where the click happened rides along as
   an Umami event property, data-umami-event-placement. Without it the
   homepage's two badge pairs and /guide and /compare all report as one.
   ============================================= */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const STORE = /(apps\.apple\.com\/app\/pilgrim|play\.google\.com\/store\/apps\/details\?id=org\.walktalkmeditate\.pilgrim)/;
const SKIP = ['node_modules', 'assets', 'scripts', 'docs', '.git', '.superpowers', '.claude', '.kaijutsu', '.venv'];

let passed = 0, failed = 0;
const failures = [];
function ok(cond, label) {
  if (cond) { passed++; console.log('  ✓ ' + label); }
  else { failed++; failures.push(label); console.log('  ✗ ' + label); }
}

function walk(dir, ext, acc) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach(function (e) {
    if (e.name.startsWith('.') || SKIP.indexOf(e.name) !== -1) return;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, ext, acc);
    else if (e.name.endsWith(ext) && !e.name.endsWith('.test.js')) acc.push(p);
  });
  return acc;
}

console.log('\n=== Every store <a> in every page names its placement ===\n');

walk(ROOT, '.html', []).forEach(function (file) {
  const html = fs.readFileSync(file, 'utf8');
  const anchors = html.match(/<a\b[^>]*>/g) || [];
  anchors.filter(function (a) { return STORE.test(a); }).forEach(function (a) {
    const rel = path.relative(ROOT, file);
    const placement = (a.match(/data-umami-event-placement="([a-z0-9-]+)"/) || [])[1];
    ok(/data-umami-event="[a-z0-9-]+"/.test(a), rel + ': store link has an event — ' + a.slice(0, 90));
    ok(!!placement, rel + ': store link has a placement — ' + a.slice(0, 90));
  });
});

console.log('\n=== Scripts that build store links set a placement too ===\n');

walk(path.join(ROOT, 'js'), '.js', []).forEach(function (file) {
  const src = fs.readFileSync(file, 'utf8');
  const assigns = src.match(/\.href\s*=\s*'https:\/\/(apps\.apple\.com|play\.google\.com)[^']*'/g) || [];
  if (!assigns.length) return;
  const rel = path.relative(ROOT, file);
  ok(/dataset\.umamiEvent\s*=/.test(src), rel + ': sets dataset.umamiEvent');
  ok(/dataset\.umamiEventPlacement\s*=/.test(src), rel + ': sets dataset.umamiEventPlacement');
});

console.log('\n=== Summary ===\n');
console.log('passed: ' + passed);
console.log('failed: ' + failed);
if (failures.length) { console.log('\nfailures:'); failures.forEach(function (f) { console.log('  - ' + f); }); }
process.exit(failed ? 1 : 0);
