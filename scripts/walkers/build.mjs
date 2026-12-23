#!/usr/bin/env node
// Build the Twelve Walkers chapter pages from walkers/_src/<slug>/, and the
// homepage scene's fan.
//   node scripts/walkers/build.mjs           # write pages, sitemap and llms.txt blocks
//   node scripts/walkers/build.mjs --check   # non-zero if anything on disk is stale or invalid
import { readFile, writeFile, readdir, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateWalk } from './walk-schema.mjs';
import { renderStoryPage } from './story-page.mjs';
import { renderContentsPage, weighPage, PAGE_CAP } from './contents.mjs';
import { renderYearPage } from './year.mjs';
import { renderFan } from './fan.mjs';
import { inkPath } from './ink-line.mjs';
import { turningForDate } from './turnings.mjs';
import { localDate } from './walk-schema.mjs';
import { validateChapters } from './validate-chapters.mjs';
import { monthName } from './shared.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = resolve(ROOT, 'walkers/_src');
const CHECK = process.argv.includes('--check');

async function loadChapters() {
  const slugs = (await readdir(SRC, { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name);
  const chapters = [];
  for (const slug of slugs) {
    const dir = resolve(SRC, slug);
    const walk = JSON.parse(await readFile(resolve(dir, 'walk.json'), 'utf8'));
    const errors = validateWalk(walk);
    if (walk.slug !== slug) errors.push(`${slug}: walk.json slug "${walk.slug}" does not match its folder`);
    if (errors.length) throw new Error('invalid walk data:\n  ' + errors.join('\n  '));
    const basemapFile = resolve(dir, 'basemap.json'), screensFile = resolve(dir, 'screens.json');
    const basemap = existsSync(basemapFile) ? JSON.parse(await readFile(basemapFile, 'utf8')) : null;
    const screens = existsSync(screensFile) ? JSON.parse(await readFile(screensFile, 'utf8')) : {};
    chapters.push({ walk, sourceHtml: await readFile(resolve(dir, 'chapter.html'), 'utf8'),
                    replyText: (await readFile(resolve(dir, 'reply.md'), 'utf8')).trim(), basemap, screens });
  }
  const errors = validateChapters(chapters);
  if (errors.length) throw new Error('invalid chapters:\n  ' + errors.join('\n  '));
  return chapters.sort((a, b) => a.walk.chapter - b.walk.chapter);
}

function replaceBlock(text, start, end, body, file) {
  const i = text.indexOf(start), j = text.indexOf(end);
  if (i === -1 || j === -1 || j < i) throw new Error(`${file}: missing ${start} … ${end} markers`);
  return text.slice(0, i + start.length) + '\n' + body + '\n' + text.slice(j);
}

const { datePublished } = JSON.parse(await readFile(resolve(SRC, 'published.json'), 'utf8'));
const chapters = await loadChapters();
const outputs = new Map();
chapters.forEach((c, i) => {
  const link = (x) => (x ? { slug: x.walk.slug, sentence: x.walk.sentence, chapter: x.walk.chapter,
                            month: monthName(x.walk), ink: inkPath(x.walk.route, { width: 220, height: 70, pad: 8 }) } : null);
  outputs.set(`walkers/${c.walk.slug}/index.html`,
    renderStoryPage({ ...c, datePublished, prev: link(chapters[i - 1]), next: link(chapters[i + 1]) }));
  const card = { sentence: c.walk.sentence, d: inkPath(c.walk.route, { width: 640, height: 420 }), light: c.walk.light };
  outputs.set(`walkers/_src/${c.walk.slug}/card.json`, JSON.stringify(card, null, 2) + '\n');
});

const walkedThisDay = {};
for (const { walk } of chapters) {
  const turning = turningForDate(localDate(walk.start, walk.place.timeZone), walk.place.timeZone);
  if (turning) walkedThisDay[turning.key] = { slug: walk.slug, sentence: walk.sentence };
}
outputs.set('assets/sunpath/walked-this-day.json', JSON.stringify(walkedThisDay, null, 2) + '\n');

const shareLines = JSON.parse(await readFile(resolve(ROOT, 'docs/walkers/share-lines.json'), 'utf8'));
for (const { walk } of chapters) {
  const line = shareLines[walk.slug];
  if (!line) throw new Error(`docs/walkers/share-lines.json has no line for "${walk.slug}"`);
  const month = String(walk.chapter).padStart(2, '0');
  outputs.set(`docs/walkers/share/${month}-${walk.slug}.md`,
    `# ${walk.sentence}\n\nLink: https://pilgrimapp.org/walkers/${walk.slug}\n\nImage: assets/og/walkers/${walk.slug}.png\n\n${line}\n`);
}

const contentsHtml = renderContentsPage({ chapters, datePublished });
const weight = weighPage(contentsHtml);
if (weight.total > PAGE_CAP) {
  throw new Error(`walkers/index.html is ${weight.total} B raw, over the ${PAGE_CAP} B cap: plates ${weight.plates} B, seals ${weight.seals} B, markup ${weight.markup} B`);
}
outputs.set('walkers/index.html', contentsHtml);
outputs.set('year.html', renderYearPage({ chapters }));

const sitemapPath = resolve(ROOT, 'sitemap.xml');
const indexEntry = `  <url>\n    <loc>https://pilgrimapp.org/walkers</loc>\n    <lastmod>${datePublished}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.8</priority>\n  </url>`;
const sitemapBody = indexEntry + '\n' + chapters.map((c) => `  <url>\n    <loc>https://pilgrimapp.org/walkers/${c.walk.slug}</loc>\n    <lastmod>${datePublished}</lastmod>\n    <changefreq>yearly</changefreq>\n    <priority>0.7</priority>\n  </url>`).join('\n');
outputs.set('sitemap.xml', replaceBlock(await readFile(sitemapPath, 'utf8'), '<!-- walkers:start -->', '<!-- walkers:end -->', sitemapBody, 'sitemap.xml'));
const llmsPath = resolve(ROOT, 'llms.txt');
const llmsBody = chapters.map((c) => `- [${c.walk.sentence}](https://pilgrimapp.org/walkers/${c.walk.slug}): ${c.walk.description}`).join('\n');
outputs.set('llms.txt', replaceBlock(await readFile(llmsPath, 'utf8'), '<!-- walkers:start -->', '<!-- walkers:end -->', llmsBody, 'llms.txt'));

const homePath = resolve(ROOT, 'index.html');
outputs.set('index.html', replaceBlock(await readFile(homePath, 'utf8'), '<!-- walkers-scene:start -->', '<!-- walkers-scene:end -->', renderFan(chapters), 'index.html'));

const stale = [];
for (const [rel, html] of outputs) {
  const abs = resolve(ROOT, rel);
  const onDisk = existsSync(abs) ? await readFile(abs, 'utf8') : null;
  if (onDisk === html) continue;
  if (CHECK) { stale.push(rel); continue; }
  await mkdir(dirname(abs), { recursive: true });
  await writeFile(abs, html);
  console.log('wrote ' + rel);
}
if (CHECK && stale.length) {
  console.error('Walker pages are stale — run node scripts/walkers/build.mjs:\n  ' + stale.join('\n  '));
  process.exit(1);
}
if (CHECK) console.log('✓ walkers OK — ' + chapters.length + ' chapter(s) match their sources.');
