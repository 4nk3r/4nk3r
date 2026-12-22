"""Motorräume: gemeinsame Karosserie, Aggregate je Bauart. Einheit 1 = 10 cm. x rechts, y nach hinten, z hoch."""
from lib import *

SPEC = dict(
    golf2=dict(n=4, lay='t', mix='carb', col='#8f1b1b', era=80), w124=dict(n=4, lay='l', mix='ke', col='#22355a', era=80), golf3=dict(n=4, lay='t', mix='mono', col='#0f5a4b', era=90),
    e46=dict(n=6, lay='l', mix='mpi', col='#9aa1a7', era=0), astra=dict(n=4, lay='t', mix='mpit', col='#d5d8da', era=10), a4=dict(n=4, lay='l', mix='di', col='#24282d', era=10),
    focus=dict(n=3, lay='t', mix='di', col='#1450a0', era=10), octavia=dict(n=4, lay='t', mix='cr', col='#5f686e', era=10), golf8=dict(n=4, lay='t', mix='di', col='#b8921a', era=20, cool=True))

def bay(S):
    P = mat('paint', S['col'], 0.25 if S['era'] else 0.05, 0.32, coat=0.7, dirt=0.3)
    # Radhäuser, Spritzwand, Längsträger
    for s in (-1, 1):
        sheet(lambda u, v: (s * (7.4 - 1.6 * math.sin(min(1, v * 1.15) * math.pi / 2) ** 2 + 0.25 * math.sin(u * 3.1)), -5.2 + u * 10.4, 5.9 - v * 5.6), 24, 24, P, thick=0.05)
        cyl(s * 5.35, 1.6, 0, 1.25, 4.55, P, b=0.25, r2=1.02); cyl(s * 5.35, 1.6, 4.55, 0.78, 0.14, 'iron', b=0.04); cyl(s * 5.35, 1.6, 4.66, 0.42, 0.22, 'rub', b=0.08); bolt(s * 5.35, 1.6, 4.88, 0.14)
        for a in (30, 150, 270): bolt(s * 5.35 + 0.6 * math.cos(math.radians(a)), 1.6 + 0.6 * math.sin(math.radians(a)), 4.69, 0.09)
        box(s * 4.9, -1, 0.2, 0.9, 9.6, 1.0, P, r=0.12); box(s * 6.9, 0, 5.7, 0.55, 10.6, 0.16, P, r=0.06)
        for i in range(6): bolt(s * 6.9, -4.5 + i * 1.8, 5.86, 0.07, m='steel')
    box(0, 5.1, 0, 14.4, 0.25, 6.0, P, r=0.08); box(0, 4.75, 5.55, 14.2, 0.9, 0.22, 'plas', r=0.08)
    box(0, 4.9, 1.0, 9.4, 0.35, 4.2, mat('mat', '#2b2b2b', 0, 0.95, 0.9, 22), r=0.15)
    box(0, -5.35, 4.95, 14.2, 0.75, 0.3, P if S['era'] < 100 and S['era'] else 'plas', r=0.08); box(0, -5.35, 0, 14.2, 0.5, 0.7, P, r=0.08)
    for i in range(7): bolt(-6 + i * 2, -5.35, 5.25, 0.07, m='steel')
    box(0, 0, -1.4, 90, 90, 0.1, mat('ground', '#24272b', 0, 0.75, 0.2, 9), r=0); box(0, 0, -1.2, 15, 11, 0.1, mat('floor', '#15171a', 0, 0.8, 0.4, 12), r=0); box(0, 1.2, -0.95, 11, 0.7, 0.4, 'iron'); box(0, -3.0, -0.95, 10, 0.6, 0.4, 'iron')
    for s in (-1, 1): tube([(s * 1.8, 0.8, 0.2), (s * 3.6, 1.0, -0.1), (s * 5.6, 1.2, -0.2)], 0.2, 'iron'); cyl(s * 3.4, 1.0, -0.05, 0.42, 0.5, 'rub', None, 'x' if s > 0 else '-x', r2=0.3)
    # Kühler, Lüfter
    box(0.6, -4.85, 0.8, 8.6, 0.42, 3.9, 'alu', None, 0.05)
    for i in range(42): box(-3.5 + i * 0.2, -4.6, 1.0, 0.035, 0.12, 3.4, 'aluc', None, 0)
    for s in (-1, 1): box(0.6 + s * 4.4, -4.85, 0.75, 0.45, 0.55, 4.0, 'plas', None, 0.1)
    box(0.6, -4.42, 0.9, 7.6, 0.16, 3.6, 'plas', None, 0.05); cyl(0.2, -4.4, 2.7, 1.55, 0.34, 'plas', None, 'y', 64)
    for i in range(7):
        a = i * 2 * math.pi / 7
        with group((0.2, -4.08, 2.7), (0, math.degrees(a), 0)): box(0.85, 0, -0.18, 1.2, 0.05, 0.42, 'plas2', None, 0.02, (28, 0, 0))
    cyl(0.2, -4.15, 2.7, 0.4, 0.3, 'plas2', None, 'y'); ring(0.2, -4.0, 2.7, 1.5, 0.05, 'plas', axis='y')
    # Scheinwerfer von innen
    for s, k in ((-1, 'LPR'), (1, 'LPL')):
        box(s * 5.75, -4.75, 2.4, 2.3, 1.1, 1.9, 'plas', k, 0.25); cyl(s * 5.6, -4.2, 3.35, 0.62, 0.32, 'plas2', k, 'y'); cyl(s * 5.6, -3.9, 3.35, 0.36, 0.2, 'gry', k, 'y'); conn(s * 5.6, -3.66, 3.2, 0.34, 0.24, 0.3, id=k)
    cyl(-6.15, -2.9, 5.0, 0.16, 0.1, 'brass', 'gpLight'); bolt(-6.15, -2.9, 5.1, 0.12, id='gpLight', m='steel'); box(-6.15, -2.9, 4.94, 0.42, 0.42, 0.06, 'cop', 'gpLight', 0.02); tube([(-6.15, -2.7, 5.02), (-6.1, -3.2, 4.6), (-5.7, -3.6, 3.6)], 0.055, 'brn', 'gpLight')
    conn(-4.55, -3.75, 4.35, 0.46, 0.34, 0.3, (0, 0, 20), 'plugLight', 'gry', [(-4.7, -3.9, 4.0), (-5.4, -3.8, 3.5)])
    # Batterie und Sicherungen
    box(5.55, -1.7, 2.0, 2.5, 1.85, 0.25, 'plas'); box(5.55, -1.7, 2.2, 2.35, 1.7, 1.75, 'plas2' if S['era'] >= 10 else 'blk', 'battery', 0.07); box(5.55, -1.7, 3.9, 2.4, 1.75, 0.2, 'plas2', 'battery', 0.05); box(5.55, -2.56, 2.75, 1.6, 0.02, 0.85, 'lab', 'battery', 0); text('12 V  %s Ah' % S['ah'], 5.55, -2.58, 3.2, 0.32, 'blk', (90, 0, 0))
    for i in range(6): cyl(4.75 + i * 0.32, -1.7, 4.1, 0.1, 0.03, 'plas', 'battery')
    for x, m in ((4.75, 'red'), (6.35, 'plas')): cyl(x, -1.05, 4.05, 0.13, 0.28, 'steel', 'battery', r2=0.11); box(x, -0.95, 4.12, 0.36, 0.5, 0.2, 'zinc', 'battery', 0.04); box(x, -0.75, 4.3, 0.4, 0.42, 0.12, m, 'battery', 0.04)
    tube([(6.35, -0.7, 4.2), (6.5, 0.0, 3.9), (6.3, 0.5, 3.2), (6.0, 0.7, 2.0)], 0.1, 'rub'); tube([(4.75, -0.7, 4.2), (4.6, -0.1, 4.25), (4.1, 0.2, 3.6), (3.6, 0.2, 2.6)], 0.11, 'red' if S['era'] >= 0 else 'rub')
    box(-5.7, -1.3, 3.0, 1.7, 2.5, 0.85, 'plas', 'page:fuses', 0.08); box(-5.7, -1.3, 3.85, 1.6, 2.4, 0.32, 'plas2', 'page:fuses', 0.1); 
    for i in range(4): box(-5.7, -2.1 + i * 0.52, 4.17, 1.2, 0.08, 0.02, 'plas', 'page:fuses', 0.005)
    for i in range(5): tube([(-5.0, -2.2 + i * 0.4, 3.3), (-4.5, -2 + i * 0.35, 3.1), (-4.1, -0.4 + i * 0.15, 2.9), (-3.6, 1.6, 3.1)], 0.05, 'rub')
    # Bremskraftverstärker, Ausgleichsbehälter
    with group((4.0, 4.55, 4.0)): cyl(0, 0, 0, 1.2, 0.75, 'plas2', None, '-y', 60, r2=0.95, b=0.1); cyl(0, -0.72, 0, 0.3, 1.0, 'alu', 'fluid', '-y'); box(0, -1.25, 0.25, 0.75, 0.95, 0.65, 'tank', 'fluid', 0.12); cyl(0, -1.3, 0.9, 0.3, 0.2, 'yel' if S['era'] else 'plas', 'fluid', n=28)
    cyl(-4.6, 3.6, 3.1, 0.85, 1.2, 'tank', None, b=0.3); ring(-4.6, 3.6, 3.7, 0.85, 0.035, 'tank'); cyl(-4.6, 3.6, 4.3, 0.36, 0.26, 'blu' if S['era'] else 'plas', n=24); tube([(-4.6, 2.75, 3.3), (-4.2, 2.0, 3.1), (-3.4, 1.4, 3.0)], 0.13, 'rub', clamps=True)
    cyl(-6.3, -4.0, 4.2, 0.24, 0.5, 'tank'); cyl(-6.3, -4.0, 4.7, 0.3, 0.14, 'blu', n=20)
    return P

