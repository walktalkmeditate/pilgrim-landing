import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { lunarPhase } from './prompt.mjs';
import { htmlText, htmlAttr } from '../sunpath/escape.mjs';

const require = createRequire(import.meta.url);
const SealCore = require('../../js/seal-core.js');

const SITE = 'https://pilgrimapp.org';
const APP_STORE = 'https://apps.apple.com/app/pilgrim-mindful-walking/id6760921056';
const GOOGLE_PLAY = 'https://play.google.com/store/apps/details?id=org.walktalkmeditate.pilgrim';
const MOON_SHADOW_CLASS = 'w-moon-shadow';

export function sealSvg(walk, { idPrefix, size, bare = false } = {}) {
  const { route, distance, start, durations, slug, place } = walk;
  const sealWalk = {
    route,
    distance,
    activeDuration: durations.walk + durations.talk + durations.meditate,
    meditateDuration: durations.meditate,
    talkDuration: durations.talk,
    startDate: start
  };
  const hashHex = createHash('sha256').update(SealCore.hashInput(sealWalk)).digest('hex');
  const { top, bottom } = SealCore.labels(start, place.timeZone);
  const moon = lunarPhase(new Date(start));
  const svg = SealCore.svg(sealWalk, hashHex, {
    idPrefix: idPrefix || 'seal-' + slug,
    ...(size ? { size } : {}),
    moon: { phase: moon.fraction, shadow: '#EDE6D8', shadowClass: MOON_SHADOW_CLASS },
    top,
    bottom
  });
  return { svg: bare ? svg.replace(/ data-seal-tip="[^"]*"/g, '').replace(/class="seal-el /g, 'class="') : svg, moonName: moon.name };
}

export function replyParagraphs(replyText) {
  return String(replyText).trim().split(/\n\s*\n/)
    .map((p) => `<p>${htmlText(p.trim())}</p>`).join('');
}

export function jsonLd(walk, sentence, datePublished) {
  const url = `${SITE}/walkers/${walk.slug}`;
  const image = `${SITE}/assets/og/walkers/${walk.slug}.png`;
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
        '@type': 'Article',
        '@id': `${url}#article`,
        headline: sentence,
        description: walk.description,
        url,
        mainEntityOfPage: url,
        image,
        datePublished,
        author: org,
        publisher: org,
        genre: 'Composite fiction',
        isPartOf: { '@type': 'CreativeWorkSeries', '@id': `${SITE}/walkers#series`, name: 'Twelve Walkers' },
        about: { '@type': 'MobileApplication', name: 'Pilgrim', url: SITE }
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Pilgrim', item: SITE },
          { '@type': 'ListItem', position: 2, name: 'Twelve Walkers', item: `${SITE}/walkers` },
          { '@type': 'ListItem', position: 3, name: sentence }
        ]
      }
    ]
  };
}

export function headFor(walk, datePublished, stylesheets) {
  const { slug, sentence, description } = walk;
  const url = `${SITE}/walkers/${slug}`;
  const image = `${SITE}/assets/og/walkers/${slug}.png`;
  const imageAlt = `${sentence} A chapter of Twelve Walkers, a book of composite walks.`;
  const ld = JSON.stringify(jsonLd(walk, sentence, datePublished), null, 2).replace(/</g, '\\u003c');
  const links = stylesheets.map((href) => `  <link rel="stylesheet" href="${href}">`).join('\n');
  return `  <script>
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
  <title>${htmlText(walk.seoTitle)} · Pilgrim</title>
  <meta name="description" content="${htmlAttr(description)}">
  <link rel="canonical" href="${url}">

  <meta property="og:type" content="article">
  <meta property="og:title" content="${htmlAttr(sentence)}">
  <meta property="og:description" content="${htmlAttr(description)}">
  <meta property="og:url" content="${url}">
  <meta property="og:site_name" content="Pilgrim">
  <meta property="og:image" content="${image}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${htmlAttr(imageAlt)}">

  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${htmlAttr(sentence)}">
  <meta name="twitter:description" content="${htmlAttr(description)}">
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

${links}`;
}

export function storeUrls() {
  return { appStore: APP_STORE, googlePlay: GOOGLE_PLAY };
}
