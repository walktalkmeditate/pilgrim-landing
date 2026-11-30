# Phone screens: what a chapter author writes

A chapter picks its phone screen with a note, `screen="<id> <param> <param>"`. Params are whitespace-separated and bare (`ringed`) or keyed (`nth:270`). Anything not listed here is rejected, and every error reads `<slug> · screen="<screen>": <message>`. The one-line reasons a screen refuses a walk are in the "Needs" column; the walk's own data (`walk.json`) fills in everything else.

Every screen is checked against the iOS source (`screen-check.md`) and every string is in `ui-strings.json`. All sizes are the app's × 0.82 (the 322 px frame stands for a 393 pt iPhone).

## Screen params

| screen | params | needs |
|---|---|---|
| `start` | none | |
| `search` | exactly one: the query | `screens.json` `search.<query>` |
| `intent` | none | `walk.intention` |
| `active` | none, or `meditating`, or any of `honor` `seek` `greeting` `kanji` | `honor`: `walk.honor`; `seek`: the fog and crescent; `greeting`: adds the weather's greeting line (the Wander line, or the Seek line with `seek`), which the app clears after 3.5 s, so use it only on the note about starting; `kanji`: the walk is on a solstice or equinox; `meditating` does not combine. A Seek walk's moments without a note default to `active seek`, an Honor walk's to `active honor` |
| `summary` | none | |
| `summary` | `insights` | talk or meditation |
| | `mark` | |
| | `reliquary` | photos |
| | `elevation` | |
| | `seek` | a Seek walk with arrivals, no photos, a waypoint at each arrival's second |
| | `honor` `[after:N] [replies:N] [voices:N]` | an Honor walk. `after:` is a whole number (negative = they arrived before you, 0 = together); `replies:` and `voices:` are positive whole numbers |
| | `shared expires:<moon\|season\|cycle>` `[on:YYYY-MM-DD]` | `expires:` is required. `on:` is the share date; without it the "Returns to the trail on" line is left out |
| `voice` | none | |
| `prompts` | `[styles:0..3]` | custom styles already saved, default 0 |
| `detail` | none | |
| `options` | none, `whisper`, `stone new`, `stone add`, `waypoint`, `seek-anew` | `seek-anew`: a Seek walk. `stone add` count and `waypoint` label from `screens.json`. `whisper` chooses the energy and duration of the walk's placed whisper (`walk.whispers`), with Leave Whisper enabled; without one, nothing is chosen and the duration is a week |
| `meditate` | none, or `options` `[rhythm:<slug>] [voice:<slug>]` | rhythm: calm, equal, relaxing, box, coherent, deep-calm, none. voice: off, breeze (the others are not downloaded). The first of the two sets the section in view: `rhythm:` first scrolls to BREATH RHYTHM, `voice:` first stays on VOICE GUIDE |
| `honor` | none, `shared`, `mine`, `pilgrimage`, `morning` | `walk.honor`; `shared`: the walk chose `mode-honor-shared`; `mine`: `mode-honor-again`; `morning`: a pilgrimage stage with its words |
| `seek` | exactly one: `duration` or `map` | `walk.seek`. `map` is live on a story page: the walk so far, the puck and the stats follow the scroll, and each clearing appears at its arrival |
| `keepsake` | exactly one of `etegami`, `goshuin`; then `goshuin [ringed [nth:N]]` | `etegami`: `walk.intention`. `nth:` needs `ringed` and is a positive whole number |
| `share` | `[interactive\|trim\|photos]` `[expires:<moon\|season\|cycle>]` `[on:YYYY-MM-DD]` | `expires` default season; the date shows only with `on:`. `photos`: the details with Reliquary Photos switched on and its caption ("Photos will be visible to anyone with the link."); needs photos on the walk. Plain `share` is the sheet as it opens, with Reliquary Photos off |
| `custom` | `[filled\|typed]` `[styles:N]` | `filled` is the editor for a saved style (Edit Prompt Style); `typed` is a new style with its title and instruction typed in (New Prompt Style, Save enabled). Both need `screens.json` `custom`. Styles already saved: 0 to 2 when empty or typed, 1 to 3 when filled (this one included) |
| `settings` | none, or one row (below) | |
| `none` | the phone shows nothing new | |

`settings` rows: `voice:dynamic-voice`, `voice:thought-threads`, `voice:auto-transcribe`, `voice-guide:guide-packs`, `practice:celestial-awareness`, `practice:auto-play-whispers`, `practice:gather-photos`, `practice:begin-with-intention`, `appearance:constellation`, `sounds:soundscape`, `sounds:meditation`, `data:view-journey`, `data:export`.

## screens.json

`walkers/_src/<slug>/screens.json` carries what a screen shows that the walk data does not. It is validated when the chapters load (`validateScreens`); an unknown key throws, naming the slug and the key path.

