// Run via: node scripts/walkers/fan.test.mjs
import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { fanSvg, renderFan, branchTint } from './fan.mjs';
import { lunarPhase } from './prompt.mjs';
import { localDate } from './walk-schema.mjs';
let passed = 0, failed = 0; const failures = [];
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } };

const SRC = new URL('../../walkers/_src/', import.meta.url);
const chapters = readdirSync(SRC, { withFileTypes: true }).filter((d) => d.isDirectory())
  .map((d) => ({ walk: JSON.parse(readFileSync(new URL(`${d.name}/walk.json`, SRC), 'utf8')) }))
  .sort((a, b) => a.walk.chapter - b.walk.chapter);
const slugs = chapters.map((c) => c.walk.slug);

for (const shape of ['landscape', 'portrait']) {
  const svg = fanSvg(chapters, shape);
  console.log(`\n=== ${shape} ===\n`);
  ok(svg.startsWith(`<svg class="wf wf--${shape}" viewBox="0 0 `) && svg.endsWith('</svg>'), 'one svg, named for its shape');

  const links = [...svg.matchAll(/<a ([^>]*)>([\s\S]*?)<\/a>/g)];
  ok(links.length === 12, 'twelve links (' + links.length + ')');
  ok(links.every((l, i) => l[1].includes(`href="/walkers/${slugs[i]}"`)), 'in chapter order, each to its chapter');
  ok(links.every((l) => !l[1].includes('data-umami-event')), 'no data-umami-event on an SVG link (the tracker only sees upper-case A)');
  ok(links.every((l, i) => l[1].includes(`data-walker="${slugs[i]}"`)), 'each link names its walker for the click listener');
  ok(links.every((l, i) => l[2].includes(`<text class="wf-say"`) && l[2].includes(`>${chapters[i].walk.sentence}</text>`)), 'each link is the walker\'s sentence');
  ok(links.every((l) => /<rect class="wf-hit" [^>]*height="\d+"/.test(l[2])), 'each link has a whole row to tap');

  const branches = [...svg.matchAll(/<path class="wf-branch" ([^>]*)\/>/g)].map((m) => m[1]);
  ok(branches.length === 12, 'twelve branches (' + branches.length + ')');
  ok(branches.every((b) => / d="M[^"]{40,}"/.test(b)), 'every branch has a drawn d');
  ok(branches.every((b) => /pathLength="1"/.test(b)), 'every branch is measured as 1, to draw with --hold');
  ok(branches.every((b, i) => b.includes(`data-slug="${slugs[i]}"`) && b.includes(`--i:${i}`)), 'branches in chapter order, each staggered by its index');
  ok(branches.every((b) => (b.match(/ C/g) || []).length > 3), 'every branch tip curls through its route (more than three curves)');
  const months = branches.map((b) => Number(b.match(/data-month="(\d+)"/)[1]));
  ok(months.join() === '1,2,3,4,5,6,7,8,9,10,11,12', 'January at the top to December at the foot');
  ok(branches.every((b) => /stroke:#[0-9A-F]{6}/.test(b)), 'every branch is tinted');
  ok(new Set(branches.map((b) => b.match(/stroke:(#[0-9A-F]{6})/)[1])).size === 12, 'twelve different tints');

  const moons = [...svg.matchAll(/<g class="wf-moon"><title>([^<]*)<\/title>/g)].map((m) => m[1]);
  ok(moons.length === 12 && moons.every((n, i) => n === lunarPhase(new Date(chapters[i].walk.start)).name), 'each moon\'s title is the phase its walk was under');
  ok([...svg.matchAll(/<path class="wf-moon-lit" d="M[^"]+"/g)].length === 12, 'twelve lit moons drawn');
  ok(/<text class="wf-month" [^>]*>JAN<\/text>/.test(svg) && /<text class="wf-month" [^>]*>DEC<\/text>/.test(svg), 'months set as small capitals');

  const xs = (cls) => [...svg.matchAll(new RegExp(`<text class="${cls}" x="([\\d.]+)"`, 'g'))].map((m) => m[1]);
  ok(new Set(xs('wf-say')).size === 1 && new Set(xs('wf-month')).size === 1, 'sentences and months each keep one left edge');

  const threads = [...svg.matchAll(/<path class="wf-thread wf-thread--(\w+)" data-a="(\w+)" data-b="(\w+)" d="(M[^"]+)"/g)];
  ok(threads.length === 2, 'two crossing threads (' + threads.length + ')');
  ok(threads.some((t) => t[1] === 'whisper' && t[2] === 'priya' && t[3] === 'daniel'), 'Priya and Daniel joined by a whisper');
  ok(threads.some((t) => t[1] === 'cairn' && t[2] === 'rosa' && t[3] === 'ben'), 'Rosa and Ben joined by a cairn');
  ok((svg.match(/<circle class="wf-mote"/g) || []).length === 1, 'one mote, on the whisper only');

  const prints = [...svg.matchAll(/<ellipse class="wf-print" style="--i:(\d+)" cx="([\d.-]+)" cy="([\d.-]+)"/g)];
  ok(prints.length >= 15, 'footprints: ' + prints.length);
  ok(prints.every((p, i) => Number(p[1]) === i), 'each print indexed for its turn to light');
  const vb = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/).map(Number);
  ok(Number(prints.at(-1)[3]) > vb[2] * 0.95, 'the prints run down past the fan');
  ok(svg.includes('>and yours —</text>'), 'and yours —');

  ok(/<g class="wf-ink" aria-hidden="true">/.test(svg) && (svg.match(/<g class="wf-marks" aria-hidden="true">/g) || []).length === 12, 'the drawing, moons and months are hidden from screen readers');
  ok(!/NaN|undefined/.test(svg), 'no NaN or undefined');

  const rowTags = [...svg.matchAll(/<g class="wf-row" ([^>]*)>/g)].map((m) => m[1]);
  ok(rowTags.every((r, i) => r.includes(`data-name="${chapters[i].walk.name}"`)), 'each row carries its walker\'s name');
  ok(rowTags.every((r, i) => r.includes(`data-walk-date="${localDate(chapters[i].walk.start, chapters[i].walk.place.timeZone)}"`)), 'the walk date is the day in the walk\'s own zone');
  const max = shape === 'landscape' ? 46 : 30;
  const firsts = rowTags.map((r) => r.match(/data-first="([^"]*)"/)[1].replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&'));
  ok(firsts.every((f) => f.length <= max), 'every first line fits its width');
  ok(firsts.every((f, i) => {
    if (!f.endsWith('…')) return f === chapters[i].walk.firstLine;
    const stem = f.slice(0, -1), full = chapters[i].walk.firstLine;
    if (!full.startsWith(stem)) return false;
    const midWord = /[\p{L}\p{N}]/u.test(full[stem.length] || '');
    return !midWord || stem.lastIndexOf(' ') <= 0.6 * max;
  }), 'no first line ends mid-word unless its one word is over 40% of the width');
}

console.log('\n=== the two drawings ===\n');
const both = renderFan(chapters);
ok(both === fanSvg(chapters, 'landscape') + '\n' + fanSvg(chapters, 'portrait'), 'renderFan is the wide drawing, then the narrow');
ok(renderFan(chapters) === both, 'deterministic');
const here = fileURLToPath(import.meta.url);
const tokyo = execFileSync(process.execPath, ['--input-type=module', '-e',
  `import { readFileSync, readdirSync } from 'node:fs'; import { renderFan } from ${JSON.stringify(new URL('./fan.mjs', import.meta.url).href)};
   const SRC = new URL(${JSON.stringify(SRC.href)});
   const ch = readdirSync(SRC, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => ({ walk: JSON.parse(readFileSync(new URL(d.name + '/walk.json', SRC), 'utf8')) })).sort((a, b) => a.walk.chapter - b.walk.chapter);
   process.stdout.write(renderFan(ch));`], { env: { ...process.env, TZ: 'Asia/Tokyo' }, cwd: here.replace(/[^/]+$/, '') }).toString();
ok(tokyo === both, 'the same under TZ=Asia/Tokyo');
ok(branchTint(8, 'night') !== branchTint(8, 'day'), 'the light a walk was taken in shifts its tint');

console.log('\n=== hostile strings stay inert ===\n');
const bad = chapters.map((c) => ({ walk: JSON.parse(JSON.stringify(c.walk)) }));
bad[0].walk.sentence = 'Rosa\'s "x" & <script>alert(1)</script>';
const hostile = fanSvg(bad, 'landscape');
ok(!/<script>/.test(hostile), 'no markup break-out');
ok(hostile.includes('Rosa\'s "x" &amp; &lt;script&gt;alert(1)&lt;/script&gt;</text>'), 'the sentence is escaped, not dropped');

console.log('\n=== on the homepage ===\n');
const home = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
ok(home.includes('<div class="walkers-fan"><!-- walkers-scene:start -->\n' + both + '\n<!-- walkers-scene:end --></div>'), 'index.html holds the fan between its markers, as built');
ok(/<link rel="stylesheet" href="css\/walkers-scene\.css">/.test(home), 'index.html links the fan\'s stylesheet');

console.log(`\npassed: ${passed}\nfailed: ${failed}`);
if (failures.length) { console.log('\nfailures:'); failures.forEach((f) => console.log('  - ' + f)); }
process.exit(failed ? 1 : 0);
