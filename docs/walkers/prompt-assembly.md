# How the app assembles an AI prompt (port reference)

Unverified against a device copy: the en-US short-time separator (U+202F before AM/PM) and the ' at ' date/time joiner.

Source: `pilgrim-ios` at `b76e640`. Paths below are relative to that repo.
Strings are quoted verbatim from the source. `\n` means a real newline.
Character codes: `—` is U+2014, `–` is U+2013, `→` is U+2192, `°` is U+00B0.

`scripts/walkers/prompt.mjs` must reproduce exactly the string described here.
The detail view copies the assembled `prompt.text` unchanged
(`Pilgrim/Scenes/Prompts/PromptDetailView.swift:53`).

## Skeleton (`Pilgrim/Models/Prompt/PromptAssembler.swift:15-46`)

There is no trailing newline:

```
{preamble}[ {walkCharacterNote}]\n\n---\n\n**Context:** {metadata}[ | {weather}]
{contextDossier}{walkRecord}\n\n---\n\n{instruction}[ {intentionSuffix}]\n\n{responseContract}
```

- `hasSpeech` is true when there is at least one transcribed recording. It
  chooses between the speech and silent version of every voice string.
- The intention suffix, appended to the instruction when an intention exists:
  ` Ground your response in the walker's stated intention: '{intention}'. Return to it. Help them see how their walk — its pace, its pauses, its moments — spoke to this purpose.`

## Walk-character note (`WalkCharacter.swift:9-54`)

```
noun = "a walk"; elaboration = none
if duration >= 3600: noun = "a long walk"; elaboration = " — the kind where thought thins out and something quieter takes over"
elif duration < 900: noun = "a brief walk"; elaboration = ", taken anyway — brevity is not smallness"
local hour h of startDate: h >= 20 or h < 5 -> timePhrase "into the night"; elif h < 9 -> "begun before the day claimed its shape"
tail: illumination >= 0.97 -> "under a full moon"; <= 0.03 -> "under a new moon"; meditations non-empty -> "with stillness folded into it"
if no elaboration, no timePhrase and empty tail -> no note
sentence = "This was " + noun + [" " + timePhrase] + [elaboration] + [", " + tail.join(", ")] + "."
```

`duration` is the active duration in seconds.

## Context line (`ContextFormatter.swift:145-168`)

`Walk duration: {floor(duration/60)} minutes | Distance: {distance} | Time: {timePhrase} | Moon: {name} ({round(illum*100)}% illumination)`

- `timePhrase` is `{start} on {dateTime}` when the start and end time-of-day
  match. Otherwise it is
  `began in the {start}, ended in the {end}, on {dateTime}`.
- The end is `start + duration + total pause seconds`.
- Time of day by local hour:
  - 5–8: `early morning`
  - 9–11: `morning`
  - 12–13: `midday`
  - 14–16: `afternoon`
  - 17–19: `evening`
  - otherwise: `night`
- `dateTime` is the date in medium style, then ` at `, then the time in short
  style. For example, en-US gives `Mar 14, 2027 at 6:40 AM` and en-GB gives
  `14 Mar 2027 at 06:40`.
- Since iOS 17, the en-US short time has U+202F before AM/PM.
- `distance` comes from `MeasurementFormatter` at natural scale, medium unit
  style, with at most one fraction digit and trailing zeros dropped. The unit
  follows the locale:
  - en-US: `ft` below 0.1 mi, else `mi`
  - en-GB and metric locales: `m` below 1 km, else `km`

  Examples: `2.6 mi`, `4.2 km`, `820 ft`, `500 m`.
- Weather (`ContextFormatter.swift:123-140`) is written
  `Weather: {label}, {temp}[, humidity {trunc(h*100)}%][, {wind}]`.
  - Labels:
    - clear → `Clear`
    - partlyCloudy → `Partly cloudy`
    - overcast → `Overcast`
    - lightRain → `Light rain`
    - heavyRain → `Heavy rain`
    - thunderstorm → `Thunderstorm`
    - snow → `Snow`
    - fog → `Foggy`
    - wind → `Windy`
    - haze → `Hazy`
  - Temperature: `%.0f°C`, or `%.0f°F` when the distance preference is miles.
  - Wind in m/s:
    - <2: `calm`
    - <5: `gentle breeze`
    - <10: `moderate wind`
    - <15: `strong wind`
    - otherwise: `very strong wind`

