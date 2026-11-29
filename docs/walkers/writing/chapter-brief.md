# Brief for a chapter writer

You are writing one chapter of *Twelve Walkers*, a book of twelve composite
walkers on pilgrimapp.org, the website of Pilgrim, a walking app. Each chapter
follows one person through one walk. The app appears only where that person's
life would reach for it.

## Read first, in this order

1. `docs/walkers/writing/VOICE.md`: how sentences sound. This is binding.
2. `docs/walkers/writing/STYLE.md`: what a chapter must do. This is binding,
   including the chapter structure and the pre-publication checklist.
3. `docs/walkers/writing/AUDIENCE.md`: who reads it.
4. **The worked example, signed off by the user.** Match its quality and
   restraint, not its plot.
   - `walkers/_src/john/chapter.html` and `walkers/_src/john/walk.json`
   - `docs/walkers/writing/drafts/john/panel-v1.md`, which lists the
     mistakes the panel caught in John's first draft. Don't repeat them.
5. App facts:
   - `docs/superpowers/specs/2026-11-29-twelve-walkers-design.md`, section
     *Facts this design rests on*
   - `docs/walkers/feature-inventory.md`, for exact UI strings, iOS and
     Android
   Never invent a feature, button label or behaviour. If you're unsure whether
   something exists, leave it out.
6. `docs/walkers/calendar.md` (your date) and `docs/walkers/places.md` (your
   place).

## Hard rules the panel enforced on John

- **The walk must cost something.** At least one beat of resistance, failure
  or something banal. A walk that goes perfectly reads as an ad.
- **Credit the person, never the app.** No sentence admires the app. No "the
  app knew" or "he hadn't known the app could".
- **Never name a feeling the scene has already shown.** No closing a
  paragraph on a moral. No hedges ("seemed", "exactly", "almost as if").
- **A non-user must understand each app moment from the prose alone.** Give
  one plain sentence the first time the app enters the walk, saying what it
  will do for this person. Never rely on the margin note for meaning.
- **Earn the prompt ritual at Home through the life,** as Kate earned it for
  John. Leave the literal token `[REPLY]` where one line from the AI's reply
  will go. The controller fills it in later from Claude's real reply. The
  character half-agrees or disagrees with it. Never write that line yourself.
- **Give someone in the life a name in the portrait before using it.**
- **Paragraphs of 2–4 sentences** in the portrait. Avoid the "the way…"
  simile tic: one per chapter at most.
- **The heavy chapters (Ben, Walter, and anything near illness)** contain no
  irony. Choose ordinary detail over spectacle.

## What you produce, all under `walkers/_src/<slug>/` and `docs/walkers/writing/drafts/<slug>/`

1. `drafts/<slug>/outline.md`: a character sheet, then the walk as clock
   sections with the margin notes planned, then the data the outline commits to.
2. `drafts/<slug>/draft-v1.md`: the prose, in Markdown, with `> **Note:**`
   lines. About 350–450 words of portrait and 1,000–1,300 of walk.
3. `walkers/_src/<slug>/walk.json`: valid against
   `scripts/walkers/walk-schema.mjs` and consistent with the prose. Every
   recording, meditation, whisper, waypoint and stone in the story appears
   here at the same clock time, and nothing appears here that the story
   lacks.
   - Your `features` list must include every feature id assigned to you
     below, and each of them must genuinely happen in the prose.
   - Use the `route` to make a believable route at the place. Start from a park,
     path or corner, never a doorstep. Use 20–40 points rounded to 4 decimals,
     with distance and duration plausible for the pace. A loop needs no
     `endLandmark`; otherwise give one.
   - `recordings[].text` is what the walker actually says aloud. It feeds the
     AI prompt, so make it sound spoken.
   - Copy the structure of `walkers/_src/john/walk.json` for every field.
4. `walkers/_src/<slug>/chapter.html`: the prose in the source format. Read
   `scripts/walkers/chapter.mjs` for the allowed tags:
   - `<portrait>`, `<moment at="Before|M:SS|Home">`, `<p>`, `<em>`, `<q>`
   - `<note path="…" android="…">` (use `android=` only where the platforms
     differ, according to the inventory)
   - `<cross to="slug">`
   - `<sound id kind>`, which must also be listed in `walk.sounds`
   For whisper clip ids, see `https://cdn.pilgrimapp.org/audio/whisper/manifest.json`.
   A whisper is a RANDOM clip of the chosen energy, never the walker's own
   voice.
5. `walkers/_src/<slug>/reply.md`: the single line `[placeholder] reply.` The
   controller replaces it.

## Validate before you report (do not run the full build, and do not commit)

```bash
node --input-type=module -e "
import {readFileSync} from 'fs';
import {validateWalk} from './scripts/walkers/walk-schema.mjs';
import {renderChapterBody} from './scripts/walkers/chapter.mjs';
const w=JSON.parse(readFileSync('walkers/_src/SLUG/walk.json'));
console.log('schema:', validateWalk(w));
const b=renderChapterBody(readFileSync('walkers/_src/SLUG/chapter.html','utf8'), w);
console.log('words:', b.words, 'notes:', b.notes.length);"
```

Both must run cleanly: the schema returns `[]`, and the renderer must not
throw. Several writers work at once, so never run `scripts/walkers/build.mjs`
and never commit. The controller builds and commits.

## Your report

Write `drafts/<slug>/writer-report.md`. It covers:
- your choices
- each assigned feature and the line where it happens
- anything you were unsure of in the app facts

Reply with only: the status, the files written, the word count, and your doubts.
