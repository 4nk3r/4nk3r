"""Messstellen in Nahaufnahme: jedes Bauteil mit echtem Steckerbild, gesteckt (0) und getrennt (1).
Aufruf: parts.py <ausgabe> <szene[:zustand]> ... | alle    Umgebung: W, H, SPP
Einheit cm, Kamera blickt nach +y. Messpunkte sind Anker A(name, ort) und landen als Bildkoordinaten in <szene>_<zustand>.json"""
import sys, os, json, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
import lib
from bpy_extras.object_utils import world_to_camera_view
W, H, SPP = int(os.environ.get('W', 1400)), int(os.environ.get('H', 934)), int(os.environ.get('SPP', 72))
ANK, S = {}, {}
def scene(f): S[f.__name__[2:]] = f; return f
def A(name, x, y, z):
    e = bpy.data.objects.new('a', None); bpy.context.collection.objects.link(e); e.location = (x, y, z); e.parent = CUR[0]; ANK[name] = e
WC = dict(rt='#a8120c', sw='#121212', br='#5a3218', ge='#d8ae12', bl='#1d4fa8', gn='#1c7a3a', ws='#d9d7cf', gr='#7d8287', og='#d86a10', vi='#5d3a8a')
def wm(c): return mat('w_' + c, WC[c], 0, 0.42)
def P(name, col, metal=0, rough=.42, **k): return mat('p_' + name, col, metal, rough, **k)
def pl(): return P('body', '#17181a', 0, .5, bump=.06, scale=30)
def pg(): return P('grey', '#55595d', 0, .5, bump=.05, scale=30)
def cast(): return P('cast', '#a5a9ab', .9, .5, bump=.35, scale=9, dirt=.3)
def iron(): return P('iron2', '#3a3b3d', .75, .6, bump=.4, scale=8, dirt=.4)
def body_paint(): return P('paint', '#27466f', .3, .3, coat=.8, dirt=.12)
def num(t, x, y, z, s=.42, rot=(90, 0, 0), m='lab'): text(str(t), x, y, z, s, m, rot)

def wires(xs, z, cols, y=-2.0, out=(12, -4, -3), r=.13, sag=0, sheath=True):
    """Adern einzeln aus den Dichtungen, danach im Wellrohr"""
    n = len(xs); c = sum(xs) / n; A('all', c + out[0] * .12, y - 1.6, z - .2 + sag)
    for i, x in enumerate(xs):
        q = (x - c) * .25; tube([(x, y + .25, z), (x, y - .7, z), (c + q + out[0] * .12, y - 1.5, z - .25 + sag), (c + q + out[0] * .3, y - 2.0, z - .55 + (i % 2) * .12 + sag), (c + out[0] * .55, y - 2.2, z - .8 + (i % 3) * .1 + sag)], r, wm(cols[i % len(cols)]))
    if sheath:
        a = (c + out[0] * .5, y - 2.2, z - .72 + sag); tube([a, (c + out[0] * .75, y - 2.1, z - 1.0 + sag), (c + out[0] * 1.3, y + out[1] * .5, z + out[2])], .16 * math.sqrt(n) + .16, 'rub', None, 46)

def housing(n, p, h, cols, seal, hx=None, out=(12, -4, -3), pre='', kind='plas2', sag=0):
    """Kabelseitiger Stecker, Steckgesicht bei y=0, Adern nach -y"""
    w = n * p + .55; xs = [(i - (n - 1) / 2) * p for i in range(n)]; z = 0
    box(0, -.55, z - h / 2, w, 1.1, h, kind, None, .09); box(0, -1.45, z - h / 2 + .08, w - .22, .95, h - .16, kind, None, .08)
    for k in range(3): box(0, -1.25 - k * .2, z - h / 2 + .03, w - .1, .07, h - .06, kind, None, .02)
    box(0, -.62, z + h / 2 - .02, min(1.1, w * .5), 1.25, .16, P('lock', '#9aa0a5' if seal != 'red' else '#a8120c', 0, .45), None, .05); box(0, -1.12, z + h / 2 + .1, min(1.0, w * .46), .22, .14, P('lock', '#9aa0a5'), None, .04)
    for i, x in enumerate(xs):
        cyl(x, -1.9, z, p * .36, .16, P('seal_' + seal, {'grn': '#2f7d55', 'red': '#a33a24', 'blu': '#2b5fa8', 'ora': '#c9762b'}[seal], 0, .6), None, '-y', 24, b=.03); num(i + 1, x, -1.945, z - h * .37, .33)
    wires(xs, z, cols, out=out, sag=sag); return xs

def face(n, p, h, xs):
    """Buchsenkammern im Steckgesicht"""
    box(0, .012, -h / 2 + .14, n * p + .2, .03, h - .28, P('facein', '#0c0d0e', 0, .7), None, .01); ring(0, 0, 0, .01, .001, 'rub')
    for i, x in enumerate(xs):
        box(x, .035, -.21, p * .5, .03, .42, P('facerim', '#2c2f33', 0, .5), None, .02); box(x, .055, -.13, p * .3, .02, .26, P('cont', '#c9a24a', 1, .3), None, .01); box(x, .068, -.06, p * .17, .012, .12, P('hole', '#050505', 0, .9), None, 0)
        num(i + 1, x, .05, h * .36, .34, (90, 0, 180))

def plug(n, s, cols, p=.78, h=1.25, seal='grn', out=(12, -4, -3), off=(-3.7, -1.9, -.5), yaw=14, base=1.3, col=None, pins=None, sag=0, names=None, side=1):
    """Steckverbindung am Bauteil. Ursprung = Steckgesicht der Bauteilseite, Bauteil liegt bei +y"""
    col = col or pl(); w = n * p + .95; hh = h + .38; xs = [(i - (n - 1) / 2) * p for i in range(n)]; N = names or [str(i + 1) for i in range(n)]; t = .16
    for zz in (-hh / 2, hh / 2 - t): box(0, base / 2, zz, w, base, t, col, None, .05)
    for xx in (-w / 2 + t / 2, w / 2 - t / 2): box(xx, base / 2, -hh / 2, t, base, hh, col, None, .05)
    box(0, base - .1, -hh / 2 + .05, w - .1, .25, hh - .1, P('inner', '#4a4e53', 0, .6), None, .02); box(0, .5, hh / 2 - .02, .5, .35, .14, col, None, .04)
    for i, x in enumerate(xs):
        box(x, base * .52, -.07, .3, base * .86, .11, P('pin', '#e6c878', .55, .3, emit=.22), None, .03)
        if s: A(N[i] + 'c', x, .14, .02); num(i + 1, x, -.02, hh / 2 + .22, .4)
    if s:
        with group(off, (0, 0, 180 + yaw)):
            q = housing(n, p, h, cols, seal, out=(24 * side, -5, -1), sag=sag); face(n, p, h, q)
            for i, x in enumerate(q): A(N[i] + 'h', x, .08, 0)
    else:
        q = housing(n, p, h, cols, seal, out=out, sag=sag)
        for i, x in enumerate(q): A(N[i] + 'h', x, -2.08, .17)
    if n > 1 or s == 0: A('w1', *(CLW(xs[0], out, s, off) if not s else (off[0], off[1] + 3, off[2])))
def CLW(x, out, s, off): return (x + .15, -2.9, -.05)

def ball(x, y, z, r, m): o = cyl(x, y, z, 1, 2, m, None, 'z', 24, b=.9); o.scale = r; return o
def cam(loc=(1.0, -15.5, 9.2), tgt=(-1.2, -.6, .1), lens=70, f=7): camera(loc, tgt, lens, f)
def lights(k=1.0):
    light((-9, -9, 15), (0, 0, 0), 7, 2300 * k); light((11, -5, 9), (0, 0, 0), 5, 900 * k, (1, .93, .84)); light((0, 12, 12), (0, 2, 0), 9, 1300 * k, (.8, .9, 1)); light((3, -16, 5), (0, -1, 0), 4, 420 * k); world(.42)
