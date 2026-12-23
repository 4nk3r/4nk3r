"""Probefahrt: Blick des Fahrers je Epoche (Scheibe transparent, Zeiger beweglich) und Objekte am Straßenrand.
Aufruf: drive.py <ausgabe> [80 90 0 10 20 | baum1 baum2 fichte haus1 haus2 werkstatt schluessel]"""
import sys, os, json, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib, interior
from lib import *
from bpy_extras.object_utils import world_to_camera_view
OUT = sys.argv[1]; SPP = int(os.environ.get('SPP', 40)); os.makedirs(OUT, exist_ok=True)
def rgba(): s = bpy.context.scene; s.render.film_transparent = True; s.render.image_settings.color_mode = 'RGBA'
def cockpit(e):
    g0 = interior.gauge
    def gauge(x, z, r, y, col='lab', dig=False):
        cyl(x, y, z, r * 1.06, .12, 'plas2', None, '-y', 60); cyl(x, y - .1, z, r, .03, 'blk', None, '-y', 60, b=0); ring(x, y - .12, z, r, .03, 'aluc' if not dig else 'plas2', None, 'y')
        for i in range(25): a = math.radians(-120 + 240 * i / 24); L = .16 if i % 4 == 0 else .08; box(x + (r * .86 - L / 2) * math.sin(a), y - .14, z + (r * .86 - L / 2) * math.cos(a) - L / 2, .024 if i % 4 else .04, .01, L, col, None, 0, (0, math.degrees(a), 0))
    interior.gauge = gauge; interior.build(e); interior.gauge = g0
    for o in list(bpy.data.objects):
        if o.type == 'MESH' and o.data.materials and o.data.materials[0] and o.data.materials[0].name.startswith('sky'): bpy.data.objects.remove(o)
        elif o.type == 'CAMERA': bpy.data.objects.remove(o)
        elif o.type == 'MESH' and abs(abs(o.location.x) - 7.6) < .01 and abs(o.location.y - 2.6) < .01: bpy.data.objects.remove(o)  # A-Säule aus der Übersicht, hier durch eigene ersetzt
    P = mat('hood', {80: '#7f1d1d', 90: '#12564a', 0: '#8f959b', 10: '#33383e', 20: '#a8882a'}[e], .4, .3, coat=.8)
    sheet(lambda u, v: (-7.6 + 15.2 * u, 6.2 + 9 * v, 6.55 - 1.5 * v * v - .5 * abs(2 * u - 1) ** 3), 40, 20, P, None, .05)
    box(1.2, 3.4, 12.6, 2.6, .3, .9, 'blk', None, .25); box(1.2, 3.22, 12.7, 2.4, .05, .7, mat('spieg', '#8fa0ac', 1, .06), None, .2); box(0, 3.2, 14.3, 17, 2.2, .5, 'dash2', None, .2)
    for s in (-1, 1): tube([(s * 7.9, 1.8, 6.6), (s * 7.6, 2.8, 9.5), (s * 6.9, 3.6, 14.6)], .42, 'dash2')
    camera((-3.6, -5.6, 9.9), (-3.05, 3.0, 8.35), 17.5); rgba(); render(f'{OUT}/c_{e}', 1600, 900, SPP, ids=False, exposure=.3); sc = bpy.context.scene; J = {}
    pt = {'l': (-4.5, .45, 6.55), 'r': (-2.7, .45, 6.55), 'lr': (-3.84, .45, 6.55)} if e != 20 else {'l': (-4.6, .45, 6.5), 'r': (-2.6, .45, 6.5), 'lr': (-4.1, .45, 6.5)}
    for k, p in pt.items(): q = world_to_camera_view(sc, sc.camera, Vector(p)); J[k] = [round(q.x, 4), round(1 - q.y, 4)]
    json.dump(J, open(f'{OUT}/c_{e}.json', 'w'))
