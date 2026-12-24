"""Verkehrsstufen ohne Löcher neu bilden.
Das Ausdünnen in fremd.py reißt bei Modellen aus vielen losen Teilen Lücken. Hier werden Punkte in Zellen zusammengefasst: das bleibt immer geschlossen.
Aufruf: python3 render/verkehr_neu.py <id> [voll|rad]
  ohne Zusatz: ferne Stufe aus der nahen Stufe, mit voll: beide Stufen aus dem vollen Modell (ohne Bildtafel, nur Punktfarben)
  mit rad: Räder aus dem vollen Modell
"""
import base64, io, json, re, sys
import numpy as np
from PIL import Image

J = __file__.rsplit('/', 2)[0] + '/js/f/'
b64 = lambda a: base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
dec = lambda s, t: np.frombuffer(base64.b64decode(s), t)


def lies(datei):
    s = open(J + datei).read(); a = s.index('*/') + 3; b = s.rindex('= {', 0, 400) + 2
    return s[:a], s[a:b], json.loads(s[b:].strip().rstrip(';'))


def index(q):
    b = dec(q['i'], 'u1'); o = np.empty(q['a'], 'i8'); h = j = 0
    for i in range(q['a']):
        d = s = 0
        while True:
            x = int(b[j]); j += 1; d |= (x & 127) << s; s += 7
            if x < 128: break
        o[i] = h - d
        if not d: h += 1
    return o


def packen(P, N, M, k):
    """Punkte je Ecke -> Netz mit gemeinsamen Punkten in der Reihenfolge der ersten Benutzung"""
    p = np.clip(np.round(P / k * 32767), -32767, 32767).astype('i2'); n = np.round(N * 127).astype('i1'); S = {}; I = []; e = []
    for i in range(len(p)):
        s = (*p[i].tolist(), *n[i].tolist(), int(M[i]))
        if s not in S: S[s] = len(S); e.append(i)
        I.append(S[s])
    out = bytearray(); h = 0
    for x in I:
        d = h - x
        if not d: h += 1
        while True:
            b = d & 127; d >>= 7
            out.append(b | 128 if d else b)
            if not d: break
    e = np.array(e); return dict(p=b64(p[e]), n=b64(n[e]), m=b64(np.asarray(M)[e].astype('u1')), i=base64.b64encode(bytes(out)).decode(), a=len(I))


def bild(s): return np.asarray(Image.open(io.BytesIO(base64.b64decode(s))).convert('RGBA')).astype(float)


def zellen(P, N, F, g):
    """P Ecken (3 je Dreieck), N Normalen, F Stoff je Dreieck. Liefert Ecken, Normalen, Stoff nach dem Zusammenfassen"""
    key = np.round(P / g).astype('i8'); u, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.reshape(-1); nz = np.zeros((len(u), 3)); c = np.zeros(len(u)); fl = np.linalg.norm(np.cross(P[1::3] - P[::3], P[2::3] - P[::3]), axis=1) / 2; w = np.repeat(np.maximum(fl, 1e-9), 3)
    np.add.at(nz, inv, P * w[:, None]); np.add.at(c, inv, w); V = nz / c[:, None]; nn = np.zeros((len(u), 3)); np.add.at(nn, inv, N * w[:, None])
    T = inv.reshape(-1, 3); ok = (T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2]); T, F2, fl2, idx = T[ok], F[ok], fl[ok], np.nonzero(ok)[0]
    o = np.argsort(-fl2, kind='stable'); _, erst = np.unique(np.sort(T[o], axis=1), axis=0, return_index=True); w2 = o[erst]; T, F2 = T[w2], F2[w2]; quelle = N.reshape(-1, 3, 3).mean(1)[idx[w2]]
    a, b, d = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]; gn = np.cross(b - a, d - a); l = np.linalg.norm(gn, axis=1, keepdims=True); gn /= np.maximum(l, 1e-12); um = (gn * quelle).sum(1) < 0; T[um] = T[um][:, ::-1]; gn[um] *= -1
    vn = nn / np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9); g3 = np.repeat(gn, 3, 0); sn = vn[T.reshape(-1)]; n = np.where((sn * g3).sum(1, keepdims=True) > .6, sn, g3); return V[T.reshape(-1)], n, F2


