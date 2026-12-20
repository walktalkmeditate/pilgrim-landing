/* The turnings a walker walked on link back to the chapter.

   Run via:  node scripts/sunpath/walked-this-day.test.js

   Expected values come from the committed pages. */

'use strict';

const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
let passed = 0, failed = 0;
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; console.log('  ✗ ' + l); } };
const page = (k) => fs.readFileSync(path.join(ROOT, `sunpath/${k}/index.html`), 'utf8');

const autumn = page('2026-autumn-equinox');
ok(/<p class="sunpath-walked"><a href="\/walkers\/amara"[^>]*>Walked this day: [^<]+ →<\/a><\/p>/.test(autumn), 'the 2026 autumn equinox links to Amara');
ok(/href="\/walkers\/walter"/.test(page('2026-winter-solstice')), 'the 2026 winter solstice links to Walter');
ok(!/sunpath-walked/.test(page('2026-spring-equinox')), 'a turning no one walked on has no line');
ok(autumn.indexOf('sunpath-walked') > autumn.indexOf('</section>', autumn.indexOf('tl-plate')), 'the line sits outside the plate');

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
