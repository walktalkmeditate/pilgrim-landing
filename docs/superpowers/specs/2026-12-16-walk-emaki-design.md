# /walk as a hand-scroll

**Date:** 2026-12-16
**Status:** Design approved in conversation, spec awaiting review
**Branch:** `feat/walk-emaki`
**Repos:** `pilgrim-landing` only. `rubberduck-walk` and `open-pilgrimages` are read, never changed.

## Summary

`/walk` stops being a list and becomes an emaki, the Japanese hand-scroll made
for journeys. A visitor who follows the horizon-duck through its door lands on
the duck where it is right now, under its real sky. Scrolling down unrolls the
current pilgrimage sideways, right to left, through one ink landscape drawn from
the real road: the true elevation, the temples and oji, each day's offering
written above the place it was written, each night's moon, each day's weather
painted into the brush. The paper runs out at today. Finished pilgrimages sit on
a shelf as rolled scrolls tied with their seals, and unroll when tapped.

## Who it is for

A hidden room, a gift for the curious. The only door is the horizon-duck on the
homepage (`index.html`, `.horizon-duck`). The page had 10 pageviews in the 90
days to 2026-12-16 (Umami), against 1,117 for `/daylight`. Nothing in this
design advertises the page. It rewards whoever finds it and looks closely.

## Facts this design rests on

- walk.pilgrimapp.org's root is now the Returning Road (pilgrim-worker PR #51,
  merged 2026-12-15): a vertical hanging scroll of a collective pilgrim walking
  Shikoku 88 by night, with ink mountains, a diary, seals and province kanji.
  `/walk` must not become a second vertical night scroll. The horizontal
  hand-scroll is the form the Returning Road did not take.
- The *Ippen Hijiri-e* (1299), the best-known pilgrimage emaki, follows the monk
  Ippen to Kumano Hongū, the road the duck finished on 2026-12-16. Emaki read
  right to left, divide scenes with bands of mist, and end in a colophon.
- The duck's feed (`rubberduck-walk/feed.json`, served by jsDelivr) carries
  `duck` (route, stage, coords, mode, km, `stageNameJa`), 214 `entries`
  (date, kind, glyph, coords, `kmFromStart`, weather string, `heard`,
  `stageNameJa`), `routePath` and `pilgrimages[]` with archive URLs. Archives
  carry the full `path` and `entries` of a finished pilgrimage (Shikoku: 88
  points, 206 entries).
- Weather is a string such as `"light rain, 10°C"`. Its word comes from a
  closed set in `rubberduck-walk/src/weather.ts` (WMO codes): clear, overcast,
  fog, light rain, rain, snow, showers, snow showers, thunderstorm. The daily
  pipeline writes `unknown` when the fetch fails, and older entries have none.
  To date only overcast (242), clear (96), light rain (58), rain (12),
  unknown (4) and none (16) have occurred.
- open-pilgrimages has, per route, the full track (`route.main.geojson`), 115
  waypoints for Nakahechi alone with `type: sacred_site` entries carrying
  `nameLocalized.ja` and `kmFromStart`, and `metadata.cultural.practices`
  naming each road's lore: Dōgyō Ninin (同行二人) for Shikoku, Yatagarasu
  (八咫烏) for Kumano, the scallop shell and Cruz de Ferro for the Camino,
  Olav's springs for St Olav. Tracks carry no elevation.
- open-pilgrimages samples elevation from OpenTopoData: SRTM 30 m (public
  domain) by default, or the dataset a section declares in
  `overview.elevationRange.dataset` (EU-DEM 25 m north of 60° N). Public limits:
  100 locations per request, one call per second, 1,000 calls per day.
- Kumano's Iseji and Ōhechi are stubs with no stages or geometry.
- `scripts/open-pilgrimages-source.js` already resolves a public id to its
  route folders, including Shikoku's four legs as one pilgrimage.
- `js/sunpath-math.js` (≈14 KB gz) has the declination, equation of time and
  `moonAltAzAt`; `js/turning-leaf-core.js` shows the sun-altitude formula built
  on them. `js/moon.js` (already on `/walk`) draws phases.
- The homepage's pinned scroll story (`js/walk-story.js`) sets the rules this
  page follows: boxes measured only on resize, a frame reads the scroll then
  writes, progress is eased, a `100svh` probe decides pinned or stacked, and
  reduced motion or a short viewport keeps the story stacked.
