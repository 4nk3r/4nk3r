"""Freie Fotos (Google Open Images, Quelle Flickr) aufbereiten: zuschneiden, Kennzeichen unkenntlich machen, Metadaten entfernen, js/photos.js schreiben.
Aufruf: python3 build_photos.py <Ordner mit meta.json, conf.json und o/*.img>
conf.json je Schluessel: {"crop":[x0,y0,x1,y1] in Anteilen, "blur":[[x0,y0,x1,y1] in Anteilen des Originals], "t":Titel, "cap":{de,ru}, "s":[[Bauteil,x,y,r] in Anteilen des Originals (r: Anteil der Breite)]}
Nur freie Lizenzen werden uebernommen."""
import json, os, re, sys
from PIL import Image, ImageFilter, ImageOps
Image.MAX_IMAGE_PIXELS = 120_000_000
D = os.path.abspath(sys.argv[1]); A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
M = json.load(open(D + '/meta.json')); C = json.load(open(D + '/conf.json')); OUT = {}
FREE = re.compile(r'^(CC0|CC BY(-SA)? \d|Public domain|FAL|GFDL)', re.I)
for k, c in C.items():
    m = M.get(k)
    if not m or not FREE.match(m['lic']): print('ausgelassen', k, m and m['lic']); continue
    im = ImageOps.exif_transpose(Image.open(f'{D}/o/{k}.img')).convert('RGB'); W, H = im.size
    fx = lambda v: (v - x0) / (x1 - x0); fy = lambda v: (v - y0) / (y1 - y0)
    x0, y0, x1, y1 = c.get('crop', [0, 0, 1, 1]); im = im.crop((round(x0 * W), round(y0 * H), round(x1 * W), round(y1 * H)))
    tw = min(im.width, 1000 if k[0] == 'x' else 1600); im = im.resize((tw, round(im.height * tw / im.width)), Image.LANCZOS); w, h = im.size
    for b in c.get('blur', []):
        q = tuple(round(min(1, max(0, v)) * n) for v, n in ((fx(b[0]), w), (fy(b[1]), h), (fx(b[2]), w), (fy(b[3]), h))); p = im.crop(q)
        im.paste(p.resize((max(1, p.width // 28), max(1, p.height // 28))).resize(p.size).filter(ImageFilter.GaussianBlur(6)), q)
    f = f'p_{k}.webp'; im.save(f'{A}/img/{f}', quality=80, method=6)
    OUT[k] = dict(f=f, w=w, h=h, t=c['t'], by=m['author'], lic=m['lic'], licurl=m['licurl'], url=m['page'], cap=c.get('cap'), s=[[i, round(fx(x) * w), round(fy(y) * h), round(r * w / (x1 - x0))] for i, x, y, r in c.get('s', [])])
    print(k, w, h, os.path.getsize(f'{A}/img/{f}') // 1024, 'KB')
open(A + '/js/photos.js', 'w').write('// Erzeugt von render/build_photos.py\nglobalThis.KFZ.PHOTO = ' + json.dumps(OUT, ensure_ascii=False, indent=1) + ';\n')
