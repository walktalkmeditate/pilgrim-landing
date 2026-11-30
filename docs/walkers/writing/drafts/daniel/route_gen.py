import json
from math import *
def hav(a,b):
    r=lambda d:d*pi/180
    dl=r(b[0]-a[0]);dn=r(b[1]-a[1])
    h=sin(dl/2)**2+cos(r(a[0]))*cos(r(b[0]))*sin(dn/2)**2
    return 2*6371008.8*asin(sqrt(h))
# (active seconds, lat, lon, alt)
legs=[(0,45.0613,-92.8072,262),(250,45.0640,-92.8072,265),(380,45.0640,-92.8092,268),(630,45.0613,-92.8092,266),
(760,45.0613,-92.8072,262),(860,45.0606,-92.8064,248),(990,45.0597,-92.8053,226),(1090,45.0590,-92.8045,212),
(1140,45.0588,-92.8040,210),(1300,45.0571,-92.8040,211),(1380,45.0563,-92.8037,211),(1440,45.0558,-92.8037,211),
(1890,45.0558,-92.8037,211),(2010,45.0545,-92.8040,210),(2080,45.0548,-92.8051,211),(2230,45.0563,-92.8058,212),
(2480,45.0590,-92.8058,213),(2600,45.0599,-92.8066,232),(2700,45.0605,-92.8072,250),(2800,45.0613,-92.8072,262)]
N=36;active=2800
def at(t):
    for a,b in zip(legs,legs[1:]):
        if a[0]<=t<=b[0]:
            f=0 if b[0]==a[0] else (t-a[0])/(b[0]-a[0])
            return [a[i]+(b[i]-a[i])*f for i in (1,2,3)]
pts=[at(i/(N-1)*active) for i in range(N)]
route=[{"lat":round(p[0],4),"lon":round(p[1],4),"alt":round(p[2])} for p in pts]
d=sum(hav((a['lat'],a['lon']),(b['lat'],b['lon'])) for a,b in zip(route,route[1:]))
print('distance',round(d))
json.dump(route,open('route.json','w'))
for t in [1290]:
    i=round(t/active*(N-1));p=route[i];print('whisper idx',i,p,round(hav((p['lat'],p['lon']),(45.0570,-92.8041)),1),'m')
print('first',route[0],'last',route[-1])
