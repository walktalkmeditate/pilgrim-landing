// Films the fall through the year, frame by frame, from the page's own code.
// Usage: node scripts/year-film/film.mjs <out folder> [still <second> ...]
//        node scripts/year-film/film.mjs <out folder> join <sound.wav>
// It takes a quarter of the minute in each of four browsers, then joins them into silent.mp4. Needs Chrome and ffmpeg.
// Once sound.py has made the sound, join puts the two together as year.mp4.
import { createServer } from 'node:http';
import { readFileSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { extname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { SECONDS, FPS, months, come, arrive } from './timeline.mjs';

const root = new URL('../../', import.meta.url).pathname, [folder, mode, ...asked] = process.argv.slice(2), out = resolve(folder), FRAMES = SECONDS * FPS, PARTS = 4;
mkdirSync(out, { recursive: true });
const running = new Set(); // nothing is left open behind a film that stopped halfway
process.on('exit', () => running.forEach((p) => p.kill()));
function run(command, args, stdio) { const p = spawn(command, args, { stdio }); running.add(p); p.on('exit', () => running.delete(p)); return p; }

// The page keeps its own time. Here every painting is given the second it is due, counted from when you arrive in it.
function swap(src, from, to) { if (src.split(from).length !== 2) throw new Error('film: the page has changed: ' + from); return src.replace(from, () => to); }
const read = (f) => readFileSync(join(root, f), 'utf8');
const way = swap(read('js/year-way.js'), 'const STEP = 1.1;', 'const STEP = 2;'); // longer strides, for a shorter year
let air = swap(read('js/year-air.js'), 'live(q.m, a, time,', 'live(q.m, a, FILM.clock(q.k),');
air = swap(swap(air, 'snow(q, time)', 'snow(q, FILM.clock(q.k))'), 'rain(q, time)', 'rain(q, FILM.clock(q.k))');
let fall = swap(read('js/year-fall.js'), 'o = { who: m.slug,', 'o = { who: m.slug, now: FILM.clock(q.k),');
fall = swap(fall, ': 0, time, w ? w[2] || 0 : 0);', ': 0, o.now || 0, w ? w[2] || 0 : 0);');
fall = swap(fall, 'clamp((performance.now() - e.since) / 500)', '1');
fall = swap(fall, 'draw(); tidy(); frame = root.requestAnimationFrame(step);', 'return;');

// What each painting's time is as you arrive, so that the stone is thrown, a star falls and the crow is on its way.
const AT = { maya: 103.0, daniel: 101.5, walter: 107.3 };
const LIGHT = ['rosa', 'ben', 'priya', 'daniel'];
const words = [...read('year.html').matchAll(/<li class="month" id="([a-z]+)">.*?<span class="when">(.*?)<\/span> <span class="who">(.*?)<\/span>/g)].map(([, slug, when, who]) => ({ slug, when, who: who.replace(/&#39;|&#x27;|'/g, '’').replace(/&amp;/g, '&'), light: LIGHT.includes(slug) }));
if (words.length !== 12) throw new Error('film: the page names ' + words.length + ' months');
const frames = Array.from({ length: FRAMES }, (_, i) => [0, 1, 2, 3].map((n) => { const t = (i + (n / 4) * 0.5) / FPS; return [t, come(t)]; }));
// Counted from a year in, so that no month is before the first.
const due = Array.from({ length: 17 }, (_, i) => [i + 10, arrive(i - 2), AT[months[(i + 10) % 12].slug] || 100]);

const page = `<!DOCTYPE html><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond&family=Lato&display=block" rel="stylesheet"><style>html,body{margin:0}</style><script>
const FRAMES = ${JSON.stringify(frames)}, DUE = new Map(${JSON.stringify(due)}.map(([k, at, base]) => [k, [at, base]])), WORDS = ${JSON.stringify(words)};
const FILM = { t: 0, clock: (k) => { const [at, base] = DUE.get(k); return base + FILM.t - at; } };
</script><script>${way}</script><script>${air}</script><script>${fall}</script><script>${read('scripts/year-film/shoot.js')}</script>`;

const files = { '.webp': 'image/webp', '.json': 'application/json' };
async function browser(query, onFrame) {
  let finish, fail; const done = new Promise((a, b) => { finish = a; fail = b; });
  const server = createServer((req, res) => {
    const url = req.url.split('?')[0];
    if (url === '/') { res.setHeader('content-type', 'text/html'); return res.end(page); }
    if (req.method === 'POST') {
      const body = []; req.on('data', (d) => body.push(d)).on('end', async () => {
        const b = Buffer.concat(body);
        if (url === '/failed') { res.end(); return fail(new Error(b.toString())); }
        if (url === '/done') { res.end(); return finish(); }
        await onFrame(b, url.slice(1)); res.end();
      });
      return;
    }
    try { res.setHeader('content-type', files[extname(url)] || 'application/octet-stream'); res.end(readFileSync(join(root, url.replace(/\.\./g, '')))); } catch { res.writeHead(404).end(); }
  }).listen(0, '127.0.0.1');
  await new Promise((r) => server.on('listening', r));
  const chrome = run('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--no-first-run', '--window-size=540,960', '--force-device-scale-factor=2', `--user-data-dir=${mkdtempSync(join(tmpdir(), 'year-film-'))}`, `http://127.0.0.1:${server.address().port}/?${query}`], 'ignore');
  chrome.on('error', fail).on('exit', (code, signal) => fail(new Error(`film: Chrome closed early (${signal || code}), at ${query}`)));
  try { await done; } finally { chrome.kill(); server.close(); }
}

if (mode === 'still') {
  await browser('stills=' + asked.map((s) => Math.round(s * FPS)).join(','), (b, name) => writeFileSync(join(out, name + '.jpg'), b));
} else if (mode === 'join') {
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', join(out, 'silent.mp4'), '-i', asked[0], '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-g', '60', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', join(out, 'year.mp4')], { stdio: 'inherit' });
} else {
  const parts = await Promise.all(Array.from({ length: PARTS }, async (_, i) => {
    const file = join(out, `part-${i}.mp4`), from = Math.round((FRAMES * i) / PARTS), to = Math.round((FRAMES * (i + 1)) / PARTS);
    const pack = run('ffmpeg', ['-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', '1080x1920', '-r', FPS, '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '10', file], ['pipe', 'inherit', 'inherit']);
    const packed = new Promise((ok, no) => pack.on('close', (c) => (c ? no(new Error('ffmpeg ' + c)) : ok())));
    await browser(`from=${from}&to=${to}`, (b) => new Promise((r) => (pack.stdin.write(b) ? r() : pack.stdin.once('drain', r))));
    pack.stdin.end(); await packed;
    return file;
  }));
  writeFileSync(join(out, 'parts.txt'), parts.map((f) => `file '${f}'`).join('\n'));
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', join(out, 'parts.txt'), '-c', 'copy', join(out, 'silent.mp4')], { stdio: 'inherit' });
}
