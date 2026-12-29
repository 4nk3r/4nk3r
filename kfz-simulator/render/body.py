"""Karosserien: Hülle aus Längsprofil und Querschnitten nach realen Außenmaßen, Details als projizierte Zeichnung. Einheit 1 = 10 cm. x längs (0 = vorn), y quer, z hoch."""
from lib import *
from PIL import Image, ImageDraw, ImageFilter
import tempfile
import numpy as np
T = os.path.join(tempfile.gettempdir(), 'kfz-tex', '')
os.makedirs(T, exist_ok=True)
# L Länge, B Breite, wb Radstand, fo Überhang vorn, top Silhouette, belt Gürtellinie, box Kantigkeit, wh Radradius, st Karosserieform
C = dict(
    golf2=dict(L=39.85, B=16.65, wb=24.75, fo=7.7, col='#9c1414', wh=2.85, box=0.9, st='hatch', era=80, belt=(9.05, 9.5), top=[(0.35, 7.55), (0.9, 7.85), (5, 8.55), (10.6, 9.25), (11.3, 9.5), (16.3, 13.75), (18.4, 14.1), (24, 14.15), (32.4, 13.75), (34.0, 13.35), (38.3, 9.75), (39.0, 9.0), (39.3, 8.2)], hood=10.6, ws=(11.2, 16.6), rw=(33.8, 38.2), doors=(12.2, 21.6, 30.0), rim='steel'),
    w124=dict(L=47.4, B=17.4, wb=28.0, fo=8.4, col='#1b2a47', wh=3.12, box=0.75, st='sedan', era=80, belt=(9.15, 9.7), top=[(0.7, 7.3), (1.4, 7.7), (7, 8.6), (13.9, 9.3), (14.8, 9.6), (21.0, 13.85), (23.4, 14.25), (28, 14.3), (32.6, 13.85), (34.0, 13.3), (39.0, 10.2), (40.2, 9.95), (45.6, 9.6), (46.6, 8.9)], hood=13.9, ws=(14.6, 21.2), rw=(33.6, 39.2), doors=(15.8, 25.4, 35.2), rim='gullideckel'),
    golf3=dict(L=40.2, B=16.95, wb=24.75, fo=7.9, col='#0b5544', wh=2.95, box=0.5, st='hatch', era=90, belt=(9.2, 9.8), top=[(0.7, 6.9), (1.5, 7.4), (5.5, 8.5), (10.9, 9.45), (11.8, 9.8), (17.2, 13.85), (19.4, 14.2), (25, 14.2), (32.8, 13.7), (34.6, 13.2), (38.7, 9.9), (39.4, 9.1), (39.7, 8.2)], hood=10.9, ws=(11.6, 17.4), rw=(34.2, 38.6), doors=(12.8, 22.2, 31.0), rim='steel2'),
    e46=dict(L=44.71, B=17.39, wb=27.25, fo=7.55, col='#a7adb2', wh=3.15, box=0.35, st='sedan', era=0, belt=(9.3, 10.1), top=[(0.7, 6.6), (1.5, 7.1), (6.5, 8.35), (13.2, 9.4), (14.4, 9.8), (20.4, 13.75), (22.8, 14.15), (27, 14.1), (31.0, 13.55), (32.4, 13.0), (37.2, 10.65), (38.4, 10.4), (43.0, 10.25), (43.9, 9.4)], hood=13.2, ws=(14.0, 20.6), rw=(31.8, 37.4), doors=(15.0, 24.2, 33.4), rim='multi'),
    a4=dict(L=47.03, B=18.26, wb=28.08, fo=8.3, col='#272b31', wh=3.25, box=0.35, st='sedan', era=10, belt=(9.6, 10.5), top=[(0.6, 7.3), (1.5, 7.8), (7, 8.9), (14.0, 9.75), (15.2, 10.1), (21.8, 13.85), (24.4, 14.25), (29, 14.2), (33.4, 13.55), (35.0, 13.0), (39.8, 10.9), (41, 10.65), (45.6, 10.45), (46.3, 9.6)], hood=14.0, ws=(14.8, 22.0), rw=(34.2, 40.0), doors=(15.8, 25.6, 35.4), rim='five'),
    astra=dict(L=44.19, B=18.14, wb=26.85, fo=8.9, col='#e8eaeb', wh=3.2, box=0.25, st='hatch', era=10, belt=(9.9, 11.0), top=[(0.7, 7.2), (1.8, 8.0), (6.5, 9.3), (12.0, 10.3), (13.2, 10.8), (20.4, 14.6), (23.8, 15.1), (29, 15.05), (37.0, 14.35), (38.8, 13.75), (42.6, 10.9), (43.3, 10.0), (43.7, 9.0)], hood=12.0, ws=(12.8, 20.8), rw=(38.2, 42.4), doors=(14.4, 25.0, 34.0), rim='five'),
    focus=dict(L=43.58, B=18.23, wb=26.48, fo=8.7, col='#0f4fae', wh=3.18, box=0.25, st='hatch', era=10, belt=(9.7, 11.1), top=[(0.7, 7.1), (1.8, 7.9), (6.5, 9.1), (11.8, 10.1), (13.0, 10.6), (20.2, 14.35), (23.4, 14.84), (28, 14.75), (36.4, 14.0), (38.2, 13.4), (42.0, 10.8), (42.7, 9.9), (43.1, 8.9)], hood=11.8, ws=(12.6, 20.6), rw=(37.6, 41.8), doors=(14.2, 24.6, 33.6), rim='multi'),
    octavia=dict(L=46.59, B=18.14, wb=26.8, fo=8.9, col='#69737a', wh=3.2, box=0.4, st='wagon', era=10, belt=(9.6, 10.5), top=[(0.6, 7.4), (1.6, 8.1), (7, 9.1), (12.8, 9.9), (13.9, 10.3), (20.6, 14.1), (23.8, 14.6), (30, 14.65), (40.0, 14.25), (42.2, 13.7), (45.2, 10.5), (45.8, 9.7), (46.1, 8.8)], hood=12.8, ws=(13.6, 20.9), rw=(41.8, 45.2), doors=(14.8, 25.0, 34.4), rim='five'),
    golf8=dict(L=42.84, B=17.89, wb=26.36, fo=8.45, col='#c99a12', wh=3.2, box=0.35, st='hatch', era=20, belt=(9.6, 10.5), top=[(0.6, 7.0), (1.6, 7.6), (6.5, 8.8), (11.8, 9.8), (12.9, 10.2), (19.8, 14.0), (22.8, 14.55), (28, 14.5), (35.8, 13.9), (37.6, 13.3), (41.2, 10.4), (41.9, 9.6), (42.3, 8.6)], hood=11.8, ws=(12.6, 20.1), rw=(37.0, 41.0), doors=(13.8, 23.8, 33.0), rim='aero'),
    ev=dict(L=42.6, B=18.1, wb=27.7, fo=7.9, col='#d9dde0', wh=3.5, box=0.3, st='hatch', era=20, belt=(9.9, 11.0), top=[(0.6, 7.6), (1.7, 8.6), (5.5, 9.8), (9.0, 10.6), (10.0, 11.0), (18.6, 15.0), (22.6, 15.6), (28, 15.55), (36.0, 14.8), (37.8, 14.1), (41.1, 10.8), (41.8, 9.9), (42.1, 8.9)], hood=9.0, ws=(9.8, 19.0), rw=(37.2, 41.0), doors=(13.4, 23.6, 33.0), rim='aero'))

