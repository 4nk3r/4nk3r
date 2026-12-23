"""Karriere: Werkstatträume und Ausrüstung in fester Parallelprojektion (45 Grad, 30 Grad Neigung), damit Einzelbilder an jeder Stelle passen.
Einheit 1 = 10 cm. Aufruf: garage.py <ausgabe> [namen]. Bild rechts = (x-y)/wurzel2, oben = (x+y)/wurzel2*sin30 + z*cos30"""
import sys, os, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import body
from lib import *
OUT = sys.argv[1]; SPP = int(os.environ.get('SPP', 40)); PX = 7.0; os.makedirs(OUT, exist_ok=True); r2 = math.sqrt(.5)
P = lambda n, c, me=0, ro=.45, **k: mat('q_' + n, c, me, ro, **k)
def pr(x, y, z=0): return (x - y) * r2, (x + y) * r2 * .5 + z * math.cos(math.radians(30))
def shot(key, pts, spp=SPP, px=PX, pad=6):
    q = [pr(*p) for p in pts]; x0, x1, y0, y1 = min(a for a, _ in q) - pad, max(a for a, _ in q) + pad, min(b for _, b in q) - pad, max(b for _, b in q) + pad; w, h = x1 - x0, y1 - y0
    R = Vector((r2, -r2, 0)); U = Vector((r2 * .5, r2 * .5, math.cos(math.radians(30)))); D = Vector((r2 * math.cos(math.radians(30)), r2 * math.cos(math.radians(30)), -.5)); c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = max(w, h); c.clip_end = 3000; o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); o.location = R * (x0 + x1) / 2 + U * (y0 + y1) / 2 - D * 900; o.rotation_euler = D.to_track_quat('-Z', 'Y').to_euler(); s = bpy.context.scene; s.camera = o; s.render.film_transparent = True; s.render.image_settings.color_mode = 'RGBA'
    render(f'{OUT}/{key}', round(w * px), round(h * px), spp, ids=False, exposure=.1); json.dump(dict(x=-x0 / w, y=y1 / h, w=w), open(f'{OUT}/{key}.json', 'w'))
def sun():
    world(.75, (.86, .9, .96)); l = bpy.data.lights.new('s', 'SUN'); l.energy = 2.6; l.angle = .35; l.color = (1, .96, .9); o = bpy.data.objects.new('s', l); bpy.context.collection.objects.link(o); o.rotation_euler = (math.radians(38), math.radians(-22), 0)
def catch(): bpy.ops.mesh.primitive_plane_add(size=600, location=(0, 0, 0)); bpy.context.object.is_shadow_catcher = True
RED, BLU, GRY, DRK, YEL, ORA, WHT = (lambda: P('red', '#a8140d', .1, .35, coat=.4)), (lambda: P('blu', '#0d4f8b', .1, .38, coat=.4)), (lambda: P('gry', '#7d858c', .3, .45)), (lambda: P('drk', '#1d2024', 0, .5)), (lambda: P('yel', '#e0b010', 0, .45)), (lambda: P('ora', '#ff6b00', 0, .45)), (lambda: P('wht', '#e4e6e8', 0, .45))
SCR = lambda n='#5fc3ff': mat('scr' + n[1:], n, 0, .3, emit=1.4)
WOOD = lambda: P('wood', '#a5794b', 0, .6, bump=.1, var=.25)
def wheels(w, d, r=.55): [cyl(x, y - .25, r, r, .5, 'rub', None, 'y', 20) for x in (-w / 2 + .8, w / 2 - .8) for y in (-d / 2 + .7, d / 2 - .7)]
def monitor(x, y, z, w=4.2, h=2.7, col='#5fc3ff'): box(x, y, z, .35, w, h, DRK(), None, .1); box(x - .2, y, z + .22, .06, w - .45, h - .45, SCR(col), None, 0); [box(x - .24, y - w * .3 + i * w * .15, z + .5, .03, w * .08, h * (.2 + .12 * (i * 3 % 5)), P('bar', '#0d2a40'), None, 0) for i in range(5)]
def cart(c, w=5.5, d=6.5, h=8.6): wheels(w, d); box(0, 0, 1.1, w, d, .5, c, None, .1); box(0, 0, 4.8, w, d, .3, c, None, .1); box(0, 0, h, w, d, .35, c, None, .1); [box(x, y, 1.2, .35, .35, h - 1, DRK(), None, .05) for x in (-w / 2 + .3, w / 2 - .3) for y in (-d / 2 + .3, d / 2 - .3)]
def tyre(x, y, z, r=3.1, ax='y'):
    [ring(x, y - .7 + i * .35 if ax == 'y' else y, z if ax == 'y' else z - .7 + i * .35, r - .42, .42, 'rub', None, 'y' if ax == 'y' else 'z') for i in range(5)]; cyl(x, y - .5 if ax == 'y' else y, z if ax == 'y' else z - .5, r * .62, 1, 'steel', None, 'y' if ax == 'y' else 'z', 40)
