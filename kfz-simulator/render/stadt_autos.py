"""Fahrzeuge für die 3D-Stadt: grobes Netz mit gebackener Zeichnung. Aufruf: stadt_autos.py <projekt>
Schreibt js/modelle.js (Netze, Base64) und img/c/<id>.webp, <id>_r.webp (Rauheit, Metall), felgen.webp. Achsen: x rechts, y oben, z hinten, Meter."""
import sys, os, json, base64, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, body
from lib import *
from PIL import Image, ImageDraw
ROOT = sys.argv[1]; A = 1024; R_S, R_T, R_F, R_B = (0, 0, 1024, 416), (0, 416, 1024, 340), (0, 756, 512, 268), (512, 756, 512, 268); os.makedirs(ROOT + '/img/c', exist_ok=True); OUT = {}
def rear(n, c):
    h = c['col'].lstrip('#'); paint = tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)); W, belt, top = body.geo(c); B = c['B'] / 2; e = c['era']; t = body.Tex(20, 12, -10, 1, paint); BK, bkr = body.BK, body.bkr; zb = belt(c['rw'][1]) - .15; old = e in (80, 90); red, amb, wh = (150, 12, 10), (200, 96, 14), (205, 210, 214); gl = (14, 0, 132)
    t.poly([(-10, 1), (10, 1), (10, 3.0), (-10, 3.0)], BK, bkr)
    if n == 'golf2': t.poly([(-10, 3), (10, 3), (10, 5.8), (-10, 5.8)], BK, bkr)
    elif n == 'w124': t.poly([(-10, 3), (10, 3), (10, 5.4), (-10, 5.4)], (38, 42, 50), (120, 30, 128)); t.line([(-B, 5.45), (B, 5.45)], .1, body.CR, body.crr)
    else: t.line([(-B, 5.7), (B, 5.7)], .06)
    for s in (-1, 1):
        if old: z0 = zb - 2.3; w = 2.5 if n != 'w124' else 3.4; x = s * (B - .25) - (w if s > 0 else 0); t.rr(x, z0, w, 2.1, .12, red, gl, (14, 14, 16)); t.rr(x + .1, z0 + 1.25, w - .2, .7, .06, amb, gl); t.rr(x + (.15 if s > 0 else w * .55), z0 + .12, w * .4, .5, .05, wh, gl)
        else: t.poly([(s * (B + .2), zb - 2.1), (s * (B + .2), zb - .1), (s * (B - 3.6), zb - .55), (s * (B - 3.3), zb - 1.6)], red, gl, (16, 12, 12), .08); t.poly([(s * (B - .2), zb - 1.35), (s * (B - .2), zb - .85), (s * (B - 3.2), zb - 1.0), (s * (B - 3.1), zb - 1.3)], (226, 40, 30), gl); t.rr(s * (B - 2.9) - .5, zb - 1.55, 1, .22, .05, wh, gl)
    z = 6.3 if c['st'] in ('hatch', 'wagon') and not old else 4.1 if n in ('golf2',) else 6.2; t.rr(-2.6, z, 5.2, 1.1, .08, (236, 236, 230), (90, 0, 150), (15, 15, 15)); t.rr(-2.55, z + .05, .42, 1, .03, (20, 60, 150), (90, 0, 150)); t.ell(0, zb - .8, .42, .42, body.CR, body.crr); t.line([(-B + 1.2, zb - .02), (B - 1.2, zb - .02)], .05)
    [t.rr(s * 5.2 - .7, 1.7, 1.4, .5, .2, (150, 154, 158), body.crr) for s in ((-1, 1) if e >= 10 else (-1,))]; t.save(n + '_b')
def pack(n):
    for suf in ('_c.png', '_r.png'):
        im = Image.new('RGB', (A, A))
        for q, r in (('s', R_S), ('t', R_T), ('f', R_F), ('b', R_B)): im.paste(Image.open(body.T + n + '_' + q + suf).convert('RGB').resize(r[2:], Image.LANCZOS), r[:2])
        ImageDraw.Draw(im).rectangle((1016, 0, 1023, 7), fill=(12, 12, 13) if suf == '_c.png' else (200, 0, 128))
        if suf == '_c.png': im.save(f'{ROOT}/img/c/{n}.webp', quality=80, method=6)
        else: r, g, b = im.split(); Image.merge('RGB', (Image.new('L', im.size, 255), r, g)).resize((512, 512), Image.LANCZOS).save(f'{ROOT}/img/c/{n}_r.webp', quality=70, method=6)
