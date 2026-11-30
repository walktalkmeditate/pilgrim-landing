# Twelve Walkers, told as stories: redesign

**Status:** design approved in the visual companion on 2026-11-29. This spec
is awaiting the user's review.
**Supersedes:** sections *Surface 1* and *Surface 2* of
`2026-11-29-twelve-walkers-design.md`. Everything else in that spec still
holds: the cast, the facts, the writing pipeline, SEO, care lines and guards.
**Approved mockups:**
- `docs/walkers/redesign/story-sarah-mockup.html`: the chapter as a scroll
  story. It is self-contained, so open it in a browser.
- `docs/walkers/redesign/index-mockup.html`: the index as a year of plates
  on real streets.
- `docs/walkers/redesign/index-and-close-mockup.html`: the earlier pass. Use
  only its close, which the chapter mockup supersedes.

`story-mockup-generator.mjs`, `index-mockup-generator.mjs` and
`osm2svg-sketch.mjs` are the throwaway
scripts that made the mockups. They are a reference, not code to keep.

## Why

The user's review of the live pages found these problems:
1. The back link doesn't match the rest of the site. `.guide-back` is styled
   only inside `guide.html`, so on the walker pages it renders unstyled.
2. The global `a { border-bottom }` in `css/styles.css` draws a full-width
   underline under block links: the index rows and the sentence links.
3. The index is too plain.
4. The chapters are too much text and not enough picture. They don't show what
   Pilgrim is.
5. The route shows only at the top and disappears once you scroll.
6. The close is weak, and it doesn't use the real store badges.

The goal is a *visual telling* of each walk. You read the story while you
watch it happen: on a real map, in that walk's weather, with the phone in the
walker's pocket doing exactly what the app does.

## Principles

- **The story leads.** All of the chapter's prose stays, every word. The
  visuals carry the time and place, so the prose no longer has to.
- **The phone is accurate.** Every phone screen copies the real iOS app:
  - its layout, the dark palette from the asset catalog, its fonts
    (Cormorant Garamond and Lato, at the sizes in `Constants.Typography`) and
    its strings.
  - Every on-screen string is copied from `pilgrim-ios` and recorded with its
    source file (see *Guards*).
  - Screens with no screenshot reference are checked against the iOS
    Simulator before merge.
  - Never show anything the app doesn't do, including the intention
    suggestion chips (Recent and Suggested) and podcast submission.
- **The map is real.** Each walk is drawn over the real streets, paths and
  water from OpenStreetMap, baked at authoring time. There is no map library,
  no tiles and no runtime fetch.
- **Progressive enhancement.** Without JS, the page is a complete article: the
  prose and notes in order, a static map plate with the whole route, the
  ritual and the close. JS adds the stage, the camera, the phone and the
  bubbles.
- **Quiet.** No autoplay audio. Motion is slow. Under reduced motion,
  everything shows its finished state.
- **Shared assets stay untouched.** No new code goes in `css/styles.css` or
  `js/main.js`, which avoids the shared-asset weight trap.

## Surface 1: the chapter page (`/walkers/<slug>`)

### Layout

A sticky **stage** fills the viewport behind the reading column. The prose
scrolls over it in **cards**.

**Desktop (≥ 820px):**
- The cards sit in the left column (max 430px, left gutter 7vw).
- The phone sits on the right (322×690, scaled to 84% of the viewport
  height).
- The map fills the stage behind both.

**Phone (< 820px):**
- The map fills the screen.
- The cards sit at the top, full width with 16px gutters.
- The phone is scaled to 0.5 at the bottom centre.
- The HUD's meta text is hidden.

### The stage

- **Map.** An SVG drawn from `walkers/_src/<slug>/basemap.json`. It has water,
  major roads, residential roads, footpaths (dashed) and a few hand-placed
  labels (the river, parks, streets named in the prose). The map is tinted by
  the walk's `light`: dawn, day, golden, dusk or night. A small line, "Map
  data © OpenStreetMap contributors", sits in the stage corner. ODbL requires
  it.
