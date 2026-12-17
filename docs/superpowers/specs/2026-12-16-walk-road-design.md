# /walk as the duck's road

**Date:** 2026-12-16
**Status:** Design from an approved prototype, spec awaiting review
**Branch:** `feat/walk-road` (on top of `feat/walk-unroll`)
**Supersedes:** Stages 3–4 of `2026-12-16-walk-emaki-design.md` (the horizontal unroll and the shelf of rolled scrolls). Stages 1–2 (the bake, the core, the opening, the door) are merged and stay.

## Why this changed

The horizontal hand-scroll was built (Plan 2, `feat/walk-unroll`, never merged). Seen in a real browser, it did not land: the user expected `/walk` to read like walk.pilgrimapp.org's Returning Road, a vertical page you scroll down. A throwaway prototype of that (`.superpowers/proto/road.html` + `road.js`) was approved as the first pass. This spec turns the prototype into the page.

Much of Plan 2 carries over, because it does not depend on direction:
- the bake: finer sampling for short roads, folded tracks drawn flat;
- placing days by their coordinates (`kmOnRoad`);
- rests as still places (`groupRest`, with `coords` and `heard`);
- the colophon wording, the almanac departure and its quarter moons;
- the walk repo's `watch` and rest views;
- the quiet follow links;
- the camera (`shoot.mjs`) and the behavioral check harness.

The horizontal renderer (`js/walk-scroll.js`, `css/walk-scroll.css`) does not carry over.

## The page, top to bottom

### 1. The hero: where the duck is right now, alive

One full screen. It grows out of Plan 1's opening, keeping its rules: the sky follows the real hour at the duck's place, the moon is drawn at its true phase and height, and the duck takes the pose its hours give it.

- **Real hills.** Three ridges, drawn from the current road's elevation profile, never invented:
  - **far:** the whole road, smoothed;
  - **middle:** the stretch the duck has walked most recently;
  - **near:** gentle ground the duck sits on.

  Night and dusk draw them as dark silhouettes; day draws them as ink wash.
- **The road's sacred places** stand on the middle ridge at their real km, as small torii or temple marks. At dusk and night a small lamp burns beside each one.
- **What the duck watches** (`feed.duck.watch`) is painted into the scene. Each kind is drawn by hand:
  - **falls:** water falling down a ragged cliff, with mist at its foot;
  - **cedars:** tall cedars swaying;
  - **anything else, or nothing to watch:** nothing is drawn.
- **The sky is alive:**
  - at dusk and night: twinkling stars and, now and then, a shooting star;
  - on load: two bands of mist part;
  - from the latest entry's weather: rain falls, or snow;
  - from the season: blossom in spring, fireflies on summer nights, leaves in autumn, and quiet in winter.
- **The words**, left-aligned:
  - the title;
  - Plan 1's opening line, e.g. *The duck is watching the Nachi falls.*;
  - today's words, with what was heard.
- **"Next on the road":**
  - **resting:** *Resting at Kumano Nachi Taisha 熊野那智大社*, then *watching the Nachi falls · 那智の滝*, then *May set out at the dark moon of February 6.* (from `almanac.ics`), with a row of quarter moons counting to it;
  - **walking:** the day and km, as the stats line says today.
- **Its foot** fades into the page's paper.

### 2. The road

Under the hero, a plate names a finished road: its seal and its colophon (`colophonLines`). Below it the road runs down the page, newest day at the top, the way the Returning Road reads.

- **One brush stroke** runs beside the days. Its sideways sway is the real elevation: climbs swing out, valleys swing back.
  - On rainy stretches the ink bleeds.
  - Off the track (closure legs, folded roads) it is a calm wave.
  - The stroke is inked downward as the reader scrolls. Its leading edge sits at 74% of the screen height, with a small wet head, and ink never un-draws.
- **Stations.** Each day is a station on the road. Its dot soaks into the paper and its words rise as the ink reaches it:
  - the date, with that night's moon;
  - the place and its kanji;
  - the glyph;
  - the words;
  - what was heard.

  Departure and arrival days press a vermilion seal of the place's kanji. Rainy days have rain falling in their margin.
- **A rest is an ensō.** The road comes out of a brush circle with one bead per rest day.
  - Beside it: *resting here since …*, the place, and (for the current rest) *watching the Nachi falls · 那智の滝*.
  - Below that: one view at a time with what was heard, and ‹ › to step through every view. The current day's bead is marked.
- **Sacred places along the road** are stamped as the ink reaches them, sitting beside the stroke at their real position between the stations:
  - Shikoku's temples as numbered seals with 番;
  - other roads' sites as small marks with their kanji set vertically.
