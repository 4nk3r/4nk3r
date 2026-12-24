"""Fremde Fahrzeugmodelle (glTF, freie Lizenz) in das Format der Stadt umrechnen.
Aufruf mit dem Python von Blender: python render/fremd.py <Ordner mit GLB> <Projektordner> id [id ...]
Schreibt je Fahrzeug js/f/<id>.js (volle Auflösung mit Texturen, Rädern, Lenkrad, Haube) und js/f/v_<id>.js (Stufen für den Verkehr).
Achsen im Spiel: x rechts, y oben, z nach hinten, Maße in Metern, Ursprung am Boden mitten zwischen den Achsen."""
import sys, os, re, io, json, math, struct, base64
import numpy as np, bpy
from PIL import Image

# datei Name der GLB, L Länge in m, farbe Lackfarbe, lack Muster der Lackstoffe, maske: Lack steckt in einer Textur mit anderen Teilen
AUTOS = {
    'phoenix': dict(datei='phoenix71', L=4.87, farbe='#b8541a'), 'shvan': dict(datei='shvan92', L=5.15, farbe='#2f4a63'), 'sprinter': dict(datei='sprinter06', L=5.91, ende=2.98, farbe='#ffffff', lack='x^', rad='Cylinder'),
    'dafcf': dict(datei='dafcf', L=5.98, B=2.5, farbe='#ffffff', lack='x^'), 'lct': dict(datei='lct95', L=6.6, B=2.2, farbe='#e8e8e4'), 'md': dict(datei='md84', L=7.0, B=2.45, farbe='#3b4a3e'),
    'ace': dict(datei='ace11', L=4.04, farbe='#2c6da8', lack='MODERNHATCH_body', maske=1), 'milano': dict(datei='milano95', L=3.76, farbe='#14555c'), 'frvan': dict(datei='frvan', L=4.3, dreh=1, farbe='#9aa3a8', maske=1, lack='^body$'),
    'riverside': dict(datei='riverside88', L=4.6, farbe='#22364d'), 'doutrive': dict(datei='doutrive78', L=4.5, farbe='#a5231c'), 'saba': dict(datei='saba95', L=4.47, farbe='#d8b400'), 'kiri86': dict(datei='kiri86', L=4.4, farbe='#7e1719'),
    'kiri10': dict(datei='kiri10', L=4.55, farbe='#8b9299'), 'urban': dict(datei='urban10', L=4.32, dreh=1, farbe='#7a4b2a'), 'compact': dict(datei='compact07', L=2.7, farbe='#c9ccd0'), 'conquer': dict(datei='conquer89', L=4.7, farbe='#5b6a3a'),
    'sialia': dict(datei='sialia68', L=4.15, farbe='#a33a24'), 'asti': dict(datei='asti89', L=3.9, farbe='#b51f1c'), 'libeccio': dict(datei='libeccio91', L=4.4, farbe='#3c3f45'), 'exterm': dict(datei='exterm00', L=4.65, dreh=1, farbe='#b3191b'),
    'sigil': dict(datei='sigil07', L=4.75, farbe='#5d6870'), 'negot': dict(datei='negot80', L=5.2, farbe='#24463a'), 'eugene': dict(datei='eugene65', L=4.4, farbe='#a9791c'), 'fairh': dict(datei='fairh80', L=5.2, farbe='#8f9488'),
    'lightb': dict(datei='lightb85', L=4.75, farbe='#8a2d22'), 'lasley': dict(datei='lasley67', L=3.05, farbe='#2e5b3c'), 'bokaroo': dict(datei='bokaroo67', L=4.3, farbe='#66724e'), 'lct07': dict(datei='lct07', L=6.6, B=2.2, farbe='#e4e6e6'),
    'golf2': dict(datei='x_golf2b', L=3.985, dreh=1, farbe='#a51c1c', lack='color.?20', rad='guma', glasvorn='clear'), 'ce124': dict(datei='x_w124a', L=4.655, farbe='#1f2c49'), 'm3': dict(datei='x_e46a', L=4.49, dreh=1, farbe='#c9ccd0', lack='Car_Paint', kreis=[(-1.6, -.4, .37), (1.4, -.4, .37)], keinrad='Car_Paint|Plastic_ext|Glass|Window', gerade=1), 'astra': dict(datei='astragtc', L=4.466, dreh=1, farbe='#e9ebec', lack='bodypaint', weg='22$', rad='Object_(44|46|57|58|60|62)$', reifen='Object_58', max=230000), 'focusst': dict(datei='x_focus', L=4.36, farbe='#1f4e9c', lack='^body1', farben='focus', kreis=[(10.9, .8, .82), (4.1, .8, .82)], keinrad='^body1|bump_plastic'),
    'stadtbus': dict(datei='zivil', dw=-1.1, nur='^citybus', dreh=1, L=10.4, B=2.5, farbe='#ffffff', lack='x^', schief=1, kreis='auto', radius=.5), 'muell': dict(datei='zivil', nur='^garbage', dreh=1, L=8.4, B=2.5, farbe='#ffffff', lack='x^', schief=1, kreis='auto', radius=.5), 'abschlepp': dict(datei='zivil', nur='^towtruck', L=8.0, B=2.4, farbe='#ffffff', lack='x^', schief=1, kreis='auto', radius=.43), 'post': dict(datei='zivil', nur='^postvan', L=5.0, B=1.9, farbe='#ffffff', lack='x^', schief=1, kreis='auto', radius=.33),
    'ducato': dict(datei='x_ducato', L=5.41, B=2.05, farbe='#b9261f'), 'golf4': dict(datei='x_r32', L=4.17, farbe='#1f3f86', lack='^Paint'), 'bus': dict(datei='x_bus', L=11.6, farbe='#ffffff', lack='x^'), 't3': dict(datei='x_t3', L=4.57, farbe='#ffffff', lack='x^', kreis='auto'), 'scania4': dict(datei='x_scania5', L=6.0, dreh=1, B=2.55, farbe='#ffffff', lack='x^', rad='^Ruota'), 'scania': dict(datei='scania', L=7.0, B=2.55, farbe='#8f1d1d', lack='car_paint|steel_painted', rad='kerek', schief=1, dreh=1), 'felicia': dict(datei='x_felicia', L=3.88, dreh=1, farbe='#d9dadb', lack='Metal_White', radstoff='Material.00[12]$'),
    'bmw1': dict(datei='bmw1', L=4.24, dreh=1, farbe='#ffffff', lack='x^'), 'mustang': dict(datei='mustang67', L=4.66, farbe='#ffffff', lack='x^'), 'ambulanz': dict(datei='ambulanz', L=5.6, farbe='#ffffff', lack='x^'), 'vwt3': dict(datei='vwt3', L=4.57, farbe='#c98a16', lack='x^'),
}
# Modelle ohne Stoffwerte: Farbe linear, Metall, Rauheit, Deckkraft nach dem Namen des Stoffs
FARBEN = {'focus': [(r'window|^glass|black_glass', (.03, .04, .04), 0, .05, .4), (r'detail_glass_red|tail_light', (.45, .01, .01), 0, .08, .8), (r'detail_glass|reverse', (.8, .8, .8), 0, .06, .3), (r'tire|rubber|weather', (.012, .012, .013), 0, .85, 1), (r'rim1|metal|LightGray', (.45, .46, .48), .9, .3, 1), (r'chrome|reflector|textured_ref|mirror|emblem', (.7, .71, .73), 1, .12, 1), (r'headliner', (.25, .25, .24), 0, .9, 1), (r'^body1', (1, 1, 1), 0, .4, 1), (r'Color_C', (.35, .02, .02), 0, .5, 1), (r'', (.03, .031, .033), 0, .65, 1)]}
RAD = re.compile(r'wheel|tyre|pneu|jante|kerek|tire(?!d)|felge|reifen', re.I); KEINRAD = re.compile(r'steer|spare|arch|house|volant|wheelwell|chock', re.I); LENK = re.compile(r'steering_?wheel|steerwheel|volant|lenkrad', re.I); HAUBE = re.compile(r'^(hood|bonnet|capot)', re.I)
VORN = re.compile(r'headl|front|grill|hood|bonnet|phare|_f[lr]\b|_f[lr]_|windshield|windscreen(?!rear)|capot|dash|steer', re.I); HINTEN = re.compile(r'tail|rear|trunk|_r[lr]\b|_r[lr]_|stop|brakel|revers|exhaust|cargodoor', re.I)
LOGO = re.compile(r'GENERIC_BADGES|wordmark|_logo|emblem', re.I)
b64 = lambda a: base64.b64encode(a.tobytes() if hasattr(a, 'tobytes') else a).decode()


