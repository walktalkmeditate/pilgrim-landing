import { htmlText, htmlAttr } from '../sunpath/escape.mjs';
import { monthName } from './shared.mjs';

const SITE = 'https://pilgrimapp.org';
const APP_STORE = 'https://apps.apple.com/app/pilgrim-mindful-walking/id6760921056';
const GOOGLE_PLAY = 'https://play.google.com/store/apps/details?id=org.walktalkmeditate.pilgrim';
const TITLE = 'A year on one scroll';
const DESCRIPTION = 'Twelve people walked for a year, and every month became an ink painting. Slide through them, January to December, and open the story behind each one.';

// What a reader who cannot see the painting should know is in it.
// The paintings are made by scripts/year-painting/paint.sh.
export const PAINTINGS = {
  rosa: 'Snow falling on white hills under a gray moon. One line of footprints passes a hare and leads to a walker in a red hat, near a small red gate.',
  ben: 'A dark blue lake at night with paper lanterns floating on it. A walker in a red hat stands on the bank.',
  sarah: 'A pale river winding down between misty hills at dawn, under a violet sky. A walker in a red hat stands on the bank.',
  john: 'A field of bluebells reaching to the far hills, with a stream running down through it. A walker in a red hat stands beside the water, and there is a small red gate where the field ends.',
  tomas: 'Sharp green mountains rising one behind another out of the mist. A small walker in a red hat follows a stream toward a red gate.',
  maya: 'A chain of pale blue lakes, each with an island and a pine, running down from the hills to a walker in a red hat.',
  priya: 'A walker in a red hat crossing a long wooden bridge over a river in the rain.',
  daniel: 'A full moon and shooting stars over still water, with the moon again on its surface. A walker in a red hat stands beside a frog on a small island.',
  amara: 'Stone steps climbing through tall cedars under one red gate after another, with a pink tree in bloom beside the first.',
  grace: 'A thousand birds winding across an evening sky above a low orange light, and a walker in a red hat below them.',
  elijah: 'Tall reeds bending in the wind in front of a large moon, with the red hat of a walker just showing among them.',
  walter: 'One old pine with snow on its branches under a red dusk. A walker in a red hat stands at its foot, and a crow stands nearby.',
};

function monthHtml(walk, i) {
  const { slug, sentence } = walk, alt = PAINTINGS[slug];
  if (!alt) throw new Error(`year: ${slug} has no painting described in year.mjs`);
  return `        <li class="month" id="${htmlAttr(slug)}"><a href="/walkers/${htmlAttr(slug)}" draggable="false" data-umami-event="year-open" data-umami-event-walker="${htmlAttr(slug)}"><img src="/assets/year/${htmlAttr(slug)}.webp" alt="${htmlAttr(alt)}" width="800" height="1200" draggable="false" decoding="async"${i > 1 ? ' loading="lazy"' : ''}><span class="words"><span class="when">${htmlText(monthName(walk))}</span> <span class="who">${htmlText(sentence)}</span></span></a></li>`;
}

function tabHtml(walk) {
  const long = monthName(walk);
  return `<li><a href="#${htmlAttr(walk.slug)}" aria-label="${htmlAttr(long)}">${long[0]}<span class="rest">${long.slice(1, 3)}</span></a></li>`;
}

// Shown by js/year.js, where the browser can do it.
const fallIn = (words, place) => `<button type="button" class="fall-in" hidden data-umami-event="year-fall" data-umami-event-placement="${place}">${words}</button>`;

export function renderYearPage({ chapters }) {
  const walks = chapters.map((c) => c.walk), url = `${SITE}/year`, image = `${SITE}/assets/og-year.png`;
  const imageAlt = 'Ink paintings of a year of walks, joined side by side.';
  const ld = JSON.stringify({
    '@context': 'https://schema.org', '@type': 'WebPage', name: TITLE, url, description: DESCRIPTION, image,
    isPartOf: { '@type': 'WebSite', name: 'Pilgrim', url: SITE },
    about: { '@type': 'CreativeWorkSeries', '@id': `${SITE}/walkers#series`, name: 'Twelve Walkers', url: `${SITE}/walkers` },
  }, null, 2).replace(/</g, '\\u003c');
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
  <meta property="og:image:alt" content="${imageAlt}">

  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${htmlAttr(TITLE)}">
  <meta name="twitter:description" content="${htmlAttr(DESCRIPTION)}">
  <meta name="twitter:image" content="${image}">
  <meta name="twitter:image:alt" content="${imageAlt}">

  <link rel="icon" href="/assets/favicon.png" type="image/png">
  <link rel="apple-touch-icon" href="/assets/pilgrim-logo.png">

  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;1,400&family=Lato:wght@400;700&display=swap" rel="stylesheet">

  <script type="application/ld+json">
${ld}
  </script>

  <script defer src="https://analytics.walktalkmeditate.org/script.js" data-website-id="29086588-fb14-43db-84b6-2528fa3f47fa"></script>

  <link rel="stylesheet" href="/css/walkers-base.css">
  <link rel="stylesheet" href="/css/year.css">
</head>
<body class="walker year">

  <a href="/" class="walkers-back">&larr; pilgrimapp.org</a>

  <main class="scroll" tabindex="0" aria-label="A scroll of twelve paintings. It slides sideways." data-lazy-scripts="/js/year-way.js /js/year-air.js /js/year-fall.js">
      <span class="rod" aria-hidden="true"></span>
      <header class="sheet sheet--title">
        <h1>A year on one scroll</h1>
        <p>Twelve people, twelve months of walking. Each month became a painting. Slide along, and open the one you want to know.</p>
        ${fallIn('Or fall through it, each month inside the last', 'year-title')}
      </header>
      <ol class="months">
${walks.map(monthHtml).join('\n')}
      </ol>
      <section class="sheet sheet--end">
        <h2>Yours is still blank.</h2>
        <p>Pilgrim paints one of these for every moon you walk. It grows with each walk, on your phone, and it stays there.</p>
        <p><a href="/draw" data-umami-event="year-open-draw">Draw a walk here</a> and see what it becomes.</p>
        <div class="stores"><a href="${APP_STORE}" data-umami-event="click-app-store" data-umami-event-placement="year-end">App Store</a><a href="${GOOGLE_PLAY}" data-umami-event="click-google-play" data-umami-event-placement="year-end">Google Play</a></div>
      </section>
      <span class="rod" aria-hidden="true"></span>
  </main>

  <nav class="year-months" aria-label="Months">
    <ol>${walks.map(tabHtml).join('')}</ol>
  </nav>
  <p class="fall-line">${fallIn('Fall through the year', 'year-months')}</p>

  <footer class="colophon">
    <p>These walkers are composites, written from the ways people walk with Pilgrim. The app's own brush painted their months.</p>
    <p><a href="/walkers">Read all twelve</a></p>
  </footer>

  <script defer src="/js/year.js"></script>
</body>
</html>
`;
}
