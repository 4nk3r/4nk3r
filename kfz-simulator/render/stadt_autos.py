"""Felgenbilder der Räder im Verkehr. Aufruf: stadt_autos.py <projekt>, schreibt img/c/felgen.webp"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import body
from lib import *
from PIL import Image
ROOT = sys.argv[1]; os.makedirs(ROOT + '/img/c', exist_ok=True)
def rims():
    im = Image.new('RGBA', (5 * 384, 2 * 384))
    for k, n in enumerate(body.C):
        reset(); c = body.C[n]; world(.9); mat('tyre', '#17181a', 0, .85); mat('disc', '#8d9195', 1, .3); mat('rim', '#c6cace' if c['era'] != 80 or n == 'w124' else '#8e9296', .8, .35); body.rimwheel(0, 0, c, -1); light((-8, -20, 14), (0, 0, 3), 8, 2600); q = bpy.data.cameras.new('c'); q.type = 'ORTHO'; q.ortho_scale = c['wh'] * 2.04; o = bpy.data.objects.new('c', q); bpy.context.collection.objects.link(o); o.location = (0, -30, c['wh']); o.rotation_euler = (math.pi / 2, 0, 0); s = bpy.context.scene; s.camera = o; s.render.film_transparent = True; s.render.image_settings.color_mode = 'RGBA'; render(body.T + 'rim', 384, 384, 48, ids=False); im.paste(Image.open(body.T + 'rim.png'), (k % 5 * 384, k // 5 * 384))
    im.save(f'{ROOT}/img/c/felgen.webp', quality=84, method=6)
if __name__ == '__main__': rims()
