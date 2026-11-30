# Writer report: Chapter Ten, Grace

**Status:** draft v1 written. The renderer runs clean. The schema returns **two errors, both on `narrativeArc`**, because `walk-schema.mjs` and `prompt.mjs` disagree on its shape (see Doubts, item 1). Not built, not committed.
**Words:** 1,379 by the renderer. That's a 359-word portrait, plus a 1,020-word walk without notes (1,215 with them). 8 margin notes, 0 sounds.

## Files

- `walkers/_src/grace/chapter.html`
- `walkers/_src/grace/walk.json`
- `walkers/_src/grace/reply.md` (placeholder)
- `docs/walkers/writing/drafts/grace/outline.md`
- `docs/walkers/writing/drafts/grace/draft-v1.md` (generated from chapter.html, so the two match)
- `docs/walkers/writing/drafts/grace/writer-report.md`
- Scratch files, all in `drafts/grace/`: `ways.py`, `parse.py`, `parse2.py`, `route.py`, `sample.py`, `ways.json`, `fullroute.json` and `route.json`. They hold the OSM path geometry and the time-sampled route. I deleted the 4 MB `osm.xml`.

## Choices

- **The ritual is the Sunday letter.** At boarding school, Folake made Grace write every Sunday ("Dear Mummy, I am fine. How is everybody?") and kept the letters in a Bata shoebox. At Home, none of the six styles is a letter, so Grace writes her own: Create Your Own, "Letter home", written in one go "the way she used to write on Sundays". She sends none of the reply ("close to something she would write, and nothing she would send"). That line holds up whatever `[REPLY]` turns out to be.
- **The photo she can't send without explaining** is the bench. In week two she sat on it for an hour, then told her mother the lab had gone well. She pins it for herself, so it also goes into the prompt. Trim start & end then keeps it off her mother's page, because it is 120 m from the end of a 2,717 m route. The trim drops coordinate-bearing photos outside the kept window (`WalkShareViewModel.swift` around line 485), so this is a true use. Hannah's rule ("never post where you start") gives the life reason for switching it on.
- **The costs:**
  - Signal. Her mother's message arrives late, her reply sits with a clock beside it, she has one bar and then none, and she shares at nine on the college wifi.
  - The tourists' elbows.
  - The recording she stops before "the rest".
  - The hour. It is the same clock in Durham and Lagos on 11 Oct, and in two weeks it won't be.
  - Choosing how long the page should live. 1 moon ends before she flies home, and 1 cycle would keep this October for a year, so she picks 1 season.
  - Steps turned off "because her mother would compare them with her own".
- **The credit goes to her.** She chooses what to pin, what to trim, voice or ambience, the reflection, the lifetime, and her own prompt. No sentence praises the app. The single plain sentence on what Pilgrim does is in Before.
- **Weather** is in the prose ("Twelve degrees, and a wind coming up the river"), in the prompt ("twelve degrees and partly cloudy"), and in walk.json.
- **"The way" simile** is used once, in Home. There are no em dashes in my prose. The only one is inside the verbatim Trim caption.
- **Route.** A loop from the west end of Prebends Bridge, on real OSM footways: the west bank to Framwellgate Bridge, back past the Old Fulling Mill weir, round the south of the peninsula to Kingsgate Bridge, back, and across Prebends Bridge. The 36 points are sampled evenly in *time*, not distance. `promptInputFromWalk` maps a recording's second to a route index linearly, so this puts each recording at its real place: the west bank, the weir (54.7728, -1.5784) and near Kingsgate.
- **Recording wpm.** I set the recordings at 101 and 114 wpm, measured. "Listen." reads ~1 wpm, because it is 40 s of water.
- care: null. This is not a heavy chapter.

## Assigned features and where each happens

