/* =============================================
   The film: one walk in 30 seconds, from the homepage and /film

   Run via:  node js/film.test.js
   ============================================= */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8'), has = (p) => fs.existsSync(path.join(ROOT, p));
let passed = 0, failed = 0;
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; console.log('  ✗ ' + l); } };
const near = (a, b, l) => ok(Math.abs(a - b) < 0.51, l + ' (' + a + ' ~ ' + b + ')');
const F = require('./film.js');
const home = read('index.html'), page = read('film.html'), script = read('js/film.js'), css = read('css/film.css'), press = read('press.html');

console.log('\n=== which film, and how it sits ===\n');
ok(F.shape(390, 750) === F.FILMS.tall && F.shape(1440, 900) === F.FILMS.wide && F.shape(844, 390) === F.FILMS.wide, 'a screen held upright gets the tall film');
let b = F.fit(F.FILMS.tall, 390, 700);
ok(b.w >= 390 && b.h >= 700, 'it fills a phone when little is lost'); near(b.x + b.w / 2, 195, 'and stays centered');
b = F.fit(F.FILMS.wide, 1024, 768);
ok(b.w <= 1024.5 && b.h <= 768.5, 'where much would be lost it is shown whole');
b = F.fit(F.FILMS.wide, 1440, 900);
ok(b.w >= 1440 && b.h >= 900, 'it fills a laptop');
for (const [w, h] of [[390, 664], [390, 750], [390, 844], [360, 800], [768, 1024], [1024, 768], [1440, 900], [1920, 1080], [2560, 1080]]) {
  const f = F.shape(w, h), box = F.fit(f, w, h), at = F.walkerAt(f, box);
  ok(at.x - at.h / 2 >= 0 && at.x + at.h / 2 <= w && at.y <= h && at.y - at.h >= 0, 'the walker is in sight at ' + w + 'x' + h);
}

console.log('\n=== everything is there ===\n');
for (const f of [F.FILMS.wide, F.FILMS.tall]) {
  ok(has(f.src.slice(1)) && has(f.first.slice(1)), f.src + ' and its first frame exist');
  ok(fs.statSync(path.join(ROOT, f.src)).size < 9e6, 'and it is light enough for a phone');
}
ok([...page.matchAll(/(?:src|href)="\/((?:js|css|assets)\/[^"]+)"/g)].every((m) => has(m[1])), 'the page finds its files');
ok(/<a class="film-door"[^>]*href="\/film"/.test(home) && /css\/film\.css/.test(home) && /js\/film\.js/.test(home), 'the homepage opens it, and leads to its page without a script');
ok(/<link rel="canonical" href="https:\/\/pilgrimapp\.org\/film">/.test(page) && has('assets/og-film.png') && page.includes('https://pilgrimapp.org/assets/og-film.png'), 'the page has its link card');
ok(read('sitemap.xml').includes('https://pilgrimapp.org/film<') && read('llms.txt').includes('https://pilgrimapp.org/film)'), 'the sitemap and llms.txt know it');
ok(/walk-wide\.mp4"[^>]*download/.test(press) && /walk-tall\.mp4"[^>]*download/.test(press), 'the press page hands out both');

console.log('\n=== quiet ===\n');
ok(!/youtu|vimeo/i.test(home + page + script + press), 'nobody else is asked to play it');
ok(!/autoplay/i.test(page + script + home.slice(home.indexOf('film-door') - 200, home.indexOf('film-door') + 900)), 'nothing plays before it is asked to');
ok(!/<(video|source|link)[^>]*walk-(wide|tall)\.mp4/.test(home + page.replace(/<noscript>[\s\S]*?<\/noscript>/g, '')), 'and nothing is fetched before then either');

console.log('\n=== for everyone ===\n');
ok(/showModal\(\)/.test(script) && /\.focus\(\)/.test(script), 'it opens as a dialog and gives the focus back');
ok(/'Pause'/.test(script) && /'Sound off'/.test(script), 'it can be paused and silenced');
ok(/prefers-reduced-motion/.test(script) && /prefers-reduced-motion/.test(css), 'less motion is honored');
ok(/<noscript>[\s\S]*<video[^>]*controls/.test(page), 'without a script the page still plays it');
ok(/No one speaks/.test(page), 'the page says in words what is seen and heard');
ok(/href = '\/draw'/.test(script) && /Now draw yours/.test(script), 'it ends with an invitation to draw');
ok(!/—/.test(page.replace(/<script[\s\S]*?<\/script>/g, '')) && !/—/.test(script), 'no em dash in the words');

console.log('\n=== opening and closing it ===\n');
// Umami follows a link that carries its attribute even when the page has already answered the click.
ok(![home, page].some((h) => /<a class="film-door"[^>]*data-umami-event/.test(h)) && /data-film="/.test(home) && /umami\.track\(door\.dataset\.film/.test(script), 'the visitor counter cannot lead anyone off the film');
ok(/const begin = \(\) => \{ if \([^)]*is-closing/.test(script), 'closing it early does not start it');
ok(/is-resting \.film-hands[^{]*\{[^}]*pointer-events: none/.test(css), 'buttons that cannot be seen cannot be pressed');
ok(/'role', 'alert'/.test(script) && /is-ink[^}]*background/.test(css), 'if it does not arrive, that can be read and heard');
ok(/film:open/.test(script) && /film:open/.test(read('js/hero-field.js')) && /contains\('film-open'\)\) return;/.test(read('js/universe.js')), 'the field and the stars behind it rest');
ok(/var t = Math\.max\(0, lastFrameTime - r\.tStart\)/.test(read('js/universe.js')), 'the click that opens it draws no ripple smaller than nothing');
ok(/\.film-door[^{]*\{[^}]*border-bottom: 0/.test(css), 'the site\'s link underline stays off it');

console.log('\n=== one walker ===\n');
ok(!/page-walker/.test(home + read('css/styles.css') + read('css/walk-story.css') + read('js/main.js') + read('js/path-line.js')), 'the walker in the margin has gone home');
ok(/<button[^>]*class="page-cairn-stones-button"[^>]*aria-label="Play a whisper from the Pilgrim collection"/.test(home), 'the cairn keeps their whispers');

console.log('\npassed: ' + passed + '\nfailed: ' + failed);
process.exit(failed ? 1 : 0);
