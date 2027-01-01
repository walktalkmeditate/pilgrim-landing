/* =============================================
   Page weight — every page, ratcheted

   Run via:  node js/page-weight.test.js

   /sunpath has a BUDGET (js/sunpath-budget.test.js, D9): a fixed +12.00 KB
   allowance over a named baseline, because that feature was designed with a
   ceiling and §B was cut rather than raise it. Every other page had nothing
   at all — and the page that most needed one is the heaviest on the site.

   This is a RATCHET, not a budget. It pins what each page weighs today and
   fails when that grows. There is no invented ceiling, because nobody has
   decided what /daylight ought to weigh; there is only a rule that it may
   not grow without someone saying so in a diff.

   Why a ratchet and not a per-change tolerance: /daylight went 52 → 106 KB
   by accepting four increases that were each small on their own. A generous
   tolerance cannot catch accumulation, because every accepted step becomes
   the new baseline. So the tolerance is tight and the friction is the point
   — raising a number below should be a line a reviewer sees.

   Measured per file with Node zlib at level 9, the same implementation
   js/sunpath-budget.test.js uses. Mixing gzip implementations (Apple gzip
   vs Node zlib) has produced a wrong figure in this repo four times; there
   is one implementation here and it is this one.
   ============================================= */

'use strict';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = path.join(__dirname, '..');