| key | shape | rule |
|---|---|---|
| `honor` | `{after?, replies?, voices?}` | `after` a whole number of minutes (negative = they arrived before you, 0 = together); `replies`, `voices` positive whole numbers. Each must be backed by a line of the chapter's prose. `summary honor` with no params reads them; explicit `after:` `replies:` `voices:` params override. `honor.after` also sets the Honor light's pace |
| `home` | `{clock, prose}` | `clock` a 24-hour `HH:MM`; `prose` quotes the chapter's Home line that gives that time (the test finds it verbatim). On Home cards the status bar reads `clock` instead of the walk's end (Ruling O) |
| `search.<query>` | `[{date, place, length, text}]` | all four are non-empty strings; the query is the one param of `search` |
| `options.stones` | integer | positive; the count on `options stone add` (default 4) |
| `options.waypoint` | string | a chip name (Peaceful, Beautiful, Grateful, Resting, Inspired, Arrived) or a note of 50 characters or fewer |
| `custom` | `{title, instruction, icon?}` | title and instruction non-empty; `icon` is one of the app's icon names |
| `settings.<toggle>` | boolean | `voice-guide`, `dynamic-voice`, `auto-transcribe`, `thought-threads`, `begin-with-intention`, `celestial-awareness`, `collective`, `auto-play-whispers`, `gather-photos`, `sounds`, `haptic`, `seek-sonar` (the app's defaults when absent) |
| `settings.<sound>` | string id | `walkStartBell`, `walkEndBell`, `meditationStartBell`, `meditationEndBell` (bell ids, e.g. `temple-bell`) and `soundscape` (e.g. `evening-crickets`). The soundscape is also named under the meditation circle (`♪ Evening Crickets`); without one the circle names the app's seeded default, `♪ Gentle Stream` |
| `settings.appearance` | string | `auto` (the app default), `light`, `dark` or `constellation`: the mode the Appearance page checks and the Atmosphere card names |
| `settings.breathRhythm` | string | a rhythm slug (`calm` default, `equal`, `relaxing`, `box`, `coherent`, `deep-calm`, `none`): the row Settings → Sounds shows. The app keeps one preference for it, set from Meditation Options too |
| `settings.recordings` | integer, 0 or more | given with `recordingsMB` |
| `settings.recordingsMB` | number, above 0 | given with `recordings` |

## Rulings that bind chapter authors

- **E. Numbers only the chapter prose carries** (Rosa's `nth:270`) are explicit params in the chapter source; the Honor numbers (John's `after: 9`, Rosa's `after: -7`) go in `screens.json` `honor` (Ruling N). A screen leaves the line out without them; it never invents one.
- **F. `summary shared` needs `expires:`.** It is the app's expiry option (label and kanji). The "Returns to the trail on" line shows only with an explicit `on:`; the link is shown truncated, never with an invented token.
- **G. Honor reply and voice counts** come only from `screens.json` `honor.replies`/`honor.voices` or `replies:N`/`voices:N`. Without them that line is omitted.
- **I. Settings recordings count** is shown only from explicit `settings.recordings` (and `recordingsMB`), in the app's format (`12 recordings • 31.4 MB`). The row is always there; the detail never is invented.
- **N. Every note shows the screen its path names.** The end-of-walk summary is the walk's own default (above); Honor numbers live in `screens.json` `honor`, backed by prose.
- **O. The status bar at Home.** Home is after the walk. The status bar stands at the walk's end there, unless the Home prose states a later hour (Grace's "at nine", Elijah's "At four", Maya's "by ten to nine", Amara's "At 8:05"); then `screens.json` `home.clock` carries it. Vague times ("in the afternoon") set nothing.
- **J. Scale.** Phone type is the app's size × 0.82 everywhere. Do not add a rule in the page's CSS in app points.

## The summary after End

The last clock card's End shows the walk's own summary, as the app's `WalkSummaryView` does: `summary honor` on an Honor walk (the Honor section), `summary seek` on a Seek walk that reached a clearing (the Seek story; the app omits it at zero arrivals), and `summary` otherwise. A note keeps the screen its path names; the Honor numbers live in `screens.json` `honor`, not on a summary note (Ruling N).

## The one-state limit

`screens.json` is one state per chapter. Two `settings` screens in the same chapter share its toggles, two `options waypoint` screens share one label, and so on. If a chapter needs the same screen in two states, the chapter cannot show both; pick the one the prose is about.

## Checks

- `node js/walkers-screens.test.js` checks the params, the errors, `validateScreens`, that every phone text is the app's or the walk's, and that Sarah's phone CSS did not change (`js/fixtures/sarah-phone-css.txt`; after a deliberate change run `UPDATE_SARAH_CSS=1 node js/walkers-screens.test.js`).
- `node scripts/walkers/screen-gallery.mjs` rebuilds `screen-gallery.html`, every screen beside the app's own screenshot. Add an entry when you add a variant.
