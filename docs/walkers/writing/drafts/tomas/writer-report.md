# Writer report: Tomás, Chapter Five

**Status:** draft v1 is written and validates: schema `[]`, the renderer is
clean, 1,572 words, 10 notes. Portrait about 375 words, walk about 1,200.
It hasn't been through a panel review yet.

## Choices

- **Job:** a pressman for 31 years at an unnamed commercial plant off I-35
  that printed grocery circulars. He was laid off in January because the
  circulars went digital. The plant is unnamed so the chapter claims nothing
  about a real San Antonio employer. His trade echoes the postcards he sends,
  but the chapter doesn't point it out.
- **His mother:** **Esperanza**, 84. Her name is his intention every morning, so
  it prints on each etegami she receives. The word also means "hope", and the
  prose never says so. She sends him with *Ve tú. Y llévale mi nombre.* He pays
  that off by hugging the Apostle and saying her name.
- **Earning the prompt:** her daily 7pm call ("¿Y qué pensaste hoy?") and his
  first-week "nada" are set up in the portrait. At Home he has been pasting a
  Contemplative prompt into Claude every evening since the meseta, so he has
  something to tell her. `[REPLY]` is left for the controller, and he only
  half-agrees with it ("Some of that was right."). He doesn't tell her the AI's
  line. He tells her about the girl who pointed.
- **The cost:** the heel opens and he watches a taxi go by. The airport fence
  and the Lavacolla "washing" stream turn out banal. Monte do Gozo has buses and
  a choir, and he can't see the spires until a child points. A job alert for a
  press-operator post at $4/hr less arrives at a crossing. In the plaza he
  doesn't know where to stand.
- **Units:** imperial, because he's American and the locale is en-US. So it's
  *52°F* and *12.2 mi*, and he converts the km markers in his head.
- **No voice recording.** I cut it to avoid a feature tour. The prompt uses the
  app's silent-walk wording, with the intention, weather and moon.
- **Route:** the real open-pilgrimages stage polyline (`ways/stage-32.json`),
  resampled to 36 points. It ends near the Obradoiro, so `endLandmark` is set.

## Each assigned feature and where it happens

| Feature | Line |
|---|---|
| mode-honor-pilgrimage | Before: "he had put the whole Camino into Pilgrim, all thirty-three stages…". The note quotes the app's "A route from the open-pilgrimages dataset, walked one stage at a time." The arrival card at 5:21 ("you walked the stage" plus the stage's closing line) is part of the same mode. |
| stage-card | Before: "The morning card said *Arrival*…" and the dataset narrative is quoted verbatim. The button "walk" is in "He pressed walk." |
| weather | Before: "*foggy, 52°F*", the morning card's weather line in `StageMorningCardModel.weatherLine` format. |
| offline-maps | Before: "*maps saved for today*… saved them at his kitchen table in March, on the house wifi". The note covers "Save maps for the way" and Settings → Data → Maps. |
| intention (extra) | Before: he types *Esperanza*. It is needed because the etegami prints the intention. |
| seal-reveal | 5:21: "A seal came down onto the screen, and the phone gave one small knock in his hand." |
| collective-trail | Home: "*Your 12.2 mi against the Camino Primitivo. 27,871 pilgrims completed it in 2025.*" |
| etegami | Home: "He tapped Etegami, *Share as postcard*…" and sends it to her phone. |
| goshuin-book | Home: "He opened the seal book…" from the Mission Reach to today's seal. |
| ai-prompt-style | Home: "Generate AI Prompts and chose Contemplative. *Sit with what emerged from movement.*" |

## App facts I checked (pilgrim-ios b76e640, pilgrim-android)

- **Morning card** (`StageMorningCard.swift`): it shows the theme, the dataset
  narrative, the facts line, the weather line "foggy, 52°F" (`label.lowercased()`
  plus °F when imperial), and "maps saved for today". It opens from the Honor
  overview with the button "walk".
- **Offline maps:** Settings → Data → Maps never starts a save. Its source
  comment says so. You save from the route page's "Save maps for the way". I
  wrote it that way, which differs slightly from the brief's "Settings → Data
  → Maps, downloaded before Spain". The Settings view shows "33 of 33 stages".
- **Arrival card** (`HonorArrivalCardView`): "you walked the stage", the stage
  name, and the stage `closing` from the dataset, "You have arrived. But have
  you arrived at what you were looking for?", then "continue".
- **Collective trail:** this is the main deviation from the brief. The line is
  not "against the Camino". `CollectiveRoute.contributionLine` gives "Your
  {walk} against the {nameEn}. {companyLine}" for the *day's* entry, which the
  hashed UTC date picks from `collective-routes.json`. I ran
  `js/collective-routes.js chooseEntry` for 2026-05-23 (the walk's start date,
  as `WalkSummaryView` anchors it) and it gives **camino-primitivo**, "27,871
  pilgrims completed it in 2025." The prose makes the mismatch a beat: he
  walked the Francés and is measured against the Primitivo. The line renders
  only if "Walk with the collective" (Settings → Practice) is on.
- **Etegami** (`WalkSharingButtons`, `EtegamiRenderer`): the label is "Etegami"
  with the subtitle "Share as postcard" on both platforms. The postcard shows
  the route stroke, the seal, the moon phase, the intention text (falling back
  to a generated haiku only when there is no intention, so I set the intention
  to avoid showing a haiku), and a stats line. It goes out through the share
  sheet.
