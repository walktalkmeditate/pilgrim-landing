/* =============================================
   No mark on the site turns into an emoji

   Run via:  node js/emoji-safe.test.js

   A character that has an emoji form (↗, ▶ …) and is missing from the
   page's font is drawn by Safari on iOS as a colour emoji. The site's
   marks are chosen from characters with no emoji form at all. Checked on
   every page the site ships, and in the scripts that write text into
   them:
   - no emoji-capable character is left, but © (Lato draws it) and the
     walker stories' 🚶, which stands for the app's walking icon;
   - the homepage's story links each end in their own mark, hidden from a
     screen reader: ⁂ for walk, talk and meditate, ⌘ for iOS, ► for
     Android, ❦ for the press kit;
   - the walker stories' phone offers its two AIs with Lato's ↑ turned to
     the north-east.
   ============================================= */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
let passed = 0, failed = 0;
const failures = [];
function ok(c, label) { if (c) { passed++; console.log('  ✓ ' + label); } else { failed++; failures.push(label); console.log('  ✗ ' + label); } }

const ALLOWED = new Set(['©', '🚶']);
const EMOJI = /\p{Extended_Pictographic}/gu;

function walk(dir, keep) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(function (e) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return /^(\.|node_modules$|docs$)/.test(e.name) ? [] : walk(p, keep);
    return keep(p) ? [p] : [];
  });
}
function decode(s) {
  return s.replace(/&#x([0-9a-f]+);/gi, function (m, h) { return String.fromCodePoint(parseInt(h, 16)); })
    .replace(/&#(\d+);/g, function (m, d) { return String.fromCodePoint(+d); })
    .replace(/&nearr;/g, '↗');
}
function emojiIn(text) {
  return Array.from(new Set((decode(text).match(EMOJI) || []).filter(function (c) { return !ALLOWED.has(c); })));
}

console.log('\n=== nothing that turns into an emoji ===\n');

const pages = walk(ROOT, function (p) { return /\.html$/.test(p) && !/\/scripts\//.test(p); });
// The scripts that put text on a page: the site's own, and the walker
// stories' screens, which the build writes into their pages.
const scripts = walk(path.join(ROOT, 'js'), function (p) { return /\.js$/.test(p) && !/\.test\.js$/.test(p) && !/\/fixtures\//.test(p); })
  .concat(walk(path.join(ROOT, 'scripts', 'walkers'), function (p) { return /\.mjs$/.test(p) && !/\.test\.mjs$/.test(p); }));
ok(pages.length > 40 && scripts.length > 20, 'every page the site ships, and the scripts that write into them  (' + pages.length + ' pages, ' + scripts.length + ' scripts)');

[['page', pages], ['script', scripts]].forEach(function (pair) {
  const bad = pair[1].map(function (p) {
    const text = fs.readFileSync(p, 'utf8').split('\n').filter(function (l) { return !/^\s*(\/\/|\/?\*)/.test(l); }).join('\n');
    return { p: path.relative(ROOT, p), found: emojiIn(text) };
  }).filter(function (x) { return x.found.length; });
  ok(bad.length === 0, 'no ' + pair[0] + ' holds a mark with an emoji form' +
    (bad.length ? '  (' + bad.map(function (x) { return x.p + ': ' + x.found.join(' '); }).join('; ') + ')' : ''));
});

console.log('\n=== the homepage\'s story links, each its own mark ===\n');

const home = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const links = (home.match(/<div class="story-links reveal">[\s\S]*?<\/div>/) || [''])[0];
const MARKS = [['Inspired by the practice of walk · talk · meditate', '&#8258;'], ['iOS source on GitHub', '&#8984;'],
  ['Android source on GitHub', '&#9658;'], ['Press Kit', '&#10086;']];
MARKS.forEach(function (m) {
  ok(new RegExp(m[0] + ' <span class="link-mark[\\w -]*" aria-hidden="true">' + m[1] + '</span>').test(links),
    m[0] + ' ends in ' + decode(m[1]) + ', hidden from a screen reader');
});
ok(/\.link-mark \{[^}]*display: inline-block;/.test(home), 'the marks are styled on the page');

console.log('\n=== the walker stories\' phone ===\n');

const walkerPages = pages.filter(function (p) { return /walkers\/[a-z]+\/index\.html$/.test(p); });
ok(walkerPages.length === 12 && walkerPages.every(function (p) {
  return (fs.readFileSync(p, 'utf8').match(/<i class="ph-ext" aria-hidden="true">↑<\/i>/g) || []).length === 2;
}), 'each offers its two AIs with a hidden ↑');
ok(/\.ph-ext \{[^}]*transform: rotate\(45deg\)/.test(fs.readFileSync(path.join(ROOT, 'css', 'walkers-story.css'), 'utf8')), 'turned north-east by the walker stories\' styles');

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) {
  console.log('\nFailures:');
  failures.forEach(function (f) { console.log('  - ' + f); });
  process.exit(1);
}
