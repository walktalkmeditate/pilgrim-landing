// Run via: node scripts/walkers/story-cards.test.mjs
import { readFileSync } from 'node:fs';
import { renderChapterBody } from './chapter.mjs';
import { buildCards, parseScreen, replyLineRange } from './story-cards.mjs';
let passed = 0, failed = 0; const failures = [];
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } };

const walk = { slug: 't', durations: { walk: 2640, talk: 60, meditate: 0 }, recordings: [{ at: 420, seconds: 14, text: 'x' }, { at: 900, seconds: 21, text: 'y' }] };
const long = '<p>' + Array(140).fill('word').join(' ') + '.</p>';
const src = `<portrait><p>Life.</p></portrait>
<moment at="Before"><p>Car.</p><note path="Settings → Voice → Recordings → “Search transcriptions”" screen="search hands">Search.</note><p>Then.</p><note path="Set Your Intention" screen="intent">Set.</note></moment>
<moment at="0:00"><p>Walk.</p></moment>
<moment at="0:07"><p>Rail.</p>${long}<p>After.</p></moment>
<moment at="0:15"><p>Dog.</p></moment>
<moment at="Home"><p>Table.</p><note path="Walk summary">S.</note><p>Pressed.</p><note path="Walk summary → Voice Recordings → Transcribe" screen="voice">T.</note><p>More.</p></moment>`;
const cards = buildCards(renderChapterBody(src, walk).sections, walk);

console.log('\n=== cards ===\n');
ok(cards[0].kind === 'portrait' && cards[0].screen === null && cards[0].camera === 'overview' && cards[0].time === 0, 'portrait: no phone, overview, t=0');
const before = cards.filter((c) => c.at === 'Before');
ok(before.length === 2, 'Before splits after each note (2 cards)');
ok(before[0].screen.key === 'search-hands' && before[0].screen.params[0] === 'hands', 'a note sets its card\'s screen with params');
ok(before[1].screen.id === 'intent', 'the second Before card takes the intent note\'s screen');
const c0 = cards.find((c) => c.at === '0:00');
ok(c0.screen.id === 'active' && c0.screen.params.length === 0 && c0.camera === 'follow' && c0.time === 0, '0:00 defaults to the walk screen and follows');
const honorWalk = { ...walk, honor: { wayTitle: 'w', arrived: true } };
ok(buildCards(renderChapterBody(src, honorWalk).sections, honorWalk).find((c) => c.at === '0:00').screen.key === 'active-honor', 'an Honor walk\'s moments default to the Honor walk screen');
{ const seekWalk = { ...honorWalk, honor: null, seek: { arrivals: [60] } }; ok(buildCards(renderChapterBody(src, seekWalk).sections, seekWalk).find((c) => c.at === '0:00').screen.key === 'active-seek', 'a Seek walk\'s moments default to the Seek walk screen'); }
const c7 = cards.filter((c) => c.at === '0:07');
ok(c7.length === 2, 'a card over 130 words splits at the next paragraph');
ok(c7[0].rec === 0 && c7[1].rec === -1 && c7[0].time === 420, 'the recording belongs to the first card of its moment');
ok(cards.find((c) => c.at === '0:15').rec === 1, '0:15 holds the second recording');
ok(c7[0].recs.join() === '0' && cards.find((c) => c.at === '0:15').recs.join() === '1', 'recs lists the recordings of the moment');
{
  const wide = { ...walk, recordings: [{ at: 900, seconds: 10, text: 'a' }, { at: 960, seconds: 10, text: 'b' }, { at: 1800, seconds: 10, text: 'c' }] };
  const two = buildCards(renderChapterBody('<moment at="0:15"><p>Dog.</p></moment><moment at="0:30"><p>Hill.</p></moment><moment at="Home"><p>Table.</p></moment>', wide).sections, wide);
  const dog = two.find((c) => c.at === '0:15'), hill = two.find((c) => c.at === '0:30');
  ok(dog.recs.join() === '0,1' && dog.rec === 0, 'a moment spanning two recordings keeps both, in order');
  ok(hill.recs.join() === '2', 'the next moment gets only its own');
}
ok(cards.find((c) => c.at === '0:15').end === true && c7.every((c) => !c.end), 'the last clock card ends the walk');
const home = cards.filter((c) => c.at === 'Home');
ok(home[0].time === 2700 && home[0].screen.id === 'summary' && home[0].camera === 'overview', 'Home: total time, summary, overview');
ok(home[1].screen.id === 'voice' && home[2].screen.id === 'voice', 'the Transcribe note switches to the voice screen, and later cards keep it');