def back(kind='bay'):
    """unscharfer Hintergrund: Motorraum, Unterboden oder Innenraum"""
    random.seed(7); box(0, 26, -14, 90, 1, 50, P('bk', {'bay': '#23272b', 'under': '#2c2f31', 'in': '#1b1c1e'}[kind], .1, .7, bump=.3, scale=.5), None, .1); box(0, 5, -9, 90, 60, 1, P('bk2', '#1b1e21', .2, .65, bump=.4, scale=.6, dirt=.3), None, .1)
    if kind == 'bay':
        for i in range(7): x = -22 + i * 7.3; tube([(x, 14 + i % 3 * 2, -8), (x + 2, 15, -1 + i % 4), (x + 9, 17, 2 + (i * 3) % 5), (x + 15, 20, -4)], .7 + .25 * (i % 3), ['rub', 'plas2', 'alu', 'rub', 'blu', 'rub', 'plas'][i])
        box(-13, 14, -8, 9, 5, 10.3, cast(), None, .5); cyl(14, 14, -8, 4, 9, 'plas', None, 'z', 40, b=.4)
    if kind == 'under': tube([(-30, 13, -3), (-8, 12, -4), (12, 13, -2), (32, 12, -3)], 1.6, 'heat'); box(12, 16, -8, 16, 6, 9, iron(), None, .6)

# ---------- Stecksensoren ----------
@scene
def s_ckp(s):  # induktiv, am Schwungrad
    back(); box(0, 7.5, -7, 26, 7, 12, cast(), None, .6); bolts(-10, 3.98, 10, 3.98, 2.5, 3, 1, .5); cyl(-9, 4.05, -2, 2.6, .3, cast(), None, '-y'); box(1.6, 3.4, -2.2, 6.6, 1.4, 3.6, pl(), None, .5); cyl(3.9, 2.7, -.6, 1.0, .35, 'steel', None, '-y'); bolt(3.9, 2.35, -.6, .55, '-y'); cyl(.2, 2.7, -.2, 1.15, 1.2, pl(), None, '-y'); plug(2, s, ['ws', 'br'], seal='grn', base=1.6); text('CKP', 1.9, 2.66, -1.5, .6, 'gry', (90, 0, 0))
@scene
def s_hall(s):  # Hallsensor Kurbel-/Nockenwelle, 3-polig
    back(); box(0, 7.5, -7, 26, 7, 12, cast(), None, .8); bolts(-10, 3.98, 9, 3.98, 3, 3, 1, .5); box(1.8, 3.5, -1.7, 6.8, 1.2, 3.2, pl(), None, .5); cyl(4.2, 2.9, -.2, .95, .3, 'steel', None, '-y'); bolt(4.2, 2.6, -.2, .52, '-y'); cyl(.1, 2.9, 0, 1.35, 1.4, pl(), None, '-y'); plug(3, s, ['rt', 'gn', 'br'], seal='grn', base=1.6)
@scene
def s_cts(s):  # im Thermostatgehaeuse
    back(); box(0, 8, -6, 15, 6, 11, cast(), None, 1.4); cyl(-4.8, 5.5, .5, 2.4, 4.6, cast(), None, '-y'); tube([(-4.8, 1.6, .5), (-5.6, -2.5, .4), (-11, -5, -1)], 2.3, 'rub', None, 0, True); cyl(1.8, 5, 0, 1.7, 1.5, 'brass', None, '-y', 6); cyl(1.8, 3.6, 0, 1.15, 1.6, pl(), None, '-y')
    A('hose', -4.6, -.6, 2.3); A('hous', -1.4, 4.9, -1.2)
    with group((1.8, .6, 0)): plug(2, s, ['bl', 'br'], seal='blu', base=1.5, off=(-3.5, -2.4, -.5), out=(9, -4, -3))
@scene
def s_maf(s):  # Luftmassenmesser im Ansaugrohr
    back(); cyl(-14, 8, -1.8, 4.3, 26, 'plas', None, 'x', 60); [ring(x, 8, -1.8, 4.35, .28, 'plas', None, 'x') for x in (-6.6, -6, 6.4, 7)]; box(0, 4.6, -2.0, 7.4, 2.4, 4.0, pl(), None, .35); [bolt(x, 3.35, -.0, .36, '-y', 'steel') for x in (-3.1, 3.1)]; box(0, 2.8, -1.2, 4.2, 1.6, 2.4, pl(), None, .2)
    with group((0, .3, .1)): plug(3, s, ['rt', 'br', 'ge'], seal='grn', base=2.0)
    text('AIR  →', 0, 3.36, 1.35, .5, 'gry', (90, 0, 0))
@scene
def s_map(s):  # Drucksensor am Saugrohr
    back(); [cyl(x, 9, -8, 2.5, 15, pl(), None, 'z') for x in (-9, -3, 3, 9)]; box(0, 6.8, -2.6, 24, 4.4, 5.2, pl(), None, 1.2); box(.6, 4.1, -1.6, 5.6, 1.5, 3.4, pg(), None, .4); bolt(3.0, 3.35, -.0, .42, '-y'); box(0, 3.1, -1.0, 3.6, 1.4, 2.2, pg(), None, .3); plug(3, s, ['gr', 'br', 'vi'], seal='grn', base=1.9, col=pg())
@scene
def s_o2(s):  # Kabelstecker am Halter, Sonde im Rohr
    A('pipe', -4.4, 5.0, -2.6); back('under'); tube([(-20, 8, -3.6), (-4, 7.4, -3.4), (8, 7.6, -3.6), (22, 9, -4)], 2.7, 'heat'); cyl(5.2, 6.6, -.9, 1.25, .8, 'steel', None, 'z', 6); cyl(5.2, 6.6, -.2, .95, 2.4, 'steel', None, 'z'); cyl(5.2, 6.6, 2.1, .8, .6, 'rub', None, 'z')
    tube([(5.2, 6.6, 2.6), (5.0, 6.4, 4.2), (2.6, 5.4, 3.8), (.6, 4.0, 1.0), (0, 3.1, 0)], .42, 'rub', None, 30); box(0, 2.6, -1.15, 4.4, .9, 2.3, pl(), None, .3); box(0, 2.0, 1.0, 1.6, 2.2, .18, 'steel', None, .05); plug(4, s, ['ws', 'ws', 'sw', 'gr'], p=.74, h=1.5, seal='grn', base=1.8)
@scene
def s_fp(s):  # Tankflansch mit Foerdereinheit
    back('in'); cyl(0, 6.4, -2.4, 7.6, 1.0, pl(), None, 'z', 80, b=.15); ring(0, 6.4, -1.5, 7.0, .35, P('ringn', '#8d9296', .9, .4), None); [box(7.0 * math.cos(a * math.pi / 6), 6.4 + 7.0 * math.sin(a * math.pi / 6), -1.7, .9, .9, .7, 'steel', None, .08, (0, 0, a * 30)) for a in range(12)]; box(0, 5, -4.5, 34, 26, 2.2, body_paint(), None, .6)
    for x, c in ((-3.2, 'plas2'), (3.4, 'blu')): cyl(x, 8.4, -1.4, .55, 2.0, 'plas2', None, 'z'); tube([(x, 8.4, .5), (x, 8.6, 1.6), (x * 1.6, 11, 2.0), (x * 3, 17, 1)], .5, c)
    box(0, 3.4, -1.4, 4.2, 2.6, 2.4, pl(), None, .3)
    with group((0, .9, 0)): plug(2, s, ['rt', 'br'], p=1.0, h=1.4, seal='red', base=1.6)
