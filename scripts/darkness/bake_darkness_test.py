"""Orchestrator gate, alpha selection and crop arithmetic — test harness.

Run via:  .venv/bin/python scripts/darkness/bake_darkness_test.py

bake_darkness.py drives the whole pipeline through main(), which touches
disk, subprocess and the real route/tile data -- not something to run
inside a test. The pieces worth testing in isolation (which alpha wins,
whether the gate ships or exits, how a bbox becomes pixel indices) are
pure functions extracted for exactly that reason; this harness exercises
those directly with synthetic fixtures, the same way
bake-collective-routes.test.js exercises its sibling orchestrator.
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bake_darkness as BD
import calibrate as C
import emit as E
import geometry as G
import raster as R
import sites as S

passed = 0
failed = 0
failures = []


def ok(cond, label):
    global passed, failed
    if cond:
        passed += 1
        print('  ✓ ' + label)
    else:
        failed += 1
        failures.append(label)
        print('  ✗ ' + label)


def approx(actual, expected, tol, label):
    ok(abs(actual - expected) <= tol,
       '%s  (%.6f vs %.6f)' % (label, actual, expected))


def graded(alpha, loo_worst, monotonic):
    """A minimal (alpha, loo_report, params, full_report) tuple.

    Only the two fields select_alpha() actually reads are populated --
    loo_report['max_abs_residual'] and full_report['monotonic'] -- so a
    reader can see exactly what the selection depends on. params is
    never touched by select_alpha() and is left as None.
    """
    return (alpha, {'max_abs_residual': loo_worst}, None,
            {'monotonic': monotonic})


print('select_alpha — all alphas qualify')
grid = [graded(2.0, 0.40, True), graded(3.0, 0.30, True), graded(4.0, 0.35, True)]
chosen, qualifying = BD.select_alpha(grid)
ok(chosen[0] == 3.0, 'the smallest leave-one-out worst residual wins  (got %.2f)' % chosen[0])
ok(qualifying == [2.0, 3.0, 4.0], 'every alpha that qualifies is listed, in grid order')

print('select_alpha — no alpha qualifies, falls back to smallest LOO worst overall')
grid = [graded(2.0, 0.60, False), graded(3.0, 0.55, False), graded(4.0, 0.70, True)]
chosen, qualifying = BD.select_alpha(grid)
ok(chosen[0] == 3.0,
   'fallback picks the smallest LOO worst even though nothing qualified  (got %.2f)' % chosen[0])
ok(qualifying == [],
   'no alpha is monotonic-and-within-tolerance, so nothing qualifies '
   '(alpha=4.0 is monotonic but its LOO worst 0.70 exceeds TOLERANCE_MAG=%.1f)' % C.TOLERANCE_MAG)

print('select_alpha — mixed grid: the qualifying rule picks the winner, not the raw minimum')
grid = [graded(2.0, 0.10, False),   # smallest LOO worst of all three, but not monotonic
        graded(3.0, 0.30, True),    # qualifies
        graded(4.0, 0.45, True)]    # qualifies, but worse than 3.0
chosen, qualifying = BD.select_alpha(grid)
ok(chosen[0] == 3.0,
   'alpha=2.0 has the smallest raw LOO worst (0.10) but is not monotonic, so it does not win '
   '(got %.2f)' % chosen[0])
ok(qualifying == [3.0, 4.0], 'only the monotonic, within-tolerance alphas qualify')

print('select_alpha — a LOO worst exactly at TOLERANCE_MAG qualifies (<=, not <)')
chosen, qualifying = BD.select_alpha([graded(2.0, C.TOLERANCE_MAG, True)])
ok(qualifying == [2.0], 'the tolerance boundary itself is inside the qualifying set')

print('')
print('gate_decision — the four cases')
ok(BD.gate_decision(True, False) == E.UNIT_SKY,
   'gate passes, no flag -> ships sky brightness')
ok(BD.gate_decision(False, True) == E.UNIT_RADIANCE,
   'gate fails, flag given -> ships fallback radiance')

try:
    BD.gate_decision(False, False)
    ok(False, 'gate fails without the flag exits')
except SystemExit as exc:
    ok(True, 'gate fails without the flag exits')
    ok('FAILED' in str(exc), 'the exit message says the gate FAILED')
    ok('--fallback-radiance' in str(exc), 'the exit message names the escape hatch')

try:
    BD.gate_decision(True, True)
    ok(False, 'gate passes with the flag exits (passing the flag on a passing gate is an error)')
except SystemExit as exc:
    ok(True, 'gate passes with the flag exits')
    ok('PASSED' in str(exc), 'the exit message says the gate PASSED')

print('')
print('crop_window — bbox-to-pixel arithmetic')
# 10x10 synthetic mosaic, 1-degree pixels, north-west CORNER at (0E, 10N):
# covers lon 0..10, lat 0..10.
x0, y0, x1, y1, cw, cn = BD.crop_window(
    west=2.0, east=6.0, south=3.0, north=8.0,
    mosaic_west=0.0, mosaic_north=10.0,
    mosaic_height=10, mosaic_width=10, deg_per_px=1.0)
ok((x0, y0, x1, y1) == (2, 2, 7, 8), 'pixel window matches hand-computed indices')
ok((cw, cn) == (2.0, 8.0), 'crop origin matches the hand-computed north-west corner')

print('crop_window — clamps when the bbox overhangs the mosaic to the west/north')
x0, y0, x1, y1, cw, cn = BD.crop_window(
    west=-3.0, east=4.0, south=5.0, north=12.0,
    mosaic_west=0.0, mosaic_north=10.0,
    mosaic_height=10, mosaic_width=10, deg_per_px=1.0)
ok((x0, y0) == (0, 0), 'west/north overhang clamps to the mosaic origin, not a negative index')
ok((x1, y1) == (5, 6), 'the east/south edge is unaffected and still computed normally')
ok((cw, cn) == (0.0, 10.0), 'crop origin clamps to the mosaic corner')

print('crop_window — clamps when the bbox overhangs the mosaic to the east/south')
x0, y0, x1, y1, cw, cn = BD.crop_window(
    west=5.0, east=20.0, south=-5.0, north=9.0,
    mosaic_west=0.0, mosaic_north=10.0,
    mosaic_height=10, mosaic_width=10, deg_per_px=1.0)
ok((x1, y1) == (10, 10), 'east/south overhang clamps to the mosaic shape, not past its edge')

print('crop_window + sample_bilinear — crop invariance')
# A real georeferencing regression (an off-by-one, or a swapped x/y) would
# make a cropped read disagree with the same point read from the
# uncropped mosaic. Byte-identical re-bakes cannot catch that -- a wrong
# but *consistent* crop still reproduces itself run to run. This is the
# property that can.
mosaic = np.arange(400, dtype=float).reshape(20, 20)
MW, MN, STEP = 100.0, 50.0, 1.0
cx0, cy0, cx1, cy1, ccw, ccn = BD.crop_window(
    west=105.0, east=115.0, south=35.0, north=45.0,
    mosaic_west=MW, mosaic_north=MN,
    mosaic_height=mosaic.shape[0], mosaic_width=mosaic.shape[1],
    deg_per_px=STEP)
crop = mosaic[cy0:cy1, cx0:cx1]
ok(crop.shape == (11, 11), 'the crop is smaller than the mosaic (sanity check on the fixture)')

for lat, lon in [(39.3, 109.7), (42.15, 112.85)]:
    full_value = R.sample_bilinear(mosaic, MW, MN, STEP, lat, lon)
    crop_value = R.sample_bilinear(crop, ccw, ccn, STEP, lat, lon)
    approx(crop_value, full_value, 1e-9,
          'point (%.2f, %.2f) samples the same from the crop as from the full mosaic' % (lat, lon))

print('')
print('region_of — every branch')
ok(BD.region_of(33.7, 133.5) == 'japan', 'Shikoku (lon 133.5, east of the 60 degree split) is japan')
ok(BD.region_of(42.88, -8.52) == 'iberia', 'Santiago (lon -8.52, west of the split) is iberia')
ok(BD.region_of(0.0, 60.0) == 'iberia', 'lon=60.0 exactly is not > 60, so it falls to iberia')
ok(BD.region_of(0.0, 60.001) == 'japan', 'just past the 60 degree split is japan')
ok(BD.region_of(63.43, 10.40) == 'norway', 'Trondheim (lat 63.43, north of 55) is norway')
ok(BD.region_of(59.90, 10.76) == 'norway', 'Oslo, where the St. Olav Ways begin, is norway')
ok(BD.region_of(55.0, 10.0) == 'iberia', 'lat=55.0 exactly is not > 55, so it falls to iberia')
ok(not BD.region_has_held_out_site('norway'),
   'norway has no reference site of its own, so St. Olav ships without held-out validation')
ok('st-olav-ways' in BD.REGIONS['norway'], 'St. Olav Ways is baked in the norway region')

print('')
print('roster identity — REGIONS and WAYPOINT_TYPES name the same routes')
regions_route_ids = sorted(rid for ids in BD.REGIONS.values() for rid in ids)
ok(regions_route_ids == sorted(G.WAYPOINT_TYPES),
   'bake_darkness.REGIONS and geometry.WAYPOINT_TYPES name the same routes '
   '(also enforced at import time -- see the module-level assertion in bake_darkness.py)')

print('')
print('raw_at_sites cache key — one cache must not serve two epochs')

# The bug this pins: the key was (region, alpha), and `epoch` is only read
# on a miss. A caller holding one cache across two epochs therefore got the
# first epoch's blurred field back for the second, with no error — the 2012
# drift audit saw 0.0% change at all five reference sites and radiance
# columns identical to four significant figures before anyone looked at the
# key. A single-epoch bake cannot reach it, which is why it survived.
#
# blurred_region touches real tiles, so this stubs it and watches which
# (epoch, region) pairs actually get computed.


class _FakeField(object):
    """Stands in for (field, west, north, kernel_sum) without reading a tile."""

    def __init__(self, marker):
        self.marker = marker


_calls = []


def _fake_blurred_region(epoch, lats, lons, alpha):
    _calls.append((epoch, round(lats[0], 3)))
    return (_FakeField((epoch, alpha)), 0.0, 0.0, 1.0)


_real_blurred = BD.blurred_region
_real_sample = R.sample_bilinear
try:
    BD.blurred_region = _fake_blurred_region
    # sample_bilinear is handed the stub field; return its marker's epoch so
    # the value a caller sees is traceable to the epoch that produced it.
    R.sample_bilinear = lambda field, w, n, d, la, lo: float(field.marker[0])

    one_site = [S.REFERENCE_SITES[0]]
    shared = {}
    v2025 = BD.raw_at_sites(2025, one_site, 3.0, shared)
    v2012 = BD.raw_at_sites(2012, one_site, 3.0, shared)

    ok(v2025[0] == 2025.0, 'first epoch through a shared cache returns its own field')
    ok(v2012[0] == 2012.0,
       'second epoch through the SAME cache returns ITS OWN field, not the first epoch\'s '
       '(the bug returned 2025 here, and reported 0.0%% drift)')
    ok(len(_calls) == 2,
       'a second epoch is a cache MISS, so the field is computed again rather than reused')
    ok(sorted(c[0] for c in _calls) == [2012, 2025],
       'both epochs reach blurred_region exactly once')
finally:
    BD.blurred_region = _real_blurred
    R.sample_bilinear = _real_sample

print('')
print('route_geojson — a public id resolves through index.json, like the node bakers')
import json as _json
import tempfile as _tempfile


def _feature(km, lat, lon, kind='sacred_site'):
    return {'type': 'Feature', 'geometry': {'type': 'Point', 'coordinates': [lon, lat]},
            'properties': {'kmFromStart': km, 'type': kind}}


def _section(routes, section_id, features, distance_km=None):
    os.makedirs(os.path.join(routes, section_id))
    with open(os.path.join(routes, section_id, 'waypoints.geojson'), 'w') as handle:
        _json.dump({'type': 'FeatureCollection', 'features': features}, handle)
    if distance_km is not None:
        with open(os.path.join(routes, section_id, 'metadata.json'), 'w') as handle:
            _json.dump({'overview': {'distanceKm': distance_km}}, handle)


with _tempfile.TemporaryDirectory() as root:
    routes = os.path.join(root, 'routes')
    os.makedirs(routes)
    _section(routes, 'camino-ingles', [_feature(0, 43.4, -8.2), _feature(10, 43.3, -8.3)])
    _section(routes, 'kumano-kodo-nakahechi', [_feature(0, 33.8, 135.5), _feature(36, 33.8, 135.7)])
    _section(routes, 'kumano-kodo-iseji', [_feature(0, 34.4, 136.7), _feature(170, 33.7, 136.0)])
    _section(routes, 'shikoku-88-awa', [_feature(0, 34.1, 134.5), _feature(150, 34.0, 134.3)], 154.5)
    _section(routes, 'shikoku-88-tosa', [_feature(0, 33.9, 134.3), _feature(400, 33.5, 133.5)], 418.5)
    with open(os.path.join(root, 'index.json'), 'w') as handle:
        _json.dump({'pilgrimages': [
            {'id': 'kumano-kodo', 'kind': 'alternatives',
             'sections': ['kumano-kodo-nakahechi', 'kumano-kodo-iseji']},
            {'id': 'shikoku-88', 'kind': 'legs',
             'sections': ['shikoku-88-awa', 'shikoku-88-tosa']},
            {'id': 'loop-way', 'kind': 'loop', 'sections': ['camino-ingles']},
        ]}, handle)

    def kms(geojson):
        return [f['properties']['kmFromStart'] for f in geojson['features']]

    ok(kms(BD.route_geojson('camino-ingles', root)) == [0, 10],
       'a route folder reads its own waypoints')
    ok(kms(BD.route_geojson('kumano-kodo', root)) == [0, 36],
       'alternatives: only the first section is the route walked')
    ok(kms(BD.route_geojson('shikoku-88', root)) == [0, 150, 154.5, 554.5],
       'legs: each leg runs on from the end of the one before, by its stated distance')
    shikoku = BD.route_geojson('shikoku-88', root)
    ok(G.route_polyline(shikoku, ('sacred_site',))[-1][0] == 554.5,
       'legs: the merged waypoints make one polyline across the circuit')
    for bad, expect in (('loop-way', '"loop"'), ('no-such-way', 'no-such-way')):
        try:
            BD.route_geojson(bad, root)
            ok(False, 'an unresolvable id (%s) is refused' % bad)
        except SystemExit as exc:
            ok(expect in str(exc), 'an unresolvable id (%s) is refused, naming it  (%s)' % (bad, exc))

print('')
print('walked_lines — the stage packages\' route slices, in stage and leg order')


def _stage_package(routes, section_id, index, points):
    ways = os.path.join(routes, section_id, 'ways')
    os.makedirs(ways, exist_ok=True)
    with open(os.path.join(ways, 'stage-%02d.json' % index), 'w') as handle:
        _json.dump({'stage': {'index': index},
                    'route': [{'lat': la, 'lon': lo, 't': 0} for la, lo in points]}, handle)


with _tempfile.TemporaryDirectory() as root:
    routes = os.path.join(root, 'routes')
    os.makedirs(routes)
    _section(routes, 'camino-ingles', [_feature(0, 43.4, -8.2), _feature(10, 43.3, -8.3)])
    _section(routes, 'kumano-kodo-nakahechi', [_feature(0, 33.8, 135.5), _feature(131, 33.8, 135.7)])
    _stage_package(routes, 'kumano-kodo-nakahechi', 0, [(33.0, 135.0), (33.0, 135.01)])
    _stage_package(routes, 'kumano-kodo-nakahechi', 1, [(33.0, 135.01), (33.0, 135.02)])
    _section(routes, 'kumano-kodo-iseji', [])
    _stage_package(routes, 'kumano-kodo-iseji', 0, [(34.0, 136.0), (34.0, 136.5)])
    _section(routes, 'shikoku-88-awa', [], 154.5)
    _stage_package(routes, 'shikoku-88-awa', 0, [(34.0, 134.0), (34.0, 134.01)])
    _section(routes, 'shikoku-88-tosa', [], 418.5)
    _stage_package(routes, 'shikoku-88-tosa', 0, [(34.0, 134.01), (34.0, 134.02)])
    _section(routes, 'st-olav-ways-a', [])
    _stage_package(routes, 'st-olav-ways-a', 1, [(60.0, 10.0), (60.0, 10.1)])
    _section(routes, 'legs-a', [], 1)
    _stage_package(routes, 'legs-a', 0, [(1.0, 1.0), (1.0, 1.1)])
    _section(routes, 'legs-b', [], 1)
    with open(os.path.join(root, 'index.json'), 'w') as handle:
        _json.dump({'pilgrimages': [
            {'id': 'kumano-kodo', 'kind': 'alternatives',
             'sections': ['kumano-kodo-nakahechi', 'kumano-kodo-iseji']},
            {'id': 'shikoku-88', 'kind': 'legs',
             'sections': ['shikoku-88-awa', 'shikoku-88-tosa']},
            {'id': 'st-olav-ways', 'kind': 'alternatives', 'sections': ['st-olav-ways-a']},
            {'id': 'half-legs', 'kind': 'legs', 'sections': ['legs-a', 'legs-b']},
        ]}, handle)

    ok(BD.walked_lines('camino-ingles', root) is None,
       'a route with no stage packages has no walked line, so it falls back')
    ok(BD.route_line('camino-ingles', root)[1] == 'waypoints',
       'route_line falls back to the waypoints')
    kumano = BD.walked_lines('kumano-kodo', root)
    ok(kumano == [[(33.0, 135.0), (33.0, 135.01)], [(33.0, 135.01), (33.0, 135.02)]],
       'alternatives: the first section\'s stages, in stage order — not a sibling section\'s')
    kumano_line, kumano_source = BD.route_line('kumano-kodo', root)
    ok(kumano_source == 'walked line', 'route_line takes the walked line where there is one')
    approx(kumano_line[-1][0], G.haversine_km(33.0, 135.0, 33.0, 135.02), 1e-6,
           'its km axis is the walked line\'s own length, not the waypoints\' 131 km')
    shikoku_lines = BD.walked_lines('shikoku-88', root)
    ok(shikoku_lines == [[(34.0, 134.0), (34.0, 134.01)], [(34.0, 134.01), (34.0, 134.02)]],
       'legs: each leg\'s stages, in leg order')
    for bad, expect in (('st-olav-ways', 'stage 0 was expected'), ('half-legs', 'legs-b')):
        try:
            BD.walked_lines(bad, root)
            ok(False, 'an incomplete walked line (%s) is refused' % bad)
        except SystemExit as exc:
            ok(expect in str(exc), 'an incomplete walked line (%s) is refused, naming it  (%s)' % (bad, exc))

print('')
print('%d passed, %d failed' % (passed, failed))
for f in failures:
    print('  FAILED: ' + f)
sys.exit(1 if failed else 0)
