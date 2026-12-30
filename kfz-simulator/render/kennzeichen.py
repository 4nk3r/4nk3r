"""Deutsche Kennzeichen an fertige Modelle setzen (js/f/<id>.js und js/f/v_<id>.js), ohne sie neu umzurechnen.
Alte Schilder werden entfernt, neue liegen als eigenes Teil (Stoff kz) knapp vor dem Blech. Aufruf mit dem Python von Blender:
  python render/kennzeichen.py suchen <Ordner js/f>            vorhandene Schilder auflisten
  python render/kennzeichen.py setzen <Quelle js/f> <Ziel js/f> [id ...]
Maße nach Anlage 4 FZV: einzeilig 520 x 110, zweizeilig 340 x 200, verkleinert zweizeilig 255 x 130 mm (schmale Mulden der US-Fahrzeuge)."""
import base64, io, json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import bpy  # macht mathutils verfügbar
from mathutils.bvhtree import BVHTree
b64 = lambda a: base64.b64encode(np.ascontiguousarray(a).tobytes()).decode(); dec = lambda s, t: np.frombuffer(base64.b64decode(s), t)
GR = {1: (.52, .11), 2: (.34, .2), 3: (.255, .13)}
F_ = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'


def lies(datei):
    s = open(datei, encoding='utf-8').read(); a = s.index('*/') + 3; b = s.rindex('= {', 0, 400) + 2
    return s[:b], json.loads(s[b:].strip().rstrip(';'))


def index(q):
    b = base64.b64decode(q['i']); o = np.empty(q['a'], 'i8'); h = j = 0
    for i in range(q['a']):
        d = s = 0
        while True:
            x = b[j]; j += 1; d |= (x & 127) << s; s += 7
            if x < 128: break
        o[i] = h - d; h += d == 0
    return o


def lesen(q, k):
    """Netz -> je Ecke Punkt, Normale (roh), Bildlage (roh), Stoff"""
    I = index(q); p = dec(q['p'], '<i2').reshape(-1, 3).astype(float) / 32767 * k; n = dec(q['n'], 'i1').reshape(-1, 3); u = dec(q['u'], '<u2').reshape(-1, 2) if 'u' in q else None; m = dec(q['m'], 'u1') if 'm' in q else None
    return I, p, n, u, m


def schreiben(q, I, p, n, u, m, k):
    """Punkte in der Reihenfolge der ersten Benutzung ablegen"""
    _, f = np.unique(I, return_index=True); folge = I[np.sort(f)]; neu = np.full(len(p), -1); neu[folge] = np.arange(len(folge)); aus = bytearray(); h = 0
    for v in neu[I].tolist():
        d = h - v; h += d == 0
        while d > 127: aus.append(d & 127 | 128); d >>= 7
        aus.append(d)
    q.update(a=len(I), p=b64(np.clip(np.round(p[folge] / k * 32767), -32767, 32767).astype('<i2')), n=b64(n[folge].astype('i1')), i=base64.b64encode(bytes(aus)).decode())
    if u is not None: q['u'] = b64(u[folge].astype('<u2'))
    if m is not None: q['m'] = b64(m[folge].astype('u1'))
    return q


