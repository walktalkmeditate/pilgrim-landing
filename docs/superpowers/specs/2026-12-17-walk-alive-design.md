# /walk, alive: the duck drawn, the hero breathing, the road a brush

**Date:** 2026-12-17
**Status:** Design from an approved prototype, spec awaiting review
**Branch:** `feat/walk-road` (PR #49, not merged); this round lands on the same branch.
**Builds on:** `2026-12-16-walk-road-design.md`. Where the two disagree, this spec wins. Its one reversal is that night no longer forces the page dark.

## Why

The user saw the road page and said:
- the hero lacks the aliveness of walk.pilgrimapp.org and podcast.pilgrimapp.org;
- the whole page must match the theme the visitor chose;
- a region label is cut off;
- the ink trail doesn't look good;
- the duck's link must be chiefrubberduck.com.

They approved all seventeen ideas and asked for the duck to be drawn so it can move. The throwaway prototype (`.superpowers/proto/alive.html`, `alive/*.js`, `alive.css`, `duck.html`, `duck.js`) was approved with "looks great. let's build this and polish it even further."

What makes the reference sites alive is many slow motions linked to each other, a few rare events, a figure that travels with the reader's scroll, and a variable-width brush road that begins in the hero and flows into the page. This round takes those principles and gives them the duck's own character.

## The theme model

- **The visitor's theme is the page's palette, everywhere.** Light, dark and star each style the hero and the road alike. Night no longer forces the page dark: the earlier `followNight` rule and its toggle give-back are removed.
- **The duck's hour decides what is in the sky,** never the palette.
  - Light theme: the hour is a wash on parchment. Dawn is rose and golden hour is amber. Dusk is a violet-ink wash, and night is a deeper ink wash with crisp ink ridges.
  - Dark theme: the night skies as now.
  - Star theme: the universe behind silhouettes.
- **Text keeps the theme's own ink** at every hour. Contrast is tested at every hour in each theme.

## The duck, drawn

**The drawing.** `js/walk-duck.js` draws the duck as a layered SVG traced from `assets/duck/duck-still.png` on its 594-unit grid. The parts are:
- body;
- wings in gassho;
- side wings;
- head with tuft and brows;
- closed eyes and open eyes;
- bill;
- ripples and a ground shadow;
- feet;
- sugegasa hat, kongō-zue staff and bell;
- paper lantern with glow;
- snow cap.

**Poses:**
- `gassho`: meditating, breathing, with a ripple ring each breath on water.
- `walking`: a henro in hat and staff, waddling on its feet.
- `asleep`: head drooped, slow breath.

**Behaviors:**
- `peek(dx, dy)`: an eye opens and the head tilts toward an event in the sky.
- `bow()`.
- `step(phase)`: the waddle, driven by time or by scroll.
- `wind(g)`: the lantern and tuft answer the shared gust.

**Accessories:** a lantern at dusk and night, and a snow cap when it snows.

**In the hero, the duck replaces the PNG.**
- It stands where the road's axis meets the ground line, measured from the line itself.
- It is a link to **https://chiefrubberduck.com**. A tap opens the site in a new tab, and the duck bows, with a bell if sound is on.
- The homepage door's view transition still lands on it.

## The hero, alive

- **Arrival** (about 4 s, far to near): paper, then the hour's sky. The ridges rise through haze, staggered, and the moon or sun fades in. The words ink in one by one, with a blur clearing. The duck settles, the lamps light one by one, and the brush path draws down from the duck's feet. Arrival is skipped when motion is reduced.
- **Haze** lies between the ranges, and two mist bands drift. On a laptop the cursor parts the mist.
- **One shared wind:** a single gust of slow summed sines moves the lantern, the cedars and the drifting motes together.
- **Rare events:**
  - a shooting star every 9–18 s, every 3–9 s on a meteor shower's nights;
  - a V of geese in autumn and winter, or swallows in spring and summer, every 28–60 s;
  - a cloud crossing the moon or sun, dimming the scene.

  The duck peeks at each.
- **The lights:**
  - by day, the sun at its real altitude and azimuth, with a breathing bloom;
  - by night, the moon at its real phase and position, with halo, bloom and slow rays.

  Cloud veils either one to a soft glow, and fog, rain and snow hide it.
- **A note under the moon:** "tonight · waxing gibbous", and during a meteor shower's nights (peak ± 3 days, dusk and night, clear sky), "the Geminids are falling". The note is hidden on phones, where the moon shares the title's row.
- **Motes:** the season's motes are warmed by the duck's lantern when it is lit.
- **Depth:** the ridges shift with the pointer (mouse only) and sink at different rates as the page scrolls.
- **Tapping the sky** leaves a spreading ink ring and scatters the motes nearby.
- **Listen** is off by default. It synthesizes WebAudio bells (pentatonic, inharmonic partials), with no audio files. At the falls it adds a low water hiss. Seals and taps ring.
- **The canvas** runs only while the hero is seen and the tab is visible. Its density is capped at 2, and the same size always gives the same sky.

## The road, a brush

- **One road from the duck to the oldest day.** A ribbon path runs from the duck's feet in the hero, down past the plate, to the first station. It is thin at the duck and swells toward the viewer, and from there it is the road.
- **The brush ribbon:** a variable-width filled ribbon along the elevation sway.
  - Ink pools where each day begins and thins between days.
  - It swells on climbs and runs lighter off the track.
  - It wobbles slightly, its edges are displaced like a dry brush, and faint bristle lines run along its sides.
  - It bleeds where it rained, and carries a wet bead at the tip.
  - In dark and star themes it is a moonlit pale line with a soft glow.
  - It is revealed by chunked clips, and the ink never un-draws.
- **The walker.** A small henro duck walks at the reader's front, eased.
  - It steps only while the page moves, with its gait taken from the scroll position.
  - It sits in gassho inside each rest's ensō, and at the road's foot it sits and bows.
  - It is hidden when motion is reduced.
- **A day's ceremony as the ink arrives:**
  - The seal stamps: it drops, overshoots and settles, a vermilion halo blooms, and a bell rings if sound is on.
  - The words write themselves in, left to right, with a blur clearing.
  - A jump past many days inks them at once, without the show.
- **Sacred places cross the road** as small torii, temple or cross bars drawn across the stroke at their place as the ink reaches them. Names and numbered 番 seals stay beside the stroke.
- **Time passing:**
  - between days with a gap, a quiet note such as "Three days passed.";
  - where the season turns, "…, and winter began.", with a faint season kanji (冬 · 春 · 夏 · 秋) beside it.
- **The ending.** When the ink reaches the oldest day, an ensō draws around 鴨 at the origin line, 鴨 stamps, and the walker bows.
- **The province wash.** A faint tint for the region the ink is crossing (中辺路, 阿波, 土佐 and so on) washes over the page and changes slowly.
- **Region names** are one column, never wrapped, in a box at least as tall as the name.

## Polish beyond the prototype

These are the targets for the build's own polish pass, besides everything the prototype showed.

- **The walker's gait:** alternating steps with a slight lean into the slope, and a pause of a few frames before it sits.
- **The ending's composition:** the ensō centered on 鴨 and sized to the origin line on a phone and on a laptop. The walker settles inside it.
- **The duck at small sizes:** its outline weight and lantern stay legible at 52 px and 128 px.
- **Every hour in every theme** is photographed and read:
  - text contrast is at least 4.5:1;
  - the ridges are visible but quiet;
  - nothing sits on the words.
- **Frame time:** the hero and the road each hold a 95th-percentile frame of at most 20 ms on a laptop and at most 50 ms on a phone throttled 4×. The canvas, walker and stamp animations are included.
- **Reduced motion:**
  - the duck is still, in gassho or asleep;
  - there is no arrival, walker, stamp or write-in;
  - the road is fully inked;
  - the sky is one still frame;
  - the mist doesn't drift.
- **Keyboard:**
  - the duck link and Listen are reachable and show focus rings;
  - Listen announces its state with `aria-pressed`;
  - the stamps and the walker are decorative and hidden from assistive technology.

## Carried over unchanged

Everything not reversed here stays as built:
- the road's stations, rest ensō and steps;
- the shelf;
- the place-keeping on resize, and the rest's fixed height;
- the stale-feed rules;
- Next on the road;
- the bake, the cores and their tests.

## Testing

- **Core** (Node; new pure functions in `js/walk-core.js` / `js/walk-road-core.js`):
  - the meteor shower on a date (each peak ± 3 days, none between);
  - the sun's altitude and azimuth;
  - gap notes (days missing, the season turning, both, none) and their wording;
  - the brush widths (pooling at stations, swelling on climbs, lighter off the track);
  - the region tint, stable for each name;
  - the number words.
- **Structural:**
  - the duck is an `<a>` to chiefrubberduck.com carrying the door's transition name;
  - `followNight` is gone;
  - no `innerHTML`;
  - reduced-motion paths;
  - shared files untouched;
  - the door test updated for the drawn duck.
- **Behavioral** (`check-road.mjs`):
  - the theme is never forced at night;
  - the walker exists and moves with the scroll, sits at a rest, and bows at the foot;
  - stamps fire as the ink arrives;
  - the existing road, rest, shelf and resize checks still pass.
- **Camera:** every hour in light, dark and star, on a phone and a laptop; arrival frames at 0.5 s, 1.5 s and 3 s; the road top, middle and foot; the ending; reduced motion; frame timing.
- **A real iPhone pass,** still owed from the last round.

## Stages

1. **The drawn duck and the theme model.**
   - `js/walk-duck.js` with its poses and behaviors.
   - Theme-true skies, with `followNight` removed.
   - The duck in the hero as the chiefrubberduck.com link.
   - The new pure core functions.
2. **The hero, alive:** arrival, haze and mist, wind, rare events, lights and the note, depth, tapping the sky, Listen.
3. **The road, a brush:** the path from the duck, the ribbon, the walker, the day's ceremony, the crossbars.
4. **Time and endings:** gap notes, season kanji, the ending ensō, the province wash, the region-label fix.
5. **Polish and review:** the targets above, the camera read shot by shot, frame time, and a fresh reviewer.