@scene
def s_wss(s):  # Raddrehzahlsensor, Trennstelle im Radhaus
    back('under'); cyl(6.5, 11, -2, 6.2, 1.2, iron(), None, '-y', 80); cyl(6.5, 9.7, -2, 2.9, 1.0, iron(), None, '-y', 60); [bolt(6.5 + 4.3 * math.cos(a * 1.2566), 9.75, -2 + 4.3 * math.sin(a * 1.2566), .6, '-y', 'steel') for a in range(5)]; box(-1, 6.2, -6, 22, 2, 11, body_paint(), None, .8)
    box(1.2, 4.7, -.6, 5.2, 1.0, 1.2, 'steel', None, .1); bolt(3.4, 4.1, 0, .42, '-y'); tube([(6.5, 9, 1), (5, 6, 3.2), (1.8, 4.4, 2.4), (.3, 3.4, .4), (0, 2.9, 0)], .3, 'rub'); box(0, 2.4, -.9, 2.8, 1.2, 1.8, pl(), None, .3); plug(2, s, ['sw', 'ws'], seal='blu', base=1.7)
@scene
def s_hx(s):  # Pumpe der Allradkupplung am Hinterachsgetriebe
    back('under'); box(0, 9, -6, 18, 9, 11, cast(), None, 1.6); [box(x, 4.4, -5.4, .35, .8, 9, cast(), None, .1) for x in (-7, -5.4, 5.6, 7.2)]; cyl(0, 6, -.5, 2.9, 3.4, 'zinc', None, '-y', 60); cyl(0, 2.8, -.5, 2.3, .7, pl(), None, '-y', 60); [bolt(x, 4.3, z, .4, '-y') for x, z in ((-3.5, 1.6), (3.5, 1.6), (0, -4))]; plug(2, s, ['rt', 'br'], seal='red', base=2.2)
# ---------- Zuendung und Einspritzung ----------
@scene
def s_cop(s):
    back(); box(0, 8, -7.4, 44, 16, 6, cast(), None, .8); box(0, 8, -1.8, 44, 8.6, 1.4, pl(), None, .6); [bolt(x, 1.8, -1.4, .55) for x in (-9, 8)]
    for k, x in enumerate((-11.5, 0, 11.5)):
        with group((x, 7, -.6)):
            box(0, 0, 0, 4.4, 5.8, 1.9, pl(), None, .35); box(0, -.3, 1.8, 3.0, 3.6, .9, pl(), None, .3); cyl(0, 2.2, 1.6, .95, .3, 'steel'); bolt(0, 2.2, 1.9, .5); box(0, -3.4, .1, 3.2, 1.6, 1.8, pl(), None, .2)
            if x: box(0, -5.4, -.1, 2.7, 2.6, 1.5, 'plas2', None, .12); tube([(0, -6.8, .6), (1, -8.2, .4), (4, -9, -.6), (26, -9, -2.6)], .45, 'rub', None, 60)
    A('kv', 0, 6.4, 2.2); text('IGN COIL', 0, 6.4, 2.13, .42, 'gry', (0, 0, 0))
    with group((0, 1.5, .5)): plug(3, s, ['sw', 'br', 'gn'], seal='red', base=1.4, off=(-3.9, -2.6, -.9))
@scene
def s_inj(s):  # Saugrohreinspritzung
    back(); box(0, 11, -8, 44, 8, 9, cast(), None, 1); cyl(-22, 7.2, 4.4, 1.35, 44, 'aluc', None, 'x'); 0
    for x in (-12, 0, 12):
        cyl(x, 7.2, 1.2, 1.3, 2.3, 'gry'); cyl(x, 7.2, -1.3, 1.05, 2.6, 'steel'); cyl(x, 7.2, -3.4, .75, 2.2, 'gry'); ring(x, 7.2, -1.2, .8, .22); box(x, 7.2, .3, 2.6, 2.6, 1.5, pl(), None, .3)
        if x: box(x, 3.7, -.2, 2.4, 3, 1.5, 'plas2', None, .12); tube([(x, 2.2, .5), (x + 1, .8, 0), (x + 5, 0, -1.4), (x + 26, 0, -3)], .4, 'rub', None, 60)
    box(0, 4.8, -.2, 2.0, 3.2, 1.7, pl(), None, .2)
    with group((0, 2.0, .6)): plug(2, s, ['ge', 'br'], seal='grn', base=1.5, off=(-3.7, -2.6, -.9))
@scene
def s_injd(s):  # Injektor Direkteinspritzung, Hochdruckleitung und Leckoel
    back(); box(0, 9, -8, 44, 14, 7.4, cast(), None, .8); cyl(-22, 13, 4.2, 1.7, 44, iron(), None, 'x')
    for x in (-12, 0, 12):
        cyl(x, 8, -1, 1.35, 5.4, 'steel'); cyl(x, 8, 4.2, 1.5, 1.6, pl()); tube([(x, 12.2, 4.2), (x + .4, 10.6, 5.4), (x + .3, 9.4, 4.4), (x, 9.1, 2.9)], .33, 'steel'); cyl(x, 9.2, 2.3, .62, .9, 'steel', None, 'y', 6); cyl(x, 8, 5.7, .55, .7, pg()); box(x, 8, 6.2, 2.4, .8, .7, pg(), None, .15); box(x, 6, -.8, 1.5, 4, .7, 'steel', None, .15); bolt(x, 4.7, -.1, .5)
        if x: box(x, 4.7, 4.1, 2.3, 3, 1.5, 'plas2', None, .12); tube([(x, 3.2, 4.8), (x + 1, 2, 4.2), (x + 5, 1.2, 2.6), (x + 26, 1, 0)], .4, 'rub', None, 60)
    tube([(-22, 8, 6.5), (-12, 8, 6.55), (0, 8, 6.55), (12, 8, 6.55), (22, 8, 6.5)], .26, 'rub'); A('leak', 0, 7.8, 6.95); box(0, 5.6, 4.1, 2.0, 3.0, 1.7, pl(), None, .2)
    with group((0, 3.0, 4.9)): plug(2, s, ['ge', 'br'], seal='red', base=1.4, off=(-4.6, -4.4, -2.6))
@scene
def s_glow(s):  # Gluehkerze mit Kerzenstecker
    back(); box(0, 9, -8, 44, 12, 9.4, cast(), None, .9)
    for x in (-10, 0, 10):
        if s == 2 and not x: ring(0, 5.2, 1.42, .62, .16, 'steel'); cyl(0, 5.2, 1.38, .56, .06, P('hole', '#050505', 0, .95), None, 'z', 30, b=.01); A('well', 0, 5.1, 1.5); continue
        cyl(x, 5.2, 1.2, 1.05, .9, 'steel', None, 'z', 6); cyl(x, 5.2, 2.0, .55, 1.0, 'steel'); cyl(x, 5.2, 2.9, .28, 1.0, 'steel')
        if x or not s: cyl(x, 5.2, 2.7, .75, 1.9, 'rub'); box(x, 5.2, 4.4, 1.0, 1.0, .5, 'rub', None, .2); tube([(x, 5.0, 4.7), (x, 3.6, 5.2), (x + 2, 2, 3.8), (x + 24, 1.4, .6)], .24, wm('rt'))
    A('w1', 1.0, 2.7, 4.75)
    if s == 2:
        with group((-4.6, -1.2, 1.2), (0, 80, 24)): cyl(0, 0, 0, .28, 2.6, 'steel'); cyl(0, 0, 2.5, .5, 1.6, 'steel'); cyl(0, 0, 4.0, .85, .8, 'steel', None, 'z', 6); cyl(0, 0, 4.8, .3, .9, 'steel')
    elif s: A('1c', 0, 5.2, 3.95); cyl(-4.6, .4, 1.6, .75, 1.9, 'rub', rot=(62, 0, -14)); cyl(-4.35, -1.25, 2.46, .3, .1, 'brass', rot=(62, 0, -14)); tube([(-4.7, .7, 1.4), (-4.9, 2.6, .8), (-7, 4, 2.2), (-14, 4, 2)], .24, wm('rt')); A('1h', -4.35, -1.36, 2.54)
    else: A('1h', 0, 4.75, 4.95)
