import json, math
R=json.load(open('fullroute.json')); pts=R['pts']; cum=R['cum']; total=cum[-1]
scale=total/2717
K=[(0,0),(270,250),(318,290),(700,612),(760,640),(800,650),(830,668),(860,694),(1180,1040),(1220,1045),(1440,1266),(1830,1700),(1850,1704),(1960,1830),(1998,1860),(2060,1920),(2120,1925),(2700,2591),(2880,2595),(3000,2717)]
def d_at(t):
    for (t0,d0),(t1,d1) in zip(K,K[1:]):
        if t0<=t<=t1: return (d0+(d1-d0)*(t-t0)/(t1-t0))*scale
def p_at(d):
    for i in range(1,len(cum)):
        if cum[i]>=d:
            f=(d-cum[i-1])/(cum[i]-cum[i-1]) if cum[i]>cum[i-1] else 0
            a,b=pts[i-1],pts[i]; return (a[0]+(b[0]-a[0])*f, a[1]+(b[1]-a[1])*f)
    return tuple(pts[-1])
def alt(d):
    # metres above sea level, rough: bridges high, banks low
    prof=[(0,42),(120,36),(300,33),(596,35),(640,37),(694,34),(1040,32),(1225,34),(1266,38),(1500,36),(1920,35),(2100,35),(2591,38),(2613,41),(2717,42)]
    for (d0,a0),(d1,a1) in zip(prof,prof[1:]):
        if d0<=d<=d1: return round(a0+(a1-a0)*(d-d0)/(d1-d0))
    return 42
N=36; route=[]
for i in range(N):
    t=3000*i/(N-1); d=d_at(t); p=p_at(d)
    route.append({'lat':round(p[0],4),'lon':round(p[1],4),'alt':alt(d/scale)})
asc=sum(max(0,b['alt']-a['alt']) for a,b in zip(route,route[1:]))
def hav(a,b):
    r=math.radians; dlat=r(b[0]-a[0]); dlon=r(b[1]-a[1])
    h=math.sin(dlat/2)**2+math.cos(r(a[0]))*math.cos(r(b[0]))*math.sin(dlon/2)**2
    return 2*6371008.8*math.asin(math.sqrt(h))
rl=sum(hav((a['lat'],a['lon']),(b['lat'],b['lon'])) for a,b in zip(route,route[1:]))
print('ascent',asc,'resampled length',round(rl),'true',round(total))
for t in (270,760,1180,1440,1830,1960,2060,2700,2770):
    d=d_at(t); p=p_at(d); print(t, round(d), round(p[0],4), round(p[1],4), 'idx', round(t/3000*(N-1)))
json.dump(route,open('route.json','w'),indent=0)
print(json.dumps(route[0]),json.dumps(route[-1]))