def glb(pfad):
    d = open(pfad, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + n]); rest = d[20 + n + 8:]; bilder = []
    for im in j.get('images', []): v = j['bufferViews'][im['bufferView']]; o = v.get('byteOffset', 0); bilder.append(rest[o:o + v['byteLength']])
    return j, bilder


def licht(name, mat):
    """1 Rücklicht, 2 Scheinwerfer, 3 Blinker, 4 Rückfahrlicht; nur durchsichtige Teile und solche mit eigenem Leuchtstoff"""
    s = name + ' ' + mat
    if re.search(r'turn|indicator|blink', s, re.I): return 3
    if re.search(r'revers', s, re.I): return 4
    if re.search(r'tail|stop|brakel|red_glass', s, re.I): return 1
    if re.search(r'headl|phare|lampa', s, re.I): return 2
    return 0


def lesen(cfg, ordner):
    """alle Dreiecke in Spielachsen: Listen je Dreiecksecke"""
    pfad = f"{ordner}/{cfg['datei']}.glb"; j, bilder = glb(pfad); bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=pfad); mats = {}
    for i, m in enumerate(j['materials']): mats.setdefault(re.sub(r'\.\d{3}$', '', m['name']), i); mats[m['name']] = i
    for m in j['materials']:  # ältere Ausgabe mit Glanzwerten umrechnen
        sg = m.get('extensions', {}).get('KHR_materials_pbrSpecularGlossiness')
        if sg and not m.get('pbrMetallicRoughness'): m['pbrMetallicRoughness'] = dict(baseColorFactor=sg.get('diffuseFactor', [1, 1, 1, 1]), metallicFactor=0, roughnessFactor=max(.35, 1 - sg.get('glossinessFactor', .5) * .55), **({'baseColorTexture': sg['diffuseTexture']} if 'diffuseTexture' in sg else {}))
    if 'farben' in cfg:
        for m in j['materials']: f, me_, ro, al = next(q[1:] for q in FARBEN[cfg['farben']] if re.search(q[0], m['name'])); m['pbrMetallicRoughness'] = dict(baseColorFactor=[*f, al], metallicFactor=me_, roughnessFactor=ro); m['alphaMode'] = 'BLEND' if al < 1 else 'OPAQUE'
    T = []; MO = [o for o in bpy.data.objects if o.type == 'MESH' and len(o.data.polygons) and re.search(cfg.get('nur', ''), o.name)]; voll = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in MO); quote = cfg.get('max', 130000) / voll
    if quote < .8:
        for o in MO:
            n = len(o.data.polygons)
            if n > 60: w = o.modifiers.new('w', 'WELD'); w.merge_threshold = 1e-4 * max(o.dimensions) / max(1e-9, max(abs(x) for x in o.matrix_world.to_scale())); mo = o.modifiers.new('d', 'DECIMATE'); mo.ratio = min(1, max(quote, 60 / n)); mo.use_collapse_triangulate = True
        dg = bpy.context.evaluated_depsgraph_get(); print('ausgedünnt von', voll, 'auf', f'{quote:.0%}')
    for o in MO:
        me = o.evaluated_get(dg).to_mesh() if quote < .8 else o.data; me.calc_loop_triangles(); W = np.array(o.matrix_world); co = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', co); P = co.reshape(-1, 3) @ W[:3, :3].T + W[:3, 3]; nl = len(me.loops)
        nn = np.empty(nl * 3); me.corner_normals.foreach_get('vector', nn); N = nn.reshape(-1, 3) @ np.linalg.inv(W[:3, :3]); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12); vi = np.empty(nl, int); me.loops.foreach_get('vertex_index', vi); uv = np.zeros((nl, 2))
        if me.uv_layers.active: q = np.empty(nl * 2); me.uv_layers.active.uv.foreach_get('vector', q); uv = np.nan_to_num(q.reshape(-1, 2))
        n = len(me.loop_triangles); tl = np.empty(n * 3, int); me.loop_triangles.foreach_get('loops', tl); tm = np.empty(n, int); me.loop_triangles.foreach_get('material_index', tm); idx = vi[tl].reshape(-1, 3)
        for k in np.unique(tm):
            m = o.data.materials[k] if k < len(o.data.materials) else None; s = tm == k; e = tl.reshape(-1, 3)[s].reshape(-1); T.append(dict(o=o.name, m=mats.get(m.name, mats.get(re.sub(r'\.\d{3}$', '', m.name), 0)) if m else 0, P=P[idx[s].reshape(-1)], N=N[e], U=uv[e]))
    return j, bilder, T


