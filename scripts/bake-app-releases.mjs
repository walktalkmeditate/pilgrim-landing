#!/usr/bin/env node
// The apps' latest releases, on the homepage.
//
//   node scripts/bake-app-releases.mjs           # read both repos' latest releases, write the JSON, render the page
//   node scripts/bake-app-releases.mjs --render  # render the page from the committed JSON, no network
//   node scripts/bake-app-releases.mjs --check   # exit 2 if the page is not the committed JSON's render
//
// Reads each app's latest published GitHub release into
// assets/app-releases.json, then writes the homepage's marked spots from
// it: each source link's version (<span data-app-release="ios">) and,
// under the footer's store badges, the newest release by its name
// (<p data-app-release="news">): "New in 2.1 — A pilgrimage, one tap
// away →", linking to its notes. .github/workflows/app-releases.yml runs
// it every morning, so a release reaches the page with no one typing it.
//
// A release's name may carry a title after an em dash ("Pilgrim 2.1.0 —
// A pilgrimage, one tap away"); the line names the newest version, and
// of releases at that version prefers one with a title, iOS first.

import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const JSON_PATH = resolve(ROOT, 'assets/app-releases.json');
const PAGE_PATH = resolve(ROOT, 'index.html');

export const APPS = { ios: 'walktalkmeditate/pilgrim-ios', android: 'walktalkmeditate/pilgrim-android' };
const ORDER = ['ios', 'android'];
const VERSION_RE = /^v?(\d+\.\d+\.\d+)$/;

function die(reason) {
  process.stderr.write('bake-app-releases: ' + reason + '\n');
  process.exit(1);
}

class BakeError extends Error {}

/* One GitHub release, as the page needs it. Refuses a draft, a
   prerelease, a tag that is not a version or notes elsewhere. */
export function fromRelease(app, release) {
  const repo = APPS[app];
  const where = app + ' (' + repo + ')';
  if (!release || typeof release !== 'object') throw new BakeError(where + ': no release');
  if (release.draft || release.prerelease) throw new BakeError(where + ': the latest release is a draft or a prerelease');
  const m = VERSION_RE.exec(release.tag_name || '');
  if (!m) throw new BakeError(where + ': tag ' + JSON.stringify(release.tag_name) + ' is not a version like v2.1.0');
  const url = String(release.html_url || '');
  if (url.indexOf('https://github.com/' + repo + '/releases/') !== 0) throw new BakeError(where + ': release notes at ' + JSON.stringify(url) + ', not this repo\'s');
  const dash = String(release.name || '').split(' — ');
  const title = dash.length > 1 ? dash.slice(1).join(' — ').trim() || null : null;
  const published = String(release.published_at || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(published)) throw new BakeError(where + ': no publication date');
  return { repo, version: m[1], title, url, published };
}

export function compareVersions(a, b) {
  const x = a.split('.').map(Number), y = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
}

/* The release the news line names: the newest version; at that version,
   one with a title, iOS first. */
export function newsOf(releases) {
  const apps = ORDER.filter((a) => releases[a]);
  const newest = apps.reduce((v, a) => (compareVersions(releases[a].version, v) > 0 ? releases[a].version : v), '0.0.0');
  const at = apps.filter((a) => releases[a].version === newest);
  const pick = at.find((a) => releases[a].title) || at[0];
  const r = releases[pick];
  return { app: pick, version: r.version.split('.').slice(0, 2).join('.'), title: r.title, url: r.url };
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function newsHtml(news) {
  return '<a href="' + escapeHtml(news.url) + '" target="_blank" rel="noopener noreferrer" data-umami-event="click-release-notes">' +
    'New in ' + escapeHtml(news.version) + (news.title ? ' — <em>' + escapeHtml(news.title) + '</em>' : '') + ' &rarr;</a>';
}

function replaceOnce(html, re, by, what) {
  const found = html.match(new RegExp(re.source, 'g')) || [];
  if (found.length !== 1) throw new BakeError('index.html has ' + found.length + ' ' + what + ', expected 1');
  return html.replace(re, by);
}

/* The page with its marked spots written from the releases. */
export function render(html, releases) {
  let out = html;
  ORDER.forEach((app) => {
    if (!releases[app]) throw new BakeError('no release for ' + app);
    out = replaceOnce(out, new RegExp('(<span class="link-version" data-app-release="' + app + '">)[^<]*(</span>)'),
      '$1' + escapeHtml(releases[app].version) + '$2', app + ' version spots');
  });
  const news = newsHtml(newsOf(releases));
  return replaceOnce(out, /(<p class="store-news" data-app-release="news">)[\s\S]*?(<\/p>)/, (_, a, b) => a + news + b, 'news lines');
}

async function latest(app) {
  const token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
  const res = await fetch('https://api.github.com/repos/' + APPS[app] + '/releases/latest', {
    headers: Object.assign({ Accept: 'application/vnd.github+json' }, token ? { Authorization: 'Bearer ' + token } : {})
  });
  if (!res.ok) throw new BakeError(app + ': GitHub answered ' + res.status + ' for the latest release of ' + APPS[app]);
  return fromRelease(app, await res.json());
}

function serialize(releases) {
  return JSON.stringify(Object.fromEntries(ORDER.map((a) => [a, releases[a]])), null, 2) + '\n';
}

async function main() {
  const mode = process.argv[2] || '';
  const page = readFileSync(PAGE_PATH, 'utf8');
  try {
    if (mode === '--render' || mode === '--check') {
      const releases = JSON.parse(readFileSync(JSON_PATH, 'utf8'));
      const out = render(page, releases);
      if (mode === '--check') {
        if (out !== page) { process.stderr.write('bake-app-releases: index.html is not assets/app-releases.json; run node scripts/bake-app-releases.mjs --render\n'); process.exit(2); }
        process.stdout.write('  index.html shows ' + ORDER.map((a) => a + ' ' + releases[a].version).join(', ') + '\n');
        return;
      }
      writeFileSync(PAGE_PATH, out);
      return;
    }
    const releases = {};
    for (const app of ORDER) releases[app] = await latest(app);
    writeFileSync(JSON_PATH, serialize(releases));
    writeFileSync(PAGE_PATH, render(page, releases));
    const news = newsOf(releases);
    process.stdout.write('  ' + ORDER.map((a) => a + ' ' + releases[a].version).join(', ') + '; news: ' + news.version + (news.title ? ' — ' + news.title : '') + '\n');
  } catch (e) {
    if (e instanceof BakeError) die(e.message);
    throw e;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
