// The apps' latest releases, on the homepage.
//
//   node scripts/bake-app-releases.test.mjs
//
// scripts/bake-app-releases.mjs turns each app's latest GitHub release
// into the homepage's versions and its "New in" line. Checked, with no
// network:
// - a release is read for its version, the title after its em dash, its
//   notes and its date; a draft, a prerelease, a tag that is not a version
//   or notes in another repo stop the bake;
// - the line names the newest version, and at that version the release
//   with a title, iOS first; without one it still says what is new;
// - rendering writes exactly the marked spots, escapes what it writes, is
//   the same twice over, and stops where a spot is missing;
// - the committed page is the committed releases' render.

import { readFileSync, readdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fromRelease, newsOf, newsHtml, render, APPS } from './bake-app-releases.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0, failed = 0;
const failures = [];
function ok(c, label) { if (c) { passed++; console.log('  ✓ ' + label); } else { failed++; failures.push(label); console.log('  ✗ ' + label); } }
function eq(a, e, label) { ok(a === e, label + '  (' + JSON.stringify(a) + ')'); }
function throws(fn, re, label) { try { fn(); ok(false, label + '  (did not stop)'); } catch (e) { ok(re.test(e.message), label + '  (' + e.message + ')'); } }

function release(app, over) {
  return Object.assign({
    tag_name: 'v2.1.0', name: 'Pilgrim 2.1.0 — A pilgrimage, one tap away', draft: false, prerelease: false,
    html_url: 'https://github.com/' + APPS[app] + '/releases/tag/v2.1.0', published_at: '2026-10-31T15:07:14Z'
  }, over || {});
}

console.log('\n=== a release, read ===\n');

const ios = fromRelease('ios', release('ios'));
ok(ios.version === '2.1.0' && ios.title === 'A pilgrimage, one tap away' && ios.published === '2026-10-31', 'its version, the title after the em dash, its date');
eq(fromRelease('android', release('android', { name: 'Pilgrim 2.1.0' })).title, null, 'a name with no em dash has no title');
eq(fromRelease('ios', release('ios', { tag_name: '2.2.0' })).version, '2.2.0', 'a tag with no v is a version too');
throws(() => fromRelease('ios', release('ios', { draft: true })), /draft or a prerelease/, 'a draft stops the bake');
throws(() => fromRelease('ios', release('ios', { prerelease: true })), /draft or a prerelease/, 'so does a prerelease');
throws(() => fromRelease('ios', release('ios', { tag_name: 'nightly' })), /not a version/, 'and a tag that is not a version');
throws(() => fromRelease('ios', release('ios', { html_url: 'https://example.com/notes' })), /not this repo's/, 'and notes that are not the repo\'s');

console.log('\n=== the news line ===\n');

const r = (a, v, t) => ({ repo: APPS[a], version: v, title: t, url: 'https://github.com/' + APPS[a] + '/releases/tag/v' + v, published: '2026-10-31' });
let news = newsOf({ ios: r('ios', '2.1.0', 'A pilgrimage, one tap away'), android: r('android', '2.1.0', null) });
ok(news.app === 'ios' && news.version === '2.1' && news.title === 'A pilgrimage, one tap away', 'the same version: the one with a title  (' + news.version + ', ' + news.app + ')');
news = newsOf({ ios: r('ios', '2.2.0', null), android: r('android', '2.2.1', 'Lanterns') });
ok(news.app === 'android' && news.title === 'Lanterns', 'a later fix to one of them is still the same version');
const apart = { ios: r('ios', '2.1.0', 'A pilgrimage, one tap away'), android: r('android', '2.2.0', null) };
eq(newsOf(apart), null, 'nothing is said while only one of the two has the new version, since the line is under both stores');
eq(newsOf({ ios: r('ios', '2.1.0', 'One'), android: r('android', '2.10.0', 'Ten') }), null, 'and 2.10 is not 2.1');
eq(newsHtml({ version: '2.2', title: null, url: 'https://github.com/x/releases/tag/v2.2.0' }),
  '<a href="https://github.com/x/releases/tag/v2.2.0" target="_blank" rel="noopener noreferrer" data-umami-event="click-release-notes">New in 2.2 &rarr;</a>',
  'without a title, it still says what is new');
