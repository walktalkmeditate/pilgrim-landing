# Darkness pipeline

Samples NASA Black Marble night-lights radiance along pilgrimage route
geometry and writes the per-kilometre artifacts in `assets/darkness/`.

**This is the only Python in the repo, and the only place with third-party
dependencies.** Reading a 90 MB HDF5 grid and FFT-convolving it is not
dependency-free Node work. The property that matters is preserved: the
browser reads only the committed static JSON — no network call, no runtime
dependency, no build step.

Run this rarely: only when NASA publishes a new annual composite.

## Setup

    python3 -m venv .venv
    .venv/bin/pip install -r scripts/darkness/requirements.txt

Needs Python 3.10–3.12 — tested working on 3.12.9. The pinned numpy 2.1.3
/ scipy 1.14.1 don't ship wheels for anything older than 3.10, and
**3.14 is known to fail**: scipy 1.14.1 has no prebuilt wheel for cp314,
so pip falls back to building it from source, which needs a Fortran
compiler (gfortran) most machines don't have and fails partway through
`pip install -r requirements.txt` with a wall of Meson/ninja build
errors. If `python3 -m venv .venv` picks up a 3.14 interpreter, point it
at a 3.10–3.12 one explicitly instead, e.g. `python3.12 -m venv .venv`.

Register free at <https://urs.earthdata.nasa.gov/>, generate a token, then:

    export EARTHDATA_TOKEN='eyJ0eXAi...'

`bake_darkness.py` and `fetch_tiles.py` both need a sibling
`../open-pilgrimages` checkout — the same convention `bake-daylight-routes`
and `bake-collective-routes` use at the repo root. `bake_darkness.py`
reads route geometry from there and records the checkout's commit SHA
as `geometryCommit` in `meta.json`, so the artifact always names the
exact geometry it was baked from. `fetch_tiles.py` needs it too: it
derives its tile list from the same route and reference-site geometry
(`bake_darkness.tiles_needed()`) rather than a hand-maintained list, so
it cannot resolve what to fetch without the checkout either.

## Run

    .venv/bin/python scripts/darkness/fetch_tiles.py --year 2025
    .venv/bin/python scripts/darkness/bake_darkness.py --epoch 2025

## Tests

    for t in geometry kernel raster calibrate emit sites tiles bake_darkness; do
        .venv/bin/python scripts/darkness/${t}_test.py || exit 1
    done

The tests need numpy and scipy; `tiles_test.py` also needs rasterio,
since `tiles.py` imports it at module level even though the test itself
only checks grid arithmetic. None of the eight touch the network or
`../open-pilgrimages` — `bake_darkness_test.py` exercises the pure
functions extracted out of the orchestrator (alpha selection, the gate's
pass/fail and unit choice, bbox-to-pixel crop arithmetic) with synthetic
fixtures rather than running `main()`.

## Determinism

Given the same tiles and the same recorded parameters, a re-run produces
byte-identical artifacts. A clean `git diff assets/darkness/` confirms
nothing drifted.

## Data

NASA Black Marble VNP46A4 v002, CC0. Seven 10-degree tiles cover all eight
routes: `h17v04` and `h17v05` for Iberia, `h31v05` for Shikoku and Kumano,
and `h18v02`, `h18v03`, `h19v02`, `h19v03` for the St. Olav Ways (Oslo to
Trondheim, with the kernel margin reaching past 10°E and 60°N). Roughly
90 MB each, gitignored.

Routes are named by their public id. A pilgrimage that open-pilgrimages
groups into sections (Kumano Kodō, Shikoku 88, St. Olav Ways) is resolved
through its `index.json` by `route_sections()`, the Python mirror of
`scripts/open-pilgrimages-source.js`: the first section of "alternatives",
every section of "legs", in order.

## Geometry: the walked line

Each route is sampled every kilometre along its **walked line**: the
`route` slice of every `ways/stage-NN.json` stage package upstream cuts
from `route.main.geojson`, joined in stage order, and a pilgrimage of legs
in leg order (`walked_lines()`, `geometry.walked_polyline()`). The
kilometre axis is that line's own length, so `coveredKm` is the walked
line's length and the daylight stages, cut from the same line, tile it:
each is placed cumulatively on the moon strip, one night per stage.
`positionalConfidence` measures gaps between the line's own vertices
(never more than 3.8 km apart on any walked line), so a long straight run still
counts as interpolated.

`route.geojson` is never used — it bundles variants. Nor, where stage
packages exist, is `waypoints.geojson`: its `kmFromStart` is measured
along `route.geojson`, so Kumano's Hongu Taisha sits at 38 km of a 36 km
walk. A route whose stages fail upstream's gate has no stage packages
(Camino Inglés, Portugués, Primitivo today), and falls back to the
waypoint polyline (`route_geojson()`, `geometry.route_polyline()`,
`WAYPOINT_TYPES`). The bake prints which source each route used.

St. Olav Ways is in `REGIONS` but has no artifact yet: its first bake needs
the four Norway tiles above (`fetch_tiles.py` derives them from `REGIONS`).
After a bake, re-run `node scripts/bake-daylight-routes` for every route
whose darkness moved, so the daylight stages and the darkness ribbon are
read off the same geometry, and so route-meta's `darkness` flags turn true.
