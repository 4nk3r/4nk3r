"""Vorlagen vor dem Umrechnen umbauen: Teile aus mehreren Fassungen zusammensetzen, Lenkrad abtrennen, Verirrtes entfernen.
Jede Funktion bekommt die Dreieckslisten aus fremd.lesen (P je Ecke, Blender-Achsen der Vorlage) und den Stoffnamen je Liste und liefert neue Listen."""
import re, io, os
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


def deckel(T, cfg, name):
    """deckel: Bauteile (Kiemen im Kotflügel) durch eine glatte Platte in Wagenfarbe ersetzen: konvexe Hülle der Seitenansicht auf der Außenfläche"""
    if 'deckel' not in cfg: return T
    R, S = [], {-1: [], 1: []}
    for t in T:
        if not re.search(cfg['deckel'], t['o'] + ' '): R.append(t); continue
        for s in (-1, 1): S[s].append(t['P'][np.sign(t['P'][:, 0]) == s])
        vor = t
    for s, L in S.items():
        P = np.concatenate(L); q = P[:, 1:]; A = np.c_[np.ones(len(q)), q]; k = np.ones(len(q), bool)
        for _ in range(4): w = np.linalg.lstsq(A[k], np.abs(P[k, 0]), rcond=None)[0]; k = np.abs(P[:, 0]) > A @ w - 1e-4
        o = sorted(set(map(tuple, q.round(4)))); h = []
        for folge in (o, o[::-1]):
            n0 = len(h)
            for p in folge:
                while len(h) - n0 > 1 and (h[-1][0] - h[-2][0]) * (p[1] - h[-2][1]) - (h[-1][1] - h[-2][1]) * (p[0] - h[-2][0]) <= 0: h.pop()
                h.append(p)
            h.pop()
        H = np.array(h); m = H.mean(0); H = m + (H - m) * 1.14; x = lambda Q: np.c_[s * (np.c_[np.ones(len(Q)), Q] @ w + .0015 * cfg.get('deckelhub', 1)), Q]; F = [np.stack([m, H[i], H[(i + 1) % len(H)]]) for i in range(len(H))]; X = np.concatenate([x(f) for f in F]); n = np.cross(X[1] - X[0], X[2] - X[0]); X = X if n[0] * s > 0 else X.reshape(-1, 3, 3)[:, ::-1].reshape(-1, 3)
        N = np.array([s, -s * 0 - w[1], -w[2]], float); N /= np.linalg.norm(N); R.append(dict(vor, o='deckel', P=X, N=np.tile(N, (len(X), 1)), U=np.zeros((len(X), 2))))
    return R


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
            if b is not None and re.search(cfg['schild'], m['name']):
                i = j['textures'][b]['source']; q = Image.open(io.BytesIO(bilder[i])).convert('RGB'); K_ = kennzeichen(*cfg.get('kz', ('KS', 'IM 214'))); z = io.BytesIO()
                for x0, y0, x1, y1, r in cfg.get('schildkasten', [(0, 0, 1, 1, 0)]): W, H = q.size; w, h = round((x1 - x0) * W), round((y1 - y0) * H); p = K_.resize((h, w) if r else (w, h), Image.LANCZOS).transpose(Image.FLIP_TOP_BOTTOM); q.paste(p.transpose(Image.ROTATE_90) if r else p, (round(x0 * W), round(y0 * H)))
                q.save(z, 'PNG'); bilder[i] = z.getvalue()
    for m in mt:  # Innenraumstoffe: nie metallisch, dunkle Bilder aufhellen
        if re.search(cfg.get('innen', r'interior'), m['name'], re.I) and m.get('alphaMode') != 'BLEND':
            p = m.setdefault('pbrMetallicRoughness', {}); p['metallicFactor'] = 0; p['roughnessFactor'] = max(.62, p.get('roughnessFactor', 1)); p.pop('metallicRoughnessTexture', None); b = (p.get('baseColorTexture') or {}).get('index')
            if b is None or m.get('hell'): continue
            i = j['textures'][b]['source']; im = np.asarray(Image.open(io.BytesIO(bilder[i])).convert('RGB')).astype(float) / 255; mi = im.mean(); m['hell'] = 1
            if mi < .3: z = io.BytesIO(); Image.fromarray((255 * im ** max(.62, np.log(.3) / np.log(max(mi, .01)))).round().astype('uint8')).save(z, 'PNG'); bilder[i] = z.getvalue()
            if p.get('baseColorFactor') and max(p['baseColorFactor'][:3]) < 1: p['baseColorFactor'] = [1, 1, 1, 1]
    for t in T:
        n = t['o'] + ' ' + mt[t['m']]['name']
        if 'zulack' in cfg and re.search(cfg['zulack'], n): t['m'] = next(i for i, m in enumerate(mt) if re.search(cfg['lack'], m['name'], re.I)); continue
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


