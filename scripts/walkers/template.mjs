import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { renderChapterBody } from './chapter.mjs';
import { inkPath } from './ink-line.mjs';
import { assemblePrompt, STYLE_META, promptIngredients, lunarPhase } from './prompt.mjs';
import { promptInputFromWalk } from './prompt-input.mjs';
import { NUMBERS, localDate, walkMinutesSpelled } from './walk-schema.mjs';
import { htmlText, htmlAttr, jsonStr } from '../sunpath/escape.mjs';
import { turningForDate } from './turnings.mjs';
import { renderStoryPage } from './story-page.mjs';

const require = createRequire(import.meta.url);
const SealCore = require('../../js/seal-core.js');

const SITE = 'https://pilgrimapp.org';
const APP_STORE = 'https://apps.apple.com/app/pilgrim-mindful-walking/id6760921056';
const GOOGLE_PLAY = 'https://play.google.com/store/apps/details?id=org.walktalkmeditate.pilgrim';
const DEFAULT_PUBLISHED = '2026-12-01';
const PRONOUN_POSSESSIVE = { she: 'Her', he: 'His', they: 'Their' };
const MOON_SHADOW_CLASS = 'w-moon-shadow';

function turningLine({ start, place }) {
  const turning = turningForDate(localDate(start, place.timeZone), place.timeZone);
  if (!turning) return '';
  return `    <p class="w-turning"><a href="/sunpath/${htmlAttr(turning.key)}" data-umami-event="walker-turning">Walked on the ${htmlText(turning.name)} →</a></p>\n`;
}

const spelled = (n) => NUMBERS[n][0].toUpperCase() + NUMBERS[n].slice(1);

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

export function styleLine(walk) {
  const { style, custom } = walk.prompt;
  if (custom) {
    const who = PRONOUN_POSSESSIVE[walk.pronoun];
    if (!who) throw new Error(`${walk.slug}: pronoun must be she | he | they (got ${JSON.stringify(walk.pronoun)})`);
    return `${htmlText(`${who} own`)}: ${htmlText(custom.title)}`;
  }
  const meta = STYLE_META[style];
  return `<strong>${htmlText(meta.title)}</strong> — ${htmlText(meta.description)}`;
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

export function renderChapterPage({ walk, sourceHtml, replyText, prev = null, next = null, datePublished = DEFAULT_PUBLISHED, basemap = null, screens = {} }) {
  if (basemap) return renderStoryPage({ walk, sourceHtml, replyText, prev, next, datePublished, basemap, screens });
  const { slug, name, sentence, light, place, start, care } = walk;
  const body = renderChapterBody(sourceHtml, walk);
  const input = promptInputFromWalk(walk);
  const prompt = assemblePrompt(input, walk.prompt.custom ? { custom: walk.prompt.custom } : walk.prompt.style);
  const seal = sealSvg(walk);
  const storeAttrs = `data-umami-event-placement="walker-${htmlAttr(slug)}"`;

  const nextLink = next
    ? `<a href="/walkers/${htmlAttr(next.slug)}" data-umami-event="walker-next" data-umami-event-walker="${htmlAttr(slug)}">Chapter ${htmlText(spelled(next.chapter))}: ${htmlText(next.sentence)} →</a>`
    : '';
  const prevLink = prev
    ? `<a href="/walkers/${htmlAttr(prev.slug)}" data-umami-event="walker-prev" data-umami-event-walker="${htmlAttr(slug)}">← Chapter ${htmlText(spelled(prev.chapter))}: ${htmlText(prev.sentence)}</a>`
    : '';
  const careBlock = care
    ? `<p class="w-care">${htmlText(care.line)} <a href="${htmlAttr(care.resource.url)}" rel="noopener">${htmlText(care.resource.name)}</a>: ${htmlText(care.resource.text)}</p>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
${headFor(walk, datePublished, ['/css/styles.css', '/css/walkers-base.css', '/css/walkers.css'])}
</head>
<body class="walker walker--${htmlAttr(light)}" data-walker-name="${htmlAttr(name)}">

  <div class="moon-phase" role="button" tabindex="0" aria-label="Toggle dark mode" id="moon-toggle"></div>
  <a href="/walkers" class="walkers-back">&larr; Twelve Walkers</a>

  <header class="w-masthead">
    <p class="w-chapter">Chapter ${htmlText(spelled(walk.chapter))}</p>
    <h1>${htmlText(sentence)}</h1>
    <svg class="w-ink" viewBox="0 0 600 160" aria-hidden="true"><path class="w-ink-path" d="${htmlAttr(inkPath(walk.route, { width: 600, height: 160 }))}" pathLength="1"/></svg>
    <p class="w-walk-time">${htmlText(walkMinutesSpelled(body.words))}.</p>
    <p class="w-walk-day" data-walk-date="${htmlAttr(localDate(start, place.timeZone))}" hidden></p>
${turningLine(walk)}  </header>

  <main class="w-body">${body.html}</main>

  <section class="w-ritual" aria-labelledby="w-ritual-h">
    <h2 id="w-ritual-h">After the walk</h2>
    <p class="w-style">${styleLine(walk)}</p>
    <ul class="w-ingredients">${promptIngredients(input).map((i) => `<li>${htmlText(i)}</li>`).join('')}</ul>
    <details class="w-prompt-full"><summary>The whole prompt, as the app wrote it</summary><pre>${htmlText(prompt)}</pre></details>
    <figure class="w-reply"><blockquote>${replyParagraphs(replyText)}</blockquote><figcaption>What Claude returned</figcaption></figure>
  </section>

  <section class="w-left">
    <h2>What the walk left</h2>
    ${seal.svg}
    <p class="w-seal-moon">${htmlText(seal.moonName)} · ${htmlText(place.name)}</p>
  </section>

  <section class="w-tomorrow">
    <h2>Walk it tomorrow</h2>
    <ol>${walk.tomorrow.map((s) => `<li>${htmlText(s)}</li>`).join('')}</ol>
    <p><a href="${APP_STORE}" data-android-href="${GOOGLE_PLAY}" class="guide-app-link" data-umami-event="click-app-store" ${storeAttrs} data-android-umami-event="click-google-play">Walk with Pilgrim</a></p>
    <p class="w-stores"><a href="${APP_STORE}" data-umami-event="click-app-store" ${storeAttrs}>App Store</a> · <a href="${GOOGLE_PLAY}" data-umami-event="click-google-play" ${storeAttrs}>Google Play</a></p>
  </section>

  <nav class="w-turn" aria-label="Twelve Walkers">
    ${prevLink}
    ${nextLink}
    <a href="/walkers">All twelve walkers</a>
    <p class="w-composite">${htmlText(name)} is a composite, written from the ways people walk with Pilgrim.</p>
    ${careBlock}
    <span class="w-end" data-walker="${htmlAttr(slug)}"></span>
  </nav>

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
  <script defer src="/js/walkers.js"></script>
</body>
</html>
`;
}
