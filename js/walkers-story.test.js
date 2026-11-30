/* Run via: node js/walkers-story.test.js — checks the BUILT pages. */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
let passed = 0, failed = 0; const failures = [];
function ok(c, l) { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } }
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

const pinCount = (html) => (html.match(/<g class="s-pin[ "]/g) || []).length;
const expectedPins = (w) => w.recordings.length + (w.meditations || []).length + (w.whispers || []).length + (w.cairn ? 1 : 0) + (w.waypoints || []).length + (w.photos || []).length + (w.seek ? w.seek.arrivals.length : 0) - (w.seek ? w.waypoints.filter((p) => w.seek.arrivals.includes(p.at)).length : 0);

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
  const endKey = walk.honor ? 'summary-honor' : walk.seek && walk.seek.arrivals.length ? 'summary-seek' : 'summary';
  const endCard = data.cards.find((c) => c.end);
  ok(endCard.screen.split('-')[0] === 'active' ? endCard.after === endKey && page.includes(`data-screen="${endKey}"`) : endCard.after === null, 'pressing End brings up the walk\'s own summary (' + endKey + ') from an active screen, and only from there: the last clock card shows ' + endCard.screen);
  ok(data.cards.every((c) => !c.after || c.screen.split('-')[0] === 'active'), 'only an active screen has an End to press');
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
const plain = fs.readdirSync(path.join(ROOT, 'walkers/_src')).find((s) => fs.existsSync(path.join(ROOT, 'walkers/_src', s, 'walk.json')) && !fs.existsSync(path.join(ROOT, 'walkers/_src', s, 'basemap.json')));
if (plain) {
  const page = read(`walkers/${plain}/index.html`);
  ok(/<main class="w-body">/.test(page) && !/walker-story/.test(page), plain + ' (no basemap yet) still uses the article template');
}