def palette(e):
    """höchstens 250 Stoffe, Farben auf Stufen gerundet"""
    S, pal, m = {}, [], []
    for x in e:
        t = (*[int(min(248, c // 16 * 16 + 8)) for c in x[:3]], *[int(v) for v in x[3:]])
        if t not in S:
            if len(pal) >= 250: t = min(S, key=lambda w: sum((a - b) ** 2 for a, b in zip(w, t)))
            else: S[t] = len(pal); pal.append(list(t))
        m.append(S[t])
    return pal, np.array(m)


def sichtbar(P, px=300, aussen=False):
    """Dreiecke, die aus wenigstens einer von 18 Richtungen zu sehen sind. Innenflächen dicht unter dem Lack würden nach dem Zusammenfassen durchscheinen"""
    T = P.reshape(-1, 3, 3); n = np.zeros(len(T), int); R = [(a, h) for h in (.12, .55) for a in np.arange(0, 6.28, .785)] + [(0, 1.45), (1.57, 1.5)]
    if aussen: R = [(0, 0), (.5, .1), (-.5, .1), (0, .5), (1.05, .1), (-1.05, .1), (0, -.4)]  # Rad: Außenseite zeigt nach +x
    for a, h in R:
        d = np.array([np.cos(a) * np.cos(h), np.sin(h), np.sin(a) * np.cos(h)]); x = np.cross([0, 1, 0], d); x /= np.linalg.norm(x); y = np.cross(d, x); X, Y, Z = T @ x, T @ y, T @ d; s = px / max(np.ptp(X), np.ptp(Y)); X = (X - X.min()) * s; Y = (Y - Y.min()) * s; w = int(X.max()) + 2; hh = int(Y.max()) + 2; tief = np.full((hh, w), -1e9); wer = np.full((hh, w), -1)
        for i in range(len(T)):
            xa, xb, xc = X[i]; ya, yb, yc = Y[i]; det = (xb - xa) * (yc - ya) - (xc - xa) * (yb - ya)
            if abs(det) < 1e-6: continue
            x0, x1, y0, y1 = int(min(xa, xb, xc)), int(max(xa, xb, xc)) + 1, int(min(ya, yb, yc)), int(max(ya, yb, yc)) + 1; gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); v = ((gx - xa) * (yc - ya) - (xc - xa) * (gy - ya)) / det; u = ((xb - xa) * (gy - ya) - (gx - xa) * (yb - ya)) / det; m = (v >= -.02) & (u >= -.02) & (u + v <= 1.02)
            if not m.any(): continue
            z = Z[i, 0] + v * (Z[i, 1] - Z[i, 0]) + u * (Z[i, 2] - Z[i, 0]); t = tief[y0:y1 + 1, x0:x1 + 1]; mm = m[:t.shape[0], :t.shape[1]] & (z[:t.shape[0], :t.shape[1]] > t); t[mm] = z[:t.shape[0], :t.shape[1]][mm]; wer[y0:y1 + 1, x0:x1 + 1][mm] = i
        k, c = np.unique(wer[wer >= 0], return_counts=True); n[k] += c
    return n > (0 if aussen else 3)


def ziel(P, N, F, grenze, g):
    """Zellgröße erhöhen, bis die Dreieckszahl passt"""
    while True:
        r = zellen(P, N, F, g)
        if len(r[2]) <= grenze: return r, g
        g *= 1.12


def nah_lesen(v):
    q = v['n']; I = index(q); p = dec(q['p'], 'i2').reshape(-1, 3) / 32767 * v['k']; n = dec(q['n'], 'i1').reshape(-1, 3) / 127; m = dec(q['m'], 'u1'); u = dec(q['u'], 'u2').reshape(-1, 2) / 65535; t = bild(v['t']); h, w = t.shape[:2]; um = u[I].reshape(-1, 3, 2).mean(1); c = t[(um[:, 1] * h).astype(int).clip(0, h - 1), (um[:, 0] * w).astype(int).clip(0, w - 1)]; F = []
    for i, k in enumerate(m[I[::3]]):
        x = v['c'][k]; lack = x[5] and c[i][3] < 128; F.append([*(c[i][:3] if x[0] == 255 else x[:3]), x[3], x[4], 255 if lack else 0, *x[6:]])
    return p[I], n[I], np.array(F)


def voll_lesen(d, q, teil=None):
    """teil: Name eines Rades (r0, r1) statt der Karosserie"""
    B = [bild(t) for t in d['t']]; P, N, F = [], [], []; hb = np.array(d.get('h') or [0, 0, 0])
    for t in d['p']:
        if t['r'] != teil if teil else t['r'] not in 'kh': continue
        s = d['s'][t['s']]; I = index(t); p = dec(t['p'], 'i2').reshape(-1, 3) / 32767 * d['k'] + (hb if t['r'] == 'h' else 0); n = dec(t['n'], 'i1').reshape(-1, 3) / 127; T = p[I].reshape(-1, 3, 3).mean(1); a = np.abs(T[:, 0]); innen = (T[:, 1] > .35) & (T[:, 1] < q['H'] - .1) & (a < q['B'] * .4) & (T[:, 2] > -q['vo'] + .35) & (T[:, 2] < q['L'] - q['vo'] - .35)
        if teil or s.get('g') and not s.get('li'): innen[:] = False
        c = np.tile(np.array([min(1, x) ** (1 / 2.2) * 255 for x in s['c'][:3]]), (len(T), 1))
        if s.get('t') is not None and 'u' in t: b = B[s['t']]; h, w = b.shape[:2]; u = (dec(t['u'], 'u2').reshape(-1, 2) / 65535)[I].reshape(-1, 3, 2).mean(1); c = c * b[(u[:, 1] * h).astype(int).clip(0, h - 1), (u[:, 0] * w).astype(int).clip(0, w - 1)][:, :3] / 255
        gl = s.get('g') and not s.get('li'); e = [8 if gl else int(255 * max(.05, s['ro'] if s.get('o') is None else .55)), 0 if gl else int(255 * min(.6, s['me'] if s.get('o') is None else .1)), 0, 255 if gl or s.get('l') else 0, s.get('li') or 0, 255]; ok = ~innen; c = np.where(np.array([gl]), np.array([[14, 18, 20]]), c); P.append(p[I].reshape(-1, 3, 3)[ok].reshape(-1, 3)); N.append(n[I].reshape(-1, 3, 3)[ok].reshape(-1, 3)); F.append(np.concatenate([c[ok], np.tile(e, (ok.sum(), 1))], 1))
    return np.concatenate(P), np.concatenate(N), np.concatenate(F)


def main():
    id_ = sys.argv[1]; kopf, zuw, v = lies(f'v_{id_}.js')
    if 'rad' in sys.argv:
        _, _, d = lies(f'{id_}.js'); v['r'] = []
        for w in sorted({t['r'] for t in d['p'] if re.fullmatch(r'r\d', t['r'])}):
            P, N, F = voll_lesen(d, v['q'], w); s = sichtbar(P, 480, True); e = np.repeat(s, 3); (p, n, f), g = ziel(P[e], N[e], F[s], 2600, .008); pal, m = palette(f); v['r'].append(dict(packen(p, n, np.repeat(m, 3), 1.0), c=pal)); print(id_, w, len(P) // 3, '->', len(f), 'Dreiecke, Zelle', round(g, 3))
        return open(J + f'v_{id_}.js', 'w').write(kopf + zuw + json.dumps(v, separators=(',', ':')) + ';\n')
    if 'voll' in sys.argv:
        _, _, d = lies(f'{id_}.js'); P, N, F = voll_lesen(d, v['q']); (p, n, f), g1 = ziel(P, N, F, 11000, .02); pal, m = palette(f); v['n'] = dict(packen(p, n, np.repeat(m, 3), v['k']), c=pal); print(id_, 'nah', len(f), 'Dreiecke, Zelle', round(g1, 3))
    else: P, N, F = nah_lesen(v)
    if 'voll' in sys.argv: P, N, F = p, n, f
    s = sichtbar(P); e = np.repeat(s, 3); print(id_, 'sichtbar', s.sum(), 'von', len(s)); (p, n, f), g2 = ziel(P[e], N[e], F[s], 2600, .05); pal, m = palette(f); v['f'] = dict(packen(p, n, np.repeat(m, 3), v['k']), c=pal); print(id_, 'fern', len(f), 'Dreiecke, Zelle', round(g2, 3), 'Farben', len(pal))
    open(J + f'v_{id_}.js', 'w').write(kopf + zuw + json.dumps(v, separators=(',', ':')) + ';\n')


main()
