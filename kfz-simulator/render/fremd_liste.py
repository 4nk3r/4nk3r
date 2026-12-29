"""Verzeichnis der fremden Modelle: Maße und Urheber aus js/f/*.js nach js/f/liste.js und QUELLEN_MODELLE.md"""
import json, glob, os, re, sys, base64
import numpy as np
R = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = {}
# Lampen, von Hand an Ansichten mit Maßnetz abgelesen: Scheinwerfer, Rücklicht, Blinker vorn, Blinker hinten, je x und y in m. Übrige Modelle: Schwerpunkt der Leuchtenstoffe
HAND = {'a4': (.62, .64, .66, .82, .76, .64, .70, .90), 'e46': (.55, .62, .60, .76, .74, .63, .68, .80), 'e36': (.55, .56, .62, .72, .74, .56, .62, .80), 'w124': (.60, .66, .62, .70, .76, .66, .70, .78), 'ev': (.66, .66, .66, .86, .78, .66, .72, .86), 'bus': (.8, .82, 1.1, 1.0, 1.06, .95, 1.12, 1.25), 'abschlepp': (.73, .99, .83, .67, .93, .99, 1.03, .67), 'compact': (.5, .77, .62, .94, .6, .78, .62, .79), 'exterm': (.5, .57, .6, .76, .68, .6, .66, .76), 'felicia': (.6, .65, .63, .76, .7, .65, .63, .9), 'frvan': (.53, 1.01, .77, .66, .61, .52, .77, .76), 'lct07': (.92, .83, .8, .65, 1.0, .92, .92, .65), 'post': (.65, .9, .77, 1.3, .75, .9, .8, 1.2), 'scania4': (.8, .96, .97, .74, 1.03, .93, 1.06, .74), 'muell': (.8, .93, .72, .66, 1.13, .93, 1.01, .66), 'scania': (1.0, .91, .95, .72, 1.12, .91, 1.05, .72), 'astra': (.58, .76, .62, .9, .75, .78, .7, .88), 'ducato': (.72, 1.2, 1.03, 1.1, .9, 1.2, 1.03, 1.25), 'sprinter': (.74, .9, .85, .93, .8, .98, .85, 1.18), 'ce124': (.56, .66, .6, .68, .76, .66, .66, .76), 'golf2': (.51, .63, .63, .83, .62, .47, .7, .88), 'libeccio': (.53, .61, .58, .77, .72, .62, .68, .77), 'm3': (.55, .62, .55, .75, .74, .63, .55, .85), 'ace': (.67, .73, .68, .8, .76, .72, .68, .9), 'vwt3': (.65, .92, .77, .79, .76, .8, .77, .86), 'kiri10': (.63, .66, .61, .9, .72, .68, .68, .93), 'sigil': (.68, .67, .65, .96, .77, .68, .65, .87), 'bmw1': (.6, .67, .63, .91, .76, .7, .65, .82), 'dafcf': (.97, .87, .96, .8, 1.08, .87, 1.12, .8), 'urban': (.56, .78, .62, .95, .66, .8, .64, .85), 'conquer': (.51, .71, .68, .78, .69, .8, .69, .74), 'mustang': (.8, .65, .55, .77, .8, .45, .68, .77)}
def dreiecke(d):
    T = []
    for t in d['p']:
        if t['r'][0] == 'r': continue
        P = np.frombuffer(base64.b64decode(t['p']), '<i2').reshape(-1, 3) / 32767 * d['k']; h = k = s = 0; I = []
        for x in base64.b64decode(t['i']):  # wie verweise() in js/fremd3d.js
            k |= (x & 127) << s; s += 7
            if x < 128:
                I.append(h - k); h += k == 0; k = s = 0
        T.append(P[np.array(I[:t['a']]).reshape(-1, 3)])
    return np.concatenate(T)
