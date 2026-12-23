"""Nahaufnahmen und Pruefmittel -> img/s/*.webp und js/sites.js. Aufruf: build_sites.py <szenen> <geraete> <projekt>"""
import sys, os, json, glob
from PIL import Image
src, gsrc, root = sys.argv[1:4]; os.makedirs(root + '/img/s', exist_ok=True); D, G = {}, {}
for f in sorted(glob.glob(src + '/d_*.json')):
    b = os.path.basename(f)[:-5]; _, k, s = b.split('_'); D.setdefault(k, {})[int(s)] = json.load(open(f)); p = f[:-5] + '.png'
    if os.path.exists(p): Image.open(p).convert('RGB').point(lambda v: int(255 * (v / 255) ** 0.86)).save(f'{root}/img/s/{k}_{s}.webp', quality=80, method=6)
for f in sorted(glob.glob(gsrc + '/*.json')):
    b = os.path.basename(f)[:-5]; G[b] = json.load(open(f)); im = Image.open(f[:-5] + '.png'); m = {'dmm': 1100, 'panel': 420}.get(b, 520); k = min(1, m / im.height); im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS).save(f'{root}/img/s/g_{b}.webp', quality=86, method=6)
J = lambda x: json.dumps(x, separators=(',', ':'))
open(root + '/js/sites.js', 'w').write('/* erzeugt von render/build_sites.py: Messpunkte der Nahaufnahmen (Breite 1200) und Anker der Prüfmittel */\nglobalThis.KFZ.SITE = {\n' + ',\n'.join(f'{k}:[{",".join(J(v[i]) for i in sorted(v))}]' for k, v in D.items()) + '\n};\nglobalThis.KFZ.GEAR = {\n' + ',\n'.join(f'{k}:{J(v)}' for k, v in G.items()) + '\n};\n'); print(len(D), 'Szenen', len(G), 'Geräte')
