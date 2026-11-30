# Writer report: Chapter Six, Maya

**Status:** draft v1 written and validated (schema `[]`, renderer clean). Not built, not committed.
**Words:** 1,419 by the renderer (portrait about 350, walk about 1,070), 8 margin notes, 1 sound.

## Files

- `walkers/_src/maya/chapter.html`
- `walkers/_src/maya/walk.json`
- `walkers/_src/maya/reply.md` (placeholder)
- `docs/walkers/writing/drafts/maya/outline.md`
- `docs/walkers/writing/drafts/maya/draft-v1.md` (generated from chapter.html, so the two match)
- `docs/walkers/writing/drafts/maya/writer-report.md`

## Choices

- **The ritual is "giving report".** Denise's handoff rule ("Give report, then go home") is set up in the portrait, along with "Nobody took report from her." On the beach wall Maya gives report on bed nine to no one and hands him on. At Home the prompt becomes her report on herself. This mirrors Kate earning the ritual for John, without copying it.
- **The costs:**
  - She quits the first meditation at 2:15, irritated by the guide's questions after a night of asking forty people questions.
  - She thinks about deleting a fourth app.
  - A bike bell sounds like a bed alarm.
  - She loses count twice in the walking session.
  - "Return gently." "Sure."
  - At Home, one of the three meditations was "two minutes of arguing with a phone".
- **The credit goes to her.** She learns the count, pockets the phone and walks it. She turns Breeze back on to test it. The handing over of bed nine is her own nurse's habit, not something the app does.
- **A silent walk.** She records nothing (voice-record was not assigned, and after twelve hours of talking she has nothing to say). The Reflective prompt uses its silent-walk wording and carries the three meditation sessions and the weather. There's no intention either, to avoid a feature tour.
- **Medical detail stays ordinary:** monitors, troponin, a pulse check, chest pain with labs pending. Care line: null (not a heavy chapter).
- The "the way" simile is used once ("the way she started compressions again"). There are no em dashes in the prose.

## Assigned features and where each happens

| Feature | Line |
|---|---|
| mode-wander | Before: "She chose Wander and pressed Start." + note Path → Wander |
| meditate | 0:07: "pressed Meditate. The screen went over to a single circle and a timer that started at zero." + note (Android: "Begin meditation"). Also 0:19 and 0:31. |
| breath-rhythm | 0:07: "under BREATH RHYTHM she chose Box. In for four, hold for four…" + note (Box, 4-4-4-4, "Four equal phases for focus") |
| voice-guide | Before: Breeze downloaded, tagline quoted + note on Guide Packs. 0:07: "Under VOICE GUIDE she chose Breeze." Voice at about 30 s. 0:19: Off, "Meditate in silence". 0:31: back on. |
| bells | 0:07: the bell plus `<sound kind="bell" id="temple-bell">` + note on Bells & Soundscapes → Meditation. Bell again at 0:19 and 0:31, and the end bell at 0:31. |
| insights | Home: "Meditated 3 times (longest: 6 min 40 sec)" + note |
| ai-prompt-style | Home: Generate AI Prompts → Reflective, "Identify patterns and emotional undercurrents", then `[REPLY]` |
| weather | 0:00: cold wind off a lake still holding winter. Home: "the cold wind off the lake" goes into the prompt. walk.json: partlyCloudy, 17°C, 4.2 m/s. |

## Facts checked against the code

These were checked against pilgrim-ios at b76e640, pilgrim-android at 4ba28c61, and the CDN manifests.

- `temple-bell` exists in `cdn.pilgrimapp.org/audio/manifest.json` (displayName "Temple Bell", type bell). It is also the iOS default meditation start bell (`AppDelegate.swift`). The iOS default end bell is yoga-chime, so the prose leaves the end bell unnamed ("a lighter sound").
- Box: `BreathRhythm(name: "Box", label: "4-4-4-4", description: "Four equal phases for focus")`.
- The meditation screen:
  - A long press on the circle opens "Meditation Options", with the sections "VOICE GUIDE" ("Off" / "Meditate in silence", then the packs) and "BREATH RHYTHM". Android has the same strings and the same long press.
  - It has a timer that counts up, a "Done" button, and closing phrases that include "Return gently".
- Breeze, from the voiceguide manifest:
  - tagline "A gentle questioner who walks beside you"
  - it has 10 meditation prompts
  - meditation scheduling starts at 30 s, which is why "half a minute in".
