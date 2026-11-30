import { lunarPhase, WEATHER_LABELS } from './prompt.mjs';
import { localDate, localClock } from './walk-schema.mjs';
import { sealSvg } from './template.mjs';
import { htmlText, htmlAttr } from '../sunpath/escape.mjs';

const SITE = 'https://pilgrimapp.org';
const APP_STORE = 'https://apps.apple.com/app/pilgrim-mindful-walking/id6760921056';
const GOOGLE_PLAY = 'https://play.google.com/store/apps/details?id=org.walktalkmeditate.pilgrim';
const STORE_ATTRS = 'data-umami-event-placement="walkers-index"';

const ROW_UNITS = 100;
const SPINE_X = 4;
const BRANCH_END_X = 20;
const THREAD_BULGE_X = 34;
const BRANCH_Y = 30;
const MOON_R = 6;

const tenth = (n) => String(Math.round(n * 10) / 10);

function distanceText(walk) {
  return walk.locale === 'en-US'
    ? `${tenth(walk.distance / 1609.344)} mi`
    : `${tenth(walk.distance / 1000)} km`;
}

function monthName(walk) {
  return new Intl.DateTimeFormat('en-US', { timeZone: walk.place.timeZone, month: 'long' }).format(new Date(walk.start));
}

// The same lit-part curve as SealCore's moonMark, at the size of a word.
function moonSvg(phase) {
  const c = MOON_R + 1, r = MOON_R;
  let lit;
  if (phase < 0.5) {
    const s = 1 - phase * 4;
    lit = `M ${c},${c - r} A ${r},${r} 0 0,1 ${c},${c + r} C ${c + r * s},${c + r * 0.55} ${c + r * s},${c - r * 0.55} ${c},${c - r} Z`;
  } else {
    const s = (phase - 0.5) * 4 - 1;
    lit = `M ${c},${c + r} A ${r},${r} 0 0,1 ${c},${c - r} C ${c - r * s},${c - r * 0.55} ${c - r * s},${c + r * 0.55} ${c},${c + r} Z`;
  }
  const rounded = lit.replace(/\d+\.\d+/g, (n) => String(Math.round(n * 100) / 100));
  return `<svg class="wi-moon" width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><circle class="wi-moon-disc" cx="${c}" cy="${c}" r="${r}"/><path class="wi-moon-lit" d="${rounded}"/></svg>`;
}

function rowHtml({ walk }) {
  const { slug, sentence, firstLine, start, place } = walk;
  const date = localDate(start, place.timeZone);
  const moon = lunarPhase(new Date(start));
  const weather = WEATHER_LABELS[walk.weather.condition].toLowerCase();
  const detail = `${localClock(start, place.timeZone)} · ${distanceText(walk)} · ${weather}`;
  const seal = sealSvg(walk, { idPrefix: 'wi-seal-' + slug, size: 28 }).svg;
  return `<li class="wi-row" data-slug="${htmlAttr(slug)}" data-walk-date="${date}" data-month="${Number(date.slice(5, 7))}">
      ${moonSvg(moon.fraction)}<span class="wi-sr">${htmlText(moon.name)}</span>
      <span class="wi-month">${htmlText(monthName(walk))}</span>
      <a class="wi-sentence" href="/walkers/${htmlAttr(slug)}" data-umami-event="walkers-index-open" data-umami-event-walker="${htmlAttr(slug)}">${htmlText(sentence)}</a>
      <span class="wi-detail">${htmlText(detail)}</span>
      <p class="wi-first">${htmlText(firstLine)}</p>
      <span class="wi-seal" hidden>${seal}</span>
    </li>`;
}

function crossingPairs(chapters) {
  const order = chapters.map((c) => c.walk.slug);
  const seen = new Set();
  const pairs = [];
  for (const { walk } of chapters) {
    for (const x of walk.crossings) {
      if (!order.includes(x.with)) continue;
      const [a, b] = [walk.slug, x.with].sort((p, q) => order.indexOf(p) - order.indexOf(q));
      if (seen.has(a + '|' + b)) continue;
      seen.add(a + '|' + b);
      pairs.push([a, b]);
    }
  }
  return pairs;
}

function branchesSvg(chapters) {
  const slugs = chapters.map((c) => c.walk.slug);
  const y = (slug) => slugs.indexOf(slug) * ROW_UNITS + BRANCH_Y;
  const height = chapters.length * ROW_UNITS;
  const spine = `<path class="wi-spine-line" d="M${SPINE_X} 0V${height}"/>`;
  const branches = slugs.map((s) => `<path class="wi-branch" d="M${SPINE_X} ${y(s)}H${BRANCH_END_X}"/>`).join('');
  const threads = crossingPairs(chapters).map(([a, b]) =>
    `<path class="wi-thread" data-a="${htmlAttr(a)}" data-b="${htmlAttr(b)}" d="M${BRANCH_END_X} ${y(a)}C${THREAD_BULGE_X} ${y(a)} ${THREAD_BULGE_X} ${y(b)} ${BRANCH_END_X} ${y(b)}" hidden/>`).join('');
  return `<svg class="wi-branches" aria-hidden="true" viewBox="0 0 40 ${height}" preserveAspectRatio="none">${spine}${branches}${threads}</svg>`;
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

export function renderContentsPage({ chapters, datePublished }) {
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

  <link rel="stylesheet" href="/css/styles.css">
  <link rel="stylesheet" href="/css/walkers.css">
  <link rel="stylesheet" href="/css/walkers-index.css">
</head>
<body class="walker walker--day walkers-index">

  <div class="moon-phase" role="button" tabindex="0" aria-label="Toggle dark mode" id="moon-toggle"></div>
  <a href="/" class="guide-back">&larr; Pilgrim</a>

  <header class="wi-head">
    <h1>Twelve Walkers</h1>
    <p class="wi-sub">A year of walks, one person at a time.</p>
  </header>

  <main class="wi-main">
    ${branchesSvg(chapters)}
    <ol class="wi-spine">
    ${chapters.map(rowHtml).join('\n    ')}
    </ol>
  </main>

  <section class="wi-close">
    <p class="wi-composite">These walkers are composites, written from the ways people walk with Pilgrim.</p>
    <p class="w-stores"><a href="${APP_STORE}" data-umami-event="click-app-store" ${STORE_ATTRS}>App Store</a> · <a href="${GOOGLE_PLAY}" data-umami-event="click-google-play" ${STORE_ATTRS}>Google Play</a></p>
  </section>

  <footer class="almanac-footer">
    <p class="almanac-index">
      <a href="/sunpath" data-umami-event="footer-instrument-sunpath">Sun Path</a> ·
      <a href="/moonpath" data-umami-event="footer-instrument-moonpath">Moon Path</a> ·
      <a href="/daylight" data-umami-event="footer-instrument-daylight">Daylight</a>
    </p>
  </footer>

  <script src="/js/moon.js"></script>
  <script src="/js/main.js"></script>
  <script src="/js/store-link.js"></script>
</body>
</html>
`;
}
