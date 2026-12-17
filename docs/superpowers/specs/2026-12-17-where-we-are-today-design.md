# Where we are today — the collective trail, redrawn

2026-12-17 · branch `feat/one-walk-told-once` (after the five "one walk, told once" commits)

## Why

The homepage's collective trail (§10) draws a sine wave across the page and
pins eight route names on it at their lengths, as if they were one road. On a
390px phone those names are about 3px tall. The words under it read like a
dashboard. Meanwhile the data the site already bakes knows each road's real
shape, every stage's start and end, a reflection for every stage, the 88
temples of Shikoku, and each stage's time zone; and the turning pages already
bake a sky photo's colour for every day since 4 May 2026.

## The idea

Everyone's walking, drawn as one pilgrim on today's real road.

1. **Today's road, its real shape.** The road the day's pick names
   (`CollectiveRoutes.chooseEntry`, unchanged), drawn north-up from
   open-pilgrimages' geometry in the walk story's ink. Whole passes already
   walked are a faint trace beneath; the current pass is inked from the start
   to the lantern.
2. **A lantern at a real place.** `total km ÷ road km` gives whole passes and
   the fraction of the current one; the stage that fraction falls in names the
   place: "On our second St. Olav's Way, we're between Hongslo and Heggen."
   The start and end are named on the map.
3. **The place asks its question.** That stage's own reflection
   (`interior.reflection.en`), carried with its stage so nothing depends on
   two lists staying in step.
4. **The passport.** Every road as a small outline of its real shape, with how
   many times we've walked it (×34 … ×1, or a percentage before the first
   time); today's is marked. Tapping one turns the map to that road: the same
   kilometres, laid on a different road. Earth, Moon and Sun are in it too.
5. **Walking now.** When the API reports walkers, small lanterns walk with
   ours; the /now link stays.
6. **Earth, Moon and Sun days** (about one day in five) are drawn true to
   scale: the equator with the arc walked; Earth and Moon 30 Earth-widths
   apart with the lantern a hair off Earth; and the Sun, where everything
   we've walked does not move the lantern a pixel ("No one ever will.").
7. **Since you were last here.** The stretch walked since your last visit is
   inked warmer, with one line naming the towns it runs between. Visits
   within 30 minutes count as one, so a reload keeps the line.
8. **Tomorrow's road.** The pick is deterministic: "Tomorrow, the Kumano Kodō."
9. **The sky over the lantern.** The lantern's place has a real sky now: its
   local time (the stage's IANA zone), the sun's altitude there, the moon's
   phase (js/moon.js), one line and a wash of that light on the map.
10. **The sky band.** "270 days, the path unbroken" becomes the days
    themselves: one thin bar per day of the streak, each in that day's
    photographed sky (`assets/sunpath/sky-days.json`, updated every morning
    by the Daily sky strip Action), plain ink before 4 May and on days
    without a photo. Drag along it for the day and the photo's time. The
    turnings are marked and link to their pages, the next one past the end;
    your last visit is marked too. The photos are one person's sky, never
    the road's, so the band never colours the map or the lantern.

## Honesty rules

- Every position is `total km` laid on a real road's real length. Nothing is
  placed that the numbers do not put there.
- The sky photos colour days, never places.
- The walkers-now lanterns stand for the API's `estimated_active`; they are
  drawn with ours, not claimed to be on that road.

## Data

`scripts/bake-trail-roads.js` reads `../open-pilgrimages` (through
`scripts/open-pilgrimages-source.js`) and this repo's `assets/daylight/<id>.json`
(stage lat/lon/zone) and `assets/sunpath/temples.json`, and writes
`assets/trail-roads.json`: per road, a north-up polyline in a 1000-unit box
simplified stage by stage (so every stage start is a vertex), each stage's
vertex, km, start and end names, reflection, lat/lon and zone, a short name for
the passport, and Shikoku's 88 temples as vertices. Fail-loud and
idempotent, with `--check`, like the other bakes. The page fetches it only
when the section nears the viewport; `assets/collective-routes.json` and the
CDN copy the apps read are untouched.

## Code

- `js/collective-trail.js` (index only) becomes the pure core: passes and
  position, stage and place, since-last-visit step, cosmic geometry, sky
  state, band days. Tested in `js/collective-trail.test.js`.
- `js/collective-trail-view.js` (new, index only, deferred) draws it and
  owns the `/api/now` fetch, the `pilgrim:walkers` event and the footer
  heartbeat that the inline script owns today.
- Map labels are HTML laid over the SVG, so text stays real size at any width.
- Styles stay inline in index.html (index-only), never in `css/styles.css`.

## Out of scope

Elevation; live polling; per-day collective history (the API has none); any
change to /now or the apps.