def coil(x, y, z, id, era):
    box(x, y, z, 0.42, 0.62, 0.36, 'plas2', id, 0.06); box(x, y + 0.22, z + 0.34, 0.34, 0.24, 0.16, 'plas', id, 0.03); cyl(x, y - 0.05, z - 0.25, 0.16, 0.26, 'rub', id); bolt(x + 0.14, y - 0.24, z + 0.36, 0.05, id=id); conn(x, y + 0.42, z + 0.08, 0.26, 0.2, 0.16, (-90, 0, 0), id, 'gry')

def block(S):
    """Rumpfmotor entlang x, Vorderseite -y, Riementrieb bei -x"""
    n = S['n']; L = 1.05 * n + 0.55; S['L'] = L; era = S['era']; X = [(-(n - 1) / 2 + i) * 1.05 for i in range(n)]; S['X'] = X; bm = 'iron' if era < 100 and (era >= 80 or S['mix'] == 'cr') else 'alu'
    box(0, 0, 0.0, L, 1.75, 1.9, bm, 'pistons', 0.1); box(0, -0.05, -0.75, L * 0.94, 1.6, 0.8, 'alu' if era != 80 else 'plas', None, 0.18); 
    for x in X: cyl(x, -0.86, 1.15, 0.36, 0.06, bm, 'pistons', '-y', 36, b=0.03); 
    for i in range(6): box(-L / 2 + 0.35 + i * (L - 0.7) / 5, -0.9, 0.15, 0.09, 0.08, 1.55, bm, 'pistons', 0.03)
    for x in X[::2]: cyl(x + 0.52, -0.88, 0.7, 0.15, 0.05, 'zinc', None, '-y')
    box(0, 0, 1.9, L + 0.06, 1.8, 0.04, 'steel', None, 0); box(0, 0, 1.94, L + 0.02, 1.8, 0.85, 'alu', 'head', 0.08)
    for i in range(n + 1): bolt(-L / 2 + 0.25 + i * (L - 0.5) / n, -0.78, 2.79, 0.075, id='head')
    # Riementrieb
    xb = -L / 2 - 0.02; pulley(xb, -0.15, 0.35, 0.62, 0.3, '-x', 5); pulley(xb, -1.35, 1.6, 0.36, 0.3, '-x', 5); pulley(xb, 0.75, 1.55, 0.44, 0.26, '-x', 5, 'alu')
    if S['mix'] != 'cr' or True: box(xb - 0.05, 0.1, 1.95, 0.28, 1.7, 1.35, 'plas', None, 0.2)
    pts = [(-0.15, -0.3), (-0.72, 0.1), (-1.73, 1.55), (-1.45, 1.98), (-0.6, 1.9), (0.7, 2.02), (1.2, 1.6), (0.45, 0.2), (-0.15, -0.3)]; bm_ = bmesh.new(); r = [[bm_.verts.new((xb - 0.03 - w * 0.24, y, z)) for w in (0, 1)] for y, z in pts[:-1]]
    for i in range(len(r)): a, b = r[i], r[(i + 1) % len(r)]; bm_.faces.new((a[0], a[1], b[1], b[0]))
    me = bpy.data.meshes.new('belt'); bm_.to_mesh(me); bm_.free(); o = obj(me, 'rub'); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = 0.05
    # Generator, Starter, Thermostat, Sensoren
    with group((xb + 0.55, -1.35, 1.6)):
        cyl(-0.42, 0, 0, 0.62, 0.95, 'alu', 'generator', 'x', 48, b=0.08)
        for i in range(16): a = i * math.pi / 8; box(0.54, 0.4 * math.sin(a), 0.4 * math.cos(a) - 0.05, 0.03, 0.05, 0.1, 'blk', 'generator', 0)
        for i in range(22): a = i * 2 * math.pi / 22; box(0.05, 0.62 * math.sin(a), 0.62 * math.cos(a) - 0.03, 0.5, 0.05, 0.06, 'alu', 'generator', 0.01)
        cyl(0.5, 0.0, 0.35, 0.12, 0.2, 'plas', 'generator', 'x'); cyl(0.55, -0.05, 0.42, 0.07, 0.3, 'cop', 'genCable', 'x'); 
    tube([(xb + 1.3, -1.4, 2.0), (xb + 1.7, -1.55, 1.95), (xb + 2.3, -1.4, 1.5), (xb + 2.9, -1.25, 1.0)] if S['lay'] == 't' else [(xb + 1.3, -1.4, 2.0), (xb + 1.35, -1.75, 2.35), (xb + 1.0, -2.3, 2.3), (xb + 0.6, -2.8, 1.7)], 0.09, 'red', 'genCable'); cyl(xb + 1.3, -1.4, 1.9, 0.14, 0.16, 'red', 'genCable')
    with group((L / 2 - 1.75, -1.3, 0.42)):
        cyl(0, 0, 0, 0.46, 1.25, 'iron', 'starter', 'x', 44, b=0.06); cyl(1.25, 0, 0, 0.4, 0.5, 'alu', 'starter', 'x', 40, b=0.05); cyl(0.1, 0, 0.55, 0.26, 0.95, 'steel', 'starter', 'x', 30, b=0.03); cyl(0.02, 0, 0.62, 0.06, 0.18, 'cop', 'starter', '-x'); cyl(0.02, -0.12, 0.48, 0.05, 0.14, 'cop', 'starter', '-x'); ring(0.35, 0, 0, 0.465, 0.02, 'steel', 'starter', 'x')
    lg = S['lay'] == 'l'; tx = -L / 2 - 0.42 if lg else L / 2 + 0.27
    with group((tx, -0.35, 2.3)): box(0, 0, -0.3, 0.5, 0.75, 0.75, 'alu', 'thermostat', 0.12); cyl(0.08, -0.36, 0.1, 0.28, 0.35, 'alu', 'thermostat', '-y'); bolt(0.2, -0.38, -0.22, 0.06, '-y', id='thermostat')
    if S['mix'] != 'carb': cy = 0.95 if S['mix'] == 'ke' else -0.05; cyl(tx + 0.06, cy, 2.74, 0.12, 0.2, 'brass', 'CTS'); conn(tx + 0.06, cy, 2.92, 0.3, 0.26, 0.24, id='CTS', m='blu', wire=[(tx, 0.1, 3.4), (tx + (0.5 if lg else -0.5), 0.7, 3.4), (0, 1.75, 3.0)])
    if S['mix'] not in ('carb', 'mono'):
        q = (-1.35, -2.75, 1.15) if lg else (L / 2 - 0.2, -0.9, 1.45)
        if lg: box(q[0], q[1] + 0.1, 0.4, 0.3, 0.12, 0.95, 'steel', None, 0.02); tube([(q[0], q[1] + 0.2, q[2]), (q[0] + 0.5, -1.6, 0.6), (q[0] + 0.8, -0.9, 0.3)], 0.06, 'rub', 'CKP')
        cyl(*q, 0.14, 0.2, 'plas2', 'CKP', '-y'); conn(q[0], q[1] - 0.14, q[2] - 0.12, 0.34, 0.26, 0.3, (90, 0, 0), 'CKP', 'gry'); tube([(q[0], q[1] - 0.6, q[2]), (q[0] + (-0.3 if lg else 0.4), q[1] - 0.8, q[2] + 0.4), (q[0] + (-0.5 if lg else 0.6), q[1] - 0.2, q[2] + 1.2)], 0.055, 'rub', 'CKP')
    # Getriebe
    with group((L / 2 + 0.05, 0.05, 0.4)): cyl(0, 0, 0, 1.15, 0.5, 'alu', None, 'x', 60, b=0.05, r2=1.05); cyl(0.5, 0.0, 0.0, 1.0, 1.7, 'alu', None, 'x', 40, r2=0.68, b=0.1); 
    for i in range(12): a = i * math.pi / 6; bolt(L / 2 + 0.02, 0.05 + 1.1 * math.sin(a), 0.4 + 1.1 * math.cos(a), 0.06, 'x')
    for i in range(5): box(L / 2 + 0.9 + i * 0.28, 0.05, 1.18 - i * 0.05, 0.05, 1.0, 0.2, 'alu', None, 0.02)
    # Masseband
    ms = [(-0.2, -0.95, 1.0), (-0.5, -1.9, 1.5), (-0.9, -2.9, 1.3), (-1.2, -3.7, 0.95)] if lg else [(L / 2 + 1.1, -0.65, 1.15), (L / 2 + 1.5, -1.1, 1.35), (L / 2 + 1.95, -1.5, 1.2), (4.15 if S['n'] > 3 else 4.0, -1.8, 1.3)]
    tube(ms, 0.1, 'cop', 'engStrap', ribs=26)
    for p in (ms[0], ms[-1]): box(*p, 0.4, 0.4, 0.05, 'cop', 'engStrap', 0.02); bolt(p[0], p[1], p[2] + 0.05, 0.11, id='engStrap')
    # Kühlmittelschlauch oben
    tube([(L / 2 + 0.35, -1.05, 2.4), (L / 2 + 0.45, -1.8, 2.6), (L / 2 + 0.3, -2.8, 3.0), (L / 2 + 0.55, -3.7, 2.95), (L / 2 + 0.6, -4.7, 2.9)] if S['lay'] == 't' else [(tx + 0.08, -1.05, 2.4), (tx, -1.5, 2.55), (tx - 0.7, -1.7, 2.7), (tx - 1.6, -1.6, 2.7)], 0.22, 'rub', None, clamps=True)
    return X, L