| Feature | Line |
|---|---|
| mode-wander | Before: "She chose Wander, because she didn't know where she would stop, and pressed Start." + note Path → Wander ("walk · talk · meditate") |
| voice-record | 0:04: "pressed Record" + recording 1. 0:19: "Listen." and the weir. 0:32: the jollof recording. Note: During a walk → Record (Android: the record button on the walk screen) |
| reliquary | Before: *Gather walk photos* turned on + note (Apple Photos; never copied or uploaded; Android: photo gallery). Home: "a row of six photos from her camera roll… She long-pressed three and pinned them to the route" + note (Android "Pin to walk") |
| share-journey | Home: "Then Share Journey. *Create a web page.*", the *Share these details* toggles (steps off, Reliquary Photos on), *Reflection* (97/140 chars), *This walk lives for* → 1 season + note |
| share-interactive | Home: "Under *Walk with me* she switched on Interactive… tapped it over to ambience". *Trim start & end* is quoted verbatim. Notes on Interactive (transcripts stay on the phone) and on Trim |
| ai-prompt-custom | Home: "She pressed Create Your Own, typed *Letter home*…" + note. walk.json `prompt.custom` (instruction 344 chars) |
| weather | Before: "Twelve degrees, and a wind coming up the river." Home: "twelve degrees and partly cloudy". The Create Your Own note says the prompt carries the weather. walk.json weather partlyCloudy, 12°C |

## Strings verified in ../pilgrim-ios (read-only)

- `Views/WalkSharingButtons.swift`: "Share Journey", "Create a web page", "walk.pilgrimapp.org".
- `Scenes/WalkShare/WalkShareView.swift`: "Share these details", "Reliquary Photos", "Photos will be visible to anyone with the link.", "Reflection" (140-character cap), "This walk lives for", "Expires …".
- `WalkShareViewModel.swift`: "1 moon" (30 days), "1 season" (90 days) and "1 cycle" (365 days). 1 season from 11 Oct expires around 9 Jan 2027, which matches "in January".
- `InteractiveShareSection.swift`: "Walk with me", "Interactive", the living-map subtitle, the "voice"/"ambience" chip, "Trim start & end" and its caption (quoted verbatim).
- `TourBuilder.swift`: "Transcripts never leave the device".
- `PracticeCard.swift`: "Gather walk photos" and "Photos stay in Apple Photos — never copied or uploaded."
- Reliquary: long-press → pin, and the preview's "Pin to map" (`PhotoReliquarySection.swift`, `PhotoPreviewSheet.swift`).
- `CustomPromptEditorView.swift` and `PromptListView.swift`: "Create Your Own", Title, Instruction, maximum 3.
- Android (strings.xml): the same share strings; "Pin to walk"; reliquary description "Pinned photos stay on your device unless you choose to share or export the walk."
- Prompt photo fields follow iOS `PromptListView.buildPhotoContext`: "640 m in" / "1.7 km in", a short-style time ("16:42" in en-GB), salientRegion values from `PhotoContextAnalyzer`, and the arc rules from `PhotoNarrativeArc.swift`. Wide (top) → detail (center) gives `wide_to_detail`, zero people gives `alone`, and "tree" in 2 of 3 photos meets the threshold, so it is a recurring theme.

## Doubts

1. **The schema and the prompt contradict each other on `narrativeArc`. This needs a controller fix.**
   - `walk-schema.mjs:149,151` requires a *string* when photos are present.
   - `prompt.mjs:393–400` reads an *object* (`attentionArc`, `solitude`, `recurringTheme`, `dominantColors`), and so does `docs/walkers/prompt-assembly.md`.
   - With a string, `assemblePrompt` throws "Cannot read properties of undefined (reading 'join')". I checked this.
   - As instructed, I followed prompt.mjs. walk.json carries the object, the prompt assembles correctly, and the schema reports 2 errors.
   - The fix is in the schema: accept null or an object with those four keys (`dominantColors` an array), and require it when photos are non-empty. The schema test at `walk-schema.test.mjs:58` still holds. Grace is the first walker with photos.