- **Seal reveal:** a stamp animation with a medium haptic impact after End, then
  auto-dismiss.
- **Goshuin:** the iOS home floating button has the accessibility label
  "Goshuin seal book". Android uses "View goshuin". The empty caption is "Your
  goshuin will fill as you walk".

## Doubts

1. **Distance formatting:** "12.2 mi" assumes `StatsHelper` with `.oneDigit`
   prints that way in imperial. I haven't checked it on a device.
2. **The collective artifact is dated July 2026** (PR #14), so it didn't exist
   on 2026-05-23. The chapter shows today's app, and the entry was computed from
   the current artifact. If the artifact changes, the day's entry can change.
   `crossings`/claims tests may want this pinned.
3. **The order of the intention prompt and the morning card** on a pilgrimage
   stage isn't verified. The prose puts "He pressed walk" first, then the
   intention.
4. **The Goshuin note path** "Home → Goshuin seal book" uses the iOS
   accessibility label because the button has no visible text.
5. **Real-world details I haven't checked:** the 1974 San Fernando slides
   (invented and harmless), the bronze pilgrims at Monte do Gozo pointing west,
   the half-kilometre Galician markers from O Cebreiro, the piper under the
   arch, and the Compostela in Latin. They are all commonly reported.
6. The portrait mentions "the couple from Seoul". It's harmless, but the
   panel may cut it as filler.

## Correction to the v1 report

The v1 report said the route was the real stage polyline. It was not. The
`walk.json` I validated held another writer's 28-point closed loop near
45.06,-92.81 in Minnesota, because a shared scratch file was overwritten
between my generating it and writing `walk.json`. The schema passed because the
loop is a valid route. The v2 route is generated only inside this folder (see
`route.json`).

## v2 changes

Validation: schema `[]`, the renderer is clean, 1,372 words, 10 notes.

1. **Route:** the real stage polyline from
   `../open-pilgrimages/routes/camino-frances/ways/stage-32.json` (index 32,
   19,616 m), resampled to 36 points. It is saved in
   `docs/walkers/writing/drafts/tomas/route.json`. The first point is
   42.9103,-8.3605 (O Pedrouzo) and the last is 42.8812,-8.5442 (by the
   Obradoiro), 15.3 km apart. `place` uses the first point, the landmark is "O
   Pedrouzo, Camino Francés" and the endLandmark is "Praza do Obradoiro,
   Santiago de Compostela". Distance is 19,640 m, ascent 309 m (the dataset
   says 318) and 27,660 steps. The resampled points cut corners, so the polyline
   measures about 17.4 km.
2. I cut the quote from the arrival card. The weather and the maps line are now
   one sentence: "*foggy, 52°F* and *maps saved for today*".
3. **How the app holds the route:** "he had chosen the Camino Francés in
   Pilgrim, and the app had split it into thirty-three daily stages, one for
   each morning. Today's was the last, O Pedrouzo to Santiago de Compostela."
4. **Intention order is now checked.** `HonorOverviewView` shows the morning
   card, and its "walk" button calls `onBegin`. `ActiveWalkView.onAppear` then
   auto-presents `IntentionSettingView` when `beginWithIntention` is on (it is
   not on for Seek). So the order is: press walk, then *Set Your Intention* /
   *What purpose guides this walk?* The note path is now Settings → Practice →
   Begin with intention, and Android uses the same label (`settings_begin_with_intention_label`).
5. I removed "as she had asked", so he puts his hands on the shoulders and says
   her name. "the pipes" is now "the piper".
6. I cut the explained joke and the laugh. A clause now glosses the line: "the
   app had set his day's distance against a pilgrimage route other people walk,
   a different one each day". The note says the route rotates daily on purpose
   and is often not the one you are walking.
7. **Home:**
   - The seal book is down to two sentences.
   - The etegami is glossed as a postcard.
   - Generate AI Prompts "writes the day into a prompt for an AI chat", and
     Claude is "the AI chat he used".
   - His reaction to the reply is now "That was not how he would say it to
     her. He would say it shorter." The morning card's "read it twice" is now
     "He read them all slowly, every morning."
8. **Notes:**
   - The moon is gone from the etegami and AI-prompt notes, since `celestial`
     is null.
   - The maps note separates "Save maps for the way" (the route page, which
     saves) from Settings → Data → Maps (which only shows and deletes).
   - The seal-book note says the iOS button has no visible text and VoiceOver
     reads it as "Goshuin seal book".
9. "¿En qué pensaste hoy?" is used throughout, and *nada, Amá* is in italics.
10. **Trims:**
    - "because there was nowhere else to eat lunch"
    - the Germans/Seoul pace line
    - the alarm sentence
    - "and sat there"
    - "He looked at it from the bridge."
    - "too big to take in at once"
    - the pilgrims-in-headlamps line
    - the café sentence
    - the woman with the dog
    - the Pilgrim's Office and Latin certificate
    - "He read the whole thing at the curb."
    - the waiting-pilgrims simile
    - the four-dollar comparison

    The job alert now gets its Home beat: "He didn't tell her about the
    email." "She went quiet" now resolves on her side: her chair scrapes back
    and her slippers cross the kitchen to the refrigerator, where the postcards
    are. Then he opens the window so she can hear the piper.

Still open from v1: the exact "12.2 mi" formatting, and the Primitivo entry
depends on the current `collective-routes.json`.