def fugen(T, cfg, j, lack):
    """Fugen, Griffe und Seitenleisten für Vorlagen mit glatter Haut, auf die Oberfläche projiziert (m, Wagenachsen).
    fugen: dict seite=[[(z, y), ...]], rechts=[...], oben=[[(x, z), ...]], hinten=[[(x, y), ...]]; griffe=[(z, y)]; leiste=(z0, z1, y0, y1, Farbe)"""
    if 'fugen' not in cfg: return T
    from mathutils.bvhtree import BVHTree
    mt = j['materials']; F = cfg['fugen']; A = [t for t in T if lack.search(mt[t['m']]['name']) or re.search(F.get('auch', 'x^'), mt[t['m']]['name'])]; P = np.concatenate([t['P'] for t in A]); B = BVHTree.FromPolygons(P.tolist(), np.arange(len(P)).reshape(-1, 3).tolist())
    def stoff(name, c, ro, me=0): mt.append(dict(name=name, pbrMetallicRoughness=dict(baseColorFactor=[*c, 1], metallicFactor=me, roughnessFactor=ro))); return len(mt) - 1
    fuge, griff = stoff('Fuge', (.004, .004, .005), .9), stoff('Griff', (.02, .021, .023), .5); R = list(T)
    def treffer(o, d):
        h, n, _, _ = B.ray_cast(o, d, 6)
        if h is None: return None
        n = np.array(n); return np.array(h), n if n @ np.array(d) < 0 else -n
    strahl = dict(seite=lambda q, s: ((s * 2, q[1], q[0]), (-s, 0, 0)), oben=lambda q, s: ((s * q[0], 3, q[1]), (0, -1, 0)), hinten=lambda q, s: ((s * q[0], q[1], 4), (0, 0, -1)))
    def ab(P3, N3, m): R.append(dict(o='Fuge', m=m, P=np.array(P3), N=np.array(N3), U=np.zeros((len(P3), 2))))
    def band(H, w, m, hub=.0012):
        P3, N3 = [], []
        for (a, na), (b, nb) in zip(H[:-1], H[1:]):
            d = b - a; l = np.linalg.norm(d)
            if l < 1e-5 or l > .2: continue
            qa, qb = [np.cross(n, d / l) * w / 2 for n in (na, nb)]; e = [a - qa + na * hub, a + qa + na * hub, b + qb + nb * hub, b - qb + nb * hub]
            for k in ((0, 2, 1), (0, 3, 2)): P3 += [e[i] for i in k]; N3 += [(na, na, nb, nb)[i] for i in k]
        if P3: ab(P3, N3, m)
    def weg(L, schritt=.02):
        o = [L[0]]
        for a, b in zip(L[:-1], L[1:]): n = max(1, round(np.hypot(b[0] - a[0], b[1] - a[1]) / schritt)); o += [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(1, n + 1)]
        return o
    for art, LL in F.items():
        if art not in ('seite', 'rechts', 'oben', 'hinten'): continue
        for L in LL:
            for s in ((1,) if art == 'rechts' else (-1, 1)):
                f = strahl['seite' if art == 'rechts' else art]; H = [treffer(*f(q, s)) for q in weg(L)]; band([h for h in H if h], F.get('breit', .0055), fuge)
    for z, y in F.get('griffe', []):  # abgerundeter Bügel
        for s in (-1, 1):
            h = treffer(*strahl['seite']((z, y), s))
            if not h: continue
            c, n = h; P3, N3 = [], []; nu, nv = 10, 14; G = lambda a, b: (lambda ca, sa, cb, sb: np.array([np.sign(sa) * abs(sa) ** .4 * .017, np.sign(sb) * abs(sb) ** .5 * abs(ca) ** .5 * .0145, np.sign(cb) * abs(cb) ** .35 * abs(ca) ** .3 * .088]))(np.cos(a), np.sin(a), np.cos(b), np.sin(b))
            g = np.array([[c + n * .012 + G(-np.pi / 2 + np.pi * i / nu, 2 * np.pi * k / nv) for k in range(nv + 1)] for i in range(nu + 1)]); du = np.gradient(g, axis=0); dv = np.gradient(g, axis=1); m = np.cross(du, dv); m /= np.maximum(np.linalg.norm(m, axis=2, keepdims=True), 1e-9); m *= np.sign(((g - g.mean((0, 1))) * m).sum(2, keepdims=True)); 
            for i in range(nu):
                for k in range(nv):
                    for q in (((i, k), (i + 1, k), (i + 1, k + 1)), ((i, k), (i + 1, k + 1), (i, k + 1))): P3 += [g[x] for x in q]; N3 += [m[x] for x in q]
            ab(P3, N3, griff)
    for z0, z1, y0, y1, farbe, *hub in F.get('leisten', []):  # Kunststoffleiste mit umgelegtem Rand
        m = stoff('Leiste', farbe, .55); hub = hub[0] if hub else .007
        for s in (-1, 1):
            nz, ny = max(2, round((z1 - z0) / .03)), 6; g = [[treffer(*strahl['seite']((z0 + (z1 - z0) * i / nz, y0 + (y1 - y0) * k / ny), s)) for k in range(ny + 1)] for i in range(nz + 1)]
            if any(q is None for r in g for q in r): g = [r for r in g if all(r)]
            nz = len(g) - 1; W = lambda i, k: 0 if i in (0, nz) or k in (0, ny) else 1; Q = np.array([[g[i][k][0] + g[i][k][1] * hub * W(i, k) for k in range(ny + 1)] for i in range(nz + 1)]); N_ = np.array([[g[i][k][1] for k in range(ny + 1)] for i in range(nz + 1)])
            for k, y in ((1, .12), (ny - 1, .88)): Q[1:-1, k] = Q[1:-1, k] * .35 + Q[1:-1, 0 if k == 1 else ny] * .65 + N_[1:-1, k] * hub * .65
            P3, N3 = [], []
            for i in range(nz):
                for k in range(ny):
                    for q in (((i, k), (i + 1, k), (i + 1, k + 1)), ((i, k), (i + 1, k + 1), (i, k + 1))): P3 += [Q[x] for x in q]; N3 += [N_[x] for x in q]
            ab(P3, N3, m)
    return R