def bank():
    box(0, 0, 8.4, 7, 20, .7, WOOD(), None, .06); [box(x, y, 0, .7, .7, 8.4, GRY(), None, .05) for x in (-3, 3) for y in (-9.3, 9.3)]; box(.2, 0, 2, 6, 18.5, .3, GRY(), None, .05); box(-.2, -5.5, 3.4, 6.2, 5.5, 5, BLU(), None, .1); [box(-3.4, -5.5, 3.8 + i * 1.2, .14, 4.8, .95, GRY(), None, .04) for i in range(4)]
    box(-1.6, 6, 9.1, 2.6, 1.6, 1.3, P('vise', '#2c5f7c', .4, .5), None, .15); box(-3.4, 6, 9.2, .8, 2, 1.7, 'iron', None, .1); box(-.6, 6, 9.2, .8, 2, 1.7, 'iron', None, .1); cyl(-5.2, 6, 9.8, .14, 2.4, 'steel', None, 'x'); box(1.8, 0, 2.3, 2, 4, 2, ORA(), None, .1); box(1, 5, 2.3, 3, 3, 1.6, RED(), None, .1); [cyl(1.4, -2 + i * 1.3, 9.1, .4, 1.2 + (i % 3) * .5, M(('red', 'blu', 'yel')[i % 3])) for i in range(5)]
def wagen():
    wheels(5, 7.5); box(0, 0, 1.1, 5, 7.5, 7.8, RED(), None, .15); [box(-2.55, 0, 1.6 + z, .14, 7, h, P('dr', '#c4231a', .1, .35), None, .05) for z, h in ((0, 1.7), (1.85, 1.1), (3.1, 1.1), (4.35, .9), (5.4, .9), (6.45, .75))]; [box(-2.68, 0, 2.7 + z, .12, 5.4, .18, 'steel', None, .04) for z in (0, 1.6, 2.85, 3.95, 5, 6)]
    box(0, 0, 8.9, 5.1, 7.6, .2, DRK(), None, .05); [cyl(-1.2 + i * .8, -2.5, 9.1, .1, 3 + i * .4, 'steel', None, 'y') for i in range(4)]; cyl(1, -2, 9.3, .35, 1.4, 'steel', None, 'y'); box(1.1, 2, 9.1, 1.6, 2.2, .8, YEL(), None, .1)
def regal():
    [box(x, y, 0, .5, .5, 20, BLU(), None, .05) for x in (-2.2, 2.2) for y in (-9.5, 0, 9.5)]; [box(0, 0, z, 5, 19.5, .3, ORA(), None, .04) for z in (1, 6, 11, 16)]; k = 0
    for z in (1.3, 6.3, 11.3, 16.3):
        for y in range(-8, 10, 3): k += 1; c = [P('kar', '#b58a58', 0, .8), P('kar2', '#c9cdd1', 0, .6), BLU(), P('kar', '#b58a58', 0, .8), DRK()][k * 7 % 5]; box(-.2, y - .2, z, 3.6, 2.5, 1.8 + (k * 5 % 4) * .55, c, None, .08)
