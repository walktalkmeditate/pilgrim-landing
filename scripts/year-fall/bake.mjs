// Paints the close-ups for the year you can fall into.
// Usage: node scripts/year-fall/bake.mjs <pilgrim-ios>/docs/superpowers/reference/emaki [jobs|check] [one month's walker]
// Months do not depend on each other: bake three at once with a walker's name each.
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, unlinkSync, statSync } from 'node:fs';
import { execFile, execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { brush } from './loupe.mjs';

const [dir, job = 'jobs', only = ''] = process.argv.slice(2), here = new URL('.', import.meta.url).pathname, out = join(here, '../../assets/year-fall');
const months = readFileSync(join(here, '../year-painting/months.js'), 'utf8'), walkers = execFileSync('node', [join(here, '../year-painting/walkers.mjs')], { encoding: 'utf8' });
const plain = ['engine', 'compose', 'scenes', 'dress', 'marks'].map((f) => readFileSync(`${dir}/${f}.js`, 'utf8')).join('\n');
const page = `<!DOCTYPE html><meta charset="utf8"><script>const BRUSH = ${JSON.stringify(brush(dir))}, PLAIN = ${JSON.stringify(plain)}, MONTHS = ${JSON.stringify(months)};\n${walkers}</script><script src="/year-way.js"></script><script src="/ways.js"></script><script src="/plates.js"></script><script src="/${job}.js"></script>`;
mkdirSync(out, { recursive: true });
// A slow encoder halves what the browser's own would weigh, with nothing to see. Needs cwebp.
const temp = mkdtempSync(join(tmpdir(), 'year-fall-png-')), packing = [];
const pack = (name, b) => new Promise((ok, no) => { const png = join(temp, name + '.png'); writeFileSync(png, b); execFile('cwebp', ['-quiet', '-q', name === 'walker.webp' ? '70' : '48', '-alpha_q', '40', '-m', '6', '-sharp_yuv', png, '-o', join(out, name)], (e) => { unlinkSync(png); e ? no(e) : ok(); }); });

const server = createServer((req, res) => {
  if (req.url.split('?')[0] === '/') return res.setHeader('content-type', 'text/html'), res.end(page);
  const body = [];
  req.on('data', (d) => body.push(d)).on('end', () => {
    const b = Buffer.concat(body);
    if (req.url.startsWith('/save/')) { const name = req.url.slice(6); if (!/^[\w-]+\.(webp|json)$/.test(name)) return res.writeHead(400).end(); if (name.endsWith('.webp')) packing.push(pack(name, b).then(() => console.log(name, Math.round(statSync(join(out, name)).size / 1024) + ' KB'))); else writeFileSync(join(out, name), b); return res.end(); }
    if (req.url === '/say') { console.log(b.toString()); return res.end(); }
    if (req.url === '/failed') process.exitCode = 1;
    if (req.url === '/done' || req.url === '/failed') { res.end(); chrome.kill(); server.close(); Promise.all(packing).then(() => console.log(b.toString()), (e) => { console.error(e); process.exitCode = 1; }); return; }
    try { res.setHeader('content-type', 'text/javascript'); const f = req.url.replace(/[^\w.-]/g, ''); res.end(readFileSync(join(here, f === 'year-way.js' ? '../../js' : '', f))); } catch { res.writeHead(404).end(); }
  });
}).listen(0, '127.0.0.1');
await new Promise((r) => server.on('listening', r));
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--disable-gpu', '--no-first-run', `--user-data-dir=${mkdtempSync(join(tmpdir(), 'year-fall-'))}`, `http://127.0.0.1:${server.address().port}/?only=${only}`], { stdio: 'ignore' });