// Gzipped KB per page: the document plus every same-origin /js/ and /css/
// asset it references. Raising one of these is a deliberate act.
//
// /sunpath is absent on purpose — js/sunpath-budget.test.js owns it under a
// stricter contract, and two pinned numbers for one page means two places to
// update and one of them going stale.
const BASELINE_KB = {
  // +0.05 (112.53): the sun's position moves from the Spencer series to the
  // NOAA one (js/sunpath-math.js +0.05).
  // -2.97 (109.56): the shared css/styles.css lost the Reliquary's rules (-3.24); net of +0.27 of earlier drift.
  // -5.20 (104.36): the walker in the margin went home, and left css/styles.css and js/main.js lighter; with 1.15 of earlier drift.
  // -0.62, and -0.69 for each turning page: css/styles.css lost the little Sun Path globe the homepage wore (2026-12-26).
  'daylight/index.html':                       103.74,
  // The turning pages. +0.07 each: the same series, and the subsolar
  // caption printing the equator as 0.0° (js/sunpath-math.js +0.05,
  // js/sunpath.js +0.02); 2028's were added by scripts/sunpath/year.mjs on
  // 2026-10-26.
  // +33.44 to +37.69 (to 123.61–128.06): the turning leaf. Each page opens
  // on its plate, drawn inline: the scene with the staff, the day's arc and
  // its hourly shadows, and behind them the season's arcs, one per day
  // (6.8–9.3 KB of it, most for the long summer and autumn seasons), with
  // the strip, seal, stamp and walk map (the document +14.80 to +19.05);
  // the core that drew it and redraws a scrubbed day
  // (js/turning-leaf-core.js 9.80), the player (js/turning-leaf.js 5.05)
  // and the plate's ink (css/turning-leaf.css 3.50).
  // KTD15: each is pinned at FULL-SEASON weight, as if every day of its
  // strip had a photo, measured by scripts/sunpath/year.mjs's
  // fullSeasonPageKb, so a strip filling in day by day never trips the
  // drift before its turning. Until then a page reads up to ~1 KB lighter;
  // that is room its photos will use, not slack to take back.
  // +0.37 each (to 123.98–128.43): the globe below the plate waits until
  // the reader nears it (KTD11). Its nine scripts are named on its section
  // rather than loaded with the page, and still weigh here (lazyFiles).
  // The player's loader (js/turning-leaf.js +0.41) and the globe's late
  // start, turned to the place under the sun (js/sunpath.js +0.04), less
  // the document's script tags and inline instant (-0.08).
  // +0.47–0.52 each, from the code review: a sun path breaks where it
  // passes behind the reader, a scrubbed day keeps the plate's facing, and
  // only a tap (never a scroll) ends the replay (js/turning-leaf-core.js,
  // js/turning-leaf.js); js/sunpath-turnings.js moves from the globe's lazy
  // list to the page, so the turning's facts never wait on the globe.
  // -0.07 to -0.08 each: the strip's readout keeps its room while hidden
  // (css/turning-leaf.css), and the home page's energy hues leave the shared
  // css/styles.css.
  // +0.15–0.17 each: the calendar line offers the subscription feed
  // (sunpath/turnings.ics) to Apple, Outlook and Google beside the year's
  // file (css/sunpath.css +0.03).
  // -3.47 to -3.59 each (to 120.99–125.46, at full season): the shared
  // css/styles.css lost the Reliquary's, the palette's and the footprints'
  // rules when the homepage folded them into its walk story (2026-12-17).
  // +3.23 to +3.24 each at full season for the sky chart, local star guide,
  // and links between the four globe views. The catalogue is fetched by the chart.
  // +0.19 to +0.20 each for entry points into the on-demand local horizon.
  // -3.96 to -4.01 each: the walker in the margin went home, and left css/styles.css and js/main.js lighter.
  'sunpath/2026-spring-equinox/index.html':    119.75,
  'sunpath/2026-summer-solstice/index.html':   124.04,
  'sunpath/2026-autumn-equinox/index.html':    123.80,
  'sunpath/2026-winter-solstice/index.html':   121.08,
  'sunpath/2027-spring-equinox/index.html':    120.98,
  'sunpath/2027-summer-solstice/index.html':   124.15,
  'sunpath/2027-autumn-equinox/index.html':    123.59,
  'sunpath/2027-winter-solstice/index.html':   121.38,
  'sunpath/2028-spring-equinox/index.html':    121.14,
  'sunpath/2028-summer-solstice/index.html':   124.22,
  'sunpath/2028-autumn-equinox/index.html':    123.38,
  'sunpath/2028-winter-solstice/index.html':   121.23,
  // +0.05 (68.75): the same series (js/sunpath-math.js +0.05).
  // -3.27 (65.48): the shared css/styles.css lost the Reliquary's rules (-3.24).
  // -5.20 (60.28): the walker in the margin went home, and left css/styles.css and js/main.js lighter; with 1.15 of earlier drift.
  'moonpath/index.html':                        59.66,
  // +9.39: traces real glyphs. css/traces-glyphs.css (2.71), js/traces-cairn.js
  // (3.74), js/traces-glyphs.js (2.18) and the inline wisp (1.35), less the
  // rules this removed from styles.css. The seven cairn paintings (20.1 KB
  // gzipped) and the seven chimes (188 KB) are fetched assets and so are
  // invisible here — at rest a visitor pulls one painting, and only a visitor
  // who climbs to eternal pulls all of it.
  // +9.20: the hidden clearing. Most of it is js/clearing-core.js carrying
  // the app's real seek-clearing glyph path (9.2 KB raw, ~2/3 of the delta
  // gzipped); the rest is js/clearing.js — including measured placement,
  // which walks each zone for a content-free band rather than trusting a
  // curated offset — the inline styles, and the rider's seasonal breath.
  // Same trade traces made: the app's actual drawing, priced in the open,
  // not a lighter imitation.
  // The walk story (docs/superpowers/specs/2026-09-24-one-walk-story-design.md),
  // +31.60 over 83.50 in all: index.html +5.06, css/walk-story.css 15.32,
  // js/walk-story.js 6.70, js/walk-story-core.js 3.73, js/clearing.js
  // +0.42, js/traces-cairn.js +0.24, js/universe.js +0.08, js/main.js +0.06.
  // Step by step:
  // +24.30 (107.80): nine scenes, each with its copy, an HTML phone and its
  // line in two geometries, replace six sections, whose inline CSS went
  // with them (index.html +4.95); the stacked story's stylesheet, then the
  // pinned stage, its easing loop and the pure core (css 11.96, js 4.54,
  // core 2.62); the cairn's demo and the clearing's new zones
  // (traces-cairn.js +0.14, clearing.js +0.05, main.js +0.06).
  // +0.63 (108.43): the dark phones' palette (the app's fog, a black sheet
  // backdrop, the shared page kept light) and the labels' scale moving
  // into the core, where it is tested.
  // +0.63 (109.06): the docked pill's chip tokens, the phone finale's moon,
  // and the line's quieter past on a phone.
  // +0.53 (109.59): a short laptop stage (1366x650, 1280x720) compacts the
  // copy instead of running it into the line.
  // +0.95 (110.54): the walked lines follow the scroll instead of a timed
  // fade, and are veiled where the light theme's ink turns, in the core
  // where both are tested; the sky's crossfade is eased.
  // +1.07 (111.61): star mode clears the stars from behind the story's
  // text and dresses the phones, rail, moon and fog for a starfield; the
  // starfield wraps as the page scrolls (js/universe.js, +0.09).
  // +0.74 (112.35): the frame budget. The clearing's rider reads no layout
  // while the story is pinned (js/clearing.js +0.36), and the story's frame
  // reads the scroll position before it writes (js/walk-story.js +0.13,
  // the core +0.20).
  // +0.80 (113.15): a phone turned sideways and back, or a window
  // narrowed while pinned, keeps its scene (js/walk-story.js +0.36, the
  // core -0.05); the final review's fixes: the skip link hides in its own
  // box, an upright tablet caps its phones by width and docks the pill
  // above the line, and pinning reads a 100svh probe, not innerHeight
  // (css/walk-story.css +0.35, js/walk-story.js +0.16).
  // +0.64 (113.79): the ink turn's rules for the rail and the walked
  // lines (css/walk-story.css +0.08) and the finale's line on sharing
  // (index.html +0.02); between 721 and 1000px wide the pill docks where
  // the line, the rail and the traces leave it room, the phones stand
  // clear of it, and a narrow short stage widens the finale's column
  // (css/walk-story.css +0.53).
  // +0.20 (113.99): every stage from 721 to 1920 wide and 560 to 1200 tall
  // keeps the pill, the phones and the finale clear: a smaller corner pill
  // up to 1140px, the Honor phone capped by width, a frame no wider than
  // the line past 16:9, and the finale compacted on short and wide stages
  // (css/walk-story.css +0.20).
  // +0.54 (114.53): the code review's fixes. A reader past the story
  // keeps their distance from its end across a resize, a pin and an
  // unpin (js/walk-story.js +0.43); a reader's own stone cancels the
  // cairn's pending demo (js/traces-cairn.js +0.10); inline SVG is an
  // obstacle to the clearing (js/clearing.js +0.01).
  // +0.36 (114.89): a link to a scene lands on it, on load and on a
  // change of address, and a modified click on the rail or the pill
  // keeps its browser meaning (js/walk-story.js +0.36).
  // +0.21 (115.10): the skip link lands a pixel past the story's end, so
  // the story leaves, and leaving gives the page's walker and distance one
  // scroll to catch up on (js/walk-story.js +0.22).
  // +13.04 (128.14): the field — the hero's ink painting of susuki grass
  // under the real moon (js/hero-field.js 7.94, the WebGL and its four
  // shaders; js/hero-field-core.js 4.67, the sky, path, layout and
  // palette, tested; css/hero-field.css 0.65). The dots it replaces leave
  // with it (js/main.js -0.16, css/animations.css -0.22), and the moon
  // toggle's terminator fix costs every page with a toggle +0.16
  // (js/moon.js). Raw WebGL, no library.
  // +1.28 (129.42): your movement is wind — eight gusts in place of the
  // brush, the scroll's gust up the path, and their tested model
  // (js/hero-field-core.js +0.72, js/hero-field.js +0.44); and the link
  // card's moon hook and image alt, which stayed under the drift (+0.15).
  // +1.77 (131.19): the season's own field — winter's snow, spring's
  // petals and summer's fireflies, drawn by one instanced pass computed
  // on the GPU from time (js/hero-field.js +1.26), and each season's
  // shape and particles, tested (js/hero-field-core.js +0.50).
  // +1.10 (132.29): what drifts is blown, not bounced — each flake, petal
  // and firefly keeps a velocity a gust accelerates and that settles back
  // to the wind from wherever it was left (js/hero-field-core.js +1.28);
  // the shader now only draws them where they are (js/hero-field.js -0.17).
  // +1.03 (133.32): a lantern for each person walking now, from the stats
  // the trail already fetches (index.html +0.09), drawn between the grass
  // beyond it and the grass before it (js/hero-field.js +0.56), with its
  // count and walk tested (js/hero-field-core.js +0.37).
  // +0.64 (133.96): your path wears in — one count per local day you come,
  // on this device, reaching the path farther and treading its verge wider
  // (js/hero-field-core.js +0.38, js/hero-field.js +0.25).
  // +1.25 (135.21): meteors on shower nights — the year's seven showers and
  // their radiants, the night that runs past midnight, the hero's line
  // naming the shower (js/hero-field-core.js +0.66), and the streak in
  // the sky shader with its rare schedule (js/hero-field.js +0.59).
  // +2.23 (137.44): in praise of shadows — the light shown by the dark it
  // falls on: the key light and its lane, the ink-wash sky with the words
  // held readable on it, the lanterns' projected light, all tested
  // (js/hero-field-core.js +0.84); the shading, rims, silhouettes, wash,
  // vignette and the low sun's core in the shaders (js/hero-field.js +1.39).
  // +1.04 (138.48): the inscription and its seal — the app's mark cut white
  // out of a vermilion seal, inline so it costs no request (index.html),
  // the inscription's layout (css/hero-field.css); the app-icon tile's
  // rules leave the shared stylesheets with it.
  // +0.82 (139.30): the tab wears the theme — the icon and theme-color
  // swap in the shared js/main.js (+0.33, which every page with the toggle
  // carries, under the drift); be still and your own lantern is lit, and
  // the link card's alt (js/hero-field-core.js +0.25, js/hero-field.js
  // +0.14, index.html +0.10).
  // +1.45 (140.75): clouds across the moon — each night's weather, the
  // drift and the veil, tested (js/hero-field-core.js +0.65); the ink-wash
  // bands, their silver lining, the veil dimming the lane, and a lantern's
  // haze in the air with its glow faded inside its sprite (js/hero-field.js
  // +0.80).
  // +0.90 (141.65): geese across the moon — the migrating seasons, the
  // skein's V aimed over the moon, tested (js/hero-field-core.js +0.36);
  // the geese drawn far off as beating wings (js/hero-field.js +0.54).
  // +6.68 (148.33): the path becomes the story's line — the route from the
  // path's mouth down the margin to the trailhead, the brush, and how far
  // it is drawn, tested (js/path-line-core.js +3.89); its two SVGs, one on
  // the page and one held in the story's first scene, eased with the
  // story's own scroll (js/path-line.js +2.52); its ink, the room below
  // the field and the phone's gutter (css/hero-field.css +0.26).
  // +1.14 (149.47): each whisper wears its energy again, as a wash of
  // colour behind ink words that blooms in, breathes, and glows like a
  // lantern at night (css/hero-field.css +0.71, now also holding the seven
  // energies' hues, moved out of the shared css/styles.css -0.25), shaped by
  // the whisper's own words (js/hero-field-core.js +0.38) and carried by the
  // gust in its hue (js/hero-field.js +0.25).
  // +0.85: the seal's drawing moved into js/seal-core.js so the walker build can press it in node; the core also carries the moon-mark and labels() parameters, so it is slightly more than moved code.
  // +9.01 (159.33): scene 09 · Others, the fan of twelve walkers, drawn
  // inline twice (a wide fan and a phone's, 33 KB raw, 6.85 KB gzipped,
  // most of it the twelve branches curling into their real routes), its
  // stylesheet (css/walkers-scene.css +1.36), and the tenth scene's own
  // copy and rail link (index.html +0.5).
  // +2.59 (161.92): scene 09 comes alive — the halo's blur, the caption,
  // the inked branches, the whisper's mote and the footsteps' light
  // (js/walkers-scene.js, 1.68 gzipped; the rest of the +2.59 is the
  // stylesheet's additions and the fan's per-row first lines, blur filters
  // and mote path id).
  // +0.82 (162.74): the plan-4 review's fixes, all in the fan's inline markup — each row now carries its walk date and name (for "Today, <Name> walks."), and each link its walker; less the unused whisper ids and umami attributes. The script and stylesheet are separate files, not in this figure.
  // +1.59 (164.33): the trail's labels keep clear of each other, the
  // markers, the line and the head, now that St. Olav Ways (643 km) joins
  // the Camino de Santiago (764) and del Norte (788) in one crowded stretch.
  // The trail's geometry and label layout move out of the inline script
  // into js/collective-trail.js (1.93 gzipped, tested in node), loaded by
  // this page only, so /now's shared js/collective-routes.js stays as it was.
  // +1.00: sky treatments and the star reveal, lantern wakes, and the climb into the field.
  // +1.16: the optional Camino sky, painted from two baked darkness samples.
  // +1.19: the found whisper and the Camino wash along the start of the walk.
  // +0.89: twelve excerpts keyed to the walkers' calendar, with a folded paper note.
  // +0.25 (168.82): the door to /walk — the horizon-duck's view transition (css/walk-story.css +0.13); the rest is drift from earlier content commits.
  // -8.50 (160.32): the Reliquary folds into the walk story — seven photos ride the line and scene 07's summary pins them (css/walk-story.css +0.18), less the section (index.html -2.46, its photo markup and copy net of the photos now on the line), js/reliquary.js (-2.97) and its rules in the shared css/styles.css (-3.24).
  // -3.30 (157.02): the goshuin presses into scene 07's ring, baked from the story's walk in both geometries (index.html +0.86, net of the section and its styles; css/walk-story.css +0.07), so the page no longer loads js/seal.js (-1.43) or js/seal-core.js (-2.86).
  // +3.07 (160.09): walk with sound — the story plays the hours it walks through, from the app's recordings, with the bell at stillness and a whisper in Traces (js/walk-story-sound.js +3.19, which must be on the page before the press, since iOS starts audio only inside the gesture; the scenes' sound table in js/walk-story-core.js +0.77; the button's ink in css/walk-story.css +0.27; the story's scene events in js/walk-story.js +0.09), less the soundscape section, its player and its styles (index.html -1.24).
  // -0.78 (159.31): the palette's swatches go and the season's haiku, unboxed, closes the walk with its poet; the seasonal-engine line moves to the footer (index.html -0.53; the swatches' rules in the shared css/styles.css -0.23 and their highlight in js/main.js -0.06; js/hero-field-core.js +0.04, its palette's note).
  // +0.73 (160.04): the footprints become bare soles pressed in ink — one sole and three grains drawn once, twelve prints that press in and settle, their rules moved here from the shared stylesheet (index.html +0.84, css/styles.css -0.10).
  // +5.47 (165.51): where we are today — the collective trail draws the day's real road with the lantern where everyone's km reach, the place and its question, and a passport of every road and horizon (js/collective-trail-view.js +6.40, new, which also now owns the /api/now fetch the hero's lanterns hear; the core, rewritten from the sine trail's layout, js/collective-trail.js +0.72), less the sine trail's inline script and styles (index.html -1.67). The roads themselves (assets/trail-roads.json) are fetched only when the section is near.
  // +3.50 (169.01): the trail keeps time — since your last visit, how far and between which places, inked warmer on the road; the lantern's hour and light where it stands (the sun's altitude there, the moon's phase); tomorrow's road (js/collective-trail.js +2.30, js/collective-trail-view.js +0.88, index.html +0.32).
  // +2.63 (171.64): the streak becomes its days, each in that day's photographed sky (assets/sunpath/sky-days.json, fetched with the roads), read by touch, pointer or arrow keys, with the turnings linked and the last visit marked; the flame goes (js/collective-trail.js +1.15, js/collective-trail-view.js +0.97, index.html +0.52).
  // +2.48 (174.12): the walk's photos open whole again, as the Reliquary's did — a tap on a photo the line has reached, or on scene 07's summary, opens it in a lightbox with how far into the walk it was taken, the arrows stepping through all seven (js/walk-story-relics.js +1.47; css/walk-story.css +0.71, with the pinned scenes letting a tap through; index.html +0.28). The photos themselves (assets/reliquary/full/*.webp, 89–254 KB) load only when opened.
  // +2.61 (176.73): scene 07's "See the seven photos" (+0.31), and each photo pinned where it was taken — a foot on the line, an ink stem, its distance beside it, surfacing as a sepia print that develops, the newest drifting in its circle (index.html +0.50 net of the button; css/walk-story.css +0.44; js/walk-story-alive.js +1.34, new, which chooses the newest and will carry the story's other ambient life).
  // +1.25 (177.98): wet ink — the walked line's last stretch swells toward the walker and dries as it goes, or in place when the reader stops — and the walk waits for the reader: the walker shifts its weight, the newest photo's ripple pulses once (js/walk-story-alive.js +0.78, css/walk-story.css +0.47).
  // +1.52 (179.50): the line wears its sky — dew on the walked line at dawn, motes in the golden hour, fireflies at dusk and night, a handful laid along the part walked, on the scene on stage only (js/walk-story-alive.js +1.23, css/walk-story.css +0.30).
  // +4.59 (184.09): the lightbox made of the walk — a photo never shows the last one first (+0.33); it opens in the sky of the scene it was taken in, grows out of the pin tapped and goes back into it, stands as its sepia print and develops, drifts, steps by arrow, key, swipe or the seven pins on scene 07's route inked to it, and closes on a brush ensō (js/walk-story-relics.js +2.65, css/walk-story.css +1.25, index.html +0.69).
  // +0.52 (184.61): the story's links end in their own marks, none with an emoji form (⁂ ⌘ ► ❦ for ↗), the apps' versions sit beside their source, and the newest release by its name under the footer's store badges, baked from GitHub by scripts/bake-app-releases.mjs (index.html +0.52).
  // +1.41 (186.02): the stretch walked while you were away is mended like a cracked bowl — wet red lacquer the visit it appears, gold dust settling and drying to gold the visit after, said in one line (js/collective-trail.js +0.55, js/collective-trail-view.js +0.29, index.html +0.57).
  // +1.76 (187.78): the moon's scene — the walked line lifts and becomes the painted ridge (js/walk-story-lift.js, css/walk-story.css); the painting's six layers (190 KB of WebP) load only near it
  // +1.48 (189.26): the finished painting asks for a line back (js/walk-story-draw.js, css/walk-story.css); the paper and the brush (js/draw-core.js, js/sheet.js, js/home-sheet.js) load only once it is touched
  // +1.95 (191.21): the moon we all walked hangs under the collective trail once a few nights of walks are in it (js/trail-moon.js, index.html); its brush loads only then, near the screen
  // +0.73 (191.94): kilometers or miles is one choice for the trail's numbers and the moon's, kept for the next visit (js/units.js)
  // +0.24 (193.83): the film and the walker who opens it (js/film.js, css/film.css), less the walker in the margin.
  // -1.18 (192.65): the little Sun Path globe went (js/home-sunpath-teaser.js, css/styles.css) and today's road as a fractal came
  // (js/home-spiral.js 1.77). What draws it, 13.6 KB with /within's core and brush, and its road, 5 KB, load only as it nears.
  'index.html':                                 192.65,
  // +1.35 (49.08): the walk's pure core — rest folding, header copy, seals, kanji (js/walk-core.js +1.70, js/walk.js -0.29).
  // +1.03 (50.11): a long rest is one still place — the stillness card, its turning lines and the inked ring (js/walk.js +0.77, css/walk.css +0.26).
  // +1.18 (51.29): finished pilgrimages close into seals that unfold their path (js/walk.js +0.95, css/walk.css +0.23).
  // +0.14 (51.43): an origin line true for any path, and a one-word name seal (js/walk-core.js +0.5, js/walk.js -0.3).
  // +0.11 (51.54): the review's pass — the unfolded chapter reads left-aligned, a bad seal row can't blank the page, reduced-motion steps are announced (js/walk.js +0.1, css/walk.css +0.0, walk.html +0.0).
  // -0.37 (51.17): kanji come only from the feed now that it carries them — the page's own table goes (js/walk-core.js -0.37).
  // +17.12 (68.29): the opening — the duck's own sky, moon, weather and pose at the real hour where it is (js/sunpath-math.js +13.62, now loaded for the sun and moon; js/walk-core.js +2.20; js/walk-opening.js +0.96; css/walk.css +1.52; walk.html +0.08), less the map watermark, seasonal drift and breathing overlay it replaces (js/walk.js -1.28).
  // +1.08 (69.37): the review's fixes — the moon shaded for its sky and kept above the words, a link out leaves the duck behind, the opening waits for its hour, a stale feed claims nothing (js/walk-opening.js +0.60, js/walk-core.js +0.32, css/walk.css +0.12, js/walk.js +0.05).
  // +13.48 (82.85): the unroll — the current pilgrimage as a hand-scroll (js/walk-scroll.js +6.53, js/walk-scroll-core.js +4.06, css/walk-scroll.css +2.25, walk.html +0.29 for its section and ink filters, js/walk.js +0.11 to mount it).
  // +2.19 (85.04): the review's pass — words stand above their own places on a stretched road, a mid-road miss stays in order, the reader keeps their day across a re-pin or unpin, focus never shifts the stage (js/walk-scroll-core.js +1.08, js/walk-scroll.js +1.10, js/walk.js +0.01).
  // +1.49 (86.53): what rubberduck-walk now publishes — a rest names what the duck watches and keeps what it heard, the blank paper counts the moons to the almanac's departure, and the footer offers its Atom feeds and calendar (js/walk-scroll-core.js +0.67, js/walk.js +0.28, js/walk-scroll.js +0.25, walk.html +0.22, css +0.05, js/walk-core.js +0.03).
  // -13.91 (72.62): the road — each day a station beside a self-inking brush, in place of the hand-scroll and the journal (js/walk-road.js +6.78, js/walk-road-core.js +4.03, css/walk-road.css +3.24; js/walk-scroll.js -7.90, js/walk-scroll-core.js -5.83 and css/walk-scroll.css -2.29 leave, js/walk.js -8.37 with the journal, its corner seal and the seal book, css/walk.css -3.30, walk.html -0.39).
  // +1.07 (73.69): the shelf — finished roads that unfurl below the duck's own (js/walk.js +0.74, css/walk-road.css +0.29, walk.html +0.04).
  // +1.27 (74.96): the hero's choices, pure — what the duck watches, each sacred place's mark, what lives in the sky, the ridges from the road's ground, what lies next and when night darkens the page (js/walk-core.js +1.27).
  // +3.95 (78.91): the hero — the road's real hills, its sacred places and lamps, what the duck watches, the place in kanji and what lies next (js/walk-opening.js +2.90, css/walk.css +1.07, walk.html +0.11, js/walk.js -0.13).
  // +3.13 (82.04): the hero's living sky — stars and their falling, the falls' water, the season's drift (js/walk-sky-life.js +2.61, js/walk-opening.js +0.48, walk.html +0.03, css/walk.css +0.01).
  // +0.57 (82.61): night follows the duck for the visit, star mode silences the opening's own stars, and stars behind the words are faint rather than gone (js/walk-opening.js +0.49, js/walk-sky-life.js +0.08).
  // +0.91 (83.52): the polish pass — the moon through the weather, a gentler bend onto the track, a paper fade under the top bar, keyboard rings and 44 px targets, readable footer, a heading per finished road, six-kanji seals, the falls drawn for the dark they are on, the hills fading into the paper (css/walk.css +0.39, js/walk-opening.js +0.15, js/walk-core.js +0.11, css/walk-road.css +0.10, js/walk.js +0.09, js/walk-road.js +0.08).
  // +0.61 (84.13): the final review's fixes — a rest as tall as its tallest day so stepping moves nothing, the same sky across a resize that changes nothing, the toggle's moon drawn for the theme it shows, place kept by a cut (js/walk-road.js +0.24, js/walk-sky-life.js +0.16, js/walk-opening.js +0.15, css/walk-road.css +0.05).
  // +0.13 (84.26): the deferred pass — the duck's glyphs pressed into the ink's tone, no transitions under reduced motion, a road that cannot be drawn says so, resting Next holds only what is next (css/walk-road.css +0.10, js/walk-opening.js +0.02, js/walk.js +0.01).
  // +1.20 (85.46): the alive round's cores — tonight's meteor shower, the sun's bearing, one wind for the sky, what passed between days, the brush's widths and ribbon, a wash per province (js/walk-road-core.js +0.98, js/walk-core.js +0.87), less night taking the page from the visitor's theme (js/walk-opening.js -0.64).
  // +5.29 (90.75): the duck, drawn — a layered SVG with poses, a bow, a lantern and snow, in the hero as the link to chiefrubberduck.com (js/walk-duck.js +3.34, css/walk-duck.css +1.06, js/walk-opening.js +0.53, walk.html +0.03), and the theme-true skies, a wash on the visitor's paper at every hour (css/walk.css +0.33).
  // +3.09 (93.84): the hero arrives — far to near through haze, a mist the cursor parts, the ranges at their own depths, the sun and moon as lights with a bloom, tonight's phase and shower beneath (js/walk-opening.js +2.01, css/walk.css +1.06, walk.html +0.01).
  // +2.11 (95.95): one wind through the sky — shooting stars (more on a shower's nights), geese or swallows, a cloud crossing the light, motes the lantern warms, a tap's ink ring, the duck looking up at each (js/walk-sky-life.js +1.54, js/walk-opening.js +0.63), the cedars swayed by the wind instead of their own loop (css/walk.css -0.05).
  // +1.62 (97.57): Listen — bells synthesized on request and the falls' hiss, no audio files and no audio context before the press (js/walk-sound.js +1.29, js/walk-opening.js +0.15, css/walk.css +0.14, walk.html +0.03).
  // +1.07 (98.64): the road is a brush from the duck's feet — a path drawn down from the hero into the first station, a ribbon that pools and swells with dry edges and bristles, pale in the dark, a wet bead at its tip (js/walk-opening.js +0.87, css/walk.css +0.17, js/walk-road.js +0.03, css/walk-road.css +0.01, walk.html +0.01), less the road's own duck link (js/walk.js -0.02).
  // +2.32 (100.96): the duck walks the road with the reader — a henro at the ink's front that sits in each rest's ensō and bows at the foot, seals that stamp with a halo as the ink arrives, words that write themselves in, sacred places across the stroke; a jump inks without the show (js/walk-road.js +1.85, css/walk-road.css +0.42, walk.html +0.05, js/walk.js +0.01).
  // +1.58 (102.54): time and the road's end — a quiet note of the days that passed and the season begun, its kanji beside the stroke, an ensō at the road's foot the walker settles in, the province's wash, region names whole in one column (js/walk-road.js +1.08, css/walk-road.css +0.34, js/walk.js +0.14, walk.html +0.02).
  // +0.83 (103.37): the alive round's review fixes and polish — the path draws in during arrival, a smooth jump inks without the show, Listen and the way back readable over the light theme's dusk and night, focus rings never clipped by the write-in, the door lands the duck where it stays, the sky's events behind the words, star mode's universe behind the hero (js/walk-road.js +0.18, css/walk.css +0.18 and +0.16 in the polish, walk.html +0.15, js/walk-opening.js +0.13, css/walk-road.css +0.04, js/walk.js +0.01).
  // +0.66 (104.03): the alive round's deferred pass — what passed between days read in the list, a season's kanji standing off a sacred place's name, the wash lifting past the road's foot, the falls' hiss fading without a click, Listen offered only once it can sound, a shower named in the moon's label, the still sky repainted on a theme switch (js/walk-road.js +0.34, js/walk-sound.js +0.11, js/walk-opening.js +0.07, css/walk-road.css +0.06, js/walk-road-core.js +0.03, js/walk-sky-life.js +0.02, walk.html +0.01).
  // -3.16 (100.87): the shared css/styles.css lost the Reliquary's rules (-3.24); net of +0.08 of earlier drift.
  // -5.20 (95.66): the walker in the margin went home, and left css/styles.css and js/main.js lighter; with 1.15 of earlier drift.
  'walk.html':                                  95.04,
  // -3.16 (31.23): the shared css/styles.css lost the Reliquary's rules (-3.24); net of +0.08 of earlier drift.
  // -5.20 (26.03): the walker in the margin went home, and left css/styles.css and js/main.js lighter; with 1.15 of earlier drift.
  'guide.html':                                 25.41,
  // -3.16 (29.09): the shared css/styles.css lost the Reliquary's rules (-3.24); net of +0.08 of earlier drift.
  // -5.20 (23.88): the walker in the margin went home, and left css/styles.css and js/main.js lighter; with 1.15 of earlier drift.
  'compare.html':                               23.88,
  // -1.73 (18.95): the walker in the margin went home, and left css/styles.css and js/main.js lighter.
  'found.html':                                 18.95,
  // -3.57 (16.67): the shared css/styles.css lost the Reliquary's rules (-3.24); net of -0.33 of earlier drift.
  // -2.07 (14.60): the walker in the margin went home from css/styles.css; the film is offered here.
  'press.html':                                 14.60,
  // +2.29: the policy says what the apps actually send. An audit of every
  // outbound call found the old page wrong on whisper lookups, weather
  // precision, the collective token, sharing, feedback, the podcast and
  // six unnamed third parties. All of it is text; a shorter page would
  // have to leave one of those out again.
  // -3.32 (18.73): the shared css/styles.css lost the Reliquary's rules (-3.24); net of -0.08 of earlier drift.
  // -2.32 (16.41): the walker in the margin went home, and left css/styles.css and js/main.js lighter.
  'privacy.html':                               16.41,
  // -3.46 (15.96): the shared css/styles.css lost the Reliquary's rules (-3.24); net of -0.22 of earlier drift.
  // -2.32 (13.64): the walker in the margin went home, and left css/styles.css and js/main.js lighter.
  'terms.html':                                 13.64,
  'seek.html':                                  16.91,
  // Draw a walk. The brush (js/brush/, js/draw-worker.js, js/draw-paint.js: 36 KB) loads only once someone draws.
  // +4.29 (14.62): a drawing can be sent as a letter, and is painted a part at a time (js/draw.js, js/draw-core.js, css/draw.css, draw.html).
  // +0.72 (15.34): the brush and the print moved to js/sheet.js, shared with /moon, and links go through plgr.im.
  // +0.67 (16.01): the paper that the ink soaks into moved to js/sheet.js, shared with the homepage, and a line begun there is opened here.
  'draw.html':                                  16.01,
  'letter.html':                                15.90,
  // The moon we all walked. Its brush (js/moon-worker.js, js/moon-paint.js, js/brush/) loads beside the page.
  // +2.71 (14.25): js/sheet.js now holds the paper too, which this page does not use.
  // +0.78 (15.03): and it is kept here too (js/units.js, js/moon-page.js).
  'moon.html':                                  18.90,
  // The walk inside the walk: the roads' math (js/within-core.js 10.61), what is on the paper (js/within-scene.js 5.75), the brush on
  // the graphics card (js/within-gl.js 5.09), pictures, prints and films to keep (js/within-keep.js 2.44), the reader of .pilgrim files
  // (js/pilgrim-file.js 2.03), the page (js/within.js 10.75, css/within.css 3.02) and /walk's bells.
  // A road is another 2 to 8 KB, one at a time, and a made-up year 100 KB, only if asked for.
  // +14.53 (30.12): touching a place, a road that grows, snow, two people, the wander, and what can be kept.
  // +3.08 (44.65): the patterns and the buttons are drawn, most patterns from their own curves.
  // +0.92 (47.73): the nine roads named in words, and what the page is told to machines.
  // +1.62 (48.65): a film has its bells.
  'within.html':                                50.27,
  // The labyrinth in sand: the windings, the paths, the heights of the sand and the stones, and the one for the ground
  // (js/labyrinth-core.js 9.82), the graphics card (js/labyrinth-gl.js 7.32), the page (js/labyrinth.js 8.71, css/labyrinth.css 2.68,
  // the document 3.73), what falls from the trees (js/labyrinth-leaves.js 3.11) and the lesson with the stick (js/labyrinth-ground.js 3.14).
  // The worker reads the core again from the cache; a road is another 2 to 8 KB, one at a time.
  'labyrinth.html':                             38.91,
  // The film's own page: its paper, js/film.js and css/film.css. The films (5 MB each) come only when asked for.
  'film.html':                                 6.93,
  // The year scroll. Its twelve paintings (740 KB) are pictures and load as they near the screen.
  // +18.82 (6.81): you can fall through it, each month painted inside the last: the page (js/year-fall.js 8), what moves in it (js/year-air.js 5)
  // and where everything is (js/year-way.js 2.5), loaded only when someone falls in. So are its paintings, half a MB a month.
  'year.html':                                  25.63,
  // +2.67: the lantern, hour-specific prompts, and the pocket view.
  'now.html':                                   12.30,
  // +6.78 (12.02): a broken link is a real break, so the 404 mends one — a tea bowl broken along the address's own cracks draws together, red lacquer seeps down them, gold dust settles and they turn gold (js/kintsugi.js +3.65, js/kintsugi-view.js +1.57, css/404.css +1.25; +0.32 of earlier drift). Still the lightest page on the site.
  '404.html':                                   12.02,
  // Twelve Walkers (2026-11-29): a chapter is its prose, margin notes, the
  // walker's seal and assembled prompt inline, plus css/walkers.css and
  // js/walkers.js shared by the twelve. Sarah is pinned
  // separately below, as a story page. John (Plan 2) is the first real
  // chapter: ~1,400 words of prose and notes, +2.8 KB over the placeholder.
  // +0.4 (2026-11-30): css/walkers-base.css — the shared back link and no block underlines.
  // +35.49 (2026-11-30, Plan 3 Task 4): John becomes a story page. Frick Park's
  // streets and creeks inline (26.5 KB gz of the 39.6 KB HTML, the basemap
  // cut to its 60 KB budget nearest-first), plus walkers-story.css/js and the core.
  // +0.48: overview framing in the free region and the long-overview fade (walkers-story.js/css, core).
  // -2.32 (68.47): the walker in the margin went home, and left css/styles.css and js/main.js lighter.
  'walkers/john/index.html':                    68.47, // -3.00 (the shared css/styles.css lost the Reliquary's rules (-3.24); net of +0.24 of earlier drift; was 73.79), earlier +2.07 (Plan 5 Task 1, the story on a phone: js/walkers-story.js +1.08 for bubbles measured once and placed between the card text and the phone, place names faded under the cards by projection, the back link sent away at the close; js/walkers-story-core.js +0.38 for the two pure helpers; css/walkers-story.css +0.50 for the 55svh card gap, the ghost halo and the screen-width phone ghost; the document +0.03 for the halo's copy of the route; the rest is earlier drift); +0.29 (Plan 3 Task 8: the Home status-bar clock and the fitted no-JS plate in walkers-story.js and the core, ~+0.15; the rest is shared walkers-story.css/js drift from Tasks 6-7 that stayed under the allowance; was 71.43)
  // Plan 2 chapters (2026-11-29/30): real prose replaces Sarah's placeholder;
  // each chapter is ~35–36 KB, almost all of it shared css/js.
  // -2.31 (69.29): the walker in the margin went home, and left css/styles.css and js/main.js lighter.
  'walkers/maya/index.html':                    69.29, // -2.99 (the shared css/styles.css lost the Reliquary's rules (-3.24); net of +0.25 of earlier drift; was 74.59), earlier +2.27 (Plan 5 Task 1, the story on a phone: js/walkers-story.js +1.08 for bubbles measured once and placed between the card text and the phone, place names faded under the cards by projection, the back link sent away at the close; js/walkers-story-core.js +0.38 for the two pure helpers; css/walkers-story.css +0.50 for the 55svh card gap, the ghost halo and the screen-width phone ghost; the document +0.03 for the halo's copy of the route; the rest is earlier drift); +0.24 (Plan 3 Task 8: the Home status-bar clock and the fitted no-JS plate in walkers-story.js and the core, ~+0.15; the rest is shared walkers-story.css/js drift from Tasks 6-7 that stayed under the allowance; was 72.08), earlier +36.40 as a story page (Plan 3 Task 5): the OSM basemap is ~22.5 KB gz, plus the phone screens, the meditation pins and segments and the story markup; was 35.68
  // Sarah is the first story page (2026-11-30): the document (31.36 KB gz)
  // carries her basemap (Stillwater's streets and the St. Croix, ~17.90 KB gz)
  // and the phone's 8 screens. css/walkers-story.css (+6.44) and
  // js/walkers-story.js (+3.92) + js/walkers-story-core.js (+1.60) are her
  // story's own assets. No longer loaded: css/walkers.css, js/main.js,
  // js/moon.js and js/store-link.js (−12.54 together).
  // -2.32 (63.20): the walker in the margin went home, and left css/styles.css and js/main.js lighter.
  'walkers/sarah/index.html':                   63.20, // -3.01 (the shared css/styles.css lost the Reliquary's rules (-3.24); net of +0.23 of earlier drift; was 68.53), earlier +2.16 (Plan 5 Task 1, the story on a phone: js/walkers-story.js +1.08 for bubbles measured once and placed between the card text and the phone, place names faded under the cards by projection, the back link sent away at the close; js/walkers-story-core.js +0.38 for the two pure helpers; css/walkers-story.css +0.50 for the 55svh card gap, the ghost halo and the screen-width phone ghost; the document +0.03 for the halo's copy of the route; the rest is earlier drift); +1.86: her basemap re-fetched under the water rule, so the St. Croix is drawn whole instead of as two wedges and the ponds west of town come back (+1.59); the Home status-bar clock in walkers-story.js and the core (+0.14); drift from Plan 3 Tasks 6-7 shared CSS, unrecorded (+0.13); was 64.51. Earlier +0.69 (overview framing in the free region and the long-overview fade (walkers-story.js/css, core); Sarah's own HTML is byte-identical; was 63.82), earlier +0.54 (Plan 3 Task 4 engine fixes: the walked line cut at the puck, the Honor arrival card and Remaining hooks, Honor default screens, narrower streams, lines that thicken on a long route's overview; Sarah's own HTML is byte-identical; was 63.28), earlier +0.61 (Honor light, Seek clearing, sound-button and crossing styles in walkers-story.css, the live reduced-motion listener and light in walkers-story.js, the light helpers in the core; Sarah's own HTML is byte-identical; was 62.67), earlier +0.53 (weather and light: the snow, overcast, cloud-shadow, star, moon and golden layers and the five lights' map tints in walkers-story.css; Sarah's own markup and look are unchanged; was 62.14), earlier +0.74 (every event on the map: the events array, the pin and dawn-segment CSS, the meditate counter hook; was 61.40), earlier +0.75 (walkers-story.css gains the Settings screens: cards, grouped lists, segmented picker; was 60.65, of which Task 6 had already drifted +0.40 unrecorded), earlier +0.90 (walkers-story.css gains the summary sections, the etegami and the seal book; was 59.75), earlier +0.96 (walkers-story.css gains the Honor ways and Seek question screens; was 58.79, +1.22 for the walk-screen variants and Walk Options sheets)
  // +40.72 (2026-11-30, Plan 3 Task 4): Tomás becomes a story page. The 19.6 km
  // stage from O Pedrouzo into Santiago inline (26.2 KB gz of the 45.8 KB HTML,
  // the basemap cut nearest-first to its 60 KB budget from a 2.2 MB full map),
  // plus walkers-story.css/js and the core.
  // +0.28: overview framing in the free region and the long-overview fade (walkers-story.js/css, core).
  // -2.31 (74.51): the walker in the margin went home, and left css/styles.css and js/main.js lighter.
  'walkers/tomas/index.html':                   74.51, // -3.05 (the shared css/styles.css lost the Reliquary's rules (-3.24); net of +0.19 of earlier drift; was 79.87), earlier +2.06 (Plan 5 Task 1, the story on a phone: js/walkers-story.js +1.08 for bubbles measured once and placed between the card text and the phone, place names faded under the cards by projection, the back link sent away at the close; js/walkers-story-core.js +0.38 for the two pure helpers; css/walkers-story.css +0.50 for the 55svh card gap, the ghost halo and the screen-width phone ghost; the document +0.03 for the halo's copy of the route; the rest is earlier drift); +0.29 (Plan 3 Task 8: the Home status-bar clock and the fitted no-JS plate in walkers-story.js and the core, ~+0.15; the rest is shared walkers-story.css/js drift from Tasks 6-7 that stayed under the allowance; was 77.52)
  // -2.31 (71.82): the walker in the margin went home, and left css/styles.css and js/main.js lighter.
  'walkers/amara/index.html':                   71.82, // -2.88 (the shared css/styles.css lost the Reliquary's rules (-3.24); net of +0.36 of earlier drift; was 77.01), earlier +2.33 (Plan 5 Task 1, the story on a phone: js/walkers-story.js +1.08 for bubbles measured once and placed between the card text and the phone, place names faded under the cards by projection, the back link sent away at the close; js/walkers-story-core.js +0.38 for the two pure helpers; css/walkers-story.css +0.50 for the 55svh card gap, the ghost halo and the screen-width phone ghost; the document +0.03 for the halo's copy of the route; the rest is earlier drift); +0.27 (Plan 3 Task 8: the Home status-bar clock and the fitted no-JS plate in walkers-story.js and the core, ~+0.15; the rest is shared walkers-story.css/js drift from Tasks 6-7 that stayed under the allowance; was 74.41), earlier +37.19 as a story page (Plan 3 Task 5): the OSM basemap is ~23 KB gz, plus the phone screens, the event pins and the story markup; was 37.22
  // -2.31 (59.83): the walker in the margin went home, and left css/styles.css and js/main.js lighter.
  'walkers/ben/index.html':                     59.83, // -3.01 (the shared css/styles.css lost the Reliquary's rules (-3.24); net of +0.23 of earlier drift; was 65.15), earlier +2.04 (Plan 5 Task 1, the story on a phone: js/walkers-story.js +1.08 for bubbles measured once and placed between the card text and the phone, place names faded under the cards by projection, the back link sent away at the close; js/walkers-story-core.js +0.38 for the two pure helpers; css/walkers-story.css +0.50 for the 55svh card gap, the ghost halo and the screen-width phone ghost; the document +0.03 for the halo's copy of the route; the rest is earlier drift); +0.17 (Plan 3 Task 8: the Home status-bar clock and the fitted no-JS plate in walkers-story.js and the core, ~+0.15; the rest is shared walkers-story.css/js drift from Tasks 6-7 that stayed under the allowance; was 62.94), earlier +1.24 (his basemap re-fetched so the lakes and ponds west of town keep their shape instead of drawing as shards; was 61.70), earlier +25.82 as a story page (Plan 3 Task 6): the OSM basemap is ~12 KB gz, plus the phone screens (the whisper and stone sheets, a new prompt style), the whisper and cairn pins, the snow layer and the story markup; was 35.88
  // -2.31 (65.23): the walker in the margin went home, and left css/styles.css and js/main.js lighter.
  'walkers/daniel/index.html':                  65.23, // -3.00 (the shared css/styles.css lost the Reliquary's rules (-3.24); net of +0.24 of earlier drift; was 70.54), earlier +2.39 (Plan 5 Task 1, the story on a phone: js/walkers-story.js +1.08 for bubbles measured once and placed between the card text and the phone, place names faded under the cards by projection, the back link sent away at the close; js/walkers-story-core.js +0.38 for the two pure helpers; css/walkers-story.css +0.50 for the 55svh card gap, the ghost halo and the screen-width phone ghost; the document +0.03 for the halo's copy of the route; the rest is earlier drift); +0.23 (Plan 3 Task 8: the Home status-bar clock and the fitted no-JS plate in walkers-story.js and the core, ~+0.15; the rest is shared walkers-story.css/js drift from Tasks 6-7 that stayed under the allowance; was 67.92), earlier +31.89 as a story page (Plan 3 Task 5): the OSM basemap is ~18 KB gz, plus the phone screens (five Settings pages), the whisper wisp and pins, the night layers and the story markup; was 36.03
  // -2.31 (50.84): the walker in the margin went home, and left css/styles.css and js/main.js lighter.
  'walkers/elijah/index.html':                  50.84, // -3.00 (the shared css/styles.css lost the Reliquary's rules (-3.24); net of +0.24 of earlier drift; was 56.15), earlier +2.03 (Plan 5 Task 1, the story on a phone: js/walkers-story.js +1.08 for bubbles measured once and placed between the card text and the phone, place names faded under the cards by projection, the back link sent away at the close; js/walkers-story-core.js +0.38 for the two pure helpers; css/walkers-story.css +0.50 for the 55svh card gap, the ghost halo and the screen-width phone ghost; the document +0.03 for the halo's copy of the route; the rest is earlier drift); +0.18 (Plan 3 Task 8: the Home status-bar clock and the fitted no-JS plate in walkers-story.js and the core, ~+0.15; the rest is shared walkers-story.css/js drift from Tasks 6-7 that stayed under the allowance; was 53.94), earlier +18.01 as a story page (Plan 3 Task 7): the OSM basemap is ~6 KB gz, plus the phone screens (Mark this walk, the elevation summary, Share Journey interactive, the shared card with the Samhain reading, AI Prompts), the two voice pins and bubbles and the story markup; was 35.93
  // -2.32 (71.05): the walker in the margin went home, and left css/styles.css and js/main.js lighter.
  'walkers/grace/index.html':                   71.05, // -3.01 (the shared css/styles.css lost the Reliquary's rules (-3.24); net of +0.23 of earlier drift; was 76.38), earlier +2.04 (Plan 5 Task 1, the story on a phone: js/walkers-story.js +1.08 for bubbles measured once and placed between the card text and the phone, place names faded under the cards by projection, the back link sent away at the close; js/walkers-story-core.js +0.38 for the two pure helpers; css/walkers-story.css +0.50 for the 55svh card gap, the ghost halo and the screen-width phone ghost; the document +0.03 for the halo's copy of the route; the rest is earlier drift); +38.19 as a story page (Plan 3 Task 7): the OSM basemap is ~23 KB gz (Durham's lanes round the peninsula), plus the phone screens (Settings Practice, the reliquary summary, three Share Journey states, a new prompt style), the photo and voice pins, the cloud layer and the story markup; was 36.15
  // -2.31 (59.31): the walker in the margin went home, and left css/styles.css and js/main.js lighter.
  'walkers/priya/index.html':                   59.31, // -3.01 (the shared css/styles.css lost the Reliquary's rules (-3.24); net of +0.23 of earlier drift; was 64.63), earlier +2.07 (Plan 5 Task 1, the story on a phone: js/walkers-story.js +1.08 for bubbles measured once and placed between the card text and the phone, place names faded under the cards by projection, the back link sent away at the close; js/walkers-story-core.js +0.38 for the two pure helpers; css/walkers-story.css +0.50 for the 55svh card gap, the ghost halo and the screen-width phone ghost; the document +0.03 for the halo's copy of the route; the rest is earlier drift); +0.17 (Plan 3 Task 8: the Home status-bar clock and the fitted no-JS plate in walkers-story.js and the core, ~+0.15; the rest is shared walkers-story.css/js drift from Tasks 6-7 that stayed under the allowance; was 62.39), earlier +26.74 as a story page (Plan 3 Task 6): the OSM basemap is ~14 KB gz, plus the phone screens (the whisper sheet, Settings Voice, AI Prompts), the whisper and voice pins, the overcast veil and the story markup; was 35.65
  // +34.98 (2026-11-30, Plan 3 Task 4): Rosa becomes a story page. Stillwater's
  // bluff streets and the St. Croix inline (23.8 KB gz of the 39.1 KB HTML),
  // plus walkers-story.css/js and the core.
  // +0.73: overview framing in the free region and the long-overview fade (walkers-story.js/css, core).
  // -2.32 (68.51): the walker in the margin went home, and left css/styles.css and js/main.js lighter.
  'walkers/rosa/index.html':                    68.51, // -3.01 (the shared css/styles.css lost the Reliquary's rules (-3.24); net of +0.23 of earlier drift; was 73.84), earlier +2.03 (Plan 5 Task 1, the story on a phone: js/walkers-story.js +1.08 for bubbles measured once and placed between the card text and the phone, place names faded under the cards by projection, the back link sent away at the close; js/walkers-story-core.js +0.38 for the two pure helpers; css/walkers-story.css +0.50 for the 55svh card gap, the ghost halo and the screen-width phone ghost; the document +0.03 for the halo's copy of the route; the rest is earlier drift); +0.28 (Plan 3 Task 8: the Home status-bar clock and the fitted no-JS plate in walkers-story.js and the core, ~+0.15; the rest is shared walkers-story.css/js drift from Tasks 6-7 that stayed under the allowance; was 71.53)
  // -2.31 (62.38): the walker in the margin went home, and left css/styles.css and js/main.js lighter.
  'walkers/walter/index.html':                  62.38, // -2.97 (the shared css/styles.css lost the Reliquary's rules (-3.24); net of +0.27 of earlier drift; was 67.66), earlier +2.02 (Plan 5 Task 1, the story on a phone: js/walkers-story.js +1.08 for bubbles measured once and placed between the card text and the phone, place names faded under the cards by projection, the back link sent away at the close; js/walkers-story-core.js +0.38 for the two pure helpers; css/walkers-story.css +0.50 for the 55svh card gap, the ghost halo and the screen-width phone ghost; the document +0.03 for the halo's copy of the route; the rest is earlier drift); +0.17 (Plan 3 Task 8: the Home status-bar clock and the fitted no-JS plate in walkers-story.js and the core, ~+0.15; the rest is shared walkers-story.css/js drift from Tasks 6-7 that stayed under the allowance; was 65.47), earlier +29.16 as a story page (Plan 3 Task 6): the OSM basemap is ~16 KB gz, plus the phone screens (search, a saved prompt style, two Data pages), the three voice pins and bubbles, the cloud layer and the story markup; was 36.31
  // The contents page as a year of plates (Plan 4 Task 2): twelve 4:3 plates
  // cut from each walk's own basemap at a 7 KB budget, plus twelve hidden 40 px
  // seals, plus css/walkers-index.css and js/walkers-index.js. -1.86 against the
  // moon-row page (was 37.69): the page loads no styles.css, walkers.css,
  // main.js or moon.js any more, and the threads and spine are gone.
  'walkers/index.html':                         36.36 // +0.67 (on a touch screen each plate draws its route as it scrolls into view: js/walkers-index.js and css/walkers-index.css; plus the reduced-motion scroll rule walkers-base.css gained in Plan 5, never charged here; was 35.69), earlier -0.14 (final review: the index seals are bare, no tooltip strings or seal-el classes, which gzip had mostly folded already; footpaths now share the plate budget, and the focus ring and screen-reader text add a few lines of CSS; was 35.83. Raw 159,055 -> 144,789 B)
};