def glaetten(bpy, cfg, stufen=2):
    """glatt: grobe Blechteile zu runden Flächen verfeinern. Dreiecke zu Vierecken, Knicke über 'knick' Grad bleiben scharf, dann Unterteilung nach Catmull-Clark"""
    import bmesh, math
    for o in list(bpy.data.objects):
        if o.type != 'MESH' or not any(m and re.search(cfg['glatt'], m.name) for m in o.data.materials) or len(o.data.polygons) < 12 or re.search(cfg.get('glattohne', 'x^'), o.name + ' '): continue
        b = bmesh.new(); b.from_mesh(o.data); g = max(o.dimensions) / max(1e-9, max(abs(x) for x in o.matrix_world.to_scale())); bmesh.ops.remove_doubles(b, verts=b.verts, dist=g * 2e-4)
        bmesh.ops.join_triangles(b, faces=b.faces, cmp_seam=False, cmp_sharp=False, cmp_uvs=False, cmp_vcols=False, cmp_materials=True, angle_face_threshold=math.radians(float(os.environ.get('GA', 8))), angle_shape_threshold=math.radians(float(os.environ.get('GB', 40)))); la = b.edges.layers.float.get('crease_edge') or b.edges.layers.float.new('crease_edge')
        for e in b.edges:
            w = e.calc_face_angle(None) if len(e.link_faces) == 2 else None; e[la] = 1.0 if w is None or w > math.radians(cfg.get('knick', 34)) else max(0, (math.degrees(w) - 22) / 14) if w > math.radians(22) else 0
        for f in b.faces: f.smooth = True
        b.to_mesh(o.data); b.free(); m = o.modifiers.new('s', 'SUBSURF'); m.levels = m.render_levels = stufen; m.use_limit_surface = True; m.boundary_smooth = 'ALL'; 
        with bpy.context.temp_override(object=o, active_object=o, selected_objects=[o]):
            bpy.context.view_layer.objects.active = o
            for q in ('s',): bpy.ops.object.modifier_apply(modifier=q)
        o.data.set_sharp_from_angle(angle=math.radians(30))