const long2 = buildCards(renderChapterBody('<moment at="2:10"><p>Far.</p></moment><moment at="1:05:30"><p>Odd.</p></moment>', walk).sections, walk);
ok(long2[0].time === 7800 && long2[1].time === 3930, 'clocks are H:MM and H:MM:SS (2:10 = 7800 s, 1:05:30 = 3930 s)');

console.log('\n=== screen names ===\n');
let msg = ''; try { parseScreen('serach hands'); } catch (e) { msg = e.message; }
ok(/unknown screen "serach"/.test(msg), 'a typo fails loudly: ' + msg);
ok(parseScreen('none').id === 'none', 'none is allowed (the phone steps aside)');

console.log('\n=== after AI Prompts, the prompt ===\n');
const sarahWalk = JSON.parse(readFileSync(new URL('../../walkers/_src/sarah/walk.json', import.meta.url), 'utf8'));
const sarahCards = buildCards(renderChapterBody(readFileSync(new URL('../../walkers/_src/sarah/chapter.html', import.meta.url), 'utf8'), sarahWalk).sections, sarahWalk);
const homeCards = sarahCards.filter((c) => c.at === 'Home');
const pi = homeCards.findIndex((c) => c.screen && c.screen.id === 'prompts');
const later = homeCards.slice(pi + 1);
ok(later.some((c) => c.screen.id === 'detail'), 'Sarah: after AI Prompts, a card without its own note shows the prompt she copies');
ok(later.some((c) => c.screen.key === 'settings-voice:thought-threads'), 'a later note still shows the screen it names');
const fakeWalk = { ...walk, recordings: [] };
const fake = buildCards([{ kind: 'moment', at: 'Home', blocks: [
  { kind: 'note', html: '', words: 0, screen: 'prompts' }, { kind: 'p', html: '<p>x</p>', words: 1 },
] }], fakeWalk);
ok(fake[1].screen.id === 'detail', 'the card after a prompts note shows the prompt');
const noPrompts = buildCards([{ kind: 'moment', at: 'Home', blocks: [
  { kind: 'note', html: '', words: 0, screen: 'voice' }, { kind: 'p', html: '<p>x</p>', words: 1 },
] }], fakeWalk);
ok(noPrompts[1].screen.id === 'voice', 'without AI Prompts, a card still inherits the last note\'s screen');

console.log('\n=== the reply line the walker quotes ===\n');
const reply = readFileSync(new URL('../../walkers/_src/sarah/reply.md', import.meta.url), 'utf8');
const sarahSrc = readFileSync(new URL('../../walkers/_src/sarah/chapter.html', import.meta.url), 'utf8');
const range = replyLineRange(reply, sarahSrc);
const lines = reply.trim().split('\n');
ok(range && lines[range.first] === 'Just the cold room, the empty hook,' && lines[range.last] === 'and the long walk toward it.', 'Sarah quotes two lines of the poem');
ok(replyLineRange('Nothing here.', sarahSrc) === null, 'no quoted line: null');
const entityLine = replyLineRange("You said it was \u201cquiet\u201d & slow, and that is enough.", '<p>You said it was &ldquo;quiet&rdquo; &amp; slow, and that is enough.</p><p>It&#39;s kept &lt;here&gt;.</p>');
ok(entityLine && entityLine.first === 0, 'an entity in the chapter (&amp; &ldquo;) still matches the plain reply');
const apos = replyLineRange("It's kept & safe.", '<p>It&#39;s kept &#x26; safe.</p>');
ok(apos && apos.first === 0, 'numeric and hex entities decode too');

console.log(`\npassed: ${passed}\nfailed: ${failed}`);
if (failures.length) { console.log('\nfailures:'); failures.forEach((x) => console.log('  - ' + x)); }
process.exit(failed ? 1 : 0);