- **Regions.** The ground the road crosses is named big and faint at the side, beside its stretch:
  - Shikoku's provinces 阿波 · 土佐 · 伊予 · 讃岐;
  - the Nakahechi as 中辺路.
- **Mist** drifts across the road between some stations.

### 3. Where it began, and the shelf

- **The road's foot** shows the origin line, as `/walk` has it today.
- **The shelf** sits below it: the seals of the other finished pilgrimages (`feed.pilgrimages` with an archive). Tapping one unfurls that pilgrimage's road below the shelf, the same component inked the same way, from its archive. Tapping again folds it.

### 4. The footer

The quiet follow line, the tagline, the almanac links and the source link.

### What leaves

- **The vertical journal** (`renderJourney` and its stillness card) leaves: the road's stations are the journal now, complete text in DOM order, newest first.
- **The footer's seal book** leaves: the shelf replaces it.
- **The companions** leave: Yatagarasu and the inkless walker. The user found them unconvincing; the watched object, the sites and the seals carry each road's character.
- **Plan 2's** horizontal renderer and its stylesheet leave.

## Rules

- **Night follows the duck.** At dusk and night at the duck's place, the whole page takes the dark theme. A visitor who has chosen a theme with the toggle (the `theme` cookie, or `localStorage` on localhost) keeps their choice.
- **Reduced motion.** The hero draws one still frame (no twinkle, falls, particles or mist parting), and the road is fully inked with every station shown. Nothing is pinned anywhere, so short screens and rotation need no special handling.
- **Without JavaScript** the page shows its title, the static ground and the footer, as it does today, since the feed is fetched by script. A new `<noscript>` line in the hero says the duck's road is drawn by script.
- **Feed text reaches the page through `textContent` only.**
- **Animation runs only while visible.** The hero's canvas animates only while the hero is on screen and the tab is visible. Its device pixel ratio is capped at 2.
- **The road redraws on resize** from measured station positions, debounced, and keeps the reader's scroll position.
- **No new network requests** beyond those Plan 2 already makes: the feed, the scroll file and `almanac.ics`. Shelf archives load only when tapped, as before.
- **Weight:** recorded in the page-weight ratchet with its reason. The hero's drawing code and the road replace Plan 2's renderer; the old journal code is removed.

## Data additions

- **`scripts/walk/roads.json` gains `regions`,** section id to kanji, for sections whose open-pilgrimages metadata has no `name.ja`: `shikoku-88-awa: 阿波`, `-tosa: 土佐`, `-iyo: 伊予`, `-sanuki: 讃岐`.
- **The bake writes `regions: [[fromKm, ja]]`** into each scroll file. A section's region is its `name.ja`, or the roads table's entry. A joined pilgrimage carries one region per leg, offset by the leg's start km.
- **`companions` are no longer drawn.** The field stays in the scroll files for now, harmlessly.

## Testing

- **Core (Node):**
  - station anchors and kms;
  - the sway function: real elevation on the track, a calm wave off it;
  - which sites fall between which stations, and at what position;
  - regions by km;
  - the night-theme decision (sky + explicit choice);
  - the rest's beads and steps;
  - the season and weather particle choice;
  - the watched object kind (`falls`, `cedars`, none).
- **Bake:** regions for Shikoku's four legs and for the Nakahechi, offset across joined legs.
- **Page (structural):**
  - no `innerHTML` with feed text;
  - reduced-motion paths;
  - the old journal and seal book removed;
  - shared files untouched.
- **Behavioral (`check-unroll.mjs` becomes `check-road.mjs`):**
  - stations ink as you scroll and stay inked;
  - a theme chosen with the toggle survives a night sky;
  - the shelf unfurls and folds;
  - the rest's buttons reach every view;
  - resize keeps the reader's place.
- **Camera:** the hero at the five skies, light, dark and star, each weather, the falls and the cedars, phone and laptop; the road at its top, middle and foot; the Shikoku shelf unfurled; reduced motion.
- **A real iPhone pass** before it is called done: hero frame rate and the ink reveal.

## Stages

1. **The road component.** Stations, the ensō, the self-inking stroke, sites, regions (with the bake change), mist and rain. It replaces the horizontal unroll and the old journal. The hero is still Plan 1's opening.
2. **The hero, alive:**
   - real ridges;
   - sites and lamps;
   - the watched object;
   - stars and shooting stars;
   - mist parting;
   - weather and season particles;
   - "Next on the road" with the quarter moons;
   - night following the duck.
3. **The shelf.** Finished roads that unfurl below.
