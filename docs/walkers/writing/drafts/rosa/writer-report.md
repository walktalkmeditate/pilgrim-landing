# Writer report: Chapter One, Rosa

**Status:** draft v1 written and validated (schema `[]`, renderer clean). 1,380 words in total (portrait 364, walk about 1,016), 11 margin notes, 1 crossing. Not built and not committed.

## Choices

- **Life reason for Honor → Walk again.** Rosa walks beside her own first walk from Easter 2025, titled by its intention, *for the dog*. In the app, an own-walk Way takes the walk's `comment`, which is set from the intention, or else the date (`OwnWalkWayBuilder.swift`, `MainCoordinatorView.swift:107`). So that one walk stands out in a list of dates.
- **The cost:** a thaw-and-freeze glaze, a broken ice-grip strap, her hip, nearly not going, Pico sitting down on the ice, and Dale. The ghost of April-Rosa beats her by seven minutes. The summary string `they arrived 7 minutes before you` is real (`HonorSummarySection.swift`), and she reads "they" as herself.
- **The arc:** Arne's words *Thank you, legs*, unsaid for seven years. She touches the boulder (cairn) and says them at the river (Grateful waypoint). This is also the life reason for the Gratitude prompt, which Marisol earned with "thank-you notes for thank-you notes".
- **A silent walk** (no recordings), so the prompt uses Gratitude's silent wording, which explicitly mentions "the places they marked as meaningful", i.e. her waypoint.
- **The cairn spot for Ben:** a granite boulder the size of a bathtub at the corner where her road on the bluff turns back, north of Pioneer Park, next to a gatepost. The street name is not given, because I couldn't verify the corner.
- **Pico:** a 13-year-old beagle, adopted at six the summer after Arne died.

## Assigned features: where each happens

| id | Moment | Line |
|---|---|---|
| mode-honor-again | Before | "Rosa chose Honor, then her own walks." + note `Path → Honor → Choose a way → Walk one of yours again` |
| walk-again | Before | the list under *for the dog*; note mentions summary "walk this again" and the Android "Walk again" title |
| waypoint | 0:29 | "tapped *Drop Waypoint*, and chose *Grateful*" |
| seasonal-colour | 0:00 | "a map gone pale for the winter" + note |
| streak | Before | "*214 days, the path unbroken*… This morning it said 238." |
| milestone | Home | "*270th Walk*" under a ringed seal |
| goshuin-book | Home | "In the seal book she turned to the newest page." |
| cairn-start | 0:21 | "The phone offered to start a new cairn here. She said yes." + `<cross to="ben">` |
| ai-prompt-style | Home | "She found *Generate AI Prompts* and chose Gratitude." |
| weather | 0:00 | "*A clear day for wandering*" greeting; one above °F; weather in walk.json |
| honor-ghost (added) | 0:00, 0:13, 0:44 | the small light at April's pace |

## Unsure or worth checking in the app facts

1. **The streak is collective, not hers.** `StreakFlameView` takes `CollectiveCounterService.stats.streakDays`, a single global counter in pilgrim-worker (`counter.ts`). The prose and the note say so ("It belongs to everyone"). The numbers 214 and 238 are invented, since I can't know the real January 2026 value. It appears on the Settings tab inside `PracticeSummaryHeader`. Android's location wasn't checked.
2. **I didn't use the 108 milestone.** "108 walks. One for each bead on the mala." is a *collective* milestone (`CollectiveMilestone.swift`), and a user who installs after the collective passed 108 never sees it. I used the personal goshuin milestone instead, `nthWalk` every tenth walk, labelled "270th Walk" (`GoshuinMilestones.label`). Her count (Easter 2025 → Jan 18, 2026 is 273 days) fits "nearly one a day". One check: an own-walk arrival may count as an Honor arrival. If this were her first, "First Honor" would outrank "270th Walk", so the story implies she has used Walk again before without saying so. Worth confirming whether own-walk arrivals write an honor arrival waypoint.
3. **Anachronism.** Walk again and Honor landed in iOS in Sept 2026, after this January 2026 walk. John's chapter has the same issue, so I followed the book's convention.
4. **The prompt's practice line** for an own walk says "followed a Way another walker laid down". That's an app quirk, not something I changed.
5. **The weather greeting** fires on entering recording in any non-Seek mode (`ActiveWalkView.triggerGreetingsIfRecording`). I assume Honor isn't excluded.
6. **Seasonal colour:** winter lowers saturation by 15% and brightness by 5% (`Constants.Seasonal`), hence "paler and greyer". I didn't call it "cooler", because the hue shift is −0.02.
7. **The milestone note** lists first walk, every tenth, longest and first of a season. It leaves out longest meditation and the Seek/Honor thresholds.
8. **Geography:** Pioneer Park (515 2nd St N, 45.0607, -92.8085) is real. The route north along the bluff and the boulder corner are approximate and unverified on the ground.
9. **The moon:** Jan 18, 2026 is a new moon, so the prompt may say "under a new moon". The prose doesn't mention the moon.

## v2 changes (after the editorial panel)

Validation: schema `[]`, renderer clean. 1,389 words (portrait 370, walk about 1,019), 11 notes. `walk.json` unchanged. `[REPLY]` left as the token.

1. **Streak** is tied to "She nearly didn't go". She looks at the shared flame, knows she has walked on nearly all of those days, and laces one boot before Pico gets up. The note now says the line shows once the shared counter has loaded, at the top of Settings, only when it is more than one day.
2. **The small light** is named plainly at its first appearance: "It was her own walk from April, keeping her April pace."
3. **The seal** now has "Her 270th walk, nearly all of them on this one road" in prose. "Twice since the first snow she had walked one of her old mornings again" implies earlier walk-agains, so the seal isn't "First Honor".
4. **Home** gives one clause on what the prompt asks: a request about the cold, the hour and the marked place, asking an AI to find what she was thankful for. "Cairn" is explained in prose: a heap of stones walkers leave to mark a way, living on the map, open to anyone's stone.
5. **Cut or recast:**
   - "opinions about ice" became "on ice he sat down and could not be argued with"
   - "That was a different dog" became "their old dog" and "Pico came the next summer"
   - "Nobody had asked her to" kept; its second half cut
   - the Marisol privacy lines recast: no account, nothing to watch, the walks never leave the phone
   - "somewhere to be" became "Her April voice was quicker than her voice now"
   - the bleachers simile and "nearest one to true" cut
   - kept "She would have put it more plainly"; cut "nothing to mark" and "She let it stand"
6. **Dale** keeps the bathrobe, the CD case and the not-yet-bought scraper. The repeated-greeting line and Pico's grudge are cut.
7. **Marisol** is introduced once in the portrait ("At Christmas Marisol came home and showed her the rest of it"). Later mentions don't repeat "had shown her… too".
8. **Walk again** is now her experience ("walked one of her old mornings again, with the old line laid on the road ahead of her"), not the app's capability.
