/* =============================================
   Walkers claims — nothing on these pages that the app doesn't do

   Run via:  node js/walkers-claims.test.js

   Checked against pilgrim-ios (docs/walkers/feature-inventory.md). Prose
   may have a person pause at a corner; it may not have the app pause a
   walk. So each pattern names the app doing the thing. The assembled
   prompt (<details class="w-prompt-full">) and the AI's reply are quoted
   output, not claims, and are excluded: the Creative style itself asks
   for "a series of haiku".
   ============================================= */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
let passed = 0, failed = 0; const failures = [];
function ok(c, l) { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } }

const FORBIDDEN = [
  [/\b(tap(s|ped)?|press(es|ed)?|hit)\s+pause\b|\bpause(s|d)?\s+(the|her|his|their|your)\s+walk\b|\bpause button\b|\bresume(s|d)?\s+(the|her|his|their|your)\s+walk\b/i, 'pausing a walk (there is no pause)'],
  [/\b(walking|walk)\s+circle|\bjoin(s|ed)?\s+a\s+circle|\bgroup walk|\bfriends? list|\b(social|activity|news) feed\b/i, 'circles, groups, friends or feeds'],
  [/\bhaiku\b/i, 'haiku as an app feature'],
  [/\bmeditat\w*\s+(without|before starting|outside)\s+(a\s+|the\s+)?walk|\bopen(s|ed)? the app (just )?to meditate/i, 'standalone meditation'],
  [/\bapple watch\b|\bhealthkit\b|\bhealth app\b|\bsiri\b|\b(siri )?shortcuts app\b|\bsiri shortcut|\bicloud\b/i, 'Watch, Health, Siri, Shortcuts or iCloud'],
  [/\bpodcast\b/i, 'the podcast (intentionally hidden)'],
  [/\bsuggested\b[^.]{0,40}\bintention|\bintention (chip|suggestion)s?\b|\brecurring chip/i, 'intention suggestion chips'],
  [/whisper[^.]{0,60}\b(her|his|their|your|my) own (voice|words)\b|\brecord(s|ed)? (a|her|his|their) whisper\b/i, 'a whisper as the walker\'s own voice'],
];

const SEO_META = /\b(?:name|property)="(?:description|og:title|og:description|twitter:title|twitter:description)"/i;

function claimText(html) {
  const seo = (html.match(/<meta\b[^>]*>/gi) || [])
    .filter((tag) => SEO_META.test(tag))
    .map((tag) => (tag.match(/\bcontent="([^"]*)"/i) || [])[1] || '');
  const alts = [...html.matchAll(/\balt="([^"]*)"/gi)].map((m) => m[1]);
  const body = html
    .replace(/<script[\s\S]*?<\/script>/g, ' ')
    .replace(/<details class="w-prompt-full">[\s\S]*?<\/details>/g, ' ')
    .replace(/<div class="s-phone"[\s\S]*?<!-- \/s-phone -->/g, ' ')
    .replace(/<div class="s-letter">[\s\S]*?<\/div>/g, ' ')
    .replace(/<figure class="w-reply">[\s\S]*?<\/figure>/g, ' ')
    .replace(/<[^>]+>/g, ' ');
  return [...seo, ...alts].map((s) => s + '. ').join('') + body;
}

const dir = path.join(ROOT, 'walkers');
const slugs = fs.readdirSync(dir).filter((s) => !s.startsWith('_') && fs.existsSync(path.join(dir, s, 'index.html')));
ok(slugs.length > 0, 'there are chapters to check (' + slugs.join(', ') + ')');

slugs.forEach(function (slug) {
  console.log('\n=== ' + slug + ' ===\n');
  const text = claimText(fs.readFileSync(path.join(dir, slug, 'index.html'), 'utf8'));
  const sentences = text.split(/(?<=[.!?])\s+/);
  FORBIDDEN.forEach(function ([re, what]) {
    const hit = sentences.find((s) => re.test(s));
    ok(!hit, slug + ': never claims ' + what + (hit ? ' — "' + hit.trim().slice(0, 120) + '"' : ''));
  });
});

console.log(`\npassed: ${passed}\nfailed: ${failed}`);
if (failures.length) { console.log('\nfailures:'); failures.forEach((f) => console.log('  - ' + f)); }
process.exit(failed ? 1 : 0);