@scene
def s_coil(s):  # Becherzuendspule Klemme 15, 1, 4
    back(); box(0, 9.5, -7, 40, 1.4, 17, body_paint(), None, .4); box(0, 7.9, -2.6, 9.4, .5, 3.2, 'steel', None, .15); [bolt(x, 7.6, -1, .5, '-y') for x in (-4, 4)]; cyl(0, 4.6, -6.6, 3.1, 8.4, P('can', '#a7acb0', .95, .32, dirt=.15), None, 'z', 72, b=.3); ring(0, 4.6, -1.2, 3.2, .22, 'steel'); cyl(0, 4.6, 1.8, 3.0, .7, pl(), None, 'z', 72); cyl(0, 4.6, 2.4, 1.25, 2.2, pl()); cyl(0, 4.6, 4.3, .8, 1.5, 'rub'); tube([(0, 4.6, 5.6), (.3, 4.8, 7.2), (4, 6, 7.4), (15, 8, 5)], .38, 'rub')
    for x, t, c, n in ((-2.0, '15', 'sw', '15'), (2.0, '1', 'gn', '1')):
        cyl(x, 3.6, 2.4, .42, .25, 'brass', None, 'z', 6); cyl(x, 3.6, 2.6, .2, .5, 'brass'); box(x, 3.0, 2.72, .62, 1.5, .09, 'brass', None, .02); num(t, x * 1.0, 1.9, 1.72 + .0, .62, (90, 0, 0))
        if s:
            A(n + 'c', x, 2.45, 2.85); X = -7.2 + (x > 0) * 2.4; box(X, -1.6, 1.0, .95, 1.6, .5, P('fast', '#c9ccd0', .9, .3), None, .1); box(X, -2.42, 1.14, .7, .05, .2, P('hole', '#050505'), None, 0); tube([(X, -.7, 1.25), (X, .8, 1.1), (X - 1, 2.6, .6), (X - 6, 5, 0)], .2, wm(c)); A(n + 'h', X, -2.42, 1.28); num(t, X, -2.45, .55, .5, (90, 0, 0))
        else: box(x, 2.4, 2.52, .95, 1.5, .5, P('fast', '#c9ccd0', .9, .3), None, .1); tube([(x, 1.7, 2.78), (x, .4, 2.6), (x * 1.6, -1.2, 1.4), (x * 2 + 5, -2.4, -2), (x + 14, -2, -4)], .2, wm(c)); A(n + 'h', x, 1.95, 3.0)
    A('w1', -2.6, -.4, 2.0)
@scene
def s_dist(s):  # Verteiler mit Hallgeberstecker und Zuendkabeln
    back(); box(0, 11, -9, 30, 8, 10, cast(), None, 1); cyl(0, 6.5, -6, 2.1, 4, cast()); cyl(0, 6.5, -2.6, 3.7, 2.8, cast(), None, 'z', 60); cyl(0, 6.5, .2, 3.8, 2.2, P('cap', '#5b1f17', 0, .35, coat=.4), None, 'z', 60, b=.3); cyl(0, 6.5, 2.2, 3.2, 1.0, P('cap', '#5b1f17'), None, 'z', 60, 2.6, .3); [box(x, 6.5, -1.6, .25, 1, 3.2, 'steel', None, .05) for x in (-3.9, 3.9)]
    T = [(0, 0, (-13, 10, 6)), (-2.0, -1.2, (-14, 0, 5)), (2.0, -1.2, (13, 0, 6)), (-1.7, 1.7, (-12, 15, 8)), (1.7, 1.7, (12, 15, 8))]
    for i, (x, y, e) in enumerate(T):
        cyl(x, 6.5 + y, 3.0, .62, 1.7, P('cap', '#5b1f17')); cyl(x, 6.5 + y, 4.2, .72, 1.5, 'rub'); tube([(x, 6.5 + y, 5.5), (x * 1.3, 6.5 + y * 1.3, 7.0), (x + e[0] * .4, 6.5 + e[1] * .25, 7.4), (e[0] * 1.3, 6 + e[1] * .4, e[2] - 2)], .38, P('hv', '#23262b', 0, .45))
    A('kv1', -5.6, 6.0, 7.35); A('kv2', 5.2, 6.2, 7.5); A('kv3', -4.9, 8.6, 7.5); A('kv4', 4.9, 8.6, 7.6); A('kvc', -.4, 6.5, 6.6); text('1', -2.0, 4.3, 3.35, .6, 'lab', (60, 0, 0)); box(0, 3.6, -2.2, 3.2, 2.2, 2.0, pl(), None, .2)
    with group((0, 1.5, -1.2)): plug(3, s, ['rt', 'gn', 'br'], seal='grn', base=1.5, off=(-4.6, -3.2, -.7), names=['1', '2', '3'])
@scene
def s_lamp(s):  # H7 im Reflektor von hinten, Massepunkt am Blech
    back(); box(6, 9.4, -9, 46, 1.2, 24, body_paint(), None, .5); cyl(-1.5, 9, .3, 6.0, 3.0, pl(), None, '-y', 80, 5.2, .3); cyl(-1.5, 6.1, .3, 4.0, .4, 'plas2', None, '-y', 60); cyl(-1.5, 5.8, .3, 1.9, .5, 'steel', None, '-y', 48); tube([(-4.4, 5.6, 1.4), (-3, 5.3, 1.9), (0, 5.3, 1.9), (1.4, 5.6, 1.4)], .1, 'steel'); cyl(-1.5, 5.4, .3, 1.25, 1.2, P('inner', '#4a4e53', 0, .6), None, '-y', 40)
    for i, x in enumerate((-2.2, -.8)):
        box(x, 3.5, .24, .75, 2.2, .12, P('pin', '#e6c878', .55, .3, emit=.22), None, .03)
        if s: A(f'{i + 1}c', x, 2.5, .34)
    def pg7():
        box(0, 0, -.9, 3.0, 1.8, 1.8, P('cer', '#c8c2b2', 0, .6), None, .2); box(0, -1.2, -.6, 2.4, .8, 1.2, P('cer', '#c8c2b2'), None, .15)
    if s:
        with group((-7.2, -1.2, -.4), (0, 0, 180 + 16)):
            pg7(); [box(x, .92, -.32, .85, .06, .64, P('hole', '#050505'), None, .02) for x in (-.7, .7)]; [box(x, .95, -.1, .6, .03, .2, P('cont', '#c9a24a', 1, .3), None, 0) for x in (-.7, .7)]; tube([(-.6, -1.5, .1), (-.4, -3.2, .3), (3, -5, 0), (9, -6, -1)], .19, wm('gn')); tube([(.6, -1.5, .1), (.7, -3.0, .5), (4, -4.4, .4), (9, -5, -.4)], .19, wm('br')); A('1h', .7, 1.0, 0); A('2h', -.7, 1.0, 0)
        tube([(-15, 4.6, 0), (-9, 5, -4.4), (0, 4, -5.6), (6.6, 6.5, -4.2)], .19, wm('br'))
    else:
        with group((-1.5, 2.6, .3)): pg7(); tube([(-.7, -1.5, 0), (-.8, -3.0, 0), (-3, -4.6, -1.6), (-12, -5, -4)], .19, wm('gn')); tube([(.7, -1.5, 0), (.8, -3.0, 0), (3, -3.6, -2.4), (6, .4, -4), (8, 3.8, -4.2)], .19, wm('br')); A('1h', -.7, -1.65, .24); A('2h', .7, -1.65, .24); A('w1', -1.35, -3.6, -.25)
    cyl(8.2, 8.75, -4.2, 1.3, .1, P('bare', '#c2c5c7', .9, .4), None, '-y'); cyl(8.2, 8.6, -4.2, .95, .2, P('cop2', '#c59a63', 1, .35), None, '-y'); bolt(8.2, 8.4, -4.2, .62, '-y'); box(7.0, 8.4, -4.55, 2.0, .3, .7, P('cop2', '#c59a63'), None, .08); A('gp', 8.2, 7.9, -4.0)