def ausrichten(T, cfg):
    if cfg.get('schief'):  # steht schräg im Raum: kleinstes umschreibendes Rechteck suchen
        A = np.concatenate([t['P'] for t in T])[::7, :2]; wi = lambda g: (np.cos(g), np.sin(g)); fl = [(np.prod(np.ptp(A @ np.array([[c, -s_], [s_, c]]), axis=0)), g) for g in np.radians(np.arange(0, 90, .5)) for c, s_ in [wi(g)]]; c, s_ = wi(min(fl)[1] + np.radians(cfg.get('dw', 0))); D = np.array([[c, -s_, 0], [s_, c, 0], [0, 0, 1]])
        for t in T: t['P'] = t['P'] @ D; t['N'] = t['N'] @ D
    A = np.concatenate([t['P'] for t in T]); lo, hi = np.percentile(A, .02, axis=0), np.percentile(A, 99.98, axis=0); lang = 0 if (hi - lo)[0] > (hi - lo)[1] else 1; mitte = (lo + hi) / 2
    v = [t['P'][:, lang].mean() for t in T if VORN.search(t['o']) and not HINTEN.search(t['o'])]; h = [t['P'][:, lang].mean() for t in T if HINTEN.search(t['o'])]
    s = cfg.get('vorn') or (np.sign(np.mean(v) - np.mean(h)) if v and h else np.sign(np.mean(v) - mitte[lang]) if v else 1); k = cfg['L'] / (hi - lo)[lang]
    # Blender: z oben. vorn liegt bei s * lang. Spiel: z = -s * lang, y = oben, x = rechts von vorn gesehen in Fahrtrichtung
    s = -s if cfg.get('dreh') else s; f = np.zeros(3); f[lang] = s; oben = np.array([0, 0, 1.]); rechts = np.cross(f, oben); M = np.stack([rechts, oben, -f])
    for t in T: t['P'] = ((t['P'] - mitte) @ M.T) * k; t['N'] = t['N'] @ M.T
    q = lambda y, z: ((np.array([mitte[0], y, z] if lang else [y, mitte[1], z]) - mitte) @ M.T) * k
    cfg['_kreis'] = [(*q(y, z)[[2, 1]], r * k) for y, z, r in cfg['kreis']] if isinstance(cfg.get('kreis'), list) else None
    return k