def exhaust_front(S, X, turbo):
    if turbo:
        with group((0.4, -1.35, 2.1)):
            for x in X: tube([(x - 0.4, 0.45, 0.3), (x * 0.75 - 0.4, 0.05, 0.3), (0.0, -0.1, 0.2)], 0.2, 'rust')
            cyl(-0.35, -0.25, 0.1, 0.62, 0.42, 'rust', 'wastegate', 'x', 44, b=0.1); ring(-0.12, -0.25, 0.1, 0.5, 0.2, 'rust', 'wastegate', 'x'); cyl(0.05, -0.25, 0.1, 0.3, 0.35, 'iron', 'wastegate', 'x'); ring(0.58, -0.25, 0.1, 0.42, 0.2, 'aluc', 'wastegate', 'x'); cyl(0.42, -0.25, 0.1, 0.5, 0.36, 'aluc', 'wastegate', 'x', b=0.08); cyl(0.78, -0.25, 0.1, 0.3, 0.3, 'aluc', 'wastegate', 'x')
            cyl(0.2, -0.95, 0.45, 0.24, 0.3, 'zinc', 'wastegate', 'x'); cyl(-0.45, -0.93, 0.45, 0.035, 0.66, 'steel', 'wastegate', 'x'); box(-0.45, -0.8, 0.3, 0.08, 0.3, 0.2, 'steel', 'wastegate', 0.02)
            tube([(0.05, -0.2, 0.45), (0.0, -0.1, 0.95), (0.35, 0.5, 1.1)], 0.05, 'steel'); sheet(lambda u, v: (-0.75 + u * 0.85, -0.25 - 0.78 * math.cos(v * 2.6 - 0.5), 0.1 + 0.8 * math.sin(v * 2.6 - 0.5) + 0.03 * math.sin(u * 14)), 14, 18, 'shield', None, 0.02)
        S['t'] = (0.4, -1.35, 2.1); xd = -0.35
    else:
        for x in X: tube([(x, -0.85, 2.35), (x, -1.2, 2.3), (x * 0.6, -1.4, 1.6), (x * 0.2 + 0.2, -1.35, 0.9)], 0.19, 'rust')
        for x in X: box(x, -0.92, 2.12, 0.62, 0.08, 0.5, 'rust', None, 0.05); bolt(x + 0.23, -0.96, 2.22, 0.05, '-y', 'cop')
        xd = 0.2
    if S['mix'] not in ('carb', 'cr'):
        p = (-0.7, -1.55, 2.45) if turbo else (X[-1] * 0.42 + 0.15, -1.5, 1.75); 
        with group(p, (55, 0, -20)): cyl(0, 0, 0, 0.11, 0.2, 'steel', 'O2A'); cyl(0, 0, 0.2, 0.15, 0.12, 'zinc', 'O2A', n=6); cyl(0, 0, 0.32, 0.1, 0.42, 'steel', 'O2A'); cyl(0, 0, 0.74, 0.08, 0.14, 'rub', 'O2A')
        tube([(p[0] - 0.2, p[1] - 0.65, p[2] + 0.55), (p[0] - 0.5, p[1] - 0.6, p[2] + 1.0), (p[0] - 1.0, p[1] + 0.6, p[2] + 1.2)], 0.045, 'gry', 'O2A')

