"""Karrierebilder -> img/k/*.webp und js/spr.js (Ankerpunkt als Bildanteil, Breite in dm, Seitenverhältnis). Aufruf: build_garage.py <render> <projekt>"""
import sys, os, json, glob
import numpy as np
from PIL import Image
src, root = sys.argv[1:3]; os.makedirs(root + '/img/k', exist_ok=True); alt = root + '/js/spr.js'; D = json.loads(open(alt).read().split('KFZ.SPR = ')[1].rstrip(';\n')) if os.path.exists(alt) else {}; n = 0  # vorhandene Einträge bleiben, neu gerenderte ersetzen sie
for f in sorted(glob.glob(src + '/*.png')):
    b = os.path.basename(f)[:-4]; j = json.load(open(f[:-4] + '.json')); im = Image.open(f).convert('RGBA'); a = np.asarray(im).astype(float); T = 0 if b[0] == 'r' and b[1:].isdigit() else 16
    if T: a[..., 3] = np.clip((a[..., 3] - T) * 255 / (255 - T), 0, 255)
    im = Image.fromarray(a.round().astype('uint8')); x0, y0, x1, y1 = im.getbbox(); W, H = im.size; im = im.crop((x0, y0, x1, y1)); w = j['w'] * (x1 - x0) / W; D[b] = [round((j['x'] * W - x0) / (x1 - x0), 4), round((j['y'] * H - y0) / (y1 - y0), 4), round(w, 2), round((x1 - x0) / (y1 - y0), 4)]
    p = f'{root}/img/k/{b}.webp'; im.save(p, quality=84, method=6, alpha_quality=80); n += os.path.getsize(p)
open(root + '/js/spr.js', 'w').write('/* erzeugt von render/build_garage.py: Anker x, y, Breite in dm, Seitenverhältnis */\nglobalThis.KFZ.SPR = ' + json.dumps(D, separators=(',', ':')) + ';\n'); print(len(D), n // 1024, 'KB')
