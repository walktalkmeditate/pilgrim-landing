# Daniel, writer's report (draft v1)

**Status:** drafted. Schema `[]`, renderer clean: 1,400 words (portrait about
364, walk about 1,035), 9 notes. Not built, not committed.

## Choices

- **Work:** a court reporter for Washington County. Stillwater is the county
  seat. He writes down everyone's words and is not allowed to speak, so the
  sentences come back at night. That gives the insomnia a physical image (his
  fingers chording on the sheet) without a diagnostic word. The word
  "insomnia" never appears.
- **Person:** Ruth, his wife. Her line ("go and turn over somewhere else") is
  why he walks, and it keeps the walking his own idea, not the app's.
- **Philosophical style is earned** by two years of philosophy at the U. The
  silent-walk Philosophical preamble really does open with Kierkegaard
  (`WalkPromptVoices.swift`, `PhilosophicalVoice`), which pays off the
  Kierkegaard in the basement box.
- **No voice recording.** The brief didn't assign one, and it would have made
  ten features. The walk is silent, so the prompt uses the silent wording.
  "This was a walk into the night, under a new moon" is the real
  `WalkCharacter.note` output for this walk: the hour is 2, and with the app's
  own lunar model the illumination is about 0.007, under the 0.03 threshold.
- **Cost:** the block fails as always, his head keeps "taking down" the river
  through the meditation, the whisper is odd and he slaps a mosquito, and at
  4:40 he is still awake.
- **Route:** a loop from the Pioneer Park corner on the North Hill. It goes once
  round the block (2nd/3rd St), down to the north end of Lowell Park, south on
  the levee path past Priya's bench and the lift bridge, then up Main Street and
  the hill. It is 36 points, 2553 m and 59 m of ascent in 46:40 active (a slow
  amble of about 1.07 m/s while walking).
  First point: 45.0613, -92.8072. Last point: 45.0613, -92.8072. Both are in
  Stillwater, MN.

## Each assigned feature, and where it happens

| Feature | Where in chapter.html |
|---|---|
| mode-wander | 0:00: "He pressed Wander, the walk with no route and nowhere to get to." Note Path → Wander. |
| weather | 0:00: "*A clear day for wandering.* It was ten past two." (the real `.clear` greeting string). Note "Starting a walk". walk.json weather clear 20°C. |
| celestial | 0:00: "a second line came, about which sign the Moon was moving through." Note Settings → Practice → Celestial awareness. |
| constellation | Before: "The screen came up dark blue, with a few stars moving slowly across it." Note Settings → Atmosphere → Appearance → Constellation, "A quiet night sky, with drifting stars." |
| live-activity | 0:12: the lock screen shows the walk's own clock and distance under the time. Note with an Android variant (ongoing notification). |
| whisper-hear | 0:21: "*A whisper lingers nearby…*", then the clip plays by itself. Note Settings → Practice → Auto-play nearby whispers. `<sound id="stillness-3">`, `<cross to="priya">`. |
| meditate-open | 0:24: "In June he had held his thumb on the circle and chosen None… the circle settled and stayed where it was." Note with the "Still focus point, open meditation" string. meditations[0] rhythm none, guide null. |
| soundscape | 0:24: "the crickets came on in the phone, under the crickets in the grass… *♪ Evening Crickets*". Note Settings → Atmosphere → Bells & Soundscapes → Soundscape. `<sound kind="soundscape" id="evening-crickets">`. The CDN file returns HTTP 200 (audio/aac, 1,961,215 bytes), and the manifest displayName is "Evening Crickets". |
| ai-prompt-style | Home: Generate AI Prompts → Philosophical, "Explore deeper meaning and wisdom", pasted into Claude, `[REPLY]`. |

## Unsure, or flagged for the controller

1. **The celestial block is omitted from the prompt.** walk.json `celestial` is
   `null`, as instructed, but the prose shows a celestial greeting. The
   assembled prompt will contain no celestial block. It will still say "under a
   new moon", because that line comes from the lunar phase, not from the
   celestial block.
2. **The Moon's sign is not named, on purpose.** The new moon was 12 Aug 2026,
   about 17:40 UTC, at about 20° Leo. At the walk's start (07:10 UTC) the real
   Moon is about 27–28° tropical Leo. The app's simplified lunar formula
   (`CelestialCalculator.lunarLongitude`) puts it at 150.1°, which is 0.1° into
   **Virgo**: it crossed about 12 minutes before the walk started. The app
   would show "The Moon moves through Virgo" while the sky says Leo, so I named
   neither. Sidereal would give Leo in both. I'm confident of these: there was
   no moon in the sky, it was new the day before, and it rose after the sun.