def rail_inj(S, X, y, z, hi, dies=False):
    for i, x in enumerate(X):
        k = 'INJ%d' % (i + 1)
        if dies: cyl(x, y, z - 0.1, 0.13, 0.75, 'steel', k); box(x, y, z + 0.45, 0.3, 0.3, 0.26, 'plas2', k, 0.04); conn(x, y + 0.1, z + 0.72, 0.24, 0.18, 0.14, id=k, m='gry'); tube([(x + 0.12, y, z + 0.4), (x + 0.3, y - 0.4, z + 0.55), (x + 0.22, y - 0.85, z + 0.2)], 0.045, 'steel', k); tube([(x - 0.05, y + 0.12, z + 0.74), (x + 0.2, y + 0.35, z + 0.9), (x + 0.8, y + 0.2, z + 0.78)], 0.03, 'rub')
        else:
            with group((x, y, z), (-38, 0, 0)): cyl(0, 0, -0.42, 0.1, 0.4, 'steel', k); cyl(0, 0, -0.05, 0.15, 0.42, 'plas2' if hi else 'grn', k); box(0, -0.08, 0.3, 0.3, 0.28, 0.24, 'gry', k, 0.04); box(0, -0.08, 0.52, 0.2, 0.18, 0.08, 'plas2', k, 0.02)

def common_wires(S, X, L):
    tube([(-L / 2 - 0.3, 1.5, 2.8), (-L / 4, 1.62, 2.95), (L / 4, 1.62, 2.95), (L / 2 + 0.1, 1.4, 2.9), (L / 2 + 0.9, 1.0, 2.6)], 0.13, 'rub', None, ribs=60)

