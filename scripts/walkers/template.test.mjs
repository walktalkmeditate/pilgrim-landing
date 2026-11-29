// Run via: node scripts/walkers/template.test.mjs
import { readFileSync } from 'node:fs';
import { renderChapterPage } from './template.mjs';
let passed = 0, failed = 0; const failures = [];
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } };

const walk = JSON.parse(readFileSync(new URL('../../walkers/_src/sarah/walk.json', import.meta.url), 'utf8'));
const sourceHtml = readFileSync(new URL('../../walkers/_src/sarah/chapter.html', import.meta.url), 'utf8');
const page = renderChapterPage({ walk, sourceHtml, replyText: '[placeholder] reply.', prev: null, next: { slug: 'john', sentence: 'John lost his wife.', chapter: 4 } });

console.log('\n=== SEO ===\n');
ok(page.includes('<link rel="canonical" href="https://pilgrimapp.org/walkers/sarah">'), 'canonical, no .html');
ok(/<title>Walking through writer's block: Sarah's morning walk · Pilgrim<\/title>/.test(page), 'title carries the search intent');
ok(/<h1>Sarah has something to write\.<\/h1>/.test(page), 'the H1 is the sentence');
ok(/property="og:image" content="https:\/\/pilgrimapp.org\/assets\/og\/walkers\/sarah.png"/.test(page), 'a card of its own');
const ld = JSON.parse(page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
const art = ld['@graph'].find((n) => n['@type'] === 'Article');
ok(art && art.isPartOf && art.isPartOf.name === 'Twelve Walkers', 'Article is part of the series');

console.log('\n=== what a reader needs ===\n');
ok(/data-umami-event-placement="walker-sarah"/.test(page), 'store links name the chapter');
ok(!/data-umami-event="click-app-store"(?![^>]*placement)/.test(page), 'no store link without a placement');
ok(/Sarah is a composite, written from the ways people walk with Pilgrim\./.test(page), 'the composite line is there');
ok(/<svg class="seal-svg"[^>]*>[\s\S]*id="seal-sarah-rough"/.test(page), 'her own seal, with ids of its own');
ok(/<details class="w-prompt-full">[\s\S]*<pre>[\s\S]+<\/pre>/.test(page), 'the whole prompt is there to open');
ok(/What Claude returned/.test(page), 'the reply is labelled for what it is');
ok(/href="\/walkers\/john"[^>]*data-umami-event="walker-next"/.test(page), 'the page turns to the next chapter');
ok(/class="w-ink-path" d="M/.test(page), 'the ink line is drawn in the markup (visible with JS off)');

ok(!page.includes('NaN'), 'no NaN anywhere in the page');
ok(/0 min of stillness/.test(page), 'the seal tooltip reads real meditation minutes');

console.log('\n=== hostile strings stay inert ===\n');
const bad = JSON.parse(JSON.stringify(walk));
bad.sentence = 'Sarah\'s "draft" & <notes>.'; bad.description = 'a </script><script>alert(1)</script> b';
const p2 = renderChapterPage({ walk: bad, sourceHtml, replyText: 'x & <y>', prev: null, next: null });
ok(p2.includes('<h1>Sarah&#39;s &quot;draft&quot; &amp; &lt;notes&gt;.</h1>') || p2.includes('<h1>Sarah\'s "draft" &amp; &lt;notes&gt;.</h1>'), 'sentence escaped in the H1');
ok(!/<\/script><script>alert/.test(p2), 'no script break-out from the description');
ok((() => { try { JSON.parse(p2.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]); return true; } catch { return false; } })(), 'JSON-LD still parses');
ok(/x &amp; &lt;y&gt;/.test(p2), 'the reply is escaped');

console.log(`\npassed: ${passed}\nfailed: ${failed}`);
if (failures.length) { console.log('\nfailures:'); failures.forEach((f) => console.log('  - ' + f)); }
process.exit(failed ? 1 : 0);
