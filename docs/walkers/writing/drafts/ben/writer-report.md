# Writer report: Chapter Two, Ben

**Status:** draft v1 written and validated (schema `[]`, renderer clean). 1,413 words (portrait 360, walk about 1,053), 7 margin notes, 1 crossing, 1 sound. Not built, not committed. Crossings test passes (rosa is still in `pending/`, so the pair isn't loaded by the test; checked by hand: Rosa's cairn point and Ben's cairn point are the same coordinate, 0.0 m).

## Choices

- **Work:** furnace repair tech (Oak Park Heights company). February is his hardest month, which gives cold hands, ordinary days and job details that carry feeling without naming it: the inducer bearing heard from the street, the hand on the boulder "the way he checked a duct for heat" (the chapter's one "the way"), relighting pilot lights as the reason for the flame mark.
- **Person:** his older sister **Maureen**, a dental hygienist in Lake Elmo. His last drink was at her Thanksgiving table (27 Nov 2025); she drove him to intake the next morning (Fri 28 Nov, which makes 26 Feb exactly ninety days). She calls every night at 9:15 and never asks.
- **Earning the ritual:** at intake a counselor had him write to himself in ninety days. The first line, *Ben, I don't know what to tell you*, sits on his fridge. Tonight he writes the reply as his own prompt style, *Letter to day one*, created at Home through Create Your Own. The instruction is in his voice, plain, "like a work order", and refuses slogans and congratulations.
- **The bar** is unnamed: "the bar on Main Street with the Grain Belt sign". No real business is named or implied.
- **The cost:** passing the bar's window (his stool empty under someone's coat), wanting to go home at the top of the steps when the quick way home is past the window, sixteen degrees and a hurting face, a courage clip that "sounded stupid in the snow", and the long way home to keep the sign a block away.
- **The whisper's life reason:** he leaves it at the exact spot where he nearly turned back, for the next person standing there at this hour. He previews a Courage clip (*You already know the answer*, `courage-3`); the placed clip is random (`courage-1` in the data), and the prose says "the app would choose its own clip anyway".
- **Added feature:** `voice-record`. One 20-second recording ("That's the report.") gives the custom prompt something spoken to work from; it has its own note.
- **No irony, no slogans, no spectacle.** No program language anywhere. The relapse risk is shown only by the window and the route he picks.
- **Route:** 37-point loop from the corner of Chestnut and Main by the lift bridge, north on Main past the bar, up the steps to Pioneer Park, then Rosa's own route points north along the bluff to the boulder (route index 19 = 45.0712, -92.8083, exactly her cairn point), back one street west, down Second Street and along Chestnut. 3.67 km in 46 min. Scratch generators: `docs/walkers/writing/drafts/ben/route.mjs`, `make-walk.mjs`.

## Assigned features: where each happens

| id | Moment | Line |
|---|---|---|
| mode-wander | Before | "Then he opened Pilgrim, chose Wander and pressed Start." + note `Path → Wander` |
| weather | 0:00 | "The phone printed *Snow on the path* and let it fade." + "It was sixteen degrees." (condition `snow`, -9 °C) |
| whisper-place | 0:09 | "He pressed the small play button beside it to hear one first… he left the duration on a week and pressed Leave Whisper." + note `Options → Traces → Leave a Whisper` |
| cairn-add | 0:23 | "the phone trembled once in his coat… *Add your stone to this cairn*. He pressed Place Stone. There were two now." + note + `<cross to="rosa">`; walk.json `cairn {at:1457, action:"added"}` at route index 19, 0.0 m from Rosa's point |
| voice-record (added) | 0:33 | "he took the phone out and pressed Record." |
| mark-walk | Home | "Under it were the words *Mark this walk*… He chose Transformative, for the small flame drawn above it." walk.json `mark: "transformative"` |
| ai-prompt-custom | Home | "Under the six styles he pressed Create Your Own. It asked for a title, and he typed *Letter to day one*." + note; walk.json `prompt.custom` |

## Facts checked in pilgrim-ios

- `WhisperPlacementSheet.swift`: title "Leave a Whisper", "Choose an energy", per-row preview play button that plays a **random** clip of that energy, default duration `.sevenDays`, button "Leave Whisper", placement picks `randomElement()`.
- `StonePlacementSheet.swift`: near a cairn the sheet shows the becoming-tier glyph, the stone count ("1 stone") and "Add your stone to this cairn"; button "Place Stone".
- `WalkOptionsSheet.swift`: Traces section with "Leave a Whisper" (Unlocks at 7 min) and "Place a Stone" (Unlocks at 12 min).
- `FaviconSelectorView.swift` / `WalkFavicon.swift`: "Mark this walk"; Transformative = `flame.fill`, Peaceful = leaf, Extraordinary = star; tapping the selected one clears it.
- `PromptListView.swift` / `CustomPromptEditorView.swift`: "Create Your Own" row, title + icon + instruction, max 3 styles.
- `ActiveWalkView.swift`: snow greeting is "Snow on the path".

## Doubts

1. **Steps up the bluff.** I wrote "the steps up the bluff" from Main Street to Pioneer Park. I believe public stairs exist there but did not verify on the ground. The route points from Main to the park are approximate.
2. **The bar's location.** "Three blocks up Main" from Chestnut is a guess at plausible downtown geography, not a real bar.
3. **Custom style appearing right after Save.** I assume a newly saved custom style shows its generated prompt in the list straight away (`customPrompts` regenerates). Not traced in code.
4. **The Create Your Own note** says nothing about Android beyond the inventory ("none found" difference). The Android editor's field labels were not checked, so the note avoids quoting "Title"/"Instruction" as UI strings.
5. **"He relit pilot lights for a living"** is a warm job reason for picking the flame, not a joke, but a nemesis pass should confirm it doesn't read as wry in a heavy chapter.
6. **Haptic distance:** the tremble happens at route index 18, about 100 m from the cairn (inside 108 m). The test only checks the 42 m crossing at index 19.
7. **Intake on the day after Thanksgiving** is plausible for an outpatient program but not checked against any real Woodbury provider (none is named).

## v2 changes (after the editorial panel)

Validation: schema `[]`, renderer clean. 1,345 words (portrait 345, walk about 1,000), 7 notes, 1 crossing, 1 sound. `[REPLY]` left as the token. Care line unchanged. The route, cairn (index 19, 0.0 m from Rosa's point), whisper and recording are unchanged. First and last route points are both 45.0563, -92.8058.

1. **Flame mark.** Cut "He relit pilot lights for a living." The flame now has its own beat: "Above the first was a small flame." / "His fingertips were still white from the cold. He chose the flame."
2. **Fridge.** Cut "a fridge with nothing in it but food". The line is now "There was a couch there, and the rest of the game on television."
3. **Walk-saves-the-hour credit removed.**
   - The portrait now reads: "In the first week of December he started going out at half past nine with his boots on. He had walked most nights since…"
   - Before now reads: "The app drew his walk as a line on a map and kept the minutes."
   - Cut "He used it for one plain reason."
4. **Cut** "Nobody he met knew what day it was." The new second sentence is "He ate supper standing at the counter." Cut "the worst of it"; "half past nine" stays.
5. **Cut** "a breath he had been holding since the door" and "He couldn't have said why." The whisper is now left "for the next person out at this hour."
6. **"the way he checked a duct for heat"** became "The granite was colder than the air." The chapter now has no "the way…" simile.
7. **Recording riff** is now one sentence of his impression: "In the snow it sounded stupid, like someone talking from a warm room." It makes no claim about how the clips were made. Also cut "None of them were words he used."
8. **Feeling.** The prose uses "feeling" throughout. The note says "Choose a feeling (the app calls them energies)… so it may not be the one you previewed." The prose adds "The clip it left might not be the one he had heard."
9. **Home** now has one plain sentence: "It would write a prompt from the walk for him to paste into an AI chat."
10. **walk.json.**
    - seoTitle is now "Ninety days sober: Ben walks a winter night in Stillwater".
    - The description no longer has "with Pilgrim's Wander mode".
    - **Rosa check.** 2026-01-18 to 2026-02-26 is 39 days. Rosa's walk starts at 7:50am, the sun "had just cleared the Wisconsin bluffs" at her 0:00, and her stone goes down at 0:21 (about 8:11am). So the cross line now says "just after sunrise", not "at sunrise".

Remaining doubt: the portrait is 345 words, just under the 350–450 target.
