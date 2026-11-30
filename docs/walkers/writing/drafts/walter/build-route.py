import json, math
d = json.load(open('osm-cycleway.json'))
ways = {w['id']: [(p['lat'], p['lon']) for p in w['geometry']] for w in d['elements']}
chain = [(25402177, True), (1092768895, True), (1092768898, True), (171368682, True),
         (661830603, True), (1278880754, True), (671000945, True)]
pts = []
for wid, rev in chain:
    g = ways[wid][::-1] if rev else ways[wid]
    if pts and pts[-1] == g[0]: g = g[1:]
    pts += g
def hav(a, b):
    r = math.radians
    dl, dn = r(b[0]-a[0]), r(b[1]-a[1])
    h = math.sin(dl/2)**2 + math.cos(r(a[0]))*math.cos(r(b[0]))*math.sin(dn/2)**2
    return 2*6371008.8*math.asin(math.sqrt(h))
start = (44.4790626, -73.2212237)
turn = (44.4922, -73.2390)
i_turn = min(range(len(pts)), key=lambda i: hav(pts[i], turn))
out = pts[:i_turn+1]
cum = [0]
for a, b in zip(out, out[1:]): cum.append(cum[-1]+hav(a, b))
L = cum[-1]
n = 16
sampled = []
for k in range(n):
    t = L*k/(n-1)
    j = max(i for i in range(len(cum)) if cum[i] <= t + 1e-9)
    if j == len(out)-1: sampled.append(out[-1]); continue
    f = (t-cum[j])/(cum[j+1]-cum[j])
    sampled.append((out[j][0]+f*(out[j+1][0]-out[j][0]), out[j][1]+f*(out[j+1][1]-out[j][1])))
route = sampled + sampled[-2::-1]
alt = lambda k: 32 + round(3*math.sin(k/len(route)*math.pi*2))
res = [{"lat": round(p[0], 4), "lon": round(p[1], 4), "alt": 33} for p in route]
tot = sum(hav((a['lat'],a['lon']),(b['lat'],b['lon'])) for a,b in zip(res,res[1:]))
print('one-way m', round(L), 'points', len(res), 'rounded total m', round(tot))
json.dump(res, open('route.json','w'))
