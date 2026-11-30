# The year of walks

There is one walk per month, all in 2026, the year before the book's first
December. The chapter number is the month. Places are in `places.md`, which is
still a proposal awaiting the user's veto.

| Ch | Month | Walker | Date and local start | Place | Why this date |
|---|---|---|---|---|---|
| 1 | January | Rosa | 2026-01-18, 7:50am | Stillwater, MN | Late winter sunrise, ice on the road she walks every day. She starts the cairn that Ben finds. |
| 2 | February | Ben | 2026-02-26, 9:30pm | Stillwater, MN | His ninetieth day, at the hour he used to drink. He adds his stone to Rosa's cairn (started 39 days earlier; cairns are permanent). |
| 3 | March | Sarah | 2026-03-15, 6:40am | Stillwater, MN | Fog while the St. Croix ice goes out, and a stuck spring. US daylight saving began on Mar 8, so the offset is -05:00. |
| 4 | April | John | 2026-04-19, 10:00am | Pittsburgh, PA | His wife shared her walk on 2025-04-21 to live "1 cycle" (365 days). It returns to the trail on 2026-04-21, and he walks it two days before. |
| 5 | May | Tomás | 2026-05-23, 7:15am | Camino Francés, O Pedrouzo → Santiago (open-pilgrimages `camino-frances` index 32, stage 33 of 33) | Late-May arrival. Monte do Gozo gives the first sight of the spires. |
| 6 | June | Maya | 2026-06-12, 7:30am | Chicago, IL | Coming off a night shift, in early summer light on the lake. |
| 7 | July | Priya | 2026-07-24, 6:05am | Stillwater, MN | Leaves a *stillness* whisper by the river path, set to 1 month (until about Aug 23). |
| 8 | August | Daniel | 2026-08-13, 2:10am | Stillwater, MN | Crickets. He walks within 42 m of Priya's whisper 20 days after she left it and hears a stillness clip. |
| 9 | September | Amara | 2026-09-22, 5:10pm | Asheville, NC | The autumn equinox (Sep 22 evening, Eastern time): "Today, day equals night" as she weighs two lives. Her chapter links to the 2026 autumn-equinox sunpath page. |
| 10 | October | Grace | 2026-10-11, 4:30pm | Durham, England | About three weeks into her first term, when homesickness lands. |
| 11 | November | Elijah | 2026-11-08, 11:00am | Bend, OR | Eight months after the stroke, on the dry, bright high desert in late autumn. |
| 12 | December | Walter | 2026-12-21, 2:30pm | Burlington, VT | The winter solstice; the exact instant is 3:50pm Eastern, as he walks home. The turning-day kanji 冬至 appears on his map, and his chapter links to the 2026 winter-solstice sunpath page. |

## Crossings, and the rules they obey

- **Priya → Daniel (whisper).** Placed 2026-07-24 with a lifetime of 30 days.
  Heard 2026-08-13, 20 days later, within 42 m. Both walks are in Stillwater
  and the energy is stillness.
- **Rosa → Ben (cairn).** Started 2026-01-18 and added to 2026-02-26. Both are
  on Rosa's daily road, and the cairn tier after Ben's stone is still `faint`
  (two stones).

`js/walkers-crossings.test.js` (Plan 2, Task 1) checks these rules against
every `walk.json`.

## Open

- **Sarah moves to 2026:** her `walk.json` moves from 2027-03-14 to 2026-03-15.