# Seitenmaße, gemessen an entzerrten Seitenfotos (Open Images, CC BY 2.0; golf8 und ev nach Außenmaßen und Augenmaß):
# fe Ende der Seitenscheiben unten/oben, fq Trennsteg zur festen Scheibe, fl Schulterfalz (x0, z0, x1, z1), fs/rs Reichweite der Leuchten auf die Seite, rl Heckleuchten tiefer, hi Dachrahmen
for _n, _q in dict(
    golf2=dict(belt=(9.0, 9.8), top=[(0.55, 7.35), (1.0, 7.55), (5, 8.2), (11.0, 9.15), (11.8, 9.5), (17.3, 13.45), (19.2, 13.95), (24, 14.15), (30, 14.1), (33.7, 13.85), (34.5, 13.4), (38.3, 9.95), (39.0, 8.9), (39.3, 7.8)], hood=11.0, ws=(11.7, 17.2), rw=(34.0, 38.2), doors=(11.7, 20.9, 29.6), fe=(31.4, 29.2), fq=(28.4, 28.2), fl=(2, 6.7, 38, 7.55), hi=0.66),
    w124=dict(belt=(9.3, 9.95), top=[(0.6, 7.65), (1.2, 7.9), (7, 8.8), (13.6, 9.45), (14.4, 9.75), (20.3, 13.7), (22.8, 14.15), (27.5, 14.3), (31.4, 14.0), (32.9, 13.45), (38.2, 10.6), (39.4, 10.35), (45.4, 10.1), (46.5, 9.4), (46.9, 8.4)], hood=13.6, ws=(14.3, 20.2), rw=(32.7, 38.4), doors=(15.0, 25.0, 34.9), fe=(35.0, 31.4), fq=(30.9, 30.5), fl=(3, 7.6, 45, 8.6), hi=0.66),
    golf3=dict(belt=(9.1, 10.0), top=[(0.6, 7.25), (1.2, 7.6), (4.5, 8.35), (11.0, 9.45), (11.8, 9.8), (17.2, 13.5), (19.6, 14.0), (25, 14.2), (30, 14.1), (34.0, 13.7), (34.8, 13.2), (38.0, 9.9), (38.8, 8.7), (39.6, 7.3)], hood=11.0, ws=(11.7, 17.1), rw=(34.2, 37.9), doors=(12.0, 21.2, 30.2), fe=(32.7, 30.5), fq=(29.4, 29.2), fl=(4, 7.7, 38, 8.6), hi=0.7),
    e46=dict(belt=(8.95, 10.0), top=[(0.5, 7.05), (1.3, 7.45), (4.6, 8.25), (8, 8.85), (12.0, 9.4), (12.8, 9.7), (15.8, 11.6), (19.3, 13.3), (21.4, 13.8), (25.4, 14.15), (29, 14.15), (32.4, 13.75), (33.8, 13.2), (39.4, 11.0), (40.8, 10.75), (43.6, 10.65), (44.3, 9.8)], hood=12.0, ws=(12.6, 19.2), rw=(33.5, 39.6), doors=(13.6, 24.3, 34.0), fe=(34.6, 32.3), fq=(31.6, 31.0), fl=(5, 7.35, 42, 8.9), fs=4.2, rs=3.3, hi=0.85),
    a4=dict(belt=(9.4, 10.3), top=[(0.5, 7.55), (1.4, 8.1), (4.0, 9.05), (7.2, 9.7), (11.4, 10.15), (12.2, 10.45), (16.0, 12.1), (20.2, 13.5), (23.2, 14.05), (26.8, 14.25), (32.6, 14.0), (35.4, 13.35), (40.9, 11.0), (42.2, 10.8), (45.0, 10.7), (46.3, 9.8)], hood=11.4, ws=(12.0, 20.0), rw=(35.1, 41.0), doors=(14.0, 24.8, 35.0), fe=(37.5, 34.0), fq=(34.7, 32.9), fl=(4.6, 7.75, 44, 8.95), fs=4.4, rs=4.2, hi=0.85),
    astra=dict(belt=(9.3, 10.4), top=[(0.5, 7.45), (1.3, 8.05), (3.5, 8.95), (6.5, 9.75), (10.4, 10.4), (11.2, 10.75), (15.5, 12.8), (19.6, 14.2), (23.0, 14.9), (27, 15.1), (32, 14.85), (36.5, 14.15), (38.9, 13.5), (39.6, 12.85), (42.4, 10.4), (43.2, 9.4), (43.7, 8.2)], hood=10.4, ws=(11.0, 19.3), rw=(38.9, 42.4), doors=(13.6, 24.4, 33.6), fe=(35.0, 32.6), fq=(32.3, 31.4), fl=(15, 7.9, 40, 9.55), fs=5.6, rs=5.4, rl=0.35, hi=1.1),
    focus=dict(belt=(8.9, 10.9), top=[(0.5, 7.35), (1.3, 7.95), (3.0, 8.7), (5.4, 9.4), (9.6, 10.1), (10.5, 10.45), (15.6, 12.5), (19.8, 14.0), (23.0, 14.6), (26.5, 14.84), (31, 14.6), (36, 13.85), (38.6, 13.2), (39.4, 12.6), (41.8, 10.6), (42.6, 9.6), (43.1, 8.4)], hood=9.6, ws=(10.3, 19.5), rw=(38.6, 41.9), doors=(13.0, 24.0, 33.4), fe=(36.2, 33.8), fq=(33.0, 32.2), fl=(9, 7.6, 40, 10.1), fs=6.3, rs=4.6, hi=0.95),
    octavia=dict(belt=(9.5, 10.75), top=[(0.5, 7.7), (1.2, 8.15), (4, 9.0), (8, 9.6), (11.4, 10.05), (12.2, 10.35), (16.5, 12.45), (20.0, 13.8), (23.2, 14.45), (27, 14.65), (34, 14.55), (40, 14.15), (42.6, 13.8), (43.4, 13.3), (45.3, 10.5), (45.8, 9.5), (46.1, 8.2)], hood=11.4, ws=(12.0, 19.7), rw=(42.7, 45.3), doors=(13.9, 24.2, 34.9), fe=(42.0, 40.4), fq=(34.4, 34.7), fl=(6, 8.2, 44, 9.8), fs=4.4, rs=3.9, rl=0.6, hi=0.9),
    golf8=dict(belt=(9.3, 10.2), top=[(0.5, 7.3), (1.3, 7.8), (4, 8.75), (8, 9.5), (11.0, 9.9), (11.8, 10.25), (16, 12.4), (19.4, 13.7), (22.4, 14.35), (26, 14.55), (31, 14.35), (35.5, 13.8), (37.9, 13.25), (38.6, 12.6), (41.2, 10.1), (41.9, 9.1), (42.3, 7.8)], hood=11.0, ws=(11.6, 19.2), rw=(37.9, 41.2), doors=(13.4, 23.8, 32.8), fe=(34.2, 32.0), fq=(31.3, 30.8), fl=(3.5, 8.2, 41, 9.0), fs=4.6, rs=4.2, hi=0.9),
    ev=dict(belt=(9.6, 10.7), top=[(0.5, 8.1), (1.3, 8.75), (3.5, 9.6), (6.5, 10.3), (8.6, 10.7), (9.4, 11.05), (14, 13.1), (18.2, 14.7), (21.5, 15.4), (25, 15.6), (30, 15.4), (35.5, 14.7), (38.2, 14.1), (39.0, 13.4), (41.0, 10.9), (41.6, 9.8), (42.0, 8.4)], hood=8.6, ws=(9.2, 18.0), rw=(38.2, 41.0), doors=(12.4, 23.4, 33.0), fe=(36.4, 34.4), fq=(32.6, 32.0), fl=(3, 8.5, 40, 9.5), fs=4.4, rs=3.4, hi=1.0)).items(): C[_n].update(_q)

