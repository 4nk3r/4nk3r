"""Fahrzeuge für die 3D-Stadt als echte Geometrie. Aufruf: auto_hd.py <projekt> [fahrzeug ... | sammeln]; je Fahrzeug ein eigener Prozess geht parallel, danach „sammeln“
Die Zeichnungen aus body.py (Seite, Draufsicht, Front, Heck) werden nicht als Bild gebacken, sondern als Umrisse in die Hülle geschnitten:
jede Fläche bekommt eigenes Material und eigene Tiefe (Türfugen, Grill, Leuchtengehäuse, Scheiben). Dazu Räder, Innenraum, Spiegel, Griffe.
Schreibt js/m/<id>.js (HD, wird bei Bedarf geladen) und js/modelle.js (mittlere und ferne Stufe). Einheit im Aufbau 1 = 10 cm wie in body.py."""
import sys, os, json, base64, math
for k in ('OMP_NUM_THREADS', 'OPENBLAS_NUM_THREADS'): os.environ[k] = '1'  # viele kleine Rechnungen: Fäden bremsen nur
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, body, formen, shapely
from shapely.geometry import Polygon, LineString, Point, MultiPolygon, box as sbox
from shapely.ops import unary_union
from shapely import affinity
import mapbox_earcut as ec
ROOT = sys.argv[1]; os.makedirs(ROOT + '/js/m', exist_ok=True); sm = body.sm; REC = {}; PI = math.pi

# ---------- Zeichnung als Umrisse aufnehmen ----------
class Rec:
    S = 64
    def __init__(s, w, h, x0, z0, paint): s.w, s.h, s.x0, s.z0, s.paint, s.q = w, h, x0, z0, paint, []; s.dc = s.dr = s
    def P(s, pts): return [((x - s.x0) * s.S, (s.h - (z - s.z0)) * s.S) for x, z in pts]
    def add(s, g, col, r, art=None):
        g = g.buffer(0) if not g.is_valid else g
        if g.area > 1e-4: s.q.append((g, tuple(col), tuple(r), art))
    def poly(s, pts, col, r=(90, 0, 128), out=None, ow=.1, art=None):
        s.add(Polygon(pts), col, r, art)
        if out: s.add(LineString([*pts, pts[0]]).buffer(ow / 2, join_style=1), out, (130, 0, 128))
    def line(s, pts, w=.055, col=(6, 6, 7), r=(200, 0, 20)): s.add(LineString(pts).buffer(w / 2, quad_segs=3), col, r)
    def ell(s, x, z, a, b, col, r=(40, 0, 128), out=None, art=None):
        s.add(Polygon([(x + a * math.cos(i * PI / 24), z + b * math.sin(i * PI / 24)) for i in range(48)]), col, r, art)
    def rr(s, x, z, w, h, rad, col, r=(90, 0, 128), out=None, art=None): s.add(sbox(x + rad, z + rad, x + w - rad, z + h - rad).buffer(rad, quad_segs=5), col, r, art)
    def ellipse(s, q, fill=None, **k):
        if len(fill) == 3 and fill == body.BK: x0, y0, x1, y1 = [v / s.S for v in q]; s.ell((x0 + x1) / 2 + s.x0, s.h - (y0 + y1) / 2 + s.z0, (x1 - x0) / 2, (y1 - y0) / 2, fill, body.bkr)
    def save(s, n): REC[n] = s.q
def lamp(t, pts, era, n=None): t.poly(pts, (200, 208, 214) if era in (0, 90) else (150, 158, 166), (10, 170, 128), (14, 15, 17), .09, art=('klar', 2 if n is None else n, era))
body.Tex = Rec; body.lamp = lamp

# ---------- Netzsammler ----------
class Netz:
    def __init__(s): s.P, s.N, s.M, s.I, s.key, s.pal, s.pk = [], [], [], [], {}, [], {}
    def mat(s, col, rough, metal=0, lack=0, klar=0, licht=0, alpha=1):
        k = (*[int(c) for c in col], round(rough * 255), round(metal * 255), round(lack * 255), round(klar * 255), licht, round(alpha * 255))
        if k not in s.pk: s.pk[k] = len(s.pal); s.pal.append(k)
        return s.pk[k]
    def v(s, p, n, m):
        k = (round(p[0], 3), round(p[1], 3), round(p[2], 3), round(n[0], 2), round(n[1], 2), round(n[2], 2), m)
        if k not in s.key: s.key[k] = len(s.P); s.P.append(tuple(map(float, p))); s.N.append(tuple(map(float, n))); s.M.append(m)
        return s.key[k]
    def tri(s, a, b, c):
        if a != b and b != c and a != c: s.I.append((a, b, c))
    def quad(s, a, b, c, d): s.tri(a, b, c); s.tri(a, c, d)
    def grid(s, G, m, zu=False):
        """Raster von Punkten [i][j] mit geglätteten Normalen; Umlaufsinn außen"""
        G = np.array(G, float); du = np.gradient(G, axis=0); dv = np.gradient(G, axis=1)
        if zu: dv[:, 0] = dv[:, -1] = (G[:, 1] - G[:, -2]) / 2
        n = np.cross(du, dv); l = np.linalg.norm(n, axis=2, keepdims=True); n = n / np.where(l < 1e-9, 1, l); I = [[s.v(G[i, j], n[i, j], m) for j in range(G.shape[1])] for i in range(G.shape[0])]
        for i in range(len(I) - 1):
            for j in range(len(I[0]) - 1): s.quad(I[i][j], I[i + 1][j], I[i + 1][j + 1], I[i][j + 1])
    def rbox(s, c, size, r, m, R=None, nu=8, nv=12):
        """abgerundeter Quader; R 3x3 Drehung"""
        h = np.array(size, float) / 2; r = min(r, *(h * .98)); R = np.eye(3) if R is None else R; I = []
        for i in range(nu + 1):
            a = -PI / 2 + PI * i / nu; row = []
            for j in range(nv + 1):
                b = 2 * PI * (j + .5) / nv; n = np.array([math.cos(a) * math.cos(b), math.cos(a) * math.sin(b), math.sin(a)]); sg = np.where(n >= 0, 1, -1); sg[2] = 1 if i > nu / 2 or i == nu / 2 and 0 else -1 if i < nu / 2 else 1; p = n * r + np.array([1 if math.cos(b) >= 0 else -1, 1 if math.sin(b) >= 0 else -1, sg[2]]) * (h - r); row.append(s.v(np.array(c) + R @ p, R @ n, m))
            I.append(row)
        for i in range(nu):
            for j in range(nv): s.quad(I[i][j], I[i][j + 1], I[i + 1][j + 1], I[i + 1][j])
        for row, w in ((I[0], 1), (I[-1], 0)):
            q = [row[j] for j in range(nv)]
            for j in range(1, nv - 1): s.tri(q[0], q[j + 1], q[j]) if w else s.tri(q[0], q[j], q[j + 1])
    def rohr(s, pts, r, m, k=8):
        pts = [np.array(p, float) for p in pts]; G = []
        for i, p in enumerate(pts):
            t = pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]; t /= np.linalg.norm(t); a = np.cross(t, [0, 0, 1] if abs(t[2]) < .9 else [1, 0, 0]); a /= np.linalg.norm(a); b = np.cross(t, a); G.append([p + r * (a * math.cos(2 * PI * j / k) + b * math.sin(2 * PI * j / k)) for j in range(k, -1, -1)])
        s.grid(G, m, True)
    def dreh(s, prof, m, c=(0, 0, 0), ax=1, seg=48, vz=1):
        """Drehkörper um die Achse ax durch c; prof: (Achslage, Radius) in Umlaufrichtung. m Zahl oder je Abschnitt"""
        prof = [np.array(p, float) for p in prof]; o = [(ax + 1) % 3, (ax + 2) % 3]; pt = lambda p, a: [c[k] + (p[0] if k == ax else p[1] * (math.cos(a) if k == o[0] else math.sin(a))) for k in range(3)]
        for i in range(len(prof) - 1):
            A, B = prof[i], prof[i + 1]; d = B - A; L = math.hypot(*d)
            if L < 1e-6: continue
            mm = m[i] if isinstance(m, (list, tuple)) else m
            def nr(k):  # über flache Knicke glätten
                e = d / L; n = np.array([-e[1], e[0]]) * vz; o_ = i + k
                if 0 <= o_ < len(prof) - 1 and (not isinstance(m, (list, tuple)) or m[o_] == mm):
                    f = prof[o_ + 1] - prof[o_]; q = math.hypot(*f)
                    if q > 1e-6 and np.dot(f / q, e) > .8: n = n + np.array([-f[1], f[0]]) / q * vz; n /= math.hypot(*n)
                return n
            na, nb = nr(-1), nr(1); vec = lambda n, a: [(n[0] if k == ax else n[1] * (math.cos(a) if k == o[0] else math.sin(a))) for k in range(3)]
            for j in range(seg):
                a, b = 2 * PI * j / seg, 2 * PI * (j + 1) / seg; q = (s.v(pt(A, a), vec(na, a), mm), s.v(pt(B, a), vec(nb, a), mm), s.v(pt(B, b), vec(nb, b), mm), s.v(pt(A, b), vec(na, b), mm)); q = q if vz < 0 else q[::-1]; s.quad(*q)
    def tief(s):
        """Umlaufsinn an die Normalen angleichen"""
        P, N, I = np.array(s.P), np.array(s.N), np.array(s.I); g = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); f = (g * (N[I].sum(1))).sum(1) < 0; I[f] = I[f][:, ::-1]; ok = np.linalg.norm(g, axis=1) > 1e-7; s.I = [tuple(t) for t in I[ok]]