def raeder(T, cfg, mt):
    """Radteile nach Seite und Achse trennen, Achsen von vorn nach hinten"""
    rm = re.compile(cfg['rad'], re.I) if 'rad' in cfg else RAD; KR = cfg.get('_kreis')
    if cfg.get('kreis') == 'auto':  # Räder im Gesamtnetz: Kreise um die tiefsten Stellen
        A = np.concatenate([t['P'] for t in T]); u = A[A[:, 1] < A[:, 1].min() + .04]; zz = np.sort(u[:, 2]); g = np.argmax(np.diff(zz)); KR = [(float(np.mean([zz[0], zz[g]])), 0, 0), (float(np.mean([zz[g + 1], zz[-1]])), 0, 0)]; ra = cfg.get('radius', .325); KR = [(z, A[:, 1].min() + ra, ra * 1.04) for z, _, _ in KR]
    if KR:
        R, rest = [], []; B2 = np.percentile(np.abs(np.concatenate([t['P'] for t in T])[:, 0]), 98); kr = re.compile(cfg.get('keinrad', 'x^'), re.I)
        for t in T:
            c = t['P'].reshape(-1, 3, 3).mean(1); k = np.zeros(len(c), bool)
            if not kr.search(mt[t['m']]['name']):
                for z, y, ra in KR: k |= ((c[:, 2] - z) ** 2 + (c[:, 1] - y) ** 2 < ra * ra) & (np.abs(c[:, 0]) > B2 * .6)
            for w, L in ((k, R), (~k, rest)):
                if w.any(): e = np.repeat(w, 3); L.append(dict(t, P=t['P'][e], N=t['N'][e], U=t['U'][e]))
        T = R + rest
    elif 'radstoff' in cfg: rs = re.compile(cfg['radstoff']); R = [t for t in T if rs.search(mt[t['m']]['name'])]
    else: R = [t for t in T if rm.search(t['o']) and not KEINRAD.search(t['o'])]
    assert R, 'keine Räder gefunden'; Z = np.concatenate([t['P'].reshape(-1, 3, 3).mean(1) for t in R]); z = np.sort(Z[:, 2]); g = np.where(np.diff(z) > .25)[0]; gr = [(z[a], z[b]) for a, b in zip([0, *(g + 1)], [*g, len(z) - 1])]; gr = [q for q in gr if q[1] - q[0] > .3]
    ax = []
    for a, b in gr:
        teil = {-1: [], 1: []}
        for t in R:
            c = t['P'].reshape(-1, 3, 3).mean(1); ok = (c[:, 2] >= a - .01) & (c[:, 2] <= b + .01)
            for s in (-1, 1):
                k = np.repeat(ok & (np.sign(c[:, 0]) == s), 3)
                if k.any(): teil[s].append(dict(t, P=t['P'][k], N=t['N'][k], U=t['U'][k]))
        nur = [t for t in teil[1] if re.search(cfg.get('reifen', r'tire|tyre|pneu|gumm|rubber'), t['o'] + ' ' + mt[t['m']]['name'], re.I)] or teil[1]; V = np.concatenate([t['P'] for t in nur]); lo, hi = V.min(0), V.max(0); ax.append(dict(z=(lo[2] + hi[2]) / 2, r=(hi[1] - lo[1]) / 2, y=(lo[1] + hi[1]) / 2, x=(lo[0] + hi[0]) / 2, teil=teil[1], breit=hi[0] - lo[0]))
    if cfg.get('gerade'): ax[0].update(teil=[dict(t, P=t['P'] + np.array([ax[0]['x'] - ax[1]['x'], 0, ax[0]['z'] - ax[1]['z']])) for t in ax[1]['teil']], breit=ax[1]['breit'])  # vorn eingeschlagen: Hinterrad übernehmen
    ids = {id(t) for t in R}; return ax, [t for t in T if id(t) not in ids]