def mesh(n, fein=True):
    body.NET[:] = [44, 16] if fein else [20, 8]; body.CAP[0] = 5 if fein else 2; reset(); c = body.C[n]; (body.draw(n, c), rear(n, c), pack(n)) if fein else None; L = c['L']; o = body.shell(c, 'blk'); m2 = mat('innen', '#000000'); o.data.materials.append(m2)
    for md in o.modifiers:
        if md.type == 'BOOLEAN': md.object.data.materials.clear(); md.object.data.materials.append(m2); md.material_mode = 'TRANSFER' if hasattr(md, 'material_mode') else None
    if not fein: [o.modifiers.remove(m) for m in list(o.modifiers) if m.type == 'BOOLEAN']
    W, belt, top = body.geo(c); xm = c['ws'][0] + 2.3; B = c['B'] / 2; mid = c['fo'] + c['wb'] / 2; P, N, U, I = [], [], [], []; bpy.context.view_layer.update(); ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = ev.to_mesh(); me.calc_loop_triangles(); nm = [cn.vector for cn in me.corner_normals]; key = {}
    def uv(p, g):
        x, y, z = p; ax, ay, az = map(abs, g)
        if ay > .6: r, u, v = R_S, (x + 1) / (L + 2), z / 17
        elif ax > az * 1.15: (r, u, v) = (R_F, .5 - y / 20, (z - 1) / 12) if g[0] < 0 else (R_B, .5 + y / 20, (z - 1) / 12)
        else: r, u, v = R_T, (x + 1) / (L + 2), .5 + y / 20
        u, v = min(1, max(0, u)), min(1, max(0, v)); return ((r[0] + 1 + u * (r[2] - 2)) / A, 1 - (r[1] + 1 + (1 - v) * (r[3] - 2)) / A)
    def add(p, nn, t): k = (*[round(a, 3) for a in p], *[round(a, 2) for a in nn], round(t[0], 4), round(t[1], 4)); 
    def vert(p, nn, t):
        k = (*[round(a, 3) for a in p], *[round(a, 2) for a in nn], round(t[0], 4), round(t[1], 4))
        if k not in key: key[k] = len(P); P.append((p[1] * .1, p[2] * .1, (p[0] - mid) * .1)); N.append((nn[1], nn[2], nn[0])); U.append(t)
        return key[k]
    inn = (1020 / A, 1 - 4 / A)
    for t in me.loop_triangles:
        g = t.normal; dark = me.materials[t.material_index] and me.materials[t.material_index].name.startswith('innen') and len(me.materials) > 1; ps = [me.vertices[i].co for i in t.vertices]; mitte = sum((p for p in ps), Vector()) / 3
        for w in (c['fo'], c['fo'] + c['wb']):  # Innenfläche der Radhäuser schwarz
            d = [math.hypot(p.x - w, p.z - c['wh']) for p in ps]
            if max(d) < c['wh'] + .5 and abs(g.y) < .5 or abs(mitte.y) < B * .7 and math.hypot(mitte.x - w, mitte.z - c['wh']) < c['wh'] + .4: dark = True
        I.append([vert(p, nm[l], inn if dark else uv(p, g)) for p, l in zip(ps, t.loops)])
    def quad(cx, cy, cz, w, d, h, t):  # Spiegel, Unterboden
        for ax in range(3):
            for s in (-1, 1):
                a, b = (ax + 1) % 3, (ax + 2) % 3; H = (w / 2, d / 2, h / 2); nn = [0, 0, 0]; nn[ax] = s; q = []
                for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1)): p = [0, 0, 0]; p[ax] = s * H[ax]; p[a] = i * H[a]; p[b] = j * H[b]; q.append(vert((cx + p[0], cy + p[1], cz + p[2]), nn, t if ax else inn))
                q = q if s > 0 else q[::-1]; I.append([q[0], q[1], q[2]]); I.append([q[0], q[2], q[3]])
    pt = uv((c['doors'][0] + 3, B, 7.0), (0, 1, 0)); [quad(xm, s * (W(xm) * .93 + .75), belt(xm) + .55, .8, 1.3, .95, inn if c['era'] in (80, 90) and n != 'w124' else pt) for s in (-1, 1)]; quad(L / 2, 0, 2.6, L * .86, B * 1.5, 1.6, inn)
    P_, N_, U_, I_ = np.array(P), np.array(N), np.array(U), np.array(I); ev.to_mesh_clear(); assert len(P_) < 65536; b = lambda a: base64.b64encode(a.tobytes()).decode(); mx = float(np.abs(P_).max())
    q = dict(k=mx, p=b((P_ / mx * 32767).round().astype('<i2')), n=b((N_ * 127).round().astype('i1')), u=b((U_ * 65535).round().astype('<u2')), i=b(I_.astype('<u2')))
    if not fein: OUT[n]['f'] = q; print('  fern', len(I_)); return
    OUT[n] = dict(**q, L=L * .1, B=c['B'] * .1, wb=c['wb'] * .1, r=c['wh'] * .1, tr=(B - .55) * .1, col=c['col'], H=max(z for _, z in c['top']) * .1, vo=c['fo'] * .1 + c['wb'] * .05); print(n, len(P_), 'Punkte', len(I_), 'Dreiecke', flush=True)
def rims():
    im = Image.new('RGBA', (5 * 192, 2 * 192))
    for k, n in enumerate(body.C):
        reset(); c = body.C[n]; world(.9); mat('tyre', '#17181a', 0, .85); mat('disc', '#8d9195', 1, .3); mat('rim', '#c6cace' if c['era'] != 80 or n == 'w124' else '#8e9296', .8, .35); body.rimwheel(0, 0, c, -1); light((-8, -20, 14), (0, 0, 3), 8, 2600); q = bpy.data.cameras.new('c'); q.type = 'ORTHO'; q.ortho_scale = c['wh'] * 2.04; o = bpy.data.objects.new('c', q); bpy.context.collection.objects.link(o); o.location = (0, -30, c['wh']); o.rotation_euler = (math.pi / 2, 0, 0); s = bpy.context.scene; s.camera = o; s.render.film_transparent = True; s.render.image_settings.color_mode = 'RGBA'; render(body.T + 'rim', 192, 192, 48, ids=False); im.paste(Image.open(body.T + 'rim.png'), (k % 5 * 192, k // 5 * 192))
    im.save(f'{ROOT}/img/c/felgen.webp', quality=84, method=6)
if __name__ == '__main__':
    for n in body.C: mesh(n); mesh(n, False)
    open(ROOT + '/js/modelle.js', 'w').write('/* erzeugt von render/stadt_autos.py: p Punkte int16 (mal k/32767 m), n Normalen int8, u Bildlage uint16, i Dreiecke */\nglobalThis.KFZ.MODELLE = ' + json.dumps(OUT, separators=(',', ':')) + ';\n'); rims()