for _n, _c in C.items():  # Heckabschluss: steile Fläche mit knapper Kante statt langer Rundung
    _t = _c['top']; _r = _c['rw'][1]; _L = _c['L']
    if _c['st'] == 'sedan': _z = _t[-3][1]; _c['top'] = [*_t[:-2], (_L - 1.0, _z - .12), (_L - .42, _z - .5)]
    else: _t = [q for q in _t if q[0] < _r - .1]; _z = _c['belt'][1] + .12; _c['top'] = [*_t, (_r, _z), (_r + .5, _z - .3), (_L - .45, _z - .75)]

for _n, _b in dict(e46=.55, a4=.52, w124=.88, golf8=.5, focus=.42, golf3=.62).items(): C[_n]['box'] = _b  # kantigere Querschnitte: Schulter, Haube und Heck bekommen klare Linien

# Aus Fotos mit zurückgerechneter Kamera: sp halbe Spurweite (Werksangabe), gw halbe Breite der Frontscheibe unten/oben, gh der Heckscheibe unten/oben, wr halbe Breite des Dachs vorn/hinten
for _n, _q in dict(golf2=dict(sp=7.13, gw=(7.35, 5.3), gh=(6.15, 4.95), wr=(6.05, 5.75)), w124=dict(sp=7.5, gw=(7.7, 5.95), gh=(6.3, 5.1), wr=(6.35, 5.95)), golf3=dict(sp=7.3, gw=(7.4, 5.3), gh=(6.15, 5.3), wr=(6.0, 5.8)), e46=dict(sp=7.4, gw=(7.5, 5.75), gh=(6.2, 4.7), wr=(6.2, 5.75)), a4=dict(sp=7.8, gw=(7.6, 5.75), gh=(6.0, 4.7), wr=(6.4, 5.8)),
    astra=dict(sp=7.75, gw=(7.1, 5.5), gh=(5.9, 5.0), wr=(6.3, 5.7)), focus=dict(sp=7.75, gw=(7.4, 5.8), gh=(6.3, 5.4), wr=(6.3, 5.8)), octavia=dict(sp=7.7, gw=(7.4, 5.4), gh=(5.8, 5.1), wr=(6.2, 6.0)), golf8=dict(sp=7.6, gw=(7.35, 5.5), gh=(6.0, 5.1), wr=(6.2, 5.8)), ev=dict(sp=7.65, gw=(7.35, 5.7), gh=(6.1, 5.3), wr=(6.3, 6.0))).items(): C[_n].update(_q)

# hl Haubenfuge (x, y) nach den Fotos, hs Umriss der Heckscheibe in der Draufsicht
for _n, _q in dict(golf2=[(1.2, 7.55), (4, 7.65), (10.6, 7.6)], w124=[(1.2, 7.25), (7.2, 7.5), (13.2, 7.6)], golf3=[(1.9, 6.5), (4.7, 7.5), (10.6, 7.7)], e46=[(2.7, 6.9), (6.05, 7.6), (11.6, 7.7)], a4=[(3.2, 7.3), (5.3, 7.95), (11.0, 8.1)], astra=[(4.4, 7.1), (7, 7.7), (10.0, 7.8)], focus=[(5.0, 6.9), (7, 7.5), (9.3, 7.7)], octavia=[(4.4, 7.4), (7, 7.8), (11.0, 7.9)], golf8=[(4.0, 7.2), (7, 7.7), (10.6, 7.8)], ev=[(3.8, 7.2), (6, 7.6), (8.3, 7.7)]).items(): C[_n]['hl'] = _q
C['astra']['hs'] = [(38.95, 0), (38.75, 4.0), (38.6, 5.35), (39.4, 5.65), (40.9, 5.45), (42.1, 4.75), (42.35, 3.0), (42.45, 0)]; C['focus']['hs'] = [(38.6, 0), (38.4, 4.0), (38.3, 5.45), (39.6, 5.75), (41.0, 5.7), (41.75, 5.0), (41.9, 3.5), (42.0, 0)]

def bogen(c, x):
    """Pfeilung der Frontscheibe im Grundriss an der Dachkante"""
    hx, (w0, w1) = c['hood'], c['ws']; return (1.5 * sm((x - hx + 2.2) / (w0 - hx + 2.2)) - .5 * sm((x - w0) / (w1 - w0))) * (.6 if c['era'] == 80 else 1) * (1 - sm((x - w1 - .3) / 5))
def dachkante(c):
    """Dachkante in der Seitenansicht von der Haube bis zum Heck, wie sie auto_hd.huelle baut"""
    top = geo(c)[2]; o = []; x = c['hood']
    while x < c['L'] - 1: o.append((x + bogen(c, x), top(x) - min(.46, kante(c, x)[1]))); x += .15
    return o

def kante(c, x):
    """halbe Breite an der Dachkante: Seitenscheiben liegen in einer Ebene, die von der Gürtellinie zum Dach nach innen geneigt ist"""
    W, belt, top = geo(c); w = W(x); bx = c['box']; zt = top(x); zs = min(belt(x), zt - .12); H = max(z for _, z in c['top']); y0 = w * (1 - .02 - .05 * (1 - bx) - .01); wr = c['wr'][0] + (c['wr'][1] - c['wr'][0]) * sm((x - c['ws'][1]) / (c['rw'][0] - c['ws'][1])); dk = min(c['hi'] - .28, max(.12, (zt - zs) * .45))
    q = max(0, min(1, (zt - dk - zs) / (H - c['hi'] + .06 - belt(x)))); return y0 - .12 * min(1, q * 8) - (y0 - .12 - wr) * q ** 1.08, dk, zs

def cr(P, x):
    """monotone Interpolation der Silhouette"""
    xs = [p[0] for p in P]; zs = [p[1] for p in P]
    if x <= xs[0]: return zs[0]
    if x >= xs[-1]: return zs[-1]
    i = max(j for j in range(len(xs)) if xs[j] <= x); i = min(i, len(xs) - 2); h = xs[i + 1] - xs[i]; t = (x - xs[i]) / h; d = lambda j: (zs[min(j + 1, len(zs) - 1)] - zs[max(j - 1, 0)]) / (xs[min(j + 1, len(xs) - 1)] - xs[max(j - 1, 0)]); a, b = d(i), d(i + 1); sl = (zs[i + 1] - zs[i]) / h
    lim = lambda m: 0 if m * sl <= 0 else (m if abs(m) < 3 * abs(sl) else 3 * sl); a, b = lim(a), lim(b)
    return (2 * t ** 3 - 3 * t ** 2 + 1) * zs[i] + (t ** 3 - 2 * t ** 2 + t) * h * a + (-2 * t ** 3 + 3 * t ** 2) * zs[i + 1] + (t ** 3 - t ** 2) * h * b
sm = lambda t: max(0, min(1, t)) ** 2 * (3 - 2 * max(0, min(1, t)))

def geo(c):
    L, B, bx = c['L'], c['B'] / 2, c['box']
    def W(x):
        f = max(0, 1 - x / (3.2 + 3.5 * (1 - bx))); r = max(0, 1 - (L - x) / (2.6 + 3 * (1 - bx))); p = 2.6 + 2.5 * bx
        rho = 0.8 + 2.3 * (1 - bx); cor = lambda d: rho * (1 - math.sqrt(max(0, 1 - ((rho - d) / rho) ** 2))) if d < rho else 0
        return B * (1 - (0.10 - 0.04 * bx) * f ** p * 1.4 - (0.08 - 0.03 * bx) * r ** p * 1.4 - 0.03 * (1 - bx) * ((x - L / 2) / (L / 2)) ** 2) - cor(max(0.0, x)) * 0.8 - cor(max(0.0, L - x)) * 0.7
    belt = lambda x: c['belt'][0] + (c['belt'][1] - c['belt'][0]) * sm((x - c['hood']) / (c['rw'][1] - c['hood']))
    return W, belt, lambda x: cr(c['top'], x)