- `walk.html` is pinned at 51.17 KB gz in `js/page-weight.test.js`.
- `css/styles.css` and `js/main.js` are shared by many pages; page-specific code
  there fails the ratchet on pages this work never touches.
- Today's header reads "DAY 1 · 36 OF 36 KM" while the duck rests at Nachi:
  `daysOnRoute` is 0 when resting and is shown as day 1.

## Scope

In: the door, the opening and the duck's hours, the unroll, the weather brush,
each road's companion, the blank paper past today, the colophon, the shelf, the
stacked fallback, the header fix.

Out, decided in conversation:
- Hold-still reveal of heard lines (heard lines are shown plainly).
- A visitor's stamp book.
- Sound.
- Visitor offerings or letters to the duck (needs a backend; the Returning Road
  already has osettai).
- Stroke-order kanji animation.
- Links to `/walk` from any other page.
- Any change to `rubberduck-walk`. Ideas from that repo can feed a later pass.

## The experience

### 1. The door

On the homepage, the horizon-duck and the duck in `/walk`'s opening share a
`view-transition-name`, and both pages opt into cross-document view transitions.
Clicking the horizon-duck carries the duck across the load into the opening.
Browsers without the feature load the page as today. Reduced motion turns the
transition off.

### 2. The opening: the duck's own hours

One full screen, painted from the feed alone so it appears first:

- **The sky** for the real local hour at the duck's coordinates, from the sun's
  altitude there. Morning (before local solar noon): below −6° night, −6° to
  6° dawn, above 6° day. Afternoon: above 15° day, 15° to 6° golden, 6° to −6°
  dusk, below −6° night.
  The five skies match the homepage story's names (dawn, day, golden, dusk,
  night).
- **The moon** at tonight's true phase, placed by its real altitude and drawn
  only when it is above the horizon.
- **The weather** of the latest entry, painted with the weather brush (below).
- **The duck** in the pose its hours give it:

  | Mode | Night | Dawn / day / golden | Dusk |
  |---|---|---|---|
  | walking, beginning, completing | asleep | walking | sitting |
  | resting | asleep | sitting | sitting |

  A meditation entry today makes a daytime duck sit.
- **One line** of local time, place, weather and pose, e.g. *11 at night at
  Kumano Nachi Taisha. Overcast, 10°C. The duck is asleep.* Local time uses the
  route's IANA time zone from the bake. The exact phrasing goes to the user for
  sign-off before Stage 2 ships.
- **Today's offering**, set large, with its heard line.
- The title `duck tabi` and the stats line stay small. The stats line drops the
  day count while the duck rests and shows the km walked instead.

A stale feed keeps today's copy: "the duck is resting elsewhere".

### 3. The unroll

Below the opening the stage pins, and scrolling down pans the paper sideways,
right to left, from the current pilgrimage's departure to today.

- **Distance across.** Each day sits at its real `kmFromStart`. The scale is
  set per pilgrimage: pixels per km are chosen so the median distance between
  consecutive walking days spans one day-column width (≈ 280 px on a laptop,
  ≈ 240 px on a phone). The paper is never shorter than three viewport widths.
- **Close days.** Days whose columns would overlap are staggered upward into
  the sky, up to three tiers. More than three at one place become a still
  place, stepped through like a rest.
- **A long rest is time without distance.** A run of rest days (the run
  `groupRest` already folds) holds the paper still while scrolling continues.
  The duck sits; the moon above runs through the rest's real nights; its lines
  show one at a time. A rest of *n* days consumes 1 + log₂ *n* screens of
  scroll, at most 6, so Kōya-san's ~130 days take 6 screens, not 130. The
  existing step-through controls stay so every line can be read.
- **Off-track legs.** Stages with no track under them (the closure transit to
  Hayatama and Nachi, the road up to Kōya-san) become a flat passage of mist
  after the track ends, with their places marked.

### 4. Where the paper runs out

- A finished pilgrimage ends in its **colophon**, written vertically: the name
  in English and Japanese, the dates, km walked, days walked, days rested, and
  the seal. Plain numbers, no decoration.
- Past today the paper is blank. While the duck walks, the unwalked stages
  show as a faintly dotted road. While it rests, small moons count across the
  empty paper to the next dark moon, and fog says the next road is not chosen
  yet. No departure date is promised: the engine decides.

### 5. The shelf

