// Builds preview feeds for /walk from the live duck feed, shaped like the
// engine's next feed (pilgrimages, stageNameJa, archives). Fixture copy for
// the made-up Kumano and Camino days is marked as such and never shipped.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const LIVE = 'https://cdn.jsdelivr.net/gh/walktalkmeditate/rubberduck-walk@main/feed.json';
const BASE = '/scripts/fixtures/walk';
const write = (name, data) => writeFileSync(path.join(HERE, name), JSON.stringify(data, null, 2) + '\n');

const live = await (await fetch(LIVE)).json();
const shikokuEntries = live.entries
  .filter((e) => e.route === 'shikoku-88')
  .map((e) => (e.stageName === 'Kōya-san Okunoin' ? { ...e, stageNameJa: '高野山奥之院' } : e));

const shikoku = {
  route: 'shikoku-88', pilgrimage: 'shikoku-88', name: 'Shikoku Henro', nameJa: '四国八十八箇所',
  sealJa: '高野山', startedAt: '2026-04-22', restedAt: '2026-07-29', lastDate: '2026-12-08', km: 1200,
  path: live.routePath['shikoku-88'], entries: shikokuEntries,
};
const summary = ({ entries, path: _p, pilgrimage: _g, ...rest }, file) => ({ ...rest, archive: `${BASE}/${file}` });
write('archive-shikoku.json', shikoku);

write('feed-resting-with-seal.json', {
  ...live,
  duck: { ...live.duck, stageNameJa: '高野山奥之院' },
  entries: shikokuEntries,
  pilgrimages: [summary({ ...shikoku, lastDate: live.entries[0].date }, 'archive-shikoku.json')],
});

const naka = JSON.parse(readFileSync(path.resolve(HERE, '../../../../open-pilgrimages/routes/kumano-kodo-nakahechi/stages.json'), 'utf8'));
const points = [naka.stages[0].start, ...naka.stages.map((s) => s.end)];
const nakaPath = points.map((p) => [p.coordinates[0], p.coordinates[1]]);
const kumanoEntry = (date, i, kind, text, glyph) => ({
  date, route: 'kumano-kodo-nakahechi', stage: i + 1, stageName: points[i].name.en, stageNameJa: points[i].name.ja,
  coords: nakaPath[i], kind, glyph, paragraphs: [text], ageDays: 0,
});
const kumanoDuck = {
  route: 'kumano-kodo-nakahechi', routeName: 'Kumano Kodo (Nakahechi)', stage: 2,
  stageName: points[1].name.en, stageNameJa: points[1].name.ja, coords: nakaPath[1],
  mode: 'walking', progress: 0.4, kmFromStart: 3.6, totalKm: 36, daysOnRoute: 1,
};
const nakaFeed = {
  generatedAt: new Date().toISOString(),
  duck: kumanoDuck,
  entries: [
    kumanoEntry('2026-12-10', 1, 'offering', '(fixture) Moss on the steps. The steps keep going.', '🌿'),
    kumanoEntry('2026-12-09', 0, 'threshold', '(fixture) A small gate under cedars. No door in it.', '⛩️'),
  ],
  routePath: { 'kumano-kodo-nakahechi': nakaPath },
  pilgrimages: [summary(shikoku, 'archive-shikoku.json')],
};
write('feed-nakahechi.json', nakaFeed);

const camino = {
  route: 'camino-frances', pilgrimage: 'camino-de-santiago', name: 'Camino de Santiago',
  startedAt: '2027-02-06', restedAt: '2027-03-14', lastDate: '2027-05-05', km: 764, path: [[-1.236, 43.163], [-8.544, 42.880]],
  entries: [
    { date: '2027-03-14', route: 'camino-frances', stage: 34, stageName: 'Santiago de Compostela', coords: [-8.544, 42.88], kind: 'threshold', glyph: '🔔', paragraphs: ['(fixture) Bells. A square full of shoes.'], ageDays: 0 },
    { date: '2027-02-06', route: 'camino-frances', stage: 1, stageName: 'Saint-Jean-Pied-de-Port', coords: [-1.236, 43.163], kind: 'threshold', glyph: '🪨', paragraphs: ['(fixture) A shell on a pack. The road goes up.'], ageDays: 0 },
  ],
};
write('archive-camino.json', camino);
write('feed-two-seals.json', { ...nakaFeed, pilgrimages: [summary(shikoku, 'archive-shikoku.json'), summary(camino, 'archive-camino.json')] });
console.log('fixtures written');
