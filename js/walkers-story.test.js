/* Run via: node js/walkers-story.test.js — checks the BUILT pages. */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
let passed = 0, failed = 0; const failures = [];
function ok(c, l) { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } }
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

const pinCount = (html) => (html.match(/<g class="s-pin[ "]/g) || []).length;
const expectedPins = (w) => w.recordings.length + (w.meditations || []).length + (w.whispers || []).length + (w.cairn ? 1 : 0) + (w.waypoints || []).length + (w.photos || []).length;

const slugs = fs.readdirSync(path.join(ROOT, 'walkers/_src')).filter((s) => fs.existsSync(path.join(ROOT, 'walkers/_src', s, 'basemap.json')));
ok(slugs.includes('sarah'), 'Sarah is a story page');

slugs.forEach((slug) => {
  console.log('\n=== ' + slug + ' ===\n');
  const page = read(`walkers/${slug}/index.html`);
  const walk = JSON.parse(read(`walkers/_src/${slug}/walk.json`));
  const data = JSON.parse(page.match(/<script type="application\/json" id="s-data">([\s\S]*?)<\/script>/)[1]);
  ok(/<body class="walker walker-story walker-story--/.test(page), 'story body classes');
  ok(/<g id="s-base">[\s\S]*<path class="bm-water"/.test(page) && (page.match(/class="bm-res"/g) || []).length > 50, 'the real streets and water are drawn in the page');
  ok(data.route.length === walk.route.length, 'the route keeps every point (' + data.route.length + ')');
  ok(pinCount(page) === expectedPins(walk), 'one pin per event: ' + expectedPins(walk));
  ok(data.recordings.every((r, i) => r.words.join(' ') === walk.recordings[i].text), 'bubble words are the recordings, verbatim');
  ok(data.cards.length === (page.match(/<section class="s-card[ "]/g) || []).length, 'one data entry per card section');
  ok(data.cards[0].ghost && !data.cards[0].phone, 'the hero shows the ghost route, no phone');
  ok(data.cards[data.cards.length - 1].letter, 'the story ends on the letter');
  ok(data.cards.some((c) => c.end && c.after === 'summary') && page.includes('data-screen="summary"'), 'pressing End brings up the walk summary, as the app does');
  ok(data.cards.every((c) => !c.phone || page.includes(`data-screen="${c.screen}"`)), 'every card\'s screen is in the phone');
  ok(!page.includes('NaN') && !page.includes('undefined'), 'no NaN or undefined anywhere');
  ok(page.includes('data-umami-event="footer-instrument-sunpath"'), 'the site footer is on the story page');
  ok(page.includes('Map data © OpenStreetMap contributors'), 'OSM attribution');
  ok(/class="app-store-badge"[^>]*data-umami-event="click-app-store"[^>]*data-umami-event-placement="walker-/.test(page) || /class="app-store-badge"[\s\S]{0,300}placement="walker-/.test(page), 'the App Store badge, placed');
  ok(/class="google-play-badge"[\s\S]{0,300}placement="walker-/.test(page), 'the Google Play badge, placed');
  ok(/<span class="w-end" data-walker="/.test(page), 'chapter-end hook for reading state');
  ok(/<details class="w-prompt-full">[\s\S]*<pre>/.test(page), 'the whole prompt is in the text, for readers and search');
  ok(!/id="moon-toggle"/.test(page) && !/\/js\/main\.js/.test(page), 'one dark design: no theme toggle, no main.js');
  ok(/<a href="\/walkers" class="walkers-back">/.test(page), 'the shared back link');
  const proseWords = (s) => (s.replace(/<[^>]+>/g, ' ').match(/\S+/g) || []).length;
  const chapterText = read(`walkers/_src/${slug}/chapter.html`).match(/<p>[\s\S]*?<\/p>/g).map((p) => p.replace(/<[^>]+>/g, '')).join(' ');
  const cardsText = (page.match(/<main class="s-cards">([\s\S]*?)<\/main>/) || ['', ''])[1];
  ok(proseWords(cardsText) >= proseWords(chapterText), 'every word of the prose is on the page');
  const replyFirst = read(`walkers/_src/${slug}/reply.md`).trim().split('\n')[0].trim().replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const stage = (page.match(/<div class="s-stage"[\s\S]*?<!-- \/s-phone -->/) || [''])[0];
  ok(/<figure class="w-reply">/.test(cardsText) && cardsText.includes(replyFirst) && !stage.includes('<figure class="w-reply">'), 'the reply is in the reading flow, outside the hidden stage');
});

console.log('\n=== chapters without a basemap are untouched ===\n');
const john = read('walkers/john/index.html');
ok(/<main class="w-body">/.test(john) && !/walker-story/.test(john), 'John still uses the article template');

(async () => {
  console.log('\n=== every event kind, rendered on a fixture ===\n');
  const { renderStoryPage } = await import('../scripts/walkers/story-page.mjs');
  const basemap = JSON.parse(read('walkers/_src/sarah/basemap.json'));
  const all = fs.readdirSync(path.join(ROOT, 'walkers/_src')).filter((s) => fs.existsSync(path.join(ROOT, 'walkers/_src', s, 'walk.json')));
  all.forEach((slug) => {
    const w = JSON.parse(read(`walkers/_src/${slug}/walk.json`));
    const html = renderStoryPage({ walk: w, sourceHtml: read(`walkers/_src/${slug}/chapter.html`), replyText: read(`walkers/_src/${slug}/reply.md`).trim(), prev: null, next: null, datePublished: '2026-11-30', basemap, screens: fs.existsSync(path.join(ROOT, 'walkers/_src', slug, 'screens.json')) ? JSON.parse(read(`walkers/_src/${slug}/screens.json`)) : {} });
    const d = JSON.parse(html.match(/<script type="application\/json" id="s-data">([\s\S]*?)<\/script>/)[1]);
    ok(pinCount(html) === expectedPins(w), slug + ': pins = recordings + meditations + whispers + cairn + waypoints + photos (' + expectedPins(w) + ')');
    ok(d.events.length === expectedPins(w) && d.events.every((e, i) => i === 0 || d.events[i - 1].at <= e.at), slug + ': events are in time order');
    ok(d.events.every((e) => Number.isFinite(e.x) && Number.isFinite(e.y) && Number.isFinite(e.at)), slug + ': every event has a position and a time');
    ok((html.match(/class="s-med"/g) || []).length === (w.meditations || []).length, slug + ': a dawn route segment per meditation');
    ok(!html.includes('NaN') && !html.includes('undefined'), slug + ': no NaN or undefined');
    d.recordings.forEach((r, i) => ok(d.cards.some((c) => c.recs.includes(i)), slug + ': recording ' + i + ' has a bubble on some card'));
  });
  const walter = JSON.parse(read('walkers/_src/walter/walk.json'));
  walter.recordings[2].at = walter.recordings[1].at + 60;
  const crowded = renderStoryPage({ walk: walter, sourceHtml: read('walkers/_src/walter/chapter.html'), replyText: read('walkers/_src/walter/reply.md').trim(), prev: null, next: null, datePublished: '2026-11-30', basemap, screens: {} });
  const cd = JSON.parse(crowded.match(/<script type="application\/json" id="s-data">([\s\S]*?)<\/script>/)[1]);
  ok(cd.cards.some((c) => c.recs.length === 2 && c.recs[0] === 1 && c.recs[1] === 2), 'a Walter-shaped moment holding two recordings gets two bubbles, in order');
  ok([0, 1, 2].every((i) => cd.cards.some((c) => c.recs.includes(i))), 'and all three recordings are still reachable');
  console.log('\n=== weather and light ===\n');
  const zlib = require('zlib');
  const gz = (t) => zlib.gzipSync(Buffer.from(t)).length;
  const EXPECT = { john: ['clouds'], maya: ['clouds'], rosa: [], ben: ['snow'], daniel: ['stars'], tomas: ['fog'], walter: ['clouds'], priya: ['overcast'], elijah: [], grace: ['clouds', 'golden'], amara: ['clouds'], sarah: ['fog'] };
  const layersOf = (html) => [...html.matchAll(/<div class="s-(?:fog|wx) s-(?:fog|wx)--(\w+)"/g)].map((m) => m[1]);
  const render = (w, slug) => renderStoryPage({ walk: w, sourceHtml: read(`walkers/_src/${slug}/chapter.html`), replyText: read(`walkers/_src/${slug}/reply.md`).trim(), prev: null, next: null, datePublished: '2026-11-30', basemap, screens: fs.existsSync(path.join(ROOT, 'walkers/_src', slug, 'screens.json')) ? JSON.parse(read(`walkers/_src/${slug}/screens.json`)) : {} });
  all.forEach((slug) => {
    const w = JSON.parse(read(`walkers/_src/${slug}/walk.json`));
    const html = render(w, slug);
    ok(JSON.stringify(layersOf(html)) === JSON.stringify(EXPECT[slug]), slug + ': carries exactly the layers ' + JSON.stringify(EXPECT[slug]) + ' (got ' + JSON.stringify(layersOf(html)) + ')');
    ok(html.includes('<svg class="s-moon"') === (slug === 'daniel'), slug + ': the moon is drawn for the clear night walk only');
    ok(html === render(w, slug), slug + ': the layers are deterministic');
  });
  const { weatherLayers } = await import('../scripts/walkers/weather.mjs');
  const conditions = read('scripts/walkers/walk-schema.mjs').match(/const CONDITIONS = \[([^\]]*)\]/)[1].match(/\w+/g);
  const known = ['fog', 'snow', 'overcast', 'clouds', 'stars'];
  conditions.forEach((c) => ['dawn', 'day', 'golden', 'dusk', 'night'].forEach((l) => {
    const got = weatherLayers({ light: l, weather: { condition: c } });
    ok(got.every((n) => known.concat('golden').includes(n)) && got.filter((n) => n !== 'golden').length <= 1, c + ' / ' + l + ': at most one weather layer, a known one (' + got.join('+') + ')');
  }));
  const tonight = JSON.parse(read('walkers/_src/daniel/walk.json'));
  const moonOf = (iso) => render({ ...tonight, start: iso }, 'daniel').match(/<svg class="s-moon"[\s\S]*?<\/svg>/)[0];
  ok(moonOf('2026-11-20T02:00:00Z') !== moonOf('2026-11-27T02:00:00Z'), 'the moon follows the date: a week on, a different shape');
  const css = read('css/walkers-story.css');
  ['fog', 'snow', 'overcast', 'clouds', 'stars', 'golden'].forEach((n) => {
    const m = css.match(new RegExp('/\\* wx:' + n + ' \\*/([\\s\\S]*?)/\\* /wx \\*/'));
    ok(!!m, n + ': its CSS is marked');
    if (!m) return;
    const sample = n === 'fog' ? read('walkers/sarah/index.html').match(/<div class="s-fog[\s\S]*?<\/div>/)[0] : (render({ ...tonight, light: n === 'golden' ? 'golden' : 'night', weather: { ...tonight.weather, condition: { snow: 'snow', overcast: 'overcast', clouds: 'partlyCloudy', stars: 'clear', golden: 'clear', fog: 'fog' }[n] } }, 'daniel').match(new RegExp('<div class="s-wx s-wx--' + n + '"[\\s\\S]*?</div>')) || [''])[0];
    ok(sample.length > 0, n + ': its markup is on a page');
    ok(gz(m[1] + sample) < 2048, n + ': CSS + markup under 2 KB gz (' + gz(m[1] + sample) + ' B)');
  });
  ok(/@media \(prefers-reduced-motion: reduce\)\s*\{[^}]*\.s-wx[^}]*animation: none/.test(css), 'under reduced motion every weather layer is still');
})().then(() => {
console.log(`\npassed: ${passed}\nfailed: ${failed}`);
if (failures.length) { console.log('\nfailures:'); failures.forEach((f) => console.log('  - ' + f)); }
process.exit(failed ? 1 : 0);
});
