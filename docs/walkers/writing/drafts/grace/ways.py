import sys, json, xml.etree.ElementTree as ET
t=ET.parse(sys.argv[1]).getroot()
nodes={n.get('id'):(float(n.get('lat')),float(n.get('lon'))) for n in t.iter('node')}
want=sys.argv[2].split(',')
out={}
for w in t.iter('way'):
    if w.get('id') in want:
        out[w.get('id')]=[nodes[n.get('ref')] for n in w.iter('nd')]
json.dump(out,open('ways.json','w'))
for k in want: print(k,len(out[k]),' '.join(f"{a:.5f},{b:.5f}" for a,b in out[k]))