3. **The greeting would really be the Moon.** `showCelestialGreeting` prefers a
   seasonal marker, then a retrograde planet, then the Moon. I ran the app's
   own formulas: no marker (the sun is at 140.6°, Lughnasadh is at 135° ±1.5),
   and no planet is retrograde in the app's model. The real Saturn is
   retrograde that week, but the app's simplified Saturn says direct. So the
   app shows the Moon line.
4. **Priya's chapter needs one fix.** Her `<cross to="daniel">` says Daniel
   walks past the bench "at ten past two in the morning", and her crossings
   note says "at 2:10am". The walk starts at 2:10. Whispers can only be heard
   after the 7-minute unlock, and the route puts him at the bench at 2:31.
   Suggest "at half past two" in her cross line and "2:31am" in her note. My
   own crossing note says 2:31am.
5. **Which clip plays.** In the iOS code (`ActiveWalkView.handleProximityEvent`),
   the clip auto-played on proximity is a random clip of the whisper's energy,
   not necessarily the one placed. stillness-3 is one valid outcome, so the data
   is consistent. The prose never says it was her clip.
6. **Auto-play needs Sounds on** (`soundsEnabled`, true by default). It also
   fires a haptic, which the prose shows as "his phone trembled".
7. **No bell named.** `meditationStartBellId` is optional, so it may be unset.
   I didn't describe a start bell, only the soundscape coming on.
8. **The constellation note's "deep indigo"** comes from the
   SeasonalColorEngine comment ("starlit indigo"). Cut it if that's too loose.
9. **The weather is invented.** It is plausible for an August night: clear,
   20°C, humid.

## v2 changes (after the panel)

Validation: schema `[]`, renderer clean, 1,408 words, 9 notes. walk.json is
unchanged: no clock times moved, and its crossing note already says 2:31am.

1. **Whisper.** He now knows only how whispers work in general: people leave a
   feeling at a spot, the app gives it a few seconds of somebody's recorded
   voice, and whoever passes later hears it. "He had no way of knowing who had
   stopped here, or when." I dropped the second-person "You choose". The cross
   line now says Priya left "a whisper by the bench".
2. **None.** "Normally the circle swelled and shrank to pace his breathing.
   Weeks ago he held his thumb on it and turned that off, choosing None…"
3. **Celestial.** "It was astrology, about which sign the Moon was moving
   through. He had left that setting on and had no view on it either way." The
   note now says "zodiac sign".
4. **Distance.** In the route data he is back at the corner at 12:40 active,
   and has covered 0.51 mi at 12:00 and about 0.54 mi at 12:40. The line now
   reads "twelve minutes and half a mile".
5. **Bridge.** I dropped the truck on the bridge deck. There is now "A truck
   somewhere far off, on the new bridge downriver". The St. Croix Crossing is
   south of town. The St. Croix is named once (0:13), with "the old lift bridge
   lit across it".
6. **Crickets and clock.** The portrait plants the crickets ("On summer nights
   the crickets came through the window screen in rounds, and he lay and
   counted them"). Before now opens "The clock on Ruth's side said 2:03. He lay
   through one more round of the crickets." "He didn't think much" became "He
   tried not to think on these walks". The "Some nights he kept going" line is
   gone. The sentence is now "The block had not worked once."
7. **App introduction.** Before now says only that the app keeps his route and
   time and has a separate Meditate button. Home has the plain line "It wrote a
   prompt from the walk for him to paste into an AI chat."
8. **Downhill motive.** "If he went in now he would lie there until Ruth's
   alarm, trying to keep still. The river was downhill."
9. **Cuts.**
   - Cut: "couldn't tell which were which", "count as something", "at work on
     the morning", and "deep indigo".
   - The raccoon "didn't stop for him" instead of watching him.
   - One "a little" (his legs) and one "At some point".
   - Month scaffolding is down to "In June" (Ruth) and "In July" (his rule).
     "Since June" became "since then", and the circle's month became "Weeks
     ago".
   - "the usual way" is gone. The bookend pair is "got up the way he had
     learned to" / "the way he had gotten out".
   - Past perfect became simple past in "he spent two years at the U", "He
     picked that look early on" and "he held his thumb on it".
10. **Notes and portrait ending.** The weather and celestial notes now sit
    after separate paragraphs. The portrait ends "One night he searched his
    phone for something to walk with."
