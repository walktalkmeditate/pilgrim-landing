/* =============================================
   /walk — the road's words are readable on its paper, in every theme

   Run via:  node js/walk-road-contrast.test.js
   ============================================= */
'use strict';
const fs = require('fs');
const path = require('path');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const walk = read('css/walk.css');
const road = read('css/walk-road.css');

let passed = 0, failed = 0;
const failures = [];
function ok(cond, label) {
  if (cond) { passed++; console.log('  ✓ ' + label); }
  else { failed++; failures.push(label); console.log('  ✗ ' + label); }
}

function block(css, selector, file) {
  const start = css.indexOf(selector + ' {');
  if (start < 0) throw new Error('no ' + selector + ' block in ' + file);
  return css.slice(start, css.indexOf('}', start));
}
function hex(text, name) {
  const m = text.match(new RegExp(name + ':\\s*(#[0-9a-fA-F]{6})'));
  return m ? m[1] : null;
}
function luminance(h) {
  const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

const root = block(walk, ':root', 'css/walk.css');
[['light', ':root'], ['dark', '[data-theme="dark"]'], ['star', 'body.constellation']].forEach(([theme, selector]) => {
  const w = block(walk, selector, 'css/walk.css');
  const r = block(road, selector, 'css/walk-road.css');
  const paper = hex(w, '--walk-parchment') || hex(root, '--walk-parchment');
  const ink = hex(w, '--walk-ink') || hex(root, '--walk-ink');
  const muted = hex(r, '--road-muted');
  ok(paper && ink && contrast(ink, paper) >= 4.5, theme + ': the words ' + (paper && ink ? contrast(ink, paper).toFixed(2) : '?'));
  ok(paper && muted && contrast(muted, paper) >= 4.5, theme + ': the dates, places and what was heard ' + (paper && muted ? contrast(muted, paper).toFixed(2) : '?'));
});
['walk-station-date', 'walk-station-place', 'walk-station-sub', 'walk-station-heard', 'walk-station-watch', 'walk-origin'].forEach((cls) => {
  ok(new RegExp('\\.' + cls + ' \\{[^}]*color: var\\(--road-muted\\)').test(road), '.' + cls + ' is set in the readable muted ink');
});


const walkCss = read('css/walk.css');
ok(/\.walk-tagline \{[^}]*color: var\(--road-muted\)/.test(walkCss) && /\.walk-follow \{[^}]*color: var\(--road-muted\)/.test(walkCss), 'the footer\'s tagline and follow line are readable');
ok(/\.walk-source a \{[^}]*color: var\(--road-muted\)/.test(walkCss), 'and so is its source link');
ok(/\.walk-back \{[^}]*color: var\(--walk-ink\);[^}]*opacity: 0\.75/.test(walkCss), 'the back link is ink at three quarters, not soft ink at three quarters');
console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) { console.log('\nFailures:\n  ' + failures.join('\n  ')); process.exit(1); }
