# The walk story, alive — implementation plan

Branch `feat/one-walk-told-once` (PR #51). The user asked for a way to open the
photos from scene 07 without a pointer, and for all five ideas to make the
line and its photos more alive.

## Stage 1: Scene 07 opens the seven
**Goal**: a real button in scene 07's copy opens the lightbox at the first photo.
**Success Criteria**: keyboard and screen reader reach every photo; the collision test still passes.
**Tests**: markup (button in scene 07's copy, named); relics behaviour (the button opens photo 1, focus returns to it).
**Status**: Complete

## Stage 2: The photos, pinned where you stood
**Goal**: each photo rises off the line on an ink stem from a foot on the line, with its distance beside it; it surfaces as a sepia print and develops into colour; the newest drifts inside its circle.
**Success Criteria**: the foot sits on the line at --at; the collision test measures the raised photos and their labels and passes; Safari-safe (SVG filter, not CSS filter on SVG).
**Tests**: photos test (foot on the line, stem length, label text = data-km), pill test (labels measured), alive behaviour (print layer added, newest chosen by hold).
**Status**: Not Started

## Stage 3: The ink
**Goal**: wet ink behind the walker that dries as it goes, and dries in place when the reader stops; the walk waits (walker shifts its weight, newest ripple pulses once).
**Success Criteria**: only while pinned, never under reduced motion; no layout reads in the scroll frame.
**Tests**: wet segment dash maths; idle after the pause, cleared on scroll.
**Status**: Not Started

## Stage 4: The sky on the line
**Goal**: dew at dawn, motes at golden hour, fireflies at dusk and night, rising from the walked line of the active scene.
**Success Criteria**: few particles, CSS-animated, paused off-stage and hidden tabs, none under reduced motion.
**Tests**: kind by sky, points on the walked part only, cleared on leave.
**Status**: Not Started