NET = [420, 84]  # Netzfeinheit längs, quer; die Stadt nutzt eine grobe Fassung
CAP = [8]  # Ringe der Kappen vorn und hinten
def shell(c, m):
    W, belt, top = geo(c); L, B, bx = c['L'], c['B'] / 2, c['box']; nx, nv = NET; bm = bmesh.new(); R = []; zb = 2.0; e = 5 - 2 * (1 - bx)
    for i in range(nx + 1):
        u = i / nx; x = L * (0.5 - 0.5 * math.cos(math.pi * u)) * 0.8 + L * u * 0.2; w = W(x); zt = top(x); zs = min(belt(x), zt - 0.12 - 0.25 * (1 - bx)); gh = sm((zt - belt(x)) / 1.6); wr = w * (0.70 + 0.05 * bx)
        lo = zb + 0.5 * sm(1 - x / 3.0) + 0.6 * sm(1 - (L - x) / 3.5); row = []
        for j in range(nv + 1):
            v = j / nv
            if v < 0.42:
                t = v / 0.42; z = lo + (zs - lo) * t; b = 1 - 0.045 * (1 - t) ** 2 - (0.02 + 0.05 * (1 - bx)) * t ** 3.5; cre = 0.012 * math.exp(-((t - 0.78) / 0.05) ** 2) * (c['era'] != 80); y = w * (b + cre)
            else:
                t = (v - 0.42) / 0.58; y0 = w * (1 - 0.02 - 0.05 * (1 - bx) - 0.01)
                # Haube/Heck: flacher Bogen, Kabine: Seitenscheibe nach innen geneigt, dann Dachbogen
                a = t * math.pi / 2; yh = y0 * max(0, math.cos(a)) ** (2 / (3.4 + 2.4 * bx)); zh = zs + (zt - zs) * max(0, math.sin(a)) ** (2 / (3.4 + 2.4 * bx)) if zt > zs else zs; zh -= 0.02 * (1 - math.sin(a)) * 0
                if t < 0.55: q = t / 0.55; yg = y0 - 0.12 + (wr - y0 + 0.12) * q ** (1.12); zg = zs + (zt - 0.75 - zs) * q
                else: q = (t - 0.55) / 0.45 * math.pi / 2; n = 2.5; yg = wr * max(0, math.cos(q)) ** (2 / n); zg = zt - 0.75 + 0.75 * max(0, math.sin(q)) ** (2 / n)
                y = yh * (1 - gh) + yg * gh; z = zh * (1 - gh) + zg * gh
            row.append((x, y, z))
        R.append(row)
    V = [[bm.verts.new(p) for p in row] + [bm.verts.new((p[0], -p[1], p[2])) for p in row[-2::-1]] for row in R]; n = len(V[0])
    for i in range(nx):
        for j in range(n): k = (j + 1) % n; bm.faces.new((V[i][j], V[i][k], V[i + 1][k], V[i + 1][j]))
    for k in (0, nx):  # Front und Heck: gewölbte Kappe
        row = V[k]; s = -1 if k == 0 else 1; prev = row; cx = row[0].co.x; zc = (row[0].co.z + top(cx)) / 2
        for q in range(1, CAP[0] + 1):
            f = 1 - q / CAP[0]; cur = [bm.verts.new((cx + s * (0.28 + 0.75 * (1 - bx)) * (1 - f ** 2) * (1.0 if v.co.z < 8 else 0.9), v.co.y * f, zc + (v.co.z - zc) * f)) for v in row]
            for j in range(n):
                g = (j + 1) % n
                try: bm.faces.new((prev[j], cur[j], cur[g], prev[g]) if k == 0 else (prev[j], prev[g], cur[g], cur[j]))
                except ValueError: pass
            prev = cur
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.004); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('body'); bm.to_mesh(me); bm.free(); o = obj(me, m); 
    for xx in (c['fo'], c['fo'] + c['wb']):  # Radausschnitte
        k = cyl(xx, -20, c['wh'], c['wh'] + 0.34, 40, 'blk', None, 'y', 96, b=0); k.modifiers.clear(); k.hide_render = True; k.display_type = 'WIRE'; d = o.modifiers.new('r', 'BOOLEAN'); d.operation = 'DIFFERENCE'; d.object = k; d.solver = 'EXACT'
    return o

# ---- Zeichnungen: Farbe + (Rauheit, Metall, Höhe) ----
class Tex:
    S = 64  # Pixel je 10 cm
    def __init__(s, w, h, x0, z0, paint): s.w, s.h, s.x0, s.z0 = w, h, x0, z0; q = (int(w * s.S), int(h * s.S)); s.c = Image.new('RGB', q, paint); s.r = Image.new('RGB', q, (70, 60, 128)); s.dc, s.dr = ImageDraw.Draw(s.c), ImageDraw.Draw(s.r); s.paint = paint
    def P(s, pts): return [((x - s.x0) * s.S, (s.h - (z - s.z0)) * s.S) for x, z in pts]
    def poly(s, pts, col, r=(90, 0, 128), out=None, ow=0.1): 
        q = s.P(pts); s.dc.polygon(q, fill=col); s.dr.polygon(q, fill=r)
        if out: s.dc.line(q + [q[0], q[1]], fill=out, width=int(ow * s.S), joint='curve'); s.dr.line(q + [q[0], q[1]], fill=(130, 0, 128), width=int(ow * s.S), joint='curve')
    def line(s, pts, w=0.055, col=(6, 6, 7), r=(200, 0, 20)): q = s.P(pts); s.dc.line(q, fill=col, width=max(2, int(w * s.S)), joint='curve'); s.dr.line(q, fill=r, width=max(2, int(w * s.S)), joint='curve')
    def ell(s, x, z, a, b, col, r=(40, 0, 128), out=None): (x0, y1), (x1, y0) = s.P([(x - a, z - b), (x + a, z + b)]); s.dc.ellipse((x0, y0, x1, y1), fill=col, outline=out, width=int(0.07 * s.S)); s.dr.ellipse((x0, y0, x1, y1), fill=r)
    def rr(s, x, z, w, h, rad, col, r=(90, 0, 128), out=None): (x0, y1), (x1, y0) = s.P([(x, z), (x + w, z + h)]); s.dc.rounded_rectangle((x0, y0, x1, y1), rad * s.S, fill=col, outline=out, width=int(0.07 * s.S)); s.dr.rounded_rectangle((x0, y0, x1, y1), rad * s.S, fill=r)
    def save(s, n): s.c.save(T + n + '_c.png'); s.r.filter(ImageFilter.GaussianBlur(0.8)).save(T + n + '_r.png')
GL, BK, DK, CR = (9, 13, 17), (15, 16, 18), (24, 26, 29), (205, 208, 212)
glr, bkr, crr = (8, 0, 118), (130, 0, 124), (22, 255, 134)