- **Route.**
  - Walked portion: drawn up to the current time, in the summary's activity
    colours: moss for walk, rust for talk, dawn for meditate.
  - Ghost route: a faint dotted copy of the whole route, shown only during the
    hero and portrait.
  - Puck: a dawn-coloured dot with a halo at the current position.
- **Events on the map,** each appearing once the time passes it:
  - **Recordings.** A mic pin. While the reader is in that recording's card,
    the pin pulses and a bubble above it reveals the transcript word by word
    as they scroll.
  - **Meditations.** A slow breathing ring.
  - **Whispers and cairns.** The real glyphs from `assets/traces/`.
  - **Waypoints.** A dot with a label.
  - **Photos.** A small framed thumbnail.
  - **Honor walks.** A second light keeps the sharer's pace along their route.
  - **Seek.** The clearings.
- **Weather layer,** taken from `weather.condition` and `light`:
  - fog: drifting blobs that whiten after sunrise
  - snow: sparse falling flakes
  - overcast: a flat veil
  - partly cloudy: slow cloud shadows
  - clear night: stars, plus the moon in its real phase
  - golden: a warm wash

  Each layer is under 2 KB of CSS/JS. Under reduced motion, every layer is
  static.
- **HUD** along the bottom: the clock (`BEFORE`, `m:ss` or `HOME`), a progress
  bar with marks at each event, and a meta line (distance and feet climbed
  during the walk; the totals at home).
- **The letter.** Claude's reply appears on the stage as a paper card, with
  the line the walker half-agrees with underlined. The phone steps aside.

### Time and camera

- Each card has a walk time:
  - Before and the portrait are 0.
  - A clock moment is its clock time.
  - Home is the total duration.
- The current time is interpolated between card centres as you scroll. The
  puck, the walked route, the HUD and the phone's counters move continuously.
- Position along the route at time *t* assumes constant pace along the
  cumulative distance. This is the same assumption the old ink line made.
- **Camera modes:**
  - *overview* (hero, portrait, Home) frames the whole route, offset away from
    the cards and the phone.
  - *start* frames the start point at a wider zoom.
  - *follow* (clock moments) tracks the puck at about 1,500 m width on desktop
    and 900 m on phone.
  - The camera eases toward its target. Under reduced motion it jumps.

### Cards

- The cards are the chapter's prose, chunked:
  - A new card starts at each `<moment>`, and after each `<note>`.
  - A card over about 130 words splits at the next paragraph boundary.
  - The portrait becomes 2–4 cards over the overview map.
- Each card holds its clock label (where one applies), its paragraphs, its
  margin note (path in stone, then the sentence in fog), its sound button, and
  any crossing link.
- The hero card is the chapter number and month, the H1 sentence, the meta
  line (place, date and time, mode, distance, duration, weather, moon), and
  "Scroll to walk with her/him/them ↓", using the walker's pronoun.

### The phone

Each card names the screen the phone shows:
- `<note screen="…">` sets it explicitly.
- Otherwise the card inherits the last screen in the same moment.
- Otherwise the default is: Before → `start`, a clock moment → `active`,
  Home → `summary`.
- The `screen` value comes from the fixed library below, with
  space-separated parameters:
  - `screen="search hands"`
  - `screen="settings voice:dynamic-voice"`

**Live behaviour** comes from the walk data and the current time:
- **Active walk.**
  - The timer, distance, steps and ascent all count.
  - Walk and Talk accumulate.
  - Record becomes Stop during the recording cards.
  - Meditate time counts during meditations.
  - The mini-map follows the puck.
  - The status-bar clock is the walk's real local time.
- **Intention.** The intention is typed out as the reader scrolls, with the
  /140 counter.
- **Voice Recordings.** Each Transcribe turns into its text as you scroll.
  "N transcriptions available" counts up.
- **Prompt detail.** The prompt scrolls, Copy becomes "Copied!", and the
  Claude pill is highlighted. No style title sits above the prompt text; the
  user asked for that.