def schild(ort, rest, art=1):
    """Schrift wie in umbau.kennzeichen, erfundene Kennzeichen, Plaketten ohne Wappen"""
    w, h = [round(x * 2000) for x in GR[art]]; im = Image.new('RGB', (w, h), '#0b0b0b'); d = ImageDraw.Draw(im); d.rounded_rectangle((6, 6, w - 7, h - 7), 16, '#f4f4f1'); f = lambda g: ImageFont.truetype(F_, g)
    def zeile(x0, x1, y, t, g):  # Schrift so groß wie möglich, zwischen x0 und x1
        while d.textlength(t, f(g)) > x1 - x0: g -= 2
        d.text(((x0 + x1) / 2, y), t, '#111111', f(g), 'mm')
    eb = 78 if art == 1 else 62; eh = h - 9 if art == 1 else h * .5; d.rectangle((8, 8, 8 + eb, eh), fill='#1a3f94'); mx = 8 + eb / 2; r = eb * .34; d.text((mx, eh - eb * .5), 'D', '#ffffff', f(round(eb * .7)), 'mm')
    for i in range(12): a = i * np.pi / 6; my = 8 + eb * .62; d.ellipse((mx + r * np.cos(a) - 3.5, my + r * np.sin(a) - 3.5, mx + r * np.cos(a) + 3.5, my + r * np.sin(a) + 3.5), fill='#f5c518')
    if art == 1:
        bo = d.textlength(ort, f(160)); x = 104 + bo; d.text((104, h / 2 + 2), ort, '#111111', f(160), 'lm'); d.ellipse((x + 10, 34, x + 72, 96), fill='#c9473f'); d.ellipse((x + 10, 122, x + 72, 184), fill='#b9bcc0'); zeile(x + 84, w - 22, h / 2 + 2, rest, 160)
    else:
        g = round(h * .46); d.text((8 + eb + 14, h * .27), ort, '#111111', f(g), 'lm'); x = 8 + eb + 14 + d.textlength(ort, f(g)) + 16; q = h * .2; d.ellipse((x, h * .05, x + q, h * .05 + q), fill='#c9473f'); d.ellipse((x, h * .27, x + q, h * .27 + q), fill='#b9bcc0'); zeile(24, w - 24, h * .74, rest, g)
    return im


def inseln(I, p):
    """zusammenhängende Teile: Nummer je Dreieck (Punkte gleicher Lage zählen als verbunden)"""
    _, inv = np.unique(np.round(p * 2000).astype('i8'), axis=0, return_inverse=True); T = inv.reshape(-1)[I].reshape(-1, 3); w = np.arange(T.max() + 1)
    while True:
        m = w[T].min(1); alt = w.copy(); np.minimum.at(w, T.reshape(-1), np.repeat(m, 3)); w = w[w]
        if (w == alt).all(): break
    return w[T[:, 0]]


