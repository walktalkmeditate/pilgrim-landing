// Run via: node scripts/walkers/year.test.mjs
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { renderYearPage, PAINTINGS } from './year.mjs';
import { monthName } from './shared.mjs';
import { htmlText } from '../sunpath/escape.mjs';
let passed = 0, failed = 0; const failures = [];
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } };

const ROOT = new URL('../../', import.meta.url), SRC = new URL('walkers/_src/', ROOT);
const read = (p) => readFileSync(new URL(p, ROOT), 'utf8');
const chapters = readdirSync(SRC, { withFileTypes: true }).filter((d) => d.isDirectory())
  .map((d) => ({ walk: JSON.parse(readFileSync(new URL(`${d.name}/walk.json`, SRC), 'utf8')) }))
  .sort((a, b) => a.walk.chapter - b.walk.chapter);
const page = renderYearPage({ chapters });
const months = [...page.matchAll(/<li class="month" id="([a-z]+)"[^>]*>([\s\S]*?)<\/li>/g)];

console.log('\n=== the scroll ===\n');
ok(months.length === 12, 'twelve paintings');
ok(months.every((m, i) => m[1] === chapters[i].walk.slug), 'January to December');
ok(months.every((m) => m[2].includes(`href="/walkers/${m[1]}"`)), 'each opens its walker\'s story');
ok(months.every((m, i) => m[2].includes(htmlText(chapters[i].walk.sentence)) && m[2].includes(monthName(chapters[i].walk))), 'each says its month and its sentence');
ok(months.every((m) => existsSync(new URL(`assets/year/${m[1]}.webp`, ROOT))), 'each painting is on disk');
const alts = months.map((m) => (m[2].match(/ alt="([^"]*)"/) || [])[1]);
ok(alts.every((a) => a && a.length > 30) && new Set(alts).size === 12, 'each painting is described, no two alike');
ok(months.every((m, i) => /loading="lazy"/.test(m[2]) === i > 1), 'only the first two paintings load at once');
ok(months.every((m) => / width="800" height="1200"/.test(m[2])), 'the sheets keep their room while loading');
ok(Object.keys(PAINTINGS).length === 12, 'no painting is described that is not on the scroll');
let threw = false; try { renderYearPage({ chapters: [{ walk: { ...chapters[0].walk, slug: 'nobody' } }] }); } catch (e) { threw = /nobody/.test(e.message); }
ok(threw, 'a walker with no painting stops the build, by name');

console.log('\n=== the months below it ===\n');
const nav = (page.match(/<nav class="year-months"[\s\S]*?<\/nav>/) || [''])[0];
ok([...nav.matchAll(/href="#([a-z]+)"/g)].map((m) => m[1]).join() === chapters.map((c) => c.walk.slug).join(), 'a way to every month');

console.log('\n=== falling through it ===\n');
const ways = [...page.matchAll(/<button[^>]*class="fall-in"[^>]*>/g)].map((m) => m[0]);
ok(ways.length === 2 && ways.every((b) => / hidden/.test(b)), 'two ways in, and neither shows until the page can open them');
const lazy = ((page.match(/data-lazy-scripts="([^"]*)"/) || [])[1] || '').split(' ').filter(Boolean);
ok(lazy.join() === '/js/year-way.js,/js/year-air.js,/js/year-fall.js' && lazy.every((f) => existsSync(new URL(f.slice(1), ROOT))), 'what it takes is named, so that it is weighed, and is on disk');
ok(!lazy.some((f) => page.includes(`src="${f}"`)), 'and nothing of it loads with the page');
ok(JSON.parse(read('assets/year-fall/way.json')).map((m) => m.slug).join() === chapters.map((c) => c.walk.slug).join(), 'its months are the scroll\'s, in the same order');

console.log('\n=== the page ===\n');
ok((page.match(/<h1/g) || []).length === 1, 'one h1');
ok(/composites/.test(page), 'it says the walkers are composites');
ok(page.includes('https://apps.apple.com/app/') && page.includes('https://play.google.com/store/apps/'), 'both stores');
ok(existsSync(new URL('assets/og-year.png', ROOT)) && page.includes('/assets/og-year.png'), 'the link card exists');
ok(!/[—]/.test(page.replace(/<style[\s\S]*?<\/style>/g, '')), 'no em dash in the words');
ok(/tabindex="0"/.test((page.match(/<main[^>]*>/) || [''])[0]), 'the scroll takes the keyboard');
ok(read('year.html') === page, 'year.html is what the build writes');
ok(read('sitemap.xml').includes('https://pilgrimapp.org/year<') && read('llms.txt').includes('https://pilgrimapp.org/year)'), 'the sitemap and llms.txt know it');
ok(/href="\/year"/.test(read('index.html')) && /href="\/year"/.test(read('walkers/index.html')), 'the homepage and /walkers lead to it');

console.log(`\npassed: ${passed}\nfailed: ${failed}`);
if (failures.length) { console.log('\nfailures:'); failures.forEach((f) => console.log('  - ' + f)); }
process.exit(failed ? 1 : 0);
