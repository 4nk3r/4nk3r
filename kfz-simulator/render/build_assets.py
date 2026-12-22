"""PNG-Renderings -> WebP und Trefferflächen (js/hotspots.js). Aufruf: build_assets.py <render-ordner> <projekt-ordner>"""
import sys, os, json, glob, numpy as np, cv2
from PIL import Image
src, root = sys.argv[1], sys.argv[2]; os.makedirs(root + '/img', exist_ok=True); H = {}
for f in sorted(glob.glob(src + '/[miux]_*.png')):
    b = os.path.basename(f)[:-4]
    if b.endswith('_id'): continue
    im = Image.open(f)
    if im.width < 1400: print('übersprungen (Entwurf):', b); continue
    if b[0] == 'x':  # freigestelltes Fahrzeug: Schattenrand weich auslaufen lassen
        a = np.array(im).astype(np.float32); h, w = a.shape[:2]; al = a[..., 3]; ramp = lambda n, k: np.clip(np.minimum(np.arange(n), np.arange(n)[::-1]) / (n * k), 0, 1); fx, fy = ramp(w, 0.10)[None, :], np.clip(np.arange(h)[::-1] / (h * 0.10), 0, 1)[:, None]; soft = np.clip((al - 16) * 255 / 239, 0, 255) * (3 * fx ** 2 - 2 * fx ** 3) * (3 * fy ** 2 - 2 * fy ** 3)
        a[..., 3] = np.where(al > 250, al, soft); im = Image.fromarray(a.astype(np.uint8)); y = np.where((al > 250).any(axis=1))[0][0]; im.crop((0, max(0, y - 12), w, h)).save(f'{root}/img/{b}.webp', quality=84, method=6); continue
    if b[0] == 'i': im = im.convert('RGB').point(lambda v: int(255 * (v / 255) ** 0.78))
    im.convert('RGB').save(f'{root}/img/{b}.webp', quality=82, method=6)
    a = np.array(Image.open(f[:-4] + '_id.png').convert('RGB')).astype(int); names = json.load(open(f[:-4] + '_id.json')); i = a[..., 1]; ok = np.abs(a[..., 0] - (i * 37) % 251) <= 2; ids = np.where(ok, i, 0); P = {}
    for k, n in names.items():
        m = (ids == int(k)).astype(np.uint8)
        if m.sum() < 25: continue
        m2 = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)); cs, _ = cv2.findContours(m2, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE); cs = sorted(cs, key=cv2.contourArea, reverse=True); big = cv2.contourArea(cs[0]); d = ''
        for c in cs[:8]:
            if cv2.contourArea(c) < max(12, big * 0.02): continue
            q = cv2.approxPolyDP(c, 2.0, True)[:, 0, :]
            if len(q) > 2: d += 'M' + 'L'.join(f'{x} {y}' for x, y in q) + 'Z'
        one = np.zeros_like(m2); cv2.drawContours(one, [cs[0]], -1, 1, -1); dt = cv2.distanceTransform(np.pad(one, 1), cv2.DIST_L2, 3); _, r, _, p = cv2.minMaxLoc(dt); P[n] = [d, p[0] - 1, p[1] - 1, round(r)]
    H[b] = dict(w=im.width, h=im.height, p=P)
open(root + '/js/hotspots.js', 'w').write('/* erzeugt von render/build_assets.py: Trefferflächen je Bild [Pfad, x, y, Radius] */\nglobalThis.KFZ.HOT = {\n' + ',\n'.join(json.dumps(k) + ':' + json.dumps(v, separators=(',', ':')) for k, v in H.items()) + '\n};\n'); print(len(H), 'Szenen')
