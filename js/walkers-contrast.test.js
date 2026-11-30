'use strict';
// Run via: node js/walkers-contrast.test.js
const fs = require('fs');
const css = fs.readFileSync(require('path').join(__dirname, '../css/walkers.css'), 'utf8');
let passed = 0, failed = 0; const failures = [];
function ok(c, l) { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } }
function lum(hex) {
  const c = hex.replace('#', '').match(/../g).map((h) => parseInt(h, 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function ratio(a, b) { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); }
const blocks = [...css.matchAll(/([^{}]*body\.walker--(dawn|day|golden|dusk|night)[^{}]*)\{([^}]*)\}/g)];
ok(blocks.length >= 5, 'five palettes found (' + blocks.length + ' blocks)');
blocks.forEach(([, sel, name, body]) => {
  const v = (k) => (body.match(new RegExp('--w-' + k + ':\\s*(#[0-9A-Fa-f]{6})')) || [])[1];
  const bg = v('bg'), ink = v('ink'), muted = v('muted'), accent = v('accent');
  if (!bg) return;
  const where = sel.includes('dark') ? name + ' (dark)' : name;
  ok(ratio(ink, bg) >= 7, where + ': ink on bg ' + ratio(ink, bg).toFixed(2) + ' ≥ 7');
  ok(ratio(muted, bg) >= 4.5, where + ': muted on bg ' + ratio(muted, bg).toFixed(2) + ' ≥ 4.5');
  ok(ratio(accent, bg) >= 3, where + ': accent on bg ' + ratio(accent, bg).toFixed(2) + ' ≥ 3');
});
const storyCss = fs.readFileSync(require('path').join(__dirname, '../css/walkers-story.css'), 'utf8');
const storyBlocks = [...storyCss.matchAll(/body\.walker-story--(dawn|day|golden|dusk|night)\s*\{([^}]*)\}/g)];
ok(storyBlocks.length === 5, 'five story palettes (' + storyBlocks.length + ')');
storyBlocks.forEach(([, name, body]) => {
  const v = (k) => (body.match(new RegExp('--w-' + k + ':\\s*(#[0-9A-Fa-f]{6})')) || [])[1];
  ok(ratio(v('ink'), v('bg')) >= 7, 'story ' + name + ': ink on bg ≥ 7');
  ok(ratio(v('muted'), v('bg')) >= 4.5, 'story ' + name + ': muted on bg ≥ 4.5');
  ok(ratio(v('accent'), v('bg')) >= 3, 'story ' + name + ': accent on bg ≥ 3');
});
['dawn', 'day', 'golden', 'dusk', 'night'].forEach((l) => {
  ok(new RegExp('body\\.walker-story--' + l + '\\s*\\{[^}]*--w-tint:').test(storyCss), 'story ' + l + ': tints the map');
});
ok(/\.s-vignette\s*\{[^}]*var\(--w-tint/.test(storyCss), 'the tint is laid over the map');
console.log(`\npassed: ${passed}\nfailed: ${failed}`);
if (failures.length) { console.log('\nfailures:'); failures.forEach((f) => console.log('  - ' + f)); }
process.exit(failed ? 1 : 0);