ok(newsHtml({ version: '2.1', title: 'Walk <with> "someone" & more', url: 'https://github.com/x' }).indexOf('<em>Walk &lt;with&gt; &quot;someone&quot; &amp; more</em>') !== -1, 'a title is escaped');

console.log('\n=== the page, written ===\n');

const page = '<a>iOS <span class="link-version" data-app-release="ios">0.0.0</span></a>' +
  '<a>Android <span class="link-version" data-app-release="android"></span></a>' +
  '<p class="store-news" data-app-release="news"><a href="old">old</a></p><p>else</p>';
const both = { ios: r('ios', '2.1.0', 'A pilgrimage, one tap away'), android: r('android', '2.1.0', null) };
const out = render(page, both);
ok(out.indexOf('data-app-release="ios">2.1.0</span>') !== -1 && out.indexOf('data-app-release="android">2.1.0</span>') !== -1, 'each source link\'s version');
ok(/<p class="store-news" data-app-release="news"><a href="https:\/\/github.com\/walktalkmeditate\/pilgrim-ios\/releases\/tag\/v2.1.0"[^>]*>New in 2.1 — <em>A pilgrimage, one tap away<\/em> &rarr;<\/a><\/p><p>else<\/p>$/.test(out),
  'the news line, and nothing after it touched');
eq(render(out, both), out, 'written twice, the same');
const early = render(out, apart);
ok(early.indexOf('data-app-release="android">2.2.0</span>') !== -1 && early.indexOf('data-app-release="ios">2.1.0</span>') !== -1 && early.indexOf('New in 2.1 — <em>A pilgrimage, one tap away</em>') !== -1, 'an app that is ahead shows its own version, and the news line stays until the other has it too');
throws(() => render(page.replace('data-app-release="android"', ''), both), /0 android version spots/, 'a missing spot stops it');
throws(() => render(page + page, both), /2 ios version spots/, 'and so does a doubled one');

console.log('\n=== the jobs that run by themselves ===\n');

const jobs = readdirSync(resolve(ROOT, '.github/workflows')).map((f) => readFileSync(resolve(ROOT, '.github/workflows', f), 'utf8')).filter((y) => y.includes('page-weight.test.js'));
ok(jobs.length === 3 && jobs.every((y) => /^ +DRIFT_KB=3 node js\/page-weight\.test\.js$/m.test(y)), 'each has room on the page for a day\'s data, so it is not stopped by the last few bytes of someone\'s edit');

console.log('\n=== the committed page ===\n');

const committed = JSON.parse(readFileSync(resolve(ROOT, 'assets/app-releases.json'), 'utf8'));
ok(['ios', 'android'].every((a) => committed[a] && committed[a].repo === APPS[a] && /^\d+\.\d+\.\d+$/.test(committed[a].version)), 'the releases are on file  (' + ['ios', 'android'].map((a) => committed[a].version).join(', ') + ')');
const home = readFileSync(resolve(ROOT, 'index.html'), 'utf8');
eq(render(home, committed) === home, true, 'the homepage shows exactly them');
ok(/<span class="link-version" data-app-release="ios">[\d.]+<\/span>/.test(home) && home.indexOf('iOS source on GitHub') < home.indexOf('data-app-release="ios"'), 'iOS beside its source link');
ok(home.indexOf('<div class="store-badges">', home.indexOf('<footer')) < home.indexOf('data-app-release="news"'), 'the news under the footer\'s store badges');

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) {
  console.log('\nFailures:');
  failures.forEach((f) => console.log('  - ' + f));
  process.exit(1);
}
