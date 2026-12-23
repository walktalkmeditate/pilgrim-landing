import { localDate, localClock } from './walk-schema.mjs';
import { sealSvg } from './template.mjs';
import { htmlText, htmlAttr } from '../sunpath/escape.mjs';
import { monthName } from './shared.mjs';
import { renderPlateSvg, PLATE_TINTS, PLATE_GROUNDS } from './plates.mjs';

const SITE = 'https://pilgrimapp.org';
const APP_STORE = 'https://apps.apple.com/app/pilgrim-mindful-walking/id6760921056';
const GOOGLE_PLAY = 'https://play.google.com/store/apps/details?id=org.walktalkmeditate.pilgrim';
const STORE_ATTRS = 'data-umami-event-placement="walkers-index"';

export const PAGE_CAP = 163840;
const PLATE_CEILING = 7000;
const PLATE_FLOOR = 4096;

const tenth = (n) => String(Math.round(n * 10) / 10);

function distanceText(walk) {
  return walk.locale === 'en-US'
    ? `${tenth(walk.distance / 1609.344)}\u00A0mi`
    : `${tenth(walk.distance / 1000)}\u00A0km`;
}

function plateHtml({ walk, basemap }, budget) {
  const { slug, sentence, firstLine, start, place } = walk;
  if (!basemap) throw new Error(`contents: ${slug} has no basemap.json, so its plate cannot be cut`);
  const date = localDate(start, place.timeZone);
  const month = Number(date.slice(5, 7));
  const tint = PLATE_TINTS[month - 1];
  const ground = PLATE_GROUNDS[walk.light] || PLATE_GROUNDS.day;
  const detail = `${place.name} · ${localClock(start, place.timeZone)} · ${distanceText(walk)}`;
  const { svg } = renderPlateSvg(walk, basemap, { budget });
  const seal = sealSvg(walk, { idPrefix: 'wi-seal-' + slug, size: 40, bare: true }).svg.replace('<svg ', '<svg aria-hidden="true" ');
  return `<li><a class="plate" href="/walkers/${htmlAttr(slug)}" style="--t:${tint};--bg:${ground}" data-slug="${htmlAttr(slug)}" data-walk-date="${date}" data-month="${month}" data-umami-event="walkers-index-open" data-umami-event-walker="${htmlAttr(slug)}">
${svg}<span class="seal" hidden>${seal}<span class="vh">read</span></span><span class="txt"><span class="pm">${htmlText(monthName(walk).toUpperCase())}</span><span class="ps">${htmlText(sentence)}</span><span class="pf">${htmlText(firstLine)}</span><span class="pd">${htmlText(detail)}</span></span></a></li>`;
}

function jsonLd(chapters, datePublished) {
  const url = `${SITE}/walkers`;
  const org = { '@id': `${SITE}#org` };
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE}#org`,
        name: 'Walk Talk Meditate',
        url: 'https://walktalkmeditate.org',
        logo: { '@type': 'ImageObject', url: `${SITE}/assets/pilgrim-logo.png` }
      },
      {
        '@type': 'CreativeWorkSeries',
        '@id': `${url}#series`,
        name: 'Twelve Walkers',
        url,
        description: DESCRIPTION,
        datePublished,
        genre: 'Composite fiction',
        author: org,
        publisher: org,
        hasPart: chapters.map((c) => ({ '@type': 'Article', '@id': `${url}/${c.walk.slug}#article`, headline: c.walk.sentence, url: `${url}/${c.walk.slug}` }))
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Pilgrim', item: SITE },
          { '@type': 'ListItem', position: 2, name: 'Twelve Walkers' }
        ]
      }
    ]
  };
}

const TITLE = 'Twelve Walkers: a year of walks, one person at a time';
const DESCRIPTION = 'Twelve composite walkers, one walk each, through a year. Each chapter shows the walk, the prompt Pilgrim wrote for it, and what Claude returned.';

export function weighPage(html) {
  const bytes = (parts) => parts.reduce((n, t) => n + Buffer.byteLength(t), 0);
  const plates = bytes(html.match(/<svg viewBox="0 0 400 300"[\s\S]*?<\/svg>/g) || []);
  const seals = bytes(html.match(/<span class="seal"[\s\S]*?<\/svg>/g) || []);
  const total = Buffer.byteLength(html);
  return { total, plates, seals, markup: total - plates - seals };
}

