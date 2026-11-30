# Writer report: Sarah, Chapter Three

**Status:** draft v1 written and validated (schema `[]`, renderer clean). For panel review and sign-off. Not built, not committed.

**Words:** 1,402 rendered (portrait 379, walk 1,023). 8 margin notes.

## Choices

- **The stuck thing is concrete.** Fourteen versions of chapter four in a folder, all starting at the landing. Chapter four is Lena walking onto the St. Croix as the ice goes out, so the real ice going out on the walk is her book's ice. The walk mostly happens around the river, not on it.
- **The movement is small.** The chapter moves from the shore to the kitchen door: Marit sees the open back door before she sees Lena. That gives her one sentence and a place to start, not the chapter. Recording 3 ends "I don't know what Lena says to her." Nell's question at the end gets "Sort of."
- **Cost, three times:** the search at Before finds nothing (the February line was said to the wind); recording 2 is ruined by a retriever and a polite "Morning!"; the Pioneer Park overlook is white and nothing comes. There's also a banal print on her knee from the dog.
- **The prompt ritual is earned by Joanne Pruitt** (writing group): "let it be wrong… annoyed moves faster than stuck." Sarah's reaction to `[REPLY]` is "It wasn't Lena. It might be Marit." That half-agrees whatever the line turns out to be.
- **Thought Threads is the quiet turn.** She expected *ice* and didn't expect *door*, which she had said on three walks without meaning to. That credits her own mouth, not the app.
- **Route** was redrawn as a tighter, more defensible loop: Lowell Park, the riverwalk north past the lift bridge (pedestrian-only since 2020, so there are no trucks on it), up to Pioneer Park on North Hill, down to Main Street, south along the riverfront and back. 2.4 km in 45 min, slow because she keeps stopping. The old placeholder ran 4.2 km up onto the bluff west of town; I couldn't vouch for its line. `place` lat/lon are kept from places.md.
- **The date moved** to 2026-03-15 per the calendar. Sunrise (about 7:22 CDT) falls invisibly at 0:42.
- **Dropped from the placeholder:** the `Inspired` waypoint, `mark: extraordinary` and `seal-reveal`. None of them is assigned, and none happens in the story.
- **One "the way…" simile** ("the way other children asked if it was raining"), within the brief's limit.

## Features and where they happen

| Feature | Line |
|---|---|
| mode-wander | Before: "On the start screen she chose Wander, which meant no route and nowhere she had to get to." |
| intention | Before: "She typed three words and pressed Set. *not the shore*" |
| recordings-search | Before: "She opened her recordings and typed *hands*. Two came up." (note: Settings → Voice → Recordings → "Search transcriptions") |
| voice-record | 0:07: "She tapped Record before she could think better of it." (also 0:15, 0:31) |
| transcription-on-device | Home: "there was a button that said Transcribe, and she pressed it, and her words came up as text while the phone lay on the table." Note: not uploaded. |
| dynamic-voice | Home: "Her own voice came out even and close, clearer than the river behind it." Note: Settings → Voice → Dynamic Voice. |
| thought-threads | Home: "a short list of words she kept saying on her walks. *Ice* she expected. The other was *door*…" Note: Settings → Voice → Thought Threads. |
| ai-prompt-style | Home: "She found Generate AI Prompts and chose Creative. *Transform thoughts into poetry or metaphor.*" |
| weather | Home: "The prompt began with her morning. Fog, Stillwater…" The weather is also in the prompt note and `walk.weather`. |

## Unsure in the app facts

