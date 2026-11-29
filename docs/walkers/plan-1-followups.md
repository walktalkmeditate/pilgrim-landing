# Plan 1 follow-ups (deferred minors)

Carried from the Plan 1 per-task and final reviews. The final review judged all of these safe to defer; Plan 2 should pick up the ones it touches.

- Task 1: minor (deferred): store-placement JS check is file-level and single-quote-only; labels hard to tell apart; no placement allowlist
- Task 1: minor (deferred): live Umami payload check (Step 5) not run — verify in browser before merging PR #39
- Task 2: minor (deferred): moon test doesn't assert phase changes the shadow path; stray indent seal-core.js:144; labels()/SEASONS ship unused to homepage (~0.3 KB)
- Task 2: minor (deferred, plan-mandated): capture-home-seal.mjs can't re-run against refactored seal.js — header should say one-off or load seal-core into the vm
- Task 3: minor (deferred): schema tests don't pin 8th-whisper, missing lifetimeDays, honor/seek shape, cairn.action, prompt.custom limits, care, crossings (all enforced, unpinned)
- Task 3: minor (deferred): '2027-02-30' start passes (Date rollover); invalid durations cascade misleading 'at' errors; unknown-key message has a double space
- Task 4: minor (deferred): degenerate 0/1-point route crashes on Math.min(...[]); spread limit for huge routes
- Task 5: minor (deferred): %.0f ties half-even vs port half-away; -0°C edge; distance tenth half-up vs Apple half-even (plan-mandated); missing input.timeZone falls back to machine zone silently (schema requires it); celestial/photo input shapes undocumented; adapter tests miss descent/endLandmark/waypoint/meditation mapping; en-GB 'Sept' and en-GB km-vs-mi unverified (needs device copy)
- Task 5: minor (deferred): 'needs 30 speeds' stillness test matches 'stillness' on the whole prompt (weak); slice(0,4) cap unexercised until chapter-supplied directives
- Task 6: minor (deferred): words overcounted around inline em/q (punctuation counted); em/q directly under a section accepted; no sibling-placement assertion; cross aside lacks aria-label
- Task 6: minor (deferred): unknown attribute names silently ignored (e.g. andriod= typo drops Android line); closing tags with attributes accepted
- Task 6: minor (deferred): bare '<' in prose emitted unescaped (browsers tolerate); unparseable-tag test doesn't assert line number
- Task 7: minor (deferred): jsonStr not imported (blanket < replace is equivalent); ≥62rem grid fit unverified in browser; unknown pronoun silently falls back to 'Their'; dark palettes chosen by implementer, tone unverified
- Task 8: minor (deferred): retry after a failed play captures the error text as the label; root.matchMedia unguarded (would skip chapter-end wiring if absent); no test for the 'error'-event path; DOM wiring not browser-verified
- Task 9: minor (deferred): published.json/sitemap lastmod 2026-12-01 is a placeholder launch date (Plan 2 sets the real one); llms.txt walkers block lacks a ## heading; inventory Android cells for pilgrimage/honor use globs instead of exact keys
- Task 10: minor (deferred): whisper-own-voice pattern order-sensitive ("Her own voice, left as a whisper" passes); pause pattern misses "you can pause"/"pause it"
- Task 11: minor (deferred): mktemp leaks the extensionless temp file; mtime staleness unreliable after clone and blind to html/script changes; double spaces yield empty words
- Task 11: minor (deferred): relative WALKERS_SRC breaks the file:// URL; title check and screenshot are separate Chrome runs; missing card.d or empty sentence renders 'ok' with nothing drawn; render page header recipe outdated; blocked Google Fonts stylesheet yields 'ok' with fallback fonts (see ruling)
- Final: parked — no test for 'they' grammar in promptIngredients — Ruling: code reads correctly; add the test when the first 'they' walker exists (Plan 2) — cost if wrong: one ungrammatical ingredient label