## Context dossier, in order (`PromptAssembler.swift:51-92`)

Each part begins with `\n\n` and appears only if its condition holds.

1. **Celestial** (only when celestial awareness is on). The line is
   `**Celestial Context ({Tropical|Sidereal}):** {Planet} in {Sign} ({trunc deg}°)[ Rx] | …`
   for Sun, Moon, Mercury, Venus, Mars, Jupiter and Saturn. Then, in order:
   - ` | Hour of {Planet}`
   - `[ | {Element} predominates]`
   - `[ | {Planet} enters {Sign}]…`
   - `[ — {marker}]`
2. **Practice**, always present:
   - **wander:** `**About this practice:** This walk was a wander — no destination, no goal; the path chose itself.`
   - **seek:** `**About this practice:** This walk was a Seek. The walker surrendered the choice of destination: a seed cast hidden clearings across the map, veiled in fog, revealed only by nearness and stillness. Arriving is not achievement; it is consent to be led.` One of these follows:
     - 0 arrivals: ` No clearing was reached this time — the seek honors this too; some walks are about the looking.`
     - 1 arrival: ` One clearing was found, reached in the {tod}.`
     - n arrivals: ` {n} clearings were found — the first in the {tod}, the last in the {tod}.`
   - **honor, shared walk:** `**About this practice:** This walk was an Honor. The walker followed a Way another walker laid down, hearing their voices where they were spoken. Two traveling together; the line was traced, not raced.`, then `[ The Way: {wayTitle}.]`, then either ` The end of the Way was reached.` or ` The Way was left before its end, which the practice honors too.`
   - **honor, pilgrimage:** `**About this practice:** This walk was an Honor on a pilgrimage route. The walker followed one day's stage of a route walked for centuries, guided by the route's own places rather than by a companion's voice. The line was traced, not raced.`, then:
     - ` The route: {routeName}.`
     - `[ The stage: stage {i} of {n}.]`
     - `[ Named: {wayTitle}.]`
     - then either ` The end of the stage was reached.` or ` The stage was left before its end, which the practice honors too.`
3. **Intention:** `**The walker's intention:** "{intention}"\nThis intention was set deliberately before the walk began. It represents what the walker chose to carry with them. Let it be the lens through which you interpret everything below.`
4. **Location:**
   - Start and end known: `**Location:** Started near {start} → ended near {end}`
   - Start only: `**Location:** Near {start}`
   - The end is only geocoded when the end is more than 500 m from the start.
5. **Pace** (only with at least 10 moving speeds of ≥ 0.3 m/s):
   `**Pace:** Average {pace(mean)} (range: {pace(max)}–{pace(min)})`.
   - `pace(mps)` = `%d:%02d min/km` (or `min/mi` for en-US) of
     `1000/mps` or `1609.34/mps` seconds, truncated.
6. **Pauses** (only pauses ≥ 60 s):
   `**Pauses:** Paused {n} time[s] ({round total min} min total); the longest, {round min} min, began at {time}.`
7. **Elevation** (only when the climb or descent is over 10 m):
   `**Elevation:** climbed {x m}, descended {y m}.`
   - Either part is dropped if it is ≤ 10.
   - Rounded metres, or feet (×3.28084, rounded) when the preference is miles.
8. **Waypoints:** `**Waypoints marked during walk:**\n` followed by lines
   joined with `\n`. Each line is `[{time}, GPS: {lat %.5f}, {lon %.5f}] {label}`.
9. **Photos** (pinned only):
   ```
   **Photos pinned along the walk:**
   \nPhoto {i} ({dist} in, {time}, GPS: {lat}, {lon}):
   [\n  Scene: {tags}]
   [\n  Text found: "{t}", …]
   \n  People: {none|n}
   [\n  Animals: …]
   \n  Outdoor: {yes|no}
   \n  Focal area: {region}
   ```
   With a narrative arc, this follows:
   `\n\nVisual narrative: {arc}. {solitude}[ Recurring theme: {themes}.]\nColor progression: {c1 → c2 …}`.
   - Arc sentences:
     - `detail_to_wide`: `Attention progressed from close-up detail to wider views`
     - `wide_to_detail`: `Attention narrowed from wide views to close-up detail`
     - `consistently_close`: `Consistently focused on close-up detail throughout`
     - `consistently_wide`: `Consistently captured wide, open views throughout`
     - `single`: `A single captured moment`
     - anything else: `A varied visual rhythm throughout`
   - Solitude sentences:
     - `alone`: `A solitary walk — no people in any photo.`
     - `with_others`: `People present in the photos — a social walk.`
     - otherwise: `Some moments alone, some with others.`
   - Chapters supply the arc as data, because the app's theme tie order is
     random.

