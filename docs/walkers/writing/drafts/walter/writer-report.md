# Writer report: Walter, Chapter Twelve

**Status:** draft v1 written and validated (schema `[]`, renderer clean). Ready for the panel (including the `cw-nemesis` exploitation pass the spec requires for Walter) and the user's sign-off. Not built, not committed.

**Words:** 1,541 rendered (portrait 353, walk 1,188). 12 margin notes.

**Files:** `walkers/_src/walter/{chapter.html, walk.json, reply.md}`; `docs/walkers/writing/drafts/walter/{outline.md, draft-v1.md, writer-report.md}`; route scratch `drafts/walter/{build-route.py, route.json, osm-cycleway.json, osm-northbeach.json}`.

## Choices

- **He is a person first.** Walter Brisson, 81, ran the Ford parts counter on Shelburne Road for thirty-one years. He is dry and exact, and he makes the jokes himself ("In this hat?", "a hell of a name for a road"). He writes the grocery list in Paul's WHAT I'D WANT TO REMEMBER notebook on purpose. No diagnosis is named; the March appointment is one that "neither of them described afterwards."
- **Jeanne, handled lightly.** She died seven winters ago. Her glasses are in the drawer by the phone, and she said the solstice line every year at supper. That is all of her.
- **Paul, 52**, works on the city water mains and lives in Winooski. He is patient "as he was patient with a cracked main." He hits his limit on the phone at the beach ("I can't do this every…"), hangs up, and calls back to say sorry. At Home he doesn't tell his father the street name. He hands over the search instead, so Walter finds it himself.
- **The cost, four times:** Walter asks twice whether he walked yesterday. Below the cemetery he forgets why he came out. At the beach crossing he can't bring up the road's name and can't tell which way the path goes. The early dark sets Paul's deadline, the bluff trees have gone black, and the lamps are on when he gets back.
- **The street is real.** The path's crossing at North Beach is signed *Seahorse Street*. OSM history shows the road was *Institute Road* until a 2026 edit. So Walter's not-knowing is part his and part the world's. Paul's "They renamed it" is true, and Walter still loses the path for a moment.
- **Solstice timing.** The walk runs 2:30 to 3:44:40pm. Sunset is about 4:13. The exact instant, 3:50, falls after End, as the two of them walk up College Street ("Walter was telling him about the gull"). The moon is computed as Waxing Gibbous at 94%, so it is up in the east over the town on the way back.
- **Prompt ritual earned through the life.** In April, after a week of Paul reading him his transcripts at supper, Walter wanted it "short and plain." They wrote the style together and gave it the notebook's title. The instruction is in Walter's words. His reaction to `[REPLY]` is "Some of that," which half-agrees with whatever the line turns out to be.
- **The ending is a small physical act by Walter.** Under *oranges* he writes *Seahorse St.* and *ice early*.
- **Route.** I built it from real OSM Burlington Greenway geometry: Waterfront Park north past the Moran site and Texaco Beach to the North Beach / Seahorse Street crossing, then back the same way. That is 31 points and 4,161 m, flat at about 33 m. It is a loop in effect (an out-and-back), so it has no endLandmark. The moving pace is about 1 m/s with stops, which is plausible at 81. `place` lat/lon are kept from places.md.
- **Care line: none.** The spec gives care lines only to John and Ben.
- **Two literal uses of "the way" ("all the way from the park"); no "the way…" simile.** Em dashes appear only inside a verbatim Android string.

## Features and where they happen

| id | Where |
|---|---|
| mode-wander | Before: "Paul started a walk, the kind called Wander" + note `Path → Wander` |
| intention-voice | Before: "Walter pressed Voice and spoke to it…" + note `Set Your Intention → Voice`; it comes back at 0:27, under the timer (note `Walk screen`) |
| voice-record | 0:09 (ice/gull), 0:39 (Institute Road), 1:01 (moon); note `During a walk → Record` at 0:09 |
| journal-scroll | Before: Journal scroll, tap yesterday's dot (2.6 miles, 1 h 14 min) + note `Journal → Pilgrim Log` |
| turning-kanji | 0:00: Walter taps the faint characters; card "Winter Solstice" / "The longest night. From here, light returns." + note |
| weather | 0:00: the weather line fades; note quotes "Walking under shifting skies" (partlyCloudy) |
| recordings-search | Home: Settings → Voice → Recordings, "Search transcriptions"; he types *road* and finds the 0:39 recording |
| ai-prompt-custom | Home: the April style "What I'd want to remember"; note `Walk summary → Generate AI Prompts → Create Your Own` |
| privacy | Home: "There was no account, nothing to sign into…"; note quotes the Welcome screen "No accounts. Your recordings stay private and on your device." |
| view-journey | Home: "View My Journey opened his father's walks on a map…" + note |
| export | Home: "He pressed Export My Data, then Export, and sent the file to his own phone." + note |

## App facts checked (pilgrim-ios, read-only)