def indiziert(P, N, U, M=None):
    """doppelte Punkte zusammenlegen; Verweise als Abstand zum höchsten bisherigen, 7 Bit je Byte"""
    K_ = np.concatenate([np.round(P * 2000), np.round(N * 60), np.round(U * 4096), *([np.asarray(M)[:, None]] if M is not None else [])], 1).astype(np.int64); _, erst, inv = np.unique(K_, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1)
    t = inv.reshape(-1, 3); t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]; fl = t.reshape(-1); _, f = np.unique(fl, return_index=True); folge = fl[np.sort(f)]; neu = np.full(len(erst), -1); neu[folge] = np.arange(len(folge)); J = neu[fl]; aus = bytearray(); hoch = 0
    for v in J.tolist():
        d = hoch - v; hoch += d == 0
        while d > 127: aus.append(d & 127 | 128); d >>= 7
        aus.append(d)
    e = erst[folge]; return e, bytes(aus), len(J)


def packen(P, N, U, k, M=None):
    g = np.cross(P[1::3] - P[::3], P[2::3] - P[::3]); f = (g * (N[::3] + N[1::3] + N[2::3])).sum(1) < 0; I = np.arange(len(P)).reshape(-1, 3); I[f] = I[f][:, ::-1]; I = I.reshape(-1); P, N, U = P[I], N[I], U[I]; M = None if M is None else np.asarray(M)[I]
    e, i, a = indiziert(P, N, U, M); q = dict(a=a, p=b64((P[e] / k * 32767).round().astype('<i2')), n=b64((N[e] * 127).round().astype('i1')), u=b64((np.clip(U[e], 0, 1) * 65535).round().astype('<u2')), i=b64(i))
    if M is not None: q['m'] = b64(M[e].astype('u1'))
    return q


def bild(d, gr, art='RGB', q=82):
    im = Image.open(io.BytesIO(d)); im = im.convert(art); m = max(im.size)
    if m > gr: im = im.resize((max(1, round(im.width * gr / m)), max(1, round(im.height * gr / m))), Image.LANCZOS)
    return im


def webp(im, q=82): z = io.BytesIO(); im.save(z, 'WEBP', quality=q, method=6, alpha_quality=90); return b64(z.getvalue())


def lackmaske(im):
    """heller, ungesättigter Lack in einer Mischtextur: Alpha 0 heißt voll einfärben, 255 gar nicht"""
    a = np.asarray(im.convert('RGB')).astype(float); mx, mn = a.max(2), a.min(2); m = np.clip((mx - 95) / 60, 0, 1) * np.clip(1 - (mx - mn) / 40, 0, 1); return Image.fromarray(np.dstack([a.astype('u1'), (255 - m * 254).astype('u1')]), 'RGBA')