def lamp(t, pts, era, n=None):
    """Klarglasscheinwerfer: Gehäuse, Reflektorschalen mit weichem Verlauf, Lichtleiter"""
    base = (112, 120, 128) if era in (0, 90) else (40, 44, 49); t.poly(pts, base, (14, 60, 124), (14, 15, 17), 0.09)
    xs = [p[0] for p in pts]; zs = [p[1] for p in pts]; x0, x1, z0, z1 = min(xs), max(xs), min(zs), max(zs); n = (2 if (x1 - x0) > 2.2 else 1) if n is None else n; m = Image.new('L', t.c.size, 0); ImageDraw.Draw(m).polygon(t.P(pts), fill=255); cc, rr_ = t.c.copy(), t.r.copy(); oc, dr = t.c, t.r; t.dc, t.dr = ImageDraw.Draw(cc), ImageDraw.Draw(rr_)
    for i in range(n):
        cx = x0 + (x1 - x0) * (0.3 + 0.36 * i if n > 1 else 0.5); cz = (z0 + z1) / 2 - 0.05; r = min((z1 - z0) * 0.40, 0.66)
        for k in range(14):
            f = 1 - k / 14; g = int(base[0] * 0.55 + (236 - base[0] * 0.55) * (1 - f) ** 0.75); t.ell(cx + 0.05 * (1 - f), cz + 0.06 * (1 - f), r * f, r * f, (g, min(255, g + 5), min(255, g + 9)), (14, 190, 118 + k))
        t.line([(cx - r * 0.98, cz - r * 0.98), (cx + r * 0.98, cz - r * 0.98)], 0.03, (170, 176, 182), (30, 200, 140))
    oc.paste(cc, mask=m); dr.paste(rr_, mask=m); t.dc, t.dr = ImageDraw.Draw(oc), ImageDraw.Draw(dr); q = t.P(pts); t.dc.line(q + [q[0], q[1]], fill=(14, 15, 17), width=int(0.08 * t.S), joint='curve')

def draw(n, c):
    h = c['col'].lstrip('#'); paint = tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)); W, belt, top = geo(c); L, B, e = c['L'], c['B'] / 2, c['era']; old = e == 80; d0, d1, d2 = c['doors']; w0, w1 = c['ws']; r0, r1 = c['rw']
    # ---- Seite ----
    t = Tex(L + 2, 17, -1, 0, paint); bl = lambda x: belt(x) + 0.12; hi = c['hi']
    def win(xa, xb, sa, sb):
        """Seitenscheibe zwischen xa..xb (unten); sa/sb: obere Ecken"""
        q = [(xa + (xb - xa) * i / 14, bl(xa + (xb - xa) * i / 14)) for i in range(15)]; u = [(sb + (sa - sb) * i / 18, top(sb + (sa - sb) * i / 18) - hi) for i in range(19)]; t.poly(q + u, GL, glr, BK, 0.2)
    (cx, ct), (qu, qo) = c['fe'], c['fq']; cx += .3; ct += .25; K_ = dachkante(c)
    def rand_(d):  # Oberkante der Fenster: Dachkante mit festem Abstand, an der A-Säule rechtwinklig gemessen
        P = K_; o = []
        for i_, (x, z) in enumerate(P): (xa, za), (xb, zb) = P[max(0, i_ - 2)], P[min(len(P) - 1, i_ + 2)]; l = math.hypot(xb - xa, zb - za); m = sm((x - w1 + 1.5) / 5); a = (.5 if old else .56) * (1 - m) + (hi - .08 - .46) * m + d; o.append((x + (zb - za) / l * a, z - (xb - xa) / l * a))
        return o
    def feld(ub, ut, vb, vt, d):
        """Feld zwischen Gürtellinie und Oberkante; vorn und hinten schräge Begrenzung (unten, oben), None: läuft an der A-Säule aus"""
        R = rand_(d); zo = lambda x: float(np.interp(x, [q[0] for q in R], [q[1] for q in R])); bo = lambda x: bl(x) + d * .0
        if ub is None: ub = next(x for x in np.arange(w0, d1, .02) if zo(x) > bo(x) + .02); ub = max(ub, d0 - .8); ut = ub
        return [(ub + (vb - ub) * i / 20, bo(ub + (vb - ub) * i / 20)) for i in range(21)] + [(vt + (ut - vt) * i / 60, zo(vt + (ut - vt) * i / 60)) for i in range(61)]
    whole = feld(None, None, cx, ct, 0); t.poly(whole, BK, bkr, BK, 0.1); ec = .12 if n != 'octavia' else 1.0
    for q in (feld(None, None, d1 - .35, d1 - .35, .1), feld(d1 + .35, d1 + .35, qu - .1, qo - .1, .1), feld(qu + ec, qo + ec, cx - .3, ct - .25, .1)): t.poly(q, GL, glr)
    if n in ('w124', 'a4', 'octavia', 'e46', 'golf8'): t.line(whole[:21], 0.09, CR, crr)
    G = lambda pts: t.line(pts, 0.05)
    lo = 2.75; ra = c['wh'] + 0.55; xr = c['fo'] + c['wb']
    G([(d0, bl(d0) - 0.1), (d0 - 0.1, 6.5), (d0 + 0.05, lo + 0.3), (d0 + 0.5, lo), (d1, lo)]); G([(d1, bl(d1)), (d1, lo)]); arc = [(xr + (ra + 0.15) * math.cos(a), c['wh'] + (ra + 0.15) * math.sin(a)) for a in [2.9 - i * 0.12 for i in range(10)]]
    G([(d2, bl(d2) - 0.1), (d2 - 0.2, 8.4)] + [p for p in arc if p[0] < d2 and p[1] < 8.4][::-1] + [(xr - ra - 0.3, lo), (d1, lo)])
    hz = [(0.5 + (c['hood'] + 0.6 - 0.5) * i / 12, top(0.5 + (c['hood'] + 0.6 - 0.5) * i / 12) - 0.42) for i in range(2, 13)]; G(hz); G([(c['fo'] - ra - 0.1, 5.3), (1.8, 5.9)]) if not old else None
    for x, zf in ((d1 - 1.5, 0.95), (d2 - 1.7, 0.95)): 
        z = belt(x) - zf; t.rr(x - 0.75, z - 0.16, 1.5, 0.34, 0.12, BK if e in (80, 90) else paint, (110, 0 if e in (80, 90) else 60, 170), (10, 10, 12)); t.ell(x + 0.95, z, 0.1, 0.1, (20, 20, 22))
    G([(d2 + 1.6, 7.9), (d2 + 3.0, 7.9), (d2 + 3.0, 9.0), (d2 + 1.6, 9.0), (d2 + 1.6, 7.9)]) if c['st'] != 'sedan' else G([(xr + 1.6, 7.9), (xr + 3.1, 7.9), (xr + 3.1, 9.0), (xr + 1.6, 9.0), (xr + 1.6, 7.9)] if n != 'e46' else [(37.3, 6.45), (39.2, 6.45), (39.2, 7.8), (37.3, 7.8), (37.3, 6.45)])
    if n == 'w124': t.poly([(0, 1.5), (L, 1.5), (L, 5.5), (0, 5.5)], (40, 45, 55), (105, 40, 128)); [t.line([(c['fo'] + ra, z), (xr - ra, z)], 0.05, (18, 20, 24), (170, 0, 90)) for z in (3.0, 5.35)]
    elif e in (80, 90): t.poly([(c['fo'] + ra + 0.1, 5.7), (xr - ra - 0.1, 5.7), (xr - ra - 0.1, 6.25), (c['fo'] + ra + 0.1, 6.25)], BK, bkr, (40, 42, 45), 0.05)
    t.poly([(0, 1.5), (L, 1.5), (L, 2.72), (c['fo'], 2.72), (c['fo'], 2.72 if n != 'golf2' else 3.7), (0, 2.72 if n != 'golf2' else 3.7)], BK if n != 'w124' else (30, 33, 40), bkr) if n != 'w124' else None
    if old and n == 'golf2':
        for a, b in ((-0.5, c['fo'] - ra), (xr + ra, L + 0.5)): t.poly([(a, 3.6), (b, 3.6), (b, 5.9), (a, 5.9)], BK, bkr); t.line([(a, 5.2), (b, 5.2)], 0.07, (60, 62, 66), (90, 0, 150))
        for x in (c['fo'], xr): q = t.P([(x - ra - 0.35, c['wh'] - ra - 0.35), (x + ra + 0.35, c['wh'] + ra + 0.35)]); t.dc.ellipse((q[0][0], q[1][1], q[1][0], q[0][1]), fill=BK); t.dr.ellipse((q[0][0], q[1][1], q[1][0], q[0][1]), fill=bkr)
    # Leuchten seitlich
    lz = min(top(1.2) - 0.55, c['top'][0][1] - .5)  # Leuchten enden unter der Haubenkante
    if old: t.poly([(0.0, lz - 1.5), (1.0, lz - 1.5), (1.0, lz), (0.0, lz)], (214, 112, 18) if n == 'w124' else (226, 128, 30), (14, 0, 128), BK) if n == 'w124' else None
    else: (lambda f: lamp(t, [(-0.6, lz - 1.42), (f * .42, lz - 1.12), (f * .8, max(lz - .5, top(f) - 1.75)), (f, top(f) - 1.05), (f * .62, top(f * .62) - .62), (-0.6, lz + 0.36)], e, 0))(c['fs']) if e != 90 else None
    if not old: rz = belt(r1) - 0.2 - c.get('rl', 0); rs = c.get('rs', 2.0); t.poly([(L - 0.2, rz - 2.0), (L - rs * .62, rz - 1.5), (L - rs, rz - 0.25), (L - rs * .9, rz + .05), (L - 0.2, rz + 0.1)], (128, 10, 8), (14, 0, 132), BK, 0.07)
    else: t.poly([(L - 0.2, 6.6), (L - 1.6, 6.6), (L - 1.6, 8.5), (L - 0.2, 8.5)], (128, 10, 8), (14, 0, 132), BK, 0.07)
    t.save(n + '_s')
    # ---- Draufsicht ----
    p = Tex(L + 2, 20, -1, -10, paint); wt = lambda x, k: W(x) * k
    [p.line([(x, s * y) for x, y in [*c['hl'], *([(w0 + 1.1, c['gw'][0] + .2)] if n in ('golf2', 'golf3', 'w124', 'e46') else [])]], 0.06) for s in (-1, 1)]; hk = [(c['hood'] - .15, 0), (c['hood'] - .05, 3), (c['hood'] + .2, 5), (c['hood'] + .7, 6.4), (w0 + 1.2, c['gw'][0] + .12)]; [p.line([(x, s * y) for x, y in hk[:4]], .1) for s in (-1, 1)]
    p.poly([(x + .06, y) for x, y in hk] + [(w0 + 1.6, c['gw'][0]), (w0 + .9, 5), (w0 + .4, 0), (w0 + .9, -5), (w0 + 1.6, -c['gw'][0])] + [(x + .06, -y) for x, y in hk[::-1]], BK, bkr)
    e0, e1 = c['gw']; vb = .6 if e == 80 else 1; un = [(w0 + 1.5 * vb * k * k, k * e0) for k in (1, .9, .75, .5, .25, 0)]; ob = [(w1 + (.05 + .95 * k * k) * vb, k * e1) for k in (0, .25, .5, .75, .9, 1)]; p.poly(un + [(x, -y) for x, y in un[-2::-1]] + [(x, -y) for x, y in ob[::-1]] + ob[1:], GL, glr, BK, 0.28)
    g1, g0 = c['gh']; p.poly([(r0 + 0.25, -g0), (r0 - 0.05, 0), (r0 + 0.25, g0), (r1 - 0.35, g1), (r1 - .05, 0), (r1 - 0.35, -g1)] if 'hs' not in c else [*c['hs'], *[(x, -y) for x, y in c['hs'][::-1]]], GL, glr, BK, 0.25)
    for s in (-1, 1): p.line([(w0 + 0.15, s * 1.0), (w0 + 1.4, s * 6.2)], 0.12, BK, (90, 0, 200))
    if e not in (80, 90): [p.line([(2.2, s * 3.6), (c['hood'] - 1.0, s * 5.0)], 0.35, tuple(int(v * 0.93) for v in paint), (70, 60, 165)) for s in (-1, 1)]
    p.save(n + '_t')
    # ---- Front ----
    f = Tex(20, 12, -10, 1, paint); front(f, n, c, paint, lz, B); f.save(n + '_f')

