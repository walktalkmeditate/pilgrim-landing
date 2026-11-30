# Amara: outline

Chapter 9, September. "Amara has to decide." Seek, Philosophical.
Most likely arrival (AUDIENCE.md): from search, carrying a decision
("walking to make a big decision", "should I take the job across the country").

## Character sheet

- **Amara Hale**, 33. Stormwater engineer for the City of Asheville, seven years.
  Since Helene (September 2024) her work has been culverts, creek banks, what
  the water moved. Knows which culverts clog first.
- **The offer:** Seattle Public Utilities, program manager, green stormwater.
  Start November 2, answer by Friday. Printed, on the fridge under a trout magnet.
- **Jonah**, her partner. Potter, studio in the River Arts District. Mud line at
  chest height after the flood; he painted over it. The kiln took a year to
  rebuild. Said "I'd come" too fast. Won't weigh in: "I'm not going to be the
  reason, either way." Asks Claude about glaze chemistry and argues with it.
- **Habit:** lists (envelopes, notes app, a brewery napkin). Walks Riverside
  Cemetery when she can't think. Lives in Montford.
- **What she wants from the walk:** to be told where to go. The walk refuses.

## The walk (start 5:10pm EDT, Tue 22 Sep 2026; equinox instant 8:05pm)

| Clock | Beat | Note planned |
|---|---|---|
| Before | Birch St gate. Home banner "Today, day equals night" + kanji. One plain sentence of what Seek does. "How long do you have?" → 1 hour; first-seek safety caption; intention required → "Should I go?" | Path → Seek; Seek → "How long do you have?"; Set Your Intention |
| 0:00 | Expected real fog; it's 77°F and bright. Greeting "Seeking under shifting skies". Fog patch west, crescent, ping every ~30 s. | Starting a walk; Seek → the map |
| 0:05 | Faint 秋分 above the stats; card "Autumn Equinox / Light is fading. The harvest." She wanted balance. Thomas Wolfe line. | Walk screen → kanji (Android phrase differs) |
| 0:09 | Recording 1: the case for going (48 s). "Like a closing argument." | Walk screen → Record |
| 0:13 | West edge: fog sits on the far bank of the French Broad over the rail line. No way without trespass. **Cost.** Seek Anew: one ping, new fog NE behind her. | Options → Seek → Seek Anew |
| 0:24 | Back through Montford; pings closer; thinking about the ping, not Seattle. | — |
| 0:38 | First clearing, Reed Creek Greenway. A bend she inspected after the flood. Stands still; soft pulse; bowl; next fog. **Cost: feels nothing.** | Seek → reaching a clearing |
| 0:42 | Recording 2: the case for staying (62 s), out of order. | — |
| 0:55 | W. T. Weaver; clouds come over (real: 94% cloud at 6pm). No golden hour. Reed Creek again: walking upstream. | — |
| 1:05 | Second clearing, Weaver Park, by the culvert she also knows. Over her hour. Bowl; "The seeking is complete." Recording 3 (9 s). End. Summary: The Seeking / Two unknowns found / seeded line. "She had inspected both of them." | Walk summary → The Seeking |
| Home | Walks home (seek is one-way). Jonah, noodles, 8:05 "That's it. Equal." Light rain (real: drizzle at 8pm). Jonah: "Give them to the thing I ask about glazes." Philosophical. [REPLY]; "Half of it was right." Letter into the drawer, then back on the fridge. | Walk summary → Generate AI Prompts |

## Data the outline commits to

- start `2026-09-22T17:10:00-04:00`, light `golden` (as assigned), mode `seek`,
  intention "Should I go?", locale en-US.
- Route: 40 points, equal time spacing, built from OSM way geometry (nodes
  hard-coded in `route.py` here), elevations from Open-Meteo. Birch St gate →
  cemetery west edge → back out Birch St → Pearson Dr → Waneta St → Montford
  Ave → Montford Park Pl → Catawba St → Reed Creek Greenway → Glenns Creek
  Greenway along W. T. Weaver Blvd → Weaver Park. 4,629 m, 70 min active.
  End is >500 m from start: endLandmark "Weaver Park, Asheville".
- Released clearing (not in data; the app keeps no record of a released one):
  ~35.6040, -82.5795, far bank of the French Broad on the Norfolk Southern line.
- Clearings reached: C1 Reed Creek Greenway ~35.6071, -82.5634 at 2280 s
  (0:38); C2 Weaver Park ~35.6138, -82.5536 at 3900 s (1:05).
  Placement checked against SeekChainGenerator for a 1-hour seek rerolled at
  the west edge: C2 2.31 km crow-flies (band 2.01–2.36 km), C1 on the line at
  half, spacing 1.1 km (≥300 m).
- `seek.arrivals` [2280, 3900]; `waypoints` "First clearing" 2280, "Second
  clearing" 3900 (the app writes these automatically on arrival).
- Recordings: 540 s (48 s), 2520 s (62 s), 4020 s (9 s). talk 119, walk 4081.
- Weather (Open-Meteo archive, 5pm): 25.4 °C, 55%, 2.5 m/s, 40% cloud →
  `partlyCloudy`, 25, 0.55, 2.5. 6pm 94% cloud; 8pm drizzle.
- Prompt style philosophical. No whispers, stones, meditations, photos, sounds,
  crossings or care line.
