# Where we are today — implementation plan

Spec: `docs/superpowers/specs/2026-12-17-where-we-are-today-design.md`

## Stage 1: The roads, baked
**Goal**: `scripts/bake-trail-roads.js` → `assets/trail-roads.json`.
**Success Criteria**: 8 roads; each polyline north-up in a 1000-unit box; every stage start a vertex, in order; names, reflections, lat/lon, zones per stage; Shikoku's 88 temples in order; `--check` passes on a fresh bake.
**Tests**: `scripts/bake-trail-roads.test.js` — shape bounds, stage vertices monotonic, first/last vertex near the stage ends, stage km sum ≈ road km, temples 1–88 monotonic, short names, determinism, fail-loud on a missing file.
**Status**: Complete

## Stage 2: The road, drawn
**Goal**: today's road, lantern, place, question, passport (tap to turn), cosmic days, walkers now.
**Success Criteria**: the section replaces the sine trail; labels real-size at 390px; reduced motion still; light/dark/star themes; page-weight note.
**Tests**: `js/collective-trail.test.js` — passes/fraction, stage lookup, place line, temples passed, cosmic geometry true to scale, passport counts; `js/collective-trail-view.test.js` — wiring; page weight.
**Status**: Complete

## Stage 3: Time
**Goal**: since you were last here, tomorrow's road, the sky over the lantern.
**Success Criteria**: one line each; warm segment on the map; reloads within 30 min keep the line.
**Tests**: visit step, since-line towns across a pass boundary, tomorrow phrasing (road/cosmic/same), sun altitude vs a known value, sky state wording.
**Status**: Not Started

## Stage 4: The sky band
**Goal**: the streak as 270 days of photographed sky, scrubbable, turnings and last visit marked.
**Success Criteria**: plain ink before 4 May and on missing days; the next turning past the end links to its page; credit for ig.fz.ax (CC0).
**Tests**: band days (before/photo/none), turning marks in range, readout text.
**Status**: Not Started
