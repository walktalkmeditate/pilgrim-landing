/* =============================================
   Labyrinth: the page around the sand

   Run via:  node js/labyrinth-page.test.js
   ============================================= */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8'), has = (p) => fs.existsSync(path.join(ROOT, p));
let passed = 0, failed = 0;
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; console.log('  ✗ ' + l); } };
const C = require('./labyrinth-core.js'), page = read('labyrinth.html'), css = read('css/labyrinth.css'), script = read('js/labyrinth.js'), ground = read('js/labyrinth-ground.js');
const all = ['labyrinth-core', 'labyrinth-worker', 'labyrinth-gl', 'labyrinth-leaves', 'labyrinth-ground', 'labyrinth'].map((n) => read('js/' + n + '.js')).join('\n');

console.log('\n=== nothing leaves ===\n');
ok(!/XMLHttpRequest|sendBeacon|WebSocket|umami|geolocation|localStorage|indexedDB|document\.cookie/.test(all), 'nothing is sent or kept');
ok((all.match(/fetch\(/g) || []).length === 1 && /fetch\('\/assets\/within\/' \+/.test(all), 'and nothing is fetched but our own roads');
ok(!/innerHTML/.test(all), 'a road’s words are never markup');

ok(/C\.name\(g\)/.test(script) && /A link you send holds only the labyrinth/.test(page) && /data-exclude-hash="true"/.test(page), 'a link that is sent holds only the labyrinth, and the page says so');

const does = (id) => (script.match(new RegExp("\\$\\('" + id + "'\\)\\.onclick = ([^\\n]+)")) || [])[1] || '';
ok(/anew\(\)/.test(does('fresh')) && !/daily/.test(does('fresh')) && !/fresh-word/.test(script + page), 'New sand always gives a new one, and never turns into another button');
ok(/daily/.test(does('today')) && /id="today"/.test(page) && /id="smooth"/.test(page), 'today’s, and bare sand for a breath, are asked for by name');
ok(/function open\(\) \{[^}]*anew\(\)/.test(script) && /function anew\(\) \{[^\n]*C\.anew\(Math\.random\)/.test(script), 'the page opens on a new one each time, unless a link says which');

console.log('\n=== what it says is so ===\n');
const menu = [...page.matchAll(/<option value="([^"]+)">([^<]+)</g)].map((m) => [m[1], m[2]]);
ok(menu.map((m) => m[0]).join() === C.ROADS.join(), 'the menu holds every road that can come up, and no other');
ok(menu.every(([id, name]) => JSON.parse(read('assets/within/' + id + '.json')).name === name), 'each by its own name');
ok(C.ROADS.every((id) => JSON.parse(read('assets/within/' + id + '.json')).stops.every((s) => s[1] && s[2])), 'and every stop on them has a question to ask');
ok(page.includes(C.WAYS.toLocaleString('en-US') + ' ways'), 'the number of ways is the number there are');
ok(/one of 42 with seven rings/.test(script) && C.windings(7).length === 42, 'and so is the number with seven rings');
const claims = [...ground.matchAll(/^ {4}'([^']+)'/gm)].map((m) => m[1]);
ok(claims.length === C.GROUND.lines.length, 'every line drawn on the ground is told in words');

console.log('\n=== everything is there ===\n');
ok([...page.matchAll(/(?:src|href)="\/((?:js|css|assets)\/[^"]+)"/g)].every((m) => has(m[1])), 'the page finds its files');
ok([...(script + ground).matchAll(/\$\('([^']+)'\)/g)].every((m) => page.includes(`id="${m[1]}"`)), 'the scripts find their page');
const tag = (re) => (page.match(re) || [])[1] || '', title = tag(/<title>([^<]+)/), about = tag(/name="description" content="([^"]+)/);
ok(title.length <= 62 && /labyrinth/.test(title) && /· Pilgrim$/.test(title), 'its title says what it is, and is not cut short in a search (' + title.length + ')');
ok(about.length >= 110 && about.length <= 158 && /labyrinth/.test(about), 'so does the line beneath it (' + about.length + ')');
const graph = JSON.parse(tag(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/) || '{}')['@graph'] || [], kind = (t) => graph.find((g) => g['@type'] === t) || {};
ok(kind('WebPage').description === about && kind('WebPage').primaryImageOfPage.url === tag(/og:image" content="([^"]+)/) && kind('WebApplication').isAccessibleForFree === true && kind('BreadcrumbList').itemListElement.length === 2, 'what is told to machines is what is told to people');
ok(has('assets/og-labyrinth.png') && page.includes('https://pilgrimapp.org/assets/og-labyrinth.png'), 'the link card exists');
if (has('assets/og-labyrinth.png')) { const card = fs.readFileSync(path.join(ROOT, 'assets/og-labyrinth.png')); ok(card.readUInt32BE(16) === 1200 && card.readUInt32BE(20) === 630 && card.length < 400e3, 'it is the size it says, and light enough to be shown in a message'); }
ok(read('sitemap.xml').includes('https://pilgrimapp.org/labyrinth<') && read('llms.txt').includes('https://pilgrimapp.org/labyrinth)'), 'the sitemap and llms.txt know it');
ok(/<aside class="home-almanac"[\s\S]*href="\/labyrinth"[\s\S]*<\/aside>/.test(read('index.html')), 'and the homepage leads here, from the almanac');
ok(/evoluteur\.github\.io\/labyrinth-maker/.test(page) && /OpenStreetMap contributors/.test(page), 'those whose work it stands on are named');

console.log('\n=== the voice ===\n');
const mic = (script.match(/async function listen\(\) \{[\s\S]*?\n  \}/) || [])[0] || '';
ok((script.match(/getUserMedia\(/g) || []).length === 1 && /getUserMedia\(/.test(mic) && /\blisten\(\)/.test(does('hum')), 'the microphone is opened in one place, and only when someone asks');
ok(!/MediaRecorder|createScriptProcessor|AudioWorklet|sendBeacon|XMLHttpRequest|WebSocket|RTCPeer/.test(all) && !/fetch\(/.test(mic), 'what it hears is not recorded, and there is nothing to send it with');
ok(/getTracks\(\)\.forEach\(\(t\) => t\.stop\(\)\)/.test((script.match(/function deafen\(\) \{[^\n]*/) || [])[0] || '') && /ear && state !== 'middle'\) deafen\(\)/.test(script) && /document\.hidden\) deafen\(\)/.test(script) && /if \(!seen\) deafen\(\)/.test(script), 'it is let go on the way out of the middle, and whenever the page is out of sight');
ok(/mine !== opening \|\| state !== 'middle' \|\| !seen/.test(mic), 'even if leave to listen is given only after someone has walked on');
ok((mic.match(/await /g) || []).length === 1 && /\} catch \(e\) \{ drop\(\);/.test(mic) && mic.indexOf('createMediaStreamSource') < mic.indexOf('} catch'), 'and if anything goes wrong once it is open');
ok(/room\.state !== 'running'/.test((script.match(/function hear\(dt\) \{[\s\S]*?\n  \}/) || [])[0] || ''), 'a call that takes the sound away does not leave a note hanging');
ok(/setAttribute\('aria-live', ear \? 'off' : 'polite'\)/.test(script), 'a screen reader does not speak the notes into the microphone');
ok(/your voice never leaves this page/.test(page) && /Only this page hears you/.test(script) && /hum to the sand[^<]*nothing is recorded or sent/.test(read('privacy.html')), 'and the page and the policy both say so');

console.log('\n=== for everyone ===\n');
ok(/id="top"[^>]*tabindex="0"[^>]*role="application"[^>]*aria-label="[^"]*arrow/.test(page) && /ArrowLeft/.test(script), 'it can be walked with the keys, and says so');
ok(/id="tell" role="status"/.test(page), 'whether a link was copied is announced');
ok((page.match(/<svg viewBox="0 0 24 24" aria-hidden="true">/g) || []).length >= 5 && [...page.matchAll(/<button type="button" id="(watch|bells|pause|send|fresh)"[^>]*>([\s\S]*?)<\/button>/g)].every((m) => m[2].replace(/<[^>]+>/g, '').trim()), 'every drawn button has its word');
const gl = read('js/labyrinth-gl.js'), leaves = read('js/labyrinth-leaves.js');
ok(/\$\{C\.EDGE/.test(gl) && /C\.edge\(/.test(leaves), 'what lies on the sand runs out at the edge exactly as the sand does');
ok(/if \(!calm\(\)\) leaves\.push\(press/.test(script), 'nothing stores up a push while the page is held still');
ok(/if \(lock\) lock\.release\(\)/.test(script), 'the screen is never kept awake twice');
ok(!/aria-pressed/.test(page), 'a button that says what it will do is not also called pressed');
ok(/Escape/.test(script) && /fullscreenchange/.test(script), 'the whole screen can be left with a touch, a key or Escape');
ok(/id="place"[^>]*aria-live="polite"/.test(page), 'where you are is announced');
ok(/e\.altKey \|\| e\.ctrlKey \|\| e\.metaKey/.test(script), 'and a browser’s own shortcuts are left alone');
ok(/is-still/.test((ground.match(/const quiet = [^;]+;/) || [])[0] || '') && !/calm\.matches/.test(ground.replace(/const quiet = [^;]+;/, '')), 'the lesson still draws its lines while everything is held still');
ok(/@media \(max-width: 820px\)[\s\S]*#stage \{[^}]*max-width: min\(600px, calc\(\(100svh/.test(css), 'on a phone held sideways there is still room to scroll past the sand');
ok(/id="pause"/.test(page) && /paused/.test(script), 'whatever moves by itself can be stopped');
ok(/prefers-reduced-motion/.test(script) && /prefers-reduced-motion/.test(ground), 'less motion is honored');
ok([script, ground].every((s) => /window\.addEventListener\('load', dress\)/.test(s)), 'the colors are read again once the styles are in, since Safari runs scripts before them');
ok(/webglcontextlost/.test(script) && /webglcontextrestored/.test(script), 'the sand comes back when a phone has let it go');
ok(/<noscript>/.test(page) && /\.is-plain/.test(css), 'without scripts, or a graphics card that can, something is still said');
ok((all.match(/precision highp sampler2D/g) || []).length >= 1, 'a phone reads the path as finely as a laptop');
const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }, rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lum = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]), ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const themes = [...css.matchAll(/--paper: (#\w{6}); --ink: (#\w{6}); --soft: (#\w{6});[^}]*--sand: (#\w{6}); --on-sand: (#\w{6});/g)].map((m) => m.slice(1).map(rgb)), dim = +((css.match(/\.going :is\([^)]*\)[^{]*\{ opacity: (\.\d+)/) || [])[1]);
ok(themes.length === 2 && themes.every(([paper, ink, soft, sand, on]) => ratio(ink, paper) >= 4.5 && ratio(soft, paper) >= 4.5 && ratio(on, sand) >= 4.5), 'the words can be read, in light and in dark');
ok(dim > 0 && themes.every(([paper, ink]) => ratio(ink.map((v, i) => v * dim + paper[i] * (1 - dim)), paper) >= 4.5), 'even those that step back while someone walks');

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);