# ---------- Versorgung ----------
@scene
def s_bat(s):
    back(); box(0, 7, -10, 25, 15, 13.6, pl(), None, .5); box(0, 7, 3.4, 25.4, 15.4, .9, pg(), None, .3); [cyl(-9 + i * 3.6, 7.4, 4.2, .95, .25, pl()) for i in range(6)]; box(0, 2.4, 4.3, 12, 3.6, .06, 'lab', None, .02); text('12 V  60 Ah  680 A (EN)', 0, 2.8, 4.37, .85, 'plas', (0, 0, 0)); text('+', -9.4, 5.4, 4.32, 2.2, 'red', (0, 0, 0)); text('–', 9.4, 5.4, 4.32, 2.2, 'lab', (0, 0, 0))
    def clampk(x, y, z, m, cab, right):
        ring(x, y, z + .8, 1.25, .42, m); cyl(x, y, z + .3, 1.6, 1.0, m); box(x + right * 1.9, y, z + .3, 1.7, 1.5, 1.0, m, None, .15); cyl(x + right * 1.9, y - 1.2, z + .8, .4, 2.6, 'steel', None, 'y'); bolt(x + right * 1.9, y - .9, z + .8, .5, '-y')
    cyl(-9, 2, 4.2, .98, 1.9, 'alu', None, 'z', 40, .9); clampk(-9, 2, 4.2, 'alu', 'rt', -1); tube([(-11.6, 2, 5.0), (-13.4, 1.4, 5.4), (-16, -2, 3), (-19, -5, -4)], .75, wm('rt')); box(-9.2, 4.2, 5.6, 3.6, 3.6, .25, P('capr', '#a8120c', 0, .4), None, .15, (38, 0, 0)); A('BAT+', -9, 1.8, 6.15); A('cr', -9, 1.8, 6.15)
    cyl(9, 2, 4.2, .88, 1.9, 'alu', None, 'z', 40, .8)
    if s:
        with group((4.5, -6.6, 1.2), (12, 0, 40)): clampk(0, 0, 0, 'alu', 'sw', 1)
        tube([(6.4, -5.4, 2), (9, -4.4, 2.2), (14, -5, 0), (18, -6, -6)], .75, wm('sw')); A('BAT-', 9, 1.8, 6.15)
    else: clampk(9, 2, 4.2, 'alu', 'sw', 1); tube([(11.6, 2, 5.0), (13.2, 1.2, 5.3), (15.2, -2.4, 3), (17, -6, -5)], .75, wm('sw')); A('BAT-', 9, 1.8, 6.15); A('w1', 12.7, 1.3, 5.5)
    A('case', 0, .2, 0)
@scene
def s_start(s):  # Magnetschalter mit Klemme 30, 45, 50
    back(); box(0, 13, -10, 40, 4, 22, cast(), None, 1); cyl(-13, 7, -3, 4.4, 20, iron(), None, 'x', 72, b=.4); cyl(7, 7, -3, 4.6, 3, cast(), None, 'x', 72, b=.4); cyl(-10, 5.6, 4.0, 2.7, 13, 'zinc', None, 'x', 60, b=.25); cyl(-10.8, 5.6, 4.0, 2.6, .9, pl(), None, 'x', 60)
    for z, y, n in ((5.2, 3.4, '30'), (2.4, 3.4, '45')): cyl(-9.0, y + .6, z, .42, 2.6, 'cop', None, '-y'); cyl(-9.0, y - .2, z, .8, .5, 'brass', None, '-y', 6)
    box(-9, 3.55, 6.0, 1.5, .3, 2.4, 'cop', None, .1); tube([(-9, 3.55, 7.6), (-9, 3.4, 9.2), (-7, 3, 11), (2, 3, 13)], .85, wm('rt')); cyl(-9, 3.55, 7.0, .95, 1.5, 'rub', None, 'z'); box(-9, 3.55, 1.2, 1.5, .3, 1.2, 'cop', None, .1); tube([(-9, 3.6, 1.4), (-9, 3.4, .2), (-8.4, 4, -.6)], .7, P('litz', '#b5713a', .9, .5, bump=.6, scale=12)); box(-6.2, 2.7, 4.4, .75, 1.5, .1, 'brass', None, .02); box(-6.2, 2.0, 4.18, .95, 1.4, .5, 'plas2', None, .1); tube([(-6.2, 1.4, 4.4), (-6.2, .2, 4.2), (-4, -1.4, 2.6), (6, -2.4, 0)], .22, wm('sw'))
    for t, x, z in (('30', -10.9, 5.0), ('45', -10.9, 2.2), ('50', -4.4, 5.6)): num(t, x, 2.6 if t != '50' else 1.7, z, .8)
    A('30', -9, 2.6, 5.2); A('50', -6.2, 1.9, 4.75); A('45', -9, 2.6, 2.4); A('w1', -8.9, 2.5, 8.7); A('w50', -5.6, -.2, 3.7)
@scene
def s_gen(s):  # Generatorrueckseite mit B+
    back(); cyl(0, 13, 0, 7.6, 6.4, cast(), None, '-y', 90, b=.5); cyl(0, 6.8, 0, 7.0, 1.2, pl(), None, '-y', 90, b=.4)
    for a in range(20): q = a * math.pi / 10; box(5.2 * math.cos(q), 5.6, 5.2 * math.sin(q) - .16, 2.0, .12, .34, P('hole', '#050505'), None, .05, (0, -math.degrees(q), 0))
    cyl(0, 5.7, 0, 2.4, .5, 'steel', None, '-y', 50); cyl(0, 5.3, 0, .8, .6, 'steel', None, '-y'); box(-4.6, 4.8, 2.9, 3.0, 1.4, 2.4, pl(), None, .3); cyl(-4.6, 4.4, 4.0, .45, 2.8, 'cop', None, '-y'); cyl(-4.6, 3.0, 4.0, .95, .35, 'cop', None, '-y'); cyl(-4.6, 2.75, 4.0, .85, .6, 'brass', None, '-y', 6); box(-5.8, 2.95, 3.4, 2.4, .3, 1.2, 'cop', None, .1); tube([(-6.8, 2.95, 4), (-8.6, 2.6, 4.3), (-12, 1, 3), (-20, 0, -2)], .75, wm('rt')); num('B+', -2.6, 4.0, 4.7, .95); box(4.6, 4.8, 2.9, 3.0, 2.0, 1.9, 'plas2', None, .2); tube([(4.6, 3.8, 3.8), (4.8, 2, 3.6), (8, 0, 1), (16, -1, -2)], .25, wm('bl'))
    A('B', -4.6, 1.85, 4.05); A('w1', -9.4, 1.6, 3.9); [bolt(6.6 * math.cos(q), 5.9, 6.6 * math.sin(q), .5, '-y') for q in (1.57, 3.6, 5.8)]
@scene
def s_mass(s):  # Motormasseband zwischen Block und Laengstraeger
    back(); box(-11, 8, -9, 20, 8, 17, iron(), None, 1.2); [box(-17 + i * 4, 3.9, -7, .5, .6, 12, iron(), None, .15) for i in range(3)]; box(13, 7, -8, 18, 9, 11, body_paint(), None, .8); tube([(-7.2, 2.7, 1.5), (-3.6, 1.2, 1.2), (1, .4, -1.6), (4.6, .8, -.6), (7.8, 1.7, .4)], .62, P('litz', '#b5713a', .9, .5, bump=.7, scale=14)).scale = (1, 1, 1)
    for x, y, z, n in ((-7.6, 3.6, 1.5, 'ENG'), (8.2, 2.3, .4, 'CHASSIS')): cyl(x, y, z, 1.35, .18, P('bare', '#c2c5c7', .9, .4), None, '-y'); cyl(x, y - .15, z, 1.15, .3, P('tin', '#b9bcbd', 1, .35), None, '-y'); box(x + (1.3 if x < 0 else -1.3), y - .35, z - .5, 1.6, .5, 1.0, P('tin', '#b9bcbd'), None, .15); bolt(x, y - .45, z, .8, '-y'); A(n, x, y - 1.1, z + .1)
    A('strap', .6, 0, -1.2)
