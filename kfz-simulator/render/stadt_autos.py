"""Heckzeichnung für auto_hd.py und Felgenbilder der Räder im Verkehr. Aufruf: stadt_autos.py <projekt>, schreibt img/c/felgen.webp"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import body
from lib import *
from PIL import Image
ROOT = sys.argv[1]; os.makedirs(ROOT + '/img/c', exist_ok=True)
def rear(n, c):
    h = c['col'].lstrip('#'); paint = tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)); W, belt, top = body.geo(c); B = c['B'] / 2; e = c['era']; t = body.Tex(20, 12, -10, 1, paint); BK, bkr = body.BK, body.bkr; zb = belt(c['rw'][1]) - .15 - c.get('rl', 0); old = e in (80, 90); red, amb, wh = (150, 12, 10), (200, 96, 14), (205, 210, 214); gl = (14, 0, 132)
    t.poly([(-10, 1), (10, 1), (10, 3.0), (-10, 3.0)], BK, bkr)
    if n == 'golf2': t.poly([(-10, 3), (10, 3), (10, 5.8), (-10, 5.8)], BK, bkr)
    elif n == 'w124': t.poly([(-10, 3), (10, 3), (10, 5.4), (-10, 5.4)], (38, 42, 50), (120, 30, 128)); t.line([(-B, 5.45), (B, 5.45)], .1, body.CR, body.crr)
    else: t.line([(-B, 5.7), (B, 5.7)], .06)
    for s in (-1, 1):
        if old: z0 = zb - 2.3; w = 2.5 if n != 'w124' else 3.4; x = s * (B - .25) - (w if s > 0 else 0); t.rr(x, z0, w, 2.1, .12, red, gl, (14, 14, 16)); t.rr(x + .1, z0 + 1.25, w - .2, .7, .06, amb, gl); t.rr(x + (.15 if s > 0 else w * .55), z0 + .12, w * .4, .5, .05, wh, gl)
        else: t.poly([(s * (B + .2), zb - 2.1), (s * (B + .2), zb - .1), (s * (B - 3.6), zb - .55), (s * (B - 3.3), zb - 1.6)], red, gl, (16, 12, 12), .08); t.poly([(s * (B - .2), zb - 1.35), (s * (B - .2), zb - .85), (s * (B - 3.2), zb - 1.0), (s * (B - 3.1), zb - 1.3)], (226, 40, 30), gl); t.rr(s * (B - 2.9) - .5, zb - 1.55, 1, .22, .05, wh, gl)
    z = 6.3 if c['st'] in ('hatch', 'wagon') and not old else 4.1 if n in ('golf2',) else 6.2; t.rr(-2.6, z, 5.2, 1.1, .08, (236, 236, 230), (90, 0, 150), (15, 15, 15)); t.rr(-2.55, z + .05, .42, 1, .03, (20, 60, 150), (90, 0, 150)); t.ell(0, zb - .8, .42, .42, body.CR, body.crr); t.line([(-B + 1.2, zb - .02), (B - 1.2, zb - .02)], .05)
    [t.rr(s * 5.2 - .7, 1.7, 1.4, .5, .2, (150, 154, 158), body.crr) for s in ((-1, 1) if e >= 10 else (-1,))]; t.save(n + '_b')
def rims():
    im = Image.new('RGBA', (5 * 384, 2 * 384))
    for k, n in enumerate(body.C):
        reset(); c = body.C[n]; world(.9); mat('tyre', '#17181a', 0, .85); mat('disc', '#8d9195', 1, .3); mat('rim', '#c6cace' if c['era'] != 80 or n == 'w124' else '#8e9296', .8, .35); body.rimwheel(0, 0, c, -1); light((-8, -20, 14), (0, 0, 3), 8, 2600); q = bpy.data.cameras.new('c'); q.type = 'ORTHO'; q.ortho_scale = c['wh'] * 2.04; o = bpy.data.objects.new('c', q); bpy.context.collection.objects.link(o); o.location = (0, -30, c['wh']); o.rotation_euler = (math.pi / 2, 0, 0); s = bpy.context.scene; s.camera = o; s.render.film_transparent = True; s.render.image_settings.color_mode = 'RGBA'; render(body.T + 'rim', 384, 384, 48, ids=False); im.paste(Image.open(body.T + 'rim.png'), (k % 5 * 384, k // 5 * 384))
    im.save(f'{ROOT}/img/c/felgen.webp', quality=84, method=6)
if __name__ == '__main__': rims()
