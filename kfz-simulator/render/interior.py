"""Innenräume je Epoche: 80, 90, 00, 10, 20. x rechts, y nach vorn (Fahrtrichtung), z hoch. Einheit 1 = 10 cm."""
from lib import *
def gauge(x, z, r, y, col='lab', dig=False):
    cyl(x, y, z, r * 1.06, 0.12, 'plas2', None, '-y', 60); cyl(x, y - 0.1, z, r, 0.03, 'blk', None, '-y', 60, b=0); ring(x, y - 0.12, z, r, 0.03, 'aluc' if not dig else 'plas2', None, 'y')
    for i in range(25): a = math.radians(-130 + 260 * i / 24); L = 0.14 if i % 3 == 0 else 0.07; box(x + (r * 0.86 - L / 2) * math.sin(a), y - 0.14, z + (r * 0.86 - L / 2) * math.cos(a) - L / 2, 0.022 if i % 3 else 0.036, 0.01, L, col, None, 0, (0, math.degrees(a), 0))
    a = math.radians(-118); box(x + r * 0.36 * math.sin(a), y - 0.17, z + r * 0.36 * math.cos(a) - r * 0.4, 0.045, 0.02, r * 0.8, 'ora', None, 0, (0, math.degrees(a), 0)); cyl(x, y - 0.14, z, r * 0.12, 0.08, 'plas2', None, '-y')
