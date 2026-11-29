# STYLE.md

What each *Twelve Walkers* chapter must do, contain and prove. The spec is the
authority:
`docs/superpowers/specs/2026-11-29-twelve-walkers-design.md` (*The cast*,
*Crossings*, *Surface 1*). This guide turns that spec into writing standards.
This first version was drafted on 2026-11-29. Items marked *(assumption)* await
the writer's confirmation.

## Writing identity

A book of twelve composite portraits. Each one is a person, then a walk, then
the small ritual after it. The app shows up only where that person's life would
reach for it.

## Audience Context

See `AUDIENCE.md`.

## Reader promise

Each chapter makes three promises to the reader:

1. They meet a believable person and stay with them for one walk.
2. They come away knowing exactly how to take the same walk tomorrow, from the
   margin notes and the "Walk it tomorrow" lines.
3. They are never sold to. The close is a few plain lines and two store links.

## Thematic territory

### Recurring themes

- Walking as the place where a stuck thing moves.
- Ordinary days, real weather, the seasons on one road.
- What a person carries, and what they set down.
- Being with others without being social: whispers, cairns, shared walks.

### Productive tensions

- The private walk against the shared world (crossings between chapters).
- A device in the pocket against attention to the world. The app helps, then
  gets out of the way.

### Outside the territory

- Fitness, metrics as achievement, streaks as pressure.
- Productivity framing ("walk to be more productive").
- Clinical or medical advice of any kind.

## Intellectual posture

The book witnesses. It does not advise. It never claims that walking cures grief,
addiction, insomnia, memory loss or a stroke.

## Evidence and provenance

Every app fact must match `docs/walkers/feature-inventory.md` and the spec's
*Facts*. Never show any of these:

- pausing
- circles or groups
- an in-app haiku feature
- standalone meditation
- Apple Watch, HealthKit, Siri or iCloud
- the podcast
- intention suggestion chips

Two app facts that are easy to get wrong:

- A whisper is a random pre-recorded clip from an energy, never the walker's
  own voice.
- Whispers unlock at 7 minutes and stones at 12.

Margin-note paths quote the app's strings verbatim, with an Android variant
wherever the platforms differ. The walk data (`walk.json`) must agree with the
prose: every recording, meditation, whisper, waypoint and cairn in the story
appears in the data at the same clock time, and nothing appears in the data that
the story doesn't contain. Crossings obey the app's rules: a whisper lasts at
most a month and is heard within 42 m, and cairns are permanent.

## Structural principles

### Primary structure: portrait, walk by the clock, after

1. **Portrait** (`<portrait>`, about 350–450 words). Who they are before any
   app: work, home, the thing they carry, why they walk. No feature appears
   here.
2. **The walk** (`<moment>` sections, about 1,000–1,400 words in total). The
   first is `Before`, then clock times, then the last is `Home`. Each section
   holds one shift in the walk. Features enter only at the moment they're
   needed. Each gets one margin note placed directly after the paragraph it
   annotates.
3. **The ritual (generated).** It shows the chosen prompt style, its
   ingredients, the full prompt, and an excerpt of the reply. The prose in the
   `Home` section leads into it: the character choosing a style and copying the
   prompt.
4. **What the walk left (generated).** The seal, plus the etegami or shared walk
   if the story uses one.
5. **Walk it tomorrow** (3–4 lines in `walk.json` `tomorrow`). The mode, an
   intention, and the one feature to try. Written in second person.

## Openings

- The first sentence is the `firstLine` field. It is a concrete image or action
  about the person, never the app and never a thesis. It also appears on the
  homepage fan and on `/walkers`, so it must work standing alone.
- Do not open on the weather alone, on a rhetorical question, or on the
  character's name followed by an adjective.

## Development and movement

- Something must move between `Before` and `Home`: a sentence arrives, a
  decision tilts, a grief is held differently. It does not have to be resolved.
- Name each feature at the moment the life needs it, not as a tour. If a
  feature appears only because it's on the list, cut it or find the life reason.
- One crossing note per crossing, at both ends.

## Endings

- The `Home` section ends with the character doing something small and
  concrete, like copying the prompt, sending the link or putting the kettle on.
  It never ends on a moral or a summary.
- The reply excerpt (`reply.md`) is 60–150 words, cut from the real reply.
  Never write or edit the AI's words, except to cut them.

## Recurring moves and formats

- **Margin note:**
  `<note path="Exact → Path" android="…if different">One plain sentence.</note>`
- **Sound:** `<sound id kind>` only where the character actually hears the
  sound, and it must be listed in `walk.sounds`.
- **Crossing:** `<cross to="slug">One line naming the other chapter.</cross>`

## Writing anti-patterns

- **A feature tour.** Five features in one section, or a feature with no life
  reason.
- **Trauma as spectacle.** Detail chosen for shock in the John, Ben and Walter
  chapters. Choose the ordinary detail instead.
- **Inspiration porn**, especially in Elijah's chapter (stroke recovery).
  Elijah is not brave for walking. He is a man walking.
- **App-as-saviour arcs.** "Then she found Pilgrim and everything changed."

## Positive examples

### Chapter Four, John (signed off 2026-11-29)
`walkers/_src/john/chapter.html` and `walk.json`; process record in `drafts/john/` (outline, draft-v1, panel-v1, draft-v2). It demonstrates: portrait without the app; the walk carrying a cost (he nearly turns back, a banal recording, the last of her voice); credit to the person not the app; one margin note per feature at the moment of need; the prompt ritual earned through a person in the life (Kate) and landing on one real line of Claude's reply that he half disagrees with; ending on a small physical act.

## Negative examples

### The feature tour
An invented counter-example: "She set an intention, recorded a voice note,
dropped a waypoint and placed a stone, then generated her AI prompt." It breaks
the rules on the feature tour and on a feature without a life reason.

## Publication readiness

### Pre-publication checklist

For each chapter:
- [ ] The writer has signed off the chapter.
- [ ] `node scripts/walkers/build.mjs` passes, along with the claims,
      coverage, crossings and contrast tests.
- [ ] `cw-voice-check`, `cw-ai-check` and `cw-final-pass` are done.
- [ ] Every app fact matches the inventory. Android variants are present where
      the platforms differ.
- [ ] `walk.json` agrees with the prose: every clock time, recording, whisper
      and stone.
- [ ] The reply is cut from a real run of the chapter's own prompt.
- [ ] The composite line, and the care line where one applies (John, Ben), are
      present.
- [ ] The heavy chapters (John, Ben, Walter) have had a `cw-nemesis` pass for
      exploitation.

## Confirmed lessons

None yet.
