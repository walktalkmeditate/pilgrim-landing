# Phone screens checked against the app

Task 8 of the screen library. Each gallery phone (`docs/walkers/redesign/screen-gallery.html`) was screenshotted in headless Chrome at 1400 px and compared with the app.

- Entries with a reference screenshot were compared for layout rhythm only (Ruling C: `assets/screenshots/` is an older light build).
- Strings, structure, fonts and colour tokens were compared with the Swift in `pilgrim-ios/Pilgrim`.
- Sizes use `Constants.Typography` × 0.82 (a 322 px phone against a 393 pt iPhone).

The spec requires a Simulator check before merge for every entry without a screenshot. That check happens in Stage 5 with the user.

| # | Screen | Slug · screen | Checked by | Fixed | Simulator |
|---|---|---|---|---|---|
| 0 | Start: Wander | `sarah · start` | Screenshot (`01_walk_start.png`) + Swift | None needed | — |
| 1 | Search transcriptions | `sarah · search hands` | Swift | None needed | Simulator check: pending |
| 2 | Set Your Intention | `sarah · intent` | Swift | Restored the intention field: Task 6 redefined `.ph-field` for the prompt-style editor, which silently restyled this sheet; the editor now uses `.ph-cfield` | Simulator check: pending |
| 3 | Active walk | `sarah · active` | Screenshot (`02_active_walk.png`) + Swift | Type rescaled to the 0.82 scale (Ruling J, below) | — |
| 4 | Active walk, meditating | `maya · active meditating` | Swift | None needed | Simulator check: pending |
| 5 | Active walk, Honor | `john · active honor` | Swift | None needed | Simulator check: pending |
| 6 | Active walk, Honor on a pilgrimage stage | `tomas · active honor` | Swift | None needed | Simulator check: pending |
| 7 | Active walk, Seek | `amara · active seek` | Swift | None needed | Simulator check: pending |
| 8 | Active walk, turning-day kanji | `walter · active kanji` | Swift | None needed | Simulator check: pending |
| 9 | Active walk, Seek on a turning day | `amara · active seek kanji` | Swift | None needed | Simulator check: pending |
| 10 | Walk Options | `ben · options` | Swift | None needed | Simulator check: pending |
| 11 | Walk Options, Seek | `amara · options seek-anew` | Swift | None needed | Simulator check: pending |
| 12 | Leave a Whisper | `ben · options whisper` | Swift | None needed | Simulator check: pending |
| 13 | Place a Stone, new cairn | `rosa · options stone new` | Swift | None needed | Simulator check: pending |
| 14 | Place a Stone, add to a cairn | `ben · options stone add` | Swift | None needed | Simulator check: pending |
| 15 | Drop a Waypoint | `rosa · options waypoint` | Swift | None needed | Simulator check: pending |
| 16 | Meditation | `maya · meditate` | Screenshot (`03_meditation.png`) + Swift | Orb re-centred between the top and Done (Swift: Spacer / circle / labels / Spacer / Done); core 160 pt × 0.8 breath × 0.82 = 105 px; ring now moss at .25 (was fog); the ellipsis sits 8 pt under the 320 pt frame; count, timer, soundscape and Done at Typography caption / statValue / caption / button × 0.82; soundscape fog .35 | — |
| 17 | Meditation Options | `maya · meditate options` | Swift | The dimmed screen behind follows the meditation fix | Simulator check: pending |
| 18 | Meditation Options, Box with Breeze | `maya · meditate options rhythm:box voice:breeze` | Swift | The dimmed screen behind follows the meditation fix | Simulator check: pending |
| 19 | Meditation Options, no rhythm | `daniel · meditate options rhythm:none` | Swift | The dimmed screen behind follows the meditation fix | Simulator check: pending |
| 20 | Honor, Choose a way | `tomas · honor` | Swift | None needed | Simulator check: pending |
| 21 | Honor, shared with you | `john · honor shared` | Swift | None needed | Simulator check: pending |
| 22 | Honor, walk one of yours again | `rosa · honor mine` | Swift | None needed | Simulator check: pending |
| 23 | Honor, the pilgrimage catalog | `john · honor pilgrimage` | Swift | None needed | Simulator check: pending |
| 24 | Honor, a pilgrimage route | `tomas · honor pilgrimage` | Swift | The facts line ("ES · 474.73 mi · 33 stages") was invisible: `.ph-hcard` clashed with the active-walk Honor card (absolute, off-screen); renamed `.ph-hfacts`, colour fog per Swift | Simulator check: pending |
| 25 | Honor, the stage morning card | `tomas · honor morning` | Swift | None needed | Simulator check: pending |
| 26 | Seek, how long do you have | `amara · seek duration` | Swift | None needed | Simulator check: pending |
| 27 | Seek, the clearings | `amara · seek map` | Swift | None needed | Simulator check: pending |
| 28 | Walk summary | `sarah · summary` | Screenshot (`04_walk_summary.png`) + Swift | Header now Typography.heading (Cormorant SemiBold 17 → 600 14 px); Done 14 px | — |
| 29 | Summary, scrolled to the elevation profile | `elijah · summary elevation` | Screenshot (`05_walk_stats.png`) + Swift | Header weight/size as above | — |
| 30 | Summary, Insights | `maya · summary insights` | Screenshot (`06_walk_activity.png`) + Swift | Insight row was uppercase tracked Lato: `.ph-sl` clashed with the Share Walk section label; summary lines now `.ph-sline`, insight rows Typography.body (serif 14 px, fog); "Insights" heading 600 14 px; the stack gap between time cards and the card restored (`.ph-stk .ph-card` zeroed it) | — |
| 31 | Summary, Mark this walk | `ben · summary mark` | Swift | "Mark this walk" was uppercase (same `.ph-sl` clash); now caption, sentence case | Simulator check: pending |
| 32 | Summary, Mark this walk, Peaceful | `elijah · summary mark` | Swift | "Mark this walk" was uppercase (same `.ph-sl` clash); now caption, sentence case | Simulator check: pending |
| 33 | Summary, Reliquary | `grace · summary reliquary` | Swift | Tiles merged into one box: `.ph-trow` clashed with the Share Walk toggle row (flex:1, background); reliquary row renamed `.ph-relrow`, three 72 px tiles again; "Reliquary" heading 600 14 px | Simulator check: pending |
| 34 | Summary, in their steps | `john · summary honor` | Swift | Kicker was uppercase (`.ph-sl` clash), now caption; way title Typography.heading (600 14 px, was 400 18) | Simulator check: pending |
| 35 | Summary, in their steps, arrival after you | `john · summary honor after:9` | Swift | Kicker and arrival line were uppercase (`.ph-sl` clash), now caption; way title 600 14 px | Simulator check: pending |
| 36 | Summary, the stage you walked | `tomas · summary honor` | Swift | Kicker caption (was uppercase); stage title 600 14 px; closing words Typography.displayMedium (Light 28 → 300 23 px, was 400 17) | Simulator check: pending |
| 37 | Summary, The Seeking | `amara · summary seek` | Swift | Header "September 22, 2026 · 秋分" ran into Done; fixed by the heading token (600 14 px) and Done at 14 px. Clearing names Typography.body serif (were Lato); "Two unknowns found" body serif; found-under, signs and times caption 10 px; seeded line caption italic (all were uppercase from the `.ph-sl` clash) | Simulator check: pending |
| 38 | Summary, after sharing | `elijah · summary shared expires:moon on:2026-11-08` | Swift | Light-reading sentence Typography.body (serif, was Lato); card gap restored. The 月 watermark behind the buttons is correct (Swift ZStack, 120 pt ultraLight) | Simulator check: pending |
| 39 | Etegami postcard | `tomas · keepsake etegami` | Swift | The postcard and the share card touched: the stack gap was zeroed by `.ph-stk .ph-card`; restored | Simulator check: pending |
| 40 | Goshuin, the seal book | `rosa · keepsake goshuin` | Screenshot (`08_goshuin.png`) + Swift | Filter chips gained their flame / leaf / star glyphs (Swift `fav.icon` before the label); the page card is vertically centred like the TabView page, not top-aligned | — |
| 41 | Goshuin, a ringed seal | `rosa · keepsake goshuin ringed nth:270` | Swift | As the seal book | Simulator check: pending |
| 42 | Share Journey | `grace · share` | Swift | Header 600 14 px (Typography.heading) | Simulator check: pending |
| 43 | Share Journey, a walk with waypoints | `rosa · share` | Swift | Header 600 14 px (Typography.heading) | Simulator check: pending |
| 44 | Share Journey, Walk with me, Interactive | `grace · share interactive expires:cycle` | Swift | Header 600 14 px (Typography.heading) | Simulator check: pending |
| 45 | Share Journey: trim (same form as Interactive, cropped to the trim toggle) | `grace · share trim` | Swift | Header 600 14 px (Typography.heading) | Simulator check: pending |
| 46 | Create Your Own, empty | `ben · custom` | Swift | Fields renamed `.ph-cfield` (the clash with the intention sheet); no visual change here | Simulator check: pending |
| 47 | Create Your Own, filled | `grace · custom filled` | Swift | Fields renamed `.ph-cfield`; no visual change here | Simulator check: pending |
| 48 | Voice Recordings | `sarah · voice` | Swift | Header 600 14 px (Typography.heading); Done 14 px | Simulator check: pending |
| 49 | AI Prompts | `sarah · prompts` | Swift | Header 600 14 px (Typography.heading); Done 14 px | Simulator check: pending |
| 50 | Prompt detail | `sarah · detail` | Swift | Done 14 px (system 17 pt × 0.82); nothing else | Simulator check: pending |
| 51 | Settings, the top | `rosa · settings` | Screenshot (`09_settings.png`) + Swift | Card titles Typography.heading (600 14 px, were 400 17); header 600 14 px. The "Spring 2026 · 5 walks" summary header is omitted (accepted in Task 7) | — |
| 52 | Settings, Voice: Dynamic Voice | `sarah · settings voice:dynamic-voice` | Swift | Card titles and header 600 14 px (Typography.heading) | Simulator check: pending |
| 53 | Settings, Voice: Thought Threads | `sarah · settings voice:thought-threads` | Swift | Card titles and header 600 14 px (Typography.heading) | Simulator check: pending |
| 54 | Settings, Voice: Auto-transcribe | `priya · settings voice:auto-transcribe` | Swift | Card titles and header 600 14 px (Typography.heading) | Simulator check: pending |
| 55 | Settings, Voice: Auto-transcribe on, Voice Guide on (screens.json fixture) | `priya · settings voice:auto-transcribe` | Swift | Card titles and header 600 14 px (Typography.heading) | Simulator check: pending |
| 56 | Settings, Voice Guide: Guide Packs | `maya · settings voice-guide:guide-packs` | Swift | Header 600 14 px (Typography.heading) | Simulator check: pending |
| 57 | Settings, Practice: Celestial awareness | `daniel · settings practice:celestial-awareness` | Swift | Card titles and header 600 14 px (Typography.heading) | Simulator check: pending |
| 58 | Settings, Practice: Celestial awareness on (screens.json fixture) | `daniel · settings practice:celestial-awareness` | Swift | Card titles and header 600 14 px (Typography.heading) | Simulator check: pending |
| 59 | Settings, Practice: Auto-play nearby whispers | `daniel · settings practice:auto-play-whispers` | Swift | Card titles and header 600 14 px (Typography.heading) | Simulator check: pending |
| 60 | Settings, Practice: Gather walk photos | `grace · settings practice:gather-photos` | Swift | Card titles and header 600 14 px (Typography.heading) | Simulator check: pending |
| 61 | Settings, Practice: Begin with intention | `tomas · settings practice:begin-with-intention` | Swift | Card titles and header 600 14 px (Typography.heading) | Simulator check: pending |
| 62 | Settings, Appearance: Constellation | `daniel · settings appearance:constellation` | Swift | Header 600 14 px (Typography.heading) | Simulator check: pending |
| 63 | Settings, Sounds: Soundscape | `daniel · settings sounds:soundscape` | Swift | Header 600 14 px (Typography.heading) | Simulator check: pending |
| 64 | Settings, Sounds: Soundscape, Evening Crickets (screens.json fixture) | `daniel · settings sounds:soundscape` | Swift | Header 600 14 px (Typography.heading) | Simulator check: pending |
| 65 | Settings, Voice: Recordings with a count (screens.json fixture) | `priya · settings voice:auto-transcribe` | Swift | Card titles and header 600 14 px (Typography.heading) | Simulator check: pending |
| 66 | Settings, Sounds: Meditation bells | `maya · settings sounds:meditation` | Swift | Header 600 14 px (Typography.heading) | Simulator check: pending |
| 67 | Settings, Data: View My Journey | `walter · settings data:view-journey` | Swift | Header 600 14 px (Typography.heading) | Simulator check: pending |
| 68 | Settings, Data: Export My Data | `walter · settings data:export` | Swift | Header 600 14 px (Typography.heading) | Simulator check: pending |
| 69 | Active walk, starting (the greeting) | `ben · active greeting` | Swift (`ActiveWalkView.triggerWeatherGreeting`: the Wander lines, minimized sheet on `.recording`) | New in Plan 3 Task 6 | Simulator check: pending |
| 70 | Leave a Whisper, Courage for a week / Stillness for a month | `ben` / `priya · options whisper` | Swift (`WhisperPlacementSheet`: checkmark and 2 pt border on the selected energy, Leave Whisper enabled once one is chosen) | New in Plan 3 Task 6: the placed whisper's energy and duration are chosen | Simulator check: pending |
| 71 | Create Your Own, typed (a new style) | `ben · custom typed` | Swift (`CustomPromptEditorView`: "New Prompt Style" when `editingStyle` is nil, Save enabled once title and instruction are non-empty) | New in Plan 3 Task 6 | Simulator check: pending |
| 72 | Share Journey, Reliquary Photos on | `grace · share photos expires:season on:2026-10-11` | Swift (`WalkShareView`: the Reliquary Photos row only with `hasPinnedPhotos`, its caption only while `includePhotos` is on; the toggle is the user's) | New in Plan 3 Task 7 | Simulator check: pending |

## Root cause of most of the fixes: class-name collisions

Tasks 5–7 each added `.ph-*` rules to one stylesheet. Four base class names were defined twice, and the later rule silently restyled the earlier screen:

| Class | First owner | Clobbered by | Now |
|---|---|---|---|
| `.ph-field` | Sarah's intention sheet | Create Your Own fields | editor uses `.ph-cfield` |
| `.ph-sl` | summary section lines | Share Walk / Settings section labels (uppercase) | summary uses `.ph-sline` |
| `.ph-trow` | Reliquary tile row | Share Walk toggle row | reliquary uses `.ph-relrow` |
| `.ph-hcard` | active-walk Honor card | Honor route facts line | route uses `.ph-hfacts` |

Also, `.ph-stk .ph-card { margin-top: 0 }` (specificity 0,2,0) beat `.ph-stk > * + *`, so every card in a summary stack touched its neighbour. It is now `.ph-stk > .ph-card:first-child`.

No base `.ph-*` class is defined twice now. Check with `grep -o '^\.ph-[a-z0-9-]* {' css/walkers-story.css | sort | uniq -d`, which should print nothing.

## Decided: Sarah-era type is at the 0.82 scale (Ruling J)

The first eight screens (`start`, `search`, `intent`, `active`, `summary` base, `voice`, `prompts`, `detail`) had set the app's point sizes as CSS px, so they read about 22% larger than every later screen. Their font sizes are now the app's size × 0.82 (timer 39, stat values 16, summary timer 36, intent sheet title 14, and so on); positions and icon sizes are unchanged. `.ph-hdr`, `.ph-done` and the status bar were already at 0.82 and were not touched.

## Every chapter as a story (Plan 3 Task 8)

Each chapter page was screenshotted in headless Chrome at 1440×900 and 390×844, at the hero, the midpoint card, the first Home card and the close. The phone screens each chapter shows, in card order (keys as in `data-screen`; `none` is a card where the phone steps aside; the summary after End is the walk’s own):

| Chapter | Screens, in order | Fixed in Task 8 |
|---|---|---|
| Rosa | `settings` → `honor-mine` → `active-honor` → `none` → `active-honor` → `options-stone-new` → `options-waypoint` → `active-honor` → `summary-honor` → `keepsake-goshuin` → `keepsake-goshuin-ringed-nth:270` → `prompts` | None needed |
| Ben | `start` → `active-greeting` → `active` → `options-whisper` → `active` → `options-stone-add` → `active` → `summary` → `summary-mark` → `custom-typed` | None needed |
| Sarah | `start` → `search-hands` → `start` → `intent` → `active` → `summary` → `voice` → `prompts` → `detail` | Basemap re-fetched under the water rule (the St. Croix was two wedges) |
| John | `honor-shared` → `intent` → `active-honor` → `options-stone-new` → `active-honor` → `summary-honor` → `prompts` | None needed |
| Tomás | `honor-pilgrimage` → `honor-morning` → `honor-pilgrimage` → `settings-practice:begin-with-intention` → `active-honor` → `summary-honor` → `keepsake-etegami` → `keepsake-goshuin` → `prompts` | None needed |
| Maya | `settings-voice-guide:guide-packs` → `start` → `active` → `meditate` → `settings-sounds:meditation` → `meditate-options-rhythm:box-voice:breeze` → `active` → `meditate-options-voice:off-rhythm:box` → `active` → `summary` → `summary-insights` → `prompts` | Home status bar 8:50 (was 8:33) |
| Priya | `none` → `start` → `active-greeting` → `active` → `options-whisper` → `active` → `summary` → `settings-voice:auto-transcribe` → `prompts` | None needed |
| Daniel | `settings-appearance:constellation` → `start` → `active` → `settings-practice:celestial-awareness` → `active` → `none` → `active` → `settings-practice:auto-play-whispers` → `meditate-options-rhythm:none` → `settings-sounds:soundscape` → `active` → `summary` → `prompts` | None needed |
| Amara | `start` → `seek-duration` → `intent` → `active-seek-greeting` → `seek-map` → `active-seek-kanji` → `active` → `options-seek-anew` → `active-seek` → `seek-map` → `active-seek` → `summary-seek` → `prompts` | Home status bar 8:05 (was 6:20) |
| Grace | `settings-practice:gather-photos` → `start` → `active` → `summary` → `summary-reliquary` → `share-photos-expires:season-on:2026-10-11` → `share-interactive-expires:season-on:2026-10-11` → `share-trim-expires:season-on:2026-10-11` → `custom-typed` | Home status bar 21:00 (was 17:20) |
| Elijah | `start` → `active` → `summary` → `summary-mark` → `summary-elevation` → `summary` → `share-interactive-expires:moon-on:2026-11-08` → `summary-shared-expires:moon-on:2026-11-08` → `prompts` | Home status bar 4:00 (was 11:55) |
| Walter | `none` → `start` → `intent` → `active-kanji` → `active` → `summary` → `search-road` → `custom-filled` → `settings-data:view-journey` → `settings-data:export` | None needed |

Every key starts with a library screen id (the guard in `js/walkers-story.test.js` checks it on the built pages). The Simulator check stays with Stage 5.
