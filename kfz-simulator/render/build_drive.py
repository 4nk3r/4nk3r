"""Bilder der Probefahrt (Bäume, Häuser, Werkstatt) -> img/r/*.webp. Aufruf: build_drive.py <render> <projekt>"""
import sys, os, glob
from PIL import Image
src, root = sys.argv[1:3]; os.makedirs(root + '/img/r', exist_ok=True)
for f in sorted(glob.glob(src + '/*.png')):
    b = os.path.basename(f)[:-4]
    if b[:2] == 'c_': continue
    im = Image.open(f); im = im.crop(im.getbbox()); k = min(1, 420 / im.height) if b not in ('werkstatt', 'schluessel') else 1; im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); im.save(f'{root}/img/r/{b}.webp', quality=82, method=6)
