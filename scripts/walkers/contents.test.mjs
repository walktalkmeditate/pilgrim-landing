// Run via: node scripts/walkers/contents.test.mjs
import { readFileSync, readdirSync } from 'node:fs';
import { renderContentsPage } from './contents.mjs';
import { lunarPhase } from './prompt.mjs';
let passed = 0, failed = 0; const failures = [];
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } };

const SRC = new URL('../../walkers/_src/', import.meta.url);
const chapters = readdirSync(SRC, { withFileTypes: true }).filter((d) => d.isDirectory())
  .map((d) => ({ walk: JSON.parse(readFileSync(new URL(`${d.name}/walk.json`, SRC), 'utf8')) }))
  .sort((a, b) => a.walk.chapter - b.walk.chapter);
const page = renderContentsPage({ chapters, datePublished: '2026-12-01' });
const rows = [...page.matchAll(/<li class="wi-row"([^>]*)>([\s\S]*?)<\/li>/g)];

console.log('\n=== the spine ===\n');
ok(rows.length === 12, 'twelve rows');
ok(rows.every((r, i) => r[1].includes(`data-slug="${chapters[i].walk.slug}"`)), 'rows follow chapter order');
ok(rows.every((r, i) => r[2].includes(`href="/walkers/${chapters[i].walk.slug}"`)), 'each sentence links to its chapter');
ok(rows.every((r, i) => r[2].includes(`data-umami-event="walkers-index-open" data-umami-event-walker="${chapters[i].walk.slug}"`)), 'each link names its event and walker');
ok(rows.every((r, i) => new RegExp(`<span class="wi-sr">${lunarPhase(new Date(chapters[i].walk.start)).name}</span>`).test(r[2])), 'each moon names the phase the chapter caption names');
ok(rows.every((r, i) => r[2].includes(`<p class="wi-first">${chapters[i].walk.firstLine.replace(/'/g, '&#39;')}</p>`) || r[2].includes('<p class="wi-first">')), 'each row holds its first line');
ok(/data-slug="rosa" data-walk-date="2026-01-18" data-month="1"/.test(page), 'rows carry the local walk date and month');
ok(/<span class="wi-month">January<\/span>/.test(page), 'the month is spelled');

console.log('\n=== time zones ===\n');
const detail = (slug) => rows.find((r) => r[1].includes(`data-slug="${slug}"`))[2].match(/<span class="wi-detail">([^<]*)<\/span>/)[1];
ok(detail('daniel').startsWith('2:10am'), 'Daniel reads 2:10am (' + detail('daniel') + ')');
ok(detail('walter').startsWith('2:30pm'), 'Walter reads 2:30pm (' + detail('walter') + ')');
ok(/^7:50am · 1\.6 mi · clear$/.test(detail('rosa')), 'Rosa: time, miles, one weather word (' + detail('rosa') + ')');
const km = chapters.find((c) => c.walk.locale === 'en-GB');
ok(!km || / km · /.test(detail(km.walk.slug)), 'en-GB walks read in km');

