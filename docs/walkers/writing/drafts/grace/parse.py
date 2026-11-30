import sys, xml.etree.ElementTree as ET
t=ET.parse(sys.argv[1]).getroot()
nodes={n.get('id'):(float(n.get('lat')),float(n.get('lon'))) for n in t.iter('node')}
for w in t.iter('way'):
    tags={x.get('k'):x.get('v') for x in w.iter('tag')}
    name=tags.get('name','')
    hw=tags.get('highway','')
    if tags.get('waterway')=='river' or 'Bridge' in name or 'Weir' in name or 'weir' in tags.get('waterway','') or (hw in('footway','path') and name) :
        pts=[nodes[n.get('ref')] for n in w.iter('nd') if n.get('ref') in nodes]
        print(w.get('id'),name,hw,tags.get('waterway',''),len(pts),' '.join(f"{a:.4f},{b:.4f}" for a,b in pts[::max(1,len(pts)//12)]))