**The screen library.** Each screen is one module in
`scripts/walkers/screens/` and renders static HTML from walk data and
parameters. Each lists its iOS source files:

| id | Shows | iOS source |
|---|---|---|
| `start` | Logo, rotating quote, moon, WANDER · HONOR · SEEK, mode subtitle, button, tab bar | `Scenes/Home…`, `WalkMode.swift` |
| `intent` | Set Your Intention sheet: field, Voice, n/140, Cancel / Set (no Recent or Suggested) | `IntentionSettingView.swift` |
| `honor` | Honor's chooser: shared with you, or walk one of yours again | `Scenes/Honor…` |
| `seek` | "How long do you have?", then the Seek map and its clearings | `Scenes/Seek…` |
| `active` | Walk sheet with the variants recording, meditating, honor companion, seek, kanji | `WalkStatsSheet.swift`, `ActiveWalk…` |
| `options` | Walk options → Traces: Leave a Whisper, Place a Stone (with unlock times) | `Scenes/ActiveWalk/…` |
| `meditate` | Meditation orb, timer, Done; Meditation Options → BREATH RHYTHM | `Scenes/Meditation…` |
| `summary` | Date, Done, route vignette, intention card, elevation, journey quote, duration, stats, weather; variants for insights, mark this walk, reliquary | `WalkSummaryView.swift` |
| `voice` | Voice Recordings with Transcribe, then Generate AI Prompts | `WalkSummaryRecordingsSection.swift` |
| `prompts` | AI Prompts list, six styles plus Create Your Own, one selected | `PromptListView.swift`, `PromptStyle.swift` |
| `custom` | The Create Your Own editor | `CustomPromptEditorView.swift` |
| `detail` | Prompt text, Copy / Share, "Paste in your favorite AI", ChatGPT / Claude | `PromptDetailView.swift` |
| `share` | Share Journey → Walk with me: Interactive, trim start and end, how long it lasts | `Scenes/Share…` |
| `keepsake` | Seal / Etegami ("Share as postcard") | `WalkSummaryView.swift` |
| `search` | Recordings, with "Search transcriptions" and matches highlighted | `RecordingsListView.swift` |
| `settings` | Any Settings path: section header, rows, one row highlighted | `Scenes/Settings…` |

- Every `<note path>` in the twelve chapters must resolve to a screen, or be
  explicitly marked `screen="none"`.
- Content a screen shows but the walk data lacks (for example, search
  results) goes in the note as `data-*` attributes or child `<screen-data>`.
  It is written in the chapter source and held to the same claims guard as
  the prose.
- The phone shows iOS. Android differences stay in the note text
  (`android=`), as they do now.

### After the walk

These appear in order, as cards and stage states:
1. **Summary.**
2. **Recordings,** where the story uses them.
3. **AI Prompts.**
4. **The prompt.**
5. **The letter.**
6. **"Read the whole prompt".** A `<details>` holding the full assembled
   prompt and its ingredients list, for readers and search engines.

### The close

The close is a normal-flow section after the stage:
- **The seal,** from `sealSvg(walk).svg`, 220px, captioned "<Name>'s seal,
  pressed from this walk alone."
- **Walk it tomorrow.** A numbered list in Cormorant with dawn numerals.
- **The store badges.** The real `.app-store-badge` and `.google-play-badge`
  markup and look from `index.html`, copied into the walker CSS. They keep
  `data-umami-event` and `placement=walker-<slug>`.
- **Turning the page.** Previous and next as cards, each with that walker's
  ink route, month and sentence, plus "All twelve walkers".
- **The composite line,** then the care line where the chapter has one.
- **OSM attribution.**

### Back link and underlines

- **Back link.** A `.walkers-back` rule, copied from guide's `.guide-back`
  (fixed, 0.75rem Lato, fog colour, stone on hover), goes into a small
  `css/walkers-base.css` that both walker pages load.
  - Chapters: "← Twelve Walkers".
  - Index: "← pilgrimapp.org".