Finished pilgrimages (`feed.pilgrimages` with an archive) sit below the stage as
rolled scrolls tied with their seals (高野山, 那智), replacing today's seal row.
Tapping one fetches its archive and unrolls it in the same stage; the current
scroll is the default. The shelf is a set of real buttons.

### 6. Kept and removed

Kept: the long-press brush marks, the moon-shaped theme toggle and its three
themes (light, dark, star), the footer (tagline, almanac links, source). Removed: the faint map
watermark, the seasonal drift particles, the breathing overlay and the corner
flourishes; the scroll replaces them.

## What gets painted

**Paper and ink.** One paper per theme: warm paper (light), night paper (dark),
starlight (star). Ink uses the page's existing sumi-e filters. Vermilion is kept
for seals and stamps.

**The ground.** The road's elevation profile is one long brush stroke. Two
fainter ridges behind it, the same profile smoothed and lifted, pan more slowly
for depth. Elevation is normalized per scroll with a minimum relief, so
Nakahechi's passes and Shikoku's coast both read.

**Sacred sites.** Only `sacred_site` waypoints: a small mark on the ground with
the site's kanji set vertically. Shikoku's 88 temples carry their number.

**Days.** A narrow column above each day's place: date, that night's moon at its
real phase, glyph, the offering, the heard line in small type. Columns are HTML
text placed over the drawing, not SVG text, so they stay selectable and
readable by screen readers. Departure and arrival days carry a vermilion stamp.

**The weather brush.** Each weather string parses to one condition, painted
across that day's stretch:

| Condition | Weather words | Painting |
|---|---|---|
| snow | snow, snow showers | white flecks over a paler ground |
| rain | light rain, rain, showers, thunderstorm | fine slanting strokes; the ground ink bleeds as on wet paper |
| fog | fog | a veil over the scene |
| cloud | overcast | a grey wash across the sky |
| clear | clear | crisp dry-brush |
| unknown | unknown, missing, or any word not listed | the default ink |

The word is the text before the first comma. Snow is checked before rain so
"snow showers" reads as snow.

Temperature stays as text.

**Mist bands** drift across the boundaries between days, as in real emaki.

**The duck** walks the ground line as the paper pans, walking between places
and sitting on meditation and rest days. It stops at today.

**Companions,** never captioned, from a hand-curated table:
- Shikoku: a faint second shadow walks beside the duck the whole way (Dōgyō
  Ninin).
- Kumano: Yatagarasu flies ahead once, at the start.
- Any other road: none, until one is drawn.

## Architecture

### Baked data

`scripts/walk/bake-scrolls.mjs`, run by hand and committed, like the walkers
basemaps. The page never fetches open-pilgrimages or OpenTopoData.

- Inputs: `../open-pilgrimages` through `scripts/open-pilgrimages-source.js`,
  for every route or pilgrimage the duck can walk. Stubs without geometry are
  skipped with a logged reason.
- Elevation: the track resampled every 1 km and read from OpenTopoData using the
  section's declared dataset (SRTM 30 m by default), within the public limits,
  cached in a git-ignored folder so reruns cost nothing.
- Output: `assets/walk/scrolls/<id>.json`, where `<id>` is the duck's route id
  (`shikoku-88`, `kumano-kodo-nakahechi`, …):

  ```json
  {
    "id": "kumano-kodo-nakahechi",
    "name": "Kumano Kodō",
    "nameJa": "熊野古道",
    "tz": "Asia/Tokyo",
    "km": 36,
    "profile": [[0, 100], [1, 182]],
    "sites": [{ "km": 0, "name": "Takijiri-oji", "ja": "滝尻王子", "kind": "oji" }],
    "companion": "yatagarasu",
    "source": "open-pilgrimages v1.13.1"
  }
  ```
- Companions: `scripts/walk/companions.json`, route id to companion id, each
  entry citing the `cultural.practices` name it comes from.
- A road with no scroll file draws a flat ground with stage marks from the
  feed's `routePath` and stage coordinates.

### Runtime

