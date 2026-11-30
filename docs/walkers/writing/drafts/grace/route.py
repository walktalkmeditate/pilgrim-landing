import json, math
W=json.load(open('ways.json'))
def hav(a,b):
    r=math.radians; dlat=r(b[0]-a[0]); dlon=r(b[1]-a[1])
    h=math.sin(dlat/2)**2+math.cos(r(a[0]))*math.cos(r(b[0]))*math.sin(dlon/2)**2
    return 2*6371008.8*math.asin(math.sqrt(h))
west=W['24843528']                      # Prebends W -> Framwellgate W
fram=list(reversed(W['4810544']))       # W -> E
inner_n=W['27382445']+W['738863630']    # Framwellgate E -> Prebends E
south=W['26572939']+W['30174268']
# truncate south at Kingsgate (lat 54.77339)
k=[i for i,p in enumerate(south) if p[0]>=54.77339][0]
out_spur=south[:k+1]
bridge=list(reversed(W['4803275']))     # E -> W
legs=[('west bank',west),('Framwellgate Bridge',fram),('inner bank north',inner_n),('to Kingsgate',out_spur),('back',list(reversed(out_spur))),('Prebends Bridge',bridge)]
pts=[];labels=[]
for name,leg in legs:
    for p in leg:
        if pts and hav(pts[-1],p)<1: continue
        pts.append(tuple(p)); labels.append(name)
cum=[0]
for a,b in zip(pts,pts[1:]): cum.append(cum[-1]+hav(a,b))
print('total m',round(cum[-1]))
for name,_ in legs:
    idx=[i for i,l in enumerate(labels) if l==name]
    print(name, round(cum[idx[0]]), round(cum[idx[-1]]))
json.dump({'pts':pts,'cum':cum},open('fullroute.json','w'))