- `TurningRitualCard.swift` and `SeasonalMarker+Turnings.swift`: the card shows the kanji 冬至, the name "Winter Solstice" (`AstrologyModels.swift`), and the phrase "The longest night. From here, light returns." (`LS.turningWinterSolsticePhrase`). **"Today the sun stands still" is not on the card.** It is the home-scroll (Journal) banner (`LS.turningSolsticeBanner`), so the chapter puts it in the Journal at Before, not on the card. On Android the card phrase is "The longest night — quiet, patient seed." and the banner has a full stop. Both differences are in `android=` attributes.
- Watermark: `ActiveWalkView.swift`, 18pt at 0.18 opacity, tappable only while the walk is active.
- Intention: `IntentionSettingView.swift` has "Set Your Intention", "Voice", "Transcribing...", "Set", and a 140-character limit. `IntentionVoiceRecorder.maxDuration` is 30 s and transcribes with the on-device TranscriptionService. `WalkStatsSheet.swift` shows the intention under the timer, or "every step is enough".
- Journal: the tab is "Journal" and the title "Pilgrim Log" (`HomeView.swift`). The dot card in `InkScrollView.swift` shows date, distance, duration, pace and "View details".
- Recordings: Settings → Voice card → "Recordings" → `.searchable(prompt: "Search transcriptions")`.
- Data: Settings → Data card → "Export & Import" → "Export My Data" (opens the "Export Walks" confirmation sheet, then "Export", then the share sheet), "View My Journey" (titled "My Journey"). Footers: ".pilgrim archive with all your walks, transcriptions, and settings"; "View renders your walks at view.pilgrimapp.org… Your walk data is not uploaded". Audio is excluded from the data export ("Export Recordings"). The Android strings match (`settings_data_export_import`, `data_action_export`, `data_action_journey`).
- Weather greeting: partlyCloudy gives "Walking under shifting skies" on both platforms.
- Custom styles: "Create Your Own" in `PromptListView.swift`; the editor has Title / Icon / Instruction; at most 3.

## Doubts

1. **The brief's card string.** The brief says the card reads "Today the sun stands still". The code says that is the Journal banner, and the card reads "Winter Solstice" / "The longest night. From here, light returns." I followed the code. Please confirm.
2. **What View My Journey shows.** I only claim "opened his father's walks on a map, more than two hundred of them." I didn't verify whether the in-app viewer opens on the overlay of all walks or on a walk list. The pilgrim-viewer README lists both.
3. **Seahorse Street.** The rename from Institute Road rests on OSM's name history (renamed in an Aug 2026 edit). I didn't confirm it against a city source.
4. **The Android intention voice limit.** "Up to thirty seconds" is checked on iOS only.
5. **Place details.** I didn't check on the ground that the "old Moran plant" still stands as a landmark, that there is a railing at the Beach House, or that shore ice by Dec 21 is likely. They are plausible but unverified. The ice is framed as "early" in Walter's own words.
6. **recentWalks is empty**, though Walter walks daily, so the real prompt would probably carry recent-walk snippets. I kept it empty so that nothing appears in the data that the story lacks.

## v2 changes (after the editorial panel)

The schema returns `[]` and the renderer is clean. Words: 1,592 rendered, with 10 notes. The prose is saved as `draft-v2.md`.

1. **Seahorse Street is gone everywhere.** Walter loses the road's name himself, at the beach entrance. Paul says: "Institute Road, Dad. You've driven it a hundred times." Recording 2 (2,340 s, now 11 s) says: "Institute Road. The road down to North Beach is Institute Road. Paul says I've driven it a hundred times." At Home the search for *road* finds it, and the notebook line is *Institute Rd.* Durations are now walk 4,444 s and talk 36 s; the total is unchanged.
2. **Export dignity.** Before he exports, Paul says: "I'm going to make a copy of all this. In case the phone ends up in the lake." Walter answers: "Go on."
3. **Weather beat and note cut, and `weather` dropped from features.** The `weather` data field stays, because the prompt uses it. The privacy paragraph is folded into the View My Journey paragraph: "It opened there on the phone and sent nothing anywhere. There was no account, and there never had been." The single note quotes the Welcome string.
4. **"Keys in the freezer" is replaced.** Now he gets halfway through a part number at the sink, and the rest isn't there. He stands with his hands in the water until it goes cold.
5. **The cracked-main simile and "The walk was the one thing that stayed put." are cut.** The paragraph now opens: "One thing at a time, and the same thing again if it needed it."
6. **The route line is set up in Before.** Paul shows him the map, and the Wander note now says the route draws itself behind you. At 0:35 Walter turns by the lake first, and only after a while sees his dot on the line from the park.
7. **Why Paul leaves him.** Paul offered to come; Walter said it was his walk, and Paul had a site meeting anyway.
8. **The style is named on the page,** *What I'd want to remember*. The prompt is "Walter's own words from the walk set out as a request". The export has its spoken reason (item 2).
9. **Checked against the code:**
   - Android Record button: `WalkStatsSheet.kt` `MicActionButton` is labelled "Talk" (`walk_chip_talk`) and shows "REC" while recording. The note's `android=` now says so.
   - View My Journey: Android `data_action_journey` reads "View My Journey", the same as iOS, so the note has no `android=`.
   - The 30-second spoken-intention limit is on both platforms: iOS `IntentionVoiceRecorder.maxDuration = 30`, and Android `IntentionVoice.kt` `INTENTION_VOICE_MAX_SECONDS = 30`.
10. **Small fixes:**
    - Jeanne's line is named: "Every year, at supper. 'Now it gets lighter.'"
    - The hat line is now plainly his joke: "Must have. I've only got the one hat."
    - Only one rule-slogan is left, "If you want to keep it, say it." The intention beat now reads "Walter knew this part."
    - "the phone lived in the coat on the hook" is cut.

The `[REPLY]` token is unchanged. Doubts 1, 2, 5 and 6 above still apply. Doubts 3 (Seahorse Street) and 4 (Android 30 s) are resolved.