def leafy(x, y, z, r, m, n, seed):
    random.seed(seed); bm = bmesh.new()
    for i in range(n):
        a, b = random.random() * 6.283, math.acos(2 * random.random() - 1); q = r * (.55 + .45 * random.random() ** .5); c = Vector((math.cos(a) * math.sin(b) * q, math.sin(a) * math.sin(b) * q, math.cos(b) * q * .85)); s = .10 + .13 * random.random(); e = Euler([random.random() * 6 for _ in range(3)]).to_matrix()
        vs = [bm.verts.new(c + e @ Vector(v) * s) for v in ((-1, 0, 0), (0, -.55, .1), (1, 0, 0), (0, .55, .1))]; bm.faces.new(vs)
    me = bpy.data.meshes.new('l'); bm.to_mesh(me); bm.free(); o = obj(me, m, None, smooth=False); o.location = (x, y, z); return o
def tree(k):
    reset(); world(.8, (.72, .82, .95)); g = [mat('l%d' % i, c, 0, .8) for i, c in enumerate({'baum1': ('#3f5f22', '#567a2c', '#2d4719'), 'baum2': ('#5c6e24', '#75862f', '#465a1b'), 'fichte': ('#1f3a22', '#2a4a2b', '#173018')}[k])]; bark = mat('bark', '#4a3b2c', 0, .9, .6, 12)
    if k == 'fichte':
        cyl(0, 0, 0, .22, 9.4, bark, None, 'z', 12, .03)
        for i in range(17): h = 1.0 + i * .5; R = 2.3 * (1 - i / 17.5); [leafy(R * .55 * math.cos(a), R * .55 * math.sin(a), h, R * .55, g[(i + j) % 3], 150, i * 9 + j) for j, a in enumerate([q * 1.0472 + i for q in range(6)])]
    else:
        tube([(0, 0, 0), (.1, 0, 2), (-.05, .1, 4.5)], .32, bark); [tube([(0, 0, 2.4 + i * .3), (math.cos(i * 1.7) * 1.2, math.sin(i * 1.7) * 1.2, 4 + i * .4)], .11, bark) for i in range(6)]
        random.seed(3 if k == 'baum1' else 8)
        for i in range(26): a = random.random() * 6.283; q = 2.3 * random.random() ** .6; z = 3.6 + 4.6 * random.random(); f = 1 - abs(z - 5.7) / 5; leafy(q * f * math.cos(a), q * f * math.sin(a), z, 1.15, g[i % 3], 330, i)
    light((-9, -12, 16), (0, 0, 4), 5, 5200, (1, .95, .85)); light((9, -8, 7), (0, 0, 4), 7, 900, (.8, .9, 1)); view(10, 6.4)
