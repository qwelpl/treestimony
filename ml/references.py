"""Turns the raw ring widths in the International Tree-Ring Data Bank into one small file of
yearly good-and-bad-year patterns per forest, plus a set of single trees to test the dating on."""
import pickle, json, numpy as np, sys
IN, OUT = sys.argv[1], sys.argv[2]
Y0, Y1, H = 1700, 2025, 3           # years kept, half window of the moving average
R = pickle.load(open(IN, 'rb')); rng = np.random.default_rng(7)

def detrend(w):
    """how much wider or narrower each ring is than its neighbours, on a log scale"""
    l = np.log(np.maximum(w, .02)); n = len(l); c = np.concatenate([[0], np.cumsum(l)]); i = np.arange(n)
    a, b = np.maximum(0, i-H), np.minimum(n, i+H+1)
    x = l-(c[b]-c[a])/(b-a); return np.clip(x/(x.std()+1e-6), -2.5, 2.5)

sites, rows, trees = [], [], []
for f, (m, q) in R.items():
    L = Y1-Y0+1; s = np.zeros(L); n = np.zeros(L)
    for k, (y, w) in q.items():
        x = detrend(w); j = np.arange(y, y+len(x))-Y0; g = (j >= 0) & (j < L); s[j[g]] += x[g]; n[j[g]] += 1
    ok = n >= 4
    if ok.sum() < 40 or not np.isfinite(m[0]): continue
    v = np.where(ok, s/np.maximum(n, 1), np.nan); v = (v-np.nanmean(v))/np.nanstd(v)
    idx = len(sites); a = int(np.argmax(ok)); b = L-int(np.argmax(ok[::-1]))
    sites.append(dict(id=f.split('/')[-1][:-4], name=str(m[3])[:48], lat=round(float(m[0]), 2), lon=round(float(m[1]), 2),
                      sp=str(m[2] or ''), study=int(m[5] or 0), from_=Y0+a, n=b-a, trees=len(q)))
    rows.append(np.where(np.isfinite(v[a:b]), np.clip(np.nan_to_num(v[a:b])*32, -127, 127), -128).astype('i1'))
    ks = [k for k, (y, w) in q.items() if len(w) >= 30 and y+len(w)-1 >= 1900]
    for k in rng.permutation(ks)[:4]:
        y, w = q[k]; trees.append(dict(s=idx, id=str(k), end=int(y+len(w)-1), w=[round(float(v), 3) for v in w[-200:]]))
np.concatenate(rows).tofile(OUT+'/forests.bin'); json.dump(sites, open(OUT+'/forests.json', 'w'), separators=(',', ':'))
json.dump(trees, open(OUT+'/../../data/test_trees.json', 'w'), separators=(',', ':'))
print(len(sites), 'forests', sum(len(r) for r in rows)/1e6, 'MB', len(trees), 'test trees')