// Tight on purpose. gzip is deterministic — the same bytes always give the
// same size — so this is not noise tolerance, it is the width of an edit
// nobody needs to think about. The growth this exists to catch was +2.79 KB.
// The jobs that carry each day's data onto the pages (.github/workflows) set
// it wider: they change no code, and no one is there to raise a number.
const DRIFT_KB = Number(process.env.DRIFT_KB) || 0.50;

// Pinned at full-season weight (KTD15): lighter until their strips fill.
const FULL_SEASON = /^sunpath\/\d{4}-[a-z-]+\/index\.html$/;

let passed = 0, failed = 0;
const failures = [];

function ok(cond, label) {
  if (cond) { passed++; console.log('  ✓ ' + label); }
  else { failed++; failures.push(label); console.log('  ✗ ' + label); }
}

// Absolute AND relative, because the site uses both: the sub-pages write
// `/css/styles.css` and the root page writes `css/styles.css`. A scan that
// matched only the absolute form counted ZERO assets for the landing page
// and called its 22 KB document the whole story. That is the same
// worth-exactly-zero blind spot js/sunpath-budget.test.js has been caught
// by twice, reproduced here on the first draft of its replacement.
//
// Query strings and fragments are cache-busters, not different files.
function referencedFiles(html, pageRel) {
  const dir = path.dirname(pageRel);
  const out = [];
  const re = /(?:src|href)="([^"]+)"/g;
  let m;
  while ((m = re.exec(html)) !== null) {
    let ref = m[1];
    if (/^(?:https?:)?\/\//.test(ref) || /^(?:#|mailto:|data:|tel:)/.test(ref)) continue;
    ref = ref.replace(/[?#].*$/, '');
    if (!/\.(?:js|css)$/.test(ref)) continue;
    out.push(ref.charAt(0) === '/'
      ? ref.slice(1)
      : path.posix.normalize(path.posix.join(dir === '.' ? '' : dir, ref)));
  }
  return out;
}

// Scripts a page names in data-lazy-scripts and injects later (KTD11).
// They never appear as a src, so without this they would weigh nothing.
function lazyFiles(html) {
  const out = [];
  const re = /\sdata-lazy-scripts="([^"]*)"/g;
  let m;
  while ((m = re.exec(html)) !== null) {
    m[1].trim().split(/\s+/).filter(Boolean).forEach(function (src) {
      out.push(src.replace(/[?#].*$/, '').replace(/^\//, ''));
    });
  }
  return out;
}

function weigh(pageRel) {
  const abs = path.join(ROOT, pageRel);
  const html = fs.readFileSync(abs, 'utf8');
  const refs = referencedFiles(html, pageRel).concat(lazyFiles(html));
  const parts = [{ file: pageRel, bytes: zlib.gzipSync(fs.readFileSync(abs), { level: 9 }).length }];
  const missing = [];
  refs.forEach(function (rel) {
    const full = path.join(ROOT, rel);
    if (!fs.existsSync(full)) { missing.push(rel); return; }
    parts.push({ file: rel, bytes: zlib.gzipSync(fs.readFileSync(full), { level: 9 }).length });
  });
  return {
    kb: parts.reduce(function (a, p) { return a + p.bytes; }, 0) / 1024,
    parts: parts,
    missing: missing
  };
}

console.log('\n=== Every page, gzipped (Node zlib, level 9) ===\n');

let siteKb = 0;
const rows = Object.keys(BASELINE_KB).map(function (page) {
  const w = weigh(page);
  siteKb += w.kb;
  return { page: page, now: w.kb, was: BASELINE_KB[page], missing: w.missing, parts: w.parts };
}).sort(function (a, b) { return b.now - a.now; });

rows.forEach(function (r) {
  const delta = r.now - r.was;
  console.log('  ' + r.now.toFixed(2).padStart(7) + ' KB  '
    + (Math.abs(delta) < 0.005 ? '     ' : (delta > 0 ? '+' : '') + delta.toFixed(2))
    + '  ' + r.page);
});
console.log('\n  site total: ' + siteKb.toFixed(0) + ' KB across ' + rows.length + ' pages\n');

// A page that references something that is not there weighs less than it
// should, and the gate reads that as good news. This is the failure mode
// that has bitten the sibling budget test twice.
rows.forEach(function (r) {
  ok(r.missing.length === 0,
    r.page + ': every referenced asset resolves on disk'
      + (r.missing.length ? ' — missing: ' + r.missing.join(', ') : ''));
});

rows.forEach(function (r) {
  const delta = r.now - r.was;
  if (delta > DRIFT_KB) {
    const grew = r.parts
      .map(function (p) { return p.file + ' (' + (p.bytes / 1024).toFixed(2) + ' KB)'; })
      .sort()
      .slice(0, 3)
      .join(', ');
    ok(false, r.page + ' grew ' + delta.toFixed(2) + ' KB to ' + r.now.toFixed(2)
      + ' KB — over the ' + DRIFT_KB + ' KB drift allowance. Heaviest parts: ' + grew
      + '. Update the baseline in js/page-weight.test.js deliberately, or cut something.');
  } else {
    ok(true, r.page + ' is ' + r.now.toFixed(2) + ' KB'
      + (delta < -DRIFT_KB && !FULL_SEASON.test(r.page) ? ' — LIGHTER by ' + Math.abs(delta).toFixed(2)
          + ' KB; lower the baseline to keep the ratchet tight' : ''));
  }
});

// The ratchet has to be able to see growth, and every mistake this family of
// test has made was the same one: the thing it forgot to count was worth
// exactly zero bytes, so the total looked right.
console.log('\n=== The ratchet can see growth (self-test) ===\n');

const probe = fs.readFileSync(path.join(ROOT, 'js', 'sunpath-math.js'));
const plain = zlib.gzipSync(probe, { level: 9 }).length;
const grown = zlib.gzipSync(Buffer.concat([probe, require('crypto').randomBytes(4096)]), { level: 9 }).length;
ok(grown - plain > 3500,
  'adding 4096 incompressible bytes moves the measurement by ' + (grown - plain) + ' B');

// A script a page injects later is a script its reader still downloads.
// The turning pages hold their globe back this way (KTD11), so at least
// one page must declare lazy assets, or this check proves nothing.
const lazyPages = rows
  .map(function (r) { return { row: r, lazy: lazyFiles(fs.readFileSync(path.join(ROOT, r.page), 'utf8')) }; })
  .filter(function (p) { return p.lazy.length; });
ok(lazyPages.length > 0, lazyPages.length + ' pages declare scripts they load later');
lazyPages.forEach(function (p) {
  const weighed = p.row.parts.map(function (part) { return part.file; });
  ok(p.lazy.every(function (f) { return weighed.indexOf(f) !== -1; }),
    p.row.page + ': its ' + p.lazy.length + ' lazily loaded scripts are weighed with it');
});

// Every page in the baseline must still exist, and every page on disk must
// be in the baseline. A page that drops out of this map stops being weighed
// without the total moving.
// EVERY .html, not just index.html. Ten of this site's pages are top-level
// files (walk.html, seek.html, guide.html…) rather than directories, and the
// first version of this check looked only for index.html — so it asserted
// "every page on disk is weighed" while never being able to see them. A
// completeness check scoped to the same convention as the thing it checks
// cannot fail, which makes it decoration.
function discoverPages(dir, acc) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach(function (e) {
    if (e.name.startsWith('.')) return;
    // _src holds chapter sources: fragments the build turns into pages, never served.
    if (['node_modules', 'assets', 'js', 'css', 'scripts', 'docs', '_src'].indexOf(e.name) !== -1) return;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) discoverPages(p, acc);
    else if (/\.html$/.test(e.name)) acc.push(path.relative(ROOT, p));
  });
  return acc;
}
const onDisk = discoverPages(ROOT, []);
const covered = Object.keys(BASELINE_KB).concat(['sunpath/index.html']);
const unweighed = onDisk.filter(function (p) { return covered.indexOf(p) === -1; });
const vanished = Object.keys(BASELINE_KB).filter(function (p) { return onDisk.indexOf(p) === -1; });

ok(unweighed.length === 0,
  'every page on disk is weighed by this file or by js/sunpath-budget.test.js'
    + (unweighed.length ? ' — unweighed: ' + unweighed.join(', ') : ''));
ok(vanished.length === 0,
  'and every page named in the baseline still exists'
    + (vanished.length ? ' — gone: ' + vanished.join(', ') : ''));

console.log('\n=== Summary ===\n');
console.log('passed: ' + passed);
console.log('failed: ' + failed);
if (failures.length) {
  console.log('\nfailures:');
  failures.forEach(function (f) { console.log('  - ' + f); });
}
console.log(failed ? '' : '\nall green');
process.exit(failed ? 1 : 0);