- **Underlines.** `walkers-base.css` sets `border-bottom: 0` on links within
  `body.walkers`. Hover is shown by colour, never by an underline across a
  block.

### Theme

- A story page is one dark design whatever the site theme is, like a film. The
  stage needs a dark ground for the map and phone.
- The `light` tint changes the map and the accent.
- This reverses the old spec's "both themes" rule for the walker pages only.
  The contrast tests run on the dark palettes.

## Surface 2: the contents page (`/walkers`)

This follows the approved mockup, `docs/walkers/redesign/index-mockup.html`.

- **Cover.** "TWELVE WALKERS" in small caps, then the H1 "A year of walks, one
  person at a time." Beside it, in italic: "Twelve people, one year. What each
  one carried, and how they walked with it." Under that, in small type: "Every
  line below is a real route, on its real streets."
- **The year.** Twelve plates in month order. The grid is 4 columns, then 3
  below 1080px, 2 below 780px, and 1 below 480px. Each plate is a card on a
  ground tinted by the walk's light (night is darkest, golden is warmest). It
  holds:
  - **The map.** The walker's route over a faint crop of their own basemap:
    water, rivers, roads and dashed footpaths, framed 4:3 with the route
    centred. The route is in the month's tint, with a soft glow and a start
    dot.
  - **The text.** The month in small caps, then the sentence (the link). Then
    the first line, in italic and clamped to 3 lines. Then a quiet detail
    line: place · local start time · distance.
- **Plate states.**
  - **This month:** a soft radial light and a warm hairline border, plus
    "· this month" after the month. No pulse, no dot.
  - **Read:** the walker's real seal sits at the top right, and the route is
    drawn at full strength.
  - **Unread:** the route is slightly dimmer.
  - **Hover and focus:** the plate lifts 4px, the border takes the month's
    tint, and the route redraws over 2.4s. This is CSS only, and off under
    reduced motion.
  - There are no underlines.
- **What's dropped.** The spine and the earned crossing threads go. Crossings
  live in the chapters.
- **Foot.** The composite note on the left, and the real badges on the right
  with `placement=walkers-index`. Then "Map data © OpenStreetMap
  contributors".
- **Plate crops.** These come from the same `basemap.json`, re-projected to
  the plate, clipped to the plate box, and simplified at 0.6px. The basemap
  fetch must cover the plate's 4:3 frame, not only the route's bounds; the
  mockup's plates show empty margins where it didn't. Long routes (Tomás)
  keep only major roads, rivers and water, so the plate stays legible.
- **Weight.** The mockup's inline maps weigh 2 MB. That's unacceptable. The
  build clips and simplifies to a budget of **≤ 160 KB for the whole index
  HTML**, which the page-weight test pins.

## Build

- **Basemaps.** `scripts/walkers/basemap.mjs <slug>` fetches the data, at
  authoring time only.
  - It queries Overpass for highways and water around the route's bounds plus
    a margin. The margin scales with the route's extent. It tries mirrors in
    order (`maps.mail.ru`, `overpass-api.de`, `overpass.kumi.systems`) with
    backoff, and sends a generic User-Agent.
  - It projects the data to metres around the route centroid and simplifies
    it (RDP, 1.5 m for roads and 3 m for water). Water multipolygon rings are
    assembled from their outer members.
  - It writes `walkers/_src/<slug>/basemap.json` (`{major, res, foot, water,
    labels}`), which is committed.
  - Budget: ≤ 60 KB per chapter.
- **The walkers build** reads `basemap.json`. It never touches the network.
  `--check` stays offline and deterministic.
- **Data in the page.** The build embeds the walk's story data as
  `<script type="application/json" id="walk-data">`: projected route, alts,
  events, durations, recordings text, screen parameters per card.
- **New code:**
  - `js/walkers-story-core.js` (UMD, node-tested). It holds the pure functions:
    - time from scroll, given the card centres
    - position and ascent at time *t*
    - talk and meditate accumulation
    - camera target per mode
    - clock and number formatting
  - `js/walkers-story.js` holds the DOM work.
  - `css/walkers-story.css` holds the story styles.