def drei(poly):
    """Vieleck mit Löchern in Dreiecke zerlegen"""
    out = []
    for g in (poly.geoms if hasattr(poly, 'geoms') else [poly]):
        if g.geom_type != 'Polygon' or g.area < 1e-7: continue
        R = [np.array(g.exterior.coords)[:-1], *[np.array(q.coords)[:-1] for q in g.interiors]]; V = np.vstack(R); e = np.cumsum([len(r) for r in R]).astype(np.uint32); t = ec.triangulate_float64(V, e).reshape(-1, 3); out.append((V, t))
    return out

# ---------- Hülle ----------
def huelle(n, c, NX, NS, ND, NQ):
    """Raster aus Dachteil (Haube bis Heckkante, Reihen folgen dem Grundriss) und Mantel (Spalten rings um das Auto). Netzlinien liegen auf den Pressfalzen und den Kanten der Stoßfänger.
    NX Reihen längs, NS Teilungen je Höhenfeld (Faktor), ND Teilungen quer (halbe Breite). Liefert Punkte, Normalen (scharf, geglättet), Dreiecke, Marken je Punkt (X, uv vorn, u hinten, x der Draufsicht), Kennung je Dreieck (1 Dachteil)"""
    f = formen.FORM[n]; W, belt, top = body.geo(c); L, B, bx, era = c['L'], c['B'] / 2, c['box'], c['era']; fo, wb, wh = c['fo'], c['wb'], c['wh']; ra = wh + .36; alt = era == 80; hx = c['hood']; xf, xr = f['xf'], f['xr']; zf, zr = c['top'][0][1], c['top'][-1][1]; H0 = 2.0
    ell = lambda q, l, p: l * (1 - (1 - min(1, max(0, q)) ** p) ** (1 / p)); wd = lambda X: 1 - sm(X / 3.6)
    sF = lambda q: (lambda X: X + xf * (wd(X) - 1))(ell(q, f['lf'], f['pf'])); sR = lambda q: (lambda X: X + xr * (wd(X) - 1))(ell(q, f['lr'], f['pr'])); FF = min(1.35 * f['lf'] + 1, hx - xf - .1); FR = 1.35 * f['lr'] + 1.5
    prof = dict(golf2=(0, 0, -.02, 0, .02, .02, .13, .0, 0), w124=(.12, .12, .12, .16, .18, -.02, .1, -.02, 0), golf3=(.06, .06, -.1, .02, .06, .06, .17, -.01, 0)).get(n, (.14, .14, -.13, .02, .08, .08, .27, -.02, 0)); prof = [*prof[:6], f['fa'] * 1.5, *prof[7:]]
    teil = [max(1, round(k * NS)) for k in (2, 1, 3, 4, 1, 6, 2, 4)]; tf = 1 - .02 - .05 * (1 - bx) - .01; hn = f['hn']
    def kn(P):  # neun Netzhöhen am Bug oder Heck: Knicke des Längsprofils
        z = [q[0] for q in P[1:]]
        while len(z) > 7: i = min(range(len(z) - 1), key=lambda i: z[i + 1] - z[i]); z.pop(i)
        while len(z) < 7: k = [H0, *z, z[-1] + .9]; i = max(range(len(k) - 1), key=lambda i: k[i + 1] - k[i]); z = sorted([*z, (k[i] + k[i + 1]) / 2])
        return z
    KN = kn(f['nf']), kn(f['nr'])
    def seite(x, zs):
        (xa, za, xb, zb_) = c['fl']; z = min(za + (zb_ - za) * (x - xa) / (xb - xa), belt(x) - .5); return [3.0, 3.22, 3.75 + .035 * (x - fo) if not alt else 4.4, 5.42 if n == 'w124' else 5.6, 5.52 if n == 'w124' else 5.74, z, z + .13]
    def spalte(X, q, hinten, zs, xk):
        """Punkte einer Spalte von unten bis unter die Kante. X Abstand vom Ende ohne Rückstand, q Anteil der halben Breite"""
        P = f['nr'] if hinten else f['nf']; ue = wb + fo if hinten else fo; xg = L - X if hinten else X; vorn = (L - (fo + wb)) if hinten else fo; b = sm((X - (vorn - ra + .4)) / (2 * ra - .8)); S_ = seite(xg, zs); K_ = KN[1 if hinten else 0]; lo = H0 + (f['zu'][1 if hinten else 0] - H0) * (1 - sm(X / (vorn - ra))); zk = [lo, *[K_[i] * (1 - b) + S_[i] * b for i in range(7)], zs]
        for k in range(7, 0, -1): zk[k] = min(zk[k], zk[k + 1] - .02)
        for k in range(1, 9): zk[k] = max(zk[k], zk[k - 1] + .001)
        tab = [*P, (max(zs, P[-1][0] + .05), xk)]; rueck = (lambda z: float(np.interp(z, [a for a, _ in tab], [b_ for _, b_ in tab]))) if era in (80, 90) else lambda z: body.cr(tab, z)
        nu = rueck(5.9); w = W(xg); g = wd(X); row = []
        for k in range(8):
            for m in range(teil[k]):
                h = m / teil[k]; z = zk[k] + (zk[k + 1] - zk[k]) * h; t = (z - lo) / (zs - lo); d = prof[k] + (prof[k + 1] - prof[k]) * h + math.sin(PI * h) * (-.05 if k == 5 and not alt else .03 if k in (3, 5) else 0); v = rueck(z); lat = .3 * max(-.55, min(1.2, nu - v)) if v < nu or z < 4 else 0
                y = w * q * (1 - .045 * (1 - t) ** 2 - (.02 + .05 * (1 - bx)) * t ** 3.5) + d * b + lat * (1 - b) * (1 - g) * q; x = X + v * g; row.append((L - x if hinten else x, y, z))
        return row
    def rand(l, p):  # gleichmäßige Teilung entlang des Grundrisses, dichter in der Krümmung
        q = np.concatenate([np.linspace(1, .9, 400) ** 1, np.linspace(.9, 0, 400)[1:]]); q[:400] = 1 - (np.linspace(0, 1, 400) ** 2.5) * .1; x = np.array([ell(v, l, p) for v in q]); y = q * B; dx, dy = np.diff(x), np.diff(y); w_ = np.unwrap(np.arctan2(dy, dx)); g = np.hypot(dx, dy) + 2.5 * np.abs(np.gradient(w_)); s_ = np.concatenate([[0], np.cumsum(g)]); return np.interp(np.linspace(0, s_[-1], ND + 1), s_, q)
    QF, QR = rand(f['lf'], f['pf']), rand(f['lr'], f['pr']); q2t = lambda q: math.acos(min(1, max(0, q) ** (hn / 2))) * 2 / PI; TF, TR_ = [q2t(q) for q in QF], [q2t(q) for q in QR]
    V, A, KL = [], [], []; n1 = round(ND * .6); Q0 = []; tab = np.linspace(0, 8, 1601); tF = tab + xf * np.array([wd(X) for X in tab]); tR = tab + xr * np.array([wd(X) for X in tab]); HM = max(z for _, z in c['top'])
    def Yb(x):  # halbe Breite an der Gürtellinie, zum Heck hin nach dem Grundriss gerundet
        d = L - x; X = float(np.interp(d, tR, tab)) if d < 7.9 else d; return W(x) * tf * (1 if X >= f['lr'] else (1 - (1 - max(0, X) / f['lr']) ** f['pr']) ** (1 / f['pr']))
    def neig(x, z):  # Einzug der Seitenscheiben mit der Höhe
        h = max(0, min(1, (z - belt(x)) / (HM - c['hi'] + .06 - belt(x)))); wr = c['wr'][0] + (c['wr'][1] - c['wr'][0]) * sm((x - c['ws'][1]) / (c['rw'][0] - c['ws'][1])); return .12 * min(1, h * 8) + (W(x) * tf - .12 - wr) * h ** 1.08
    def reihe(i):
        u = i / NX; xc = xf + (L - xr - xf) * ((.5 - .5 * math.cos(PI * u)) * .62 + u * .38); fF, fR = max(0, 1 - (xc - xf) / FF), max(0, 1 - (L - xr - xc) / FR); bog = body.bogen(c, xc); x0 = xc + sF(1) * fF - sR(1) * fR + bog; w = W(x0); y0 = w * tf; zc = top(xc); gh = sm((zc - belt(xc) - .03) / (.8 if xc < L / 2 else .5)) * sm((xc - hx + 1.4) / 2.8);  # weich vom Haubenquerschnitt zur Kabine
        wr, dk, _ = body.kante(c, xc); dk = min(dk, .46); nd = 5.5; xe = xc; ze = zc - dk; xe = xc + bog  # bog: Pfeilung der Frontscheibe im Grundriss, ihre Oberkante bleibt gerade
        for _ in range(12 if fR else 1): yk = max(.5, Yb(xe) - neig(xe, ze)); yk = min(yk, .74 * w + .12 * w * math.tanh(max(0, yk / w - .74) / .12)) if fR else yk; xe = (xe + xc - sR(min(1, yk / w)) * fR) / 2 if fR else xc + bog
        ye = f['hy'] + (w * (.62 if not alt else .8) - f['hy']) * sm((xc - xf) / (hx - xf)); ye = min(ye, .92 * y0); wt = 1 - sm(gh / .5); tk = lambda y_: q2t(y_ / y0); tA, tB = (n1 / ND) * (1 - wt) + tk(ye) * wt, ((n1 + 1) / ND) * (1 - wt) + tk(ye - .16) * wt; ba, bh = sm(1 - i / (NX * .06)), sm(1 - (NX - i) / (NX * .06))
        for j in range(ND + 1):
            t = tA * j / n1 if j <= n1 else tB + (1 - tB) * (j - n1 - 1) / (ND - n1 - 1); t = t * (1 - ba - bh) + TF[j] * ba + TR_[j] * bh; a = t * PI / 2; q = 0 if j == ND else max(0, math.cos(a)) ** (2 / hn); x = xc + sF(q) * fF - sR(q) * fR + bog * q * q; zt = top(x - (x - xc) * sm((xc - hx + 2.5) / 2.5)) if xc < hx else zc; zt -= f.get('hr', 0) * (1 - (1 - max(0, 1 - (xc - xf) / 1.7) ** 2.2) ** (1 / 2.2)) * (1 - sm((q - .7) / .26)) if xc < xf + 1.7 else 0; zs = min(belt(x if xc < L / 2 else x0), zt - .12 - .2 * (1 - bx) - .3 * (1 - bx) * sm(1 - (xc - xf) / 9)); yh = y0 * q; ka = max(sm(1 - (xc - xf) / 3.5), sm(1 - (L - xr - xc) / 2.5)); zh = zs + (zt - zs) * (max(0, math.sin(a)) ** (2 / hn) * (1 - ka) + (1 - q ** 3.2) * ka)
            if t < .5: p = t / .5; zg = zs + max(.02, ze - zs) * p; xg = x0 + (xe - x0) * p; yg = Yb(xg) - neig(xg, zg) - max(0, Yb(xe) - neig(xe, ze) - yk) * p ** 2 if j else y0
            else: p = (t - .5) / .5 * PI / 2; v_ = (t - .5) / .5; k_ = 0 if j == ND else max(0, math.cos(p)) ** (.36 + .64 * v_); yg = yk * k_; zg = ze + dk * (.78 * (1 - k_ ** nd) ** (1 / nd) + .22 * (1 - k_ * k_)); xg = xc - sR(min(1, yg / w)) * fR + bog * k_ * k_
            if xc > L / 2:  # Heck: Säulenkante läuft ohne Sprung in die Klappe aus
                zd = zs + (zt - zs) * (1 - min(1, yg / y0) ** hn) ** (1 / hn); x, y, z = [a_ * bh + b_ * (1 - bh) for a_, b_ in ((x, xg), (yh, yg), (zh, zd * (1 - gh) + zg * gh))]
            else: x = x * (1 - gh) + xg * gh; y = yh * (1 - gh) + yg * gh; z = zh * (1 - gh) + zg * gh
            o = min(1, (1 - ba) * (1 - bh))
            if xc < hx and gh < .5: z += f['hk'] * 1.5 * sm((ye + .02 - y) / .17) * sm((xc - xf - (.1 if n == 'w124' else .3)) / 2.2) * (1 - gh) * sm((hx + .2 - xc) / 1.2)
            elif gh > .5 and xc > c['ws'][1] and xc < c['rw'][0] and era != 80: z -= .05 * sm((wr * .5 - y) / .2) * sm((xc - c['ws'][1] - 1) / 1.5) * sm((c['rw'][0] - 1 - xc) / 1.5)
            V.append([x, 0 if j == ND else max(0, y), z]); A.append([0, 0, 0, x if xc < L / 2 else xc, min(.5 - t, (gh - (.5 if xc < L / 2 else .03)) * 2)]); KL.append((.93, (1 - sm((x - c['fe'][0] + 2.5) / 3)) * sm((.5 - t) / .12) * sm((gh - .2) / .5)) if t < .5 and gh > .2 and 0 < i < NX and x < c['fe'][0] + .5 else None); Q0.append(q)
    for i in range(NX + 1): reihe(i)
    m = ND + 1; NR = sum(teil); uq = lambda q: B * min(1, q / .975)
    def mark(k, X, q, hinten): xg = L - X if hinten else X; A[k][:3] = [xg, xg + uq(q), L - xg + uq(q)]
    def saeule(k, X, q, hinten):
        xk = xr if hinten else xf; P_ = spalte(X, q, hinten, V[k][2], xk); I_ = []; mark(k, X, q, hinten)
        for p in P_: V.append(list(p)); A.append([0, 0, 0, V[k][0], 0]); KL.append(None); I_.append(len(V) - 1); mark(I_[-1], X, q, hinten)
        return [*I_, k]
    G = []
    for i in range(NX + 1):
        x = V[i * m][0]; hinten = x > L / 2; d = L - x if hinten else x; X = float(np.interp(d, tR if hinten else tF, tab)) if d < 7.9 else d; G.append(saeule(i * m, X, 1, hinten))
    CF = [G[0], *[saeule(j, ell(Q0[j], f['lf'], f['pf']), Q0[j], False) for j in range(1, m)]]; CR_ = [G[-1], *[saeule(NX * m + j, ell(Q0[NX * m + j], f['lr'], f['pr']), Q0[NX * m + j], True) for j in range(1, m)]]
    P3 = np.array(V, float); mitte = np.array([L / 2, 0, 6.5]); T, D, T2 = [], [], []
    for g, dach in ((G, 0), (CF, 0), (CR_, 0), ([[i * m + j for j in range(m)] for i in range(NX + 1)], 1)):
        t = []
        for i in range(len(g) - 1):
            for j in range(len(g[0]) - 1): a, b, cc, d = g[i][j], g[i][j + 1], g[i + 1][j + 1], g[i + 1][j]; t += [(a, b, cc), (a, cc, d), (a, b, d), (b, cc, d)]
        t = np.array(t); no = np.cross(P3[t[:, 1]] - P3[t[:, 0]], P3[t[:, 2]] - P3[t[:, 0]]); t = t[:, ::-1] if (no * (P3[t].mean(1) - mitte)).sum() < 0 else t; k4 = np.arange(len(t)) % 4; T2.append(t[k4 > 1]); t = t[k4 < 2]; T.append(t); D += [dach] * len(t)  # T2: zweite Diagonale, nur für gleichmäßige Normalen
    T = np.vstack(T); T2 = np.vstack(T2); D = np.array(D); k = len(P3); A = np.array(A, float); V = np.vstack([P3, P3 * [1, -1, 1]]); A = np.vstack([A, A]); KL = KL + KL; T = np.vstack([T, T[:, ::-1] + k]); T2 = np.vstack([T2, T2[:, ::-1] + k]); D = np.concatenate([D, D])
    _, ix, inv = np.unique(np.round(V, 4), axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1); KL = [KL[i] for i in ix]; V = V[ix]; A = A[ix]; T = inv[T]; T2 = inv[T2]
    g = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); ok = (np.linalg.norm(g, axis=1) > 1e-7) & (T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2]); T, g, D = T[ok], g[ok], D[ok]
    N = np.zeros_like(V); g2 = np.cross(V[T2[:, 1]] - V[T2[:, 0]], V[T2[:, 2]] - V[T2[:, 0]]); [(np.add.at(N, T[:, k], g), np.add.at(N, T2[:, k], g2)) for k in range(3)]; N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
    Z = N.copy(); ed = np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); ed = np.vstack([ed, ed[:, ::-1]])
    for _ in range(max(1, NX // 26)): Q = Z.copy(); np.add.at(Q, ed[:, 0], Z[ed[:, 1]] * .5); Z = Q / np.maximum(np.linalg.norm(Q, axis=1, keepdims=True), 1e-9)
    for i_, q in enumerate(KL):
        if q is not None: q, g_ = q; v_ = np.array((0, q * (1 if V[i_][1] >= 0 else -1), math.sqrt(1 - q * q))) * g_ + Z[i_] * (1 - g_); Z[i_] = v_ / np.linalg.norm(v_)
    return V, np.hstack([N, Z, A]), T, D

def abb(n, e):
    """Die Leuchten und Öffnungen sind auf dem Grundriss vermessen, der beim Vermessen galt (la, pa bzw. lb, pb). Liefert die Umrechnung der Abwicklung auf den heutigen Grundriss: gleiche halbe Breite bleibt gleich"""
    f = formen.FORM[n]; B = body.C[n]['B'] / 2; l0, p0 = (f.get('la', f['lf']), f.get('pa', f['pf'])) if e == 'f' else (f.get('lb', f['lr']), f.get('pb', f['pr'])); l1, p1 = (f['lf'], f['pf']) if e == 'f' else (f['lr'], f['pr'])
    q = np.linspace(0, .94, 60); X = lambda l, p: l * (1 - (1 - q ** p) ** (1 / p)); u0 = X(l0, p0) + B * np.minimum(1, q / .975); u1 = X(l1, p1) + B * np.minimum(1, q / .975); e_ = B + max(l0, l1) + 1.5; return (lambda u: np.sign(u) * np.interp(np.abs(u), [*u0, e_, 60], [*u1, e_, 60])) if (l0, p0) != (l1, p1) else (lambda u: u)
def umriss(n, g, e):
    f = abb(n, e); return shapely.transform(shapely.segmentize(g, .6), lambda P: np.stack([f(P[:, 0]), P[:, 1]], 1)).buffer(0)
def klar(n, art):
    if not (art and art[0] == 'klar'): return art
    f = abb(n, 'f'); return ('klar', [(float(f(u)), v, r, k) for u, v, r, k in art[1]], art[2])

def teile(tris, f):
    """Dreiecke (je 3 Punkte mit Lage+Normale) an der Nulllinie von f trennen -> (f>0, f<=0)"""
    A, B = [], []
    for t in tris:
        w = [f(p) for p in t]; k = sum(x > 0 for x in w)
        if k == 3: A.append(t); continue
        if k == 0: B.append(t); continue
        o = [i for i in range(3) if (w[i] > 0) == (k == 1)][0]; a, b, c = t[o], t[(o + 1) % 3], t[(o + 2) % 3]; wa, wb, wc = w[o], w[(o + 1) % 3], w[(o + 2) % 3]; p = a + (b - a) * (wa / (wa - wb)); q = a + (c - a) * (wa / (wa - wc)); e, z = (A, B) if k == 1 else (B, A); e.append(np.array([a, p, q])); z.append(np.array([p, b, c])); z.append(np.array([p, c, q]))
    return A, B

GLAS = body.GL
LACK = lambda era: (.62, 0) if era in (80, 90) else (.52, .12)  # Rauheit, Metall der Farbschicht; der Glanz kommt nur vom Klarlack
def farbe(nz, col, r, paint, era, hd):
    """Zeichenfarbe -> Material, Tiefe"""
    ro, me, h = r[0] / 255, r[1] / 255, r[2]
    if col == paint and r == (70, 60, 128): return nz.mat(col, *LACK(era), 1, 1), 0, 'lack'
    if col == paint: return nz.mat(col, *LACK(era), 1, 1), 0, 'lack'
    d = .16 if h <= 20 else .42 if h <= 90 else .1 if h in (150, 160) else 0
    return nz.mat(col, max(ro, .06), me, 0, .6 if ro < .1 else 0), d if hd else 0, 'fest'

def zusatz(n, c, k, paint, stufe):
    """Details über die Zeichnungen in body.py hinaus. Liefert Einträge wie Rec.q"""
    W, belt, top = body.geo(c); L, B, era, fo, wb, wh = c['L'], c['B'] / 2, c['era'], c['fo'], c['wb'], c['wh']; t = Rec(20, 20, 0, 0, paint); alt = era in (80, 90); d0, d1, d2 = c['doors']; F = lambda pts, w=.055: t.line(pts, w); BK, bkr = body.BK, body.bkr; ma = ((70, 60, 128),)
    if k == 's':
        for dx in (d1 - 1.5, d2 - 1.7): z = belt(dx) - .93; t.ell(dx, z - .04, .78, .32, paint, *ma, art='mulde')
        if n == 'golf2': t.poly([(fo + wb + wh + .5, 2), (L + .5, 2), (L + .5, 3.72), (fo + wb + wh + .5, 3.72)], BK, bkr)
        F([(d0 - .1, 2.9), (d2 + (0 if n != 'golf2' else -.2), 2.9)])
        if not alt: t.rr(fo + wh + .9, 7.0, .55, .17, .05, (216, 110, 14), (14, 0, 132)); F([(fo + wb + wh + .7, 5.68), (L + .4, 5.68)]); t.poly([(d0 + .4, 2.3), (d2 - .2, 2.3), (d2 - .3, 2.86), (d0 + .5, 2.86)], BK, bkr)
    elif k == 't':
        for s in (-1, 1): F([(x, s * body.kante(c, x)[0] * .82) for x in np.linspace(c['ws'][1] + 2.6, c['rw'][0] - 1.2, 9)], .07)
        if not alt: t.rr(c['hood'] - .75, -5.8, .3, 11.6, .1, BK, bkr)
        if c['st'] in ('hatch', 'wagon'): ek = body.kante(c, c['rw'][0])[0] * .97; F([(c['rw'][0] - .42, -ek), (c['rw'][0] - .5, 0), (c['rw'][0] - .42, ek)], .06)
        else: F([(c['rw'][1] + .5, -B * .82), (c['rw'][1] + .5, B * .82)]); [F([(c['rw'][1] + .5, s * B * .82), (L - 1.2, s * B * .78)]) for s in (-1, 1)]
    return t.q

def bau(n, stufe):
    """stufe 0 HD, 1 mittel, 2 fern"""
    c = body.C[n]; hd = stufe == 0; W, belt, top = body.geo(c); L, B, era, fo, wb, wh = c['L'], c['B'] / 2, c['era'], c['fo'], c['wb'], c['wh']; paint = tuple(int(c['col'][i:i + 2], 16) for i in (1, 3, 5)); O, Gl = Netz(), Netz()
    V, N, T, DA = huelle(n, c, *[(190, 1.6, 46, 44), (40, .5, 12, 12), (16, .1, 6, 4)][stufe]); ra = wh + .36; VN = np.hstack([V, N]); tris = [VN[t] for t in T]
    ob = [t for t, d in zip(tris, DA) if d]; un = [t for t, d in zip(tris, DA) if not d]; S_, T_ = teile(ob, lambda p: p[13]); Fv, un = teile(un, lambda p: fo - p[9]); Fh, un = teile(un, lambda p: p[9] - fo - wb); S_ += un
    body.draw(n, c); kr = lambda x: Point(x, wh).buffer(ra, quad_segs=24 if hd else 8 if stufe == 1 else 4); loch = dict(s=unary_union([kr(fo), kr(fo + wb)]), f=kr(B + fo), b=kr(B + L - fo - wb)); REC[n + '_f'] = [(umriss(n, e[0], 'f'), *e[1:3], klar(n, e[3])) for e in formen.bug(n, Rec, hd)]; REC[n + '_b'] = [(umriss(n, e[0], 'r'), *e[1:]) for e in formen.heck(n, Rec)]
    if n == 'golf2': [REC[n + '_' + k].append((Point(x, wh).buffer(ra + .38, quad_segs=16), body.BK, body.bkr, None)) for k, x in (('f', B + fo), ('b', B + L - fo - wb))]
    REC[n + '_b'] += [(affinity.affine_transform(e[0], [-1, 0, 0, 1, B + L, 0]), *e[1:]) for e in REC[n + '_s'] if e[2] == (200, 0, 20) and e[0].bounds[0] > c['doors'][2] + 1 and 6.3 < e[0].bounds[1] and e[0].bounds[2] - e[0].bounds[0] < 2]  # Tankklappe
    pr = dict(s=(S_, lambda p: (p[0], p[2])), t=(T_, lambda p: (p[12], p[1])), f=(Fv, lambda p: (p[10], p[2])), b=(Fh, lambda p: (p[11], p[2]))); such = {}; kanten = {}; lampen = []
    lz = lambda col, r: col[0] > 100 and r[0] <= 18 and r[1] in (0,) and r[2] in (128, 132) and col != (236, 236, 230)
    for k, (TR, uv) in pr.items():
        q = [*REC[n + '_' + k], *(zusatz(n, c, k, paint, stufe) if k in 'st' else ())]; U = np.array([[uv(p) for p in t] for t in TR]); such[k] = [TR, U, None]
        if k in loch: q = [*q, (loch[k], None, None, 'loch')]
        if k == 's': fu = [i for i, e in enumerate(q) if e[2] == (200, 0, 20) and e[1] == (6, 6, 7)]; q = [e for i, e in enumerate(q) if len(fu) < 4 or i != fu[3]]  # Haubenfuge nur einmal, von oben
        if stufe: q = [e for e in q if e[3] == 'loch' or e[0].area > (.05 if stufe == 1 else 1.3) and not (e[2][2] == 20 and stufe == 2)]
        if stufe == 2: q = [(e[0].simplify(.22), *e[1:]) for e in q]
        elif stufe == 1: q = [(e[0].simplify(.05), *e[1:]) for e in q]
        # von oben nach unten disjunkt machen
        reg, oben = [], None
        for g, col, r, art in reversed(q):
            h = g if oben is None else g.difference(oben)
            if h.area > 1e-4: reg.append((h, col, r, art))
            oben = g if oben is None else oben.union(g)
        reg.append((None, paint, (70, 60, 128), None)); gs = shapely.polygons(U); tr = shapely.STRtree(gs); frei = [None] * len(TR); offen = np.ones(len(TR), bool)
        def setze(ps, mats, kind, d, i_reg, wand):
            """ein Dreieck ablegen; ps: 3 x (Lage, Normale)"""
            if kind == 'glas': ms = [(Gl, mats, .012)]
            elif kind == 'linse': ms = [(Gl, mats[0], .04), (O, mats[1], d)]
            else: ms = [(O, mats, d)]
            for nz, m, dd in ms: nz.tri(*[nz.v(p[:3] - p[3:6] * dd, p[3:6], m) for p in ps])
            if hd:
                K_ = [tuple(np.round(p[:3], 3)) for p in ps]; dd = ms[-1][2]
                for a, b in ((0, 1), (1, 2), (2, 0)):
                    if K_[a] != K_[b]: kanten.setdefault(tuple(sorted((K_[a], K_[b]))), []).append((dd, wand, ps[a], ps[b], ps[3 - a - b][:3]))
        for i_reg, (g, col, r, art) in enumerate(reg):
            if art == 'loch': kind, mm, d = 'loch', None, 0
            elif art == 'mulde': kind, mm, d = 'lack', O.mat(paint, *LACK(era), 1, 1), (.2 if hd else 0)
            elif col == GLAS:
                hinten = k == 's' and False; a = .52 if era in (80, 90) else .6; kind, mm, d = ('glas', Gl.mat((16, 24, 24), .04, 0, 0, 1, 0, a + (.12 if hinten else 0)), .012) if hd else ('fest', O.mat((12, 16, 19), .06, 0, 0, 1), 0)
            elif art and art[0] == 'd': kind, mm, d = ('lack' if col == paint else 'fest'), (O.mat(col, *LACK(era), 1, 1) if col == paint else farbe(O, col, r, paint, era, False)[0]), art[1] if hd else 0
            elif art and art[0] == 'led': kind, mm, d = 'fest', O.mat(col, .12, 0, 0, 1, 2), (.04 if hd else 0)
            elif art and art[0] == 'klar':
                kind, mm, d = ('linse', (Gl.mat((225, 235, 240), .03, 0, 0, 1, 0, .14), O.mat((168, 173, 179) if art[2] else (52, 55, 60), .3, .85 if art[2] else .5)), .42) if hd else ('fest', O.mat(col, .12, .5, 0, 1, 2), 0)
                if hd and k == 'f': lampen.append((g, art, 'klar'))
            elif lz(col, r):
                li = 1 if col[0] > col[1] * 2.2 and col[1] < 60 else 3 if col[1] < 170 else 4
                if hd: kind, mm, d = 'linse', (Gl.mat(col, .04, 0, 0, 1, li, .72), O.mat([min(255, v * 1.15 + 18) for v in col], .28, .55, 0, 0, li)), .5; lampen.append((g, ('heck', 1, era), k, li))
                else: kind, (mm, d) = 'fest', (O.mat(col, .1, 0, 0, 1, li), 0)
            else: mm, d, kind = farbe(O, col, r, paint, era, hd)
            wand = O.mat((9, 9, 10), .8) if kind != 'lack' else O.mat([v * .72 for v in paint], .5, .1, 1)
            if g is None: cand = np.nonzero(offen)[0]; innen = {i for i in cand if frei[i] is None}
            else: shapely.prepare(g); cand = [i for i in tr.query(g, predicate='intersects') if offen[i]]; ci = np.array(cand, int); innen = set(ci[shapely.contains_properly(g, gs[ci])]) if len(ci) else set()
            for i in cand:
                t = TR[i]
                if i in innen and frei[i] is None:
                    offen[i] = False
                    if kind != 'loch': setze(t, mm, kind, d, i_reg, wand)
                    continue
                re = frei[i] if frei[i] is not None else gs[i]; pc = re if g is None else re.intersection(g)
                if pc.area < 1e-6: continue
                frei[i] = re.difference(g) if g is not None else Polygon()
                if frei[i].area < 1e-6: offen[i] = False
                if kind == 'loch': continue
                a, b, cc = U[i]; D = np.array([b - a, cc - a]).T
                if abs(np.linalg.det(D)) < 1e-9: continue
                Di = np.linalg.inv(D)
                for Q, J in drei(pc):
                    w = (Di @ (Q - a).T).T; X = t[0] + w[:, :1] * (t[1] - t[0]) + w[:, 1:] * (t[2] - t[0]); X[:, 3:6] /= np.maximum(np.linalg.norm(X[:, 3:6], axis=1, keepdims=True), 1e-9)
                    for j in J:
                        z = X[j]; gn = np.cross(z[1, :3] - z[0, :3], z[2, :3] - z[0, :3])
                        if np.linalg.norm(gn) < 1e-8: continue
                        setze(z if gn @ z[0, 3:6] > 0 else z[::-1], mm, kind, d, i_reg, wand)
    black = O.mat((10, 10, 11), .85); dunkel = O.mat((20, 21, 23), .7); chrom = O.mat((208, 211, 214), .12, 1); alu = O.mat((190, 193, 196), .28, .95); lack = O.mat(paint, *LACK(era), 1, 1); stoff = O.mat((46, 47, 51), .92); leder = O.mat((26, 27, 29), .6)
    def wo(k, u, v):
        """Punkt und Normale der Hülle an einer Stelle der Zeichnung (Seite mit y > 0)"""
        if k == 's' and v < belt(u) - .4 and not fo < u < fo + wb: k, u = ('f', B + u) if u <= fo else ('b', B + L - u)
        TR, U, tr = such[k]
        if tr is None: tr = such[k][2] = shapely.STRtree(shapely.polygons(U))
        for i in tr.query(Point(u, v).buffer(1e-3)):
            a, b, cc = U[i]; D = np.array([b - a, cc - a]).T
            if abs(np.linalg.det(D)) < 1e-9: continue
            w = np.linalg.solve(D, np.array([u, v]) - a)
            if min(w[0], w[1], 1 - w.sum()) > -2e-2 and (k == 't' or TR[i].mean(0)[1] > 0): X = TR[i][0] + w[0] * (TR[i][1] - TR[i][0]) + w[1] * (TR[i][2] - TR[i][0]); return X[:3], X[3:6] / np.linalg.norm(X[3:6])
        return None
    if hd:
        for (ka, kb), e in kanten.items():
            if len(e) == 2 and abs(e[0][0] - e[1][0]) > .02:  # Wand zwischen zwei Tiefen
                lo, hi = sorted(e, key=lambda q: q[0]); a, b = lo[2], lo[3]; d0, d1 = lo[0], hi[0]; P_ = [a[:3] - a[3:6] * d0, b[:3] - b[3:6] * d0, b[:3] - b[3:6] * d1, a[:3] - a[3:6] * d1]; nn = np.cross(P_[1] - P_[0], P_[2] - P_[0]); l = np.linalg.norm(nn)
                if l > 1e-9: nn = nn / l; nn = nn if nn @ (hi[4] - hi[2][:3]) > 0 else -nn; O.quad(*[O.v(p, nn, lo[1]) for p in P_])
            elif len(e) == 1:  # Radlauf: Kante umlegen, Radhaus schwarz
                a, b = e[0][2], e[0][3]; m_ = (a + b) / 2
                if min(abs(math.hypot(m_[0] - x, m_[2] - wh) - ra) for x in (fo, fo + wb)) < .05:
                    sg = np.sign(m_[1]); xw = min((fo, fo + wb), key=lambda x: abs(x - m_[0])); nn = np.array([xw - m_[0], 0, wh - m_[2]]); nn /= np.linalg.norm(nn); yi = sg * (B - 3.0)
                    for y0, y1, mm in ((0, .18, lack), (.18, None, black)): p0, p1 = a[:3].copy(), b[:3].copy(); q0, q1 = a[:3].copy(), b[:3].copy(); p0[1] -= sg * y0; p1[1] -= sg * y0; q0[1] = q0[1] - sg * y1 if y1 else yi; q1[1] = q1[1] - sg * y1 if y1 else yi; O.quad(*[O.v(p, nn, mm) for p in (p0, p1, q1, q0)])
        for xw in (fo, fo + wb):
            for Q, J in drei(Point(xw, wh).buffer(ra, quad_segs=12).intersection(sbox(xw - 9, 2.2, xw + 9, 20))):  # Innenwand des Radhauses, endet am Boden
                for s in (-1, 1): [O.tri(*[O.v((Q[j][0], s * (B - 3.0), Q[j][1]), (0, s, 0), black) for j in t]) for t in J]
    O.rbox((L / 2, 0, 2.5), (L * .88, B * 1.5, 1.2), .3, black, nu=4, nv=8)
    if stufe: O.rbox((fo + wb / 2, 0, 3.4), (wb - 2 * ra - .4, B * 1.86, 2.4), .3, black, nu=4, nv=8)
    # ---- Leuchten ----
    for g, art, k, *li in lampen:
        if art[0] == 'klar':
            for u, v, r, form in art[1]:
                h = wo('f', u, v)
                if h is None: continue
                ry, rz = r if isinstance(r, tuple) else (r, r); nn = h[1]; ax = np.array([-1, 0, 0]) * .55 + nn * .45; ax /= np.linalg.norm(ax); qy = np.cross([0, 0, 1], ax); qy /= np.linalg.norm(qy); qz = np.cross(ax, qy); glas = O.mat((190, 205, 215), .03, .1, 0, 1, 2); birne = O.mat((238, 240, 242), .1, 0, 0, 1, 2); spieg = O.mat((222, 226, 230), .09, 1); matt = O.mat((150, 155, 160), .3, .9)
                pr_ = {'proj': ([(-.2, 1.0), (-.12, 1.0), (-.12, .86), (-.24, .8)], [chrom, chrom, dunkel]), 'rund': ([(-.36, 1.0), (-.22, .98), (-.3, .8), (-.4, .45), (-.42, .2)], [chrom, spieg, spieg, spieg]), 'streu': ([(-.1, 1.0), (-.16, .93), (-.28, .72), (-.38, .4), (-.4, .2)], [spieg] * 4), 'recht': ([(-.06, 1.0), (-.14, .94), (-.3, .7), (-.38, .35), (-.4, .18)], [spieg] * 4)}[form]
                kern = {'proj': ([(-.24, .8), (-.12, .62), (-.05, .34), (-.02, 0)], glas), 'rund': ([(-.42, .2), (-.2, .15), (-.16, 0)], birne), 'streu': ([(-.4, .2), (-.24, .15), (-.2, 0)], birne), 'recht': ([(-.4, .18), (-.26, .12), (-.22, 0)], birne)}[form]
                for sd in (1, -1):
                    S3 = np.array([1, sd, 1]); K = 40; e_ = 2 if form != 'recht' else 5; pkt = lambda t_, k_, a: (h[0] + ax * t_ + qy * ry * k_ * np.sign(math.cos(a)) * abs(math.cos(a)) ** (2 / e_) + qz * rz * k_ * np.sign(math.sin(a)) * abs(math.sin(a)) ** (2 / e_)) * S3
                    for prf, mt in ((pr_[0], pr_[1]), (kern[0], [kern[1]] * 9)):
                        for i in range(len(prf) - 1):
                            (t0, k0), (t1, k1) = prf[i], prf[i + 1]
                            for j in range(K):
                                a0, a1 = 2 * PI * j / K, 2 * PI * (j + 1) / K; P_ = [pkt(t0, k0, a0), pkt(t1, k1, a0), pkt(t1, k1, a1), pkt(t0, k0, a1)]
                                def nr(a, dt=t1 - t0, dk=(k1 - k0) * (ry + rz) / 2): v_ = ax * abs(dk) + (qy * math.cos(a) + qz * math.sin(a)) * (dt if dk < 0 else -dt); return v_ * S3 / max(np.linalg.norm(v_), 1e-9)
                                n0, n1_ = nr(a0), nr(a1); I_ = [O.v(P_[0], n0, mt[i]), O.v(P_[1], n0, mt[i]), O.v(P_[2], n1_, mt[i]), O.v(P_[3], n1_, mt[i])]; O.quad(*I_)
                    if form in ('streu', 'recht'):  # Riffelung der Streuscheibe
                        for i in range(-3, 4):
                            yy = i / 3.6; zz = math.sqrt(max(0, 1 - yy * yy)) if form == 'streu' else .95; p0, p1 = [(h[0] + ax * -.045 + qy * ry * yy + qz * rz * zz * q_ * .95) for q_ in (-1, 1)]; O.quad(*[O.v(p * S3, ax * S3, matt) for p in (p0 - qy * .02, p0 + qy * .02, p1 + qy * .02, p1 - qy * .02)])
            continue
        for pg in [Polygon(q.exterior) for q in (g.geoms if hasattr(g, 'geoms') else [g]) if q.geom_type == 'Polygon']:
            if pg.area < .25: continue
            x0, y0, x1, y1 = pg.bounds; wd, ht = x1 - x0, y1 - y0
            if 0: pass
            else:  # Leuchtstreifen und Reflektoren hinter rotem Glas
                sc = pg.buffer(-min(wd, ht) * .27)
                if sc.is_empty or sc.area < .06: continue
                hell = O.mat({1: (255, 60, 40), 3: (255, 170, 60)}.get(li[0], (245, 245, 245)), .2, .1, 0, 0, li[0]); kl = k
                for Q, J in drei(sc):
                    X = [wo(kl, *q) for q in Q]
                    if any(x is None for x in X): continue
                    for sd in (1, -1):
                        for j in J: ps = [(X[i][0] * [1, sd, 1] - X[i][1] * [1, sd, 1] * .3, X[i][1] * [1, sd, 1]) for i in j]; O.tri(*[O.v(p, q, hell) for p, q in ps])
    if hd and n == 'w124':
        kuehl = O.mat((222, 225, 228), .14, .92); rippe = O.mat((226, 229, 232), .3, .55); lam = O.mat((128, 132, 137), .4, .5); f_ = abb(n, 'f'); half = [(0, 5.6), (3.2, 5.6), (3.46, 6.6), (3.78, 7.86), (0, 7.98)]; um = Polygon([*half, *[(-x, z) for x, z in half[::-1]]]).buffer(0); NU = 160
        def huellpunkt(u, z): h = wo('f', max(.02, abs(float(f_(u)))), min(z, 7.96)); sg = -1 if u < 0 else 1; return None if h is None else (h[0] * [1, sg, 1] + np.array([0, 0, max(0, z - 7.96)]), h[1] * [1, sg, 1])
        ringe = []
        for rand, d in ((.20, -.02), (.21, .26), (.16, .44), (.06, .53), (-.05, .52), (-.12, .42), (-.15, .10)):
            g = um.buffer(rand + .001, join_style=1, quad_segs=6) if rand > 0 else um.buffer(-.3, join_style=1).buffer(.3 + rand, join_style=1, quad_segs=6); L_ = g.exterior; o_ = L_.project(Point(0, g.bounds[3])); P_ = [L_.interpolate((o_ + L_.length * i / NU) % L_.length) for i in range(NU + 1)]; q_ = [huellpunkt(p.x, p.y) for p in P_]
            if any(q is None for q in q_): continue
            ringe.append([p + np.array([-1, 0, 0]) * d + np.array([0, 0, max(0, P_[i].y - 7.9) * .5]) for i, (p, _) in enumerate(q_)])
        G_ = np.array(ringe); O.grid(G_ if np.cross(G_[1, 40] - G_[0, 40], G_[0, 41] - G_[0, 40]) @ (G_[1, 40] - G_[1].mean(0)) > 0 else G_[:, ::-1], kuehl, True)
        zg_ = lambda u, z: .16 + .36 * (1 - (u / 3.5) ** 2) * (1 - .25 * ((z - 6.75) / 1.1) ** 2)
        for i in range(14):  # gewölbtes Gitter: Querlamellen, jede dritte verchromt
            z = 5.86 + i * .15; ue = 3.02 + (z - 5.6) * .235; pts = [huellpunkt(u, z)[0] + np.array([-zg_(u, z), 0, 0]) for u in np.linspace(-ue, ue, 31)]; O.rohr(pts, .06 if i % 3 == 1 else .042, rippe if i % 3 == 1 else lam, 8)
        for u in np.linspace(-2.8, 2.8, 15): O.rohr([huellpunkt(u, z)[0] + np.array([-zg_(u, z) + .03, 0, 0]) for z in np.linspace(5.75, 7.8, 9)], .022, lam, 6)
        O.rohr([huellpunkt(.02, z)[0] * [1, 0, 1] + np.array([-zg_(0, z) - .06, 0, 0]) for z in np.linspace(5.62, 7.9, 12)], .09, rippe, 10)
    # ---- Anbauteile ----
    xm = c['ws'][0] + 2.3; zm = belt(xm) + .42; sp = lack if era not in (80, 90) or n == 'w124' else dunkel; fein = dict(nu=10, nv=16) if hd else dict(nu=4, nv=8)
    for s in (-1, 1):
        ym = s * (W(xm) * .93 + .85); O.rbox((xm, ym, zm), (.95, 1.55, 1.05), .32, sp, **fein)
        if hd: O.rbox((xm + .46, ym, zm), (.06, 1.3, .82), .03, O.mat((150, 165, 178), .02, 1), nu=6, nv=12); O.rbox((xm + .15, s * (W(xm) * .94), zm - .42), (.5, .9, .26), .1, dunkel, nu=6, nv=10)
        if hd and era not in (80, 90): O.rbox((xm - .3, ym + s * .1, zm - .02), (.42, 1.2, .14), .06, O.mat((235, 130, 20), .1, 0, 0, 1, 3), nu=6, nv=10)
    if hd:
        for dx in (c['doors'][1] - 1.5, c['doors'][2] - 1.7):
            z = belt(dx) - .93; h = wo('s', dx, z)
            if h is None: continue
            for s in (-1, 1): p = h[0] * [1, s, 1]; O.rbox((p[0], p[1] + s * .1, p[2]), (1.75, .2, .26), .09, dunkel if era in (80, 90) else lack, nu=8, nv=14); [O.rbox((p[0] + q * .72, p[1], p[2]), (.28, .3, .3), .08, dunkel if era in (80, 90) else lack, nu=6, nv=8) for q in (-1, 1)]
        for s, u0, u1 in ((-1, -5.6, -.2), (1, .4, 5.4)):  # Scheibenwischer
            a = wo('t', c['ws'][0] + .35, u0); b_ = wo('t', c['ws'][0] + 1.0, u1)
            if a and b_: arm = [a[0] + a[1] * .12 + (b_[0] + b_[1] * .16 - a[0] - a[1] * .12) * t for t in (0, .5, 1)]; O.rohr(arm, .05, dunkel, 6); O.rbox(tuple(arm[0]), (.3, .3, .2), .1, dunkel, nu=4, nv=8)
        xr = c['rw'][0] - 1.2; zt = top(xr)
        if era in (80, 90): xa = c['ws'][1] + 1.0 if n != 'w124' else L - 4; O.rohr([(xa, 5.2 if n != 'w124' else 6, top(xa) - .3), (xa + 2, 5.2 if n != 'w124' else 6, top(xa) + 4.2)], .035, dunkel, 6)
        elif c['st'] != 'wagon' or True: O.rbox((xr, 0, zt + .1), (1.7, .42, .8), .2, lack, nu=8, nv=12)
        if c['st'] == 'wagon': [O.rohr([(c['ws'][1] + 1.8 + i * (c['rw'][0] - c['ws'][1] - 2.7) / 14, s * (c['wr'][0] - .55 - .2 * i / 14), top(c['ws'][1] + 1.8 + i * (c['rw'][0] - c['ws'][1] - 2.7) / 14) - .28 + .42 * sm(min(i, 14 - i) / 1.5)) for i in range(15)], .13, alu, 10) for s in (-1, 1)]
        for s in ((-1, 1) if era in (10, 20) and n != 'ev' else (-1,) if n != 'ev' else ()): (lambda xa, za: (O.dreh([(xa, .27), (xa + .04, .31), (xa - 1.6, .31)], alu, (0, s * 5.0, za), 0, 20, -1), O.dreh([(xa, .27), (xa - 1.0, .27)], black, (0, s * 5.0, za), 0, 20, 1)))(L - .55, formen.FORM[n]['zu'][1] - .12)
        mr_ = dunkel if n == 'golf2' else lack; bg = .16 if n == 'golf2' else .07 if n == 'w124' else .11
        for xw in (fo, fo + wb):  # Radlauflippe: abgesetzter, kantiger Flansch
            for s in (-1, 1):
                G_ = []; w0_ = -.32; NA = 60
                for i in range(NA + 1):
                    a = w0_ + (PI - 2 * w0_) * i / NA; row = []
                    for rr_, dd in ((ra - .02, -.12), (ra - .02, bg), (ra + .05, bg + .03), (ra + .34, bg), (ra + .40, -.03)):
                        u, v = xw + rr_ * math.cos(a), wh + rr_ * math.sin(a); h = wo('s', xw + max(rr_, ra + .02) * math.cos(a), max(2.72 if False else 2.05, wh + max(rr_, ra + .02) * math.sin(a)))
                        if h is None: row = None; break
                        row.append((u, s * (h[0][1] + dd), v))
                    if row: G_.append(row)
                if len(G_) > 8:
                    G_ = np.array(G_ if s > 0 else G_[::-1])
                    for _ in range(3): G_[1:-1, :, 1] = (G_[:-2, :, 1] + 2 * G_[1:-1, :, 1] + G_[2:, :, 1]) / 4  # Stufen der Stoßfänger glätten
                    for q in range(4): O.grid(G_[:, q:q + 2], mr_)
        if c['st'] in ('hatch', 'wagon'):  # Dachspoiler mit dritter Bremsleuchte
            xs = c['rw'][0] + (.1 if era not in (80, 90) else -.3); zs_ = top(xs); bw = body.kante(c, xs)[0] * .95; rot = lambda a: np.array([[math.cos(a), 0, math.sin(a)], [0, 1, 0], [-math.sin(a), 0, math.cos(a)]])
            if era not in (80, 90): nei = math.atan2(top(xs - 1.6) - top(xs), 1.6) * .5; wr, dk, _ = body.kante(c, xs); bw = wr * .9; G_ = []; ny = 40
            if era not in (80, 90):  # gewölbt wie die Dachkante, an den Enden auslaufend
                for i in range(ny + 1):
                    y = bw * math.sin(PI / 2 * (2 * i / ny - 1)); k = abs(y) / wr; zz = top(xs) - dk + dk * math.sin(math.acos(k ** (1 / .72))) ** .72; xx = xs - 1.6 * k ** 2.6; e = max(.04, 1 - (abs(y) / bw) ** 8) ** .5; G_.append([(xx + dx * (.6 + .4 * e), y, zz + dz * e - math.tan(nei) * dx) for dx, dz in ((-.7, -.1), (-.6, .03), (0, .09), (.7, .09), (1.02, .05), (1.08, -.02), (1.02, -.08), (.6, -.13), (0, -.2), (-.7, -.1))])
                O.grid(G_[::-1], lack, True)
            if era not in (80, 90): O.rbox((xs + 1.05, 0, zs_ - .06 - math.tan(nei) * 1.05), (.1, 2.6, .12), .05, O.mat((190, 22, 16), .1, 0, 0, 1, 1), nu=6, nv=12)
        else: O.rbox((c['rw'][1] - 1.0, 0, belt(c['rw'][1]) + .05), (.2, 2.4, .2), .06, O.mat((190, 22, 16), .1, 0, 0, 1, 1), nu=6, nv=12)
        # ---- Innenraum ----
        d0, d1, d2 = c['doors']; zf = 3.3; lk = -1; w0 = c['ws'][0]; bz = belt(w0 + 4)
        O.rbox(((w0 + d2) / 2 + 2, 0, zf), (d2 - w0 + 8, B * 1.78, .5), .2, leder, nu=4, nv=8)
        O.rbox((w0 + 3.1, 0, bz - 1.0), (5.2, B * 1.74, 1.9), .7, leder, nu=10, nv=16); O.rbox((w0 + 5.2, lk * 3.7, bz - .1), (1.3, 3.2, .8), .3, dunkel, nu=8, nv=12); O.rbox((w0 + 5.75, lk * 3.7, bz - .1), (.1, 2.6, .5), .05, O.mat((20, 30, 44), .1, 0, 0, 1, 5), nu=4, nv=8); O.rbox((w0 + 5.6, 0, bz - .75), (.2, 2.3, 1.2), .08, O.mat((16, 26, 40) if era in (0, 10, 20) else (30, 30, 32), .1, 0, 0, 1, 5 if era in (10, 20) else 0), nu=4, nv=8)
        cs, sn = math.cos(-.42), math.sin(-.42); cw = np.array([w0 + 7.6, lk * 3.7, bz - .55]); ring = [cw + np.array([1.8 * math.cos(a) * sn, 1.8 * math.sin(a), 1.8 * math.cos(a) * cs]) for a in [i * 2 * PI / 32 for i in range(34)]]; O.rohr(ring, .15, leder, 8); O.rbox(tuple(cw), (.5, 1.2, 1.1), .3, leder, nu=8, nv=12); [O.rohr([cw, cw + np.array([1.7 * math.cos(a) * sn, 1.7 * math.sin(a), 1.7 * math.cos(a) * cs])], .13, leder, 6) for a in (PI / 2, -PI / 2, PI)]
        O.rbox((w0 + 9.5, 0, zf + 1.0), (8.5, 1.7, 2.0), .4, leder, nu=6, nv=10); O.rohr([(w0 + 8.2, 0, zf + 2), (w0 + 8.5, 0, zf + 3.7)], .09, alu, 8); O.rbox((w0 + 8.55, 0, zf + 3.9), (.52, .52, .6), .25, leder, nu=8, nv=12)
        def sitz(x, y, w, q=1, hoch=5.6):
            a = -.2 * q; R = np.array([[math.cos(a), 0, -math.sin(a)], [0, 1, 0], [math.sin(a), 0, math.cos(a)]]); O.rbox((x - 2.5, y, zf + 1.5), (5, w, 1.5), .5, stoff, nu=10, nv=16); O.rbox((x + .3, y, zf + 1.6 + hoch / 2), (1.2, w * .96, hoch), .5, stoff, R, nu=10, nv=16)
        for s in (-1, 1): sitz(d1 - 1.2, s * 3.7, 4.7); O.rbox((d1 - .1 + .55, s * 3.7, zf + 8.6), (.8, 2.5, 1.5), .35, stoff, nu=8, nv=12); O.rohr([(d1 + .25, s * 3.7 - .5, zf + 7), (d1 + .4, s * 3.7 - .5, zf + 8.3)], .05, alu, 6); O.rohr([(d1 + .25, s * 3.7 + .5, zf + 7), (d1 + .4, s * 3.7 + .5, zf + 8.3)], .05, alu, 6)
        rb = min(d2 + .4, fo + wb + .6); sitz(rb, 0, B * 1.5, 1.2, 5.2); [O.rbox((rb + 1.0, y, zf + 7.6), (.7, 2.2, 1.1), .3, stoff, nu=6, nv=10) for y in (-4, 0, 4)]
        re = c['rw'][1] - .8; zz = belt(rb + 2) - .5; O.rbox(((rb + 1.4 + re) / 2, 0, zz), (max(1, re - rb - 1.4), B * 1.25, .3), .1, leder, nu=4, nv=8)
        O.rbox((c['ws'][1] - .3, 0, top(c['ws'][1]) - 1.5), (.25, 2.3, .65), .1, leder, nu=6, nv=10)
    O.tief(); Gl.P and Gl.tief(); return c, O, Gl

# ---------- Rad ----------
def rad(n):
    """Reifen mit Rillen und Felge nach Epoche. Achse y, Außenseite -y wie in body.rimwheel; Ausgabe dreht auf x"""
    c = body.C[n]; R = c['wh']; k = c['rim']; alt = c['era'] in (80, 90); rr = R * (.62 if alt else .69 if k != 'aero' else .72); O = Netz(); b = .92 if alt else 1.08; gum = O.mat((22, 22, 24), .86); flanke = O.mat((27, 27, 29), .72); silber = O.mat((198, 202, 206) if c['rim'] != 'steel' else (150, 154, 158), .32, .85, 0, .4); tief = O.mat((58, 60, 63), .5, .6); schw = O.mat((14, 14, 15), .7)
    pf = [(-b * .8, rr - .02), (-b * .98, rr + .1), (-b * 1.06, rr + (R - rr) * .45), (-b * 1.0, R - .22), (-b * .86, R - .05)]; m = [flanke] * 4; y0, y1 = -b * .86, b * .86; rl = [-.5, -.17, .17, .5]
    pf.append((-b * .78, R)); m.append(gum)
    for g in rl: x = g * b; pf += [(x - .055, R), (x - .045, R - .09), (x + .045, R - .09), (x + .055, R)]; m += [gum, schw, schw, schw]
    pf += [(b * .78, R), (b * .86, R - .05), (b * 1.0, R - .22), (b * 1.06, rr + (R - rr) * .45), (b * .98, rr + .1), (b * .8, rr - .02)]; m += [gum, gum, flanke, flanke, flanke, flanke]; O.dreh(pf, m[:len(pf) - 1], seg=72, vz=-1)
    for q in (.62, .8): O.dreh([(-b * (1.045 if q < .7 else 1.03) - .012, rr + (R - rr) * q - .03), (-b * (1.045 if q < .7 else 1.03) - .03, rr + (R - rr) * q), (-b * (1.045 if q < .7 else 1.03) - .012, rr + (R - rr) * q + .03)], flanke, seg=72, vz=-1)
    O.dreh([(-b * .8, rr), (-b * .92, rr + .06), (-b * .95, rr - .02), (-b * .88, rr - .1), (-b * .6, rr - .2), (b * .7, rr - .28), (b * .8, rr)], [silber] * 4 + [tief] * 2, seg=72, vz=1)
    kr = Point(0, 0).buffer(rr - .08, quad_segs=20); al = lambda r, a: (r * math.cos(a), r * math.sin(a)); cut = []
    sec = lambda r0, r1, w0, w1, a, rnd: Polygon([al(r0, a - w0), al(r1, a - w1), *[al(r1, a - w1 + 2 * w1 * i / 8) for i in range(1, 8)], al(r1, a + w1), al(r0, a + w0)]).buffer(-rnd).buffer(rnd, quad_segs=4)
    if k == 'steel': cut = [Point(al(rr * .76, i * PI / 8)).buffer(rr * .085) for i in range(16)]
    elif k == 'steel2': cut = [sec(rr * .62, rr * .84, .13, .15, i * 2 * PI / 9, .06) for i in range(9)]
    elif k == 'gullideckel': cut = [Point(al(rr * .78, i * 2 * PI / 15)).buffer(rr * .088) for i in range(15)]
    elif k == 'multi': cut = [sec(rr * .3, rr * .9, .1, .235, (i + .5) * PI / 5, .05) for i in range(10)]
    elif k == 'five': cut = [sec(rr * .36, rr * .9, .3, .385, (i + .5) * 2 * PI / 5, .12) for i in range(5)] + [sec(rr * .5, rr * .88, .035, .085, i * 2 * PI / 5, .03) for i in range(5)]
    else: cut = [sec(rr * .42, rr * .9, .1, .2, i * 2 * PI / 5 + .32, .06) for i in range(5)] + [sec(rr * .42, rr * .9, .1, .2, i * 2 * PI / 5 - .32, .06) for i in range(5)]
    sch = kr.difference(unary_union(cut)); f = (lambda r: -b * (.62 + .22 * math.exp(-((r / rr - .45) / .13) ** 2) + .1 * sm((r / rr - .8) / .2))) if alt else (lambda r: -b * (.9 - .26 * (1 - sm((r / rr - .12) / .75))))
    fn = lambda x, z: (lambda r, d: (lambda q: q / np.linalg.norm(q))(np.array([d * x / max(r, 1e-6), -1, d * z / max(r, 1e-6)])))(math.hypot(x, z), (f(math.hypot(x, z) + .02) - f(math.hypot(x, z) - .02)) / .04)
    ds = 10
    for i in range(ds):  # Ringe, damit die Schüssel gewölbt wird
        a, e = rr * i / ds, rr * (i + 1) / ds; ri = Point(0, 0).buffer(e, quad_segs=18); ri = ri.difference(Point(0, 0).buffer(a, quad_segs=18)) if i else ri; pc = sch.intersection(ri)
        for Q, J in drei(pc): [O.tri(*[O.v((Q[j][0], f(math.hypot(*Q[j])), Q[j][1]), fn(*Q[j]), silber) for j in t]) for t in J]
    for g in cut:  # Lochwände
        g = g.intersection(kr); q = np.array(g.exterior.coords)
        for a, e in zip(q[:-1], q[1:]): t = e - a; nn = np.array([-t[1], 0, t[0]]) / max(np.linalg.norm(t), 1e-9); ce = np.array(g.centroid.coords[0]); nn = nn if nn[0] * (ce[0] - a[0]) + nn[2] * (ce[1] - a[1]) > 0 else -nn; O.quad(*[O.v((p[0], f(math.hypot(*p)) + d, p[1]), nn, silber if d < .1 else tief) for p, d in ((a, 0), (e, 0), (e, .3), (a, .3))])
    fb = f(0); O.dreh([(fb - .1, 0), (fb - .1, rr * .13), (fb - .04, rr * .16), (fb + .05, rr * .165)], O.mat((40, 42, 46), .3, .4, 0, .5), seg=28, vz=-1)
    for i in range(5): x, z = al(rr * .27, i * 2 * PI / 5 + .3); y = f(rr * .27); O.dreh([(y - .13, 0), (y - .13, .075), (y + .05, .085)], O.mat((120, 122, 126), .3, 1), (x, 0, z), 1, 6, -1)
    O.tief(); D = Netz(); st = D.mat((150, 152, 155), .3, .95); D.dreh([(-b * .32, rr * .3), (-b * .32, rr * .86), (-b * .08, rr * .86), (-b * .08, rr * .3)], [st, D.mat((90, 80, 72), .6, .7), st], seg=48, vz=-1); D.dreh([(-b * .5, 0), (-b * .5, rr * .3), (-b * .2, rr * .34)], D.mat((70, 72, 75), .6, .6), seg=24, vz=-1); D.rbox((rr * .62, -b * .2, .1), (rr * .42, .85, rr * .85), .15, D.mat((112, 116, 120), .5, .5), nu=8, nv=12); D.dreh([(-b * .1, 0), (-b * .1, rr * .95)], D.mat((18, 18, 19), .9), seg=32, vz=-1); D.tief(); return O, D

# ---------- Ausgabe ----------
def pack(nz, mid, dreh=False):
    P, N = np.array(nz.P), np.array(nz.N)
    if dreh: P, N = np.stack([-P[:, 1], P[:, 2], P[:, 0]], 1) * .1, np.stack([-N[:, 1], N[:, 2], N[:, 0]], 1)
    else: P, N = np.stack([P[:, 1], P[:, 2], P[:, 0] - mid], 1) * .1, np.stack([N[:, 1], N[:, 2], N[:, 0]], 1)
    I = np.array(nz.I); g = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); f = (g * N[I].sum(1)).sum(1) < 0; I[f] = I[f][:, ::-1]; N = N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
    # Punkte in der Reihenfolge ihrer ersten Nennung, Verweise als Abstand zum höchsten bisherigen (7 Bit je Byte)
    fl = I.reshape(-1); _, erst = np.unique(fl, return_index=True); folge = fl[np.sort(erst)]; neu = np.full(len(P), -1); neu[folge] = np.arange(len(folge)); J = neu[fl]; aus = bytearray(); hoch = 0
    for v in J.tolist():
        d = hoch - v; hoch += d == 0
        while d > 127: aus.append(d & 127 | 128); d >>= 7
        aus.append(d)
    P, N, M = P[folge], N[folge], np.array(nz.M)[folge]; k = float(np.abs(P).max()); b = lambda a: base64.b64encode(a.tobytes()).decode(); return dict(k=round(k, 5), a=len(J), p=b((P / k * 32767).round().astype('<i2')), n=b((N * 127).round().astype('i1')), m=b(M.astype('u1')), i=base64.b64encode(bytes(aus)).decode(), c=[list(map(int, q)) for q in nz.pal])
def alles(n):
    c = body.C[n]; mid = c['fo'] + c['wb'] / 2; r = {}
    for st in (0, 1, 2):
        _, O, Gl = bau(n, st); print(n, st, len(O.P), 'Punkte', len(O.I), 'Dreiecke, Glas', len(Gl.I), flush=True); r[st] = (O, Gl)
    Ra, Br = rad(n); print(n, 'Rad', len(Ra.I), 'Bremse', len(Br.I), flush=True)
    hz = body.geo(c)[2](1.2); hd = dict(o=pack(r[0][0], mid), g=pack(r[0][1], mid), r=pack(Ra, 0, True), b=pack(Br, 0, True), kz=list(formen.PL[n])); del hz
    open(f'{ROOT}/js/m/{n}.js', 'w').write('/* erzeugt von render/auto_hd.py: ' + n + ' in voller Auflösung */\n(globalThis.KFZ.HD = globalThis.KFZ.HD || {}).' + n + ' = ' + json.dumps(hd, separators=(',', ':')) + ';\n')
    return dict(**pack(r[1][0], mid), f=pack(r[2][0], mid), L=c['L'] * .1, B=c['B'] * .1, wb=c['wb'] * .1, r=c['wh'] * .1, tr=round(c['sp'] * .1, 4), col=c['col'], H=max(z for _, z in c['top']) * .1, vo=c['fo'] * .1 + c['wb'] * .05)
if __name__ == '__main__':
    T_ = body.T + 'hd_%s.json'
    if sys.argv[2:] != ['sammeln']:
        for n in sys.argv[2:] or list(body.C): json.dump(alles(n), open(T_ % n, 'w'))
    if len(sys.argv) < 3 or sys.argv[2] == 'sammeln': open(ROOT + '/js/modelle.js', 'w').write('/* erzeugt von render/auto_hd.py: p Punkte int16 (mal k/32767 m), n Normalen int8, m Material je Punkt, c Materialliste [r, g, b, rau, metall, lack, klarlack, licht, alpha], i Verweise (a Stück) als Abstand zum höchsten bisherigen, 7 Bit je Byte; f ferne Stufe */\nglobalThis.KFZ.MODELLE = ' + json.dumps({n: json.load(open(T_ % n)) for n in body.C}, separators=(',', ':')) + ';\n')