def bauen(id_, ordner, ziel):
    cfg = AUTOS[id_]; j, bilder, T = lesen(cfg, ordner); T = [t for t in T if not LOGO.search(j['materials'][t['m']]['name'] + ' ' + t['o']) and not ('weg' in cfg and re.search(cfg['weg'], j['materials'][t['m']]['name']))]; ausrichten(T, cfg); ax, T = raeder(T, cfg, j['materials'])
    boden = min(a['y'] - a['r'] for a in ax); hinten = np.mean([a['z'] for a in ax[1:]]); z0 = (ax[0]['z'] + hinten) / 2; ver = np.array([0, boden, z0])
    for t in T: t['P'] = t['P'] - ver
    for a in ax: a['z'] -= z0; a['y'] -= boden
    lp = re.compile(cfg.get('lack', r'^(body|bodycolor|carpaint|.*_body|bodypaint|paint)$'), re.I); mt = j['materials']; tex = []; texi = {}
    def bildnr(i, gr, art, q):
        if i is None: return None
        s = j['textures'][i]['source'] if 'source' in j['textures'][i] else None
        if s is None: return None
        if (s, art) not in texi:
            im = bild(bilder[s], gr, 'RGB'); im = lackmaske(im) if art == 'maske' else im; texi[(s, art)] = len(tex); tex.append(webp(im, q))
        return texi[(s, art)]
    alle = np.concatenate([t['P'] for t in T]); k = float(np.abs(alle).max()) * 1.001; S = []; Sk = {}; G = {}
    def stoff(m, li, rad=0):
        if (m, li, rad) in Sk: return Sk[(m, li, rad)]
        d = mt[m]; p = d.get('pbrMetallicRoughness', {}); c = p.get('baseColorFactor', [1, 1, 1, 1]); glas = d.get('alphaMode') == 'BLEND'; tr = lambda q: (q or {}).get('index'); bt = tr(p.get('baseColorTexture')); lack = 1 if lp.search(d['name']) and not glas and not rad else 0; mas = lack and cfg.get('maske') and bt is not None
        q = dict(c=[round(x, 3) for x in c], me=round(p.get('metallicFactor', 1), 3), ro=round(p.get('roughnessFactor', 1), 3)); a = bildnr(bt, 1024, 'maske' if mas else 'RGB', 80); o = bildnr(tr(p.get('metallicRoughnessTexture')), 512, 'RGB', 78); n = bildnr(tr(d.get('normalTexture')), 512, 'RGB', 82)
        for n_, w in (('t', a), ('o', o), ('n', n)):
            if w is not None: q[n_] = w
        if lack: q['l'] = 2 if mas else 1
        if glas: q['g'] = 1
        if li: q['li'] = li
        Sk[(m, li, rad)] = len(S); S.append(q); return Sk[(m, li, rad)]
    def sammeln(L, rolle):
        for t in L: li = 2 if 'glasvorn' in cfg and re.search(cfg['glasvorn'], mt[t['m']]['name']) and t['P'][:, 2].mean() < -cfg['L'] * .36 and np.ptp(t['P'][:, 0]) < .5 else licht(t['o'], mt[t['m']]['name']) if mt[t['m']].get('alphaMode') == 'BLEND' or re.search('phare|headl|light', mt[t['m']]['name'], re.I) else 0; G.setdefault((rolle, stoff(t['m'], li, int(rolle[0] == 'r'))), []).append(t)
    lr = [t for t in T if LENK.search(t['o'])]; ha = [t for t in T if HAUBE.search(t['o'])]; rest = [t for t in T if not any(t is x for x in lr + ha)]; info = {}
    if lr:
        V = np.concatenate([t['P'] for t in lr]); mi = (V.min(0) + V.max(0)) / 2; ac = np.linalg.svd(V - V.mean(0), full_matrices=False)[2][2]; ac = ac if ac[2] > 0 else -ac; H = alle[:, 1].max(); auge = [mi[0], min(H - .13, mi[1] + .33), mi[2] + .5]; info['cab'] = dict(a=[round(float(x), 3) for x in auge], l=[round(float(x), 4) for x in mi], ln=[round(float(x), 4) for x in ac])
        for t in lr: t['P'] = t['P'] - mi
    if ha:
        V = np.concatenate([t['P'] for t in ha]); info['h'] = [0, round(float(np.percentile(V[:, 1], 97)), 3), round(float(V[:, 2].max()), 3)]; pv = np.array(info['h'])
        for t in ha: t['P'] = t['P'] - pv
    sammeln(rest, 'k'); sammeln(lr, 's'); sammeln(ha, 'h'); arten = []
    for i, a in enumerate(ax):  # gleiche Räder nur einmal ablegen
        for t in a['teil']: t['P'] = (t['P'] - np.array([a['x'], a['y'] + boden, a['z'] + z0]))
        n = sum(len(t['P']) for t in a['teil']); w = next((q for q, (m, b) in enumerate(arten) if m == n and abs(b - a['breit']) < .03), None)
        if w is None: w = len(arten); arten.append((n, a['breit'])); sammeln(a['teil'], f'r{w}')
        a['w'] = w
    teile = []
    for (rolle, s), L in G.items():
        P, N, U = (np.concatenate([t[x] for t in L]) for x in 'PNU'); tx = any(x in S[s] for x in 'ton'); U = np.stack([U[:, 0], 1 - U[:, 1]], 1)
        if tx:  # Kacheln außerhalb 0 bis 1 je Dreieck zurückholen
            D = U.reshape(-1, 3, 2); D = D - np.floor(D.mean(1, keepdims=True) + 1e-6); U = D.reshape(-1, 2)
        else: U = np.zeros_like(U)
        teile.append(dict(r=rolle, s=s, **packen(P, N, U, k)))
    lo, hi = alle.min(0), alle.max(0); hi[2] = cfg.get('ende', hi[2])  # ende: verirrte Punkte hinter dem Heck zählen nicht zur Länge
    r = float(np.mean([a['r'] for a in ax])); q = dict(L=round(float(hi[2] - lo[2]), 3), B=cfg.get('B') or round(float(np.percentile(np.abs(alle[:, 0]), 98.5) * 2), 3), H=round(float(np.percentile(alle[:, 1], 99.7)), 3), wb=round(float(hinten - (ax[0]['z'] + z0)), 3), r=round(r, 3), tr=round(float(ax[0]['x']), 3), vo=round(float(-lo[2]), 3), col=cfg['farbe'], ax=[[round(float(a['z']), 3), round(float(a['x']), 3), a['w'], round(float(a['r']), 3)] for a in ax])
    ex = j['asset'].get('extras', {}); q['von'] = [re.sub(r' \(http.*', '', ex.get('author', '')), re.sub(r' \(http.*', '', ex.get('license', '')), ex.get('title', ''), ex.get('source', '')]
    os.makedirs(ziel + '/js/f', exist_ok=True); hd = dict(k=round(k, 5), q=q, s=S, t=tex, p=teile, **info); open(f'{ziel}/js/f/{id_}.js', 'w').write(f'/* erzeugt von render/fremd.py aus "{q["von"][2]}" von {q["von"][0]}, {q["von"][1]} */\n(globalThis.KFZ.FREMD = globalThis.KFZ.FREMD || {{}}).{id_} = ' + json.dumps(hd, separators=(',', ':')) + ';\n')
    n = sum(p['a'] for p in teile) // 3; stufen(id_, ziel, j, bilder, T, ax, lp, cfg, q); print(id_, 'Achsen', len(ax), 'r', q['r'], 'L', q['L'], 'B', q['B'], 'H', q['H'], 'wb', q['wb'], 'Dreiecke', n, 'Stoffe', len(S), 'Teile', len(teile), 'cab' in info and 'Innenraum' or '', 'h' in info and 'Haube' or '', os.path.getsize(f'{ziel}/js/f/{id_}.js') // 1000, 'kB', os.path.getsize(f'{ziel}/js/f/v_{id_}.js') // 1000, 'kB', flush=True)


