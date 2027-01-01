# Pilgrim — A Walking Practice

Landing page for [Pilgrim](https://github.com/walktalkmeditate/pilgrim-ios), a privacy-first iPhone, iPad, and Android app for intentional walking as creative practice.

## About

A single-scroll page designed as a walk itself — six sections from threshold to horizon. Colors shift with the seasons and time of day, the moon phase is real, and scroll distance is tracked as "meters walked."

Built with plain HTML, CSS, and JS. No build step. No dependencies.

## Features

- **The field** — the hero is a living ink painting in raw WebGL: susuki grass combed by gusts, a path that begins under "begin walking", and the real moon (and the sun's warmth) roughly where they stand at your local hour. Your movement is wind (a flick is a gust, a still cursor still air, a scroll a gust up the path), a tap sends a ring of wind out, and scrolling walks you up the path. In daylight, a break in the clouds sends a pool of light over the plumes and across the bend once. The field is the season's — snow and bowed stalks in winter, petals in spring, fireflies on summer nights, plumes in autumn — and a lantern walks the far path for each person walking right now. Your path wears in a little each day you return (counted on your device only), and on the real nights of the year's meteor showers an occasional meteor crosses the sky. A still painting under `prefers-reduced-motion`; the plain hero without WebGL
- **The film** — a walker in a red hat stands under the hero's words. Tapping them washes the page to bare paper and they walk on into a 30-second ink film (`js/film.js`, also at `/film`), which ends by inviting you to draw. The films are made in pilgrim-ios, `docs/app-store/header`
- **Today's road as a fractal** — under the collective trail, the road it shows is wound into a shell (`js/home-spiral.js`), which leads to `/within`: nine pilgrim roads in seven patterns, each place on them open to a touch; your own walks from the app's `.pilgrim` export, growing year by year, or two people's in one whirlpool; and a picture, a print or a short film with its bells to keep. All of it happens in the browser, with nothing uploaded
- **A labyrinth in sand** — `/labyrinth`: hold bare sand for a breath and it becomes one of the 2,773 one-path labyrinths of five to eleven rings, in one of ten outlines from a circle to a lotus, with a pilgrim road wound into it. Every visit opens on a new one, and the one everyone shares that day is a tap away. All of it comes from one number (`js/labyrinth-core.js`), today's from the date. The sand is worked out in a worker and drawn on the graphics card (`js/labyrinth-gl.js`), which also runs the figures in the middle: sacred geometry and the lines of a ringing drum, by turns. There it can also be hummed to: `pitch` finds the note, and the sand takes that note's own shape. The microphone opens only when asked, is let go on the way out, and nothing it hears is recorded or sent. The path and its sand are worked out on a circle and bent to the outline (`bend`, `unbend`). The open sand is raked as water flows, around the labyrinth and around mossy stones cut from facets, with what the season lets fall among them (`js/labyrinth-leaves.js`). At night the hat carries a lantern, under as much moonlight as there is tonight. `#9-k3f9x` in the link is a whole labyrinth, its rings and its number, so one can be sent without anything being stored. Below it, the classical labyrinth is drawn line by line for anyone with a stick (`js/labyrinth-ground.js`)
- **Page cairn** — one stone for each day you come back, laid when you reach the page's end (kept on your device only). Touching it plays a whisper
- **Seasonal color engine** — colors shift based on the current season and time of day
- **Moon phase** — computed from the synodic month cycle, rendered as canvas
- **Time-aware quotes** — different walking wisdom for morning, afternoon, evening, and night
- **Dark/light mode** — respects `prefers-color-scheme` with manual toggle
- **Collective trail** — SVG path that draws itself on scroll, mapped to total distance walked by all pilgrims. Pilgrimage milestones, streak flame, km/mi toggle. Fetches from the counter API.
- **Logo heartbeat** — the footer logo gently pulses when someone walked in the last hour (in the hero, the same signal lights a lantern on the path)
- **Goshuin seal** — generative SVG seal with hand-drawn animation on scroll. Hover elements to see what data shaped each ring, line, and dot. Full SHA-256 hash with shimmer.
- **Seasonal haiku** — Bashō poems on aged parchment card, changes with the season
- **Meditation video** — autoplay loop of the breathing circle embedded in the screenshot journey
- **Soundscape player** — 7 ambient soundscapes with long-press picker, iOS Safari compatible
- **Screenshot parallax** — subtle depth offset on screenshot pairs as you scroll
- **Walking footprints** — divider footprints animate in sequence on scroll
- **Cursor trail** — fading dots follow the mouse on desktop (respects prefers-reduced-motion)
- **App Store previews** — two 30s videos embedded on the press page
- **Scroll distance tracker** — converts scroll pixels to "meters walked"
- **Accessibility** — semantic HTML, `prefers-reduced-motion` support, ARIA labels

## Development

Open `index.html` in a browser. That's it.

## Deploy

Deployed via GitHub Pages from the `main` branch.

## Baking route data

The `assets/daylight/` directory holds pre-baked stage records used by the walk-budget feature. Run `./scripts/bake-daylight-routes` from the repo root whenever the upstream `open-pilgrimages` route data changes. The script reads `stages.json` and `metadata.json` from the sibling `../open-pilgrimages/` repo and writes one JSON array per route plus a `route-meta.json` summary — no dependencies beyond Node's built-ins. Output is deterministic: running the script twice in succession produces byte-identical files, so a clean `git diff assets/daylight/` confirms nothing drifted.

## Collective route data

`assets/collective-routes.json` holds the route catalog behind the collective trail on the homepage and `/now`. Run `./scripts/bake-collective-routes` from the repo root whenever the sibling `../open-pilgrimages` data changes — it reads `metadata.json`, `stages.json`, and `stats.json` for each route and rewrites the artifact. Output is deterministic, so a second run leaves `git diff assets/collective-routes.json` clean.

Baking only updates this repo. The apps read the same artifact from the CDN, so a route change reaches readers when it is published: `./scripts/publish-collective-routes` uploads it to `https://cdn.pilgrimapp.org/collective/routes.json` (the `collective/routes.json` object in the `pilgrimapp` R2 bucket). Pass `--dry-run` to print what would run without uploading. Both web pages read the CDN copy first and fall back to the committed `assets/` copy, so one publish updates every surface — site and apps together.

The script refuses to publish when the working artifact differs from a fresh bake, so what ships is always reproducible from `../open-pilgrimages`. If it stops you: re-bake, review the diff, commit, then publish.

**The `--remote` flag on `wrangler r2 object put` is load-bearing.** Without it wrangler writes to its local emulator, prints the same success line, and nothing reaches the CDN. The script always passes it — if you ever run the upload by hand, pass it too.

Bucket cache status is `DYNAMIC`, so an upload is live immediately and needs no purge. The published object carries `access-control-allow-origin: https://pilgrimapp.org`; from any other origin (a local server, a preview host) the CDN fetch fails and the pages fall back to the committed copy. That is the fallback working, not a bug.

## The roads in /within

`assets/within/` holds nine pilgrimage roads as one line each, with the temples, oji or nights' rests along them. Run `node scripts/bake-within.js` when the sibling `../open-pilgrimages` geometry changes (set `OPEN_PILGRIMAGES` to use another checkout). Output is deterministic, so a second run leaves `git diff assets/within/` clean. The distances in `js/within.js` are the baked ones; `js/within-page.test.js` holds them together.

`assets/within/a-year.pilgrim` is a made-up year of walks for visitors who have none, set in the open Atlantic so it is nobody's. `node scripts/bake-a-year.js` writes it, the same bytes every time.

## Darkness data

`assets/darkness/` holds per-kilometre sky-darkness values along each
pilgrimage route, in mag/arcsec², sampled from NASA Black Marble VNP46A4
night-lights radiance and blurred by a 100 km light-propagation kernel —
sky glow travels, so the pixel under your boots is not the answer. Run
`scripts/darkness/bake_darkness.py` when NASA publishes a new annual
composite; see `scripts/darkness/README.md` for setup. Both it and
`scripts/darkness/fetch_tiles.py` need a sibling `../open-pilgrimages`
checkout, the same convention the two baking scripts above use.

**This is the one place in the repo that uses Python and third-party
dependencies.** Reading a 90 MB HDF5 grid and FFT-convolving it is not
dependency-free Node work, and pretending otherwise would be worse than an
honest exception. The rule that still holds everywhere: the browser reads
only committed static JSON — no network call, no runtime dependency, no
build step.

The conversion from radiance to sky brightness is calibrated against five
Galician SQM sites and validated leave-one-out at 0.378 mag against a 0.5
tolerance. The Japanese routes carry no held-out validation — see the
Result section of `docs/specs/2026-08-11-darkness-data-audit.md` before
putting any of these numbers in front of a reader.

Output is deterministic, so a clean `git diff assets/darkness/` confirms
nothing drifted.

## Related

- [Pilgrim iOS](https://github.com/walktalkmeditate/pilgrim-ios) — the iOS app
- [Pilgrim Android](https://github.com/walktalkmeditate/pilgrim-android) — the Android app
- [walktalkmeditate.org](https://walktalkmeditate.org) — philosophical companion project