@scene
def s_relay(s):  # Relais auf Sockel mit Pruefadapter
    back('in'); box(0, 9, -9, 40, 2, 26, pl(), None, .4); box(0, 5.6, -4.6, 13, 5, 2.6, pl(), None, .4)
    for x in (-8.8, 8.8): box(x, 5.4, -2, 3.8, 3.8, 5, pg(), None, .3)
    P2 = [('30', -2.0, 5.0), ('85', -2.0, 7.0), ('86', 2.0, 7.0), ('87', 2.0, 5.0)]; box(0, 6, -2.1, 6.4, 5.4, .5, 'plas2', None, .15)
    for n, x, y in P2: box(x, y, -1.6, .9, .14, 1.0, 'brass', None, .02); box(x * 1.55, y - .1, -1.1, 1.6, .6, .5, 'plas2', None, .1); cyl(x * 1.95, y - .1, -.85, .32, .9, wm('rt' if n in ('30', '87') else 'bl'), None, 'z'); A(n, x * 1.95, y - .1, .1); y < 6 and num(n, x * 1.95, 2.95, -2.6, .7)
    box(0, 6, -.6, 5.6, 5.2, 5.6, P('rel', '#2b2f34', 0, .4), None, .25); box(0, 3.38, .8, 4.4, .04, 3.4, 'lab', None, .02); text('K17  12 V 40 A', 0, 3.34, 3.6, .5, 'plas', (90, 0, 0)); text('30  85  86  87', 0, 3.34, 1.4, .5, 'plas', (90, 0, 0)); tube([(-1.4, 3.35, 2.8), (-.4, 3.35, 2.8), (.5, 3.35, 3.1)], .05, 'plas'); tube([(.8, 3.35, 2.8), (1.6, 3.35, 2.8)], .05, 'plas')
# ---------- Sicherungen: 0 gesteckt, 1 gezogen, 2 durchgebrannt ----------
FS = ['F1', 'F2', 'F3', 'F4', 'F5', 'F7', 'F12', 'F13', 'F15', 'F16', 'F17', 'F18', 'F20', 'F21', 'F22', 'F24']
FC = {5: '#c98a4a', 7.5: '#7b4a21', 10: '#a51612', 15: '#2a63b8', 20: '#d3b31c', 25: '#d8d8d2', 30: '#2f8a4a', 40: '#d8640f', 50: '#a51612', 60: '#d3b31c', 80: '#e6e6e0', 100: '#2a63b8'}
AMP = dict(F1=15, F2=20, F3=25, F4=7.5, F5=5, F7=15, F12=10, F13=10, F15=15, F16=20, F17=10, F18=50, F20=40, F21=30, F22=15, F24=25)  # wie FUSES in js/car.js
@scene
def s_fuse(s):
    back('in'); box(0, 4, -4, 40, 22, 3, pl(), None, .5); box(0, 4, -1.2, 31, 15, .6, pg(), None, .3)
    for i, f in enumerate(FS):
        x, y = -11.9 + (i % 8) * 3.4, 7.4 if i < 8 else .4; a = AMP.get(f, 10); c = min(FC, key=lambda k: abs(k - a)); box(x, y, -.7, 1.5, 3.9, .7, pl(), None, .12)
        for k, dy in (('a', .95), ('b', -.95)): box(x, y + dy, -.02, .42, 1.0, .06, P('hole', '#050505'), None, 0)
        if s == 1:
            for dy in (.95, -.95): box(x, y + dy, -.05, .16, .7, .1, 'brass', None, .02)
        else:
            m = mat(f'fu{c}', FC[c], 0, .22, trans=.35); [box(x, y + dy, -.2, .12, 1.0, .9, P('tin', '#b9bcbd', 1, .35), None, .02) for dy in (.95, -.95)]; box(x, y, .25, .78, 3.5, 1.35, m, None, .16); box(x, y, 1.5, .62, 1.7, .22, m, None, .08)
            for dy in (.95, -.95): box(x, y + dy, 1.58, .3, .5, .05, P('tin', '#b9bcbd', 1, .35), None, .02)
            text(str(int(a)), x, y, 1.74, .8, 'lab' if c not in (25, 80) else 'plas', (0, 0, 90))
            if s == 0: tube([(x + .42, y + .7, .7), (x + .42, y + .2, 1.1), (x + .42, y - .2, 1.1), (x + .42, y - .7, .7)], .06, P('tin', '#b9bcbd'))
            else: tube([(x + .42, y + .7, .7), (x + .42, y + .35, .95)], .06, P('tin', '#b9bcbd')); tube([(x + .42, y - .35, .95), (x + .42, y - .7, .7)], .06, P('tin', '#b9bcbd')); cyl(x + .41, y, .95, .42, .02, P('soot', '#0b0a09', 0, .9), None, 'x'); ball(x, y, 1.62, (.27, .62, .1), P('soot', '#0b0a09', 0, .9))
        z = .15 if s == 1 else 1.66; A(f + ':a', x, y + .95, z); A(f + ':b', x, y - .95, z); A(f, x, y, z)
    cyl(16.4, 4, -1, .6, 1.8, 'cop'); cyl(16.4, 4, .2, 1.3, .5, 'brass', None, 'z', 6); tube([(16.4, 4.4, -.2), (16.6, 9, 0), (17, 17, -1)], .85, wm('rt')); num('30', 16.4, 1.6, -.55, 1.1, (0, 0, 0)); A('BOX', 16.4, 4, .95)
@scene
def s_torp(s):  # Torpedosicherungen
    back('in'); box(0, 4, -4, 40, 22, 3, pl(), None, .5); box(0, 4, -1.2, 31, 15.4, .6, pg(), None, .3); [box(0, y, -.7, 30, .3, 1.0, pl(), None, .1) for y in (4, )]
    for i, f in enumerate(FS):
        x, y = -11.9 + (i % 8) * 3.4, 7.9 if i < 8 else .1; a = AMP.get(f, 10); m = P('tor%d' % a, {5: '#d8c21c', 8: '#e7e4da', 16: '#b3231a', 25: '#2a5fb0'}[min((5, 8, 16, 25), key=lambda k: abs(k - a))], 0, .35, coat=.3)
        for dy in (1.75, -1.75): box(x, y + dy, -.6, 1.0, .22, 1.7, 'brass', None, .05); box(x, y + dy * 1.05, -.6, 1.2, .5, .3, 'brass', None, .05)
        if s != 1:
            for d in (1, -1): cyl(x, y + d * .05, .55, .55, 1.45, m, None, 'y' if d > 0 else '-y', 24, .5, .02)
            for d in (1, -1): cyl(x, y + d * 1.4, .55, .5, .28, 'steel', None, 'y' if d > 0 else '-y', 24, .12)
            if s == 0: box(x, y, 1.05, .28, 2.9, .05, P('tin', '#b9bcbd', 1, .35), None, .02)
            else: [box(x, y + d * .95, 1.05, .28, 1.0, .05, P('tin', '#b9bcbd', 1, .35), None, .02) for d in (1, -1)]; cyl(x, y, 1.02, .4, .04, P('soot', '#0b0a09', 0, .9))
        A(f + ':a', x, y + 1.75, 1.12); A(f + ':b', x, y - 1.75, 1.12); A(f, x, y, 1.0)
    cyl(16.4, 4, -1, .6, 1.8, 'cop'); cyl(16.4, 4, .2, 1.3, .5, 'brass', None, 'z', 6); tube([(16.4, 4.4, -.2), (16.6, 9, 0), (17, 17, -1)], .85, wm('rt')); num('30', 16.4, 1.6, -.55, 1.1, (0, 0, 0)); A('BOX', 16.4, 4, .95)
