"""Unterboden auf der Hebebühne: Blick schräg von unten. Einheit 1 = 10 cm, x rechts, y nach hinten, Unterseite zeigt nach +z (umgedreht gebaut)."""
from lib import *
SPEC = dict(golf2=('fwd', 't', 'drum', 0, '#8f1b1b', 80), w124=('rwd', 'l', 'disc', 1, '#22355a', 80), golf3=('fwd', 't', 'drum', 1, '#0f5a4b', 90), e46=('rwd', 'l', 'disc', 2, '#9aa1a7', 0), a4=('awd', 'l', 'disc', 2, '#24282d', 10), astra=('fwd', 't', 'disc', 2, '#d5d8da', 10), focus=('fwd', 't', 'disc', 2, '#1450a0', 10), octavia=('awd', 't', 'disc', 3, '#5f686e', 10), golf8=('fwd', 't', 'disc', 2, '#b8921a', 20))

def wheel(x, y, s, id=None, drum=False, cal=None):
    """Rad von unten: Reifen, Innenseite mit Bremse"""
    with group((x, y, -0.6)):
        for i in range(5): ring(s * (-0.72 + i * 0.36), 0, 0, 2.55 if 0 < i < 4 else 2.4, 0.62 if 0 < i < 4 else 0.5, 'tyre', None, 'x')
        cyl(-0.95 if s > 0 else 0.95, 0, 0, 2.05, 1.9, 'plas2', None, 'x' if s > 0 else '-x', 60)
        for i in range(46): a = i * 2 * math.pi / 46; box(0, 3.1 * math.sin(a), 3.1 * math.cos(a) - 0.05, 1.7, 0.1, 0.12, 'tyre', None, 0.02, (math.degrees(-a), 0, 0))
        q = -s * 1.35
        if drum: cyl(q, 0, 0, 1.25, 0.6, 'iron', id, 'x' if s > 0 else '-x', 60, b=0.1); cyl(q - s * 0.05, 0, 0, 1.3, 0.1, 'steel', id, '-x' if s > 0 else 'x', 60)
        else:
            cyl(q, 0, 0, 1.62, 0.14, 'disc', id, 'x' if s > 0 else '-x', 72, b=0.02); cyl(q + s * 0.2, 0, 0, 1.62, 0.14, 'disc', id, 'x' if s > 0 else '-x', 72, b=0.02); cyl(q - s * 0.2, 0, 0, 0.85, 0.3, 'iron', id, 'x' if s > 0 else '-x', 50)
            with group((q + s * 0.1, 0, 0), (28, 0, 0)):
                box(0, 1.35, -0.72, 0.95, 0.75, 1.45, 'alu', cal or id, 0.12); cyl(-s * 0.75, 1.3, 0, 0.36, 0.4, 'alu', cal or id, 'x' if s > 0 else '-x', b=0.05); box(-s * 0.16, 1.2, -0.6, 0.12, 0.7, 1.2, 'rust', cal or id, 0.03); box(s * 0.36, 1.2, -0.6, 0.12, 0.7, 1.2, 'rust', cal or id, 0.03); bolt(-s * 0.55, 1.4, 0.75, 0.1, id=cal or id); bolt(-s * 0.55, 1.4, -0.85, 0.1, '-z', id=cal or id)
                tube([(-s * 0.9, 1.4, 0.3), (-s * 1.6, 1.8, 0.7), (-s * 2.3, 1.2, 0.5)], 0.1, 'rub')

def arm(x0, y0, x1, y1, z=0.2, w=0.7, m='iron'):
    d = math.hypot(x1 - x0, y1 - y0); a = math.degrees(math.atan2(y1 - y0, x1 - x0))
    with group((x0, y0, z), (0, 0, a)): box(d / 2, 0, 0, d, w, 0.22, m, None, 0.08); box(d / 2, 0, 0.2, d * 0.8, w * 0.35, 0.12, m, None, 0.05); cyl(0, 0, -0.1, 0.38, 0.5, 'rub'); cyl(d, 0, -0.05, 0.3, 0.45, 'steel')