## Walk record, in order (`PromptAssembler.swift:112-148`)

10. **Transcription:** `**Walking Transcription:**\n\n` followed by entries
    joined with `\n\n`. Each entry is
    `[{time}][ [GPS: {lat}, {lon}[ → {lat}, {lon}]]][ [~{trunc wpm} wpm, {label}]] {text}`.
    The wpm label:
    - <100: `slow/thoughtful`
    - <140: `measured`
    - <170: `conversational`
    - otherwise: `rapid/energized`
11. **Language** (only with transcription): `**Detected language:** {English}`.
12. **Meditation:** `**Meditation Sessions:**\n\n` followed by lines joined with
    `\n`. Each line is `[{start} – {end}] Meditated for {s} sec`, or
    `… for {m} min {s} sec` when s ≥ 60.
13. **Recent walks:** `**Recent Walk Context (for continuity):**\n\n` followed
    by lines joined with `\n\n`. Each line is
    `[{MMM d}[ – {place}][ in {weather lowercased}][, {celestial}]] "{preview}"`.
    - At most 3, newest first.
    - The preview is cut at a word boundary at 200 characters, plus `...`.
14. **Threads dossier:** an opaque string beginning
    `**Thought threads (on-device linguistic analysis):**`.
15. **Attend to:** `**Attend to:**\n- {d1}\n- {d2}`, with at most 4 items.

## Response contract (`PromptAssembler.swift:207-268`)

`\n\n**How to respond:**\n` followed by `- {line}` items joined with `\n`, in
this order:

1. The style's own rules (custom styles have none).
2. With speech: `Respond in the language the walker speaks in the transcription.`
   and `If more than one voice appears in the transcription, honor it as a conversation — attend to what happened between the speakers, and never guess at names.`
3. With a threads dossier:
   - `The thought-thread marker profiles are descriptive on-device linguistic signals, not assessments — interpret them gently, never produce clinical or diagnostic language, and never treat a single walk's numbers as meaningful on their own.`
   - Then one interpretive-key line, built from these clauses joined with a
     space. Include a clause only when the dossier contains the trigger text:
     - `absolutist words` → `Read the absolutist-word share as how fixed the walker's framing was, and self-focus as how far they placed themselves at the centre of it.`
     - `raw counts only`, when the previous clause is also present →
       `Where a recording gave raw counts instead of a share, read them as a bare tally — too few words to read as a rate, so do not weigh them.`
     - `raw counts only`, alone → `Read the absolutist and self-focus counts as a bare tally of how fixed the walker's framing was and how far they placed themselves at the centre of it — too few words to read as a rate, so do not weigh them.`
     - `modal lean:` → `Read the modal lean as the frame the walker was working inside — obligation means the frame constrained them, counterfactual means they were already replaying alternatives, possibility and tentative mean it was still open, intention means they had settled on a course, and desire means they were naming a want rather than a plan.`
     - End the line with ` None of these has a fixed meaning; read each through this walk's intention and practice.`
     - Omit the line entirely if no clause applies.
4. Always: `Draw only on what this walk actually holds — never invent details, events, or memories that are not in the context above.`

## Styles (`Pilgrim/Models/Prompt/WalkPromptVoices.swift`)

The standard preamble, used by Contemplative (silent) and by every custom style:
- Speech: `These are voice recordings captured during a walk, transcribed as spoken. They represent unfiltered thoughts, observations, and feelings that surfaced while moving.`
- Silent: `This walk was taken in silence — no words were spoken, only movement. The walker chose presence over expression, letting the body speak through pace, pauses, and the places it was drawn to.`

