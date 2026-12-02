import json, numpy as np
obce = json.load(open('public/obce.json'))
def najdi(n, okres=None):
    c = [o for o in obce if o[1] == n and (okres is None or o[2] == okres)]
    assert len(c) == 1, (n, len(c), [x[2] for x in c]); return c[0]
manual = [('Karlovy Vary',None,194.3,321.7),('Chodov','Sokolov',162.3,312.3),('Sokolov',None,134.3,335),('Cheb',None,67.7,373.3),
 ('Domažlice',None,196,630),('Klatovy',None,286.7,649.3),('Horšovský Týn',None,201,594.3),('Přeštice',None,297.3,580.7),
 ('Vimperk',None,404,787.3),('Prachatice',None,459,802.7),('Český Krumlov',None,538,885),('Kaplice',None,583.3,913.3),
 ('Trutnov',None,931,193.3),('Dvůr Králové nad Labem',None,908.3,245),('Náchod',None,993.3,249.3),('Jaroměř',None,935,275),
 ('Broumov','Náchod',1033.3,182.7),('Nové Město nad Metují',None,990.7,278.3)]
pts = []
for n, ok, x, y in manual:
    o = najdi(n, ok); pts.append((n, o[4], o[5], x, y, 'm'))
for b in json.load(open('scripts/mapa/body.json')):
    if b['tecka'] and b['n'] not in ('Cheb','České Budějovice','Mikulov') and b['n'] not in [m[0] for m in manual]:
        o = najdi(b['n']); pts.append((b['n'], o[4], o[5], *b['tecka'], 'd'))
def F(lat, lon):
    x, y = lon - 15.5, lat - 49.8
    return np.stack([np.ones_like(x), x, y, x*x, x*y, y*y], -1)
lat = np.array([p[1] for p in pts]); lon = np.array([p[2] for p in pts]); P = np.array([[p[3], p[4]] for p in pts])
w = np.array([2.0 if p[5]=='m' else 1.0 for p in pts])
use = np.ones(len(pts), bool)
for it in range(5):
    A = F(lat[use], lon[use]) * w[use, None]
    c, *_ = np.linalg.lstsq(A, P[use] * w[use, None], rcond=None)
    res = np.linalg.norm(F(lat, lon) @ c - P, axis=1)
    new = res < max(6, 3 * np.median(res[use]))
    if (new == use).all(): break
    use = new
for p, r, u in zip(pts, res, use): print(f"{p[0]:28s} {p[5]} {r:5.1f} {'' if u else 'VYŘAZENO'}")
print('median', np.median(res[use]), 'max', res[use].max())
# graticule check: (49,14) should be ~ (459,808); (50,13)?; (51,15)?
for la, lo in [(49,14),(50,16),(49,17),(50,18)]:
    print((la, lo), np.round(F(np.array([la]), np.array([lo])) @ c, 1))
json.dump(c.tolist(), open('scripts/mapa/transform2.json','w'))