export function renderContentsPage({ chapters, datePublished }) {
  const bare = pageHtml({ chapters, datePublished }, 0);
  const { markup, seals } = weighPage(bare);
  const budget = Math.min(PLATE_CEILING, Math.floor((PAGE_CAP - PLATE_FLOOR - markup - seals) / chapters.length));
  return pageHtml({ chapters, datePublished }, budget);
}

function pageHtml({ chapters, datePublished }, budget) {
  const url = `${SITE}/walkers`;
  const image = `${SITE}/assets/og/walkers/index.png`;
  const imageAlt = 'Twelve Walkers: a year of walks, one person at a time.';
  const ld = JSON.stringify(jsonLd(chapters, datePublished), null, 2).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <script>
    (function () {
      var p = location.pathname;
      if (p.endsWith('.html') && p !== '/404.html') {
        history.replaceState(null, '',
          p.replace(/\\/index\\.html$/, '/').replace(/\\.html$/, '')
          + location.search + location.hash);
      }
    })();
  </script>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${htmlText(TITLE)} · Pilgrim</title>
  <meta name="description" content="${htmlAttr(DESCRIPTION)}">
  <link rel="canonical" href="${url}">

  <meta property="og:type" content="website">
  <meta property="og:title" content="${htmlAttr(TITLE)}">
  <meta property="og:description" content="${htmlAttr(DESCRIPTION)}">
  <meta property="og:url" content="${url}">
  <meta property="og:site_name" content="Pilgrim">
  <meta property="og:image" content="${image}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${htmlAttr(imageAlt)}">

  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${htmlAttr(TITLE)}">
  <meta name="twitter:description" content="${htmlAttr(DESCRIPTION)}">
  <meta name="twitter:image" content="${image}">
  <meta name="twitter:image:alt" content="${htmlAttr(imageAlt)}">

  <link rel="icon" href="/assets/favicon.png" type="image/png">
  <link rel="apple-touch-icon" href="/assets/pilgrim-logo.png">

  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,600;1,300;1,400&family=Lato:wght@400;700&display=swap" rel="stylesheet">

  <script type="application/ld+json">
${ld}
  </script>

  <script defer src="https://analytics.walktalkmeditate.org/script.js" data-website-id="29086588-fb14-43db-84b6-2528fa3f47fa"></script>

  <link rel="stylesheet" href="/css/walkers-base.css">
  <link rel="stylesheet" href="/css/walkers-index.css">
</head>
<body class="walker walker--day walkers-index">

  <a href="/" class="walkers-back">&larr; pilgrimapp.org</a>

  <div class="wrap">
    <header class="cover">
      <div>
        <div class="k">TWELVE WALKERS</div>
        <h1>A year of walks,<br>one person at a time.</h1>
      </div>
      <p class="lede">Twelve people, one year. What each one carried, and how they walked with it.<small>Every line below is a real route, on its real streets. <a href="/year" data-umami-event="walkers-index-year">See their year, painted</a></small></p>
    </header>

    <main>
      <ol class="yr">
${chapters.map((c) => plateHtml(c, budget)).join('\n')}
      </ol>
    </main>

    <div class="foot">
      <p>These walkers are composites, written from the ways people walk with Pilgrim.</p>
      <div class="badges"><a href="${APP_STORE}" class="app-store-badge" aria-label="Download on the App Store" data-umami-event="click-app-store" ${STORE_ATTRS}><span class="app-store-badge-icon" aria-hidden="true">&#63743;</span><span class="app-store-badge-text"><span class="app-store-badge-sub">Download on the</span><span class="app-store-badge-name">App Store</span></span></a><a href="${GOOGLE_PLAY}" class="google-play-badge" aria-label="Get it on Google Play" data-umami-event="click-google-play" ${STORE_ATTRS}><svg class="google-play-badge-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 22V2l18 10L3 22z"/></svg><span class="google-play-badge-text"><span class="google-play-badge-sub">Get it on</span><span class="google-play-badge-name">Google Play</span></span></a></div>
    </div>
    <p class="osm">Map data © OpenStreetMap contributors</p>
  </div>

  <footer class="almanac-footer">
    <p class="almanac-index">
      <a href="/sunpath" data-umami-event="footer-instrument-sunpath">Sun Path</a> ·
      <a href="/moonpath" data-umami-event="footer-instrument-moonpath">Moon Path</a> ·
      <a href="/daylight" data-umami-event="footer-instrument-daylight">Daylight</a>
    </p>
  </footer>

  <script defer src="/js/walkers-index.js"></script>
</body>
</html>
`;
}