- Insights string: `"Meditated \(n) times (longest: \(m) min \(s) sec)"`. Android has the same string.
- Settings paths:
  - Settings → Voice → Voice Guide (toggle) → "Guide Packs"
  - Settings → Atmosphere → "Bells & Soundscapes" → Meditation → Start bell / End bell

## Doubts

1. **What Breeze says.** No transcripts of Breeze's meditation prompts were found locally, so the prose paraphrases them ("asked her what she could notice", "asked about what was here"), based on the pack description ("soft, open-ended questions… what's around you and within you"). Please check against the real audio.
2. **The guide during the first session.** In the first session she picks Breeze in Meditation Options partway through, after the session has started. I assumed the guide then starts its prompts about 30 s after it is selected. The code calls `selectGuidePack` mid-session, but I didn't trace exactly when the first prompt plays after a selection made mid-session.
3. **The bells note on Android.** The note path (Atmosphere → Bells & Soundscapes → Meditation) is from iOS. Android has the "Bells & Soundscapes" row and "Start bell"/"End bell", but I didn't confirm that it has a separate Meditation section, so I left out an `android=` on that note.
4. **Walking while meditating.** The spec says she can keep walking. I assumed the walk keeps recording distance during a meditation and that the time is counted as `meditate`. In walk.json the 270 s walking session sits inside `durations.meditate`, while the route still advances.
5. **The route.** The route is hand-plotted. North Avenue Beach and the South Pond boardwalk are real, but the points are approximate, about 3.86 km. The start is refined from places.md's 41.9215, -87.6366 to the Conservatory at 41.9241, -87.6354.
6. **The shared scratchpad.** Another writer overwrote my scratch `route.json` (Camino points). I caught it at validation and rewrote the route inline. Writers working in parallel should not share scratch filenames.

## v2 changes (after the panel)

**Status:** v2 is in `chapter.html`, mirrored in `drafts/maya/draft-v2.md` with no meta line at the top. Validation is clean.

1. **The Home echo of Denise's rule is gone.** The 0:31 handoff carries it alone.
2. **The reaction to the reply.** It is now one sentence and a different act: "She read it once out loud, in her triage voice, to see if it held up." The "half" beat is gone.
3. **Patient privacy.**
   - The report is now "the man in nine, chest pain, labs still out". The age, the daughter, "since two" and "watch his pressure" are cut.
   - "Labs" appears once in the whole chapter. "Troponin" and the other mentions of the lab are gone: the portrait's "Whether the lab had called back" and "labs still weren't back", and 0:07's "his labs".
4. **What the prompt is, in the prose at Home:** "From the summary the app could write a prompt about the walk, for her to paste into an AI chat and see what came back."
5. **Wander and Done.**
   - Wander is glossed where it first appears: "the mode with no route and nowhere to get to".
   - Done is made clear at 0:07: "which would end the breathing and leave the walk running". The note says "Done ends the meditation; the walk keeps recording."
   - "ended the walk" is still separate, at 0:44.
6. **Cuts.** These are gone: "The trouble came after.", "for as long as you liked, and then walk on", and the heron's "going off shift as well".
7. **Recast lines.**
   - The compressions line is now "like compressions after a pulse check".
   - The gull is now "One gull on the sand."
   - "the way" no longer appears.
8. **Bells and the guide's timing.**
   - The end bell is now Yoga Chime. It has a `<sound kind="bell" id="yoga-chime">` at 0:31 and is listed in `walk.json` sounds. The CDN manifest has `yoga-chime`, displayName "Yoga Chime", and it is the iOS default meditation end bell (`AppDelegate.swift:155`). The bells note says "Hers were Temple Bell and Yoga Chime."
   - "Half a minute in" is softened to "After a while".
9. **Verified in ../pilgrim-ios at b76e640:**
   - "Return gently" is at `MeditationView.swift:422`.
   - Box is `"Four equal phases for focus"`, label `"4-4-4-4"`, at `MeditationView.swift:912`.
   - The Insights line is `"Meditated \(n) times (longest: \(m) min \(s) sec)"`, at `ActivityInsightsView.swift:50`. "6 min 40 sec" matches that format.
   - The tagline comes from `Text(pack.tagline)`, fed by the live voice-guide manifest, which reads "A gentle questioner who walks beside you". The unit-test fixture shortens it to "A gentle questioner", but that is only test data.
   - "ten degrees cooler" is now her impression: "the shore felt ten degrees colder than the street".
10. **No meta line.** `draft-v2.md` has none, and `chapter.html` never had one.