(async () => {
  console.log('\n=== the spec guards, on every built page ===\n');
  const { projector } = await import('../scripts/walkers/basemap.mjs');
  const { SCREEN_IDS } = await import('../scripts/walkers/story-cards.mjs');
  const published = fs.readdirSync(path.join(ROOT, 'walkers/_src')).filter((s) => fs.existsSync(path.join(ROOT, 'walkers/_src', s, 'walk.json')));
  ok(published.length === 12 && slugs.length === 12, 'all twelve chapters are story pages (' + slugs.length + ' of ' + published.length + ')');
  const pointsOf = (d) => [...d.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map((m) => [+m[1], +m[2]]);
  slugs.forEach((slug) => {
    const page = read(`walkers/${slug}/index.html`);
    const walk = JSON.parse(read(`walkers/_src/${slug}/walk.json`));
    const basemap = JSON.parse(read(`walkers/_src/${slug}/basemap.json`));
    const stage = page.match(/<div class="s-stage" aria-hidden="true">[\s\S]*?<!-- \/s-phone -->/)[0];
    const svg = stage.match(/<svg class="s-map"[\s\S]*?<\/svg>\n/)[0];
    const close = page.match(/<section class="s-close">[\s\S]*?<\/section>/)[0];
    const d = JSON.parse(page.match(/<script type="application\/json" id="s-data">([\s\S]*?)<\/script>/)[1]);

    ok(/<defs><g id="s-base">[\s\S]*?<path class="bm-res"[\s\S]*?<\/g>/.test(svg) && svg.includes('<use href="#s-base"/>'), slug + ': the stage SVG holds the basemap and draws it');
    const base = svg.match(/<g id="s-base">([\s\S]*?)<\/g>/)[1];
    const names = (svg.match(/<g class="s-labels">([\s\S]*?)<\/g>/) || ['', ''])[1];
    ok(!base.includes('bm-lb') && (names.match(/<text class="bm-lb/g) || []).length === basemap.labels.length, slug + ': the ' + basemap.labels.length + ' place names are on the stage map, not in #s-base, so the phone mini-map and the summary vignette carry none');
    ok((svg.match(/<path class="s-ghost-halo" d="([^"]*)"/) || [])[1] === svg.match(/<path class="s-ghost" d="([^"]*)"/)[1] && svg.indexOf('s-ghost-halo') < svg.indexOf('class="s-ghost"'), slug + ': the ghost route has its halo, the same line, drawn underneath');
    const ghost = pointsOf(svg.match(/<path class="s-ghost" d="([^"]*)"/)[1]);
    const walked = pointsOf(svg.match(/<path class="s-walk" d="([^"]*)"/)[1]);
    ok(ghost.length === walk.route.length && walked.length === walk.route.length, slug + ': the drawn route has the walk\'s ' + walk.route.length + ' points (ghost ' + ghost.length + ', walked ' + walked.length + ')');
    ok(pinCount(svg) === expectedPins(walk), slug + ': the stage carries ' + expectedPins(walk) + ' pins (got ' + pinCount(svg) + ')');

    const notes = read(`walkers/_src/${slug}/chapter.html`).match(/<note\b[^>]*>/g) || [];
    ok(notes.length > 0 && notes.every((n) => /\sscreen="[^"]+"/.test(n)), slug + ': every <note> has a screen= attribute (' + notes.length + ')');
    ok(notes.every((n) => SCREEN_IDS.includes((n.match(/\sscreen="([^"]+)"/) || [, ""])[1].trim().split(/\s+/)[0])), slug + ': every <note> names a library screen or none');
    const story = d.cards.filter((c) => !c.ghost && !c.letter);
    ok(story.every((c) => !c.phone || (SCREEN_IDS.includes(c.screen.split('-')[0]) && stage.includes(`data-screen="${c.screen}"`))), slug + ': every phone card shows a library screen the phone carries');
    const noneNotes = notes.filter((n) => /\sscreen="none"/.test(n)).length;
    ok(story.some((c) => !c.phone) === noneNotes > 0, slug + ': a card steps the phone aside only under a screen="none" note (' + noneNotes + ')');
    ok([...stage.matchAll(/data-screen="([^"]+)"/g)].every((m) => SCREEN_IDS.includes(m[1].split('-')[0]) && m[1] !== 'none'), slug + ': every screen in the phone is from the library');

    const P = projector(basemap.origin);
    ok(d.slug === walk.slug && d.distance === walk.distance && d.steps === walk.steps, slug + ': the embedded JSON carries the walk\'s slug, distance and steps');
    ok(d.total === walk.durations.walk + walk.durations.talk + walk.durations.meditate, slug + ': the embedded total is walk + talk + meditate');
    ok(d.imperial === (walk.locale === 'en-US'), slug + ': units follow the walk\'s locale');
    const [hh, mm] = walk.start.match(/T(\d\d):(\d\d)/).slice(1).map(Number);
    ok(d.startMinutes === hh * 60 + mm, slug + ': the clock starts at the walk\'s start time');
    ok(walk.route.every((p, i) => { const [x, y] = P(p.lat, p.lon); return Math.abs(d.route[i][0] - x) < 0.06 && Math.abs(d.route[i][1] - y) < 0.06 && d.route[i][2] === p.alt; }), slug + ': every route point is the walk\'s, projected');
    ok(ghost.every(([x, y], i) => x === d.route[i][0] && y === d.route[i][1]), slug + ': the drawn route is the embedded route');
    ok(JSON.stringify(d.meditations) === JSON.stringify(walk.meditations.map((m) => ({ at: m.at, seconds: m.seconds }))), slug + ': meditations match walk.json');
    ok(d.recordings.length === walk.recordings.length && d.recordings.every((r, i) => r.at === walk.recordings[i].at && r.seconds === walk.recordings[i].seconds), slug + ': recordings keep their times and lengths');
    ok(d.events.length === expectedPins(walk), slug + ': one embedded event per pin');

    ok(/<svg class="s-map" viewBox="[^"]+" preserveAspectRatio="xMidYMid meet"/.test(svg), slug + ': without JS the plate is fitted whole (meet), so a tall or wide route keeps every pin on screen');
    ok(stage.includes('<p class="s-osm">Map data © OpenStreetMap contributors</p>'), slug + ': OSM attribution on the stage');
    ok(close.includes('Map data © OpenStreetMap contributors'), slug + ': OSM attribution in the close');
  });

  console.log('\n=== the status bar at Home ===\n');
  const HOME_CLOCK = { amara: 20 * 60 + 5, elijah: 16 * 60, grace: 21 * 60, maya: 8 * 60 + 50 };
  slugs.forEach((slug) => {
    const d = JSON.parse(read(`walkers/${slug}/index.html`).match(/<script type="application\/json" id="s-data">([\s\S]*?)<\/script>/)[1]);
    const screensPath = `walkers/_src/${slug}/screens.json`;
    const home = fs.existsSync(path.join(ROOT, screensPath)) ? JSON.parse(read(screensPath)).home : undefined;
    ok(d.homeMinutes === HOME_CLOCK[slug], slug + ': the Home clock is ' + (HOME_CLOCK[slug] === undefined ? 'the walk\'s end' : 'the time the prose gives (' + HOME_CLOCK[slug] + ' min)'));
    if (!home) return;
    const homeProse = read(`walkers/_src/${slug}/chapter.html`).match(/<moment at="Home">([\s\S]*?)<\/moment>/)[1].replace(/<note[\s\S]*?<\/note>/g, '').replace(/<[^>]+>/g, '');
    ok(homeProse.includes(home.prose), slug + ': the Home prose says "' + home.prose + '"');
    ok(d.homeMinutes >= d.startMinutes + Math.floor(d.total / 60), slug + ': Home comes after the walk ends');
  });

  console.log('\n=== the Honor numbers are quoted from the prose ===\n');
  ['john', 'rosa'].forEach((slug) => {
    const honor = JSON.parse(read(`walkers/_src/${slug}/screens.json`)).honor;
    const chapter = read(`walkers/_src/${slug}/chapter.html`).replace(/<note[\s\S]*?<\/note>/g, '').replace(/<[^>]+>/g, '');
    ok(chapter.includes(honor.prose), slug + ': the chapter says "' + honor.prose + '"');
    const said = honor.prose.match(/(\d+) minutes (before|after) you/);
    ok(!!said && (said[2] === 'before' ? -Number(said[1]) : Number(said[1])) === honor.after, slug + ': honor.after ' + honor.after + ' is the number that line gives');
  });

  console.log('\n=== End lands only from an active screen ===\n');
  const elijahData = JSON.parse(read('walkers/elijah/index.html').match(/<script type="application\/json" id="s-data">([\s\S]*?)<\/script>/)[1]);
  const elijahEnd = elijahData.cards.find((c) => c.end);
  ok(elijahEnd.screen === 'summary-elevation' && elijahEnd.after === null, 'Elijah: his last clock card shows the summary\'s elevation, and it stays there (no End to press)');
  ok(slugs.filter((s) => JSON.parse(read(`walkers/${s}/index.html`).match(/id="s-data">([\s\S]*?)<\/script>/)[1]).cards.some((c) => c.after)).length === slugs.length - 1, 'every page but Elijah\'s ends from an active screen');

  console.log('\n=== a quoted greeting is shown by a greeting note ===\n');
  const { WALK_GREETING, SEEK_GREETING } = await import('../scripts/walkers/screens/active.mjs');
  const GREETINGS = [...Object.values(WALK_GREETING), ...Object.values(SEEK_GREETING)];
  slugs.forEach((slug) => {
    const moments = [...read(`walkers/_src/${slug}/chapter.html`).matchAll(/<moment\b[^>]*>([\s\S]*?)<\/moment>/g)].map((m) => m[1]);
    moments.forEach((m) => {
      const prose = m.replace(/<note[\s\S]*?<\/note>/g, '').replace(/<[^>]+>/g, '');
      const quoted = GREETINGS.filter((g) => prose.includes(g));
      if (!quoted.length) return;
      const notes = m.match(/<note\b[^>]*>/g) || [];
      ok(notes.some((n) => /\sscreen="active[^"]*\bgreeting\b/.test(n)), slug + ': the prose quotes "' + quoted[0] + '", so a note in that moment shows the greeting');
    });
  });
  ok(/\sscreen="active greeting"/.test(read('walkers/_src/daniel/chapter.html')) && /\sscreen="active honor greeting"/.test(read('walkers/_src/rosa/chapter.html')), 'Daniel and Rosa show the greeting the app picks for a clear day');
  ok(read('walkers/daniel/index.html').includes('<div class="ph-greet">A clear day for wandering</div>') && read('walkers/rosa/index.html').includes('<div class="ph-greet">A clear day for wandering</div>'), 'the built pages carry the clear-day greeting');

  console.log('\n=== Sarah\'s Settings notes show the row their path names ===\n');
  const sarahChapter = read('walkers/_src/sarah/chapter.html');
  ok(/path="Settings → Voice → Dynamic Voice" screen="settings voice:dynamic-voice"/.test(sarahChapter) && /path="Settings → Voice → Thought Threads" screen="settings voice:thought-threads"/.test(sarahChapter), 'Sarah: Dynamic Voice and Thought Threads notes name their settings rows');
  const sarahPage = read('walkers/sarah/index.html');
  ok(sarahPage.includes('data-screen="settings-voice:dynamic-voice"') && sarahPage.includes('data-screen="settings-voice:thought-threads"'), 'Sarah: the phone carries both Settings screens');

  console.log('\n=== every event kind, rendered on a fixture ===\n');
  const { renderStoryPage } = await import('../scripts/walkers/story-page.mjs');
  const basemap = JSON.parse(read('walkers/_src/sarah/basemap.json'));
  const all = fs.readdirSync(path.join(ROOT, 'walkers/_src')).filter((s) => fs.existsSync(path.join(ROOT, 'walkers/_src', s, 'walk.json')));
  all.forEach((slug) => {
    const w = JSON.parse(read(`walkers/_src/${slug}/walk.json`));
    const html = renderStoryPage({ walk: w, sourceHtml: read(`walkers/_src/${slug}/chapter.html`), replyText: read(`walkers/_src/${slug}/reply.md`).trim(), prev: null, next: null, datePublished: '2026-11-30', basemap, screens: fs.existsSync(path.join(ROOT, 'walkers/_src', slug, 'screens.json')) ? JSON.parse(read(`walkers/_src/${slug}/screens.json`)) : {} });
    const d = JSON.parse(html.match(/<script type="application\/json" id="s-data">([\s\S]*?)<\/script>/)[1]);
    ok(pinCount(html) === expectedPins(w), slug + ': pins = recordings + meditations + whispers + cairn + waypoints + photos + seek clearings, minus waypoints that are an arrival (' + expectedPins(w) + ')');
    ok(d.events.length === expectedPins(w) && d.events.every((e, i) => i === 0 || d.events[i - 1].at <= e.at), slug + ': events are in time order');
    ok(d.events.every((e) => Number.isFinite(e.at)) && [...html.matchAll(/<g class="s-pin[ "][^>]*transform="translate\((-?[\d.]+) (-?[\d.]+)\)"/g)].length === expectedPins(w), slug + ': every event has a time and every pin a position');
    ok((html.match(/class="s-med"/g) || []).length === (w.meditations || []).length, slug + ': a dawn route segment per meditation');
    ok(!html.includes('NaN') && !html.includes('undefined'), slug + ': no NaN or undefined');
    d.recordings.forEach((r, i) => ok(d.cards.some((c) => c.recs.includes(i)), slug + ': recording ' + i + ' has a bubble on some card'));
  });
  const walter = JSON.parse(read('walkers/_src/walter/walk.json'));
  walter.recordings[2].at = walter.recordings[1].at + 60;
  const crowded = renderStoryPage({ walk: walter, sourceHtml: read('walkers/_src/walter/chapter.html'), replyText: read('walkers/_src/walter/reply.md').trim(), prev: null, next: null, datePublished: '2026-11-30', basemap, screens: JSON.parse(read('walkers/_src/walter/screens.json')) });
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
  console.log('\n=== Honor, Seek, the hero meta, dates ===\n');
  const dataOf = (html) => JSON.parse(html.match(/<script type="application\/json" id="s-data">([\s\S]*?)<\/script>/)[1]);
  const john = JSON.parse(read('walkers/_src/john/walk.json'));
  const lagged = renderStoryPage({ walk: john, sourceHtml: read('walkers/_src/john/chapter.html'), replyText: read('walkers/_src/john/reply.md').trim(), prev: null, next: null, datePublished: '2026-11-30', basemap, screens: { honor: { after: 9 } } });
  const ld = dataOf(lagged);
  const johnTotal = john.durations.walk + john.durations.talk + john.durations.meditate;
  ok(ld.light && Math.abs(ld.light.pace - johnTotal / (johnTotal + 540)) < 1e-9, 'John: screens.json honor.after 9 sets the light to arrive nine minutes late');
  ok((lagged.match(/class="s-light"/g) || []).length === 1, 'John: the sharer is one light on the map');
  const together = dataOf(renderStoryPage({ walk: john, sourceHtml: read('walkers/_src/john/chapter.html'), replyText: read('walkers/_src/john/reply.md').trim(), prev: null, next: null, datePublished: '2026-11-30', basemap, screens: {} }));
  ok(together.light && together.light.pace === 1, 'an Honor walk with no after: keeps the walker\'s pace');
  const rosa = JSON.parse(read('walkers/_src/rosa/walk.json'));
  const rosaTotal = rosa.durations.walk + rosa.durations.talk + rosa.durations.meditate;
  ok(Math.abs(dataOf(render(rosa, 'rosa')).light.pace - rosaTotal / (rosaTotal - 420)) < 1e-9, 'Rosa: her own April walk leads, arriving 7 minutes before her (after:-7, from her prose)');
  ok(!/class="s-light"/.test(render(JSON.parse(read('walkers/_src/amara/walk.json')), 'amara')) && !('light' in dataOf(render(JSON.parse(read('walkers/_src/amara/walk.json')), 'amara'))), 'a walk with no Honor has no light');
  ok(/\.s-light\s*\{[^}]*stone/.test(read('css/walkers-story.css')), 'the light is stone-coloured');

  const tomas = JSON.parse(read('walkers/_src/tomas/walk.json'));
  const tomasHtml = render(tomas, 'tomas');
  ok(new RegExp('<p class="s-meta">[^]*?' + tomas.honor.stageLabel + '[^]*?</p>').test(tomasHtml), 'Tomas: the stage label is in the hero meta');
  ok(!/stage \d+ of/.test(render(john, 'john').match(/<p class="s-meta">[^]*?<\/p>/)[0]), 'a walk with no stage label adds nothing');

  const amara = JSON.parse(read('walkers/_src/amara/walk.json'));
  const ad = dataOf(render(amara, 'amara'));
  const clearings = ad.events.filter((e) => e.kind === 'seek');
  ok(clearings.length === amara.seek.arrivals.length, 'Amara: one clearing per arrival');
  ok(clearings.every((e, i) => e.at === amara.seek.arrivals[i]), 'each clearing sits at its arrival time');
  const amaraHtml = render(amara, 'amara');
  ok(amara.waypoints.every((p) => amara.seek.arrivals.includes(p.at)) && !/s-pin--wp/.test(amaraHtml) && !/class="s-wp-dot"/.test(amaraHtml), 'Amara: a waypoint at an arrival is not a second mark');
  ok(amara.waypoints.every((p) => new RegExp('s-pin--seek[^]*?<text class="s-wp-label" x="38"[^>]*>' + p.label).test(amaraHtml)), 'Amara: each clearing carries its waypoint label, clear of the 34px icon');
  ok(ad.events.length === amara.recordings.length + amara.meditations.length + amara.whispers.length + (amara.cairn ? 1 : 0) + amara.photos.length + amara.seek.arrivals.length, 'Amara: events = the other kinds + one per arrival');
  const { honorAfter } = await import('../scripts/walkers/story-page.mjs');
  ok(honorAfter({ honor: { after: -7 } }) === -7 && honorAfter({ honor: { after: 9 } }) === 9, 'screens.json honor.after is read, signed');
  ok(honorAfter({ honor: { replies: 1 } }) === 0 && honorAfter({}) === 0 && honorAfter() === 0, 'without honor.after the light keeps the walker\'s pace');
  const johnData = dataOf(read('walkers/john/index.html'));
  ok(Math.abs(johnData.light.pace - johnTotal / (johnTotal + 540)) < 1e-9, 'John\'s built page: the light arrives nine minutes late, from screens.json');
  const johnEnd = read('walkers/john/index.html').match(/data-screen="summary-honor"[\s\S]*?<\/section>|data-screen="summary-honor"[^]{0,2000}/)[0];
  ok(/they arrived 9 minutes after you/.test(johnEnd) && /1 reply/.test(johnEnd), 'John\'s end summary is the Honor summary with his numbers');
  ok(/they arrived 7 minutes before you/.test(read('walkers/rosa/index.html').match(/data-screen="summary-honor"[^]{0,2000}/)[0]), 'Rosa\'s end summary reads they arrived 7 minutes before you');
  ok(/<g class="s-pin s-pin--seek"[^>]*><circle[^>]*><image href="\/assets\/walkers\/seek-clearing\.svg"/.test(render(amara, 'amara')), 'a clearing is drawn with the seek-clearing glyph');
  ok(ad.events.every((e, i) => i === 0 || ad.events[i - 1].at <= e.at), 'clearings sit in time order among the other events');

  const grace = JSON.parse(read('walkers/_src/grace/walk.json'));
  const graceMeta = render(grace, 'grace').match(/<p class="s-meta">([^]*?)<\/p>/)[1];
  ok(/\d{1,2} \w+ \d{4}/.test(graceMeta) && !/\w+ \d{1,2}, \d{4}/.test(graceMeta), 'Grace: the hero date reads day month year (en-GB): ' + graceMeta.replace(/<[^>]+>/g, ''));
  const sarahMeta = read('walkers/sarah/index.html').match(/<p class="s-meta">([^]*?)<\/p>/)[1];
  ok(/\w+day, \d{1,2} \w+ \d{4}|\w+day, \w+ \d{1,2}, \d{4}/.test(sarahMeta), 'Sarah: her date stays in her own (en-US) form');
  const summaryOf = (w, slug) => render(w, slug).match(/data-screen="summary(?:-honor|-seek)?"[^>]*><div class="ph-hdr">([^<]*)</)[1];
  ok(/^\d{1,2} \w+ \d{4}$/.test(summaryOf(grace, 'grace')), 'Grace: the summary screen date is en-GB: ' + summaryOf(grace, 'grace'));
  ok(/^\w+ \d{1,2}, \d{4}$/.test(summaryOf(john, 'john')), 'John: the summary date is en-US');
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
  {
    const still = [...css.matchAll(/@media \(prefers-reduced-motion: reduce\)\s*\{[^}]*\.s-wx i[^}]*animation: none/g)].map((m) => m.index);
    const moving = [...css.matchAll(/^\.s-wx--\w+ i \{[^}]*animation: s-/gm)].map((m) => m.index);
    ok(still.length > 0 && moving.length > 0 && Math.max(...still) > Math.max(...moving), 'the reduced-motion stop comes after every weather animation, so the cascade lets it win (' + moving.length + ' layers)');
  }
})().then(async () => {
console.log('\n=== a chapter walked on a turning links to its Sun Path page ===\n');
{
  const { turningForDate } = await import(path.join(ROOT, 'scripts/walkers/turnings.mjs'));
  const { localDate } = await import(path.join(ROOT, 'scripts/walkers/walk-schema.mjs'));
  let turned = 0;
  fs.readdirSync(path.join(ROOT, 'walkers/_src')).filter((d) => fs.existsSync(path.join(ROOT, 'walkers/_src', d, 'walk.json'))).forEach((slug) => {
    const w = JSON.parse(fs.readFileSync(path.join(ROOT, 'walkers/_src', slug, 'walk.json'), 'utf8'));
    const t = turningForDate(localDate(w.start, w.place.timeZone), w.place.timeZone);
    const html = fs.readFileSync(path.join(ROOT, 'walkers', slug, 'index.html'), 'utf8');
    if (t) { turned++; ok(html.includes(`href="/sunpath/${t.key}" data-umami-event="walker-turning"`) && fs.existsSync(path.join(ROOT, 'sunpath', t.key, 'index.html')), slug + ': links to /sunpath/' + t.key + ', and that page exists'); }
    else ok(!html.includes('walker-turning'), slug + ': no turning link on an ordinary day');
  });
  ok(turned >= 2, 'at least two chapters fall on a turning (' + turned + ')');
}

console.log(`\npassed: ${passed}\nfailed: ${failed}`);
if (failures.length) { console.log('\nfailures:'); failures.forEach((f) => console.log('  - ' + f)); }
process.exit(failed ? 1 : 0);
});