def airbox(S, maf=True, px=-3.9, py=1.6):
    r = 'plas'; box(px, py, 2.4, 2.3, 2.3, 1.35, r, None, 0.2); box(px, py, 3.78, 2.35, 2.35, 0.5, 'plas2', None, 0.22)
    for i in range(6): box(px, py - 0.85 + i * 0.34, 4.27, 1.7, 0.09, 0.05, 'plas2', None, 0.02)
    for sx in (-1, 1):
        for sy in (-1, 1): box(px + sx * 1.16, py + sy * 0.7, 3.62, 0.06, 0.26, 0.42, 'steel', None, 0.02)
    if maf: cyl(px + 1.15, py - 0.45, 3.45, 0.36, 0.75, 'plas2', 'MAF', 'x'); box(px + 1.5, py - 0.45, 3.76, 0.42, 0.4, 0.2, 'plas', 'MAF', 0.04); conn(px + 1.5, py - 0.35, 3.96, 0.3, 0.2, 0.16, id='MAF', m='gry'); ring(px + 1.2, py - 0.45, 3.45, 0.38, 0.035, 'steel', 'MAF', 'x')
    return (px + 1.9, py - 0.45, 3.45)

def plastic_manifold(S, X, y0=1.0):
    k = 'intake' if S['mix'] == 'di' else 'intakeGasket'
    for x in X: tube([(x, 0.86, 2.4), (x, 1.6, 2.3), (x, 2.35, 2.6), (x, 2.4, 3.1)], 0.27, 'plas', k); ring(x, 1.1, 2.4, 0.3, 0.06, 'plas', k, 'y')
    cyl(X[0] - 0.65, 2.35, 3.2, 0.55, X[-1] - X[0] + 1.3, 'plas', k, 'x', 44, b=0.2)
    for i in range(2 * len(X)): ring(X[0] - 0.5 + i * (X[-1] - X[0] + 1.0) / (2 * len(X) - 1), 2.35, 3.2, 0.56, 0.035, 'plas', k, 'x')
    if S.get('cool'): box((X[0] + X[-1]) / 2, 2.35, 3.05, X[-1] - X[0] + 1.1, 1.0, 0.95, 'aluc', k, 0.1); [box(X[0] - 0.4 + i * 0.3, 2.35, 3.98, 0.05, 0.9, 0.08, 'aluc', k, 0.01) for i in range(int((X[-1] - X[0] + 0.9) / 0.3))]
    with group((X[0] - 0.65, 2.35, 3.2)): cyl(0, 0, 0, 0.42, 0.5, 'aluc', 'intakeGasket', '-x'); box(-0.28, -0.05, 0.38, 0.4, 0.5, 0.26, 'plas2', 'intakeGasket', 0.05)

def top_cover(S, X, L, coils):
    e = S['era']; m = 'plas'; box(0, 0, 2.79, L - 0.05, 1.7, 0.42, m if e != 80 else 'alu', 'head', 0.12)
    for i in range(10): bolt(-L / 2 + 0.2 + (i % 5) * (L - 0.4) / 4, -0.74 if i < 5 else 0.74, 3.2, 0.055, id='head')
    cyl(L / 2 - 0.55, -0.45, 3.2, 0.24, 0.2, 'plas2', None, n=10); 
    if coils:
        for i, x in enumerate(X): coil(x, 0.05, 3.22, 'C%d' % (i + 1), e)
        tube([(X[0], 0.72, 3.45)] + [(x, 0.75, 3.5) for x in X] + [(L / 2, 0.8, 3.3)], 0.075, 'rub')

def distributor(S, X, L):
    """Verteiler mit Kappe, Zündkabel, Einzelspule"""
    dx, dy = L / 2 - 0.35, 1.15 if S['mix'] != 'ke' else 0.0
    if S['mix'] == 'ke': dx, dy = -L / 2 - 0.5, 0.05
    dk = 'wires' if S['mix'] == 'ke' else 'dist'
    with group((dx, dy, 2.2)):
        cyl(0, 0, 0, 0.3, 0.6, 'alu', dk); cyl(0, 0, 0.55, 0.46, 0.3, 'alu', dk); cyl(0, 0, 0.85, 0.47, 0.38, 'brn', dk, b=0.08, r2=0.42)
        n = S['n']; T = []
        for i in range(n): a = i * 2 * math.pi / n + 0.6; px, py = 0.3 * math.cos(a), 0.3 * math.sin(a); cyl(px, py, 1.2, 0.09, 0.2, 'brn', dk); cyl(px, py, 1.32, 0.115, 0.24, 'rub', 'wires'); T.append((dx + px, dy + py, 3.75))
        cyl(0, 0, 1.2, 0.1, 0.22, 'brn', dk); cyl(0, 0, 1.34, 0.12, 0.24, 'rub', 'wires')
        if S['mix'] != 'ke': conn(0.44, -0.05, 0.62, 0.26, 0.26, 0.2, (0, 90, 0), 'DIST', 'gry', [(0.9, 0.1, 0.9), (1.2, 0.6, 1.1)])
        cyl(-0.42, 0.25, 0.62, 0.3, 0.12, 'zinc', None, '-x')
    for i, x in enumerate(X):
        t = T[i]; yy = -0.95 if S['mix'] != 'ke' else 0.95; col = 'rub' if S['era'] == 80 else 'blu'
        tube([t, (t[0] - 0.1, t[1] - 0.1, 4.05), ((t[0] + x) / 2, t[1] * 0.4 + 0.12 * i - 0.2, 3.95 - 0.06 * i), (x + 0.06, yy * 0.75, 3.35), (x, yy, 2.75)], 0.07, col, 'wires'); 
        with group((x, yy, 2.45), (30 if yy < 0 else -30, 0, 0)): cyl(0, 0, 0, 0.12, 0.42, 'steel', 'wires', b=0.02); cyl(0, 0, -0.16, 0.08, 0.18, 'wht', None)
    cx, cy, cz = (4.0, 2.9, 3.4) if S['mix'] != 'ke' else (-4.0, 1.2, 3.6)
    cyl(cx, cy, cz, 0.42, 1.25, 'blk' if S['era'] == 80 else 'plas2', 'COIL', b=0.05); cyl(cx, cy, cz + 1.25, 0.4, 0.16, 'brn', 'COIL'); cyl(cx, cy, cz + 1.4, 0.13, 0.26, 'brn', 'COIL'); ring(cx, cy, cz + 0.6, 0.43, 0.03, 'zinc', 'COIL')
    for s in (-1, 1): cyl(cx + s * 0.25, cy - 0.05, cz + 1.4, 0.04, 0.16, 'brass', 'COIL')
    tube([(cx, cy, cz + 1.7), (cx - 0.3, cy - 0.2, cz + 2.0), ((cx + dx) / 2, (cy + dy) / 2, 4.6), (dx, dy, 3.9)], 0.075, 'rub' if S['era'] == 80 else 'blu', 'wires')