def front(f, n, c, paint, lz, B):
    e = c['era']; b = B * 0.985; plate = lambda z: (f.rr(-2.6, z, 5.2, 1.1, 0.08, (236, 236, 230), (90, 0, 150), (15, 15, 15)), f.rr(-2.55, z + 0.05, 0.42, 1.0, 0.03, (20, 60, 150), (90, 0, 150)))
    grid = lambda x0, z0, w, h, m, r=0.2, v=0, k=5: (f.rr(x0, z0, w, h, r, (7, 7, 8), (160, 0, 60)), [f.line([(x0 + 0.1, z0 + h * (i + 0.5) / k), (x0 + w - 0.1, z0 + h * (i + 0.5) / k)], h / k * 0.42, m[0], m[1]) for i in range(k)] if not v else [f.line([(x0 + w * (i + 0.5) / v, z0 + 0.08), (x0 + w * (i + 0.5) / v, z0 + h - 0.08)], w / v * 0.4, m[0], m[1]) for i in range(v)])
    bm = ((30, 31, 34), (110, 0, 150)); f.poly([(-10, 1), (10, 1), (10, 2.7 if n != 'golf2' else 3.5), (-10, 2.7 if n != 'golf2' else 3.5)], BK, bkr)
    if n in ('golf2', 'golf3'):
        z = lz - 0.95
        f.poly([(-b, 3.4), (b, 3.4), (b, 5.85), (-b, 5.85)], BK if n == 'golf2' else paint, bkr if n == 'golf2' else (75, 40, 128)); f.line([(-b, 5.88), (b, 5.88)], 0.07); grid(-b * 0.97, z - 0.75, b * 1.94, 1.7, bm, 0.15, 0, 7 if n == 'golf2' else 4)
        for s in (-1, 1):
            if n == 'golf2': f.ell(s * 6.55, z + 0.12, 0.98, 0.98, (190, 197, 203), (12, 190, 128), (30, 30, 32)); f.ell(s * 6.55, z + 0.12, 0.8, 0.8, (214, 220, 225), (10, 160, 128)); [f.line([(s * 6.55 - 0.6 + i * 0.24, z - 0.45), (s * 6.55 - 0.6 + i * 0.24, z + 0.7)], 0.03, (158, 166, 173), (18, 120, 110)) for i in range(6)]
            else: f.rr(s * 6.35 - 1.65, z - 0.72, 3.3, 1.62, 0.7, (178, 186, 193), (10, 170, 128), (20, 20, 22)); f.ell(s * 5.75, z + 0.1, 0.62, 0.62, (225, 230, 234), (6, 200, 128), (90, 96, 100)); f.ell(s * 7.1, z + 0.1, 0.5, 0.5, (225, 230, 234), (6, 200, 128), (90, 96, 100))
            f.rr(s * 6.6 - 0.95, 4.35, 1.9, 0.62, 0.12, (216, 110, 14), (18, 0, 140))
        f.rr(-3.4, 3.7, 6.8, 0.55, 0.1, (8, 8, 9), (170, 0, 90)); plate(4.35)
    elif n == 'w124':
        z = lz - 0.9; f.poly([(-b, 3.2), (b, 3.2), (b, 5.6), (-b, 5.6)], (38, 42, 50), (120, 30, 128)); f.line([(-b, 5.65), (b, 5.65)], 0.1, CR, crr); f.rr(-2.6, z - 0.85, 5.2, 2.1, 0.25, CR, crr); grid(-2.35, z - 0.68, 4.7, 1.72, ((70, 73, 77), (60, 200, 160)), 0.12, 0, 6); f.line([(0, z - 0.6), (0, z + 1.0)], 0.12, CR, crr)
        for s in (-1, 1): f.rr(s * 5.15 - 1.75, z - 0.62, 3.5, 1.55, 0.16, (186, 194, 200), (10, 175, 128), (24, 24, 26)); f.line([(s * 4.8, z - 0.6), (s * 4.8, z + 0.9)], 0.04, (120, 126, 132)); [f.line([(s * 5.6 - 0.9 + i * 0.3, z - 0.5), (s * 5.6 - 0.9 + i * 0.3, z + 0.8)], 0.03, (160, 168, 175), (18, 120, 110)) for i in range(6)]; f.rr(s * 7.65 - 0.65, z - 0.62, 1.3, 1.55, 0.12, (220, 116, 16), (16, 0, 132), (24, 24, 26)); f.rr(s * 5.9 - 0.9, 3.5, 1.8, 0.75, 0.12, (170, 178, 184), (12, 150, 128), (20, 20, 22))
        plate(4.15)
    else:
        z = lz - 0.55
        for s in (-1, 1): 
            tip = dict(e46=2.6, a4=3.3, astra=3.5, focus=3.7, octavia=3.4, golf8=2.4, ev=3.4)[n]; lamp(f, [(s * tip, z - 0.45), (s * (b + 0.3), z - 0.85), (s * (b + 0.3), z + 0.95), (s * (tip + 1.4), z + 0.45), (s * tip, z + 0.2)], e, 2)
            if e == 20 or n == 'a4': f.line([(s * tip, z - 0.42), (s * (tip + 2.0), z - 0.6), (s * b, z - 0.72)], 0.14, (246, 250, 255), (6, 0, 150))
            f.poly([(s * 5.2, 3.2), (s * 7.9, 3.0), (s * 7.9, 4.6), (s * 5.6, 4.5)], (12, 12, 13), (150, 0, 90), BK); f.ell(s * 6.7, 3.75, 0.45, 0.42, (205, 212, 218), (8, 160, 128), (60, 62, 66))
        if n == 'e46':
            for s in (-1, 1): f.rr(s * 1.18 - 1.05, z - 0.45, 2.1, 1.2, 0.5, CR, crr); grid(s * 1.18 - 0.9, z - 0.32, 1.8, 0.95, bm, 0.38, 9)
            grid(-3.6, 3.1, 7.2, 1.0, bm, 0.2, 0, 4)
        elif n == 'a4': f.poly([(-2.9, z + 0.75), (2.9, z + 0.75), (3.05, 5.6), (2.3, 3.0), (-2.3, 3.0), (-3.05, 5.6)], CR, crr); f.poly([(-2.72, z + 0.6), (2.72, z + 0.6), (2.86, 5.6), (2.15, 3.15), (-2.15, 3.15), (-2.86, 5.6)], (8, 8, 9), (150, 0, 70)); [f.line([(-2.6 + 0.02 * i, 3.4 + i * 0.33), (2.6 - 0.02 * i, 3.4 + i * 0.33)], 0.07, (58, 60, 64), (60, 160, 150)) for i in range(1, 11)]
        elif n in ('astra', 'focus'): 
            f.poly([(-3.3, z + 0.55), (3.3, z + 0.55), (2.9, z - 0.35), (-2.9, z - 0.35)], (9, 9, 10), (150, 0, 80), BK); f.line([(-3.0, z + 0.1), (3.0, z + 0.1)], 0.18, CR, crr)
            pts = [(-3.9, 3.2), (3.9, 3.2), (4.5, 4.4), (3.6, 5.5), (-3.6, 5.5), (-4.5, 4.4)]; f.poly(pts, (8, 8, 9), (150, 0, 70), BK); [f.line([(-3.9, 3.5 + i * 0.4), (3.9, 3.5 + i * 0.4)], 0.1, *bm) for i in range(5)]
        elif n == 'octavia': f.poly([(-3.2, z + 0.8), (3.2, z + 0.8), (2.7, z - 0.85), (0, z - 1.0), (-2.7, z - 0.85)], CR, crr); f.poly([(-3.02, z + 0.65), (3.02, z + 0.65), (2.55, z - 0.72), (0, z - 0.86), (-2.55, z - 0.72)], (7, 7, 8), (150, 0, 60)); [f.line([(-2.8 + i * 0.4, z - 0.7), (-2.95 + i * 0.42, z + 0.6)], 0.09, (44, 46, 49), (70, 60, 150)) for i in range(15)]; grid(-3.8, 3.1, 7.6, 1.1, bm, 0.15, 0, 3)
        elif n == 'golf8': f.line([(-2.4, z + 0.05), (2.4, z + 0.05)], 0.16, (244, 248, 255), (6, 0, 150)); f.line([(-2.4, z + 0.32), (2.4, z + 0.32)], 0.2, (10, 10, 11)); f.poly([(-5.0, 3.0), (5.0, 3.0), (4.6, 5.2), (-4.6, 5.2)], (8, 8, 9), (150, 0, 70), BK); [f.line([(-4.8, 3.3 + i * 0.36), (4.8, 3.3 + i * 0.36)], 0.09, *bm) for i in range(6)]
        elif n == 'ev': f.rr(-3.2, z - 0.4, 6.4, 0.8, 0.35, (12, 13, 15), (14, 0, 128)); f.line([(-3.3, z - 0.0), (3.3, z - 0.0)], 0.07, (246, 250, 255), (6, 0, 150)); grid(-4.6, 2.9, 9.2, 0.9, bm, 0.2, 0, 3)
        plate(4.5 if n not in ('golf8', 'ev') else 4.6)

