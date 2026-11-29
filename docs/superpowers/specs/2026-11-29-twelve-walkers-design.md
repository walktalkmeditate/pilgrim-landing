# Twelve Walkers

**Date:** 2026-11-29
**Status:** Design approved in conversation, spec awaiting review
**Repo:** `pilgrim-landing` (static site). Facts about the app come from `pilgrim-ios` at about `b76e640` and were checked against code, not the README.

## Summary

Most people who install Pilgrim never find most of it, the AI prompt ritual
above all. A feature list tells them what exists. It doesn't show why they would
want it.

*Twelve Walkers* is a book of twelve chapters on the site. Each chapter is an
intimate portrait of one named person: who they are, what they are carrying, and
one walk told by the clock. The app appears only where that person's life would
reach for it. Margin notes give the exact place in the app for everything the
story touches, so the reader learns how without the story turning into a manual.
Across the twelve chapters every user-facing feature appears, and the characters
cross paths through the app's shared world of whispers and cairns.

The book has three surfaces:

1. **Twelve chapter pages**, `/walkers/<name>`.
2. **A contents page**, `/walkers`.
3. **A new scene in the homepage walk-story.** The ink line splits into twelve
   branches, and a thirteenth path, *and yours*, leads on toward the store links.

Two site-wide changes come with it. Every store link gets an analytics
placement, and each page is built for search.

## Principles

- **Character first, features second.** Each person is written before their
  walk. The features a chapter uses follow from who that person is.
- **Nothing invented about the app.** Every feature shown exists in the app
  today. The seal, the prompt and the whisper audio on each page are real
  outputs and real assets, not illustrations. A test enforces this (see
  *Guards*).
- **Composites, said out loud.** Every chapter and the contents page say:
  *"[Name] is a composite, written from the ways people walk with Pilgrim."*
  No photos of people, and nothing styled as a testimonial.
- **Brand voice.** Quiet, left-aligned and slow. No cards, badges, counters,
  urgency or accordions. The close is a few plain lines and the two store links.
- **Shared-asset discipline.** New code lives only in its own files:
  - `css/walkers.css` and `js/walkers.js` for the chapter and contents pages
  - `js/walkers-scene.js` for the homepage scene

  `css/styles.css` and `js/main.js` are not touched (see the page-weight
  ratchet).

## Facts this design rests on (from pilgrim-ios)

The full checked inventory is in `docs/walkers/feature-inventory.md`, which is
written as part of stage 2. The facts below are the ones that shape the design.

- **Walk controls.** Start, then Meditate / Record / End. **There is no pause.**
- **Modes.** Wander ("walk · talk · meditate"), Honor ("walk in their steps")
  and Seek ("follow the unknown"). An intention is optional for Wander and Honor
  and required for Seek. It can be spoken with "Voice".
