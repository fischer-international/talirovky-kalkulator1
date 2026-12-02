import json, sys
from PIL import Image
im = Image.open('data/mapa-vetrnych-oblasti-csn-en-1991-1-4.png').convert('RGB'); W, H = im.size; px = im.load()
obce = {o[1]: o for o in json.load(open('public/obce.json'))}
odhady = {  # název obce: odhad pixelu tečky
 'Praha': (575, 388), 'Brno': (1110, 727), 'Ostrava': (1515, 460), 'Plzeň': (317, 515), 'České Budějovice': (590, 820),
 'Liberec': (722, 110), 'Olomouc': (1268, 568), 'Jihlava': (857, 650), 'Hradec Králové': (897, 335), 'Pardubice': (897, 405),
 'Cheb': (80, 365), 'Jeseník': (1263, 308), 'Zlín': (1381, 700), 'Děčín': (515, 120), 'Hlinsko': (952, 498), 'Znojmo': (978, 855),
 'Břeclav': (1199, 889), 'Karlovy Vary': (237, 312), 'Tábor': (643, 637), 'Klatovy': (304, 668), 'Krnov': (1373, 360),
 'Domažlice': (215, 620), 'Prachatice': (459, 795), 'Trutnov': (897, 185), 'Šumperk': (1205, 413), 'Vsetín': (1462, 652),
 'Třinec': (1622, 512), 'Kraslice': (120, 272), 'Kaplice': (595, 905), 'Mikulov': (1110, 875),
}
def tecka(x0, y0, r=14):
    best = None
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            x, y = x0 + dx, y0 + dy
            if not (0 <= x < W and 0 <= y < H): continue
            R, G, B = px[x, y]
            if abs(R - G) < 18 and abs(G - B) < 18 and 70 < R < 175:
                # spočítej velikost šedé skvrny 7x7
                n = sum(1 for yy in range(y-3, y+4) for xx in range(x-3, x+4)
                        if 0 <= xx < W and 0 <= yy < H and abs(px[xx,yy][0]-px[xx,yy][1]) < 18 and abs(px[xx,yy][1]-px[xx,yy][2]) < 18 and 70 < px[xx,yy][0] < 175)
                s = n - 0.05 * (dx*dx + dy*dy) ** .5
                if not best or s > best[0]: best = (s, x, y, n)
    if not best or best[3] < 15: return None
    _, x, y, _ = best
    pts = [(xx, yy) for yy in range(y-4, y+5) for xx in range(x-4, x+5)
           if abs(px[xx,yy][0]-px[xx,yy][1]) < 18 and abs(px[xx,yy][1]-px[xx,yy][2]) < 18 and 70 < px[xx,yy][0] < 175]
    return sum(p[0] for p in pts)/len(pts), sum(p[1] for p in pts)/len(pts)
out = []
for n, (x, y) in odhady.items():
    t = tecka(x, y)
    o = obce[n]
    out.append({'n': n, 'lat': o[4], 'lon': o[5], 'odhad': (x, y), 'tecka': t})
    print(n, (x, y), t)
json.dump(out, open('scripts/mapa/body.json', 'w'))