1. **threadsDossier is simplified.** The real `ThreadsDossierFormatter.dossier()` (pilgrim-ios b76e640) always opens with a per-recording marker line for each current recording ("Recording 1: N words — small sample, raw counts only: …"), and may add a modal-lean line. I left these out, per the instruction to keep it plain, and kept only the "**Threads across recent walks:**" block, in the real line format (`'door' — 3 walks in the last 30 days`). The counts 4 and 3 are invented. The prose supports "door, three walks in the last month"; the 4 for *ice* rests only on "most mornings". Set it to null, or drop the *ice* line, if this is too loose.
2. **Dynamic Voice on Android.** No toggle was found in strings.xml (the inventory says iOS only). Android does have an "Enhanced" recording label, so some enhancement may exist there. The note says "no Dynamic Voice switch was found on Android".
3. **Dynamic Voice wording.** The code (VoiceEnhancer) runs EQ, a compressor and a limiter after recording. I wrote "evens out and clarifies your voice" and did not claim noise removal.
4. **Transcription is manual.** Auto-transcribe defaults to off, so she taps the summary's "Transcribe" button (`WalkSummaryRecordingsSection`). The search at Before assumes her earlier recordings were transcribed the same way.
5. **The Record label on Android.** iOS shows "Record"/"Stop" (WalkStatsSheet). Android has no label in strings.xml, so the android variant says "the record button on the walk screen".
6. **The intention question** "what purpose guided this walk" paraphrases the string the placeholder and John's chapter used. I didn't re-verify it.
7. **`[REPLY]` punctuation.** It is written `One line said <em>[REPLY]</em> It wasn't Lena.` with no full stop after the token, on the assumption that the lifted line carries its own. Add a period if it doesn't.
8. **Places I didn't verify on a map:** the public stairs (unnamed on purpose), Pioneer Park's view "into Wisconsin", ice-out by mid-March (from the calendar), and the cardinal singing in March (likely).

## v2 changes (after the panel on v1)

Validation: schema `[]`, renderer clean. 1,445 words (portrait 363, walk 1,082), 8 notes. Prose in `draft-v2.md`.

1. **The door arrives only at Home.** Neither spoken line uses it now. At 0:07 Lena is "out there, on the ice", and Marit "just… knows. How does she know." At 0:31 the line ends on "The kitchen's cold and Lena's coat is gone off the hook." At Home, Thought Threads names *door* as quiet this walk, present in three recent walks. She searches *door* and finds three things, none of them about the book: Dave and the cat, a storm door on Myrtle Street, Nell's "leave it open a crack". She rereads "The kitchen's cold" from the bluff transcript, and then types the sentence. `recordings[].text` matches, and "door" no longer appears in any recording.
2. **threadsDossier now matches.** *ice* stays an active thread (it is spoken today). *door* moves to the app's real "**Quiet this walk:**" block, in the `quietLines` format: `Notably quiet this walk: 'door' — present in 3 of the walker's recent walks.` The search at Home shows three hits, so the 3 is backed by the prose. The 4 for *ice* is still invented.
3. **"Never once said it on purpose" is cut.** It is replaced by "None of it was about the book."
4. **"It hadn't started at the landing"** now reads "For the first time in a year, the chapter had begun somewhere other than the landing."
5. **Transcription is explained.** Before: she transcribes by hand after the walks she wants to keep, so February's recordings were already text. Home: "The text was what the prompt would be built from."
6. **Garbled lines fixed:** "kept what she said" and "In the walk summary, under her three recordings, was a button that said Transcribe."
7. **Dynamic Voice now has a life reason.** She plays the ruined recording in case the rest of the sentence is audible under the river noise. Her voice comes back even and plain, and there is no rest of the sentence. The Android variant and "clearer than the river behind it" are cut.
8. **Creative string checked.** pilgrim-ios `PromptStyle.swift:39` has "Transform thoughts into poetry or metaphor", which matches.
9. **Cuts:**
   - the "said it to the wind" line (now "ten seconds of wind")
   - "because she wasn't ready"
   - "or the start of it"
   - "and there was nothing to see"
   - "Nothing came."
   - the "and then about nothing" tail
10. **Joanne and the tic.** The "the way other children asked" tic is gone. Joanne's theory is now in her own quoted speech.
11. **Triplet broken.** The river is now "a hiss, and then a long scrape…"
12. **Durations:** recording lengths are 14, 21 and 25 s. talk is 60, walk 2640, active still 2700.

**Open point:** the first Home paragraph runs to five sentences. The 2–4 rule is the portrait's, but trim it if the panel wants.
