# One walk, told once

Design: `docs/superpowers/specs/2026-12-17-one-walk-told-once-design.md`

## Stage 1: Photos on the line
**Goal**: The seven photos surface along the walked line; scene 07 pins the same seven; "Where you stood" is gone.
**Success Criteria**: Photos appear as the walker reaches them, in both geometries; the summary pins match; no reliquary section, script or styles remain.
**Tests**: `js/walk-story-photos.test.js` (on-line placement, order, summary match); pill test counts photo rings; markup and clearing tests updated; page weight ratcheted.
**Status**: Complete

## Stage 2: The real seal
**Goal**: Scene 07 presses the real goshuin, baked from the scroll's walk; the goshuin section is gone.
**Success Criteria**: The seal in the ensō is `SealCore`'s for the scroll's walk; stacked story shows it.
**Tests**: markup equals the bake; pill test still clears.
**Status**: In Progress

## Stage 3: Walk with sound
**Goal**: An opt-in sound that follows the scroll's hours; the soundscape section is gone.
**Success Criteria**: Nothing loads before the press; crossfades at scene turns; bell at stillness; silence at the end.
**Tests**: core sound table (scene → sound, bell moments) tested in node; wiring test for no preload.
**Status**: Not Started

## Stage 4: Palette out, haiku unboxed, clearing re-homed
**Goal**: The swatches go, the haiku closes the walk, the seasonal-engine line lives in the footer.
**Success Criteria**: Clearing still finds room at 390 and 1440 widths.
**Tests**: clearing tests re-pinned; weight ratcheted.
**Status**: Not Started

## Stage 5: Footprints
**Goal**: Ink-pressed soles with a real stride, pressing in and fading.
**Success Criteria**: Two divider sets; reduced motion static.
**Tests**: markup test for count, alternation and stride.
**Status**: Not Started
