"""Makes data/fresh_trees.json, trees the app had never met when its rules were set.
Usage: python sim/fresh.py FOLDER, with the files of Zenodo records 16736963 and 18655673 in it.
Every series is kept as it was published. Nothing was left out for how well it matched."""
import csv,json,sys,openpyxl
from pyproj import Transformer
D=sys.argv[1].rstrip('/')+'/';out={'stands':{},'trees':[]}
for r in csv.DictReader(open(D+'sites_info.csv'),delimiter=';'): out['stands'][r['ID_site']]=dict(lat=round(float(r['lat']),2),lon=round(float(r['long']),2),sp='PSME',from_='Belgium')
prev=None
for r in csv.DictReader(open(D+'RW_douglas_fir.csv'),delimiter=';'):   # a new tree starts when the name changes or the years start again
    y,w=int(r['year']),float(r['RW.mm'])
    if prev is None or r['ID_tree']!=prev[0] or y<=prev[1]: out['trees'].append(dict(stand=r['ID_site'],w=[]))
    assert not out['trees'][-1]['w'] or y==prev[1]+1,(r,prev)
    out['trees'][-1]['w'].append(w);out['trees'][-1]['end']=y;prev=(r['ID_tree'],y)
T=Transformer.from_crs(3067,4326,always_xy=True);S=openpyxl.load_workbook(D+'dendronetwork_metadata.xlsx')['Site level']
for r in list(S.iter_rows(values_only=True))[2:]:
    if not r[0]: continue
    n,e=(r[3],r[4]) if r[3]!='NA' else at   # the one stand without a position is next to the stand before it
    at=(n,e);lon,lat=T.transform(e,n);out['stands'][r[0]]=dict(lat=round(lat,2),lon=round(lon,2),sp={'PIAB':'PCAB'}.get(r[8],r[8]),from_='Finland')
for f in ('Pinus_sylvestris','Picea_abies','Larix_sibirica','Larix_decidua'):
    for r in csv.DictReader(open(D+f+'_increment_core.csv')):
        q=sorted((int(k),float(v)/100) for k,v in r.items() if k.isdigit() and v not in ('NA',''))
        assert q[-1][0]-q[0][0]+1==len(q);out['trees'].append(dict(stand=r['Site code'],w=[round(w,2) for _,w in q],end=q[-1][0]))
json.dump(out,open(__file__.rsplit('/',2)[0]+'/data/fresh_trees.json','w'),separators=(',',':'));print(len(out['stands']),'stands',len(out['trees']),'trees')