def boecke():
    box(0, 0, .5, 13, 3, 1.2, RED(), None, .3); [cyl(x, y - .3, .7, .7, .6, 'iron', None, 'y') for x in (-5.5, 5.5) for y in (-1.8, 1.8)]; cyl(-4.6, 0, 1.6, 1.1, .5, 'rub'); tube([(5.6, 0, 1.6), (8.5, 0, 5), (10.5, 0, 9)], .25, 'steel'); cyl(10.3, -1.3, 9, .22, 2.6, 'rub', None, 'y')
    for x in (-3, 3):
        [tube([(x + a, 7 + b, .1), (x + a * .3, 7 + b * .3, 3.6)], .22, YEL()) for a in (-1.3, 1.3) for b in (-1.3, 1.3)]; cyl(x, 7, 3.2, .4, 2, 'steel'); box(x, 7, 5.1, 1.6, .9, .4, 'steel', None, .05)
def kompressor():
    cyl(-6, 0, 3.6, 2.5, 12, BLU(), None, 'x', 60, b=.9); [box(x, y, 0, .6, .4, 1.6, DRK(), None, .05) for x in (-4, 4) for y in (-1.6, 1.6)]; box(0, 0, 6, 8, 3.2, .3, DRK(), None, .05); cyl(-3.2, 0, 6.3, 1.3, 3, 'iron', None, 'z', 30); [ring(-3.2, 0, 6.9 + i * .45, 1.4, .1, 'alu') for i in range(6)]; cyl(.8, 0, 7.9, 1.3, 3.2, GRY(), None, 'x', 40); [cyl(-1.2, -1.6, 7.8, 1.9, .3, DRK(), None, 'y', 40)]; cyl(5, -2.6, 4, .5, .3, WHT(), None, '-y'); tube([(5.6, 0, 5), (7, -2, 3), (7, -5, .5), (3, -7, .3), (7, -9, .3)], .18, ORA())
def montier():
    box(0, 0, 0, 7, 7, 4.6, RED(), None, .4); cyl(-.5, -.5, 4.6, 1.2, .8, 'iron'); cyl(-.5, -.5, 5.4, 3, .35, 'steel', None, 'z', 50); [box(-.5 + 2 * math.cos(a), -.5 + 2 * math.sin(a), 5.7, .8, .8, .7, 'iron', None, .08) for a in (0.4, 1.97, 3.54, 5.11)]; tyre(-.5, -.5, 7, 3.1, 'z'); box(3, 3, 4, 1.4, 1.4, 14, RED(), None, .2); box(1, 1.2, 16.6, 5.6, 1, 1, DRK(), None, .1, rot=(0, 0, 45)); cyl(-.6, -.6, 9.6, .35, 7.4, 'steel')
def wucht():
    box(1, 0, 0, 6, 7, 8.6, GRY(), None, .5); box(1, 0, 8.6, 5.6, 6.6, .5, DRK(), None, .1); monitor(2.8, 0, 9.2, 4.8, 3.2, '#8cf0a0'); cyl(-1.8, 0, 6.4, .5, 3.4, 'steel', None, '-x'); [ring(-4.2 + i * .35, 0, 6.4, 2.7, .42, 'rub', None, 'x') for i in range(5)]; cyl(-4, 0, 6.4, 1.9, 1, 'steel', None, 'x', 40)
def reifen():
    [box(x, y, 0, .4, .4, 15, GRY(), None, .04) for x in (-3, 3) for y in (-10, 10)]; [box(x, 0, z, .4, 20, .4, GRY(), None, .04) for x in (-2, 2) for z in (1, 8)]; [tyre(0, -8 + i * 2.6, z) for z in (4.4, 11.4) for i in range(7)]