# ---------- Steuergeraet, Kombi, OBD ----------
BX = [['ckp1', 'ckp2', 'cmp', 'cts', 'maf', 'map', 'gnd', 'canh', 'canl'], ['VL', 'VR', 'HL', 'HR', '', '', '', '', '']]
@scene
def s_ecu(s):  # Pruefbox zwischen Steuergeraet und Kabelbaum
    back('in'); box(0, 3, -2.4, 33, 15, 3.4, P('boxg', '#2c5a78', 0, .45, bump=.05, scale=12), None, .6); box(0, 3, .95, 31, 13, .12, P('boxf', '#d9d8d0', 0, .5), None, .1); box(-7, 15, -1.5, 16, 7, 3.4, cast(), None, .5); [box(-14 + i * 1.6, 15, 1.7, .5, 6.4, .5, cast(), None, .1) for i in range(9)]; tube([(-7, 11.6, 0), (-6, 10.8, .2), (-4, 10.2, 0)], 1.0, 'rub', None, 10); tube([(9, 10.2, 0), (10, 12, .4), (16, 17, 0), (28, 20, -1)], 1.0, 'rub', None, 40)
    k = 0
    for r in range(4):
        for i in range(12):
            x, y = -13.2 + i * 2.4, 7.4 - r * 2.9; k += 1; cyl(x, y, 1.05, .62, .55, P('soc' + str(r % 2), '#111315' if r % 2 else '#8f1712', 0, .4), None, 'z', 28); cyl(x, y, 1.6, .28, .02, P('hole', '#050505'), None, 'z', 20); num(k, x, y - 1.0, 1.09, .55, (0, 0, 0), 'plas')
    for n, i, r in (('ckp1', 0, 0), ('ckp2', 1, 0), ('cmp', 3, 0), ('cts', 5, 0), ('maf', 7, 0), ('map', 9, 0), ('gnd', 1, 1), ('H', 4, 1), ('L', 5, 1), ('VL', 1, 2), ('VR', 4, 2), ('HL', 7, 2), ('HR', 10, 2)): A(n, -13.2 + i * 2.4, 7.4 - r * 2.9, 1.7)
@scene
def s_kombi(s):  # Kombiinstrument Rueckseite
    back('in'); box(0, 6, -5, 30, 5, 12, pl(), None, 1.2); [box(-12 + i * 3, 3.4, -3.6, .4, .4, 9, pl(), None, .1) for i in range(9)]
    with group((0, .6, 0)):
        box(0, 1.6, -1.6, 13, 2.6, 3.2, pl(), None, .2); box(0, -.6, -1.35, 12, 2.4, 2.7, P('kst', '#1f4a86', 0, .45), None, .2); box(4.2, -.6, 1.3, 2.4, 1.6, .5, P('kst', '#1f4a86'), None, .1)
        for r in range(2):
            for i in range(16):
                x, z = -5.25 + i * .7, .6 - r * 1.2; box(x, -1.82, z - .24, .44, .06, .48, P('hole', '#050505'), None, .02)
                if (i * 7 + r * 3) % 5 < 3 or (r == 0 and i in (8, 9)): c = ['br', 'rt', 'sw', 'bl', 'gr', 'gn', 'ge'][(i * 3 + r) % 7]; c = 'og' if (r == 0 and i in (8, 9)) else c; tube([(x, -1.7, z), (x, -2.8, z), (x * .5 + 3, -4.2, -1 - r * .3), (11, -5, -3), (17, -4, -6)], .12, wm(c))
        for n, i in (('H', 8), ('L', 9)): A(n, -5.25 + i * .7, -1.9, .78)
@scene
def s_obd(s):  # DLC nach ISO 15031-3
    back('in'); box(0, 5.5, -7, 34, 6, 18, pl(), None, 1.4)
    with group((0, .6, 0)):
        w = 10.4; box(0, 1.6, -2.1, w + .6, 2.2, 4.2, P('dlc', '#20242a', 0, .45), None, .5); box(0, .52, -1.65, w - .5, .1, 3.3, P('hole2', '#0a0b0c', 0, .8), None, .3); box(0, .1, -.32, w - 2.0, 1.2, .64, P('dlc', '#20242a'), None, .1)
        for n in range(16): x, z = -3.99 + (n % 8) * 1.14, .98 if n < 8 else -.98; box(x, .3, z - .34, .55, .3, .68, P('facerim', '#2c2f33', 0, .5), None, .03); box(x, .13, z - .24, .22, .05, .48, P('cont', '#c9a24a', 1, .3), None, .02); A(str(n + 1), x, .08, z); num(n + 1, x, -.02 if 0 else .44, z + (.52 if n < 8 else -.52), .3)
        A('dlc', 0, -.4, 0)
    text('OBD', 0, 2.45, 3.4, 1.0, 'gry', (90, 0, 0))
# ---------- Mechanik ----------
@scene
def s_fuel(s):  # Verteilerrohr mit Pruefanschluss
    back(); box(0, 11, -8, 44, 8, 9, cast(), None, 1); cyl(-22, 5.5, 1.5, 1.5, 36, 'aluc', None, 'x'); [cyl(x, 5.5, -2.6, .95, 3.0, 'gry') for x in (-13, -4, 5)]; cyl(14, 5.5, 1.5, 1.9, 2.4, 'steel', None, 'x'); tube([(16.4, 5.5, 1.5), (18, 5.5, 1.5), (22, 4, 0)], .6, 'steel'); cyl(-.4, 5.5, 2.8, .75, .8, 'aluc', None, 'z', 6); cyl(-.4, 5.5, 3.6, .55, 1.4, 'steel'); [ring(-.4, 5.5, 3.8 + i * .22, .54, .07, 'steel') for i in range(5)]; cyl(-.4, 5.5, 4.9, .18, .25, 'brass'); cyl(-3.6, 1.0, -1.2, .8, 1.0, 'plas2', None, 'z'); ring(-3.6, 1.0, -.2, .78, .12, 'plas2'); tube([(-20, 3.5, 4.6), (-10, 3, 4.4), (-4, 2.4, -2.0), (6, 1, -5), (26, 0, -7)], .55, 'blu'); A('port', -.4, 5.4, 5.1); A('ret', -7, 2.2, 1.6); text('FUEL', -9, 4.0, 1.6, .8, 'gry', (90, 0, 0))
@scene
def s_plug(s):  # Kerzenschacht offen
    back(); box(0, 8, -9, 46, 16, 8, cast(), None, .8); box(0, 8, -1.4, 46, 9, 1.4, pl(), None, .6)
    for x in (-12.5, 0, 12.5):
        ring(x, 7, .05, 1.75, .42, 'rub'); cyl(x, 7, -.02, 1.6, .05, P('hole', '#050505', 0, .95), None, 'z', 48)
        if x: box(x, 7, .1, 4.4, 5.8, 1.9, pl(), None, .35); box(x, 3.4, .2, 2.8, 2.6, 1.5, 'plas2', None, .15)
    A('well', 0, 6.4, .3)
    with group((-5.6, -3.4, -.6), (0, 78, 26)): cyl(0, 0, 0, .55, 1.9, 'steel'); cyl(0, 0, 1.9, .95, .9, 'steel', None, 'z', 6); cyl(0, 0, 2.8, .6, 2.6, P('cerw', '#ece9e2', 0, .2, coat=.6)); cyl(0, 0, 5.4, .3, .9, 'steel'); [ring(0, 0, .2 + i * .22, .55, .06, 'steel') for i in range(7)]
    box(0, -3, -4.5, 44, 7, 3.2, cast(), None, .5); cyl(8.5, -2.2, -1.4, 2.3, 1.1, pl(), None, 'z', 12); text('OIL', 8.5, -2.2, -.26, .9, 'yel', (0, 0, 0)); A('oil', 8.5, -2.4, 0)