def carb(S, X, L):
    k = 'intakeGasket'
    for x in X: tube([(x, 0.86, 2.4), (x * 0.85, 1.4, 2.5), (x * 0.3, 1.75, 2.75)], 0.23, 'alu', k)
    box(0, 1.8, 2.7, 1.5, 1.0, 0.2, 'alu', k, 0.05); box(0, 1.8, 2.9, 1.35, 0.95, 0.12, 'rub', k, 0.05)
    with group((0, 1.8, 3.02)):
        box(0, 0, 0, 1.25, 0.95, 0.45, 'aluc', 'carb', 0.06); box(0, 0, 0.45, 1.4, 1.05, 0.5, 'aluc', 'carb', 0.08); box(0, 0, 0.95, 1.5, 1.12, 0.16, 'aluc', 'carb', 0.05)
        for s in (-1, 1): ring(s * 0.34, -0.05, 1.12, 0.29, 0.035, 'aluc', 'carb'); cyl(s * 0.34, -0.05, 1.09, 0.28, 0.02, 'blk', 'carb', b=0); 
        box(-0.34, -0.05, 1.12, 0.5, 0.03, 0.02, 'brass', 'carb', 0, (0, 0, 0)); 
        cyl(0.72, 0.0, 0.62, 0.36, 0.34, 'plas', 'carb', 'x', 36); cyl(1.05, 0.0, 0.62, 0.3, 0.12, 'aluc', 'carb', 'x', 30); tube([(1.2, 0.1, 0.7), (1.7, 0.3, 0.6), (2.0, 0.0, 0.1), (2.3, -0.8, -0.3)], 0.09, 'rub', None, clamps=True)
        cyl(-0.72, 0.15, 0.4, 0.13, 0.42, 'brass', 'carb', '-x'); conn(-1.12, 0.15, 0.32, 0.18, 0.16, 0.16, (0, -90, 0), 'carb')
        for i in range(5): cyl(-0.4 + i * 0.2, -0.53, 0.55 + 0.1 * (i % 2), 0.055, 0.05, 'brass', 'carb', '-y', 14)
        cyl(0, 0.52, 0.6, 0.28, 0.2, 'zinc', 'carb', 'y'); cyl(-0.6, -0.55, 0.15, 0.03, 0.9, 'steel', 'carb', 'x')
        for sx in (-1, 1): bolt(sx * 0.66, 0.45, 1.1, 0.05, id='carb'); bolt(sx * 0.66, -0.47, 1.1, 0.05, id='carb')
        tube([(-0.5, -0.5, 0.75), (-0.9, -0.9, 0.9), (-1.6, -1.2, 0.7), (-2.2, -2.6, 0.2)], 0.055, 'rub')
    # abgenommener Luftfilterdeckel
    cyl(-3.9, 1.3, 3.9, 1.35, 0.42, 'plas2', None, n=64, b=0.12); cyl(-3.9, 1.3, 4.32, 1.0, 0.05, 'plas', None, n=64); cyl(-3.9, 1.3, 4.36, 0.12, 0.1, 'steel'); tube([(-4.9, 0.6, 4.0), (-5.3, -0.4, 4.0), (-5.0, -2.6, 4.2), (-4.4, -4.3, 4.5)], 0.32, 'rub', ribs=22)
    with group((-L / 2 + 0.9, 1.0, 1.5)): cyl(0, 0, 0, 0.32, 0.4, 'alu', None, 'y'); cyl(0, 0.4, 0, 0.42, 0.18, 'aluc', None, 'y')

def mono(S, X, L):
    k = 'intakeGasket'
    for x in X: tube([(x, 0.86, 2.4), (x * 0.85, 1.4, 2.5), (x * 0.3, 1.75, 2.75)], 0.23, 'alu', k)
    box(0, 1.8, 2.7, 1.3, 1.05, 0.22, 'alu', k, 0.06); box(0, 1.8, 2.92, 1.25, 1.0, 0.16, 'rub', k, 0.06)
    with group((0, 1.8, 3.08)):
        cyl(0, 0, 0, 0.58, 0.95, 'aluc', 'INJ1', b=0.05); box(0, 0, 0, 1.25, 0.95, 0.4, 'aluc', 'INJ1', 0.08); ring(0, 0, 0.96, 0.55, 0.05, 'aluc', 'INJ1'); cyl(0, 0, 0.8, 0.5, 0.17, 'blk', 'INJ1'); 
        cyl(0, 0, 0.75, 0.2, 0.5, 'plas2', 'INJ1'); box(0, 0, 1.0, 1.05, 0.14, 0.12, 'aluc', 'INJ1', 0.03); conn(0, 0, 1.24, 0.28, 0.22, 0.16, id='INJ1', m='gry', wire=[(0.4, 0.3, 1.8), (1.2, 0.5, 1.3), (1.8, 0, 0.6)])
        box(-0.75, 0, 0.1, 0.4, 0.6, 0.5, 'plas2', None, 0.05); cyl(0.6, 0, 0.35, 0.24, 0.3, 'plas', None, 'x'); cyl(0.3, 0.5, 0.5, 0.26, 0.2, 'zinc', None, 'y')
        for d in (-0.25, 0.25): tube([(d, 0.55, 0.5), (d, 1.0, 0.6), (d + 1.0, 1.5, 0.4), (d + 2.6, 1.6, 0.1)], 0.07, 'rub', clamps=True)
    cyl(-3.9, 1.3, 3.9, 1.35, 0.5, 'plas', None, n=64, b=0.12); tube([(-2.9, 1.4, 4.1), (-2.0, 1.7, 4.4), (-1.2, 1.8, 4.7)], 0.38, 'rub', ribs=8); tube([(-4.9, 0.6, 4.0), (-5.3, -0.4, 4.0), (-5.0, -2.6, 4.2), (-4.4, -4.3, 4.5)], 0.32, 'rub', ribs=22)

