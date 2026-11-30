# Writer report: Chapter Seven, Priya

**Status:** draft v1 written; schema `[]`, renderer clean. Not built, not committed.

## Choices

- **The thing she carries is the notebook.** Priya has kept a nightly journal
  since she was twelve, and the twentieth notebook stops on 11 June, the day
  before Meera. That earns the Journaling prompt at Home: it is "the only kind of
  writing she had a thumb for". The heron in the notebook's last line comes back
  at the 0:09 turnaround and nobody comments on it.
- **Names:** Priya Raman, 31, chemistry teacher; Meera, six weeks (born 12 June,
  Lakeview, two weeks early); Sam, her husband, a delivery driver out of Oak Park
  Heights; a sister in Edina who sent the stroller.
- **Twenty minutes, made literal.** The stroller keeps Meera asleep while it
  moves, and after the five o'clock feed there are about twenty minutes before
  she's hungry again.
- **Cost:** Meera wakes as Priya gets one shoe on, and Priya nearly takes it off
  again (Sam says "Go"). She has to turn back at 0:09 when her legs want more.
  The second recording breaks off when Meera starts. From 0:18 Meera is crying,
  and Priya pushes an empty stroller one-handed with the baby on her shoulder.
  "Twenty minutes was not enough." The screen still says *every step is enough*,
  and the prose never argues the point either way.
- **Route:** out and back on the Lowell Park riverwalk, starting at the Nelson
  Street end. It goes north past the lift bridge to the north end of the park,
  then back. About 1.3 km, 20:50 of active time. The whisper sits at route point
  17 (45.0570, -92.8041), "the first bench just upriver of the lift bridge". That
  is the spot Daniel must pass within 42 m of.
- **Whisper clip:** `stillness-3`, "You are an animal on the earth" (6 s). The
  real placement is random, so I picked the clip I thought would land best for
  Daniel at 2am. The other options are `stillness-1` "Be still" and
  `stillness-2` "Breathe". Priya hears nothing. She skips the preview so the
  sound won't wake the baby, which also explains why she never learns which clip
  was placed.
- **Weather:** overcast, 17°C / 63°F, humid. That gives the real greeting "Soft
  light on the path" and the summary line "Overcast, 63°F".
- I wrote `[REPLY]` as a token and did not write the reply line. `reply.md` is
  the placeholder.
- **Word counts:** about 365 words of portrait and 1,010 of walk. The renderer
  counts 1,375 including the moments.

## Assigned features and where they happen

| Feature | Line |
|---|---|
| mode-wander | 0:00: "She opened Pilgrim and pressed Wander. It asked for an intention and she skipped it… *every step is enough*." Note: Path → Wander |
| weather | 0:00: "*Soft light on the path.*" (greeting). Home: "*Overcast, 63°F*" |
| voice-record | 0:04 (245 s, 20 s, to Meera, naming things) and 0:15 (905 s, 30 s, cut off). Note: Walk screen → Record |
| whisper-place | 0:12: Options → Traces → Leave a Whisper → Stillness → 1 month → Leave Whisper (735 s, 30 days) |
| auto-transcribe | Home: both recordings "already turned into text"; she switched it on last week at a 3am feed because she would never have two hands afterwards. Note quotes "Convert recordings to text after each walk." |
| widget | Before: the home screen reads *Presence, step by step.* |
| ai-prompt-style | Home: Generate AI Prompts → Journaling, "Structure raw thoughts into a journal entry", copied into Claude |
| crossing → daniel | `<cross to="daniel">` after the whisper, plus `crossings[0]` in walk.json |

## What I was unsure of in the app facts

1. **The widget mantra.** The brief suggested "Slow is a speed.", but the iOS
   widget picks its phrase by day of year (`ordinality % 10`). On 24 July 2026
   (day 205) that gives "Presence, step by step.", so that is what I used.
   "Slow is a speed." shows on 22 July and 1 August. Android uses
   `(dayOfYear-1) % 10`, which gives "Breathe with your feet." that day. On
   Android the Glance widget also shows the latest walk once there is one, so the
   note carries an Android variant. To use "Slow is a speed." instead, either
   move the date or have her read the widget on another day.
2. **Whisper durations:** iOS shows "1 day / 1 week / 1 month" (with 日/週/月
   kanji) and defaults to 1 week. Android shows "1 day / 7 days / 1 month", so
   the note has an `android=` variant. The privacy line "Your location is shared
   anonymously…" is on both. Only iOS adds "A random message from this category
   will be placed."