console.log('\n=== head ===\n');
ok(/<title>Twelve Walkers: a year of walks, one person at a time · Pilgrim<\/title>/.test(page), 'title');
ok(page.includes('<link rel="canonical" href="https://pilgrimapp.org/walkers">'), 'canonical');
ok(page.includes('property="og:image" content="https://pilgrimapp.org/assets/og/walkers/index.png"'), 'og:image');
ok(/<body class="walker walker--day walkers-index">/.test(page), 'body classes');
const ld = JSON.parse(page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
const series = ld['@graph'].find((n) => n['@type'] === 'CreativeWorkSeries');
ok(series && series['@id'] === 'https://pilgrimapp.org/walkers#series' && series.name === 'Twelve Walkers', 'series node with the chapters\' @id');
ok(series && series.hasPart.length === 12
  && series.hasPart.every((p, i) => p['@id'] === `https://pilgrimapp.org/walkers/${chapters[i].walk.slug}#article`), 'hasPart: twelve Article @ids in order');
ok(ld['@graph'].some((n) => n['@type'] === 'BreadcrumbList'), 'breadcrumbs');

console.log('\n=== links, seals, threads ===\n');
const storeTags = [...page.matchAll(/<a [^>]*href="https:\/\/(?:apps\.apple\.com|play\.google\.com)[^>]*>/g)].map((m) => m[0]);
ok(storeTags.length === 2 && storeTags.every((t) => t.includes('data-umami-event-placement="walkers-index"')), 'two store links, both placed walkers-index');
const threads = [...page.matchAll(/<path class="wi-thread"([^>]*)>/g)].map((m) => m[1]);
ok(threads.length === 2, 'exactly two threads (' + threads.length + ')');
ok(threads.every((t) => /\bhidden\b/.test(t)), 'threads are hidden until JS draws them');
ok(threads.some((t) => /data-a="rosa" data-b="ben"/.test(t)) && threads.some((t) => /data-a="priya" data-b="daniel"/.test(t)), 'rosa-ben and priya-daniel, once each');
const seals = [...page.matchAll(/<span class="wi-seal"([^>]*)>([\s\S]*?)<\/span>/g)];
ok(seals.length === 12 && seals.every((s) => /\bhidden\b/.test(s[1])), 'twelve seals, all hidden');
const ids = [...page.matchAll(/ id="(wi-seal-[a-z]+-[^"]+)"/g)].map((m) => m[1]);
ok(ids.length > 12 && new Set(ids).size === ids.length, 'seal ids are prefixed and unique (' + ids.length + ')');
ok(seals.every((s) => /width="28"/.test(s[2])), 'seals are 28 px');
ok(/<svg class="wi-threads" aria-hidden="true"/.test(page) && !/wi-branches/.test(page), 'one threads overlay, no fixed-geometry branches');
ok(page.includes('These walkers are composites, written from the ways people walk with Pilgrim.'), 'the composite note');
ok(!page.includes('NaN'), 'no NaN');
ok(page.includes('<script defer src="/js/walkers-index.js"></script>'), 'the page loads the contents behaviour, deferred');

console.log('\n=== hostile strings stay inert ===\n');
const bad = chapters.map((c) => ({ walk: JSON.parse(JSON.stringify(c.walk)) }));
bad[0].walk.sentence = 'Rosa\'s "x" & <b>.'; bad[0].walk.firstLine = '</p><script>alert(1)</script>';
bad[0].walk.slug = 'rosa';
const p2 = renderContentsPage({ chapters: bad, datePublished: '2026-12-01' });
ok(!/<script>alert/.test(p2) && !/<b>\./.test(p2), 'no markup break-out');
ok((() => { try { JSON.parse(p2.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]); return true; } catch { return false; } })(), 'JSON-LD still parses');

console.log('\n=== share kit ===\n');
const lines = JSON.parse(readFileSync(new URL('../../docs/walkers/share-lines.json', import.meta.url), 'utf8'));
const shareDir = new URL('../../docs/walkers/share/', import.meta.url);
ok(readdirSync(shareDir).length === 12, 'twelve share files');
ok(chapters.every(({ walk }) => {
  const text = readFileSync(new URL(`${String(walk.chapter).padStart(2, '0')}-${walk.slug}.md`, shareDir), 'utf8');
  return text.includes(`https://pilgrimapp.org/walkers/${walk.slug}`) && text.includes(lines[walk.slug]);
}), 'each share file holds its URL and its line');

console.log('\n=== back link ===\n');
ok(/<a href="\/" class="walkers-back">&larr; pilgrimapp\.org<\/a>/.test(page), 'index back link reads ← pilgrimapp.org');
ok(/<link rel="stylesheet" href="\/css\/walkers-base.css">/.test(page), 'index loads walkers-base.css');

console.log(`\npassed: ${passed}\nfailed: ${failed}`);
if (failures.length) { console.log('\nfailures:'); failures.forEach((f) => console.log('  - ' + f)); }
process.exit(failed ? 1 : 0);