- **Meditation** only happens inside a walk: a full-screen breathing circle with
  a timer that counts up.
  - Breath rhythms are Calm, Equal, Relaxing 4-7-8, Box, Coherent and Deep calm,
    plus None, which is open meditation.
  - It can be guided with a voice-guide pack or unguided ("Meditate in
    silence").
  - The walker can sit or keep walking.
  - There are start and end bells.
- **Talk.** Voice notes are pinned to the route and transcribed on the device
  with WhisperKit.
  - Dynamic Voice is a setting, and Auto-transcribe is an option.
  - The Recordings library can be searched.
  - Thought Threads gathers recurring themes from transcripts.
- **AI prompts.** After a walk, "Generate AI Prompts" builds a prompt on the
  device. The app never calls an LLM.
  - There are six styles: Contemplative, Reflective, Creative, Gratitude,
    Philosophical and Journaling. Users can add up to 3 custom styles
    ("Create Your Own").
  - The context includes:
    - transcripts and meditation sessions
    - waypoints and intention
    - weather, moon and celestial data
    - pinned photos, read on the device
    - Thought Threads and snippets from recent walks
  - Silent walks get their own wording.
  - After Copy, the app offers links to ChatGPT and Claude.
- **Whispers.** Unlock at 7 minutes; up to 7 per walk.
  - The walker picks an energy, and the app places a **random pre-recorded clip
    from that energy** at their location. It is not the walker's own voice.
  - A whisper lasts 1 day, 1 week or 1 month.
  - Anyone within 42 m hears it, and it auto-plays by default.
- **Cairns.** One stone per walk, unlocked at 12 minutes. A walker starts a new
  cairn or adds to one nearby.
  - Cairns are permanent and public, with tiers from faint to eternal.
  - Haptics fire within 108 m.
- **Honor.**
  - A shared walk link brings a ghost companion at the sharer's pace. Their
    voice plays where they spoke and their photos wait where they took them.
    The walker can record a reply at the spot.
  - Also "Walk again" on one's own walks.
  - Also pilgrimage stages (Camino, Kumano Kodō, Shikoku) with a morning stage
    card and offline maps.
- **Seek.** Choose 30 min to 3 hours. Clearings wait hidden in fog, with a sonar
  ping and a crescent guide, and stillness reveals them.
- **After the walk.**
  - Seal reveal, the goshuin seal book, and milestones.
  - The summary, Insights, and "Mark this walk"
    (Transformative / Peaceful / Extraordinary).
  - The etegami postcard.
  - Share Journey creates a web page that lives for 1 moon, 1 season or
    1 cycle. "Walk with me" Interactive pages carry voice and photos.
  - The light reading appears only after sharing.
- **Elsewhere.**
  - Soundscapes and bells
  - Seasonal colour, moon, celestial awareness and weather
  - Constellation appearance
  - Turning-day kanji and ritual card
  - Collective trail line and streak flame
  - Journal ink scroll
  - Export My Data / View My Journey
  - Mantra widget and Live Activity
  - No account, free, on-device
- **Must never appear on these pages:**
  - pausing
  - circles or group walks
  - an in-app haiku feature
  - standalone meditation
  - Apple Watch, HealthKit, Siri, iCloud
  - the podcast submission (intentionally hidden)
  - intention suggestion chips (left out by choice)

## The cast

These are the twelve chapters. Months are assigned at drafting (see
*Calendar constraints*).

| Walker | Sentence (H1) | Who | Mode | Features the chapter is built on | Prompt style |
|---|---|---|---|---|---|
| Sarah | Sarah has something to write. | 38, novelist, chapter four stuck for a year | Wander | voice notes, on-device transcription, Dynamic Voice, Thought Threads, Recordings search | Creative |
| John | John lost his wife. | 64, retired machinist | Honor (shared walk) | walks the Interactive walk she shared last spring: her voice where she spoke, her photos where she took them, "they arrived N minutes after you". He records a reply at the spot. Ends at a cairn. | Contemplative |
| Maya | Maya can't sit still. | 27, ER nurse, gave up on meditation apps | Wander | Meditate mid-walk with Box breath, Breeze voice guide, a temple bell; Insights "Meditated 3 times" | Reflective |
| Daniel | Daniel can't sleep. | 45, insomniac, 2am loops of his block | Wander | Constellation appearance, Evening Crickets soundscape, moon and celestial awareness, Live Activity, a whisper found in the dark (auto-play) | Philosophical |
| Rosa | Rosa walks the same road every day. | 71, widowed, walks with her dog Pico | Wander | "walk this again", waypoints ("Peaceful"), seasonal colour, streak flame, the 108-walks mala milestone, goshuin book; starts a cairn | Gratitude |
| Amara | Amara has to decide. | 33, offered a job across the country | Seek | required intention ("Should I go?"), clearings in fog, sonar, "Two unknowns found"; records both sides of the decision | Philosophical |
| Priya | Priya has twenty minutes. | 31, newborn in the stroller | Wander | "every step is enough", a short walk still counts, a stillness whisper she leaves, Auto-transcribe, widget mantra "Slow is a speed." | Journaling |
| Tomás | Tomás is walking to Santiago. | 58, Camino Francés after a layoff | Honor (pilgrimage) | stage by stage, morning stage card, offline maps, collective trail line, goshuin seals, etegami postcards home | Contemplative |
| Elijah | Elijah is learning to walk again. | 52, months after a stroke | Wander | elevation, "Your longest walk yet", Mark this walk (Transformative), Interactive share with photos to his daughter, light reading revealed after sharing | Gratitude |
| Grace | Grace is far from home. | 19, first year abroad | Wander | photo reliquary, "Walk with me" Interactive share to her mother in Lagos, who walks it in Honor and records replies | Custom: "Letter home" |
| Ben | Ben is ninety days sober. | 41, walks at the hour he used to drink | Wander | streak "N days, the path unbroken", courage whisper, adds his stone to Rosa's cairn, Mark (Transformative) | Custom: "Letter to day one" |
| Walter | Walter is forgetting. | 81, early memory loss | Wander | journal ink scroll as memory, speaking his intention with Voice, Recordings library, Export My Data to his son, View My Journey, turning-day kanji on the winter solstice | Custom: "What I'd want to remember" |

Every one of the six built-in prompt styles is used at least once, and custom
styles appear three times.

### Crossings

The characters share one world. Every crossing has to obey the app's real
rules.

- **Priya → Daniel (a whisper).** Priya leaves a *stillness* whisper by the
  river at dawn, set to 1 month. Daniel walks within 42 m of it at 2am, less
  than a month later, and hears a stillness clip. They must live in the same
  town, and Priya's chapter must come before Daniel's in the calendar.
- **Rosa → Ben (a cairn).** Rosa starts a cairn on her daily road, and Ben adds
  his stone later. Cairns are permanent, so Ben's chapter can be any month after
  Rosa's, in the same town.
- **Two Honor bonds that cross the world.** John walks his wife's shared walk,
  and Grace's mother walks Grace's shared walk. These are drawn as crossings
  only if both ends are chapters. They are not, so they appear only in the
  margin notes, not on the spine.
- More crossings may be added while drafting, under the same constraints. Every
  crossing is listed in the chapter data, so the contents page and the homepage
  draw them from the data.

A margin note at each end points to the other chapter ("→ this whisper was left
in Chapter N").

### Calendar constraints

The twelve chapters fall in twelve different months of one year. The order is
fixed at drafting so that:

- Walter falls on the December solstice (the kanji on the map).
- Priya comes before Daniel, within 30 days of each other, and Daniel's chapter
  is in summer (crickets).
- Rosa comes before Ben.
- Each chapter's moon phase is computed for its real date and location.
- Tomás reaches Santiago in a plausible Camino month.

## Surface 1: the chapter page (`/walkers/<name>`)

The page reads top to bottom like a chapter:

1. **Masthead.** "Chapter One" in small caps, then the sentence as the H1. Under
   it is the walker's own ink line, an SVG route drawn on scroll with the path
   drawing from `js/path-line-core.js`. The line is the same shape as that
   walker's branch tip on the homepage. A small line underneath gives reading
   time in walking minutes: *"A fourteen-minute walk."*
2. **Portrait, about 400 words.** The life before the app.
3. **The walk, told by the clock, about 1,200 words.** The sections are headed
   with times: *Before · 0:00 · 0:07 · 0:19 · Home*.
4. **Margin notes.** Short field notes that name the real path in the app and
   use its real strings, for example *Options → Traces → Leave a Whisper ·
   unlocks at 7 min*.
   - On desktop they sit in a right-hand margin column, aligned with their
     paragraph.
   - At phone width they appear inline between paragraphs.
   - Crossing notes link to the other chapter.
5. **Hear what they heard.** Where the story has a whisper, bell or soundscape,
   one tap plays the real clip from `cdn.pilgrimapp.org`. It never autoplays,
   it loads only on tap, and it fires `walker-whisper-play`.
6. **The prompt ritual.** This section shows:
   - the style chosen, with its real name and description
   - the context that went in, as an "ingredients" list: transcript lines,
     whisper, weather, moon, intention
   - the full assembled prompt, folded open in a `<details>`
   - a short passage of the reply, labelled *"What Claude returned"*.

   The prompt is generated from the chapter's walk data with the structure of
   `PromptAssembler`, ported to node. The reply comes from running that exact
   prompt in a fresh context that has only the prompt, then excerpting it, not
   from writing it by hand.
7. **What the walk left.** The walker's real goshuin seal, built from their walk
   data with the site's seal algorithm. Depending on the story, this section may
   also show their etegami or shared walk.
8. **Walk it tomorrow.** Three or four plain lines: the mode, an intention, and
   the one feature to try. Then the App Store and Google Play links with
   `placement=walker-<name>`.
9. **Turning the page.** *"Chapter Two: John lost his wife →"*, a link back to
   contents, and the composite line.

**Light of the walk.** Each chapter takes a palette from its walk's hour and
season: Daniel at night in Constellation tones, Priya in grey dawn, Tomás at
Spanish noon. The palette is CSS custom properties set on the page, with no
extra JS. Both light and dark themes are honoured, and contrast is checked in
the same way as the existing `*-contrast.test.js` files.

**Reading state.** When `walker-chapter-end` fires (the reader reaches section
9), the slug is added to a `localStorage` set named `pilgrim.walkers.read`.
Every access is wrapped in try/catch, and everything works if storage is
missing.

## Surface 2: the contents page (`/walkers`)

- **Title** *Twelve Walkers*. Subline: *A year of walks, one person at a time.*
- **The spine.** One ink line enters at the top and runs down the left side. It
  branches to each chapter in month order. Each row has these columns:
  - the moon (the walk's real phase)
  - the month
  - the sentence, which is the link
  - a small detail line (*2:10am · 3.1 km · crickets*)
- **This month.** The current month's branch is a little darker and marked
  *this month*. A small script reads the date on the client.
- **Read seals.** Chapters the reader has finished show that walker's real seal,
  stamped faintly in vermilion beside the sentence.
- **Earned crossings.** The thread between two crossing chapters appears only
  once the reader has read both ends.
- **First line on hover or focus.** The chapter's opening line appears in italic
  beneath the sentence. This is CSS only.
- **Close.** The composite note, then the store links with
  `placement=walkers-index`.

## Surface 3: the homepage scene

A new walk-story scene goes between **08 · Give** and **09 · Yours alone**,
which becomes **10**.

- The scene uses the night sky, and its kicker is *09 · Others*.
- The copy column holds:
  - the H2 *"Everyone walks it differently."*
  - the body *"Twelve people, one year of walks. What each one carried, and how
    they walked with it."*
  - the link *"Read their walks →"* to `/walkers`

  There is no phone mockup in this scene. The lines are the picture.
- **The fan.** The walk-story line arrives and splits into twelve branches,
  drawn as the reader scrolls.
  - Branches run January to December, top to bottom.
  - Each branch is tinted with its month's light.
  - Each branch tip curls into a small version of that walker's own route
    before ending.
  - Every branch ends on one shared vertical edge. Then come three
    left-aligned columns: moon · month · sentence. Each sentence links to its
    chapter.
- **This month.** The current month's branch and sentence get a slow,
  moonlit, blurred halo (about a 9 s cycle, opacity about 0.16 to 0.34). There
  is no moving dot. Under the sentence is a caption with *this month* and the
  chapter's first line.
- **Read chapters.** A branch for a chapter the reader has read is drawn in full
  ink (thicker and fully opaque). Unread branches stay soft. This uses the same
  `localStorage` key, with no seals on the homepage.
- **A whisper crosses.** A faint dotted thread joins Priya's and Daniel's
  branches, and one small mote of light drifts along it.
- **And yours.** A thirteenth path with no name. Faint ember footprints head
  down beneath the fan into scene 10 and land at the dot beside the store
  links. The prints light one after another, ahead of the reader, then settle
  back. The label *and yours —* sits beside it.
- **Reduced motion.** The halo, the footsteps and the mote don't animate. The
  fan is shown already drawn.
- **Rail.** The `aria-label`s become "Scene N of 10", with a new "Others" entry.
- **Build.** `scripts/walkers/build.mjs` writes the scene's SVG and rows into
  `index.html` between `<!-- walkers-scene:start -->` and
  `<!-- walkers-scene:end -->` markers. The client-side behaviour (this month,
  read state, draw on scroll) is in `js/walkers-scene.js`, which is deferred and
  loaded on `index.html` only.

## The book through the year

All twelve chapters go live at once. The current month's walker is what both
the homepage fan and `/walkers` emphasise, as described above. Both read the
date on the client, so the emphasis moves on the 1st of each month with no
rebuild. On top of that:

1. **The day itself.**
   - On the exact date of a walker's walk, taken from `walk.json`, the caption
     on both pages reads *"Today, [Name] walks."* rather than *this month*.
     Dates are compared in the reader's local time.
   - The chapter page carries a matching quiet line under its masthead on that
     day.
2. **A share card that follows the month.**
   - A monthly GitHub Action, modelled on the daily sky-strip action (#36),
     re-renders `assets/og/walkers/index.png` to show the current month's
     walker (ink line plus sentence) and commits it.
   - The `og:image` URL for `/walkers` stays fixed, so links shared anywhere
     pick up the current walker.
   - The action is idempotent and does nothing if the card already matches.
3. **Linking the book to the almanac.**
   - A chapter whose date falls on a turning (an equinox or solstice) links to
     that year's `/sunpath` turning page, and the turning page links back
     (*"Walked this day: Walter is forgetting →"*).
   - The links come from the chapter data, so the sunpath permalink build picks
     them up.
   - Walter's December-solstice chapter is the first such link.
4. **A share kit.**
   - `build.mjs` writes `docs/walkers/share/<MM>-<slug>.md` for each chapter.
     Each file holds the chapter URL, the share-image path, and one quiet line
     for social posts and the mailing list.
   - The line goes through the same voice check and AI-phrasing check as the
     chapters.

## Android readers

Margin notes quote the app's own wording.

- **Recording the source.** `docs/walkers/feature-inventory.md` records the
  iOS and Android commits it was checked against.
- **Where the platforms differ, a note carries a short Android variant.** For
  example: *"on Android: the walk stays in your notifications"* (Live Activity),
  or *"on Android, the widget shows your latest walk or a mantra"*.
- **Where the wording differs**, it is checked against `pilgrim-android`
  strings. The claims test reads platform variants from the chapter data.

## Places

Seals, moons, weather and crossings depend on real coordinates and dates.

- Every chapter is set in a real place.
- Priya, Daniel, Rosa and Ben share one real, ordinary town with a river. It is
  chosen when the plan is written, and is not a famous city.
- Grace, Elijah, Maya, Sarah, Amara, Walter and John each get a real place.
- Tomás walks a real Camino Francés stage from open-pilgrimages.
- Routes are believable but deliberately generic. A route never traces a
  specific residential address, and walks start from parks, river paths or
  street corners rather than doorsteps.

## Care on the heavy chapters

Two chapters close, after the composite line, with one quiet line and a
resource. It is styled as body text, with no banner and no call to action.

- **Ben** (sobriety): *"If you're carrying something like Ben, you don't have
  to walk it alone,"* followed by a helpline.
- **John** (grief): a grief-support line.

The resources are chosen to be international or US plus a note, and are
checked when written. No other chapter carries one.

## Writing: the Compound Writing pipeline

The prose is the product, so every chapter goes through the Compound Writing
skills, as a writer would.

1. **Writing home, set up once.** Run `cw-setup-project` and `cw-onboarding` to
   create `docs/walkers/writing/` with three files:
   - `VOICE.md`, drawn from the site's existing copy (walk-story scenes,
     `/guide`, `/seek`) and the brand-voice rules
   - `STYLE.md`, covering margin-note conventions, app strings verbatim, the
     composite line, and no em-dash habits or other tells
   - `AUDIENCE.md`, describing a first-time visitor who may never have heard of
     Pilgrim and may be carrying something themselves
2. **For each chapter:**
   1. A character sheet, then `cw-outline` (portrait beats, the walk's clock,
      where each feature enters and why).
   2. `cw-draft`.
   3. `cw-panel`, a review panel drawing on these reviewers:
      - `vonnegut` for structure
      - `hemingway` for cuts
      - `reader` for a cold read as the audience
      - `mom` for whether the app moments are clear to a non-user
      - `sedaris` for specificity and warmth
      - `hitchcock` for the walk's tension
   4. `cw-voice-check` against `VOICE.md`.
   5. `cw-ai-check` for AI-sounding phrasing.
   6. `cw-final-pass`.
3. **Order and sign-off.**
   - John's chapter is written first, as the test of tone. Its outline and
     draft are signed off by the user before any other chapter starts.
   - `cw-nemesis` runs on John, Ben and Walter specifically, looking for any
     line that exploits the pain it describes.
   - Every chapter ships only after the user signs it off.
4. **Claims stay mechanical.** Writing passes may change the prose, never the
   facts. Claims, coverage and crossing tests run after every chapter's final
   pass.

## Accessibility

- Margin notes are `<aside>` elements placed right after the paragraph they
  annotate, so screen-reader order matches reading order.
- Audio buttons name what they play (*"Play the whisper Daniel heard"*). Each
  shows a visible playing state and can be stopped.
- Ink lines, the fan and the footsteps are `aria-hidden`. Every link is real
  text.
- Each moon carries its phase in text (*"waxing gibbous"*) for screen readers.
- Chapter palettes pass the contrast tests in both themes. Under reduced
  motion, every animation shows its finished state.

## Build

This follows the `/sunpath` permalink pattern (`scripts/sunpath/build-permalinks.mjs`
plus a template).

- **`walkers/_src/<slug>/`**, one folder per chapter:
  - `chapter.html`: prose and margin notes, in a small, fixed set of marked-up
    elements
  - `walk.json`: date, place, route points, walk/talk/meditate durations,
    distance, ascent, weather, intention, mode, transcript lines, whispers,
    waypoints, cairn, mark, prompt style or custom style, crossings, first line
    and month
  - `reply.md`: the excerpt of Claude's reply
- **`scripts/walkers/build.mjs`** generates:
  - `walkers/<slug>/index.html` and `walkers/index.html`
  - the homepage scene block
  - sitemap entries and `llms.txt` entries
- **`scripts/walkers/prompt.mjs`** is a node port of the app's prompt structure:
  style preamble, instruction and rules, plus the context sections, with
  speech and silent wording. It is tested against prompt text captured from the
  real app for one sample walk.
- **`js/seal-core.js`** holds the seal algorithm, pulled out of `js/seal.js`
  without any DOM, so that node (at build time) and the browser both produce
  identical seals. `js/seal.js` keeps rendering the homepage seal unchanged.
- **Ink lines** are generated from each walk's route, normalised to the
  masthead and branch-tip boxes.
- **Share images.** `scripts/render-og-walker.html` renders one card per chapter
  (ink line plus sentence), plus one for `/walkers`. The output goes to
  `assets/og/walkers/`.

The generated HTML is committed. GitHub Pages serves it as it does every other
page.

## SEO

For each chapter:

- **`<title>` and description** carry the search intent, while the H1 stays the
  sentence. For example: *"Walking when you can't sleep: Daniel's 2am walk ·
  Pilgrim"*. The target searches:
  - insomnia
  - grief
  - writer's block
  - meditation for restless people
  - a daily walk
  - a hard decision
  - walking with a newborn
  - the Camino
  - recovery after a stroke
  - homesickness
  - sobriety
  - memory loss
- **Canonical, Open Graph and Twitter tags.** `og:type` is `article`, with a
  share image per chapter and its alt text.
- **JSON-LD:**
  - an `Article` with `isPartOf` pointing to a `CreativeWorkSeries` called
    *Twelve Walkers*
  - `about` pointing at the site's existing `SoftwareApplication` `@id`
  - a `BreadcrumbList`
  - the composite note in visible text
- **Internal links.** Next and previous chapter, crossing chapters, `/walkers`,
  and a link from `/guide`. Also entries in `sitemap.xml` and `llms.txt`.
- The existing `scripts/validate-metadata.mjs` covers the new pages
  automatically.

## Analytics (Umami)

- **Every App Store and Google Play link on the site keeps its current event
  name** (`click-app-store`, `click-google-play`, and the `seek-*` names), so
  history stays continuous. Each link gains `data-umami-event-placement`. The
  placements:
  - `story-end` and `footer` on the homepage
  - `guide`, `compare`, `seek-bridge`, `seek-end`, `sunpath-turning`
  - `walkers-index` and `walker-<slug>`
- `compare` and `guide` set the event name with `data-android-umami-event` for
  Android, and the placement property applies to both events.
- **New events:**
  - `walkers-scene-click`: homepage fan, with property `walker` (`index` for
    the main link)
  - `walker-chapter-end`: with property `walker`
  - `walker-next`: with property `walker`
  - `walker-whisper-play`: with property `walker`

## Guards (node tests, in the repo's existing style)

- **`js/walkers-claims.test.js`** checks the generated pages and the sources:
  - No sentence mentions anything on the *must never appear* list (pause,
    circles, haiku as an app feature, standalone meditation, Watch, HealthKit,
    Siri, iCloud, podcast, suggestion chips).
  - Every whisper is described as a placed clip, never as the walker's own
    recorded voice.
- **`js/walkers-coverage.test.js`.** Every feature ID on the agreed coverage
  list appears in at least one chapter's `walk.json` or margin notes. All six
  prompt styles are used.
- **`js/walkers-crossings.test.js`.** Each crossing follows the rules: a
  whisper is found within its lifetime, at the same place, after it was placed;
  a cairn stone is added after the cairn was started; the calendar constraints
  hold.
- **`js/store-placement.test.js`.** Every store link in every page and script
  carries a placement.
- **Seal and prompt parity tests.** `seal-core` reproduces the current homepage
  seal exactly. `prompt.mjs` matches the captured sample.
- **Page weight.** Baselines are added for `/walkers` and each chapter. The
  `index.html` baseline is raised once, deliberately, for the scene, with the
  real byte cost stated in the PR. No other baselines move.
- **Contrast** for each chapter palette, in both themes.

## Stages

1. **Store-link placements.** Add placement properties site-wide and the
   placement test. This can be shipped alone, ahead of the rest.
2. **The pipeline, end to end with one chapter (Sarah).** Sarah's text can be
   placeholder prose until the writing stage. Includes:
   - the writing home
   - choosing the places
   - the feature inventory doc, including Android
   - `seal-core`, the prompt port and the build script
   - the chapter template and CSS/JS
   - SEO, and the share image
   - claims and coverage tests (coverage runs in report mode until all
     chapters exist)
3. **All twelve chapters through the writing pipeline.** John first, signed off
   by the user, then the rest, each signed off. Crossings, the calendar and
   the crossing tests are fixed here. Each chapter's AI reply is generated from
   its real prompt.
4. **The contents page.** Spine, this month and "Today, [Name] walks", read
   seals, earned crossings, first lines, moons. Also the monthly share-card
   action, the links between chapters and sunpath turning pages, and the share
   kit.
5. **The homepage scene.** Fan, halo, inked branches for read chapters, whisper
   mote, the *and yours* footsteps, renumbered rail, reduced motion, page-weight
   baseline.

## Out of scope

- A blank thirteenth chapter, "You" (it lives on only as *and yours* in the
  scene).
- A real recorded shared walk for John or Grace.
- Any change to the app.
- Audio narration of the chapters.