def material(n, c):
    m = bpy.data.materials.new('body'); m.use_nodes = True; nt = m.node_tree; b = next(x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED'); N, K = nt.nodes, nt.links; L = c['L']; pos = N.new('ShaderNodeTexCoord'); sp = N.new('ShaderNodeSeparateXYZ'); K.new(pos.outputs['Object'], sp.inputs[0]); gn = N.new('ShaderNodeNewGeometry'); sn = N.new('ShaderNodeSeparateXYZ'); K.new(gn.outputs['Normal'], sn.inputs[0])
    def lin(v, a, k): q = N.new('ShaderNodeMath'); q.operation = 'MULTIPLY_ADD'; K.new(v, q.inputs[0]); q.inputs[1].default_value = k; q.inputs[2].default_value = a; return q.outputs[0]
    def mth(op, a, v=None, w=None): q = N.new('ShaderNodeMath'); q.operation = op; K.new(a, q.inputs[0]); (K.new(v, q.inputs[1]) if hasattr(v, 'links') else setattr(q.inputs[1], 'default_value', v)) if v is not None else 0; return q.outputs[0]
    def im(f, u, v, col): t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(T + f); t.image.colorspace_settings.name = 'sRGB' if col else 'Non-Color'; t.extension = 'EXTEND'; cb = N.new('ShaderNodeCombineXYZ'); K.new(u, cb.inputs[0]); K.new(v, cb.inputs[1]); K.new(cb.outputs[0], t.inputs[0]); return t.outputs[0]
    U = lin(sp.outputs[0], 1 / (L + 2), 1 / (L + 2)); side = (U, lin(sp.outputs[2], 0, 1 / 17)); tp = (U, lin(sp.outputs[1], 0.5, 1 / 20)); fr = (lin(sp.outputs[1], 0.5, -1 / 20), lin(sp.outputs[2], -1 / 12, 1 / 12))
    ax = mth('ABSOLUTE', sn.outputs[0]); ay = mth('ABSOLUTE', sn.outputs[1]); az = mth('ABSOLUTE', sn.outputs[2]); isS = mth('GREATER_THAN', ay, 0.60); bias = mth('MULTIPLY', az, 1.15); isF = mth('GREATER_THAN', ax, bias)
    def mix(k, A, B): q = N.new('ShaderNodeMix'); q.data_type = 'RGBA'; K.new(k, q.inputs[0]); K.new(A, q.inputs[6]); K.new(B, q.inputs[7]); return q.outputs[2]
    out = []
    for suf, col in (('_c.png', True), ('_r.png', False)): out.append(mix(isS, mix(isF, im(n + '_t' + suf, *tp, col), im(n + '_f' + suf, *fr, col)), im(n + '_s' + suf, *side, col)))
    K.new(out[0], b.inputs['Base Color']); s = N.new('ShaderNodeSeparateColor'); K.new(out[1], s.inputs[0]); K.new(s.outputs[0], b.inputs['Roughness']); K.new(s.outputs[1], b.inputs['Metallic']); bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.55; bp.inputs['Distance'].default_value = 0.12; K.new(s.outputs[2], bp.inputs['Height']); K.new(bp.outputs[0], b.inputs['Normal']); b.inputs['Coat Weight'].default_value = 0.8 if c['era'] != 80 or n == 'w124' else 0.55; b.inputs['Coat Roughness'].default_value = 0.03; return m

def rimwheel(x, y, c, s):
    """Rad mit Felge je Epoche; s = +1/-1 Außenseite"""
    R = c['wh']; k = c['rim']; rr = R * (0.60 if c['era'] in (80, 90) else 0.68 if k != 'aero' else 0.72); w = 1.0
    with group((x, y, R), (0, 0, 0 if s < 0 else 180)):
        for i in range(5): ring(0, -0.75 + i * 0.36, 0, R - 0.42, 0.42 if 0 < i < 4 else 0.36, 'tyre', None, 'y')
        cyl(0, -0.62, 0, R - 0.3, 1.3, 'tyre', None, 'y', 80, b=0.1); cyl(0, -0.9, 0, rr, 0.5, 'blk', None, 'y', 64); ring(0, -1.0, 0, rr, 0.09, 'rim', None, 'y'); cyl(0, -0.86, 0, rr * 0.82, 0.1, 'disc', None, 'y', 60)
        for i in range(26): pass
        if k in ('steel', 'steel2', 'gullideckel'):
            cyl(0, -1.0, 0, rr * 0.97, 0.16, 'rim', None, 'y', 72, b=0.06); cyl(0, -1.12, 0, rr * 0.45, 0.16, 'rim', None, 'y', 48, b=0.06); nn = dict(steel=16, steel2=9, gullideckel=15)[k]
            for i in range(nn): a = i * 2 * math.pi / nn; q = rr * (0.74 if k != 'gullideckel' else 0.8); cyl(q * math.cos(a), -1.04, q * math.sin(a), rr * (0.085 if k == 'steel' else 0.13 if k == 'steel2' else 0.06), 0.06, 'blk', None, 'y', 20, b=0)
        else:
            nn = dict(multi=10, five=5, aero=5)[k]; ww = dict(multi=0.3, five=0.75, aero=1.15)[k]
            for i in range(nn):
                with group((0, -1.0, 0), (0, i * 360 / nn, 0)): box(0, 0, rr * 0.12, ww, 0.24, rr * 0.86, 'rim', None, 0.08, taper=1.15 if k != 'multi' else 0.8); (box(0, -0.08, rr * 0.4, ww * 0.4, 0.14, rr * 0.5, 'blk', None, 0.05) if k != 'multi' else None)
            for i in range(5): a = i * 2 * math.pi / 5; cyl(rr * 0.17 * math.cos(a), -1.14, rr * 0.17 * math.sin(a), 0.09, 0.06, 'steel', None, 'y', 6)
        cyl(0, -1.16, 0, rr * 0.13, 0.14, 'plas2', None, 'y', 30)

def car(n):
    c = C[n]; draw(n, c); W, belt, top = geo(c); mat('tyre', '#141416', 0, 0.8, 0.2, 60); mat('disc', '#8d9195', 1, 0.3, 0.05, 90); mat('rim', '#c6cace' if c['era'] != 80 or n == 'w124' else '#8e9296', 0.9, 0.3)
    shell(c, material(n, c)); B = c['B'] / 2
    box(c['L'] / 2, 0, 1.7, c['L'] * 0.9, B * 1.55, 2.0, 'blk', None, 0.2)
    for x in (c['fo'], c['fo'] + c['wb']):
        cyl(x, -B * 0.86, c['wh'], c['wh'] + 0.55, B * 1.72, 'blk', None, 'y', 60)
        for s in (-1, 1): rimwheel(x, s * (B - 0.42), c, s); ring(x, s * (W(x) * 0.985), c['wh'], c['wh'] + 0.37, 0.06, 'plas' if c['era'] == 80 and n == 'golf2' else 'blk', None, 'y')
    for s in (-1, 1):  # Spiegel
        xm = c['ws'][0] + 2.3; ym = s * (W(xm) * 0.93 + 0.75); zm = belt(xm) + 0.55; h = c['col']; mp = mat('mir', h if c['era'] not in (80, 90) or n == 'w124' else '#131416', 0.2, 0.3, coat=0.6); box(xm, ym, zm - 0.45, 0.75, 1.35, 0.95, mp, None, 0.28); box(xm + 0.36, ym, zm - 0.36, 0.06, 1.15, 0.78, 'steel', None, 0.02); box(xm + 0.1, s * (W(xm) * 0.93), zm - 0.4, 0.4, 0.8, 0.3, 'plas', None, 0.08)
    if c['st'] == 'wagon': [tube([(c['ws'][1] + 1.8, s * B * 0.64, top(23) - 0.35), (c['ws'][1] + 3.0, s * B * 0.64, top(24) - 0.02), (32, s * B * 0.64, top(32) + 0.0), (c['rw'][0] - 2.2, s * B * 0.64, top(38) - 0.05), (c['rw'][0] - 0.9, s * B * 0.64, top(40) - 0.35)], 0.12, 'steel') for s in (-1, 1)]
    return c

def studio(c, view='q'):
    world(0.55, (0.86, 0.9, 0.95)); L = c['L']; bpy.ops.mesh.primitive_plane_add(size=400, location=(L / 2, 0, 0.02)); bpy.context.object.is_shadow_catcher = True
    light((-6, -26, 34), (L / 2, 0, 6), 26, 13000, (1, 0.98, 0.95)); light((L + 14, -30, 18), (L / 2, 0, 6), 14, 5200, (0.92, 0.96, 1)); light((L / 2, 10, 46), (L / 2, 0, 5), 30, 9000); light((-34, -8, 14), (0, 0, 6), 16, 4200)
    bpy.context.scene.render.film_transparent = True

if __name__ == '__main__':
    n = sys.argv[1]; out = sys.argv[2]; q = len(sys.argv) > 3 and sys.argv[3]; reset(); c = car(n); studio(c); L = c['L']
    camera((-33, -56, 17.0), (L * 0.455, -0.3, 6.7), 57); render(os.path.join(out, 'x_' + n), *((900, 480, 40) if q else (1500, 800, 48)), ids=False, exposure=0.0)