def view(h, w, px=640):
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = max(w, h); o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); o.location = (0, -40, h / 2 - .05); o.rotation_euler = (math.radians(90), 0, 0); bpy.context.scene.camera = o; rgba(); render(f'{OUT}/{KEY}', round(px * w / h), px, SPP, ids=False, exposure=.1)
def house(k):
    reset(); world(.8, (.72, .82, .95)); w = mat('w', {'haus1': '#d9cfb8', 'haus2': '#c7b9a6', 'werkstatt': '#c9ced2'}[k], 0, .85, .25, 6, var=.1); roof = mat('roof', '#7a3324' if k == 'haus1' else '#4a4d52', 0, .8, .5, 9); gl = mat('gl', '#27323b', .3, .12); fr = mat('fr', '#eceae4', 0, .6)
    if k == 'werkstatt':
        box(0, 0, 0, 16, 6, 5.2, w, None, .05); box(0, 0, 5.2, 16.6, 6.6, .35, mat('dk', '#0d4f8b', 0, .5), None, .05); [box(x, -3.05, 0, 3.6, .12, 3.9, fr, None, .02) for x in (-5.4, -1.2)]; [box(x, -3.14, .3 + i * .72, 3.4, .06, .62, gl if i in (3, 4) else mat('tor', '#aab2b8', .2, .5), None, .02) for x in (-5.4, -1.2) for i in range(5)]; box(5, -3.05, .2, 4.6, .1, 3.2, gl, None, .02); text('KFZ-MEISTERBETRIEB', 1.4, -3.1, 4.55, .75, 'plas', (90, 0, 0)); light((-9, -14, 14), (0, 0, 2), 5, 5200, (1, .95, .85)); view(6.2, 17.4, 420); return
    W = 8.5 if k == 'haus1' else 10; box(0, 0, 0, W, 7, 5.4, w, None, .04)
    if k == 'haus1': bm = bmesh.new(); V = [bm.verts.new(p) for p in ((-W / 2 - .4, -4, 5.3), (W / 2 + .4, -4, 5.3), (0, -4, 9.2), (-W / 2 - .4, 4, 5.3), (W / 2 + .4, 4, 5.3), (0, 4, 9.2))]; [bm.faces.new([V[i] for i in f]) for f in ((0, 2, 5, 3), (1, 4, 5, 2), (0, 1, 2), (3, 5, 4))]; me = bpy.data.meshes.new('r'); bm.to_mesh(me); bm.free(); obj(me, roof, None, smooth=False); bm = bmesh.new(); V = [bm.verts.new(p) for p in ((-W / 2 + .1, -4.02, 5.3), (W / 2 - .1, -4.02, 5.3), (0, -4.02, 8.8))]; bm.faces.new(V); me = bpy.data.meshes.new('g'); bm.to_mesh(me); bm.free(); obj(me, w, None, smooth=False)
    else: sheet(lambda u, v: (-5.5 + 11 * u, -3.9 + 3.9 * v, 5.3 + 3.2 * v), 30, 12, roof, None, .1)
    n = 3 if k == 'haus1' else 4
    for i in range(n):
        for z in (1.0, 3.5): x = (i - (n - 1) / 2) * 2.35; 
        for z in (1.0, 3.5):
            x = (i - (n - 1) / 2) * 2.35
            if z == 1.0 and i == 1: box(x, -3.55, 0, 1.15, .1, 2.2, mat('door', '#5a3a22', 0, .6), None, .02); continue
            box(x, -3.54, z, 1.35, .08, 1.35, fr, None, .02); box(x, -3.6, z + .1, 1.15, .06, 1.15, gl, None, .01); box(x, -3.64, z + .1, .06, .05, 1.15, fr, None, 0)
    light((-9, -14, 14), (0, 0, 3), 5, 6200, (1, .95, .85)); view(9.4 if k == 'haus1' else 8.8, W + 1.4, 520)
def wrench():
    reset(); world(.6); S = mat('dms', '#b9bec3', 1, .22); K = mat('dmk', '#16181b', 0, .55, .08, 60); R = mat('dmr', '#a8120c', 0, .45)
    cyl(-9, 0, 0, .26, 13, S, None, 'x', 40); cyl(-10.6, 0, 0, .75, .9, S, None, 'x', 40); cyl(-10.15, 0, -.75, .8, 1.5, S, None, 'z', 48); box(-10.15, 0, -1.5, .62, .62, .8, S, None, .06); cyl(-10.15, 0, -2.6, .72, 1.3, S, None, 'z', 6); cyl(3.6, 0, 0, .45, 1.7, S, None, 'x', 48); [box(3.8 + i * .2, -.44, -.02, .02 if i % 4 else .035, .03, .25 if i % 4 else .4, K, None, 0) for i in range(8)]; cyl(5.3, 0, 0, .6, 5.0, K, None, 'x', 48, b=.1); [ring(5.7 + i * .42, 0, 0, .6, .07, K, None, 'x') for i in range(10)]; cyl(10.3, 0, 0, .52, .5, R, None, 'x', 40)
    light((-6, -10, 12), (0, 0, 0), 8, 1500); light((8, -10, 2), (0, 0, 0), 6, 500); c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = 23; o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); o.location = (0, -40, -.7); o.rotation_euler = (math.radians(90), 0, 0); bpy.context.scene.camera = o; rgba(); render(f'{OUT}/schluessel', 1150, 220, SPP, ids=False, exposure=.2)
for KEY in sys.argv[2:] or ['80', '90', '0', '10', '20', 'baum1', 'baum2', 'fichte', 'haus1', 'haus2', 'werkstatt', 'schluessel']:
    if KEY.isdigit(): cockpit(int(KEY))
    elif KEY in ('baum1', 'baum2', 'fichte'): tree(KEY)
    elif KEY == 'schluessel': wrench()
    else: house(KEY)
    print('fertig', KEY, flush=True)