def build(n):
    reset(); drv, lay, rear, kat, col, era = SPEC[n]; world(0.22); mat('tyre', '#17181a', 0, 0.82, 0.3, 70, dirt=0.4); mat('disc', '#8d9195', 1, 0.34, 0.12, 90, var=0.25); uc = mat('uc', '#2f3236', 0, 0.85, 0.9, 38, dirt=0.4); P = mat('paint', col, 0.2, 0.35, coat=0.6)
    # Bodenblech mit Sicken, Schweller, Tunnel
    def fl(u, v):
        x = -7.2 + 14.4 * u; y = -19 + 41 * v; z = -0.55 + 0.1 * (math.sin(x * 2.6) > 0.55) * (abs(x) > 1.6) - (1.3 * math.exp(-(x / 1.25) ** 4))
        if y < -9.5: z -= 2.2 * min(1, (-9.5 - y) / 1.5)
        return (x, y, z)
    sheet(fl, 150, 90, uc)
    for s in (-1, 1):
        box(s * 7.3, 1.4, -1.0, 0.7, 19, 0.85, P, None, 0.15); box(s * 4.4, 1.0, -0.6, 0.9, 38, 0.55, uc, None, 0.1); box(s * 8.1, 1.4, -1.6, 0.9, 19, 0.6, P, None, 0.2)
        for i in range(8): cyl(s * 5.9, -6 + i * 2.2, -0.46, 0.28, 0.06, 'rub')
    box(0, -19.6, -1.6, 15.6, 1.3, 1.5, P if era else 'plas', None, 0.4); box(0, 22.4, -1.6, 15.6, 1.3, 1.5, P if era else 'plas', None, 0.4)
    fx, fy, ry = 6.7, -13.2, 13.0
    for s in (-1, 1):
        wheel(s * 6.9, fy, s, 'padsFront'); wheel(s * 6.9, ry, s, 'caliper' if s > 0 else ('bearing' if n not in ('golf2', 'golf3') else None), rear == 'drum')
        # s>0 ist hinten rechts (Blick von unten: Fahrzeug gespiegelt)
    # Vorderachse
    box(0, -11.6, 0.0, 8.6, 1.5, 0.5, 'iron', None, 0.15); box(0, -14.6, -0.1, 7.6, 1.0, 0.4, 'iron', None, 0.12)
    for s in (-1, 1): arm(s * 3.6, -11.4, s * 5.3, -13.2, 0.15); arm(s * 3.7, -14.4, s * 5.3, -13.2, 0.12, 0.5); tube([(s * 3.5, -12.3, 0.45), (s * 5.4, -12.4, 0.35)], 0.14, 'steel'); tube([(s * 2.0, -15.6, 0.1), (s * 5.0, -15.2, 0.0), (s * 5.3, -13.8, -0.2)], 0.17, 'iron')
    cyl(-3.4, -12.3, 0.45, 0.3, 6.8, 'alu', None, 'x'); [tube([(s * 3.4, -12.3, 0.45), (s * 4.4, -12.32, 0.43)], 0.32, 'rub', ribs=8) for s in (-1, 1)]
    # Motor und Getriebe von unten
    long = lay == 'l'
    if long:
        box(0, -15.2, -0.6, 3.0, 5.2, 1.0, 'alu', None, 0.3); box(0, -14.2, 0.35, 2.6, 2.2, 0.5, 'alu', None, 0.2); cyl(0.9, -13.4, 0.8, 0.16, 0.1, 'steel', n=6)
        cyl(0, -12.5, -0.2, 1.6, 0.6, 'alu', None, 'y', 50); cyl(0, -11.9, -0.2, 1.5, 3.2, 'alu', None, 'y', 44, r2=0.95); cyl(0, -8.7, -0.2, 0.9, 1.8, 'alu', None, 'y', 40, r2=0.6)
        for i in range(8): box(0, -11.4 + i * 0.4, 0.9 - i * 0.05, 2.2 - i * 0.1, 0.07, 0.3, 'alu', None, 0.02)
        box(0, -8.0, 0.35, 5.6, 1.0, 0.3, 'iron', None, 0.1)
    else:
        box(-1.6, -14.0, -0.7, 5.0, 2.6, 1.2, 'alu' if era != 80 else 'plas', None, 0.35); cyl(1.0, -13.6, -0.2, 1.5, 0.6, 'alu', None, 'x', 50); cyl(1.6, -13.6, -0.2, 1.4, 2.4, 'alu', None, 'x', 44, r2=0.9); cyl(0.6, -12.6, -0.05, 1.05, 1.7, 'alu', None, 'x', 44, b=0.15); cyl(-2.6, -14.0, 0.5, 0.18, 0.1, 'steel', n=6)
        for i in range(6): box(1.9 + i * 0.32, -13.6, 0.9 - i * 0.07, 0.07, 1.8, 0.35, 'alu', None, 0.02)
        tube([(-0.6, -12.0, 0.2), (-0.7, -10.8, 0.3), (-0.7, -9.6, 0.1)], 0.2, 'iron')
    # Antriebswellen
    if drv != 'rwd':
        for s in (-1, 1):
            k = 'cv' if drv == 'fwd' else None; y = -12.6 if not long else -11.2; x0 = 2.4 if s > 0 else (0.6 if not long else 1.2); x0 = x0 if s > 0 else -x0
            tube([(x0, y, 0.0), (s * 5.4, -13.1, -0.2)], 0.17, 'steel', k)
            for a, b, f in ((x0, x0 + s * 1.0, 1), (s * 5.4, s * 4.4, 1)):
                for i in range(6): t = i / 5; X = a + (b - a) * t; Y = y + (-13.1 - y) * abs((X - x0) / (s * 5.4 - x0)); ring(X, Y, -0.02 - 0.18 * abs((X - x0) / (s * 5.4 - x0)), 0.5 - 0.26 * t, 0.09, 'rub', k, 'x')
                cyl(a, y if a == x0 else -13.1, 0 if a == x0 else -0.2, 0.55, 0.35, 'iron', k, '-x' if (s > 0) == (a == x0) else 'x')
    if drv != 'fwd':
        k = 'hardy' if drv == 'rwd' else None; y0 = -6.9 if long else -10.6; yd = 11.2
        cyl(0, y0, -0.2, 0.62, 0.35, 'iron', k, 'y'); cyl(0, y0 + 0.35, -0.2, 0.86, 0.34, 'rub', k, 'y', 6 if True else 40, b=0.12)
        for i in range(6): a = i * math.pi / 3; cyl(0.56 * math.cos(a), y0 + 0.2, -0.2 + 0.56 * math.sin(a), 0.11, 0.7, 'zinc', k, 'y', 6)
        cyl(0, y0 + 0.75, -0.2, 0.5, (2 - y0) - 0.8, 'iron', k, 'y', 48); cyl(0, 2.0, -0.2, 0.75, 0.5, 'rub', k, 'y'); box(0, 2.25, 0.2, 3.4, 0.5, 0.25, 'steel', k, 0.06); [bolt(s * 1.4, 2.25, 0.45, 0.13, id=k) for s in (-1, 1)]; cyl(0, 2.5, -0.2, 0.5, yd - 3.9, 'iron', k, 'y', 48); cyl(0, yd - 1.4, -0.2, 0.62, 0.4, 'steel', k, 'y')
        cyl(0, yd - 1.0, -0.2, 0.8, 0.9, 'alu', None, 'y', b=0.1); box(0, yd + 0.9, -1.1, 2.2, 2.2, 1.7, 'alu', None, 0.4); cyl(-1.5, yd + 0.9, -0.2, 0.75, 3.0, 'alu', None, 'x', b=0.1); 
        for i in range(7): box(0, yd + 0.1 + i * 0.27, 0.55, 1.9, 0.06, 0.18, 'alu', None, 0.02)
        for s in (-1, 1): tube([(s * 1.4, yd + 0.9, -0.2), (s * 5.4, 13.0, -0.3)], 0.17, 'steel'); [ring(s * (1.6 + i * 0.18), yd + 0.9 + 0.05 * i, -0.2, 0.52 - 0.05 * i, 0.09, 'rub', None, 'x') for i in range(6)]; [ring(s * (5.2 - i * 0.18), 13.0, -0.3, 0.52 - 0.05 * i, 0.09, 'rub', None, 'x') for i in range(6)]
    if n == 'octavia':
        with group((0, 11.2 - 1.6, -0.2)): cyl(0, -0.9, 0, 1.05, 1.3, 'aluc', 'HX', 'y', 50, b=0.12); box(1.1, -0.3, 0.1, 0.8, 0.8, 0.6, 'aluc', 'HX', 0.1); cyl(1.5, -0.3, 0.4, 0.34, 1.1, 'plas2', 'HX', 'x', 32); conn(2.7, -0.3, 0.3, 0.4, 0.34, 0.34, (0, 90, 0), 'HX', 'gry'); tube([(3.1, -0.3, 0.45), (3.6, 0.6, 0.3), (3.5, 2.2, -0.3)], 0.07, 'rub', 'HX')
    # Hinterachse
    if rear == 'drum' or (drv == 'fwd' and n != 'golf8'):
        box(0, 11.6, -0.1, 10.4, 0.9, 0.55, 'iron', None, 0.2)
        for s in (-1, 1): arm(s * 4.6, 7.6, s * 5.1, 13.0, 0.0, 0.8); cyl(s * 4.3, 13.6, -1.2, 0.5, 1.2, 'iron'); [ring(s * 3.9, 12.6, -0.9 + i * 0.28, 0.62, 0.1, 'blu' if False else 'iron') for i in range(5)]
    else:
        box(0, 9.2, 0.0, 9.0, 0.9, 0.5, 'iron', None, 0.15); box(0, 14.8, 0.0, 8.4, 0.9, 0.5, 'iron', None, 0.15)
        for s in (-1, 1): arm(s * 3.6, 14.6, s * 5.4, 13.6, 0.15, 0.7); arm(s * 3.8, 9.4, s * 5.4, 12.4, 0.12, 0.5); arm(s * 5.3, 7.2, s * 5.5, 12.4, 0.05, 0.6); [ring(s * 4.5, 14.1, -0.9 + i * 0.26, 0.6, 0.1, 'iron') for i in range(5)]
    # Raddrehzahlsensor hinten links
    if n not in ('golf2', 'golf3'):
        s = -1; cyl(s * 5.15, 12.55, 0.25, 0.2, 0.5, 'plas2', 'WHL'); box(s * 5.15, 12.4, 0.65, 0.55, 0.6, 0.3, 'plas2', 'WHL', 0.06); tube([(s * 5.15, 12.2, 0.8), (s * 4.7, 11.0, 0.75), (s * 4.9, 9.0, 0.45), (s * 4.4, 7.2, 0.2), (s * 4.0, 5.8, 0.0)], 0.1, 'rub', 'WHL'); conn(s * 4.0, 5.7, 0.0, 0.5, 0.6, 0.3, id='WHL', m='gry'); cyl(s * 5.2, 13.0, -0.3, 0.95, 0.35, 'steel', 'bearing', '-x', 50)
    else: cyl(-5.2, 13.0, -0.4, 0.7, 0.35, 'steel', None, '-x', 50)
    # Abgasanlage
    ex = 1.75 if drv != 'fwd' else 0.0; ez = 0.0 if drv != 'fwd' else -0.35; tube([(ex * 0.8 if long else -0.7, -10.6 if not long else -12.8, 0.1), (ex, -9.0, ez), (ex, -7.8, ez)], 0.3, 'rust', 'exhaust' if not kat else None)
    def can(y, w, l, id, m='heat'): 
        cyl(ex, y, ez, 0.32, 0.6, m, id, 'y', r2=w); cyl(ex, y + 0.6, ez, w, l, m, id, 'y', 60, b=0.05); cyl(ex, y + 0.6 + l, ez, w, 0.6, m, id, 'y', r2=0.32); [ring(ex, y + 0.6 + l * t, ez, w, 0.05, m, id, 'y') for t in (0.03, 0.97)]
    y = -7.8
    if kat: can(y, 0.85, 1.9 if kat < 3 else 1.6, 'cat'); y += 3.1 if kat < 3 else 2.8
    if kat == 3: can(y, 1.0, 3.0, 'DPF', 'aluc'); tube([(ex + 0.9, y + 0.5, ez), (ex + 1.5, y + 0.8, 0.3), (ex + 1.9, y + 1.8, 0.2)], 0.07, 'steel', 'DPF'); tube([(ex + 0.9, y + 3.7, ez), (ex + 1.5, y + 3.3, 0.3), (ex + 2.0, y + 2.2, 0.2)], 0.07, 'steel', 'DPF'); box(ex + 2.1, y + 2.0, 0.0, 0.5, 0.7, 0.4, 'plas2', 'DPF', 0.06); y += 4.2
    if kat == 2:
        with group((ex + 0.25, y + 0.15, ez + 0.2), (0, 40, 0)): cyl(0, 0, 0, 0.15, 0.3, 'steel', 'O2B'); cyl(0, 0, 0.3, 0.21, 0.18, 'zinc', 'O2B', n=6); cyl(0, 0, 0.48, 0.14, 0.7, 'steel', 'O2B'); cyl(0, 0, 1.18, 0.12, 0.2, 'rub', 'O2B')
        tube([(ex + 1.2, y + 0.15, 1.2), (ex + 2.0, y - 0.2, 1.0), (ex + 2.4, y - 1.4, 0.2), (ex + 2.2, y - 2.6, -0.2)], 0.09, 'gry', 'O2B')
    side = 3.4; tube([(ex, y, ez), (ex, y + 2.2, ez), (ex, 5.4, ez)], 0.32, 'rust', 'exhaust'); cyl(ex, 5.4, ez, 0.8, 2.6, 'heat', 'exhaust', 'y', 50, b=0.12); tube([(ex, 8.0, ez), (ex + 0.5, 9.4, 0.7), (side - 0.4, 11.6, 0.95), (side - 0.2, 14.4, 0.4), (side, 16.4, 0.0), (side, 17.6, -0.1)], 0.32, 'rust', 'exhaust'); 
    with group((side - 1.0, 18.0, -0.1), (0, 0, 90)): box(0, 0, -0.9, 2.6, 5.0, 1.5, 'heat', 'exhaust', 0.6)
    tube([(side + 0.8, 19.2, -0.1), (side + 1.1, 20.6, 0.0), (side + 1.1, 23.2, 0.1)], 0.34, 'steel', 'exhaust'); [ring(ex, yy, ez, 0.36, 0.07, 'steel', 'exhaust', 'y') for yy in (y + 0.4, 5.1)]
    for yy, xx in ((4.6, ex), (8.6, ex + 0.2)): tube([(xx - 0.8, yy, -0.4), (xx - 0.6, yy, 0.1), (xx, yy, 0.35)], 0.07, 'steel'); ring(xx - 0.8, yy, -0.3, 0.22, 0.09, 'rub', None, 'y')
    # Tank mit Pumpe, Filter
    tx = -3.0 if drv != 'fwd' else 0; tw = 5.0 if drv != 'fwd' else 0
    box(-3.6, 5.6, -0.7, 5.2, 5.0, 1.35, 'plas', None, 0.5); [box(-3.6, 4.0 + i * 1.6, 0.6, 5.0, 0.16, 0.1, 'steel', None, 0.03) for i in range(3)]
    if n != 'golf2': cyl(-4.4, 5.7, 0.62, 0.95, 0.14, 'plas2', 'FP', n=50); ring(-4.4, 5.7, 0.72, 0.85, 0.09, 'plas2', 'FP'); conn(-4.4, 5.7, 0.76, 0.6, 0.44, 0.36, id='FP', m='gry'); tube([(-4.0, 5.3, 0.8), (-3.2, 4.4, 1.0), (-2.2, 3.4, 0.6), (-2.3, 0.4, 0.2)], 0.1, 'rub', 'FP'); [bolt(-4.4 + 0.85 * math.cos(a), 5.7 + 0.85 * math.sin(a), 0.74, 0.07, id='FP') for a in (0.5, 1.6, 2.7, 3.8, 4.9, 6.0)]
    cyl(-2.9, -1.6, 0.05, 0.42, 1.9, 'aluc', 'filter', 'y', 44, b=0.08); ring(-2.9, -0.6, 0.05, 0.43, 0.06, 'steel', 'filter', 'y'); [tube([(-2.9, a, 0.05), (-2.9, b, 0.05), (-2.6, c, -0.1)], 0.1, 'plas2', 'filter') for a, b, c in ((-1.6, -2.3, -4.6), (0.3, 1.0, 2.6))]
    for i in range(3): tube([(-3.7 - i * 0.22, -10, -0.05), (-3.7 - i * 0.22, -4, 0.0), (-3.7 - i * 0.22, 2.0, 0.0)], 0.06, 'grn' if i == 1 else 'steel')
    # Bremsflüssigkeit: Leitungen und Entlüfter
    for s in (-1, 1): tube([(s * 3.0, -10.4, 0.1), (s * 4.2, -11.6, 0.6), (s * 4.7, -12.3, 0.5)], 0.08, 'steel', 'fluid'); box(s * 3.0, -10.3, 0.0, 0.4, 0.5, 0.3, 'brass', 'fluid', 0.05)
    light((-14, -10, 20), (0, -4, 0), 10, 5200, (1, 0.96, 0.9)); light((16, 6, 18), (0, 2, 0), 8, 3800, (0.88, 0.94, 1)); light((0, 26, 16), (0, 8, 0), 10, 2600); light((0, -28, 12), (0, -10, 0), 8, 1800)
    loc, tgt = Vector((15, 2.5, 55)), Vector((0.35, 1.5, 0)); camera(loc, tgt, 47); f = (tgt - loc).normalized(); rt = Vector((0, 1, 0)); rt = (rt - f * rt.dot(f)).normalized(); up = rt.cross(f)
    bpy.context.scene.camera.rotation_euler = Matrix((rt, up, -f)).transposed().to_euler()

if __name__ == '__main__':
    n = sys.argv[1]; out = sys.argv[2]; q = len(sys.argv) > 3 and sys.argv[3]; build(n); render(os.path.join(out, 'u_' + n), *((900, 500, 32) if q else (1600, 889, 40)), exposure=0.3)
