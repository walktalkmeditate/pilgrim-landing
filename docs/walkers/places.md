# Walker places

**Status: Proposed — awaiting the user's veto.** Sarah's `walk.json` already uses
the Stillwater proposal provisionally. Any veto changes the table and Sarah's
route; the schema does not change.

Each route starts at a park, a river path or a corner, never a doorstep.
Coordinates are of the starting landmark, rounded to 4 decimals.

| Walker | Place | Lat / lon | IANA zone | Why it fits | Starting landmark |
|---|---|---|---|---|---|
| Sarah | Stillwater, Minnesota | 45.0566, -92.8063 | America/Chicago | Ordinary river town with a flat riverfront and a bluff behind it; a dawn loop in March fog, ice going out of the St. Croix. A novelist could live here and be stuck for a year. | Lowell Park, on the St. Croix riverfront |
| Priya, Daniel, Rosa, Ben | Stillwater, Minnesota (shared town) | 45.0566, -92.8063 | America/Chicago | On the St. Croix, ordinary, with real seasons: summer crickets, winter solstice dark. Four walkers in one town can cross paths. | Each walker gets their own start (a bluff street corner, the riverfront trail, a ravine path); none is a doorstep |
| John | Pittsburgh, Pennsylvania (Frick Park) | 40.4372, -79.9160 | America/New_York | A retired machinist from a steel town: hills, rivers, rowhouse neighborhoods, a city that was built by people like him. Frick Park gives a long quiet path his wife could have shared. | Frick Park, Forbes Ave entrance (Squirrel Hill) |
| Maya | Chicago, Illinois (Lakefront Trail) | 41.9215, -87.6366 | America/Chicago | An ER nurse coming off a night shift: a big city, but the lake edge is the place to come down. The Lakefront Trail suits Box breathing between stretches. | Lincoln Park Conservatory, Fullerton Pkwy side |
| Amara | Asheville, North Carolina | 35.5951, -82.5515 | America/New_York | A town someone is offered a job near, or leaving; mountain fog fits the "clearings in fog" of Seek. The weight of "across the country" is felt in the ridge lines. | Riverside Cemetery gate on Birch St, Montford side |
| Elijah | Bend, Oregon (Deschutes River Trail) | 44.0582, -121.3153 | America/Los_Angeles | A river trail with measured gradient and benches: honest ground for relearning to walk, with elevation numbers that matter. Dry air, high desert light. | Drake Park, Mirror Pond |
| Grace | Durham, England (Wear riverbanks) | 54.7753, -1.5754 | Europe/London | A UK university city, small enough to learn and old enough to feel foreign to a first-year from Lagos. Lagos and UK summer time are both UTC+1 until the clocks go back on 25 Oct; then an hour apart. | Prebends Bridge, River Wear path |
| Walter | Burlington, Vermont (Burlington Greenway) | 44.4759, -73.2121 | America/New_York | A real winter, so the December solstice is dark and cold; the lakeside path is a route he can walk from habit when the names go. | Waterfront Park, Burlington Greenway |
| Tomás | Camino Francés, Arzúa to O Pedrouzo | 42.9260, -8.1640 (stage start) | Europe/Madrid | Penultimate stage before Santiago: eucalyptus and pasture, a plausible late-Camino month, near the end of a journey. Real stage in open-pilgrimages. | Arzúa, open-pilgrimages `routes/camino-frances/stages.json`, stage `index` 31 (route id `camino-frances`) |

Notes:

- open-pilgrimages stages carry a numeric `index`, not a string id. Tomás is
  `camino-frances`, `index` 31, "Arzúa to O Pedrouzo" (19.3 km). A veto can move
  him to any of the 33 stages.
- Lat/lon for all rows other than Sarah are approximate and will be refined when
  each walker's route is written.