3. **Traces needs a connection.** On iOS the Traces section is hidden when the
   phone is offline (`isConnected`). I assumed she has signal on the riverfront.
4. **Weather greeting.** It is from iOS `ActiveWalkView` and on Android at
   parity. It shows for about 3.5 s at the start. I called the note's path
   "Starting a walk" because there is no menu path for it.
5. **Local geography.** I used Lowell Park, the lift bridge, the levee path, a
   pavilion and the Nelson Street lot. The coordinates are approximate, and the
   exact bench and the pavilion's position are composite. Someone should check
   them against a map before Daniel's chapter fixes the spot.
6. **Auto-transcribe on iOS** downloads a model the first time. I left that out.

## v2 changes (after panel v1)

1. **Sam's timeline.** Sam now leaves at a quarter past six. His alarm goes
   at about 5:45. He is gone by the time she gets home at about 6:30.
2. **Feed and sleep logic.** "Twenty minutes" is now the stroller-sleep window
   ("for twenty minutes or so, never much more… After that she woke whether it
   moved or not"), and Priya has timed it. The two-hour pieces are the feed
   cycle, so the two no longer conflict. Meera wakes as Priya gets one shoe on,
   and Sam says "She'll go off in the car." She falls asleep on the drive, about
   6:01, stirs at the levee seams, and wakes properly at 0:15–0:18. I also gave
   "By the time Priya had one shoe on, she was awake again" a clear subject.
3. **Timer and data.** These already agreed. Under the schema, active time is
   walk + talk + meditate = 1,200 + 50 + 0 = 1,250 s = 20:50, and the iOS timer
   counts the whole walk, including the time spent recording. Nothing changed.
4. **Whisper.** I cut "She didn't want to leave her own…". The prose now says
   she chooses a feeling and the app leaves "a few seconds of a recorded voice,
   picked at random from that feeling". I checked both apps (read-only):
   - The options row is "Leave a Whisper" and the commit button is "Leave
     Whisper" (iOS `WhisperPlacementSheet.swift`; Android `whisper_sheet_commit`).
   - A per-row preview play button exists on both (iOS `play.circle` with
     "Preview a … whisper"; Android `onPreviewToggle`). It plays a random clip of
     that energy.
   - She never picks a clip.
5. **Cuts.** I cut the kindest-thing verdict, the no-children line, "the whole
   length of them", the "by herself" muddle, the sewn-there simile, "strong
   views", "hot and furious…" (now "red in the face"), and the repeated "Twenty
   minutes was all Priya had". "Nineteen years of notebooks." now stands alone.
   Of the two closing lines I kept only "She would have put a full stop."
6. **Glosses added:**
   - Wander, "the walk with no set route"
   - "The phone greeted the weather with a line over the map"
   - "the app only lets you leave one after seven minutes of walking"
   - "Claude, an AI chat"
   - Journaling, "which turns what you said on a walk into a journal entry. It
     was the only kind of writing she had a thumb for."
7. **Labels.**
   - iOS: Record/Stop (`WalkStatsSheet.swift:560`) and End (`:531`).
   - Android: the record control is a `Mic` icon with no text label in
     strings.xml, so the Record note now has `android="the record button is a
     microphone icon"`. Android's End is `walk_action_finish_short` "End", the
     same as iOS.
   - I added one note on End ("There is no pause."). It is not a feature id, so
     it adds no `features` entry.
8. **Rhythm.** I varied the run of "She X." openings, kept one triplet (burp,
   sock, legs), and recast the feed list as "each one starting and ending with a
   feed".
9. **Ending.** She opens the twentieth notebook to the half page, puts a full
   stop after the heron, and writes the date underneath. The new "She would have
   put a full stop" line sets this up.
10. **Geography.** These points match what I know:
    - Lowell Park runs along the St. Croix on both sides of the lift bridge,
      which lands at the foot of Chestnut Street.
    - The levee walk lies between Water Street and the river.
    - Wisconsin is across the water to the east.
    - A route from the Nelson Street (south) end running north is consistent.

    I removed the "pavilion", because I couldn't place it with confidence; the
    beat is now "halfway back to the lot". I changed "Below the lift bridge" to
    "Just short of the lift bridge". The 0:04 recording maps to route point 6,
    just south of the bridge. The bench "just upriver of the lift bridge" is at
    point 17 (45.0570, -92.8041), about 80 m north of the bridge. The bench
    itself is composite.

**Words:** about 348 of portrait and 1,017 of walk; the renderer counts 1,368
with 8 notes. walk.json is unchanged.