| Style | Preamble (speech) | Preamble (silent) |
|---|---|---|
| contemplative | `During a walking meditation, these words arose naturally from the rhythm of movement and breath. They were not planned or curated — they emerged as the body moved through space.` | standard silent |
| reflective | standard speech | `A walk taken without words. The walker moved through the world in observation, letting thoughts form and dissolve without voicing them.` |
| creative | `A walker spoke these words into the open air while moving through the world. They are raw material — fragments of observation, feeling, and thought gathered by a body in motion.` | `A silent walk — no spoken words, only footsteps marking time and space. The raw material here is movement itself: the distance covered, the pace kept, the places the walker paused or marked.` |
| gratitude | `These words were spoken during a walk — a time of moving through the world with awareness. Somewhere in these observations and thoughts are seeds of gratitude, even if not explicitly stated.` | `This walk was taken in silence — a choice to simply be present with the world rather than narrate it.` |
| philosophical | `Walking has long been a companion to philosophical thought — from Aristotle's peripatetic school to Kierkegaard's daily constitutionals. These words emerged during such a walk, where movement and thought intertwined.` | `Walking in silence has a long philosophical tradition — from Zen walking meditation to Kierkegaard's solitary constitutionals. This walk carries that lineage, choosing wordless presence over verbal reflection.` |
| journaling | `The following are raw, unedited voice recordings from a walk. They capture thoughts as they occurred — scattered, honest, and in the moment.` | `The following is a walk taken without voice recordings. No words were spoken — only footsteps, pauses, and marked waypoints tell the story.` |

Instructions (speech / silent):

- **contemplative**
  - Speech: `Please receive these walking thoughts with gentleness. Help me sit with what emerged, without rushing to analyze or fix. What was my body and spirit trying to tell me through these words? What wants to be noticed, held, or simply acknowledged? Respond in a contemplative, unhurried tone.`
  - Silent: `Reflect on what this silent walk might reveal. What does its rhythm suggest? Its pauses, its waypoints, its duration? Help the walker see what their body and feet were saying when their voice was still. Respond in a contemplative, unhurried tone.`
- **reflective**
  - Speech: `Please analyze these walking reflections for patterns, recurring themes, and emotional undercurrents. Where the walk's own record supports it — the stated intention, a word that recurs, a shift in pace — name what connects the moments; where it does not, say less rather than reaching. Note any genuine tension the record shows, and do not manufacture one. Offer observations that help me understand myself better.`
  - Silent: `Read the shape of this walk — its pace, its pauses, its waypoints — as you would read a text. Where the walk's own record supports it, name the patterns you find; where it does not, say less rather than reaching. What might the walker have been processing? What does the choice of silence itself suggest? Offer observations that help them understand themselves.`
- **creative**
  - Speech: `Transform these walking fragments into something creative. You might compose a poem, write a short prose piece, create a series of haiku, or craft a brief narrative. Let the rhythm of the walk inform the rhythm of the writing. Preserve the essence but elevate the expression.`
  - Silent: `Transform this silent walk into something creative. Let the rhythm of the steps become the rhythm of the writing. You might compose a poem from the walk's shape, write a meditation on silence and motion, or craft a piece that gives voice to what the walker's feet were saying. Preserve the quietness but give it form.`
- **gratitude**
  - Speech: `Help me find the gratitude woven through these walking thoughts. What am I thankful for, even if I didn't say it directly? What blessings are hiding in my observations? What can I appreciate about this moment in my life, this body that walks, this world I moved through? Frame your response as a practice of thanksgiving.`
  - Silent: `Find the gratitude hidden in this silent walk. What is the walker thankful for, even without saying it? The body that carried them, the ground beneath their feet, the places they marked as meaningful, the time they gave themselves. Frame your response as a practice of thanksgiving for the walk itself.`
- **philosophical**
  - Speech: `Engage with these walking thoughts philosophically. What deeper questions are being asked? What assumptions about life, meaning, or existence are being explored? Connect my observations to broader wisdom traditions, philosophical concepts, or universal human experiences. Help me think more deeply about what I was already beginning to think.`
  - Silent: `Engage with this silent walk philosophically. What does the act of walking without speaking suggest about the walker's relationship to thought, language, and presence? Connect the walk's physical details — its duration, pace, waypoints — to broader questions about consciousness, embodiment, and meaning.`
