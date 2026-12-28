import sys,zipfile,io,json,re,pickle,csv,numpy as np,cv2
D=sys.argv[1]+'/data/';out=[]
def rows(t): return list(csv.DictReader(io.StringIO(t)))
def add(name,img,js,p):
    im=cv2.imdecode(np.frombuffer(img,np.uint8),cv2.IMREAD_COLOR)[:,:,::-1]
    P=[np.array(s['points'],float) for s in js['shapes'] if len(s['points'])>7]
    P=[q for q in P]
    ext=max(np.hypot(*(q-p).T).mean() for q in P); s=min(1,900/ext)
    im=cv2.resize(im,None,fx=s,fy=s,interpolation=cv2.INTER_AREA)
    out.append((name,im,[(q*s).astype('f4') for q in P],np.array(p,float)*s))
zi=zipfile.ZipFile(D+'u1img.zip');za=zipfile.ZipFile(D+'ring_annotations.zip');pith={r['Image']:(float(r['cx']),float(r['cy'])) for r in rows(open(D+'pith_location.csv').read())}
bad=[]
for i in zi.namelist():
    n=i.split('/')[-1][:-4]
    if not n or f'ring_annotations/{n}.json' not in za.namelist(): continue
    js=json.loads(za.read(f'ring_annotations/{n}.json'));add('u1/'+n,zi.read(i),js,pith[n])
for u,zp in (('UruDendro2','u2.zip'),('UruDendro4','u4.zip')):
    z=zipfile.ZipFile(D+zp);L=z.namelist();pith={r['Code'].strip():(float(r['cx']),float(r['cy'])) for r in rows(z.read(u+'/pith_location.txt').decode())}
    for i in L:
        if '/images/' not in i or i.endswith('/'): continue
        n=i.split('/')[-1].rsplit('.',1)[0];a=f'{u}/annotations/annual_rings/{n}.json'
        if a not in L or n not in pith: bad.append(n);continue
        try: add(u[-1:].join(['u',''])+'/'+n,z.read(i),json.loads(z.read(a)),pith[n])
        except Exception as e: bad.append((n,repr(e)))
print(len(out),bad)
# sanity: annotation pith within innermost ring
for n,im,P,p in out:
    a=min(P,key=lambda q:np.hypot(*(q-q.mean(0)).T).mean());d=np.hypot(*(a.mean(0)-p));
    if d>40: print('pith off',n,im.shape,d)
pickle.dump(out,open(D+'cache.pkl','wb'),4)