def schilder(T, cfg, j, bilder):
    """kzn: ((Ort, Rest), Höhe vorn, Höhe hinten): Euro-Kennzeichen 520 x 110 mm vor die Außenfläche setzen (m, Wagenachsen)"""
    if 'kzn' not in cfg: return T
    from mathutils.bvhtree import BVHTree
    mt = j['materials']; P = np.concatenate([t['P'] for t in T]); B = BVHTree.FromPolygons(P.tolist(), np.arange(len(P)).reshape(-1, 3).tolist()); z = io.BytesIO(); kennzeichen(*cfg['kzn'][0]).save(z, 'PNG'); bilder.append(z.getvalue()); j['images'].append({}); j['textures'].append(dict(source=len(bilder) - 1)); mt.append(dict(name='Kennzeichen', pbrMetallicRoughness=dict(baseColorTexture=dict(index=len(j['textures']) - 1), metallicFactor=0, roughnessFactor=.45))); R = list(T)
    for s, y in ((-1, cfg['kzn'][1]), (1, cfg['kzn'][2])):
        if y is None: continue
        # dicht abtasten: Kanten, Griffleisten und Wölbungen zwischen den Punkten stechen sonst durch das Blech. Neigung höchstens 8 Grad, vorn steht das Kennzeichen fast senkrecht
        H = [(dy, B.ray_cast((x, y + dy, s * 6), (0, 0, -s), 12)[0]) for dy in np.linspace(-.057, .057, 13) for x in np.linspace(-.262, .262, 27)]; q = np.array([(dy, h[2] * s) for dy, h in H if h]); g = .05 if s < 0 else .14; oben, unten = q[q[:, 0] > .03, 1].max(), q[q[:, 0] < -.03, 1].max(); k = np.clip((oben - unten) / .09, -g, g); c = (q[:, 1] - k * q[:, 0]).max() + .005
        e = lambda x, v: (x, y + v, s * (c + k * v)); a, b, d, f = e(-.26 * s, -.055), e(.26 * s, -.055), e(.26 * s, .055), e(-.26 * s, .055); n = np.array([0, -k, s]) / np.hypot(1, k); R.append(dict(o='Kennzeichen', m=len(mt) - 1, P=np.array([a, b, d, a, d, f], float), N=np.tile(n, (6, 1)), U=np.array([(0, 0), (1, 0), (1, 1), (0, 0), (1, 1), (0, 1)], float)))
    return R