2. **Honor from Lagos doesn't work.** The brief says Folake walks Grace's walk in Honor and records replies. But the Honor engine anchors to the Way within 60 m (`HonorEngine.swift`, fallback anchor), so from Lagos the companion would wait at the start, and voice replies happen at the spot. So the chapter never says Honor. Folake walks the **web page** ("Anyone with the link can walk it there"), which needs no app and works from anywhere. The next morning shows only her WhatsApp voice note, with no app reply. If you want her to install Pilgrim and reply in Honor, she would have to be in Durham.
3. **Time difference.** places.md says Durham is "one hour from Lagos". On 11 Oct both are UTC+1. I made that the cost: the same clock now, and an hour apart from 25 Oct. Places.md could be corrected.
4. **The Android reliquary path.** I assumed the setting also sits under Settings → Practice on Android; only the label was verified. Android's long-press pin flow was not checked; only the "Pin to walk" button was.
5. **Uploads and the gather.** The prose keeps "gathering never copies or uploads" separate from sharing, which does upload the pinned photos and voice "over your connection". This is accurate, but a panel may want it said more plainly.
6. **"Golden" at 4:30pm.** Sunset in Durham on 11 Oct is about 18:13 BST, so the true golden hour starts nearer 17:15. The prose puts low sun on the stone at 0:12 (16:42), which is plausible with the sun about 12° up.
7. **Lagos details** I chose without a check from a Lagosian: Surulere, Yaba market, Shoprite, NEPA for power cuts, and a generator under the voice note.

## v2 changes (after the editorial panel)

**Validation:** the schema now returns `[]`, because the `narrativeArc` fix has landed. The renderer runs cleanly. The prompt assembles. The renderer counts 1,343 words: a portrait of about 340 and a walk of about 1,005 without notes. There are 8 notes, and `[REPLY]` is kept as the token. The prose is saved as `draft-v2.md`, which was generated from chapter.html.

1. **Timeline.**
   - "Six weeks" is now "Three weeks", in the portrait and in walk.json `description`.
   - The bench moves to "the Tuesday of the first week of lectures" (6 Oct).
   - Her mother's request moves to "On Thursday" (8 Oct), so it comes after the bench.
2. **Pin, then trim.**
   - After pinning: "The bench was for her. Her mother didn't need to see it."
   - After Trim: "It stayed on her map and came off her mother's."
3. **Who can see what.**
   - New paragraph: the page opens "in a browser in Surulere, with no app and no account". It says "Anyone with the link could see the photos and hear the voice", and that the words her phone wrote down from her voice stay on her phone.
   - The Share Journey note now quotes "Photos will be visible to anyone with the link."
   - Folake "still did" teach. The WhatsApp line now reads "Open this before your first lesson."
4. **Home is no longer a settings tour.**
   - Cut: the stats toggles (steps), the list of recordings, the expiry date and "Create a web page".
   - What remains: pin, Share Journey with its lifetime and Reflection, Interactive told as her mother's experience (Grace's voice coming in where she spoke), Trim, and Create Your Own.
   - The prompt has its life reason: "None of the six was a Sunday letter." Prompt style is glossed as "the instruction at the end of it".
5. **Hannah and the app.**
   - Hannah's roles are now one portrait paragraph: Hartlepool, "pet", the oven, the river path, and her rule "Never post where you start, pet. They can follow you home."
   - The swan walk and installing the app move to Before.
6. **Glosses.**
   - 1 moon, 1 season and 1 cycle are glossed in the note as "about a month, three months or a year", and in the prose as "One month… One year".
   - Ambience is glossed: "so it would play as the sound of the place".
   - Reflection is glossed: "a line of her own for the page".
   - "flew home in December", and 1 season lasts "past Christmas".
7. **Lagos details.**
   - NEPA is gone. The generator now appears only in the morning voice note.
   - The coat line is now "a coat the trader in Yaba swore was made for England" … "The coat was made for a Lagos harmattan." The irony is stated.
   - Shoprite becomes Balogun Market.
8. **Where she started.** "The east end of Prebends Bridge, across the water from where she had started."
9. **Cut lines.**
   - "didn't fall so much as hang"
   - "In six weeks it was the loudest thing…"
   - "the way she used to write on Sundays"
   - "would have to travel further"
   - "so her mother could walk the same river on a map from Lagos"
10. **The closer no longer depends on the reply.**
    - The closer now reads: "One line said [REPLY]", then "She closed it and opened WhatsApp. Under the link she wrote her own, four lines, starting *Dear Mummy*…"
    - Nothing comments on what the line says.

**Added:** "She had been to London twice, and never further north." This brings the portrait back near 350 words, and it supports the "don't explain England" instruction.

**Unchanged:** the route, the recordings, the photos, the arc and the times. The first and last route points are both 54.7708, -1.5803, the west end of Prebends Bridge.
