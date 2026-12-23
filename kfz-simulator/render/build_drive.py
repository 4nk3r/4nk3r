"""Bilder der Probefahrt -> img/r/*.webp und js/cabs.js (Lage der Instrumente). Aufruf: build_drive.py <render> <projekt>"""
import sys, os, json, glob
from PIL import Image
src, root = sys.argv[1:3]; os.makedirs(root + '/img/r', exist_ok=True); C = {}
for f in sorted(glob.glob(src + '/*.png')):
    b = os.path.basename(f)[:-4]; im = Image.open(f)
    if b[:2] != 'c_': im = im.crop(im.getbbox()); k = min(1, 420 / im.height) if b not in ('werkstatt', 'schluessel') else 1; im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    else: C[b[2:]] = json.load(open(f[:-4] + '.json'))
    im.save(f'{root}/img/r/{b}.webp', quality=82, method=6)
open(root + '/js/cabs.js', 'w').write('/* erzeugt von render/build_drive.py: Mitte der Rundinstrumente l, r und Rand lr als Bildanteil */\nglobalThis.KFZ.CABS = ' + json.dumps(C, separators=(',', ':')) + ';\n'); print(len(C), 'Innenräume')
