import sys, xml.etree.ElementTree as ET
t=ET.parse(sys.argv[1]).getroot()
nodes={n.get('id'):(float(n.get('lat')),float(n.get('lon'))) for n in t.iter('node')}
for n in t.iter('node'):
    tags={x.get('k'):x.get('v') for x in n.iter('tag')}
    if tags.get('amenity')=='bench' or 'Fulling' in tags.get('name','') or 'Count' in tags.get('name',''):
        print('NODE',tags.get('amenity',''),tags.get('name',''),n.get('lat'),n.get('lon'))
for w in t.iter('way'):
    tags={x.get('k'):x.get('v') for x in w.iter('tag')}
    pts=[nodes[n.get('ref')] for n in w.iter('nd') if n.get('ref') in nodes]
    if 'Fulling' in tags.get('name','') or 'Count' in tags.get('name',''):
        print('BLD',tags.get('name'),pts[0])
    if tags.get('waterway')=='river':
        inb=[p for p in pts if 54.769<p[0]<54.7775 and -1.581<p[1]<-1.5715]
        print('RIVER',' '.join(f"{a:.4f},{b:.4f}" for a,b in inb))
    if tags.get('highway') in ('footway','path','steps','track') and not tags.get('name') and len(pts)>=4:
        L=0
        import math
        for (a,b),(c,d) in zip(pts,pts[1:]): L+=math.hypot((c-a)*111000,(d-b)*64000)
        if L>120: print('PATH',w.get('id'),tags.get('highway'),int(L),f"{pts[0][0]:.4f},{pts[0][1]:.4f} -> {pts[-1][0]:.4f},{pts[-1][1]:.4f}")