def ke(S, X, L):
    k = 'intakeGasket'
    for x in X: tube([(x, 0.86, 2.4), (x, 1.6, 2.4), (x, 2.0, 2.9), (x * 0.8, 1.7, 3.45)], 0.25, 'alu', k)
    box(0, 1.6, 3.3, 3.6, 0.95, 0.6, 'alu', k, 0.2)
    with group((-0.6, 3.15, 3.0)):  # Luftmengenmesser und Kraftstoffmengenteiler
        box(0, 0, 0, 2.5, 1.7, 0.7, 'alu', None, 0.12); cyl(-0.45, 0, 0.7, 0.7, 0.3, 'alu', None, b=0.05, r2=0.8); cyl(-0.45, 0, 0.99, 0.62, 0.03, 'steel', None); bolt(-0.45, 0, 1.0, 0.1)
        cyl(0.75, 0, 0.7, 0.48, 0.55, 'iron', None, b=0.05); cyl(0.75, 0, 1.25, 0.42, 0.12, 'zinc', None); box(1.3, 0, 0.75, 0.3, 0.45, 0.45, 'plas2', None, 0.04); conn(1.5, 0, 0.9, id=None)
        for i, x in enumerate(X):
            a = i * math.pi / 2 + 0.6; p = (0.75 + 0.3 * math.cos(a), 0.3 * math.sin(a), 1.36); cyl(*p, 0.07, 0.14, 'brass'); tube([p, (p[0], p[1], 1.75), ((p[0] + x + 0.6) / 2, -0.9 - 0.12 * i, 1.7 - 0.05 * i), (x + 0.6, -2.0, 0.6), (x + 0.6, -2.35, -0.1)], 0.05, 'steel')
    for x in X: cyl(x, 0.95, 2.62, 0.09, 0.35, 'brass'); cyl(x, 0.95, 2.95, 0.07, 0.1, 'steel', n=6)
    cyl(-0.9, 3.15, 4.0, 1.5, 0.0001 + 0.02, 'plas') if False else None
    S['ovp'] = True
    if False: box(0, 0, 0, 0.55, 0.55, 0.85, 'aluc', 'ovpRelay', 0.04); box(0, 0, 0.85, 0.5, 0.5, 0.06, 'red', 'ovpRelay', 0.02); box(0, 0, -0.2, 0.62, 0.62, 0.2, 'plas', 'ovpRelay', 0.03); tube([(0, 0, -0.1), (0.5, -0.2, -0.3), (1.4, -0.3, -0.4)], 0.07, 'rub')

AH = dict(golf2=45, w124=62, golf3=44, e46=70, a4=80, astra=60, focus=60, octavia=70, golf8=59)

