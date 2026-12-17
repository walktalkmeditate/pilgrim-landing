# One walk, told once — design

2026-12-17. The four feature sections under the ink-scroll each restate
something the scroll already shows, or should: scene 07 already pins
photos and inks a seal. Each is folded into the walk, and the section it
replaces is removed in the same change, so the page never has a gap.

Page after: hero → philosophy → not → footprints → **the walk** →
haiku → footprints → why → trail → almanac → footer.

## 1. Photos on the line (replaces "Where you stood")

- The seven reliquary photos ride the walked line, one at a time, where
  the walker stands when each was taken. The walk is imaginary; each
  photo is placed for its scene's feeling, not its place.
  - 01 Set out: the torii (photo-1).
  - 02 Wander: the windmill, the rice terraces, the mossy steps
    (photo-2, photo-4, photo-6).
  - 05 Seek: roots over ruins (photo-3).
  - 06 Traces: the offerings, the shrine under blossom (photo-5,
    photo-7) — what someone left.
  - Not 03 (its line is the stop and the breath) and not 04 (the Honor
    stage is baked by `scripts/bake-honor-stage.js`).
- Each photo is a round thumbnail centred on the line, in an ink ring,
  between the line and the walker, so the walker passes over it. It
  surfaces as the walker arrives (`--at` is in hold units: arc fraction
  × `LINE_INK_END`), with one scrubbed ripple. It belongs to its line's
  SVG, so a walked line carries its photos at the line's opacity.
- Scene 07's summary map pins the same seven, in the same order.
- Scene 07 gains an aside in the manner of scene 02's: photos stay in
  the library, nothing is copied; opt-in.
- The photos become 192px squares (the circles draw at most ~50px).
- Removed: the reliquary section, `js/reliquary.js`, its styles, the
  stats line, the lightbox, the clearing's reliquary zone.
- Test (`js/walk-story-photos.test.js`): seven photos per geometry, all
  different, in walk order; each sits on its line at its `--at` within a
  unit; the summary pins the same seven in the same order; the pill test
  counts the rings and the ripple at its largest.

## 2. The real seal (replaces "Every walk leaves its mark")

- Scene 07's generic three-ring stamp becomes the real goshuin from
  `js/seal-core.js`, the one the walkers' seals use, hashed from the
  scroll's own walk (Tanabe, October 16 2026, 3.60 km, 2:41:08, its
  talk and stillness, that day's moon). It presses into the line's ensō
  as the ring closes. Baked into the markup so the stacked story shows
  it; a test holds the markup to the bake.
- The SHA-256 moves into the seal's title. Copy names it: a goshuin.
- Removed: the goshuin section, `js/seal.js` from the page, its zone.

## 3. Walk with sound (replaces "A landscape of sound")

- A small "walk with sound" control on the pinned stage. Off by default;
  nothing loads until it is pressed. On, the scroll plays its own hours
  from `cdn.pilgrimapp.org`, crossfading at each scene turn: dawn birds;
  a temple bell entering and leaving stillness; stream and forest by day
  with the seek bowl in the fog; the cairn's chimes at golden hour;
  crickets at dusk; thinning to silence at the last scene. A faint
  caption names what plays.
- Web Audio gain nodes do the fades (iOS ignores `audio.volume`). The
  CDN allows only pilgrimapp.org, so locally it falls back to element
  volume.
- Removed: the soundscape section, its inline script and styles.

## 4. The palette goes; the haiku stays, unboxed

- Removed: the four swatches and `initSeasonsHighlight`. The sentence
  "this page uses the same seasonal engine…" moves to the footer.
- The season's haiku loses its parchment card and becomes the walk's
  last words, between the scroll and "Why Pilgrim exists".
- The hidden clearing is re-homed: its zones become the haiku and the
  story; its rider colours stay in `js/clearing-core.js`, pinned by test
  to the seasonal engine rather than to swatch markup.

## 5. Footprints

- Two divider sets remain: into the walk, and out of it. Each print
  becomes an ink-pressed bare sole — heel, arch, ball, five toes stepping
  down — with a dry-brush edge, alternating left and right with a real
  stride, toes slightly out. They press in one at a time (dark at contact,
  settling lighter) and the oldest fade as new ones land. Static under
  reduced motion.

## Gates

Every stage: the full `js/*.test.js` suite green, `index.html` weight
ratcheted down where it drops, screenshots in light, dark and star at
1440×900, 1024×768 and 390×844.
