# Writer report: Amara (chapter 9)

Status: draft v1 written, schema `[]`, renderer clean (1,564 words, 11 notes).
Nothing built, nothing committed.

## Choices

- **The life.** Amara Hale, 33, stormwater engineer for the City of Asheville,
  offered a green-stormwater program job at Seattle Public Utilities. Partner
  Jonah, a potter in the River Arts District whose studio flooded in Helene and
  whose kiln took a year to rebuild. He says "I'd come" too fast and then
  refuses to be the reason. The stakes are what going costs him, which she
  can see and he won't say.
- **The job makes the walk.** Both clearings land on Reed Creek, which she
  inspected after the flood. The "unknowns" are known to her ("She had
  inspected both of them"). That is the main cost: the clearings don't answer.
  Other costs: she pictured real fog and got a hot bright day; the first
  clearing falls across the river on the rail line and she has to release it
  (Seek Anew + the "Never trespass" line); she stands still and feels nothing;
  the clouds kill the golden hour; she runs over her hour; the equinox card
  says "Light is fading. The harvest," not "balance"; at 8:05 it's just rain
  and noodles.
- **No decision.** Something does move: the first side is a rehearsed closing
  argument, the second runs longer and comes out of order. The prose doesn't
  say what that means. She ends by putting the letter in a drawer and then back
  on the fridge.
- **Prompt ritual earned through Jonah**, who asks Claude about glaze
  chemistry and argues with it. She picks Philosophical because she doesn't
  want a verdict. The reaction to `[REPLY]` ("Half of it was right. She
  couldn't tell which half.") works whatever line is pasted in.
- **Thomas Wolfe** (buried in Riverside Cemetery, author of *You Can't Go Home
  Again*) gets one line. She has never read him and doesn't go and look. It's
  dry, and it's only a hint. Cut it if it reads as winking.
- **Real data:** weather from the Open-Meteo archive for 22 Sep 2026 (5pm
  25.4 °C, 40% cloud, then 94% at 6pm, drizzle at 8pm). Streets, greenways
  and the river come from OSM. The clearing geometry is checked against
  `SeekChainGenerator`.
- **Route:** first point 35.6028, -82.5682 (Riverside Cemetery Drive, Montford
  Hills, Asheville). Last point 35.6138, -82.5536 (Glenns Creek Greenway /
  Weaver Park, Asheville). Both reverse-geocoded with Nominatim.
  4,629 m in 70 min. endLandmark "Weaver Park, Asheville".

## Assigned features and where they happen

| Feature | Line |
|---|---|
| mode-seek | Before: "She had never tried Seek. In Seek you don't choose where to go…" + note `Path → Seek` |
| seek-clearings | Before: "How long do you have?" → 1 hour + the safety caption. 0:00: fog patch, crescent, ping and tap. 0:13: Seek Anew releases the unreachable one. 0:38: first clearing, still, soft pulse, bowl. 1:05: second clearing, "The seeking is complete". Summary: *The Seeking* / *Two unknowns found* |
| intention | Before: "In Seek you can't leave it empty… *Should I go?*" + note |
| voice-record | 0:09 (for going), 0:42 (for staying), 1:05 ("It's quarter past six. I still don't know.") |
| turning-kanji | Before: home banner *Today, day equals night*. 0:05: faint 秋分 above the stats, tapped, card *Autumn Equinox* / *Light is fading. The harvest.* |
| ai-prompt-style | Home: Generate AI Prompts → Philosophical, *Explore deeper meaning and wisdom* |
| weather | 0:00: seventy-seven degrees, *Seeking under shifting skies* (the Seek greeting for partlyCloudy) + note. 0:55: clouds come over |

## App facts checked in ../pilgrim-ios (and pilgrim-android strings)

- `seek.duration.title` "How long do you have?", `seek.duration.1hour` "1 hour",
  `seek.begin` "Begin", `seek.safety.caption` (shown only on the first seek:
  `seekShowsSafetyCaption = !seekSafetyShown`). The duration sheet comes
  before the intention sheet (SeekSetupFlowModifier).
- One or two clearings for 60 minutes (`clearingCountBand`). Unrevealed
  clearings are never drawn, so the count stays hidden (SeekFogModel). Ping
  interval goes from 60 s far to 10 s near (≤100 m), with haptics on the same
  curve. The crescent is the "wisp" on the puck's rim. On arrival: arrival
  haptic, then a breath-in haptic when stillness begins. Reveal after 45–90 s
  of stillness, with a bowl (`playBowl`). There is a 240 s grace reveal I
  didn't use.
- Seek Anew: Options → Seek section → "Seek Anew". It regenerates from the
  current position with one immediate ping and one haptic. When complete it is
  disabled, with the subtitle "The seeking is complete".
- Summary: "The Seeking", "Two unknowns found", "The way was shaped by your
  intention and the moment you set out — %@." I quoted it without the time.
- Seed: `SeekSeed` hashes the intention, the moment and the GPS fix, plus OS
  entropy. That's why the note says "help seed".
- The Seek weather greeting is `SeekVoice.greeting`; partlyCloudy gives
  "Seeking under shifting skies". The same strings are on Android.
- Arrivals write "First clearing" / "Second clearing" waypoints, and the iOS
  prompt includes all waypoints, so I put both in `waypoints` at the arrival
  times.

## Doubts

1. **"Today, day equals night" is not on the ritual card.** It's the home
   screen banner (`turning.equinox.banner`, shown with the kanji at the top of
   the home scroll; Android adds a full stop). The card tapped from the walk
   screen shows the kanji, "Autumn Equinox" and the phrase. The phrase is
   "Light is fading. The harvest." on iOS and "Balance again — the harvest
   returns." on Android, which is noted with `android=`. The brief's wording
   would have put the wrong string on the card, so I placed it on the home
   screen instead.
2. **Equinox fog tint and gateway line left out.** On a turning day the fog
   turns claret and the gateway reads "The year leans toward dusk. Seek while
   it turns." But only with Celestial awareness on, which would also put
   celestial data in the prompt, and `celestial` is null here. Easy to add if
   wanted (celestial + seasonalMarker in walk.json).
3. **Light "golden" vs the app.** The app's "Found in the golden hour" needs a
   sun elevation under 8°, which is after about 6:43pm here. Both arrivals
   (5:48 and 6:15pm) would read "Found in broad daylight", so I didn't quote
   that caption. The prose also has the clouds kill the golden hour. The
   assigned `light: "golden"` stays as given.
4. **The reveal whisper.** After a non-final reveal the app may also play a
   random downloaded whisper clip. I left it out (it's not a trace whisper,
   and a first-time seeker may have none downloaded).
5. **The released clearing isn't in walk.json.** The app keeps no record of a
   released clearing, so there is nothing to put there.
6. **Invented civic detail.** The storm drain she "wrote up" and the bank
   "shored with rock" on Reed Creek are composite details. Reed Creek running
   through both the greenway and Weaver Park is from OSM, so "walking upstream"
   is inferred from that.
7. Portrait ~390 words, walk ~1,175. Eleven notes is more than John's eight.
   If a cut is needed, the `Walk summary → The Seeking` note or the weather
   note can go.

## v2 changes (editorial panel)

Schema `[]`, renderer clean: 1,404 words, 10 notes. Prose saved as `draft-v2.md`.

1. "Clearings" is now named where the app first hides them, at Before: "a place or two … called clearings, under grey fog on the map".
2. The Thomas Wolfe nod is cut.
3. The triple repetition is gone. Cut: the portrait's "job she would have drawn at twenty-five" sentence (the age line stays) and "The rest was the salt water…". The phrase now lives only in her recording.
4. Cut: "She had been rehearsing it for a month.", "A seek only goes one way.", the cousin simile line, and the two "verdict from a machine / bigger than Seattle" sentences.
5. Standing still is set up first. "…the fog was gone. The app wanted her still now." Then "So she stood still, and the phone gave one soft pulse."
6. The ending now reads "put it back under the trout."
7. walk.json `light` is now "day". The 0:55 section is one clouds paragraph, with Reed Creek folded in and "walking upstream" dropped. Cut: "She knew that culvert too."
8. The `Walk summary → The Seeking` note is dropped. The seeding note now reads "Required for Seek. It helps seed where the clearings fall."
9. The first kanji mention is now "a small Japanese character". Cut: "with help from people who had lost their own".
10. No real employer is named for the fictional offer. The offer is from "the city's utilities department in Seattle", and she works for "the city".
11. The `[REPLY]` token is still in place. The sentence after it is now "Jonah said, “Huh,” and went back to his noodles." Cut: "Half of it was right. She couldn't tell which half."

Earlier sections of this report still mention Seattle Public Utilities, the Wolfe line and the golden-hour doubt. v2 supersedes them.
