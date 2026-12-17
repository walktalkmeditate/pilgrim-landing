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
  text.replace(/(--walk-[a-z-]+):\s*(#[0-9a-fA-F]{6})/g, (_, k, v) => { out[k] = v; });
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
const bare = css.replace(/\/\*[\s\S]*?\*\//g, '');
const parchment = light['--walk-parchment'];
// In the light theme the duck's hour is a wash on the paper: every color the
// wash lays down, set over the paper, is a ground the words may stand on.
function over(rgba, paperHex) {
  const m = rgba.match(/rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)/);
  const p = [1, 3, 5].map((i) => parseInt(paperHex.slice(i, i + 2), 16));
  const a = Number(m[4]);
  return '#' + [1, 2, 3].map((k, j) => Math.round(Number(m[k]) * a + p[j] * (1 - a)).toString(16).padStart(2, '0')).join('');
}
function washGrounds(sky) {
  const rule = bare.match(new RegExp(':root:not\\(\\[data-theme="dark"\\]\\) \\.walk-opening\\[data-sky="' + sky + '"\\] \\.walk-opening-sky \\{([^}]*)\\}'));
  if (!rule) return [];
  return (rule[1].match(/rgba\([^)]*\)/g) || []).map((c) => over(c, parchment)).concat(parchment);
}
SKIES.forEach((sky) => {
  const grounds = washGrounds(sky);
  ok(grounds.length > 1, 'light / ' + sky + ': the hour is a wash on the paper');
  grounds.forEach((g) => {
    ok(contrast(light['--walk-sky-ink-light'], g) >= 4.5, 'light / ' + sky + ': ink on ' + g + ' ' + contrast(light['--walk-sky-ink-light'], g).toFixed(2));
    const muted = light[sky === 'dusk' || sky === 'night' ? '--walk-sky-muted-wash' : '--walk-sky-muted-light'];
    ok(contrast(muted, g) >= 4.5, 'light / ' + sky + ': muted on ' + g + ' ' + contrast(muted, g).toFixed(2));
  });
  const base = dark['--walk-sky-' + sky + '-base'];
  ok(contrast(dark['--walk-sky-ink-dark'], base) >= 4.5, 'dark / ' + sky + ': ink ' + contrast(dark['--walk-sky-ink-dark'], base).toFixed(2));
  ok(contrast(dark['--walk-sky-muted-dark'], base) >= 4.5, 'dark / ' + sky + ': muted ' + contrast(dark['--walk-sky-muted-dark'], base).toFixed(2));
});
const darkInk = [...bare.matchAll(/([^{}]+)\{[^}]*--op-ink:\s*var\(--walk-sky-ink-dark\)/g)].map((m) => m[1].trim());
ok(darkInk.length > 0 && darkInk.every((sel) => sel.split(',').every((t) => t.trim().startsWith('[data-theme="dark"]'))), 'only the dark theme turns the words to the dark ink, never the duck\'s hour: ' + JSON.stringify(darkInk));
ok(!/body\[data-topbar-on-sky\]\[data-sky=[^{]*\{[^}]*--walk-ink/.test(bare), 'the top bar keeps the theme\'s ink over any hour');
ok(/--op-muted: var\(--walk-sky-muted-wash\)/.test(bare), 'the light dusk and night carry the deeper second ink');
ok(/:root:not\(\[data-theme="dark"\]\) body\[data-sky\] \{ --walk-sky-now: var\(--walk-parchment\); \}/.test(bare), 'and below the hero a light page stays paper');

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) { console.log('\nFailures:\n  ' + failures.join('\n  ')); process.exit(1); }