def build(e):
    reset(); world(0.35); old = e in (80, 90); new = e == 20; D = mat('dash', {80: '#26272a', 90: '#2a2c2f', 0: '#1d1e20', 10: '#191a1c', 20: '#17181a'}[e], 0, 0.7, 0.35, 120); mat('dash2', {80: '#2f2f31', 90: '#33363a', 0: '#393a3c', 10: '#2b2d30', 20: '#2d3034'}[e], 0, 0.6, 0.2, 140); fab = mat('fab', '#2f3237', 0, 0.95, 0.8, 160); mat('scr', '#0b1a2b', 0, 0.08, emit=0.6); mat('scrl', '#5fb2ff', 0, 0.4, emit=2.2); mat('scro', '#ff8a2a', 0, 0.4, emit=2.0); mat('lcdg', '#7f9a52', 0, 0.3, emit=0.5); mat('trim', {80: '#1c1c1e', 90: '#3b3d40', 0: '#8f9397', 10: '#9da1a5', 20: '#6d757c'}[e], 0.6 if e not in (80, 90) else 0, 0.35)
    r = 0.12 if old else 0.45
    # Armaturentafel als gewölbte Fläche
    top = lambda x: 7.4 + (0.5 * math.exp(-((x + 3.6) / 1.9) ** 4) if not new else 0.15 * math.exp(-((x + 3.6) / 2.4) ** 4))
    def f(u, v):
        x = -7.6 + 15.2 * u; z0 = top(x); q = v
        if q < 0.4: t = q / 0.4; return (x, 3.6 - 2.9 * t, z0 + 0.25 * math.sin(t * 3.1) - 0.2 * t)
        t = (q - 0.4) / 0.6; k = (0.8 if old else 1.15); return (x, 0.7 - 0.25 * math.sin(t * 2.2) * k + 1.6 * t ** 2.2, z0 - 0.2 - 3.3 * t)
    sheet(f, 120, 60, D, None, 0.08)
    box(0, 4.4, 7.2, 16, 1.6, 0.15, 'blk'); box(0, 5.2, 7.0, 17, 0.2, 5.2, mat('sky', '#aebccb', 0, 0.9, emit=0.35), None, 0)
    for s in (-1, 1): box(s * 7.6, 2.6, 6.8, 0.7, 1.2, 5.0, 'dash2', None, 0.3, (24, s * 12, 0))
    # Kombiinstrument
    if new: box(-3.6, 0.62, 5.75, 3.5, 0.18, 1.5, 'gloss', None, 0.1); box(-3.6, 0.52, 5.85, 3.3, 0.02, 1.3, 'scr', None, 0); [ring(-3.6 + s * 1.0, 0.49, 6.5, 0.5, 0.018, 'scrl', None, 'y') for s in (-1, 1)]; [box(-3.6 + s * 1.0, 0.49, 6.4, 0.35, 0.01, 0.16, 'scrl', None, 0) for s in (-1, 1)]; box(-3.6, 0.49, 6.1, 0.8, 0.01, 0.05, 'scro', None, 0); box(-3.6, 0.49, 6.5, 0.5, 0.01, 0.3, 'scrl', None, 0)
    else:
        box(-3.6, 0.75, 5.6, 3.9, 0.3, 1.85, 'blk', None, 0.12); 
        if old: box(-3.6, 0.55, 5.5, 4.1, 0.2, 0.12, 'plas', None, 0.04)
        for x, rr in ((-4.5, 0.66), (-2.7, 0.66)): gauge(x, 6.55, rr, 0.62)
        gauge(-3.6, 6.8, 0.3, 0.62) if old else (box(-3.6, 0.6, 6.15, 0.75, 0.04, 0.85, 'scr' if e == 10 else 'lcdg', None, 0.02), [box(-3.6, 0.57, 6.3 + i * 0.17, 0.5 - 0.1 * (i % 2), 0.01, 0.05, 'scrl' if e == 10 else 'blk', None, 0) for i in range(4)])
        for i, m in enumerate(('red', 'yel', 'grn', 'blu')): box(-3.95 + i * 0.23, 0.58, 5.75, 0.13, 0.03, 0.1, m, None, 0.01)
    # Lenkrad
    with group((-3.6, -1.35, 5.35), (62, 0, 0)):
        ring(0, 0, 0, 1.85, 0.16 if old else 0.19, 'plas2'); box(0, 0, -0.18, 1.25 if not old else 1.5, 1.0, 0.36, 'plas', None, 0.2 if not old else 0.1); 
        for a in ((180, 0) if e == 80 else (180, 0, 270)): 
            with group((0, 0, 0), (0, 0, a)): box(1.15, 0, -0.12, 1.15, 0.42 if not old else 0.34, 0.14, 'plas' if not e == 10 else 'trim', None, 0.05)
        if not old: [box(s * 0.98, 0.02, 0.0, 0.42, 0.36, 0.08, 'gloss', None, 0.05) for s in (-1, 1)]
        cyl(0, 0, -2.4, 0.42, 2.2, 'plas')
    for s in (-1, 1): tube([(-3.6 + s * 0.5, 0.0, 5.6), (-3.6 + s * 1.5, -0.35, 5.75), (-3.6 + s * 2.0, -0.4, 5.8)], 0.09, 'plas')
    # Lüftungsdüsen
    for x in (-6.5, -0.95, 1.0, 6.4):
        if new and abs(x) < 2: continue
        box(x, 0.55, 6.15, 1.5, 0.2, 0.75, 'plas2', None, 0.08); [box(x, 0.44, 6.23 + i * 0.125, 1.36, 0.12, 0.03, 'plas', None, 0, (20, 0, 0)) for i in range(5)]; box(x, 0.36, 6.42, 0.16, 0.08, 0.2, 'gry', None, 0.02)
    if not old: box(3.6, 0.52, 5.75, 6.9, 0.1, 0.2, 'trim', None, 0.05)
    # Mittelkonsole, Radio
    box(0, 1.0, 1.0, 2.7, 1.2, 5.0, 'dash2', None, 0.2); box(0, -2.6, 0.4, 2.3, 7.0, 1.9, D, None, 0.3)
    k = 'radio'
    if old:
        box(0, 0.32, 5.0, 2.05, 0.2, 0.62, 'blk', k, 0.03); box(0.05, 0.2, 5.34, 0.95, 0.03, 0.2, 'lcdg', k, 0); text('98.4', 0.05, 0.18, 5.44, 0.17, 'blk', (90, 0, 0), k); [cyl(s * 0.82, 0.22, 5.3, 0.16, 0.2, 'plas2', k, '-y') for s in (-1, 1)]; box(0.0, 0.2, 5.07, 1.15, 0.03, 0.16, 'plas', k, 0.01); [box(-0.45 + i * 0.18, 0.18, 5.25, 0.13, 0.05, 0.05, 'gry', k, 0.01) for i in range(6)]
        for i in range(3): box(0, 0.3, 4.55 - i * 0.28, 1.9, 0.12, 0.05, 'blk', None, 0.01); box(-0.6 + i * 0.5, 0.22, 4.52 - i * 0.28, 0.12, 0.16, 0.12, 'gry', None, 0.02)
    elif e == 0:
        box(0, 0.3, 4.75, 2.1, 0.2, 1.15, 'plas2', k, 0.06); box(0, 0.18, 5.45, 1.5, 0.03, 0.3, 'scr', k, 0.01); text('FM  98.4', 0, 0.16, 5.6, 0.2, 'scro', (90, 0, 0), k); [cyl(s * 0.8, 0.2, 5.05, 0.17, 0.16, 'plas', k, '-y') for s in (-1, 1)]; [box(-0.45 + (i % 6) * 0.18, 0.17, 4.9 + 0.17 * (i // 6), 0.14, 0.05, 0.1, 'gry', k, 0.015) for i in range(12)]
        [cyl(x, 0.25, 4.2, 0.26, 0.2, 'plas', None, '-y') for x in (-0.75, 0, 0.75)]; [ring(x, 0.06, 4.2, 0.25, 0.02, 'trim', None, 'y') for x in (-0.75, 0, 0.75)]
    else:
        w, z = (2.35, 4.95) if e == 10 else (3.2, 5.6); box(0.1 if new else 0, 0.25, z, w, 0.14, 1.35 if e == 10 else 1.65, 'gloss', k, 0.08); box(0.1 if new else 0, 0.16, z + 0.12, w - 0.25, 0.02, 1.1 if e == 10 else 1.4, 'scr', k, 0); 
        for i in range(4): box((0.1 if new else 0) - w * 0.33 + i * w * 0.22, 0.14, z + 0.35, w * 0.17, 0.01, 0.32, 'scrl' if i % 2 else 'scro', k, 0)
        box((0.1 if new else 0), 0.14, z + 1.0, w * 0.7, 0.01, 0.07, 'scrl', k, 0); 
        if e == 10: [cyl(s * 1.0, 0.18, 4.68, 0.17, 0.16, 'plas', k, '-y') for s in (-1, 1)]; [cyl(x, 0.25, 4.1, 0.27, 0.2, 'plas', None, '-y') for x in (-0.75, 0, 0.75)]; [ring(x, 0.06, 4.1, 0.26, 0.022, 'trim', None, 'y') for x in (-0.75, 0, 0.75)]
    # Schalthebel
    if new: box(0, -1.7, 2.3, 0.7, 0.9, 0.12, 'gloss', None, 0.05); box(0, -1.7, 2.4, 0.3, 0.4, 0.16, 'trim', None, 0.05)
    else: cyl(0, -1.6, 2.2, 0.55, 0.5, 'rub', None, r2=0.12); cyl(0, -1.6, 2.6, 0.06, 1.0, 'steel'); cyl(0, -1.6, 3.5, 0.24, 0.35, 'plas', b=0.12)
    # Handschuhfach
    box(4.4, 0.62, 3.75, 3.8, 0.35, 1.75, 'dash2', 'glovebox', 0.12); box(4.4, 0.42, 5.1, 0.85, 0.12, 0.22, 'plas' if old else 'trim', 'glovebox', 0.05); box(4.4, 0.43, 3.72, 3.86, 0.05, 0.03, 'blk', 'glovebox', 0); box(6.05, 0.4, 5.3, 0.2, 0.06, 0.12, 'plas2', 'glovebox', 0.02)
    # geöffnete Abdeckung links unten: Relaisträger, Diagnosebuchse, Leitungen
    box(-2.0, 0.9, 1.4, 2.4, 0.3, 1.9, 'blk', None, 0.05); box(-2.35, 0.55, 2.1, 1.3, 0.3, 1.05, 'plas2', None, 0.05)
    for i in range(3): box(-2.75 + i * 0.42, 0.3, 2.55, 0.34, 0.36, 0.45, 'wht' if i == 1 else 'gry', None if i != 1 else 'relay', 0.03)
    box(-2.33, 0.1, 2.6, 0.24, 0.02, 0.2, 'lab', 'relay', 0); [box(-2.85 + i * 0.14, 0.32, 2.2, 0.08, 0.2, 0.22, ('red', 'blu', 'yel', 'grn', 'brn', 'red', 'wht', 'ora')[i], 'page:fuses', 0.01) for i in range(8)]; box(-2.35, 0.42, 2.12, 1.2, 0.06, 0.38, 'plas', 'page:fuses', 0.02)
    if e != 80:
        with group((-6.15, 0.1, 2.75), (14, 0, 0), 1.15): sheet(lambda u, v: ((u - 0.5) * (1.15 if v > 0.5 else 0.95), 0, v * 0.5), 6, 6, 'plas2', 'page:can', 0.35); [box(-0.42 + i * 0.12, -0.2, 0.1 + 0.2 * j, 0.05, 0.04, 0.1, 'brass', 'page:can', 0) for i in range(8) for j in range(2)]
    if e in (0, 10, 20):
        for w, c, d in ((0.0, 'ora', 0), (0.1, 'brn', 1.6)): tube([(-0.7 + t * 0.32 - 0.4, 0.45 + 0.06 * math.sin(t * 2.4 + d * 2), 1.75 + w * 0.3 + 0.10 * math.sin(t * 2.4 + d * 2 + 1.5) - t * 0.03) for t in range(-9, 6)], 0.07, c, 'can', res=6)
        conn(-0.85, 0.5, 1.5, 0.5, 0.36, 0.3, id='can', m='gry')
    tube([(-3.2, 0.7, 1.3), (-2.2, 0.55, 1.6), (-0.6, 0.6, 1.4), (0.5, 0.7, 1.6)], 0.14, 'rub', None, ribs=26)
    # Tür links mit Steuergerät hinter geöffneter Blende
    box(-7.7, -2.0, 1.5, 0.35, 5.5, 5.2, 'dash2', None, 0.2); box(-7.45, -2.2, 3.7, 0.35, 3.6, 0.5, D, None, 0.12); tube([(-7.35, -1.2, 5.3), (-7.2, -1.8, 5.35), (-7.35, -2.4, 5.3)], 0.08, 'trim')
    if e in (0, 10, 20): box(-7.5, -1.6, 2.35, 0.12, 1.7, 1.15, 'blk', None, 0.05); box(-7.4, -1.6, 2.5, 0.2, 1.3, 0.85, 'aluc' if e == 0 else 'plas', 'doorEcu', 0.05); box(-7.29, -1.6, 2.75, 0.02, 0.8, 0.35, 'lab', 'doorEcu', 0); conn(-7.3, -0.85, 2.65, 0.3, 0.4, 0.4, id='doorEcu', m='gry')
    # Pedale, Sitz, Teppich
    box(0, 3.4, -0.2, 17, 0.2, 7.0, fab, None, 0); box(0, 2.6, 0.3, 17, 0.2, 2.4, fab, None, 0, (38, 0, 0)); box(0, 0, -0.2, 17, 12, 0.2, fab, None, 0); [box(x, 1.8, 0.6, 0.55 if x != -2.6 else 0.4, 0.15, 0.8, 'rub', None, 0.05, (-25, 0, 0)) for x in ((-4.6, -3.7, -2.6) if not new else (-3.8, -2.6))]
    for s in (-1, 1): box(s * 3.8, -6.4, 0.2, 4.4, 4.4, 1.9, fab, None, 0.7)
    light((-6, -7, 13), (0, 0, 5), 5, 620, (1, 0.96, 0.9)); light((6, -8, 12), (1, 0, 4), 5, 480, (0.9, 0.95, 1)); light((-3, -4.5, 1.2), (-2.5, 0.5, 2.2), 1.6, 70, (1, 0.97, 0.92)); light((0, 4.6, 12), (0, 0, 5), 8, 420)
    camera((-0.1, -13.6, 8.6), (-0.45, 0.6, 4.3), 32)
if __name__ == '__main__':
    e = int(sys.argv[1]); out = sys.argv[2]; q = len(sys.argv) > 3 and sys.argv[3]; build(e); render(os.path.join(out, 'i_%d' % e), *((900, 480, 32) if q else (1600, 853, 44)), exposure=0.35)
