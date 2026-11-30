// Run via: node scripts/walkers/contents.test.mjs
import { readFileSync, readdirSync } from 'node:fs';
import { renderContentsPage, weighPage, PAGE_CAP } from './contents.mjs';
import { monthName } from './shared.mjs';
import { htmlText } from '../sunpath/escape.mjs';
let passed = 0, failed = 0; const failures = [];
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } };

const SRC = new URL('../../walkers/_src/', import.meta.url);
const chapters = readdirSync(SRC, { withFileTypes: true }).filter((d) => d.isDirectory())
  .map((d) => ({
    walk: JSON.parse(readFileSync(new URL(`${d.name}/walk.json`, SRC), 'utf8')),
    basemap: JSON.parse(readFileSync(new URL(`${d.name}/basemap.json`, SRC), 'utf8'))
  }))
  .sort((a, b) => a.walk.chapter - b.walk.chapter);
const page = renderContentsPage({ chapters, datePublished: '2026-12-01' });
const plates = [...page.matchAll(/<li><a class="plate"([^>]*)>([\s\S]*?)<\/a><\/li>/g)];
const attr = (p, name) => (p[1].match(new RegExp(` ${name}="([^"]*)"`)) || [])[1];
const unesc = (t) => t.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

console.log('\n=== the year ===\n');
ok(plates.length === 12, 'twelve plates');
ok(/<main>\s*<ol class="yr">/.test(page), 'a main holding an ordered list');
ok(plates.every((p, i) => attr(p, 'data-slug') === chapters[i].walk.slug), 'plates follow chapter order');
ok(plates.every((p, i) => Number(attr(p, 'data-month')) === i + 1), 'chapter order is month order, January to December');
ok(plates.every((p, i) => attr(p, 'href') === `/walkers/${chapters[i].walk.slug}`), 'each plate links to its chapter');
const linkText = (p) => unesc(p[2].replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '));
ok(plates.every((p) => attr(p, 'aria-label') === undefined), 'no aria-label replaces the link content');
ok(plates.every((p, i) => linkText(p).includes(chapters[i].walk.sentence) && linkText(p).includes(monthName(chapters[i].walk).toUpperCase()) && linkText(p).includes(chapters[i].walk.place.name)),
  'each link reads its month, sentence and detail');
ok(plates.every((p) => /<span class="seal" hidden><svg aria-hidden="true"[\s\S]*<span class="vh">read<\/span><\/span>/.test(p[2])), 'each seal carries a visually hidden "read", its svg aria-hidden');
ok(plates.every((p, i) => attr(p, 'data-umami-event') === 'walkers-index-open' && attr(p, 'data-umami-event-walker') === chapters[i].walk.slug), 'each link names its event and walker');
ok(plates.every((p) => /^\s*<svg viewBox="0 0 400 300"[^>]*aria-hidden="true"/.test(p[2])), 'each plate leads with its aria-hidden 4:3 svg');
ok(plates.every((p) => /<path class="rt"/.test(p[2]) && /<circle[^>]*class="st"/.test(p[2])), 'each plate draws its route and start dot');
ok(plates.every((p) => /style="--t:#[0-9A-Fa-f]{6};--bg:#[0-9A-Fa-f]{6}"/.test(p[1])), 'each plate carries its tint and ground');
ok(plates.every((p, i) => p[2].includes(`<span class="pf">${htmlText(chapters[i].walk.firstLine)}</span>`)), 'each plate holds its first line');
ok(/<span class="pm">JANUARY<\/span>/.test(page), 'the month is spelled in small caps');
ok(/data-slug="rosa" data-walk-date="2026-01-18" data-month="1"/.test(page), 'plates carry the local walk date and month');

console.log('\n=== detail line ===\n');
const detail = (slug) => unesc(plates.find((p) => attr(p, 'data-slug') === slug)[2].match(/<span class="pd">([^<]*)<\/span>/)[1]);
ok(plates.every((p, i) => detail(chapters[i].walk.slug).startsWith(chapters[i].walk.place.name + ' · ')), 'each detail starts with its place');
ok(/ · 2:10am · /.test(detail('daniel')), 'Daniel reads 2:10am (' + detail('daniel') + ')');
ok(/ · 2:30pm · /.test(detail('walter')), 'Walter reads 2:30pm (' + detail('walter') + ')');
ok(/ · 7:50am · 1\.6\u00A0mi$/.test(detail('rosa')), 'Rosa: place, time, miles (' + detail('rosa') + ')');
const km = chapters.find((c) => c.walk.locale === 'en-GB');
ok(!km || /\u00A0km$/.test(detail(km.walk.slug)), 'en-GB walks read in km');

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

console.log('\n=== foot, seals, weight ===\n');
const storeTags = [...page.matchAll(/<a [^>]*href="https:\/\/(?:apps\.apple\.com|play\.google\.com)[^>]*>/g)].map((m) => m[0]);
ok(storeTags.length === 2 && storeTags.every((t) => t.includes('data-umami-event-placement="walkers-index"')), 'two store badges, both placed walkers-index');
ok(/<a [^>]*class="app-store-badge"/.test(page) && /<a [^>]*class="google-play-badge"/.test(page), 'the real badge markup');
ok(page.includes('Map data © OpenStreetMap contributors'), 'the OSM line');
const seals = [...page.matchAll(/<span class="seal"([^>]*)>([\s\S]*?)<\/span>/g)];
ok(seals.length === 12 && seals.every((s) => /\bhidden\b/.test(s[1])), 'twelve seals, all hidden until JS reveals them');
ok(!/class="seal-el |data-seal-tip/.test(page), 'the index seals are bare: no tooltip strings, no seal-el classes');
ok(plates.every((p) => /class="ft"/.test(p[2]) || !/class="rs"/.test(p[2])), 'every plate that draws residential streets also draws footpaths (only a long route has neither)');
ok(plates.filter((p) => /class="ft"/.test(p[2])).length >= 11, 'at least eleven plates carry footpaths');
const ids = [...page.matchAll(/ id="(wi-seal-[a-z]+-[^"]+)"/g)].map((m) => m[1]);
ok(ids.length > 12 && new Set(ids).size === ids.length, 'seal ids are prefixed and unique (' + ids.length + ')');
ok(seals.every((s) => /width="40"/.test(s[2])), 'seals are 40 px');
ok(!/wi-thread|wi-spine|moon-toggle|moon-phase/.test(page), 'no threads, spine or moon toggle');
ok(!/styles\.css|walkers\.css|main\.js|moon\.js/.test(page.replace(/walkers-base\.css|walkers-index\.css/g, '')), 'loads none of the site styles or scripts');
const weight = weighPage(page);
ok(PAGE_CAP === 160 * 1024 && weight.total <= PAGE_CAP, 'the page is at most 160 KB raw (' + (weight.total / 1024).toFixed(1) + ' KB: plates ' + weight.plates + ', seals ' + weight.seals + ', markup ' + weight.markup + ')');
ok(weight.plates > 0 && weight.seals > 0 && weight.plates + weight.seals + weight.markup === weight.total, 'the weight splits into plates, seals and markup that add up');
const linkedCss = [...page.matchAll(/<link rel="stylesheet" href="(\/css\/[^"]+)">/g)].map((m) => readFileSync(new URL('../..' + m[1], import.meta.url), 'utf8')).join('\n');
const footerLinkRule = (linkedCss.match(/\.almanac-index a \{[^}]*\}/g) || []).join(' ');
ok(/text-decoration: none/.test(footerLinkRule), 'the almanac footer links are not underlined (the site stylesheet is not loaded)');
ok(!/border-bottom:\s*1px/.test(footerLinkRule), 'the footer links declare no border that walkers-base would override');
const focusRule = (linkedCss.match(/\.plate:focus-visible \{[^}]*\}/g) || []).find((r) => /outline:/.test(r)) || '';
ok(/outline:\s*([2-9]|\d\d+)px solid var\(--t\)/.test(focusRule), 'the shipped focus ring is a 2 px or thicker outline in the plate tint');
ok(page.includes('These walkers are composites, written from the ways people walk with Pilgrim.'), 'the composite note');
ok(page.includes('A year of walks,<br>one person at a time.') && page.includes('Every line below is a real route, on its real streets.'), 'the cover');
ok(!page.includes('NaN'), 'no NaN');
ok(page.includes('<script defer src="/js/walkers-index.js"></script>'), 'the page loads the contents behaviour, deferred');

console.log('\n=== hostile strings stay inert ===\n');
const bad = chapters.map((c) => ({ walk: JSON.parse(JSON.stringify(c.walk)), basemap: c.basemap }));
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
ok(/<link rel="stylesheet" href="\/css\/walkers-base.css">\s*<link rel="stylesheet" href="\/css\/walkers-index.css">/.test(page), 'index loads walkers-base.css then walkers-index.css');

console.log(`\npassed: ${passed}\nfailed: ${failed}`);
if (failures.length) { console.log('\nfailures:'); failures.forEach((f) => console.log('  - ' + f)); }
process.exit(failed ? 1 : 0);
