"""Vorlagen vor dem Umrechnen umbauen: Teile aus mehreren Fassungen zusammensetzen, Lenkrad abtrennen, Verirrtes entfernen.
Jede Funktion bekommt die Dreieckslisten aus fremd.lesen (P je Ecke, Blender-Achsen der Vorlage) und den Stoffnamen je Liste und liefert neue Listen."""
import re, io
import numpy as np
from PIL import Image, ImageDraw, ImageFilter


def inseln(P, g=1e-4):
    """zusammenhängende Bauteile: Nummer je Dreieck"""
    _, inv = np.unique(np.round(P / g).astype(np.int64), axis=0, return_inverse=True); q = inv.reshape(-1, 3); v = np.arange(inv.max() + 1)
    while True:  # kleinste Nummer der Nachbarn übernehmen, bis sich nichts mehr ändert
        m = v[q].min(1); w = v.copy(); np.minimum.at(w, q.reshape(-1), np.repeat(m, 3)); w = w[w]
        if (w == v).all(): return v[q[:, 0]]
        v = w


def teil(t, k, **x): e = np.repeat(k, 3); return dict(t, P=t['P'][e], N=t['N'][e], U=t['U'][e], **x)


def je_insel(t, g=1e-4):
    """liefert je Bauteil: Auswahl der Dreiecke, untere und obere Ecke, Zahl"""
    l = inseln(t['P'], g); o = np.argsort(l, kind='stable'); gr = np.split(o, np.where(np.diff(l[o]))[0] + 1)
    for i in gr: V = t['P'].reshape(-1, 3, 3)[i].reshape(-1, 3); yield i, V.min(0), V.max(0), len(i)