def strahl(D, x, y, vorn):
    a, b, c = D[:, 0], D[:, 1], D[:, 2]; w = lambda p, q: (q[:, 0] - p[:, 0]) * (y - p[:, 1]) - (q[:, 1] - p[:, 1]) * (x - p[:, 0]); u, v, t = w(b, c), w(c, a), w(a, b); g = u + v + t
    m = (abs(g) > 1e-9) & (((u >= 0) & (v >= 0) & (t >= 0)) | ((u <= 0) & (v <= 0) & (t <= 0)))
    if not m.any(): return None
    z = (u[m] * a[m][:, 2] + v[m] * b[m][:, 2] + t[m] * c[m][:, 2]) / g[m]; return z.min() if vorn else z.max()
def lampen(n, d):
    q = d['q']; K = d['k']; zv = -q['vo']; zh = q['L'] - q['vo']; A = []; Z = {}
    for t in d['p']:
        if t['r'][0] == 'r': continue
        P = np.frombuffer(base64.b64decode(t['p']), '<i2').reshape(-1, 3) / 32767 * K; A.append(P); Z.setdefault(d['s'][t['s']].get('li', 0), []).append(P)
    A = np.concatenate(A); ab = lambda li, v: next((a for a in [np.concatenate(Z[li])] if li in Z for a in [a[((a[:, 2] < zv + q['L'] * .2) if v else (a[:, 2] > zh - q['L'] * .2)) & (abs(a[:, 0]) > q['B'] * .12)]] if len(a) > 8), None) if li in Z else None
    mitte = lambda a: (float(np.median(abs(a[:, 0]))), float(np.median(a[:, 1])))
    if n in HAND: h = HAND[n]; P4 = [h[0:2], h[2:4], h[4:6], h[6:8]]
    else:
        v, r = ab(2, True), ab(1, False); v = mitte(v) if v is not None else (q['B'] / 2 - .3, .66); r0 = ab(1, False); r = mitte(r0) if r0 is not None else (q['B'] / 2 - .25, .82); bv, bh = ab(3, True), ab(3, False); P4 = [v, r, mitte(bv) if bv is not None else (min(q['B'] / 2 - .1, v[0] + .16), v[1]), mitte(bh) if bh is not None else (min(q['B'] / 2 - .1, r[0] + .06), r[1])]
    o = []; D = dreiecke(d)
    for i, (x, y) in enumerate(P4):  # Tiefe: Strahl längs durch das Fahrzeug, äußerster Treffer der Karosserie. Trifft er seitlich vorbei, rückt die Lampe nach innen
        vorn = i % 2 == 0
        while True:
            z = [t for t in (strahl(D, x, y, vorn), strahl(D, -x, y, vorn)) if t is not None]; z = [t for t in z if (t < zv + 1.1 if vorn else t > zh - 1.3)]
            if z or x < .3: break
            x -= .02
        o += [round(x, 2), round(y, 2), round(float((min if vorn else max)(z)) if z else (zv if vorn else zh), 2)]
    return o
for p in sorted(glob.glob(R + '/js/f/*.js')):
    n = os.path.basename(p)[:-3]
    if n.startswith('v_') or n == 'liste': continue
    s = open(p).read(); i = s.index(f'.{n} = '); d = json.loads(s[i + len(n) + 4:].rstrip().rstrip(';')); D[n] = dict(d['q'], cab=1 if 'cab' in d else 0, hb=1 if 'h' in d else 0, lp=lampen(n, d))
open(R + '/js/f/liste.js', 'w').write('/* erzeugt von render/fremd_liste.py: Maße und Urheber der fremden Fahrzeugmodelle */\nglobalThis.KFZ.FREMDE = ' + json.dumps(D, ensure_ascii=False, separators=(',', ':')) + ';\n')
Z = ['# Fahrzeugmodelle anderer Urheber', '', 'Alle Modelle stehen unter der Lizenz CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/deed.de). Sie wurden über den offenen Datensatz Objaverse bezogen, auf Echtmaß gebracht, vereinfacht und in das Format des Simulators umgerechnet. Zeichen von Herstellern gehören ihren Inhabern.', '', '| Kennung | Titel | Urheber | Quelle |', '|---|---|---|---|'] + [f"| `{n}` | {q['von'][2]} | {q['von'][0]} | {q['von'][3]} |" for n, q in D.items()]
open(R + '/QUELLEN_MODELLE.md', 'w').write('\n'.join(Z) + '\n'); print(len(D), 'Modelle')
