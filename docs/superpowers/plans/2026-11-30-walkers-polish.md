# Walkers Story: Polish. Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the twelve story pages read as well on a phone as on a desktop.
Then finish the map data, remove the dead code, and prove the pages stay
fast on a mid-range phone. The result is ready for the user's iPhone and
Safari pass.

**Architecture:**
- The story engine is unchanged in shape: `scripts/walkers/story-page.mjs`,
  `js/walkers-story-core.js`, `js/walkers-story.js` and
  `css/walkers-story.css`.
- The fixes are layout rules for widths under 820 px, a few driver rules
  (label avoidance, bubble placement), basemap re-fetches, and deletions.

**Tech Stack:** Node 22 ESM build, UMD browser JS, plain `ok()` node tests,
and headless Chrome through the DevTools protocol for checks.

**Spec:** `docs/superpowers/specs/2026-11-29-walkers-story-redesign-design.md`.
This plan covers Stage 5 ("Polish") and the Layout section (Phone,
< 820px). The user's iPhone/Safari pass follows this plan; no iOS runtime is
installed here.

## Global Constraints

- Never edit chapter prose. Never put new code in `css/styles.css` or
  `js/main.js`.
- Desktop must not regress. For every change, compare desktop screenshots of
  Sarah, Tomás and one more chapter, before and after.
- The driver's performance rules hold:
  - layout reads only in `measure()`
  - cached targets
  - diffed writes
  - no per-frame allocation in new code
  - idle frames skipped
- Safari's toolbar: use `svh` for layout heights, and never pin to
  `innerHeight` per frame. The site learned this on `/walk`; see
  `js/walk-story.js:55` and `js/walk-story-wiring.test.js:403`.
- Reduced motion shows finished states. JS off shows the full article and
  the static plate.
- Page-weight baselines move only for walker pages, each with a cost note.
- Never use `--no-verify`. Commits end with
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- The full gate:
  `for f in js/*.test.js scripts/walkers/*.test.mjs; do node $f >/dev/null 2>&1 || echo FAIL $f; done`
  plus `node scripts/walkers/build.mjs --check`.
- Screenshots: use your own node static server on a free port. Never use
  port 8765, which is the user's review server. Kill your server afterwards.
  For widths under 500 px, use CDP `Emulation.setDeviceMetricsOverride`.

## Review Focus

1. **A 360 px phone.** That's the narrowest common width. Cards, the phone
   and the HUD fit, and no text overflows.
