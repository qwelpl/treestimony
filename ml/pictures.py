"""Makes the page's log pictures from UruDendro4 (CC BY 4.0). Usage: pictures.py UruDendro4.zip web/cases"""
import sys, zipfile, json, cv2, numpy as np
Z, OUT = zipfile.ZipFile(sys.argv[1]), sys.argv[2]
def photo(n, size=1500, pad=.09):
    im = cv2.imdecode(np.frombuffer(Z.read(f'UruDendro4/images/{n}.png'), np.uint8), 1)
    js = json.loads(Z.read(f'UruDendro4/annotations/annual_rings/{n}.json'))
    P = max((np.array(s['points'], float) for s in js['shapes']), key=lambda q: np.ptp(q[:, 0]))
    a, b = P.min(0), P.max(0); d = max(b-a)*pad; a = np.maximum(a-d, 0).astype(int); b = np.minimum(b+d, im.shape[1::-1]).astype(int)
    im = im[a[1]:b[1], a[0]:b[0]]; s = size/im.shape[1]; return cv2.resize(im, None, fx=s, fy=s, interpolation=cv2.INTER_AREA), (P-a)*s
def cut_out(im, P):
    m = np.full(im.shape[:2], cv2.GC_BGD, np.uint8); c = P.mean(0); f = lambda k: [(c+(P-c)*k).astype(int)]
    cv2.fillPoly(m, f(1.16), int(cv2.GC_PR_BGD)); cv2.fillPoly(m, f(1.05), int(cv2.GC_PR_FGD)); cv2.fillPoly(m, f(1), int(cv2.GC_FGD))
    q = cv2.resize(m, None, fx=.4, fy=.4, interpolation=cv2.INTER_NEAREST); cv2.grabCut(cv2.resize(im, None, fx=.4, fy=.4), q, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK)
    a = ((q == 1) | (q == 3)).astype('u1')*255; a = cv2.morphologyEx(a, cv2.MORPH_OPEN, np.ones((9, 9))); _, l, st, _ = cv2.connectedComponentsWithStats(a); a = (l == 1+np.argmax(st[1:, 4])).astype('u1')*255
    a = cv2.GaussianBlur(cv2.resize(cv2.morphologyEx(a, cv2.MORPH_CLOSE, np.ones((9, 9))), im.shape[1::-1], interpolation=cv2.INTER_CUBIC), (0, 0), 1.6)
    return np.dstack([im, np.clip((a.astype(int)-120)*2, 0, 255).astype('u1')])
names = sys.argv[3:]
for i, n in enumerate(names):
    im, P = photo(n); k = cut_out(im, P); name = 'hero' if i == 0 else f'log-{i}'
    cv2.imwrite(f'{OUT}/{name}.jpg', im, [cv2.IMWRITE_JPEG_QUALITY, 88])
    if i == 0: cv2.imwrite(f'{OUT}/hero.webp', cv2.resize(k, (1200, int(k.shape[0]*1200/k.shape[1])), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 86])
    t = cv2.resize(k, (200, int(k.shape[0]*200/k.shape[1])), interpolation=cv2.INTER_AREA); cv2.imwrite(f'{OUT}/{name}-small.webp', t, [cv2.IMWRITE_WEBP_QUALITY, 82]); print(name, n, im.shape)
json.dump([dict(id=n, photo=f'cases/{"hero" if i == 0 else f"log-{i}"}.jpg', thumb=f'cases/{"hero" if i == 0 else f"log-{i}"}-small.webp', lat=-31.2, lon=-55.8) for i, n in enumerate(names)], open(f'{OUT}/samples.json', 'w'))
