// Run via: node scripts/walkers/chapter.test.mjs
import { renderChapterBody } from './chapter.mjs';
let passed = 0, failed = 0; const failures = [];
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } };
const walk = { slug: 'daniel', start: '2027-08-12T07:10:00Z', place: { timeZone: 'America/Chicago' } };

const src = `<portrait><p>He counts the streetlights.</p></portrait>
<moment at="Before"><p>Two in the morning.</p></moment>
<moment at="0:19"><p>A voice, from nowhere.</p>
<note path="Settings → Practice → Auto-play nearby whispers" android="Settings → Practice">Whispers within 42 m play on their own.</note>
<sound id="stillness-3" kind="whisper">Play the whisper Daniel heard</sound>
<cross to="priya">Left at dawn, in Chapter Ten.</cross></moment>`;
const out = renderChapterBody(src, walk);

ok(/<h2 class="w-clock">0:19<\/h2>/.test(out.html), 'a moment is headed by its clock');
ok(/<h2 class="w-clock">Before<\/h2>/.test(out.html), 'Before stays a word');
ok(/<aside class="w-note" aria-label="In the app"><p class="w-note-path">Settings → Practice → Auto-play nearby whispers<\/p>/.test(out.html), 'a note becomes an aside that leads with its app path');
ok(/On Android: Settings → Practice/.test(out.html), 'the Android variant is printed');
ok(/data-src="https:\/\/cdn\.pilgrimapp\.org\/audio\/whisper\/whisper-stillness-3\.aac"/.test(out.html), 'a whisper sound points at the real clip');
ok(/<button[^>]*hidden>Play the whisper Daniel heard<\/button>/.test(out.html), 'sound buttons start hidden (no-JS readers never see a dead button)');
ok(/href="\/walkers\/priya"/.test(out.html), 'a crossing links to the other chapter');
ok(out.words === 12, 'words count prose only, not notes (' + out.words + ')');
ok(out.notes.length === 1 && out.notes[0].android === 'Settings → Practice', 'notes are returned for the claims test');
let threw = ''; try { renderChapterBody('<moment at="0:01"><div>x</div></moment>', walk); } catch (e) { threw = e.message; }
ok(/unknown tag <div>/.test(threw), 'an unknown tag fails the build with its name');
threw = ''; try { renderChapterBody('<moment at="later"><p>x</p></moment>', walk); } catch (e) { threw = e.message; }
ok(/at="later"/.test(threw), 'a malformed clock fails the build');

const snd = (tag) => renderChapterBody(`<moment at="0:01">${tag}</moment>`, walk).html;
ok(/audio\/bell\/temple-bell\.aac/.test(snd('<sound id="temple-bell" kind="bell">Hear it</sound>')), 'a bell points at the bell path');
ok(/audio\/soundscape\/ocean-waves\.aac/.test(snd('<sound id="ocean-waves" kind="soundscape">Hear it</sound>')), 'a soundscape points at the soundscape path');
threw = ''; try { snd('<sound id="x" kind="song">Hear</sound>'); } catch (e) { threw = e.message; }
ok(/kind="song"/.test(threw), 'an unknown sound kind fails the build');
threw = ''; try { snd('<p>open'); } catch (e) { threw = e.message; }
ok(/closes <p>/.test(threw), 'an unclosed tag fails the build');
ok(/w-note-path">A &amp; B</.test(snd('<note path="A & B">x</note>')), 'note paths are escaped');
ok(/w-note-path">A &amp; B</.test(snd('<note path="A &amp; B">x</note>')), 'an entity in an attribute is escaped once, not twice');
threw = ''; try { renderChapterBody('<portrait><p>a</p></portrait>\n<moment at="0:01"><div>x</div></moment>', walk); } catch (e) { threw = e.message; }
ok(/line 2/.test(threw), 'errors name the line');
const gt = renderChapterBody('<moment at="0:01"><note path="A" android="B > C">t</note></moment>', walk);
ok(/On Android: B &gt; C/.test(gt.html) && gt.notes[0].android === 'B > C', 'a > inside an attribute value is kept');
threw = ''; try { snd("<note path='A'>t</note>"); } catch (e) { threw = e.message; }
ok(/<note>.*not name="value"/.test(threw), 'a single-quoted attribute is a build error');
threw = ''; try { renderChapterBody('<moment at="0:01"><p>a <b x="y>c</p></moment>', walk); } catch (e) { threw = e.message; }
ok(/unparseable tag/.test(threw), 'a tag with an unbalanced quote is a build error, not raw text');

threw = ''; try { snd('<note path="A" andriod="B">t</note>'); } catch (e) { threw = e.message; }
ok(/<note>.*andriod.*line 1/.test(threw), 'a misspelt attribute fails the build, naming tag, attribute and line');
threw = ''; try { snd('<p class="x">t</p>'); } catch (e) { threw = e.message; }
ok(/<p>.*class/.test(threw), 'an attribute on a bare tag fails the build');
const tags = renderChapterBody('<moment at="0:01"><sound id="temple-bell" kind="bell">h</sound><cross to="priya">c</cross></moment>', walk);
ok(tags.crosses[0] === 'priya' && tags.sounds[0].id === 'temple-bell' && tags.sounds[0].kind === 'bell', 'crosses and sounds are returned for validation');

console.log('\n=== sections for the story page ===\n');
{
  const src = '<moment at="0:07"><p>One two three.</p><note path="During a walk → Record" screen="active">Pinned.</note><p>Four.</p></moment>';
  const r = renderChapterBody(src, { slug: 't' });
  ok(r.sections.length === 1 && r.sections[0].kind === 'moment' && r.sections[0].at === '0:07', 'one moment section with its clock');
  ok(r.sections[0].blocks.map((b) => b.kind).join(',') === 'p,note,p', 'blocks in order');
  ok(r.sections[0].blocks[1].screen === 'active' && r.sections[0].blocks[0].screen === null, 'a note carries its screen');
  ok(r.sections[0].blocks[0].words === 3 && r.sections[0].blocks[1].words === 0, 'words count prose only');
  ok(r.html.includes('<aside class="w-note"'), 'the old html output is unchanged');
}

console.log(`\npassed: ${passed}\nfailed: ${failed}`);
if (failures.length) { console.log('\nfailures:'); failures.forEach((f) => console.log('  - ' + f)); }
process.exit(failed ? 1 : 0);