def lenkrad(T, cfg):
    """lenk: (x, y, z, Halbmesser, Anteil der Achse nach oben): Bauteile, die ganz im Zylinder um den Kranz liegen, werden zum drehbaren Lenkrad. Liefert T, Mitte und Achse"""
    x, y, z, r, ny, *w = cfg['lenk']; vor, hint = w or (.07, .1); n = np.array([0, ny, (1 - ny * ny) ** .5]); e2 = np.array([0, n[2], -ny]); c = np.array([x, y, z]); R, K = [], []
    for t in T:
        k = np.zeros(len(t['P']) // 3, bool); D = t['P'] - c; q = D @ n; ab = np.linalg.norm(D - q[:, None] * n, axis=1); gut = ((ab < r * 1.12) & (q > -hint) & (q < vor)).reshape(-1, 3).all(1)
        if gut.any():
            for i, lo, hi, _ in je_insel(t, 1e-4):
                if gut[i].all(): k[i] = True
        if k.any(): R.append(teil(t, k, o='steering_wheel')); K.append(D[np.repeat(k, 3)])
        if (~k).any(): R.append(teil(t, ~k))
    assert K, 'kein Lenkrad gefunden'; V = np.concatenate(K); u, v = V[:, 0], V @ e2; rand = np.hypot(u, v) > r * .8; print('Lenkrad', len(V) // 3, 'Dreiecke')
    return R, c + np.array([1, 0, 0]) * (u[rand].min() + u[rand].max()) / 2 + e2 * (v[rand].min() + v[rand].max()) / 2, n


def saeubern(T, cfg, name):
    """wegob: Bauteile nach Name oder Stoff weglassen (alter Innenraum). wegkasten: (Muster, Kasten) Dreiecke darin weglassen. aussen: Bauteile dieses Stoffs, die verkehrt herum liegen, umdrehen"""
    R = []
    for t in T:
        n = t['o'] + ' ' + name(t)
        if 'teilen' in cfg and re.search(cfg['teilen'][0], n):  # (Muster, Achse, Grenze, Zusatz): was unter der Grenze liegt, bekommt einen eigenen Namen
            k = t['P'].reshape(-1, 3, 3).mean(1)[:, cfg['teilen'][1]] < cfg['teilen'][2]
            if k.any() and not k.all(): R.append(teil(t, k, o=t['o'] + cfg['teilen'][3])); t = teil(t, ~k)
            elif k.all(): t['o'] += cfg['teilen'][3]
        if 'wegob' in cfg and re.search(cfg['wegob'], n): continue
        if 'wegkasten' in cfg and re.search(cfg['wegkasten'][0], n):
            c = t['P'].reshape(-1, 3, 3).mean(1); a = np.array(cfg['wegkasten'][1]); k = ~((c > a[:3]).all(1) & (c < a[3:]).all(1))
            if not k.any(): continue
            t = teil(t, k)
        R.append(t)
    return R


def octavia(T, name):
    """Die Vorlage enthält die Limousine und im Abstand von 20 m die Teile des Combi: Dach, Seitenteile, hintere Türen, Klappe, Stoßfänger, Scheiben. Vorderwagen, Innenraum und Räder kommen von der Limousine"""
    R = []
    for t in T:
        n = name(t); k = np.zeros(len(t['P']) // 3, bool); kombi = k.copy()
        if n == 'cernocerna': continue  # Innenraum der Vorlage, sehr grob: kommt aus js/innenraum.js
        if n == 'kola': continue  # weitere Felgenmuster neben dem Wagen
        for i, lo, hi, z in je_insel(t):
            if max(abs(lo[0]), abs(hi[0])) > 1.2 or hi[2] > 1.5 or n == 'poznavacka' and lo[1] > 24: continue
            if lo[1] > 18: kombi[i] = True; continue
            if hi[1] > 5: continue
            hinten, breit, aussen = lo[1], hi[0] - lo[0], min(abs(lo[0]), abs(hi[0]))
            weg = (n == 'kastle' and (z > 4000 and lo[1] > .2 or hinten > 2.7 or z > 1000 and hinten > 1.4) or n in ('cernocerna', 'keramik') and hinten > 2.4 and breit > 1.2 or n == 'cerny_chrom' and lo[2] > .6 and .6 < aussen < .81 and hi[0] < .81 and lo[0] > -.81
                   or n == 'chrom' and hinten > 3.5 and lo[2] > .4 or n == 'sklo' and hinten > 2.5 or n == 'textura_2' and hinten > 2.9 or n == 'znak_chrom' and hinten > 3 or n == 'plasty' and hinten > 1 and lo[2] > .7 and (aussen > .5 or hinten > 2.3) or n == 'poznavacka' and hinten > 3)
            if not weg: k[i] = True
        if n == 'sklo': k &= t['P'].reshape(-1, 3, 3)[:, :, 1].mean(1) < 1.52  # Seitenscheibe hinten kommt vom Combi
        if n in ('kola_cerna', 'kola_srouby'):  # Felgen gibt es nur auf einer Seite: spiegeln
            for i, lo, hi, z in je_insel(t): k[i] &= hi[2] < .6
            if not k.any(): continue
            q = teil(t, k); f = np.arange(len(q['P'])).reshape(-1, 3)[:, ::-1].reshape(-1); sp = np.array([-1, 1, 1]); R.append(dict(q, P=q['P'][f] * sp, N=q['N'][f] * sp, U=q['U'][f]))
        if n == 'chrom':  # Schriftzug der Sportausführung
            for i, lo, hi, z in je_insel(t): k[i] &= not (lo[1] < -.88 and .15 < lo[0] < .35)
            for i, lo, hi, z in je_insel(t): kombi[i] &= not (lo[1] > 23.5 and hi[0] < -.4 and hi[2] < .45)
        if k.any(): R.append(teil(t, k))
        if kombi.any(): q = teil(t, kombi); q['P'] = q['P'] - np.array([0, 20, 0]); R.append(q)
    return R


def golf8(T, name):
    """Schriftzüge der Sportausführung entfernen, Leuchtband im Grill behalten"""
    R = []
    for t in T:
        if name(t).startswith('Meshpart49'):
            k = np.zeros(len(t['P']) // 3, bool)
            for i, lo, hi, z in je_insel(t): k[i] = (hi - lo).max() > 1.2
            if not k.any(): continue
            t = teil(t, k)
        R.append(t)
    return R


FARBE = dict(r=(150, 6, 6), o=(214, 92, 8), w=(196, 200, 204), d=(38, 5, 6))


def leuchtenbild(reihen, n=256):
    """Heckleuchte als Bild: Kammern je Reihe von außen nach innen, geriffeltes Glas, Lampen dahinter. reihen: [(Höhe, [(Farbe, Breite), ...]), ...]"""
    y, x = np.mgrid[0:n, 0:n] / n; a = np.zeros((n, n, 3)); y0 = 0
    for h, Z in reihen:
        x0 = 0
        for f, b in Z:
            k = (y >= y0) & (y < y0 + h) & (x >= x0) & (x < x0 + b); u, v = (x - x0) / b, (y - y0) / h; m = max(1, round(b / h)); q = np.hypot((u * m % 1 - .5) * (b / h / m if b > h else 1), (v - .5)); s = .5 + .75 * np.exp(-(q / .28) ** 2); r = .9 + .1 * np.sin(x * n * .9) * np.sin(y * n * .9); rand = np.clip(np.minimum(np.minimum(u, 1 - u) * b, np.minimum(v, 1 - v) * h) / .018, .22, 1)
            a[k] = (np.array(FARBE[f])[None] * (s * r * rand)[k][:, None]); x0 += b
        y0 += h
    z = io.BytesIO(); Image.fromarray(a.clip(0, 255).astype('u1')).save(z, 'PNG'); return z.getvalue()


def spiegeln(T, name):
    """Rechtslenker mit Türen links: an der Längsebene spiegeln"""
    m = np.array([-1, 1, 1])
    for t in T: f = np.arange(len(t['P'])).reshape(-1, 3)[:, ::-1].reshape(-1); t.update(P=t['P'][f] * m, N=t['N'][f] * m, U=t['U'][f])
    return T


def kennzeichen(ort, rest, w=520, h=110):
    """Euro-Kennzeichen (Anlage 4 FZV: 520 x 110 mm), erfundenes Kennzeichen"""
    from PIL import ImageDraw, ImageFont
    im = Image.new('RGB', (w * 2, h * 2), '#0b0b0b'); d = ImageDraw.Draw(im); d.rounded_rectangle((6, 6, w * 2 - 7, h * 2 - 7), 16, '#f4f4f1'); d.rectangle((8, 8, 86, h * 2 - 9), fill='#1a3f94'); f = lambda g: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', g)
    d.text((47, 160), 'D', '#ffffff', f(56), 'mm')
    for i in range(12): a = i * np.pi / 6; d.ellipse((47 + 27 * np.cos(a) - 4, 66 + 27 * np.sin(a) - 4, 47 + 27 * np.cos(a) + 4, 66 + 27 * np.sin(a) + 4), fill='#f5c518')
    d.text((220, 112), ort, '#111111', f(160), 'mm'); d.ellipse((330, 34, 392, 96), fill='#c9473f'); d.ellipse((330, 122, 392, 184), fill='#b9bcc0'); d.text((700, 112), rest, '#111111', f(160), 'mm'); return im


def stoffe(T, cfg, j, bilder):
    """ueber: [(Muster auf Bauteil und Stoff, Farbe, Metall, Rauheit, Deckkraft, Leuchte, Kammern oder None), ...] gibt Bauteilen einen eigenen Stoff"""
    mt = j['materials']; neu = {}
    if 'grau' in cfg:  # bunte Felgen entfärben
        for m in mt:
            b = (m.get('pbrMetallicRoughness', {}).get('baseColorTexture') or {}).get('index')
            if b is not None and re.search(cfg['grau'], m['name']): i = j['textures'][b]['source']; im = Image.open(io.BytesIO(bilder[i])).convert('RGB'); z = io.BytesIO(); im.convert('L').convert('RGB').save(z, 'PNG'); bilder[i] = z.getvalue()
    if 'schild' in cfg:  # fremde Kennzeichen durch ein deutsches ersetzen
        for m in mt:
            b = (m.get('pbrMetallicRoughness', {}).get('baseColorTexture') or {}).get('index')
            if b is not None and re.search(cfg['schild'], m['name']): z = io.BytesIO(); q = Image.new('RGB', (1024, 1024), '#f4f4f1'); q.paste(kennzeichen('KS', 'IM 214').resize((994, 190), Image.LANCZOS).transpose(Image.FLIP_TOP_BOTTOM), (16, 416)); q.save(z, 'PNG'); bilder[j['textures'][b]['source']] = z.getvalue()
    for m in mt:  # Innenraumstoffe: nie metallisch, dunkle Bilder aufhellen
        if re.search(cfg.get('innen', r'interior'), m['name'], re.I) and m.get('alphaMode') != 'BLEND':
            p = m.setdefault('pbrMetallicRoughness', {}); p['metallicFactor'] = 0; p['roughnessFactor'] = max(.62, p.get('roughnessFactor', 1)); p.pop('metallicRoughnessTexture', None); b = (p.get('baseColorTexture') or {}).get('index')
            if b is None or m.get('hell'): continue
            i = j['textures'][b]['source']; im = np.asarray(Image.open(io.BytesIO(bilder[i])).convert('RGB')).astype(float) / 255; mi = im.mean(); m['hell'] = 1
            if mi < .3: z = io.BytesIO(); Image.fromarray((255 * im ** max(.62, np.log(.3) / np.log(max(mi, .01)))).round().astype('uint8')).save(z, 'PNG'); bilder[i] = z.getvalue()
            if p.get('baseColorFactor') and max(p['baseColorFactor'][:3]) < 1: p['baseColorFactor'] = [1, 1, 1, 1]
    for t in T:
        n = t['o'] + ' ' + mt[t['m']]['name']
        for i, (r, f, me, ro, al, li, ka) in enumerate(cfg.get('ueber', [])):
            if not re.search(r, n): continue
            if i not in neu:
                p = dict(baseColorFactor=[*f, al], metallicFactor=me, roughnessFactor=ro)
                if ka: j.setdefault('images', []).append({}); bilder.append(leuchtenbild(ka)); j.setdefault('textures', []).append(dict(source=len(bilder) - 1)); p['baseColorTexture'] = dict(index=len(j['textures']) - 1)
                neu[i] = len(mt); mt.append(dict(name=f'Eigen{i}', pbrMetallicRoughness=p, alphaMode='BLEND' if al < 1 else 'OPAQUE', licht=li))
            t['m'] = neu[i]; t['kammer'] = 1 if ka else 0; break
    return T


def kammern(T):
    """Bildlage der Heckleuchten: je Seite der Kasten der Leuchte, außen links im Bild"""
    for m in {t['m'] for t in T if t.get('kammer')}:
        for s in (-1, 1):
            L = [t for t in T if t.get('kammer') and t['m'] == m]; P = [t['P'].reshape(-1, 3, 3) for t in L]; K = [np.sign(p[:, :, 0].mean(1)) == s for p in P]; V = np.concatenate([p[k].reshape(-1, 3) for p, k in zip(P, K)])
            if not len(V): continue
            v = V[:, 2].mean() < 0; w = lambda q: np.abs(q[:, 0]) + (q[:, 2] - V[:, 2].min() if v else V[:, 2].max() - q[:, 2])  # quer und um die Ecke zählen beide
            a, b = np.percentile(w(V), 1), np.percentile(w(V), 99); lo, hi = V[:, 1].min(), V[:, 1].max()
            for t, k in zip(L, K): e = np.repeat(k, 3); q = t['P'][e]; t['U'][e] = np.stack([np.clip(1 - (w(q) - a) / max(b - a, 1e-6), .002, .998), np.clip((q[:, 1] - lo) / max(hi - lo, 1e-6), .002, .998)], 1)


def scheinwerfer(T, cfg, mt):
    """sw: [(x, y, Halbmesser, Tiefe), ...] Reflektor mit Fassung und Lampe hinter dem Glas, beide Seiten. Was im Weg ist, fällt weg. gl: Muster des Glases"""
    if 'sw' not in cfg: return T
    def st(n, f, me, ro, li=0): mt.append(dict(name=n, pbrMetallicRoughness=dict(baseColorFactor=[*f, 1], metallicFactor=me, roughnessFactor=ro), alphaMode='OPAQUE', licht=li)); return len(mt) - 1
    sp, ge, bi = st('Reflektor', (.82, .84, .86), 1, .14, 2), st('Fassung', (.03, .031, .034), .3, .4), st('Lampe', (.95, .93, .86), 0, .2, 2); aus = []
    glas = [t for t in T if mt[t['m']].get('licht') == 2 and mt[t['m']].get('alphaMode') == 'BLEND']
    def dreh(m, prof, x, y, z, n=40):
        P, N = [], []; a = np.linspace(0, 2 * np.pi, n + 1)
        for (r0, t0), (r1, t1) in zip(prof[:-1], prof[1:]):
            d = np.hypot(r1 - r0, t1 - t0); nr, nt = (t1 - t0) / max(d, 1e-9), -(r1 - r0) / max(d, 1e-9)
            for i in range(n):
                q = lambda r, t, w: [x + r * np.cos(w), y + r * np.sin(w), z + t]; A, B, C, D = q(r0, t0, a[i]), q(r0, t0, a[i + 1]), q(r1, t1, a[i]), q(r1, t1, a[i + 1]); nn = lambda w: [-nr * np.cos(w), -nr * np.sin(w), -nt]
                P += [A, C, B, B, C, D]; N += [nn(a[i]), nn(a[i]), nn(a[i + 1]), nn(a[i + 1]), nn(a[i]), nn(a[i + 1])]
        P, N = np.array(P), np.array(N); aus.append(dict(o='headlamp', m=m, P=P, N=N, U=np.zeros((len(P), 2))))
    for x, y, r, tf in cfg['sw']:
        for s in (-1, 1):
            best = None
            for t in glas:
                D = t['P'].reshape(-1, 3, 3); c = D.mean(1); k = (np.abs(c[:, 0] - s * x) < r * 1.6) & (np.abs(c[:, 1] - y) < r * 1.6)
                if k.any(): z = np.percentile(D[k][:, :, 2], 88); best = z if best is None else max(best, z)
            if best is None: continue
            z = best + .006
            for t in T:
                if any(t is g for g in glas): continue
                c = t['P'].reshape(-1, 3, 3).mean(1); k = (np.hypot(c[:, 0] - s * x, c[:, 1] - y) < r * 1.02) & (c[:, 2] > z - .05) & (c[:, 2] < z + tf + .02)
                if k.any(): e = np.repeat(~k, 3); t.update(P=t['P'][e], N=t['N'][e], U=t['U'][e])
            u = np.linspace(1, 0, 9); dreh(sp, [(r * .97 * q ** .5 if q else .004, tf * (1 - q)) for q in u], s * x, y, z); dreh(ge, [(r * 1.07, .012), (r * 1.05, -.002), (r * .97, 0)], s * x, y, z); dreh(bi, [(.0005, tf * .3), (r * .1, tf * .36), (r * .12, tf * .55), (r * .12, tf * .98)], s * x, y, z, 16)
    return [t for t in T if len(t['P'])] + aus


def nach_aussen(T, muster, name, H, vo, L):
    """Einfache Blechhaut: jedes Dreieck zeigt vom Längsträger des Wagens weg"""
    for t in T:
        if not re.search(muster, name(t)): continue
        D = t['P'].reshape(-1, 3, 3); c = D.mean(1); m = np.stack([np.zeros(len(c)), np.full(len(c), H * .42), np.clip(c[:, 2], -vo + .7, L - vo - .7)], 1); g = np.cross(D[:, 1] - D[:, 0], D[:, 2] - D[:, 0]); g /= np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-12); g *= np.where((g * (c - m)).sum(1, keepdims=True) < 0, -1, 1); g = np.repeat(g, 3, 0); q = (t['N'] * g).sum(1, keepdims=True); N = np.where(q < 0, -t['N'], t['N']); t['N'] = np.where(np.abs(q) < .35, g, N)


def hinter_glas(T, mt, lack):
    """Lackierte Flächen hinter klaren Scheinwerfergläsern gehören zum Gehäuse und werden dunkel"""
    Z = {}; g = .006
    for t in T:
        if mt[t['m']].get('licht') != 2 or mt[t['m']].get('alphaMode') != 'BLEND': continue
        for d in t['P'].reshape(-1, 3, 3):
            lo, hi = np.floor(d.min(0) / g).astype(int), np.ceil(d.max(0) / g).astype(int); z = d[:, 2].mean()
            for x in range(lo[0], hi[0] + 1):
                for y in range(lo[1], hi[1] + 1): Z[x, y] = max(Z.get((x, y), -9), z)
    if not Z: return T
    mt.append(dict(name='Gehaeuse', pbrMetallicRoughness=dict(baseColorFactor=[.02, .021, .023, 1], metallicFactor=.2, roughnessFactor=.45), alphaMode='OPAQUE', licht=0)); R = []
    for t in T:
        if not lack.search(mt[t['m']]['name']) or t['P'][:, 2].min() > -.6: R.append(t); continue
        c = t['P'].reshape(-1, 3, 3).mean(1); k = np.array([(q := Z.get((int(round(x / g)), int(round(y / g))))) is not None and q + .014 < z < q + .3 for x, y, z in c])
        if k.any(): R.append(teil(t, k, m=len(mt) - 1))
        if (~k).any(): R.append(teil(t, ~k))
    return R


def fenster(T, cfg, j, bilder):
    """fenster: Kästen in Spielmaßen, in denen dunkle Dreiecke Scheiben sind (Vorlagen mit aufgemaltem Glas)"""
    if 'fenster' not in cfg: return T
    mt = j['materials']; R = []; mt.append(dict(name='Scheibe', pbrMetallicRoughness=dict(baseColorFactor=[.02, .025, .025, .35], metallicFactor=0, roughnessFactor=.04), alphaMode='BLEND')); neu = len(mt) - 1
    for t in T:
        b = (mt[t['m']].get('pbrMetallicRoughness', {}).get('baseColorTexture') or {}).get('index'); c = t['P'].reshape(-1, 3, 3).mean(1); k = np.zeros(len(c), bool)
        if b is not None:
            for q in cfg['fenster']: k |= ((c > q[:3]) & (c < q[3:])).all(1)
            if k.any(): im = np.asarray(Image.open(io.BytesIO(bilder[j['textures'][b]['source']])).convert('L')).astype(float); u = t['U'].reshape(-1, 3, 2).mean(1); k &= im[((1 - u[:, 1]) % 1 * im.shape[0]).astype(int).clip(0, im.shape[0] - 1), (u[:, 0] % 1 * im.shape[1]).astype(int).clip(0, im.shape[1] - 1)] < 80
        if k.any(): R.append(teil(t, k, m=neu))
        if (~k).any(): R.append(teil(t, ~k))
    return R
