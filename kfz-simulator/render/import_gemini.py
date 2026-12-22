"""Gemini-Bilder uebernehmen: python3 render/import_gemini.py <Ordner mit m_golf2.png, d_discs.png ...>
Prueft Seitenverhaeltnis und Versatz gegen das Renderbild, schreibt img/g_*.webp und js/gemini.js.
Bilder mit mehr als 2 % Versatz werden gemeldet und nicht uebernommen, weil die Trefferflaechen sonst falsch liegen."""
import glob, json, os, re, sys
import numpy as np
from PIL import Image, ImageFilter, ImageOps
A = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); IN = sys.argv[1]
OK = re.compile(r'^((m|u)_(golf2|w124|golf3|e46|a4|astra|focus|octavia|golf8)|i_(80|90|0|10|20)|x_golf8|d_[A-Za-z]+)$')
def edges(im):
    g = np.asarray(im.convert('L').resize((480, 320)).filter(ImageFilter.GaussianBlur(1.5)), float); y, x = np.gradient(g); e = np.hypot(x, y); e = np.minimum(e, np.percentile(e, 97)); return (e - e.mean()) * np.outer(np.hanning(320), np.hanning(480))
def shift(a, b):
    """Versatz in Anteilen der Bildbreite aus der Phasenkorrelation der Kantenbilder, dazu die Guete"""
    F = np.fft.fft2(edges(a)) * np.conj(np.fft.fft2(edges(b))); r = np.real(np.fft.ifft2(F / (np.abs(F) ** 0.7 + 1e-6))); k = np.unravel_index(r.argmax(), r.shape)
    y, x = [(v + n // 2) % n - n // 2 for v, n in zip(k, r.shape)]; return x / 480, y / 480, r.max() / r.std()
D = {}; old = A + '/js/gemini.js'
if os.path.exists(old): D = json.loads(open(old).read().split('KFZ.GEN = ')[1].rstrip().rstrip(';'))
for f in sorted(glob.glob(IN + '/*')):
    k, e = os.path.splitext(os.path.basename(f))
    if e.lower() not in ('.png', '.jpg', '.jpeg', '.webp') or not OK.match(k): print('uebergangen', os.path.basename(f)); continue
    im = ImageOps.exif_transpose(Image.open(f)).convert('RGB'); w, h = im.size
    if k[0] in 'mui':
        ref = Image.open(f'{A}/img/{k}.webp').convert('RGB'); rw, rh = ref.size; ar = 3 / 2 if k[0] == 'm' else 16 / 9
        if abs(w / h / ar - 1) > 0.02: print(k, f'ABGELEHNT: Seitenverhaeltnis {w / h:.2f}, soll {ar:.2f}'); continue
        top = max(0, (1 - rh / (rw / ar)) / 2); im = im.crop((0, round(top * h), w, round((1 - top) * h))) # ergaenzte Randzeilen der Vorlage wieder abschneiden
        x, y, q = shift(im, ref); im = im.resize((rw, rh), Image.LANCZOS)
        if q < 6: print(k, f'PRUEFEN: kaum Uebereinstimmung mit der Vorlage (Guete {q:.1f}), nicht uebernommen'); continue
        if max(abs(x), abs(y)) > 0.02: print(k, f'ABGELEHNT: Versatz {x * 100:.1f} / {y * 100:.1f} % der Breite'); continue
        print(k, f'ok, Versatz {x * 100:.1f} / {y * 100:.1f} %, Guete {q:.1f}')
    else: im.thumbnail((1200, 1200), Image.LANCZOS); print(k, 'ok', im.size)
    im.save(f'{A}/img/g_{k}.webp', quality=82, method=6); D[k] = [*im.size]
open(old, 'w').write('// Erzeugt von render/import_gemini.py: Name und Groesse der KI-Bilder\nglobalThis.KFZ.GEN = ' + json.dumps(D) + ';\n'); print(len(D), 'KI-Bilder eingebunden')
