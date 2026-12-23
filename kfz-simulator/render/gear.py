"""Pruefmittel und Anschluesse freigestellt (RGBA). Aufruf: gear.py <ausgabe> [name ...]; Anker in <name>.json als Bildanteil"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from parts import *
import parts
G = {}
def gear(w, h, px):
    def d(f): G[f.__name__[2:]] = (f, w, h, px); return f
    return d
RED, BLK, YEL, BLU = '#b8140d', '#1b1c1f', '#d8a80c', '#1f63b8'
def col(c): return P('g' + c[1:], c, 0, .38, coat=.15)
def grip(x, z0, h, r, m, n=7): cyl(x, 0, z0, r, h, m, None, 'z', 40, b=.08); [ring(x, 0, z0 + h * (.18 + .6 * i / n), r * 1.0, r * .09, m) for i in range(n)]
def probe(c):
    m = col(c); cyl(0, 0, 0, .02, .5, 'steel', None, 'z', 20, .075, 0); cyl(0, 0, .5, .075, 1.3, 'steel'); cyl(0, 0, 1.7, .22, 1.0, P('gk', '#26282b', 0, .5), None, 'z', 30, .3); cyl(0, 0, 2.7, .62, .22, m); grip(0, 2.9, 4.6, .42, m); cyl(0, 0, 7.5, .34, 1.0, m, None, 'z', 30, .22); cyl(0, 0, 8.4, .2, 1.2, P('gk', '#26282b', 0, .5), None, 'z', 30, .15); A('tip', 0, 0, 0); A('cab', 0, 0, 9.5)
for n, c in (('probe_r', RED), ('probe_k', BLK), ('probe_y', YEL), ('probe_b', BLU)):
    G[n] = ((lambda c: lambda: probe(c))(c), 2.0, 9.8, 1000)
def croc(c):
    m = col(c)
    for d in (-1, 1): box(d * .75, 0, 2.6, .5, 1.1, 5.6, m, None, .18, (0, d * 9, 0)); box(d * .55, 0, 0, .5, .9, 3.0, 'cop', None, .12, (0, -d * 5, 0)); [box(d * .32, 0, .15 + i * .3, .2, .8, .13, 'cop', None, .02) for i in range(5)]
    ring(0, -.1, 3.0, .5, .16, 'steel', None, 'y'); tube([(1.25, 0, 7.6), (1.4, 0, 8.8), (1.2, 0, 10)], .34, m); A('tip', 0, 0, .3); A('cab', 1.2, 0, 9.9)
G['croc_r'] = (lambda: croc(RED), 4.4, 10.2, 800); G['croc_k'] = (lambda: croc(BLK), 4.4, 10.2, 800)
@gear(3.4, 10.2, 800)
def g_hose(): cyl(0, 0, 0, .62, 1.3, 'brass', None, 'z', 6); cyl(0, 0, 1.3, .9, 1.9, 'steel'); [ring(0, 0, 1.6 + i * .28, .9, .06, 'steel') for i in range(5)]; cyl(0, 0, 3.2, .6, .8, 'brass'); tube([(0, 0, 3.9), (0, 0, 6), (.25, 0, 8), (0, 0, 10)], .5, 'rub'); A('tip', 0, 0, 0); A('cab', 0, 0, 10)
@gear(5.6, 11.6, 900)
def g_amp():  # Zange um die Leitung, Anker in der Zangenmitte
    m = col('#c9520c'); k = P('gk', '#26282b', 0, .5); ring(0, 0, 2.2, 1.55, .55, k, None, 'y'); box(0, -.05, .45, .1, 1.25, .5, P('hole', '#050505'), None, 0); box(0, 0, 3.9, 2.9, 1.3, 1.5, k, None, .3); box(0, 0, 5.2, 2.7, 1.2, 4.6, m, None, .4); box(1.75, 0, 4.6, .8, .7, 2.4, m, None, .2, (0, 16, 0)); box(0, -.62, 6.6, 1.5, .06, .9, 'lab', None, .02); text('A  DC/AC', 0, -.66, 7.05, .3, 'plas', (90, 0, 0)); text('→', 0, -.72, 4.6, 1.0, 'lab', (90, 0, 0)); tube([(0, 0, 9.7), (0, 0, 10.6), (.1, 0, 11.6)], .24, k); A('tip', 0, 0, 2.2); A('cab', 0, 0, 11.5)
@gear(4.2, 8.6, 700)
def g_ind():  # Induktivzange Zuendkabel
    m = col(RED); box(-.7, 0, 0, .8, 1.1, 2.2, BK := P('gk', '#26282b', 0, .5), None, .15); box(.7, 0, 0, .8, 1.1, 2.2, BK, None, .15); box(0, 0, 1.9, 2.2, 1.1, .9, BK, None, .2); [box(d * .62, 0, 2.6, .62, .9, 3.8, m, None, .2, (0, d * 6, 0)) for d in (-1, 1)]; text('→ ZYL', 0, -.6, 2.35, .42, 'lab', (90, 0, 0)); tube([(-1, 0, 6.2), (-1.1, 0, 7.4), (-.8, 0, 8.5)], .2, BK); A('tip', 0, 0, 1.2); A('cab', -.8, 0, 8.4)
@gear(3.6, 7.4, 600)
def g_kvp(): m = col('#7a2fa0'); box(0, 0, 0, 3.0, .8, 1.5, m, None, .25); box(0, 0, 1.4, 1.2, .8, 3.2, m, None, .25); text('kV', 0, -.44, .75, .8, 'lab', (90, 0, 0)); tube([(0, 0, 4.5), (0, 0, 6), (.1, 0, 7.3)], .2, P('gk', '#26282b', 0, .5)); A('tip', 0, 0, .1); A('cab', .1, 0, 7.3)
@gear(3.4, 12.4, 900)
def g_gas(): tube([(0, 0, 0), (0, 0, 4), (.15, 0, 6.6)], .28, 'steel'); [cyl(0, -.27, .3 + i * .5, .08, .04, P('hole', '#050505'), None, '-y') for i in range(4)]; box(.5, 0, 4.6, 1.1, .5, .3, 'steel', None, .05); box(1.0, 0, 3.4, .2, .5, 1.4, 'steel', None, .05); grip(.15, 6.4, 3.6, .55, P('gk', '#26282b', 0, .5)); tube([(.15, 0, 9.9), (.15, 0, 11), (0, 0, 12.3)], .36, P('gclear', '#c9a86a', 0, .3)); A('tip', 0, 0, 3.4); A('cab', 0, 0, 12.3)
@gear(9.6, 9.6, 800)
def g_mic():  # Buegelmessschraube
    m = P('gfr', '#2c6b52', .2, .45, coat=.3); pts = [(3.1 * math.cos(a), 0, 4.2 + 3.1 * math.sin(a)) for a in [math.radians(200 - i * 22) for i in range(11)]]; tube(pts, .62, m); cyl(-2.6, 0, 3.1, .3, 2.0, 'steel', None, 'x'); cyl(3.2, 0, 3.1, .3, 2.6, 'steel', None, '-x'); cyl(2.6, 0, 3.1, .62, 1.3, 'steel', None, 'x'); A('tip', 0, 0, 3.1); A('cab', 0, 0, 7.4)
@gear(3, 10, 800)
def g_pen(): m = col(YEL); [cyl(x, 0, 0, .09, 2.0, 'steel') for x in (-.3, .3)]; cyl(0, 0, 1.8, .75, .8, P('gk', '#26282b', 0, .5), None, 'z', 40); cyl(0, 0, 2.5, .8, 6.6, m, None, 'z', 50, b=.2); [ball(0, -.78, 4.4 + i * .8, (.16, .08, .16), c) for i, c in enumerate(('grn', 'yel', 'red', 'red'))]; text('DOT 4', 0, -.84, 7.8, .45, 'plas', (90, 0, 0)); A('tip', 0, 0, .6); A('cab', 0, 0, 9)
@gear(3, 10.4, 800)
def g_endo(): cyl(0, 0, 0, .42, 1.4, 'steel', None, 'z', 40); cyl(0, 0, -.02, .3, .05, 'glass'); tube([(0, 0, 1.3), (.1, 0, 4), (.8, 0, 7), (.2, 0, 10.3)], .3, P('gk', '#26282b', 0, .5), None, 60); A('tip', 0, 0, 0); A('cab', .2, 0, 10.2)
@gear(12, 13, 900)
def g_obdp(): m = P('gk', '#26282b', 0, .5); box(0, 0, 0, 10.6, 2.4, 4.2, m, None, .7); box(0, -.3, .5, 8.4, 2.6, 3.0, P('gb', '#1f4f94', 0, .4), None, .4); text('OBD II', 0, -1.64, 2.0, 1.2, 'lab', (90, 0, 0)); box(0, 0, 3.8, 5, 1.9, 2.2, m, None, .5); tube([(0, 0, 5.8), (0, 0, 8), (.4, 0, 10.4), (0, 0, 12.9)], .55, m, None, 14); A('tip', 0, 0, 2.1); A('cab', 0, 0, 12.8)
@gear(5, 9, 700)
def g_ir(): m = P('gk', '#26282b', 0, .5); cyl(0, 0, 0, 1.1, .8, m, None, 'z', 50); cyl(0, 0, -.02, .7, .06, 'glass'); box(0, 0, .7, 2.6, 2.4, 4.6, col(YEL), None, .5); box(0, 0, 5.1, 2.3, 2.2, 3.4, m, None, .5); A('tip', 0, 0, 0); A('cab', 0, 0, 8.4)
# --- Multimeter: Gehaeuse ohne Knopf, Beschriftung legt die App darueber ---
@gear(10.4, 20, 1500)
def g_dmm():
    y = P('dy', '#d79a10', 0, .5, bump=.04, scale=30); k = P('dk', '#23262a', 0, .52, bump=.04, scale=30); box(0, 1.6, .2, 10, 3.0, 19.6, y, None, 1.0); box(0, .35, .75, 8.9, 1.2, 18.5, k, None, .7); box(0, -.22, 12.9, 7.9, .3, 5.4, P('dbez', '#0e1012', 0, .3), None, .3); box(0, -.36, 13.5, 7.1, .1, 4.2, P('dlcd', '#aebba2', 0, .35), None, .1)
    [box(x, -.3, 11.3, 1.7, .3, .85, P('dbt', '#5b6167', 0, .5), None, .2) for x in (-3, -1, 1, 3)]; cyl(0, -.22, 7.4, 3.0, .12, P('dsc', '#15171a', 0, .5), None, '-y', 90, b=.03); box(0, -.24, 1.1, 8.2, .12, 2.7, P('dsc', '#15171a', 0, .5), None, .1)
    for n, x, c in (('a', -2.9, RED), ('ma', -.97, RED), ('com', .97, BLK), ('v', 2.9, RED)): ring(x, -.36, 2.0, .62, .13, col(c) if c != BLK else P('jk', '#3a3e43', 0, .4), None, 'y'); cyl(x, -.33, 2.0, .56, .06, P('hole', '#050505', 0, .9), None, '-y', 40, b=.01); A(n, x, -.4, 2.0)
    A('dial', 0, -.4, 7.4); A('l0', -3.45, -.46, 17.6); A('l1', 3.45, -.46, 13.6); A('r', 3.0, -.4, 7.4); [A('b%d' % i, -3 + 2 * i, -.6, 11.72) for i in range(4)]
@gear(5, 5, 500)
def g_knob(): cyl(0, .3, 2.5, 2.05, .7, P('kn', '#33383d', 0, .45), None, '-y', 90, b=.12); box(0, -.55, .62, 1.0, .9, 3.8, P('kn2', '#454b51', 0, .42), None, .28); box(0, -1.01, 3.3, .16, .05, .95, 'lab', None, .01); A('c', 0, 0, 2.5)
def jack(c): m = col(c); cyl(0, 0, 3.6, .7, 1.0, m, None, '-y', 50, b=.12); box(0, -.4, 1.4, 1.05, 1.0, 2.0, m, None, .4); [box(0, -1.02, 1.8 + i * .28, .7, .08, .12, m, None, .03) for i in range(4)]; tube([(0, -.5, 1.5), (0, -.5, .8), (0, -.4, -.1)], .22, m); A('c', 0, -1, 3.6); A('cab', 0, -.5, 0)
G['jack_r'] = (lambda: jack(RED), 1.7, 4.6, 400); G['jack_k'] = (lambda: jack(BLK), 1.7, 4.6, 400)
# --- Oszilloskop: Anschlussleiste, BNC-Stecker, Teiler ---
@gear(20, 6, 1200)
def g_panel():
    box(0, 1, .2, 19.6, 2, 5.6, P('dk', '#23262a', 0, .52, bump=.04, scale=30), None, .6); box(0, .1, .7, 18.6, .3, 4.6, P('dsc', '#15171a', 0, .5), None, .2)
    for n, x, c in (('ch1', -5.4, YEL), ('ch2', 0, BLU), ('ext', 5.4, '#7d8287')): ring(x, -.1, 3.3, 1.5, .12, col(c), None, 'y'); cyl(x, -.05, 3.3, 1.05, 1.1, 'steel', None, '-y', 50); cyl(x, -1.12, 3.3, .8, .06, 'lab', None, '-y', 40, b=.01); cyl(x, -1.18, 3.3, .2, .05, 'brass', None, '-y', 20, b=.01); [box(x + d * 1.1, -.65, 3.15, .3, .3, .3, 'steel', None, .05) for d in (-1, 1)]; A(n, x, -1.1, 3.3)
@gear(3.2, 8, 600)
def g_bnc(): cyl(0, 0, 6.3, 1.3, 1.0, 'steel', None, '-y', 50, b=.1); [box(1.28 * math.cos(a * .524), -.5, 6.3 + 1.28 * math.sin(a * .524) - .1, .22, .9, .22, 'steel', None, .05) for a in range(12)]; box(0, -.8, 3.6, 1.2, 1.2, 3.0, P('gk', '#26282b', 0, .5), None, .4); tube([(0, -.8, 3.8), (0, -.8, 2), (0, -.6, 0)], .3, P('gk', '#26282b', 0, .5)); A('c', 0, -1, 6.3); A('cab', 0, -.7, .1)
@gear(3.2, 8, 600)
def g_att(): cyl(0, 0, 6.3, 1.3, 1.0, 'steel', None, '-y', 50, b=.1); box(0, -.8, 2.2, 2.0, 1.4, 3.8, P('gat', '#2d6f8f', .1, .4), None, .3); text('10:1', 0, -1.54, 4.2, .85, 'lab', (90, 0, 0)); cyl(0, -.8, 1.4, .8, .9, 'steel'); tube([(0, -.8, 1.5), (0, -.8, .8), (0, -.6, 0)], .3, P('gk', '#26282b', 0, .5)); A('c', 0, -1, 6.3); A('cab', 0, -.7, .1)
# --- Werkstatt-Tablet: Rahmen fuer border-image, Bildschirm bleibt frei ---
@gear(24, 18, 1350)
def g_tablet():
    r = P('trub', '#16181b', 0, .62, bump=.05, scale=30); b = P('tbody', '#2a2e33', 0, .5, bump=.04, scale=30); acc = P('tacc', '#c9520c', 0, .5)
    for x, z, w, h in ((0, .1, 23.6, 1.5), (0, 16.4, 23.6, 1.5)): box(x, .6, z, w, 1.6, h, b, None, .35)
    for x in (-11.05, 11.05): box(x, .6, .2, 1.5, 1.6, 17.6, b, None, .35)
    for x in (-10.9, 10.9):
        for z in (.05, 15.85): box(x, .3, z, 2.0, 2.0, 2.1, r, None, .6); box(x, -.72, z + .55, 1.1, .1, 1.0, acc, None, .08); bolt(x, -.8, z + 1.05, .2, '-y', 'steel')
    for z in (1.42, 16.32): box(0, -.24, z, 21.2, .1, .1, P('tedge', '#0a0b0c', 0, .3), None, .02)
    for x in (-10.42, 10.42): box(x, -.24, 1.5, .1, .1, 14.9, P('tedge', '#0a0b0c', 0, .3), None, .02)
def go(out, n):
    f, w, h, px = G[n]; reset(); ANK.clear(); lib.CUR[0] = None; light((-8, -14, 18), (0, 0, h / 2), 7, 1500); light((10, -14, 8), (0, 0, h / 2), 7, 600, (1, .95, .88)); light((0, -20, h / 2), (0, 0, h / 2), 8, 350); world(.5); f()
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = max(w, h); o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); o.location = (0, -40, h / 2); o.rotation_euler = (math.radians(90), 0, 0); sc = bpy.context.scene; sc.camera = o; sc.render.film_transparent = True; sc.render.image_settings.color_mode = 'RGBA'; k = px / h; bpy.context.view_layer.update()
    render(f'{out}/{n}', round(w * k), px, int(os.environ.get('SPP', 64)), ids=False, exposure=.2); J = {'w': round(w * k), 'h': px}
    for a, e in ANK.items(): q = world_to_camera_view(sc, o, e.matrix_world.translation); J[a] = [round(q.x, 4), round(1 - q.y, 4)]
    json.dump(J, open(f'{out}/{n}.json', 'w'))
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for n in sys.argv[2:] or list(G): go(out, n); print('fertig', n, flush=True)