def rollen():
    box(0, 0, .02, 16, 30, .14, P('pit', '#2a2d31', .5, .5), None, .02); 
    for y in (-8.5, 8.5): box(0, y, .1, 10, 10.5, .2, YEL(), None, .02); box(0, y, .2, 9, 9.6, .15, DRK(), None, .02); [cyl(x, y - 4.6, .5, 1.05, 9.2, P('rol', '#6e4a3c', 0, .9, bump=.6, scale=9), None, 'y', 40) for x in (-2.4, 2.4)]; cyl(0, y - 4.4, .7, .35, 8.8, 'steel', None, 'y')
def anzeige():
    box(0, 0, 0, 3, 5, 1, DRK(), None, .1); box(0, 0, 1, 1.2, 1.2, 11, GRY(), None, .1); box(0, 0, 11, 1.6, 12, 7, BLU(), None, .3); [cyl(-.9, y, 14.4, 2.3, .25, WHT(), None, '-x', 60) for y in (-2.8, 2.8)]; [box(-1.25, y, 14.4, .08, .18, 1.9, RED(), None, 0, rot=(a, 0, 0)) for y, a in ((-2.8, 35), (2.8, 42))]
def gas(): cart(BLU()); box(0, 0, 8.9, 4.6, 5.6, 3, WHT(), None, .15); box(-2.35, .6, 9.5, .08, 3.4, 1.6, SCR('#8cf0a0'), None, 0); box(0, 0, 5.1, 4.4, 5, 2.4, DRK(), None, .1); monitor(1, 0, 12, 4.6, 3); tube([(-1.5, -3, 10), (-3, -5, 6), (-5, -6, 1), (-9, -4, .3), (-11, -1, .4)], .22, DRK()); cyl(-14, -1, .5, .16, 3.4, 'steel', None, 'x')
def nebel(): box(0, 0, 0, 5, 4, 5, ORA(), None, .4); box(-2.55, 0, 1, .1, 3, 3, DRK(), None, .05); cyl(-2.6, .8, 3.2, .5, .2, WHT(), None, '-x'); cyl(-2.6, -.8, 3.2, .35, .3, 'steel', None, '-x'); tube([(0, -1, 5), (.6, -1, 6.6), (.6, 1, 6.6), (0, 1, 5)], .2, DRK()); tube([(-2.6, -.8, 2), (-5, -2, .5), (-6, -5, .3), (-3, -7, .3)], .25, DRK())
def scope(): cart(DRK()); monitor(1, 0, 9, 6.4, 4.6, '#103048'); [tube([(.7, -2.6 + i * .2, 11 + math.sin(i * .9) * 1.2) for i in range(0, 27)], .07, SCR('#ffd23c')) for _ in (0,)]; [tube([(.7, -2.6 + i * .2, 10 + (1 if (i // 4) % 2 else 0)) for i in range(0, 27)], .07, SCR('#49b6ff')) for _ in (0,)]; box(-1.6, 0, 9, 1.8, 4.6, .3, GRY(), None, .05); box(0, 0, 5.1, 4, 5, 2.2, BLU(), None, .1); [tube([(-2, y, 9), (-3.4, y, 6), (-3, y * 1.4, 3)], .1, M(c)) for y, c in ((-2, 'yel'), (0, 'blu'), (2, 'red'))]
def tablet(): cart(RED(), 5, 5.5, 8); box(-.6, 0, 8.8, .5, 6, 4.2, P('tb', '#26313b', 0, .5), None, .35, rot=(0, 18, 0)); box(-.75, 0, 9.3, .1, 5, 3.2, SCR(), None, 0, rot=(0, 18, 0)); box(1.3, 0, 8.4, 1, 1, 2, DRK(), None, .1); box(0, 0, 5.1, 3.8, 4.4, 1.4, DRK(), None, .1); tube([(0, -2, 6), (-3, -4, 3), (-4, -3, .4)], .16, DRK())
def lader(): cart(GRY(), 4.5, 5, 6.5); box(0, 0, 6.9, 3.6, 4.2, 2.6, RED(), None, .2); box(-1.85, .4, 7.7, .08, 2.2, 1.1, SCR('#8cf0a0'), None, 0); box(0, 0, 1.6, 2.4, 3.6, 2.6, DRK(), None, .1); [tube([(-1.6, y, 7.4), (-3, y * 1.6, 5), (-2, y * 2, 2)], .15, M(c)) for y, c in ((-1, 'red'), (1, 'rub'))]
def klima(): wheels(6, 6.5, .8); box(0, 0, 1.4, 6, 6.5, 9.4, WHT(), None, .5); box(-3.02, 0, 1.8, .1, 5.6, 4.4, BLU(), None, .05); box(-3.05, 0, 8, .08, 3, 1.8, SCR(), None, 0); [cyl(-3, y, 7, .6, .3, DRK(), None, '-x') for y in (-2, 2)]; [tube([(-2.4, y, 10.8), (-4.6, y * 1.6, 8), (-4.4, y * 2, 3), (-2.8, y * 1.6, 2)], .2, M(c)) for y, c in ((-1.4, 'red'), (1.4, 'blu'))]
def achs():
    for y in (-12, 12): box(0, y, 0, 3, 3, .5, DRK(), None, .1); box(0, y, .4, 1, 1, 19, BLU(), None, .1); box(0, y, 18, 2, 6, 2.4, DRK(), None, .3); [cyl(-1, y + a, 19.2, .7, .3, P('lin', '#0a1a2a', .2, .1), None, '-x') for a in (-1.8, 1.8)]
    box(0, 0, 18.6, .8, 20, .9, BLU(), None, .1); cart(BLU()); monitor(1, 0, 9, 7, 4.8)
def tresen():
    box(0, 0, 0, 6, 18, 9.6, P('tr', '#2c4a63', 0, .5), None, .15); box(-.4, 0, 9.6, 7.4, 18.6, .5, WOOD(), None, .08); box(-3.06, 0, 3.6, .1, 16, 1, ORA(), None, 0); box(.4, 4, 10.1, .4, 4.4, 2.9, DRK(), None, .1); box(.7, 4, 10.4, .08, 4, 2.3, SCR(), None, 0); box(-1, -4, 10.1, 2.4, 3, .15, WHT(), None, .02); cyl(-1.4, -7, 10.1, .5, 1.1, WHT()); cyl(7, 2, 0, 2.2, .3, DRK(), None, 'z', 30); cyl(7, 2, .3, .3, 4, 'steel'); box(7, 2, 4.2, 4.4, 4.6, .9, DRK(), None, .4); box(9, 2, 5.4, .8, 4.2, 5, DRK(), None, .4)
def sofa():
    c = P('sof', '#39505f', 0, .85, bump=.1, scale=120); box(0, 0, 1, 8, 20, 3.4, c, None, .7); box(3.2, 0, 3.4, 2, 20, 5, c, None, .8); [box(-.2, y, 3, 8, 1.8, 3.2, c, None, .7) for y in (-9.4, 9.4)]; [box(-.8, y, 4.2, 5.8, 8, 1.3, c, None, .6) for y in (-4.2, 4.2)]; box(-9.5, 0, 3.6, 5, 9, .4, WOOD(), None, .08); [cyl(-9.5 + a, b, 0, .2, 3.6, 'steel') for a in (-2, 2) for b in (-4, 4)]; box(-9.5, 1, 4, 2, 2.8, .2, BLU(), None, .02); cyl(-9, -2.4, 4, .45, 1, WHT())
def oel():
    box(0, 0, 0, 8, 14, 1.4, YEL(), None, .1); [(cyl(0, y, 1.5, 2.8, 8.6, c, None, 'z', 48, b=.1), [ring(0, y, 1.5 + z, 2.82, .12, c) for z in (2.9, 5.8)], cyl(1, y, 10.1, .4, .25, 'steel')) for y, c in ((-3.4, BLU()), (3.4, P('gn', '#1d6b3c', .1, .4)))]; tube([(-.8, -3.4, 10), (-.8, -3.4, 12.4), (-2.6, -3.4, 12.6), (-3.4, -4, 10), (-3.4, -4, 5)], .22, DRK())
def hv():
    box(0, 0, .02, 13, 13, .16, P('mt', '#b8501a', 0, .8), None, .02)
    Q = [(-7.5, -7.5), (7.5, -7.5), (7.5, 7.5), (-7.5, 7.5)]
    for i, (x, y) in enumerate(Q): cyl(x, y, 0, 1.5, .5, DRK()); cyl(x, y, .5, .28, 9, YEL()); ring(x, y, 7, .3, .14, DRK()); a, b = Q[(i + 1) % 4]; tube([(x, y, 9), ((x + a) / 2, (y + b) / 2, 6.6), (a, b, 9)], .22, M(('yel', 'red')[i % 2]))
    box(0, 0, .2, 5, 7, 5.4, ORA(), None, .3); box(-2.55, 0, 1.2, .08, 3, 3, YEL(), None, 0); text('HV', -2.62, 0, 2.7, 1.8, 'rub', (90, 0, -90)); [box(1, y, 5.6, 2.6, 1.6, .7, RED(), None, .3) for y in (-1.6, 1.6)]
def pflanze(): cyl(0, 0, 0, 1.8, 3.4, WHT(), None, 'z', 40, r2=2.3); import random as R; R.seed(2); [tube([(0, 0, 3), (math.cos(a) * 1.4, math.sin(a) * 1.4, 7 + b), (math.cos(a) * (3 + b * .4), math.sin(a) * (3 + b * .4), 8 + b * 1.3)], .34, P('bl', '#2f6b32', 0, .6), ) for a, b in [(i * .7, R.random() * 4) for i in range(16)]]
def leiste(): [box(0, y, z, .5, 9, 7, P('pb', '#53616c', .1, .6), None, .05) for y in (0,) for z in (11,)]; [tube([(-.4, -3.6 + i * .95, 12), (-.4, -3.6 + i * .95, 13.5 + (i % 4) * .9)], .17, 'steel') for i in range(9)]; box(0, 0, 18.3, .8, 9.2, .4, ORA(), None, .05)
def post(y, s):
    b = BLU(); box(0, y, 0, 6.5, 4.6, .3, b, None, .05); box(0, y, .3, 3.4, 2.4, 27, b, None, .1); box(0, y - s * 1.05, 1, 1.6, .3, 25, DRK(), None, .02); box(0, y - s * 1.4, 0, 2.6, .5, 1, YEL(), None, .05)
def arme(y, s):
    b = YEL(); z = 0; box(0, y - s * 1.6, z, 3.8, 1.6, 4, BLU(), None, .15); [(box((x) / 2, y - s * 5, z + .3, abs(x) * 1.15, 1.1, .8, b, None, .1, rot=(0, 0, s * (18 if x > 0 else -18))), cyl(x * .95, y - s * 7.6, z + .5, .85, 1.2, 'rub')) for x in (-9, 9)]
def hinten(): post(15.5, 1)
def vorn(): post(-15.5, -1); 
def arm_h(): arme(15.5, 1)
def arm_v(): arme(-15.5, -1)
ITEMS = dict(bank=(bank, 5, 11, 12), wagen=(wagen, 4, 5, 11), regal=(regal, 4, 11, 20), boecke=(boecke, 12, 9, 11), kompressor=(kompressor, 9, 11, 11), montier=(montier, 6, 6, 19), wucht=(wucht, 6, 5, 13), reifen=(reifen, 5, 12, 16), rollen=(rollen, 9, 16, 2), anzeige=(anzeige, 3, 7, 19), gas=(gas, 16, 8, 16), nebel=(nebel, 8, 8, 8), scope=(scope, 5, 5, 15), tablet=(tablet, 6, 6, 14), lader=(lader, 5, 6, 11), klima=(klima, 6, 6, 13), achs=(achs, 5, 16, 21), tresen=(tresen, 11, 11, 14), sofa=(sofa, 13, 12, 9), oel=(oel, 6, 8, 14), hv=(hv, 10, 10, 10), pflanze=(pflanze, 6, 6, 13), leiste=(leiste, 2, 6, 20), buehne_h=(hinten, 5, 19, 28), buehne_v=(vorn, 5, 19, 28), arm_h=(arm_h, 12, 19, 5), arm_v=(arm_v, 12, 19, 5))
# Raeume: Breite x (Tiefe hinten rechts), y; Wandhoehe; Stil
ROOM = dict(r1=(60, 60, 30, 0), r2=(100, 90, 45, 1), r3=(150, 130, 48, 2), r4=(200, 170, 52, 3), r5=(250, 210, 56, 4))
def room(k):
    W, D, H, st = ROOM[k]; fl = P('fl', ('#6f6a63', '#80807c', '#8d979d', '#97a4ab', '#a9b5bb')[st], 0, (.9, .75, .5, .35, .22)[st], bump=(.5, .25, .08, .03, .01)[st], scale=.6, dirt=(.5, .35, .15, .06, 0)[st]); wl = P('wl', ('#8b7f70', '#b9b5aa', '#d9dcdb', '#e4e8ea', '#eef1f2')[st], 0, .85, bump=.12, scale=3, dirt=(.35, .2, .05, 0, 0)[st]); sk = P('sk', ('#5d564d', '#5a6670', '#0d4f8b', '#0d4f8b', '#16324a')[st], 0, .6)
    box(W / 2, D / 2, -3, W, D, 3, fl, None, .1); box(W + 1.2, D / 2 + .6, -3, 2.4, D + 3.6, H + 3, wl, None, .05); box(W / 2, D + 1.2, -3, W, 2.4, H + 3, wl, None, .05); box(W - .15, D / 2, 0, .3, D, 10 if st else 2, sk, None, 0); box(W / 2, D - .15, 0, W, .3, 10 if st else 2, sk, None, 0); box(W + 1.2, D / 2 + .6, H, 2.9, D + 4, .6, 'plas2', None, .05); box(W / 2, D + 1.2, H, W + .4, 2.9, .6, 'plas2', None, .05)
    gl = mat('gls', '#bfe0f5', 0, .15, emit=1.1); fr = P('fr', '#e9ecee' if st else '#6a4e33', 0, .5)
    def win(ax, p, w, z, h, n):
        for i in range(n):
            q = p + i * (w + .5)
            if ax == 'x': box(q, D - .2, z, w, .5, h, fr, None, .05); box(q, D - .5, z + .5, w - 1, .1, h - 1, gl, None, 0); box(q, D - .6, z + h / 2, w - .8, .1, .35, fr, None, 0)
            else: box(W - .2, q, z, .5, w, h, fr, None, .05); box(W - .5, q, z + .5, .1, w - 1, h - 1, gl, None, 0); box(W - .6, q, z + h / 2, .1, w - .8, .35, fr, None, 0)
    if st == 0: win('x', 22, 11, 15, 8, 1); [box(6 + i * 9.5, 30, .02, .18, 60, .03, P('fu', '#4a4640', 0, .9), None, 0) for i in range(6)]
    if st == 1: win('x', 24, 13, 26, 10, 4); win('y', 22, 13, 26, 10, 3)
    if st >= 2: win('x', 26, 15, 28, 13, int((W - 30) / 15.5)); win('y', 26, 15, 28, 13, int((D - 30) / 15.5)); [box(W / 2, y, .02, W, .35, .04, YEL(), None, 0) for y in [D * j / (st + 1) for j in range(1, st + 1)]] if st < 4 else [box(W * .62 / 1 - 0, y, .02, W * .62, .35, .04, YEL(), None, 0) for y in (42, 84, 126, 168)]
    if st >= 2: [(cyl(x, D - 2.6, H - 6, 1.6, 9, 'aluc', None, 'x', 24)) for x in range(8, int(W) - 10, 9)]
    if st == 4: box(W * .18, D / 2, .03, W * .3, D, .1, P('fl2', '#d8d2c6', 0, .25), None, 0)
    if st >= 1: [box(W - .5, D * f, 20, .4, 5, 5, P('sch', '#1a6b3a', 0, .5), None, .1) for f in (.93,)]
    nm = ('', 'WERKSTATT', 'KFZ-SERVICE', 'KFZ-MEISTERBETRIEB', 'SERVICE-ZENTRUM')[st]
    if nm: text(nm, W * .5, D - .5, 17.5, 5.2, (P('tx', '#16324a' if st > 1 else '#4a5560', 0, .5), 'q_tx')[1], (90, 0, 0), None, .1)
    [box(W - .3, D * f, H - 9, 1, 12, .8, mat('lp', '#ffffff', 0, .3, emit=5), None, .1) for f in ((.5,) if st == 0 else (.25, .5, .75))]
    shot(k, [(0, 0, -3), (W + 2.4, 0, -3), (0, D + 2.4, -3), (W + 2.4, D + 2.4, H), (W + 2.4, 0, H), (0, D + 2.4, H)], SPP, 4.4 if st > 2 else 5.6 if st else 7, 1)
def hdcar(n):
    """Fahrzeug aus auto_hd.py als Blender-Netz: ein Material je Eintrag der Materialliste"""
    k = sys.argv; sys.argv = [k[0], os.path.join(k[1], '_')]; import auto_hd; sys.argv = k; c, O, Gl = auto_hd.bau(n, 0); Ra, Br = auto_hd.rad(n)
    def netz(nz, name, T=None):
        me = bpy.data.meshes.new(name); P = [T(p) for p in nz.P] if T else nz.P; N = [T(p, 1) for p in nz.N] if T else nz.N; me.from_pydata(P, [], [list(map(int, t)) for t in nz.I]); ms = []
        for j, q in enumerate(nz.pal):
            m = bpy.data.materials.new(f'{name}{j}'); m.use_nodes = True; b = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'); lin = lambda v: v / 255 / 12.92 if v / 255 <= .04045 else ((v / 255 + .055) / 1.055) ** 2.4
            b.inputs['Base Color'].default_value = (*[lin(v) for v in q[:3]], 1); b.inputs['Roughness'].default_value = max(.05, q[3] / 255); b.inputs['Metallic'].default_value = q[4] / 255; b.inputs['Coat Weight'].default_value = q[6] / 255; b.inputs['Alpha'].default_value = q[8] / 255; me.materials.append(m)
        for f in me.polygons: f.material_index = nz.M[nz.I[f.index][0]]; f.use_smooth = True
        me.update(); me.normals_split_custom_set_from_vertices([tuple(v) for v in N]); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o
    L = c['L']; o = [netz(O, 'h'), netz(Gl, 'g')]; B = c['B'] / 2 - .95
    for x in (c['fo'], c['fo'] + c['wb']):
        for s in (-1, 1): F = lambda p, nur=0, s=s, x=x: (p[0] * (1 if s < 0 else -1) + (0 if nur else x), p[1] * (1 if s < 0 else -1) + (0 if nur else s * B), p[2] + (0 if nur else c['wh'])); o += [netz(Ra, 'r', F), netz(Br, 'b', F)]
    for q in o: q.location.x -= L / 2
if __name__ == '__main__':
    for K in sys.argv[2:] or [*ROOM, *ITEMS, *['a_' + c for c in body.C]]:
        reset(); sun()
        if K in ROOM: room(K)
        elif K[:2] == 'a_':
            c = body.C[K[2:]]; L = c['L']; catch()
            with group((-L / 2, 0, 0)): hdcar(K[2:])
            shot(K, [(x, y, z) for x in (-L / 2, L / 2) for y in (-9, 9) for z in (0, 15)], SPP, 11)
        else:
            f, a, b, h = ITEMS[K]; (catch() if K[:3] != 'arm' and K != 'leiste' else None); f(); shot(K, [(x, y, z) for x in (-a, a) for y in (-b, b) for z in (0, h)])
        print('fertig', K, flush=True)