| File | Role |
|---|---|
| `js/walk-core.js` | Today's pure helpers, plus weather parsing, sky phase from sun altitude, duck pose, the km layout (columns, still places, rest spans, scale), and colophon figures. No DOM. Tested in Node. |
| `js/walk-scroll.js` (new) | Draws the scroll (ground, ridges, sites, day columns, weather, mist, companion, colophon, blank paper) and runs the pinned horizontal pan. Only days near the viewport are in the DOM. |
| `js/walk.js` | Fetches the feed, renders the opening, chooses pinned or stacked, runs the shelf. Today's journal rendering stays as the stacked fallback. |
| `js/sunpath-math.js` | Loaded on `/walk` for the sun's altitude and the moon's position, so the site keeps one astronomy implementation. |
| `css/walk.css` | Reworked for the opening, the scroll and the shelf; carries `/walk`'s side of the view transition. |
| `css/walk-story.css` | Carries the homepage's side of the view transition. It is loaded by `index.html` only, so no other page opts in. |

### Loading

1. `feed.json` from jsDelivr, as today. The opening paints from it.
2. `assets/walk/scrolls/<route>.json`, same origin. The scroll draws when it
   lands.
3. A shelf archive from jsDelivr, only when its scroll is tapped.

`?feed=` keeps working on localhost for fixtures (`scripts/fixtures/walk`).

### Pinned or stacked

Pinned needs motion allowed, `position: sticky`, `100svh`, and a small viewport
at least 560 px tall, the same test the homepage story uses. Otherwise the
opening is static and the days stack vertically, newest first, as the journal
reads today. Resizing across the threshold re-chooses and keeps the reader's
place, as the homepage story does.

### Frame rules

Boxes and day positions are measured on load and on resize only. A frame reads
the scroll position, then writes transforms and opacities: the paper's
`translateX`, the ridges' slower `translateX`, the duck's position and pose, the
rest's moon and line. Progress eases toward the scroll target with a
frame-time-scaled factor, as the homepage does.

## Testing

- Node tests for every new core function: weather parsing over every word
  `weather.ts` can write and every string in the feed and archives, sky phase at known places and instants (Nachi at
  local midnight, dawn, noon, dusk), the pose table, the km layout (gaps, still
  places, rest spans, scale bounds), colophon figures against the Shikoku and
  Kumano archives, and the header fix.
- Bake tests: profile sampling and rounding, Shikoku's legs in order, only
  sacred sites kept, stub routes skipped, companion lookup.
- Fixture feeds via `?feed=`: walking, resting with one seal, departure day,
  between roads, a long rest, a road with no scroll file.
- Headless Chrome screenshots in light, dark and star, at phone (390 × 844),
  short laptop (1280 × 720) and desktop (1440 × 900), pinned and stacked.
- A reduced-motion pass, and a keyboard pass over the shelf and the rest
  controls.
- `js/page-weight.test.js`: `walk.html` and `index.html` raised in the same
  diff that grows them, with the reason written beside the number.

## Stages

Each stage leaves the page shippable.

1. **Bake and core.** `bake-scrolls.mjs`, the committed scroll files, the
   companions table, and the new `walk-core.js` functions with tests. Nothing
   visible changes.
   *Done when* every road the duck can walk has a scroll file or a logged
   reason, and all core and bake tests pass.
2. **The opening.** The duck's hours, the door, the header fix, above today's
   journal. The phone overflow seen in a headless screenshot on 2026-12-16 is
   checked and fixed if real.
   *Done when* the opening shows the right sky, moon, weather and pose for
   every fixture, the door carries the duck in Chrome (and is checked on an
   iPhone, where it either carries the duck or loads cleanly without it), and
   the user has signed off the opening line's phrasing.
3. **The unroll.** The current pilgrimage as a scroll: ground, ridges, sites,
   day columns, weather brush, mist, rests, companion, colophon, blank paper.
   *Done when* the Kumano scroll and the Shikoku archive both unroll smoothly on
   a phone and a laptop, and the stacked fallback reads every day.
4. **The shelf.** Rolled scrolls that unroll the archives, replacing the seal
   row.
   *Done when* each finished pilgrimage unrolls from the shelf and the current
   scroll returns.

## Risks

- **Shikoku's length.** 1,200 km and 206 days make a long paper. The per-scroll
  scale, the log-scaled rests and DOM windowing keep it bounded; Stage 3
  measures frame time on a phone before it is called done.
- **SVG filters on a moving layer.** The ink filters are expensive. They are
  applied to static drawn layers, never re-run per frame; the pan is a
  transform.
- **OpenTopoData availability.** The bake caches every reading, and
  open-pilgrimages documents a local fallback against the same SRTM tiles.
- **View transitions** differ by browser. The door is an enhancement; the page
  is complete without it.
- **Companion art** is drawn by hand (a duck-sized shadow, a three-legged crow).
  It is small, and a road without one is fine.