- **Performance.**
  - The animation loop runs only while the stage is on screen and the tab is
    visible (IntersectionObserver plus `visibilitychange`).
  - Card positions are measured on resize and load, never every frame.
  - The map is one `<use>`d group, shared with the phone's mini-map and the
    summary vignette.

## Accessibility

- The stage, map and phone are `aria-hidden`. Everything they show is also in
  the text: the prose, the notes and the transcripts.
- Cards are in document order as `<section>`s with their clock heading.
  Notes are `<aside>`s.
- **Reduced motion:**
  - The camera jumps instead of easing.
  - The weather is static.
  - The bubbles show their full text.
  - Typing effects show the finished text.
- **Without JS:** the stage shows a server-rendered static plate (basemap,
  whole route, every event pin). The cards flow as an ordinary article.
- Every audio button keeps its named label and its stop control.

## SEO

- The full prose, the notes, the prompt (in `<details>`) and the reply are in
  the HTML as text.
- The title, description, JSON-LD and OG card are unchanged.

## Analytics (Umami)

These stay as they are:
- `walker-chapter-end`, which now fires when the close is reached
- `walker-whisper-play`
- the store placements

No new events.

## Guards (node tests, in the repo's existing style)

All tests assert on **emitted output**, not on intermediate values. This is
the lesson from the night instrument.
- **`walkers-story.test.js`.** For every chapter's built page:
  - the stage SVG holds the basemap, and its route has the walk's point count
  - the pin count equals recordings + meditations + whispers + cairns +
    waypoints + photos
  - every card has a screen id from the library
  - the embedded JSON parses and matches `walk.json`
  - the OSM attribution is present
- **`walkers-screens.test.js`.**
  - Every quoted UI string a screen emits is listed in
    `docs/walkers/redesign/ui-strings.json`, with its iOS file.
  - When `../pilgrim-ios` exists, every entry is found in that file. When it
    doesn't exist, the test skips with a message.
  - The intention screen never emits "Recent" or "Suggested".
- **`walkers-story-core.test.js`.**
  - Time interpolation, position at t = 0 and t = total, talk accumulation at
    the edges of a recording, camera framing contains the whole route.
  - Clocks never show NaN, which is the old seal-tooltip bug.
- **Existing guards still apply:** claims, coverage, crossings, store
  placement, contrast (dark palettes per light), and page weight.
  - The walker baselines are raised once, deliberately. The PR states the real
    cost per page.
  - No shared-page baseline moves.

## Stages

1. **Engine and Sarah (pilot).**
   - Basemap script and Sarah's basemap.
   - Story core and tests.
   - Stage, cards, phone with the screens Sarah needs (`start`, `search`,
     `intent`, `active`, `summary`, `voice`, `prompts`, `detail`).
   - The close, the back link and the underline fixes.
   - **Review:** the user reviews Sarah in the browser before the other
     eleven are built.
2. **Screen library.** The remaining screens, each checked against the
   Simulator or a screenshot. `ui-strings.json` and its test.
3. **All twelve chapters.**
   - Fetch the basemaps.
   - Add `screen=` annotations and any `<screen-data>`.
   - Build the weather layers (snow, night sky, clouds, golden, overcast) and
     the event glyphs (meditation ring, whisper, cairn, waypoint, photo,
     honor light, seek clearings).
4. **The index** as a year of plates.
5. **Polish.**
   - Mobile pass.
   - A performance trace on a mid-range phone.
   - Reduced-motion and no-JS passes.
   - Page-weight baselines.
   - The user's iPhone and Safari pass.

## Out of scope

- An Android phone frame. Android differences stay in the notes.
- Real photos in the photo pins beyond what `walk.json` already carries.
- Any change to the homepage fan, which stays as merged.
- Any change to the chapter prose. Only `screen=` and `<screen-data>`
  annotations are added.
