// A chapter's sections become the story page's cards: what time it is,
// where the camera looks, and which screen the phone shows.
export const SCREEN_IDS = ['start', 'search', 'intent', 'active', 'summary', 'voice', 'prompts', 'detail', 'options', 'meditate', 'honor', 'seek', 'keepsake', 'share', 'custom', 'settings', 'none'];
const SPLIT_WORDS = 130;

export function parseScreen(raw, slug) {
  const [id, ...params] = String(raw).trim().split(/\s+/);
  if (!SCREEN_IDS.includes(id)) throw new Error(`${slug ? slug + ' · ' : ''}screen="${String(raw).trim()}": unknown screen "${id}" (allowed: ${SCREEN_IDS.join(', ')})`);
  return { id, params, key: params.length ? `${id}-${params.join('-')}` : id };
}

export function defaultSummary(walk) {
  if (walk.honor) return 'summary honor';
  if (walk.seek && walk.seek.arrivals && walk.seek.arrivals.length) return 'summary seek';
  return 'summary';
}

const clockSeconds = (at) => {
  const [h, m, sec = 0] = at.split(':').map(Number);
  return h * 3600 + m * 60 + sec;
};

export function buildCards(sections, walk) {
  const total = walk.durations.walk + walk.durations.talk + walk.durations.meditate;
  const timeOf = (s) => (s.kind === 'portrait' || s.at === 'Before' ? 0 : s.at === 'Home' ? total : clockSeconds(s.at));
  const cameraOf = (s) => (s.kind === 'portrait' || s.at === 'Home' ? 'overview' : s.at === 'Before' ? 'start' : 'follow');
  const walking = walk.honor ? 'active honor' : walk.seek ? 'active seek' : 'active';
  const defaultScreen = (s) => (s.kind === 'portrait' ? null : parseScreen(s.at === 'Before' ? 'start' : s.at === 'Home' ? defaultSummary(walk) : walking, walk.slug));
  const isClock = (s) => s.kind === 'moment' && s.at !== 'Before' && s.at !== 'Home';
  const lastClock = sections.reduce((acc, s, i) => (isClock(s) ? i : acc), -1);

  const cards = [];
  sections.forEach((s, si) => {
    const time = timeOf(s);
    const nextClock = sections.slice(si + 1).find(isClock);
    const until = nextClock ? timeOf(nextClock) : Infinity;
    const recs = isClock(s) ? walk.recordings.reduce((acc, r, i) => (r.at >= time && r.at < until ? acc.concat(i) : acc), []) : [];
    let screen = defaultScreen(s);
    let card = null;
    const open = () => {
      card = { kind: s.kind, at: s.at, time, camera: cameraOf(s), screen, rec: -1, recs: [], end: false, html: '', words: 0, ps: 0 };
      cards.push(card);
    };
    const firstOfSection = cards.length;
    /* Once a moment has opened AI Prompts (or a style of one's own), the
     * walker has picked a style: a later card without its own note shows that
     * prompt, not the last note's screen. */
    let styleChosen = false;
    for (const b of s.blocks) {
      if (!card || (b.kind === 'p' && card.words > SPLIT_WORDS && card.ps > 0)) open();
      if (b.kind === 'note' && b.screen) {
        screen = parseScreen(b.screen, walk.slug); card.screen = screen;
        if (screen.id === 'prompts' || screen.id === 'custom') styleChosen = true;
      }
      card.html += b.html; card.words += b.words; if (b.kind === 'p') card.ps++;
      if (b.kind === 'note') { card = null; if (styleChosen) screen = parseScreen('detail', walk.slug); }
    }
    if (cards.length > firstOfSection && recs.length) Object.assign(cards[firstOfSection], { rec: recs[0], recs });
    if (si === lastClock && cards.length > firstOfSection) cards[cards.length - 1].end = true;
  });
  return cards.map(({ words, ps, ...c }) => c);
}

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', lsquo: '\u2018', rsquo: '\u2019', ldquo: '\u201c', rdquo: '\u201d', mdash: '\u2014', ndash: '\u2013', hellip: '\u2026' };
const decode = (s) => s.replace(/&(?:#(\d+)|#x([0-9a-f]+)|(\w+));/gi, (m, dec, hex, name) => (dec ? String.fromCodePoint(+dec) : hex ? String.fromCodePoint(parseInt(hex, 16)) : NAMED[name.toLowerCase()] ?? m));
const plain = (s) => decode(String(s).replace(/<[^>]+>/g, ' ')).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();

export function replyLineRange(replyText, sourceHtml) {
  const text = plain(sourceHtml);
  const lines = String(replyText).trim().split('\n');
  let best = null;
  for (let i = 0; i < lines.length; i++) {
    if (plain(lines[i]).length < 12) continue;
    for (let j = i; j < lines.length && plain(lines[j]); j++) {
      if (!text.includes(plain(lines.slice(i, j + 1).join(' ')))) break;
      if (!best || j - i > best.last - best.first) best = { first: i, last: j };
    }
  }
  return best;
}
