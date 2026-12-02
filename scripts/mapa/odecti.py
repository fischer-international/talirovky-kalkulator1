import json, numpy as np, collections
from PIL import Image
im = np.asarray(Image.open('data/mapa-vetrnych-oblasti-csn-en-1991-1-4.png').convert('RGB')).astype(int); H, W, _ = im.shape
c = np.array(json.load(open('scripts/mapa/transform2.json')))
obce = json.load(open('public/obce.json'))
LEG = {1: (254,254,254), 2: (251,211,134), 3: (250,170,6), 4: (244,121,178), 5: (244,3,5)}
cols = np.array(list(LEG.values())); ids = np.array(list(LEG.keys()))
d = np.linalg.norm(im[:, :, None, :] - cols[None, None], axis=3)
cls = np.where(d.min(2) < 38, ids[d.argmin(2)], 0)   # 0 = text, čára, řeka, tečka
def px(lat, lon):
    x, y = lon - 15.5, lat - 49.8
    return np.array([1, x, y, x*x, x*y, y*y]) @ c
grey = (np.abs(im[:,:,0]-im[:,:,1]) < 18) & (np.abs(im[:,:,1]-im[:,:,2]) < 18) & (im[:,:,0] > 60) & (im[:,:,0] < 190)
def vyber(v):
    cnt = collections.Counter(v.tolist()); tot = len(v)
    # na straně bezpečnosti: nejvyšší oblast, která má v okolí aspoň 25 %
    kand = [z for z, n in cnt.items() if n / tot >= 0.25]
    z = max(kand) if kand else cnt.most_common(1)[0][0]
    return z, cnt.most_common(1)[0][1] / tot
def oblast(lat, lon):
    X, Y = px(lat, lon)
    x0, y0 = int(X-8), int(Y-8)
    if 0 <= x0 and 0 <= y0 and x0+17 <= W and y0+17 <= H and grey[y0:y0+17, x0:x0+17].mean() > 0.35:
        # zastavěné území města zakrývá barvu: použij mezikruží kolem města
        r0, r1 = 14, 26
        yy, xx = np.mgrid[int(Y-r1):int(Y+r1)+1, int(X-r1):int(X+r1)+1]
        dd = (xx-X)**2 + (yy-Y)**2; m = (dd >= r0*r0) & (dd <= r1*r1)
        v = cls[int(Y-r1):int(Y+r1)+1, int(X-r1):int(X+r1)+1][m]; v = v[v > 0]
        if len(v) >= 20: return vyber(v)
    for r in (4, 7, 11):
        x0, x1, y0, y1 = int(X-r), int(X+r)+1, int(Y-r), int(Y+r)+1
        if x0 < 0 or y0 < 0 or x1 > W or y1 > H: return None, 0
        yy, xx = np.mgrid[y0:y1, x0:x1]; m = (xx-X)**2 + (yy-Y)**2 <= r*r
        v = cls[y0:y1, x0:x1][m]; v = v[v > 0]
        if len(v) >= 5: return vyber(v)
    return None, 0
def vyssi_v_okoli(lat, lon, z):
    X, Y = px(lat, lon); r = 11
    yy, xx = np.mgrid[int(Y-r):int(Y+r)+1, int(X-r):int(X+r)+1]; m = (xx-X)**2 + (yy-Y)**2 <= r*r
    v = cls[int(Y-r):int(Y+r)+1, int(X-r):int(X+r)+1][m]; v = v[v > 0]
    if len(v) < 10: return None
    cnt = collections.Counter(v.tolist())
    h = [k for k, n in cnt.items() if k > z and n / len(v) >= 0.15]
    return max(h) if h else None
out, nejiste, chybi = {}, [], []
hranice = {}
for o in obce:
    z, share = oblast(o[4], o[5])
    if z is None: chybi.append(o[1]); continue
    out[str(o[0])] = int(z)
    h = vyssi_v_okoli(o[4], o[5], z)
    if h: hranice[str(o[0])] = int(h)
    if share < 0.6: nejiste.append((o[1], o[2], z, round(share, 2)))
print('přiřazeno', len(out), 'chybí', len(chybi), chybi[:10])
print('rozložení', collections.Counter(out.values()))
print('nejisté (smíšené okolí)', len(nejiste))
for n in ['Praha','Jeseník','Hlinsko','Olomouc','Brno','Ostrava','Liberec','Plzeň','České Budějovice','Pec pod Sněžkou','Špindlerův Mlýn','Boží Dar','Kraslice','Žďár nad Sázavou','Kladno','Mělník','Prostějov','Kopřivnice']:
    m = [o for o in obce if o[1] == n]
    for o in m: print(f"{n:22s} {o[2]:18s} oblast {out.get(str(o[0]))}")
json.dump(out, open('scripts/mapa/oblasti.json','w'))
json.dump(hranice, open('scripts/mapa/hranice.json','w'))
print('u hranice s vyšší oblastí', len(hranice))
json.dump(nejiste, open('scripts/mapa/nejiste.json','w'), ensure_ascii=False)