def build(name):
    reset(); S = SPEC[name]; S['ah'] = AH[name]; world(0.3); P = bay(S); turbo = S['mix'] in ('mpit', 'di', 'cr'); long = S['lay'] == 'l'
    with group((-0.1, 0.0, 0.9), (0, 0, 0), 1.18 if S['n'] < 6 else 1) if not long else group((0.15, 0.1 if S['n'] < 6 else 0.35, 0.9), (0, 0, 90), (1.14, -1.14, 1.14) if S['n'] < 6 else (1.0, -1.05, 1.05)):
        X, L = block(S); exhaust_front(S, X, turbo)
        if S['mix'] in ('carb', 'mono', 'ke'): top_cover(S, X, L, False); distributor(S, X, L); {'carb': carb, 'mono': mono, 'ke': ke}[S['mix']](S, X, L)
        else:
            dies = S['mix'] == 'cr'; plastic_manifold(S, X); top_cover(S, X, L, not dies)
            if dies:
                rail_inj(S, X, 0.05, 3.2, True, True); cyl(-L / 2 + 0.4, -0.8, 3.45, 0.13, L - 0.6, 'steel', 'HPP', 'x'); 
                for x in X: cyl(x + 0.22, -0.8, 3.45, 0.08, 0.2, 'zinc', 'HPP', n=6)
                cyl(L / 2 - 0.25, -0.8, 3.45, 0.17, 0.3, 'plas2', None, 'x')
                for i, x in enumerate(X): cyl(x - 0.33, 0.95, 2.55, 0.06, 0.5, 'steel', 'GL', 'y'); cyl(x - 0.33, 1.25, 2.55, 0.09, 0.24, 'red', 'GL', 'y')
                tube([(X[0] - 0.33, 1.5, 2.55), (X[1] - 0.33, 1.52, 2.62), (X[2] - 0.33, 1.52, 2.62), (X[3] - 0.33, 1.5, 2.55)], 0.05, 'red', 'GL')
                with group((L / 2 + 0.1, 1.6, 2.6)): cyl(0, 0, 0, 0.42, 0.7, 'alu', 'EGR'); cyl(0, 0, 0.7, 0.36, 0.45, 'plas2', 'EGR'); conn(0.3, 0, 0.8, id='EGR', m='gry'); cyl(0.0, -0.1, 0.25, 0.3, 1.6, 'heat', 'EGR', '-y'); tube([(0, -1.6, 0.25), (-0.3, -2.4, 0.3), (-1.4, -2.9, 0.4)], 0.2, 'heat', 'EGR', ribs=12)
            else:
                rail_inj(S, X, 0.98, 3.12, S['mix'] == 'di'); hi = S['mix'] == 'di'; cyl(X[0] - 0.4, 1.42, 3.3, 0.14 if hi else 0.12, X[-1] - X[0] + 0.8, 'steel' if hi else 'aluc', None, 'x')
            if S['mix'] in ('di', 'cr'):
                with group((-L / 2 + 0.1, 1.15, 2.75) if dies else (L / 2 + 0.05, 0.35, 2.75)):
                    cyl(0, 0, 0, 0.36, 0.5, 'aluc', 'HPP'); box(0, 0, 0.45, 0.75, 0.6, 0.4, 'aluc', 'HPP', 0.08); cyl(0, 0, 0.85, 0.24, 0.35, 'steel', 'HPP'); conn(0.36, 0, 0.6, 0.24, 0.2, 0.18, (0, 90, 0), 'HPP', 'gry'); bolt(0.3, 0.22, 0.85, 0.06, id='HPP'); bolt(-0.3, 0.22, 0.85, 0.06, id='HPP')
                    if not dies: tube([(-0.2, 0.3, 0.75), (-0.3, 0.6, 1.0), (-0.6, 0.95, 0.75)], 0.055, 'steel', 'HPP')
                    else: tube([(0.2, -0.2, 1.0), (0.3, -1.0, 1.4), (0.6, -1.9, 1.0)], 0.055, 'steel', 'HPP')
            if not dies and S['mix'] == 'di':
                for x in X: cyl(x, 0.92, 2.32, 0.31, 0.12, 'blk', 'intake', 'y')
            if S['mix'] not in ('carb', 'mono', 'ke'): cyl(-L / 2 + 0.35, -0.6, 3.1, 0.1, 0.22, 'plas2', 'CMP'); conn(-L / 2 + 0.35, -0.6, 3.32, 0.24, 0.2, 0.18, id='CMP', m='gry', wire=[(-L / 2 + 0.2, -0.2, 3.8), (-L / 2 + 0.2, 0.6, 3.5)])
        common_wires(S, X, L)
        if turbo:
            tx = S['t']; a = (X[0] - 1.15, 2.35, 3.2); box(X[1], 2.35, 3.74 if not S.get('cool') else 4.02, 0.42, 0.34, 0.18, 'plas2', 'MAP', 0.04); conn(X[1], 2.35, 3.92 if not S.get('cool') else 4.2, 0.26, 0.2, 0.16, id='MAP', m='gry')
            tube([(tx[0] + 0.62, tx[1] - 0.7, tx[2] + 0.35), (tx[0] + 0.7, tx[1] - 1.5, tx[2] + 0.2), (0.2, -3.0, 2.2), (-L / 2 - 0.6, -2.6, 2.1), (-L / 2 - 1.0, -0.4, 2.6), (-L / 2 - 0.9, 1.6, 3.1), a], 0.33, 'rub', 'boostHose', clamps=True)
    if S.get('ovp'):
        with group((-2.2, 4.3, 4.3), (0, 0, 0), 1.25): box(0, 0, 0, 0.55, 0.55, 0.85, 'aluc', 'ovpRelay', 0.04); box(0, 0, 0.85, 0.5, 0.5, 0.06, 'red', 'ovpRelay', 0.02); box(0, 0, -0.2, 0.62, 0.62, 0.2, 'plas', 'ovpRelay', 0.03); tube([(0, 0, -0.1), (0.5, -0.2, -0.3), (1.4, -0.3, -0.4)], 0.07, 'rub')
    if S['mix'] in ('mpi', 'mpit', 'di', 'cr'):
        maf = name in ('e46', 'astra', 'a4', 'octavia')
        if long:
            q = airbox(S, maf, -3.6, 2.6); tube([q, (q[0] + 0.3, q[1] - 0.5, 3.8), (-1.5, 0.6, 4.3), (-1.55, -1.6, 4.2), (-0.6, -3.1, 4.0), (1.6, -3.2, 3.9), (2.6, -2.7, 3.75)] if not turbo else [q, (q[0] + 0.3, q[1] - 0.6, 3.7), (-1.75, 0.9, 3.9), (-1.9, 0.0, 3.6)], 0.33, 'rub', None, ribs=26, clamps=True)
        else:
            px, py = 3.3, 2.7; box(px, py, 2.4, 1.8, 2.1, 1.3, 'plas', None, 0.2); box(px, py, 3.72, 1.86, 2.16, 0.45, 'plas2', None, 0.2)
            for i in range(5): box(px, py - 0.7 + i * 0.35, 4.16, 1.3, 0.09, 0.05, 'plas2', None, 0.02)
            m = 'MAF' if maf else None; cyl(px - 0.2, py - 1.05, 3.6, 0.36, 0.75, 'plas2', m, '-y'); box(px - 0.2, py - 1.45, 3.9, 0.44, 0.44, 0.22, 'plas', m, 0.04)
            if maf: conn(px - 0.2, py - 1.45, 4.12, 0.34, 0.24, 0.2, id='MAF', m='gry')
            tube([(px - 0.2, py - 1.8, 3.6), (px - 0.25, py - 2.6, 3.75), (px - 0.7, py - 3.9, 3.9), (1.7, -1.9, 3.7), (1.35, -1.85, 3.4)] if turbo else [(px - 0.2, py - 1.8, 3.6), (1.5, 1.0, 4.0)], 0.33, 'rub', None, ribs=24, clamps=True)
    light((-9, -9, 15), (0, 0, 2), 9, 2600, (1, 0.97, 0.92)); light((10, -4, 13), (0, 0, 2), 6, 1500, (0.9, 0.95, 1)); light((0, 8, 14), (0, 1, 3), 8, 900)
    if long: camera((-6.6, -12.4, 19.5), (0.1, -0.05, 2.4), 55)
    else: camera((1.0, -14.0, 19.4), (0.0, -0.1, 2.4), 52)

if __name__ == '__main__':
    n = sys.argv[1]; out = sys.argv[2]; q = len(sys.argv) > 3; build(n); render(os.path.join(out, 'm_' + n), *((900, 600, 32) if q else (1600, 1067, 64)), exposure=0.25)
