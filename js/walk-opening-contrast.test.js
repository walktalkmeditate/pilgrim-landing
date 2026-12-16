/* =============================================
   /walk — the opening's text is readable on every sky, in both themes

   Run via:  node js/walk-opening-contrast.test.js
   ============================================= */
'use strict';
const fs = require('fs');
const path = require('path');

const css = fs.readFileSync(path.join(__dirname, '..', 'css', 'walk.css'), 'utf8');
let passed = 0, failed = 0;
const failures = [];
function ok(cond, label) {
  if (cond) { passed++; console.log('  ✓ ' + label); }
  else { failed++; failures.push(label); console.log('  ✗ ' + label); }
}

function block(selector) {
  const start = css.indexOf(selector + ' {');
  if (start < 0) throw new Error('no ' + selector + ' block in css/walk.css');
  return css.slice(start, css.indexOf('}', start));
}
function vars(text) {
  const out = {};
  text.replace(/(--walk-sky-[a-z-]+):\s*(#[0-9a-fA-F]{6})/g, (_, k, v) => { out[k] = v; });
  return out;
}
const light = vars(block(':root'));
const dark = Object.assign({}, light, vars(block('[data-theme="dark"]')));

function luminance(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

const SKIES = ['dawn', 'day', 'golden', 'dusk', 'night'];
const DARK_SKIES = ['dusk', 'night'];
[['light', light], ['dark', dark]].forEach(([theme, v]) => {
  SKIES.forEach((sky) => {
    const onDark = theme === 'dark' || DARK_SKIES.includes(sky);
    const base = v['--walk-sky-' + sky + '-base'];
    const ink = v['--walk-sky-ink-' + (onDark ? 'dark' : 'light')];
    const muted = v['--walk-sky-muted-' + (onDark ? 'dark' : 'light')];
    ok(base && contrast(ink, base) >= 4.5, theme + ' / ' + sky + ': ink ' + (base && contrast(ink, base).toFixed(2)));
    ok(base && contrast(muted, base) >= 4.5, theme + ' / ' + sky + ': muted ' + (base && contrast(muted, base).toFixed(2)));
  });
});

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) { console.log('\nFailures:\n  ' + failures.join('\n  ')); process.exit(1); }