@scene
def s_tail(s):  # Endrohr
    back('under'); box(0, 10, 3, 60, 4, 16, body_paint(), None, 2); sheet(lambda u, v: (4.1 * math.cos(u * 2 * math.pi), v * 18, -1 + 4.1 * math.sin(u * 2 * math.pi)), 90, 2, P('chr', '#c9ccd0', 1, .16), None, .05); sheet(lambda u, v: (3.95 * math.cos(u * 2 * math.pi), v * 18 + .1, -1 + 3.95 * math.sin(u * 2 * math.pi)), 90, 2, P('sootp', '#3a3632', .4, .75, bump=.3, scale=2), None, .05); cyl(0, 18, -1, 4, .2, P('hole', '#050505'), None, '-y'); ring(0, 0, -1, 4.0, .24, P('chr', '#c9ccd0'), None, 'y'); A('in', 0, 1.0, -2.2); A('edge', 5.4, -.4, 3.0)
@scene
def s_disc(s):  # Bremsscheibe mit Sattel
    back('under'); cyl(0, 8, 0, 11.6, 1.0, P('dsk', '#8f9498', .95, .32, bump=.12, scale=3), None, '-y', 120, b=.08); cyl(0, 7.06, 0, 10.9, .1, P('dsk2', '#a9aeb2', .9, .34, bump=.1, scale=2), None, '-y', 120, b=.02); cyl(0, 7.0, 0, 6.6, .6, iron(), None, '-y', 90, b=.2); cyl(0, 6.4, 0, 3.0, 1.0, iron(), None, '-y', 60, b=.2); [bolt(4.6 * math.cos(a * 1.2566 + .3), 6.4, 4.6 * math.sin(a * 1.2566 + .3), .7, '-y', 'steel') for a in range(5)]; ring(0, 7.05, 0, 11.4, .18, 'rust', None, 'y')
    with group((0, 0, 0), (0, -42, 0)): box(0, 6.3, 6.8, 8.6, 4.6, 5.6, iron(), None, 1.0); box(0, 6.8, 6.4, 6.4, .7, 4.4, P('pad', '#4a3a30', .2, .8), None, .1); box(0, 3.8, 7.6, 5, .5, 3.4, iron(), None, .3)
    A('disc', -7.4, 6.9, -3.6); A('edge', -11.2, 6.9, -2.0); A('hub', 0, 5.3, 0); A('pad', 7.8, 5.2, 3.4)
@scene
def s_fluid(s):  # Ausgleichsbehaelter offen
    back(); box(0, 11, -8, 40, 3, 20, body_paint(), None, .6); box(0, 5, -5, 9, 7, 6.4, P('tank', '#dcd6bf', 0, .3, trans=.45), None, .9); cyl(0, 5, 1.2, 2.6, 1.6, P('tank', '#dcd6bf'), None, 'z', 60); [ring(0, 5, 1.6 + i * .5, 2.6, .12, P('tank', '#dcd6bf')) for i in range(2)]; cyl(0, 5, 2.75, 2.35, .06, P('oilf', '#c99a34', 0, .05, coat=1), None, 'z', 60); cyl(8.2, .4, -2.4, 3.0, 1.4, P('capy', '#d9b21a', 0, .4), None, 'z', 60, b=.2); text('DOT 4', 8.2, .4, -.95, .9, 'plas', (0, 0, 0)); cyl(0, 6.5, -7.6, 2.0, 3, cast()); text('MAX', 0, 1.45, -.4, .6, 'plas', (90, 0, 0)); text('MIN', 0, 1.45, -3, .6, 'plas', (90, 0, 0)); A('res', 0, 4.8, 2.9); A('cap', 8.2, .2, -.8)
@scene
def s_intake(s):  # Ansaugschlauch und Saugrohr zum Einleiten von Nebel, Endoskop am Drosselklappenteil
    back(); box(4, 9, -4, 10, 8, 9.4, cast(), None, .8); cyl(4, 5.2, .6, 3.4, 2.0, cast(), None, '-y', 70); cyl(4, 3.22, .6, 2.9, .08, P('hole', '#050505', 0, .9), None, '-y', 60, b=.01); cyl(4, 3.12, .6, 2.6, .08, P('klap', '#8f7a45', .8, .4), None, '-y', 60, b=.02); cyl(1.2, 3.02, .6, .2, 5.6, 'steel', None, 'x'); [bolt(4 + d, 3.2, .6 + e, .42, '-y') for d in (-3.6, 3.6) for e in (-3, 3)]; cyl(-5, -1.75, .2, 2.75, .05, P('hole', '#050505'), None, '-y', 60, b=.01); tube([(-20, 6, -2), (-10, 4, -1), (-6.5, 1.4, 0), (-5, -1.6, .2)], 2.9, 'rub', None, 18); ring(-5, -1.9, .2, 2.7, .35, 'rub', None, 'y'); cyl(8.8, 7, 4.8, .5, 1.6, 'steel'); tube([(8.8, 7, 6.2), (9.4, 6.4, 7.6), (14, 6, 7)], .5, 'rub'); A('thr', 4, 3.0, .6); A('vac', 8.8, 6.8, 6.2); A('hose', -5, -2.0, .4)

VIEW = {'bat': ((2, -27, 22), (.4, .2, 2.2), 42), 'start': ((3, -19, 11), (-3.8, 3, 3.8), 46), 'gen': ((0, -18, 9), (-2.6, 4, 1.2), 42), 'mass': ((2, -24, 14), (0, 3, 0), 46), 'relay': ((1.5, -15, 11), (0, 5, .6), 46), 'fuse': ((0, -13, 31), (1.2, 3.8, 0), 37), 'torp': ((0, -13, 31), (1.2, 3.8, 0), 37), 'ecu': ((0, -19, 29), (0, 3.6, 0), 39), 'kombi': ((3, -18, 9), (0, 0, -.4), 48), 'obd': ((1.5, -19, 6), (0, 1, 0), 52), 'lamp': ((2, -22, 11), (0, 2.6, -.6), 46), 'dist': ((1, -23, 13), (-.6, 2.6, 2.6), 42), 'coil': ((.6, -19, 13), (-1.4, 1.8, 1.0), 46), 'glow': ((1, -17, 11), (-1, 2.6, 2.6), 56), 'cop': ((1.2, -17, 14), (-1.2, 1.9, .5), 60), 'inj': ((1.2, -17, 12), (-1.2, 1.4, .8), 62), 'injd': ((1.2, -17, 15), (-1.2, 2.6, 4.5), 54), 'fuel': ((2, -18, 12), (0, 3, 1), 46), 'plug': ((1, -20, 17), (0, 2, -.6), 46), 'tail': ((7, -25, 7), (.6, 0, -.6), 46), 'disc': ((5, -31, 7), (0, 6, 0), 46), 'fluid': ((2, -17, 14), (1.6, 3, -.4), 44), 'intake': ((2, -21, 11), (0, 2, .8), 44)}
N2 = ['ckp', 'hall', 'cts', 'maf', 'map', 'o2', 'fp', 'wss', 'hx', 'cop', 'inj', 'injd', 'glow', 'coil', 'dist', 'lamp', 'bat']
def states(k): return 3 if k in ('fuse', 'torp', 'glow') else 2 if k in N2 else 1
def run(out, k, s):
    reset(); ANK.clear(); lib.CUR[0] = None; lights(); S[k](s); v = VIEW.get(k); cam(*v) if v else cam(); light((0, -17, 6), (0, 0, 0), 2, 380); bpy.context.view_layer.update()
    if not os.environ.get('NUR_ANKER'): render(f'{out}/d_{k}_{s}', W, H, SPP, ids=False, exposure=.38)
    bpy.context.scene.render.resolution_x, bpy.context.scene.render.resolution_y = W, H; sc = bpy.context.scene; J = {}
    for n, e in ANK.items(): q = world_to_camera_view(sc, sc.camera, e.matrix_world.translation); J[n] = [round(q.x * 1200), round((1 - q.y) * 1200 * H / W)]
    json.dump(J, open(f'{out}/d_{k}_{s}.json', 'w'))
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); L = sys.argv[2:]
    if L == ['alle']: L = list(S)
    for a in L:
        k, _, s = a.partition(':')
        for t in ([int(s)] if s else range(states(k))): run(out, k, t); print('fertig', k, t, flush=True)
