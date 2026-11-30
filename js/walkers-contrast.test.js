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

const indexCss = fs.readFileSync(require('path').join(__dirname, '../css/walkers-index.css'), 'utf8');
const plateSrc = fs.readFileSync(require('path').join(__dirname, '../scripts/walkers/plates.mjs'), 'utf8');
const PLATE_GROUNDS = Object.fromEntries([...plateSrc.match(/PLATE_GROUNDS = \{([^}]*)\}/)[1].matchAll(/(\w+): '(#[0-9A-Fa-f]{6})'/g)].map((m) => [m[1], m[2]]));
const pageBg = (indexCss.match(/^\s*background: (#[0-9A-Fa-f]{6});/m) || [])[1];
ok(Object.keys(PLATE_GROUNDS).length === 5 && !!pageBg, 'index: five plate grounds and the page background found');
const grounds = Object.assign({ page: pageBg }, PLATE_GROUNDS);
const BODY_VARS = { '--ink': '#F0EBE1', '--fog': '#948E88', '--dawn': '#D4A87A' };
(indexCss.match(/--(ink|fog|stone|dawn):\s*#[0-9A-Fa-f]{6}/g) || []).forEach((d) => { BODY_VARS[d.split(':')[0].trim()] = d.split(':')[1].trim(); });
const rules = [...indexCss.matchAll(/(^|\n)([^{}\n@][^{}]*)\{([^}]*)\}/g)].map((m) => ({ sel: m[2].trim(), body: m[3] }));
const textRules = rules.filter((r) => /(^|[;\s])color:\s*(#[0-9A-Fa-f]{6}|var\(--\w+\))/.test(r.body) && /font(-size)?:[^;]*\b(\d+(\.\d+)?)px/.test(r.body));
ok(textRules.length >= 7, 'index: text rules with a px size found (' + textRules.length + ')');
textRules.forEach(({ sel, body }) => {
  const c = body.match(/(?:^|[;\s])color:\s*(#[0-9A-Fa-f]{6}|var\((--\w+)\))/);
  const colour = c[1][0] === '#' ? c[1] : BODY_VARS[c[2]];
  const px = Number(body.match(/font(?:-size)?:[^;]*?\b(\d+(?:\.\d+)?)px/)[1]);
  if (!colour || px >= 18) return;
  const onPlate = /^\.(pd|pf|pm|ps)\b/.test(sel);
  const targets = onPlate ? PLATE_GROUNDS : { page: pageBg };
  Object.entries(targets).forEach(([name, bg]) => {
    ok(ratio(colour, bg) >= 4.5, 'index ' + sel + ' (' + px + 'px ' + colour + ') on ' + name + ' ' + ratio(colour, bg).toFixed(2) + ' ≥ 4.5');
  });
});
const TINTS = plateSrc.match(/PLATE_TINTS = \[([^\]]*)\]/)[1].match(/#[0-9A-Fa-f]{6}/g);
const mix = (a, b, pa) => '#' + [0, 2, 4].map((i) => Math.round(parseInt(a.substr(1 + i, 2), 16) * pa + parseInt(b.substr(1 + i, 2), 16) * (1 - pa)).toString(16).padStart(2, '0')).join('');
ok(TINTS.length === 12 && /\.pm \{[^}]*color-mix\(in srgb, var\(--t\) 70%, #948E88\)/.test(indexCss), 'index: the month label is 70% tint over #948E88');
TINTS.forEach((t) => Object.entries(PLATE_GROUNDS).forEach(([name, bg]) => {
  const c = mix(t, '#948E88', 0.7);
  ok(ratio(c, bg) >= 4.5, 'index .pm (10px ' + c + ') on ' + name + ' ' + ratio(c, bg).toFixed(2) + ' ≥ 4.5');
}));
Object.entries(grounds).forEach(([name, bg]) => ok(ratio(BODY_VARS['--fog'], bg) >= 4.5, 'index footer links (11px fog) on ' + name + ' ' + ratio(BODY_VARS['--fog'], bg).toFixed(2) + ' ≥ 4.5'));
console.log(`\npassed: ${passed}\nfailed: ${failed}`);
if (failures.length) { console.log('\nfailures:'); failures.forEach((f) => console.log('  - ' + f)); }
process.exit(failed ? 1 : 0);
