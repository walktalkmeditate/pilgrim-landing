# Writer report: Elijah, Chapter Eleven

**Status:** draft v1 written and validated (schema `[]`, renderer clean). For panel review and sign-off. Not built, not committed.

**Words:** 1,443 rendered (portrait 367, walk about 1,076). 8 margin notes.

## Choices

- **He's a man walking, not a brave one.** No sentence admires him or the walk. The stroke is one line ("at the counter, reaching for a box on the high shelf. He remembered the box."). The weeks after are "the spring", and the chapter says nothing more about them. No therapy words, no recovery claims, no medical advice.
- **The cost, every beat the brief asked for:**
  - the left foot (he says "lift", the toe catches on a lip a finger high, two quick steps)
  - the bench he has to use ("He hadn't planned to")
  - the hill he doesn't do: Pilot Butte, eleven years of Saturday mornings, not since March, and the 26 ft he climbs today. He doesn't set the two numbers side by side.
  - tiredness (his hips at Galveston, his legs by the footbridge, the stop halfway up the slope)
  - Naomi's worry (the 6pm call, "How far did you get?", the airport, the text he doesn't answer)
  - also banal stuff: goose droppings, a man feeding the geese.
- **The movement:** at the start he answers Naomi with the weather. At Home he answers "How far?" with the walk itself, with no message. Her question gets a true answer without his having to say it.
- **The prompt ritual is earned through Naomi** ("You don't have to tell me everything. Tell that.") and through the portrait's "Everyone told him he was lucky." He picks Gratitude to see if the phone says it too. The real prompt text ("this body that walks", from `WalkPromptVoices.swift`) nearly stops him. His response to `[REPLY]`: "Some of that he could agree with. The hill he had done himself." It credits the person and half-agrees whatever the line turns out to be.
- **Route:** real OSM geometry, pulled with Overpass. It starts at the Riverside Boulevard edge of Drake Park, goes down to the paved Mirror Pond path, west past the Drake Park footbridge (to Pageant Park), then along the paving-stone path to the Galveston Avenue end, and back the same way. That is 1,032 m each way, about 2.06 km in all, over 55 minutes with about 6 minutes on the bench: slow. The paved and paving-stone surfaces really do meet at the footbridge junction, which is where his toe catches. Elevation is from USGS EPQS: 1105 m at Riverside and about 1097 m at the pond, so the ascent is 8 m (26 ft) and it all comes in the climb back to the car. The route file and scratch are in `drafts/elijah/` (`route.mjs`, `route.json`, `osm.json`, `probe.sh`).
- **Mark: Peaceful** ("the nearest to true"). Transformative would have read as inspiration.
- **Recordings:** two. A seven-second one at the turn, and a thirty-seven-second one on the bench, both addressed to Naomi as "Nay". These are what she hears on the Interactive page.
- **No "the way…" similes, no em dashes, no hedges.** No crossing. `care` is null, because the brief gave no care line for Elijah.
- **Added `voice-record`** to the features, since he records twice (with the same note path as Sarah's).

## Features and where they happen

| Feature | Line |
|---|---|
| mode-wander | Before: "He chose Wander, which asked nothing about where he was going." Note: Path → Wander. |
| voice-record | 0:22: "He took the phone out and tapped Record, which kept what he said at the place he said it." (again at 0:31) |
| elevation | 0:55: "Under the map was a thin line for the rise and fall of the ground. It dropped at the start, ran level along the water, and climbed again at the end. He could put a finger on the place he'd stopped." / "…*1.28 mi* and *26 ft* of elevation. He knew the number for the butte…" |
| milestone | 0:55: "Below it was a small callout. *Your longest walk yet.* It meant since September…" |
| mark-walk | 0:55: "Lower down it asked him to mark this walk. *Transformative. Peaceful. Extraordinary.* He pressed the leaf, Peaceful…" |
| share-interactive | Home: "He opened the walk and pressed Share Journey, and under *Walk with me* he turned on Interactive… He chose one moon and sent her the link with no message." |
| light-reading | Home: "When the share screen closed, a new card sat above the share buttons. *You walked on Samhain. The midpoint between autumn equinox and winter solstice, the old year's end.*" |
| ai-prompt-style | Home: "He found Generate AI Prompts and went down the styles to Gratitude. *Find thanksgiving in observations.*" |
| weather | Before: "Frost was still white in the shade of the pines… Forty-five degrees, dry, no wind to speak of." The prompt note says the prompt carries the weather. `weather` is clear, 7°C. |

## App facts checked in ../pilgrim-ios (read only)

- **Milestone string:** "Your longest walk yet" (`WalkSummaryView.computeMilestone`). It needs earlier walks (`longestPast > 0`) and no meditation on this walk, both true here. **Catch:** if *celestial awareness* is on, the milestone checks the seasonal marker first, and 8 Nov 2026 is Samhain in the app's maths, so the callout would read "You walked on Samhain" instead. The setting defaults to off (`UserPreferences.celestialAwarenessEnabled`, `defaultValue: false`), so Elijah has it off and `celestial` is null.
- **Light reading:** the brief's example ("Your walk began N minutes after sunrise") isn't a real template. The sunrise pool only has "{N} {unit} before sunrise", "The sun rose at {time}, just {N}…" and "You walked into sunrise", and the tier only fires within 30 minutes of sunrise or sunset. At 11:00 that tier is never reached anyway, because `LightReadingGenerator` checks the seasonal marker earlier and fires on it. I ran the app's own Meeus `solarLongitude` with its `julianDayNumber`: at 2026-11-08T19:00Z it gives 226.39°, which is within the 1.5° threshold of 225° (Samhain). So the true reading, which is the fixed template for that marker, is: "You walked on Samhain. The midpoint between autumn equinox and winter solstice, the old year's end." The tiers checked before it (lunar eclipse, supermoon) don't apply: there is no eclipse that day, and the nearest supermoon is 2026-12-24. The meteor-shower check comes after it in any case (the Leonids peak on Nov 17). The card's caption is "— a light reading", and it reveals after Share Journey's sheet is dismissed (`markSharedAndReveal`). It sits above the share card.
- **Other strings:**
  - "Mark this walk", with Transformative (flame), Peaceful (leaf) and Extraordinary (star)
  - "Share Journey", the "Walk with me" section, the "Interactive" toggle, and "1 moon / 1 season / 1 cycle"
  - Gratitude's description, "Find thanksgiving in observations"
  - the prompt line "this body that walks", from the speech variant
  - the summary stat "Elevation" (shown only when ascent > 1 m), and the profile drawn when altitude varies by more than 1 m
  - en-US gives miles and feet (`applyUnitSystem`), so "1.28 mi" and "26 ft" (8 m × 3.28084).

## Doubts

- **Light reading vs the brief:** the brief wanted a sunrise-style sentence. I used the Samhain sentence because it is what the app would really show. Please confirm the controller is happy with it.
- **Android light reading:** the inventory has no Android label, so the note has no `android=` and quotes nothing on Android. I also don't know whether Android uses the same Samhain logic.
- **Elevation profile labels:** the profile's end labels would read about 3599 ft and 3625 ft. I didn't quote them. "26 ft" is the stat row, which I describe as "beside the distance and the steps". In iOS the milestone callout sits between the profile and the stat row, and the prose follows that order.
- **"Share Journey" then "sent her the link":** I didn't name the primary create button in `WalkShareView`, which I didn't verify. After sharing, Copy and Share exist.
- **The prompt note** repeats John's list ("what you said, the weather, the moon"). I checked this one: the moon is always in the prompt metadata (`ContextFormatter.formatMetadata`, "Moon: …"), whatever the celestial setting.
- **Real places:** I kept the dealership unnamed ("a car dealership on Third Street") and the diner unnamed ("on Greenwood"). Nobody has checked whether geese feeding is signed against at Drake Park, so the prose says only "which you weren't supposed to do".

## v2 changes (after the editorial panel)

**Words:** 1,415 rendered, with 8 notes. Schema `[]`, renderer clean. The prose is in `draft-v2.md`, which has no process header.

1. **Cuts:**
   - "He had heard it enough times."
   - the Record gloss ("which kept what he said…"), since the note carries it
   - "He didn't set the two side by side."
   - "which was the nearest to true"
   - "Some of that he could agree with." The sentence "The hill he had done himself." stays.
   - "He didn't know the word. He knew the rest." The paragraph now ends on "He read it twice."
2. **`tomorrow`:** "Turn round where your body says to…" is replaced by "Pick a place to turn round before you start, and say its name out loud when you reach it."
3. **Mark this walk** is now one dry sentence at the end of the milestone paragraph: "Lower down, under *Mark this walk*, he pressed the leaf for Peaceful." Its note sits after the milestone note. The separate mark paragraph is gone.
4. **"One moon"** is defined in the prose: "He chose one moon, about a month…"
5. **Naomi's line** is now quoted speech: "You don't have to tell me everything," she'd said. "Tell it instead. It writes something back."
6. **The elevation profile:** I checked `ElevationProfileView.swift`. It's a plain line over sampled altitudes, labelled only with the lowest and highest values. Nothing on it marks a stop. So "put a finger on the place he'd stopped" moved to the map sentence.
7. **Duplicates removed:**
   - The narrated goose-feeder is cut. The recording's version stays, and `walk.json` is unchanged.
   - "Fine," is now "Elijah nodded.", so the only "I'm fine" is the one in the recording.
8. **Small wording fixes:**
   - "Eight months on, he walked." is now "…he walked to the mailbox at the end of the street most days."
   - "was two things" is now "were two things".
9. **American spellings and the people:**
   - leash, pants and labeled.
   - Carol gets one detail: her birthday cards "always had a horse on the front."
   - Added at Home: "He hadn't answered the text from the pond either." (That text arrives at 0:14, which is 11:14am, not noon.)
10. **Notes:**
    - The light-reading note adds: "Samhain here is the old calendar's midpoint, worked out from the sun's position, not a fixed date."
    - The inventory says there is no Android "Record" label, so the Android variant now reads "the microphone button on the walk screen". This claims no label, but I haven't verified that the Android button shows a microphone icon.