def stufen(id_, ziel, j, bilder, T, ax, lp, cfg, q):
    """Verkehr: ein Netz mit gemeinsamer Bildtafel (nah), eines nur mit Punktfarben (fern), dazu das Rad"""
    mt = j['materials']; TA = 1024; tafel = Image.new('RGBA', (TA, TA), (40, 40, 42, 255)); rm = []; nutz = {}
    for t in [*T, *[x for a in ax for x in a['teil']]]: nutz[t['m']] = nutz.get(t['m'], 0) + len(t['P'])
    bt = lambda m: (mt[m].get('pbrMetallicRoughness', {}).get('baseColorTexture') or {}).get('index'); mit = sorted([m for m in nutz if bt(m) is not None and 'source' in j['textures'][bt(m)]], key=lambda m: -nutz[m]); platz = {}; zellen = [(x * 512, y * 512, 512) for y in (0, 1) for x in (0, 1)][:3] + [(512 + x * 128, 512 + y * 128, 128) for y in range(3) for x in range(4)]
    for m in mit:
        if not zellen: break
        x, y, g = zellen.pop(0); c = mt[m]['pbrMetallicRoughness'].get('baseColorFactor', [1, 1, 1, 1]); im = Image.open(io.BytesIO(bilder[j['textures'][bt(m)]['source']])).convert('RGB').resize((g, g), Image.LANCZOS); im = lackmaske(im) if lp.search(mt[m]['name']) and cfg.get('maske') else im.convert('RGBA'); a = np.asarray(im).astype(float).copy(); a[:, :, :3] *= np.array(c[:3]) ** (1 / 2.2); tafel.paste(Image.fromarray(a.astype('u1'), 'RGBA'), (x, y)); platz[m] = (x, y, g)
    farbe = {}  # Stoffe ohne Bild: Farbfeld in der letzten Zeile
    for i, m in enumerate([m for m in nutz if m not in platz]):
        d = mt[m]; c = d.get('pbrMetallicRoughness', {}).get('baseColorFactor', [1, 1, 1, 1]); l = lp.search(d['name']) and d.get('alphaMode') != 'BLEND'; f = (255, 255, 255, 1) if l else (*[int(255 * min(1, x) ** (1 / 2.2)) for x in c[:3]], 255); x, y = 512 + (i % 32) * 16, 960 + (i // 32) * 16; tafel.paste(f, (x, y, x + 16, y + 16)); farbe[m] = ((x + 8) / TA, (y + 8) / TA)
    pal, pk = [], {}
    def mat(t):
        d = mt[t['m']]; p = d.get('pbrMetallicRoughness', {}); gl = d.get('alphaMode') == 'BLEND'; li = licht(t['o'], d['name']) if gl or re.search('phare|headl|light', d['name'], re.I) else 0; l = bool(lp.search(d['name'])) and not gl; e = ([14, 18, 20] if gl and not li else [255, 255, 255]) + [8 if gl else int(255 * (p.get('roughnessFactor', .6) if 'metallicRoughnessTexture' not in p else .6)), int(255 * (min(.6, p.get('metallicFactor', 0)) if 'metallicRoughnessTexture' not in p else .1)), 255 if l else 0, 255 if l or gl else 0, li, 255]; s = tuple(e)
        if s not in pk: pk[s] = len(pal); pal.append(e)
        return pk[s]
    def netz(L):
        P, N, U, M = [], [], [], []
        for t in L:
            m = t['m']; u = np.stack([t['U'][:, 0], 1 - t['U'][:, 1]], 1)
            if m in platz: D = u.reshape(-1, 3, 2); D = np.clip(D - np.floor(D.mean(1, keepdims=True) + 1e-6), .004, .996).reshape(-1, 2); x, y, g = platz[m]; u = (D * g + np.array([x, y])) / TA
            else: u = np.tile(farbe[m], (len(u), 1))
            P.append(t['P']); N.append(t['N']); U.append(u); M.append(np.full(len(u), mat(t)))
        return [np.concatenate(x) for x in (P, N, U, M)]
    def duenn(L, ziel_):
        """Dreieckszahl mit Blender senken, Bildlage und Stoff bleiben erhalten"""
        P, N, U, M = L; n = len(P) // 3
        if n <= ziel_: return L
        _, e, inv = np.unique(np.round(P * 1000).astype(np.int64), axis=0, return_index=True, return_inverse=True); f = inv.reshape(-1, 3); ok = (f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2]); f = f[ok]; k3 = np.repeat(ok, 3); me = bpy.data.meshes.new('d'); me.from_pydata(P[e].tolist(), [], f.tolist()); uv = me.uv_layers.new(); uv.uv.foreach_set('vector', U[k3].reshape(-1)); at = me.attributes.new('m', 'INT', 'FACE'); at.data.foreach_set('value', M[k3][::3].astype('i4')); o = bpy.data.objects.new('d', me); bpy.context.scene.collection.objects.link(o); mo = o.modifiers.new('d', 'DECIMATE'); mo.ratio = ziel_ / len(f); mo.delimit = {'UV'}
        d = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); d.calc_loop_triangles(); nt = len(d.loop_triangles); tv = np.empty(nt * 3, int); d.loop_triangles.foreach_get('vertices', tv); tl = np.empty(nt * 3, int); d.loop_triangles.foreach_get('loops', tl); tp = np.empty(nt, int); d.loop_triangles.foreach_get('polygon_index', tp); c = np.empty(len(d.vertices) * 3); d.vertices.foreach_get('co', c); c = c.reshape(-1, 3); u2 = np.empty(len(d.loops) * 2); d.uv_layers[0].uv.foreach_get('vector', u2); mm = np.empty(len(d.polygons), 'i4'); d.attributes['m'].data.foreach_get('value', mm)
        P2 = c[tv]; g = np.cross(P2[1::3] - P2[::3], P2[2::3] - P2[::3]); fl = np.linalg.norm(g, axis=1, keepdims=True); g = g / np.maximum(fl, 1e-12); s = np.zeros_like(c); np.add.at(s, tv, np.repeat(g * fl, 3, 0)); s /= np.maximum(np.linalg.norm(s, axis=1, keepdims=True), 1e-12); g3 = np.repeat(g, 3, 0); sn = s[tv]; N2 = np.where((sn * g3).sum(1, keepdims=True) > .75, sn, g3); return [P2, N2, u2.reshape(-1, 2)[tl], np.repeat(mm[tp], 3)]
    gross = lambda t: np.linalg.norm(np.ptp(t['P'], axis=0)) > .12; aussen = [t for t in T if (re.search(r'hood|bonnet|haube|capot', t['o'], re.I) or not re.search(r'engine|suspension|_inner|doorcard|seat|dash|gearkn|exhaust_in|steer|transfer', t['o'], re.I)) and gross(t)]; nah = duenn(netz(aussen), 9000); K_ = float(max(np.abs(nah[0]).max(), 1e-3)) * 1.001; fern = duenn(netz([t for t in aussen if np.linalg.norm(np.ptp(t['P'], axis=0)) > .35]), 1400); im = np.asarray(tafel); u = fern[2]; c = im[(u[:, 1] * TA).astype(int).clip(0, TA - 1), (u[:, 0] * TA).astype(int).clip(0, TA - 1)]
    fp, fk, fm = [], {}, []  # Punktfarben für die ferne Stufe
    for i in range(0, len(u), 3):
        a = c[i:i + 3].mean(0); p = pal[int(fern[3][i])]; l = 255 if p[5] and a[3] < 128 else 0; e = tuple([int(x // 16 * 16 + 8) if p[0] == 255 else y for x, y in zip(a[:3], p[:3])] + p[3:5] + [l] + p[6:])
        if e not in fk:
            if len(fp) >= 250: e = min(fk, key=lambda w: sum((x - y) ** 2 for x, y in zip(w[:3], e[:3])))
            else: fk[e] = len(fp); fp.append(list(e))
        fm += [fk[e]] * 3
    rad = [duenn(netz(next(a for a in ax if a['w'] == w)['teil']), 700) for w in sorted({a['w'] for a in ax})]; kr = 1.0; z = dict(k=round(K_, 5), q=q, c=pal, t=webp(tafel, 80), n=packen(*nah[:3], K_, nah[3]), f=dict(packen(*fern[:3], K_, np.array(fm)), c=fp), r=[packen(*r[:3], kr, r[3]) for r in rad]); del z['f']['u']
    open(f'{ziel}/js/f/v_{id_}.js', 'w').write(f'/* erzeugt von render/fremd.py: Verkehrsstufen zu {id_} */\n(globalThis.KFZ.FREMDV = globalThis.KFZ.FREMDV || {{}}).{id_} = ' + json.dumps(z, separators=(',', ':')) + ';\n')


if __name__ == '__main__':
    for i in sys.argv[3:]: bauen(i, sys.argv[1], sys.argv[2])