2. **The longest cards** (Tomás Home, Walter, Grace's share cards). The
   reader can still see the map and the phone between cards.
3. **Landscape phones** (844 × 390). The layout doesn't collapse. The phone
   may hide, but the cards must stay readable.
4. **The iOS toolbar.** The stage doesn't jump when the toolbar shows or
   hides. Use `svh`.
5. **A slow phone.** On a 4× CPU-throttled mobile emulation, scrolling a
   whole chapter has no long tasks over 50 ms from the driver.

---

### Task 1: The story on a phone

**Files:** `css/walkers-story.css`, `js/walkers-story.js`,
`js/walkers-story-core.js` if a pure helper is needed,
`scripts/walkers/story-page.mjs` if markup must change, and the tests.

**Requirements** (from the reviews' deferred lists):
1. **Long cards cover the phone** at 390 px. Under 820 px, leave a clear gap
   between cards of at least about 55svh, so the map and the phone show
   between them. That is classic scrollytelling: text passes, then the
   picture rests.
   - If a card is taller than about 60svh, cap its height and let the
     reader scroll inside it. Choose whichever reads better, try both, say
     which you chose and why, and show the screenshots.
   - Keep the time mapping honest. The time interpolation uses card
     centres, so check the camera and clocks still progress smoothly.
2. **Voice bubbles are clipped above long cards** (Amara 0:42, Elijah mid).
   On narrow widths, place the bubble in the free band between the card's
   bottom and the phone's top. If there is no band, dock it just above the
   phone. Never let it go off-screen.
3. **Mini-map labels are oversized** ("PIONEER PARK", "MAIN STREET"). The
   phone's mini-map reuses `#s-base`, labels included. Hide labels inside the
   phone mini-map and summary vignette, or scale them to the phone.
4. **The back pill overlaps the close.** The fixed "← Twelve Walkers" pill
   covers the seal caption at the top of the close on phones (seven pages).
   Fade the pill out once the close is in view, using the observer already
   used for the stage. The close's own "All twelve walkers" link covers
   navigation there.
5. **Tomás's phone hero** pushes "O Pedrouzo" off the right edge. Make the
   narrow free region frame the whole route.
6. **Desktop: labels under cards.** In follow mode, map labels slide under
   the cards or off the edge (Monte do Gozo, Lake Champlain). Fade any label
   whose screen position falls inside the card column's rect or outside the
   stage. Use cached rects from `measure()` and project label positions with
   the camera already computed each frame. Diff the writes.
7. **Amara's hero ghost route** is faint over her dense street grid. Give
   the ghost route a soft dark halo, a stroke behind it in the ground
   colour, so it reads on any map.

**Tests:**
- Core helpers (bubble band placement, label-in-rect) are unit-tested with
  edge cases.
- Wiring tests cover any new hook.
- A CSS test pins the under-820 card gap rule.
- `walkers-story.test.js` still passes for all twelve pages.

**Check:**
- Before and after screenshots of every chapter at 390 × 844 and 360 × 780:
  hero, three mid cards, Home and close.
- Landscape 844 × 390 for two chapters.
- Desktop before and after for Sarah, Tomás and Amara.

- [ ] Make the fixes with tests, run the gate, take the screenshots, and
  commit in logical commits.

### Task 2: Maps and dead code

1. **Re-fetch the older basemaps** that are missing distant ponds under the
   Task 6 water rule: john, tomas, amara and maya. Run
   `node scripts/walkers/basemap.mjs <slug>`. It keeps the labels. Respect
   the 60 KB budget.
   - Check each new overview and plate against the old one in a screenshot.
   - Rebuild. The index plates change too; the index cap check must still
     pass.
2. **Delete `css/walkers.css`.** No live page loads it.
   - Also delete the basemap-less fallback article template in
     `scripts/walkers/template.mjs` (~line 191) and any code only it uses.
   - Update `js/walkers-contrast.test.js` and `scripts/walkers/template.test.mjs`
     to test the live stylesheets: walkers-story.css and walkers-index.css.
   - Every chapter must have a `basemap.json`. Make the build throw, naming
     the slug, if one is missing, instead of falling back.
   - Check that nothing else references the removed code:
     `grep -rn "walkers.css\|renderArticle" --include=*.mjs --include=*.js --include=*.html .`
     (excluding `docs/`).
3. Commit per item.

### Task 3: Prove it on a slow phone

1. **Performance trace.** Use CDP mobile emulation at 390 × 844 with
   `Emulation.setCPUThrottlingRate({rate: 4})`. Scroll Tomás, the heaviest
   page, and Ben (snow plus night) top to bottom over about 20 s.
   - Record a trace with `Tracing.start` and `Tracing.end`, or collect
     long-task entries through PerformanceObserver.
   - Report the long tasks over 50 ms with their source, and the frame
     rate.
   - Fix any long task that comes from the driver, and re-measure.
2. **Reduced motion and JS off across all twelve.** Earlier passes covered
   only two to three chapters. Use CDP emulation for both.
   - Under reduced motion, check that nothing animates: no running CSS
     animations, and the driver's loop does no camera easing.
   - With JS off, check the article is complete and the plate shows the
     whole route and every pin.
3. **Write up for the user.** Write `docs/walkers/redesign/iphone-pass.md`:
   a short checklist for the user's own iPhone and Safari pass.
   - Which pages and which moments to look at.
   - What "right" looks like.
   - The known WebKit risks: the CSS `r` on the pucks, the cloud and snow
     motion, the `svh` toolbar behaviour, and `color-mix` support.
4. Commit: `test(walkers): the stories on a slow phone`.