def suchen(d, q0):
    """Kandidaten: flache Inseln in Schildgröße vorn oder hinten"""
    R = []; vo, hi = -d['q']['vo'], d['q']['L'] - d['q']['vo']
    for nr, t in enumerate(d['p']):
        if t['r'][0] == 'r' or d['s'][t['s']].get('kz'): continue
        I, p, *_ = lesen(t, d['k']); p = p + (np.array(d['h']) if t['r'] == 'h' and 'h' in d else 0); w = inseln(I, p); P = p[I].reshape(-1, 3, 3)
        for i in np.unique(w):
            V = P[w == i].reshape(-1, 3); lo, h_ = V.min(0), V.max(0); g = h_ - lo; mz = (lo[2] + h_[2]) / 2
            if .24 < g[0] < .56 and .08 < g[1] < .19 and g[2] < .08 and (mz < vo + .7 or mz > hi - .9) and len(V) < 4000: R.append((nr, d['s'][t['s']].get('t'), 'vorn' if mz < 0 else 'hinten', [round(float(x), 3) for x in (*((lo + h_) / 2), *g)], len(V) // 3))
    return R


# id: Ort, Erkennungsnummer, vorn (x, y, Art), hinten (x, y, Art), Mitte alter Schilder (x, y, 'v' oder 'h', Breite, Höhe). None: dort bleibt alles
KZ = {
    'abschlepp': ('KS', 'AH 112', (0, .64, 1), (0, .74, 1), []),
    'ace': ('KS', 'LE 411', (0, .40, 1), (0, .80, 1), []),
    'ambulanz': ('KS', 'RK 112', (0, .444, 3), (0, .49, 3), [(0, .444, 'v', .33, .17), (0, .49, 'h', .33, .175)]),
    'asti': ('KS', 'DE 89H', (0, .44, 1), (0, .759, 1), [(0, .759, 'h', .3, .15)]),
    'bmw1': ('KS', 'BM 116', (0, .46, 1), (0, .491, 1), []),
    'bokaroo': ('KS', 'BO 67H', (0, .56, 1), (-.4, .619, 3), [(-.4, .619, 'h', .31, .16)]),
    'bus': ('KS', 'RE 500', (0, .569, 1), (0, .569, 1), [(0, .569, 'v', .4, .155), (0, .569, 'h', .4, .155)]),
    'compact': ('KS', 'SM 451', (0, .42, 1), (0, .77, 1), []),
    'conquer': ('KS', 'CQ 89H', (0, .485, 3), (-.324, .746, 3), [(0, .485, 'v', .3, .16), (-.324, .746, 'h', .3, .155)]),
    'dafcf': ('KS', 'TR 310', (0, .445, 1), (0, .78, 1), [(0, .445, 'v', .57, .12)]),
    'doutrive': ('KS', 'DT 78H', (0, .419, 1), (0, .618, 3), [(.241, .419, 'v', .3, .16), (0, .618, 'h', .3, .155)]),
    'ducato': ('KS', 'DU 130', (0, .5, 1), (-.45, .9, 1), []),
    'e36': ('KS', 'TI 318', (0, .42, 1), None, []),
    'eugene': ('KS', 'CJ 65H', (0, .545, 1), (.543, .527, 3), [(.392, .543, 'v', .3, .155), (.543, .527, 'h', .3, .155)]),
    'ev': ('KS', 'EL 40E', (0, .42, 1), (0, .8, 1), []),
    'exterm': ('KS', 'EX 200', (0, .4, 1), (0, .68, 1), []),
    'fairh': ('KS', 'FH 80H', (0, .42, 1), (0, .693, 3), [(.615, .39, 'v', .33, .17), (0, .693, 'h', .33, .17)]),
    'focus': ('KS', 'FO 101', (0, .47, 1), (0, .8, 1), []),
    'focusst': ('KS', 'ST 250', (0, .47, 1), (0, .8, 1), []),
    'frvan': ('KS', 'HY 72H', (0, .498, 1), (-.45, .62, 1), []),
    'golf8': ('KS', 'GO 88', (0, .5, 1), (0, .72, 1), []),
    'kiri10': ('KS', 'KR 210', (0, .446, 1), (0, .8, 1), []),
    'kiri86': ('KS', 'KI 86H', (-.34, .449, 1), (0, .68, 1), [(-.356, .449, 'v', .32, .165), (0, .68, 'h', .32, .165)]),
    'lasley': ('KS', 'MI 67H', (0, .31, 1), (0, .498, 3), [(.359, .237, 'v', .3, .15), (0, .498, 'h', .3, .15)]),
    'lct': ('KS', 'LW 395', (-.45, .642, 1), (.232, .663, 1), [(-.49, .642, 'v', .33, .165), (.232, .663, 'h', .33, .165)]),
    'lct07': ('KS', 'LT 750', (0, .55, 1), (-.015, .635, 1), [(-.015, .632, 'h', .34, .2)]),
    'libeccio': ('KS', 'LI 191', (0, .43, 1), (0, .8, 1), []),
    'lightb': ('KS', 'LB 85H', (0, .495, 1), (.279, .869, 3), [(.498, .488, 'v', .33, .2), (.279, .862, 'h', .35, .2)]),
    'md': ('KS', 'GT 700', (0, .69, 1), (-.556, 1.235, 3), [(.479, .69, 'v', .33, .165), (-.556, 1.235, 'h', .33, .165)]),
    'milano': ('KS', 'MA 95', (0, .385, 1), (0, .734, 1), [(0, .385, 'v', .3, .15), (0, .734, 'h', .3, .15)]),
    'muell': ('KS', 'MU 200', (0, .58, 1), (0, .62, 1), []),
    'mustang': ('KS', 'GT 67H', (0, .3, 1), (0, .534, 3), [(0, .534, 'h', .27, .135)]),
    'negot': ('KS', 'NG 80H', (0, .357, 1), (0, .65, 3), [(-.629, .355, 'v', .33, .17), (0, .65, 'h', .33, .17)]),
    'phoenix': ('KS', 'PH 71H', (0, .36, 1), (0, .513, 3), [(0, .513, 'h', .31, .165)]),
    'post': ('BN', 'PP 480', (0, .55, 1), (0, .66, 1), []),
    'riverside': ('KS', 'RV 88H', (0, .339, 1), (0, .399, 3), [(.17, .339, 'v', .3, .155), (0, .399, 'h', .3, .155)]),
    'saba': ('KS', 'SB 700', (0, .3, 1), (0, .57, 1), []),
    'scania': ('KS', 'SC 620', (0, .6, 1), (0, .74, 1), []),
    'scania4': ('KS', 'SC 144', (0, .595, 1), (0, .8, 1), []),
    'shvan': ('KS', 'SV 92H', (.008, .493, 3), (.008, .541, 3), [(.008, .493, 'v', .34, .18), (.008, .54, 'h', .34, .18)]),
    'sialia': ('KS', 'SI 68H', (0, .42, 1), (.009, .564, 3), [(.009, .564, 'h', .32, .165)]),
    'sigil': ('KS', 'SG 240', (.019, .432, 1), (.019, .77, 1), []),
    'sprinter': ('KS', 'SP 311', (0, .435, 1), (-.42, .64, 1), []),
    'stadtbus': ('KS', 'VG 405', (0, .4, 1), (0, 1.02, 1), [(-.01, .378, 'v', .42, .155)]),
    'urban': ('KS', 'UR 120', (0, .5, 1), (0, .819, 1), []),
    'vwt3': ('KS', 'TD 83H', (0, .62, 1), (0, .454, 1), [(.028, .62, 'v', .34, .145), (.059, .454, 'h', .34, .145)]),
}


def ebene(B, x, y, s, art):
    """vorderste Lage des Blechs hinter dem Schild: z = c + k * (Höhe über der Mitte), s = -1 vorn"""
    b, h = GR[art]; H = [(dy, B.ray_cast((x + dx, y + dy, s * 9), (0, 0, -s), 18)[0]) for dy in np.linspace(-h / 2 - .002, h / 2 + .002, 13) for dx in np.linspace(-b / 2 - .002, b / 2 + .002, 27)]; q = np.array([(dy, t[2] * s) for dy, t in H if t])
    if len(q) < 12: raise SystemExit(f'kein Blech bei {x} {y} {s}')
    g = .05 if s < 0 else .14; o, u = q[q[:, 0] > h * .25, 1], q[q[:, 0] < -h * .25, 1]; k = float(np.clip((o.max() - u.max()) / (h * .82), -g, g)) if len(o) and len(u) else 0.; return float((q[:, 1] - k * q[:, 0]).max()), k


def viereck(x, y, s, art, c, k):
    b, h = GR[art]; e = lambda dx, v: (x + dx, y + v, s * (c + k * v)); l, r = -b / 2 * s, b / 2 * s; P = np.array([e(l, -h / 2), e(r, -h / 2), e(r, h / 2), e(l, h / 2)]); n = np.array([0, -k, s]) / np.hypot(1, k)
    I = np.array([0, 1, 2, 0, 2, 3]); g = np.cross(P[1] - P[0], P[2] - P[0]); return P, np.tile(np.round(n * 127), (4, 1)), (I if g @ n > 0 else I[::-1].copy())


UV = np.array([(0, 1), (1, 1), (1, 0), (0, 0)], float)  # Ecken wie in viereck, Bild von oben


def weg(I, p, W, q):
    """Dreiecke, die ganz in einem der alten Schilder liegen"""
    T = p[I].reshape(-1, 3, 3); o = np.zeros(len(T), bool)
    for x, y, w, b, h in W: m = (np.abs(T[:, :, 0] - x) < b / 2 + .01) & (np.abs(T[:, :, 1] - y) < h / 2 + .01) & ((T[:, :, 2] < -q['vo'] + .75) if w == 'v' else (T[:, :, 2] > q['L'] - q['vo'] - .75)); m = m.all(1); z = T[:, :, 2].mean(1) * (-1 if w == 'v' else 1); o |= m & (z > z[m].max(initial=-9) - .1)  # nur das Schild selbst, nicht was tief dahinter liegt
    return o


def verdeckt(p, I, ab, L):
    """Ist jedes Schild von außen ganz zu sehen? 15 Strahlen je Schild, Dreiecke ab Nummer ab gehören zu Schildern. Meldet die verdeckten"""
    B = BVHTree.FromPolygons(p.tolist(), I.reshape(-1, 3).tolist()); r = ''
    for s, x, y, a, *_ in L:
        b, h = GR[a]; z = sum((B.ray_cast((x + dx, y + dy, s * 9), (0, 0, -s), 18)[2] or 0) < ab for dx in np.linspace(-.45, .45, 5) * b for dy in np.linspace(-.42, .42, 3) * h); r += f" !{'vorn' if s < 0 else 'hinten'} verdeckt {z}/15" if z else ''
    return r


def setzen(quelle, ziel, id_):
    ort, rest, vorn, hinten, W = KZ[id_]; kopf, d = lies(f'{quelle}/{id_}.js'); q, k = d['q'], d['k']; orte = [(s, *o) for s, o in ((-1, vorn), (1, hinten)) if o]; hb = np.array(d['h']) if 'h' in d else np.zeros(3); alle = []; fort = 0; teile = []
    for t in d['p']:
        if t['r'][0] == 'r': teile.append(t); continue
        I, p, n, u, m = lesen(t, k); v = hb if t['r'] == 'h' else 0; o = weg(I, p + v, W, q)
        if o.any():
            fort += int(o.sum()); I = I[np.repeat(~o, 3)]
            if not len(I): continue
            schreiben(t, I, p, n, u, m, k)
        teile.append(t); alle.append((p + v)[I])
    P = np.concatenate(alle); B = BVHTree.FromPolygons(P.tolist(), np.arange(len(P)).reshape(-1, 3).tolist()); d['p'] = teile; L = [(s, x, y, a, *ebene(B, x, y, s, a)) for s, x, y, a in orte]; weit = max(abs(c) + abs(kk) * .1 + .01 for *_, c, kk in L)
    if weit > k:  # Maßstab der gepackten Punkte erweitern
        for t in d['p']: t['p'] = b64(np.round(dec(t['p'], '<i2') * (k / weit)).astype('<i2'))
        k = d['k'] = round(weit, 5)
    for a in sorted({x[3] for x in L}):
        z = io.BytesIO(); schild(ort, rest, a).save(z, 'WEBP', quality=88, method=6); d['t'].append(base64.b64encode(z.getvalue()).decode()); d['s'].append(dict(c=[1, 1, 1, 1], me=0, ro=.45, t=len(d['t']) - 1, kz=1)); V = [viereck(x, y, s, a, c + .005, kk) for s, x, y, a2, c, kk in L if a2 == a]; i = np.concatenate([v[2] + 4 * j for j, v in enumerate(V)])
        d['p'].append(dict(r='k', s=len(d['s']) - 1, **schreiben({}, i, np.concatenate([v[0] for v in V]), np.concatenate([v[1] for v in V]), np.round(np.concatenate([UV] * len(V)) * 65535), None, k)))
    V = [viereck(x, y, s, a, c + .005, kk) for s, x, y, a, c, kk in L]; r = verdeckt(np.concatenate([P, *[v[0] for v in V]]), np.concatenate([np.arange(len(P)), *[v[2] + len(P) + 4 * i for i, v in enumerate(V)]]), len(P) // 3, L)
    open(f'{ziel}/{id_}.js', 'w', encoding='utf-8').write(kopf + json.dumps(d, separators=(',', ':')) + ';\n')
    # Verkehr: nah mit Bild in der freien Zeile der Bildtafel, fern als helles Feld
    kopf, v = lies(f'{quelle}/v_{id_}.js'); k = v['k']
    if 'u' in v['n']:
        t = Image.open(io.BytesIO(base64.b64decode(v['t']))).convert('RGBA'); f = t.width / 1024; tafel = {1: (512, 896, 300, 64), 2: (820, 896, 108, 64), 3: (820, 896, 125, 64)}
        for a in {x[3] for x in L}: x, y, b, h = tafel[a]; t.paste(schild(ort, rest, a).resize((round(b * f), round(h * f)), Image.LANCZOS).convert('RGBA'), (round(x * f), round(y * f)))
        z = io.BytesIO(); t.save(z, 'WEBP', quality=88, method=6, alpha_quality=95); v['t'] = base64.b64encode(z.getvalue()).decode()
    for st in 'nf':
        t = v[st]; I, p, n, u, m = lesen(t, k); o = weg(I, p, W, q); r += f' {st} -{int(o.sum())}'; I = I[np.repeat(~o, 3)]; B = BVHTree.FromPolygons(p[I].tolist(), np.arange(len(I)).reshape(-1, 3).tolist()); pal = t['c'] if 'c' in t else v['c']; hell = [255, 255, 255, 110, 0, 0, 0, 0, 255] if u is not None else [232, 232, 226, 110, 0, 0, 0, 0, 255]
        if hell not in pal:
            assert len(pal) < 255; pal.append(hell)
        nr = pal.index(hell); ab = len(I) // 3
        for s, x, y, a, c, kk in L:
            c2 = c + .008
            try: c3, k3 = ebene(B, x, y, s, a)
            except SystemExit: c3 = 99
            if c3 < c + .14: c2, kk = c3 + .008, k3  # eigene Lage des vereinfachten Blechs
            Q, N, J = viereck(x, y, s, a, c2, kk); I = np.concatenate([I, J + len(p)]); p = np.concatenate([p, np.clip(Q, -k, k)]); n = np.concatenate([n, N]); m = np.concatenate([m, np.full(4, nr)])
            if u is not None: x0, y0, b, h = tafel[a]; u = np.concatenate([u, np.round((UV * [b - 3, h - 3] + [x0 + 1.5, y0 + 1.5]) / 1024 * 65535)])
            elif st == 'n':  # ohne Bildtafel: Eurofeld und Schrift als kleine Felder
                for fa, L2 in (([26, 63, 148, 110, 0, 0, 0, 0, 255], [(-.255, -.215, -.05, .05)]), ([24, 24, 24, 110, 0, 0, 0, 0, 255], [(x_, x_ + .042, -.036, .036) for x_ in (-.19, -.13, -.02, .04, .11, .165, .215)])):
                    if fa not in pal: pal.append(fa)
                    for a0, a1, b0, b1 in L2: E_ = np.array([(x + w * -s, y + h, s * (c2 + .003 + kk * h)) for w, h in ((a0, b0), (a1, b0), (a1, b1), (a0, b1))]); g = np.cross(E_[1] - E_[0], E_[2] - E_[0]); J = np.array([0, 1, 2, 0, 2, 3]); J = J if g[2] * s > 0 else J[::-1]; I = np.concatenate([I, J + len(p)]); p = np.concatenate([p, np.clip(E_, -k, k)]); n = np.concatenate([n, N]); m = np.concatenate([m, np.full(4, pal.index(fa))])
        r += verdeckt(p, I, ab, L)
        schreiben(t, I, p, n, u, m, k)
    open(f'{ziel}/v_{id_}.js', 'w', encoding='utf-8').write(kopf + json.dumps(v, separators=(',', ':')) + ';\n')
    print(id_, f'alt -{fort} Dreiecke,{r},', *[f"{'vorn' if s < 0 else 'hinten'} z {s * c:.2f} Neigung {kk:.2f}" for s, _, _, _, c, kk in L], flush=True)


if __name__ == '__main__' and sys.argv[1] == 'setzen':
    for i in sys.argv[4:] or KZ: setzen(sys.argv[2], sys.argv[3], i)
if __name__ == '__main__' and sys.argv[1] == 'suchen':
    for f in sorted(os.listdir(sys.argv[2])):
        if f.startswith('v_') or f == 'liste.js': continue
        _, d = lies(os.path.join(sys.argv[2], f)); print(f[:-3], 'vo', round(-d['q']['vo'], 2), 'hi', round(d['q']['L'] - d['q']['vo'], 2), *[' | ' + ' '.join(map(str, r)) for r in suchen(d, 0)][:9], flush=True)