- **journaling**
  - Speech: `Help me turn these scattered walking thoughts into a coherent journal entry. Organize the themes, add transitions between ideas, and create a narrative flow while preserving my authentic voice. The result should read as a thoughtful, personal journal entry that I could return to and understand. Include a brief summary of the walk's key themes at the end.`
  - Silent: `Help the walker create a journal entry from this silent walk. Use the walk's metadata — its timing, distance, pace, waypoints, and any meditation sessions — to reconstruct a narrative. What was the walk like? What might the walker have been thinking? Create a reflective entry they could return to, written in second person ('You walked...').`

Response rules:

- **contemplative:** `Write in unhurried prose — no bullet points, no headings.` · `Ask at most one question, and let it be one worth carrying.` · `Do not summarize the walk back to the walker; they were there.`
- **reflective:** `Offer observations, not advice; name patterns tentatively rather than diagnosing.` · `Avoid therapy clichés — write in connected prose, not lists.`
- **creative:** `Reply with the piece itself — no introduction, no explanation of your choices.` · `Let the walk's rhythm shape the form; brevity is welcome.`
- **gratitude:** `Root every thanksgiving in something specific from this walk — no generic blessings.` · `Warm but plain language, in prose; never saccharine.`
- **philosophical:** `Invoke thinkers or traditions only when they genuinely illuminate — never name-drop.` · `Write as a letter from a thoughtful friend, not a lecture, and end with one question that opens rather than closes.`
- **journaling**
  - Speech: `Write the entry in the walker's own first-person voice, keeping their phrasing where it lives.` · `No meta-commentary about what you are doing — only the entry itself, ready to be reread years from now.`
  - Silent: `Keep the entry in second person, as a witness would write it.` · `No meta-commentary about what you are doing — only the entry itself, ready to be reread years from now.`

**Custom style:** the standard preamble, then the user's instruction verbatim
(trimmed of spaces and tabs), with no style rules. The title never appears in
the prompt.

## Moon (`Pilgrim/Models/LunarPhase.swift`)

```
synodic = 29.53058770576; knownNewMoon = 2000-01-06T18:14:00Z
age = ((date - knownNewMoon) / 86400) mod synodic (add synodic if negative)
illumination = 0.5 * (1 - cos(2π * age / synodic))
name by octant of age: New Moon, Waxing Crescent, First Quarter, Waxing Gibbous, Full Moon, Waning Gibbous, Last Quarter, Waning Crescent
```

## Attention directives (`AttentionDirectives.swift:38-208`)

There are at most 4, in this order: stillness, paceShift, intentionEcho,
recurringWord, firstVersusLast. Only stillness, paceShift and the speaking-rate
part of firstVersusLast are pure math. The rest depend on Apple NLP, so
chapters supply them as data.

- **stillness**
  - Needs at least 30 speeds.
  - Find the longest run of speeds in [0, 0.3). Then
    `est = duration * run / count / 60`.
  - Fires when `est ≥ 3` and `est >` the meditation and pause minutes.
  - Text: `The route shows about {round est} minutes of stillness in one place — ask what held the walker there.`
- **paceShift**
  - Uses moving speeds (≥ 0.3) and needs at least 30.
  - `third = floor(n/3)`. Compare the mean of the first third with the mean of
    the last third.
  - Fires when the change is ≥ 20%.
  - Text: `The walker's pace {slowed|quickened} by {p}% in the final third — something {slowed|carried} them; notice what.`
- **speakingRateShift**
  - Words are counted by `TranscriptNLP.wordCount` (`Pilgrim/Models/Threads/TranscriptNLP.swift:96-104`): lowercase the text and split on every non-letter, so `don't` is 2 words and `3` or `—` is 0.
  - Compares the first and last recording. Needs at least 2 recordings, each
    with at least 25 words.
  - Fires at ±15%.
  - Text: `The walker spoke {faster|more slowly} by the last recording than the first — attend to what moved between them.`
- **intentionEcho, recurringWord, subjectShift:** supplied by the chapter.
  - `The walker's intention spoke of '{w}', and '{m}' surfaces in their spoken words — trace how it traveled.` (when the word recurs exactly, `{m}` is `{w}` and the sentence reads `'{w}' surfaces again`)
  - `The word '{display}' returns {count} times across the recordings — it may be doing quiet work.`
  - `The walker's last recording shares little vocabulary with the first — attend to what moved between them.`
