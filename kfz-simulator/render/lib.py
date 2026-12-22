"""Bausteine für die Renderszenen (Blender als Python-Modul, Cycles).
Jedes Objekt kann eine Bauteil-ID tragen; daraus entsteht im zweiten Durchgang die Trefferkarte."""
import bpy, bmesh, math, random, json, os, sys
from mathutils import Vector, Matrix, Euler
import numpy as np

IDS = {}      # Bauteil-ID -> Index
MATS = {}
random.seed(4)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    IDS.clear(); MATS.clear()

def hexc(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c] + [1]

def mat(name, color, metal=0.0, rough=0.5, bump=0.0, scale=40, var=0.0, coat=0.0, dirt=0.0, trans=0.0, emit=0.0):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    col = hexc(color) if isinstance(color, str) else list(color)
    b.inputs['Base Color'].default_value = col; b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rough
    if coat: b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = 0.04
    if trans: b.inputs['Transmission Weight'].default_value = trans; b.inputs['IOR'].default_value = 1.45
    if emit: b.inputs['Emission Color'].default_value = col; b.inputs['Emission Strength'].default_value = emit
    N = nt.nodes; Lk = nt.links; tc = N.new('ShaderNodeTexCoord')
    if bump:
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 6; Lk.new(tc.outputs['Object'], n.inputs['Vector'])
        bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = 0.02; Lk.new(n.outputs[0], bp.inputs['Height']); Lk.new(bp.outputs[0], b.inputs['Normal'])
    if var or dirt:
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 2.2; n.inputs['Detail'].default_value = 8; Lk.new(tc.outputs['Object'], n.inputs['Vector'])
        r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = 0.35; r.color_ramp.elements[1].position = 0.72
        k = 1 - max(var, dirt); dcol = [c * k * (0.9 if dirt else 1) + (0.05 * dirt if i == 0 else 0.035 * dirt if i == 1 else 0.02 * dirt) for i, c in enumerate(col[:3])] + [1]
        r.color_ramp.elements[0].color = dcol; r.color_ramp.elements[1].color = col; Lk.new(n.outputs[0], r.inputs[0]); Lk.new(r.outputs[0], b.inputs['Base Color'])
        rr = N.new('ShaderNodeMapRange'); rr.inputs['To Min'].default_value = min(1, rough + 0.25 * max(var, dirt)); rr.inputs['To Max'].default_value = rough; Lk.new(n.outputs[0], rr.inputs[0]); Lk.new(rr.outputs[0], b.inputs['Roughness'])
    MATS[name] = m; return m

def M(k):
    T = dict(
        alu=lambda: mat('alu', '#a9adb0', 0.85, 0.48, 0.25, 60, dirt=0.35), aluc=lambda: mat('aluc', '#c4c8ca', 0.95, 0.3, 0.05, 80, dirt=0.15), iron=lambda: mat('iron', '#4a4b4d', 0.7, 0.62, 0.35, 45, dirt=0.5),
        steel=lambda: mat('steel', '#c9ccd0', 1, 0.22), zinc=lambda: mat('zinc', '#b7a867', 0.9, 0.38, dirt=0.2), plas=lambda: mat('plas', '#141517', 0, 0.46, 0.12, 160, dirt=0.25), plas2=lambda: mat('plas2', '#232529', 0, 0.38, 0.05, 200), gloss=lambda: mat('gloss', '#0c0d0f', 0, 0.15),
        rub=lambda: mat('rub', '#0e0f10', 0, 0.68, 0.08, 90, dirt=0.3), rust=lambda: mat('rust', '#6b4a35', 0.55, 0.7, 0.5, 35, var=0.55), heat=lambda: mat('heat', '#8d7f6e', 0.9, 0.42, 0.1, 40, var=0.4), shield=lambda: mat('shield', '#b9bcbd', 1, 0.36, 0.5, 26),
        cop=lambda: mat('cop', '#b5713a', 1, 0.3), red=lambda: mat('red', '#b3150e', 0, 0.4), blu=lambda: mat('blu', '#1f4f94', 0, 0.42), grn=lambda: mat('grn', '#1d6b3c', 0, 0.42), ora=lambda: mat('ora', '#d8640f', 0, 0.42), yel=lambda: mat('yel', '#d9b21a', 0, 0.45), wht=lambda: mat('wht', '#d9d8cf', 0, 0.45), tank=lambda: mat('tank', '#dcd8c4', 0, 0.35, trans=0.25), brn=lambda: mat('brn', '#5a2f1a', 0, 0.35), gry=lambda: mat('gry', '#6d7378', 0, 0.5), blk=lambda: mat('blk', '#050506', 0, 0.8), pink=lambda: mat('pink', '#b3486b', 0, 0.3, trans=0.3),
        lab=lambda: mat('lab', '#e8e6df', 0, 0.55), glass=lambda: mat('glass', '#dfe8ec', 0, 0.03, trans=0.95), brass=lambda: mat('brass', '#b08d3c', 1, 0.28))
    return T[k]() if k in T else MATS[k]

def reg(o, id):
    if id: o.pass_index = IDS.setdefault(id, len(IDS) + 1)
    return o

def obj(me, m, id=None, bevel=0, seg=3, loc=None, rot=None, smooth=True):
    o = bpy.data.objects.new('o', me); bpy.context.collection.objects.link(o)
    if loc: o.location = loc
    if rot: o.rotation_euler = Euler([math.radians(a) for a in rot])
    me.materials.append(M(m) if isinstance(m, str) else m)
    if smooth:
        for p in me.polygons: p.use_smooth = True
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(35); b.harden_normals = True
    elif smooth:
        for e in me.edges: pass
    if CUR[0] is not None: o.parent = CUR[0]
    return reg(o, id)

CUR = [None]
class group:
    """Objekte gemeinsam verschieben/drehen"""
    def __init__(s, loc=(0, 0, 0), rot=(0, 0, 0), scale=1): s.a = (loc, rot, scale)
    def __enter__(s):
        e = bpy.data.objects.new('g', None); bpy.context.collection.objects.link(e); e.location = s.a[0]; e.rotation_euler = Euler([math.radians(x) for x in s.a[1]]); e.scale = [s.a[2]] * 3 if not hasattr(s.a[2], '__len__') else s.a[2]
        s.p = CUR[0]; e.parent = s.p; CUR[0] = e; return e
    def __exit__(s, *a): CUR[0] = s.p

def box(x, y, z, w, d, h, m='plas', id=None, r=0.03, rot=None, taper=None):
    """Quader mit Mittelpunkt x,y und Unterkante z"""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        t = taper if taper and v.co.z > 0 else 1; v.co = Vector((v.co.x * w * t, v.co.y * d * t, (v.co.z + 0.5) * h))
    me = bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free(); return obj(me, m, id, min(r, w * 0.45, d * 0.45, h * 0.45), 3, (x, y, z), rot)

def cyl(x, y, z, r, h, m='alu', id=None, axis='z', n=40, r2=None, b=0.012, rot=None):
    """Zylinder; axis = Richtung, Start bei (x,y,z)"""
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=h); bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, h / 2))
    me = bpy.data.meshes.new('c'); bm.to_mesh(me); bm.free(); R = rot or {'z': (0, 0, 0), 'x': (0, 90, 0), 'y': (-90, 0, 0), '-y': (90, 0, 0), '-x': (0, -90, 0), '-z': (180, 0, 0)}[axis]
    return obj(me, m, id, min(b, h * 0.3, r * 0.3), 2, (x, y, z), R)

def ring(x, y, z, R, r, m='rub', id=None, axis='z', rot=None):
    bm = bmesh.new(); me = bpy.data.meshes.new('t'); n, k = 48, 12; vs = [[bm.verts.new(((R + r * math.cos(b / k * 2 * math.pi)) * math.cos(a / n * 2 * math.pi), (R + r * math.cos(b / k * 2 * math.pi)) * math.sin(a / n * 2 * math.pi), r * math.sin(b / k * 2 * math.pi))) for b in range(k)] for a in range(n)]
    for a in range(n):
        for b in range(k): bm.faces.new((vs[a][b], vs[(a + 1) % n][b], vs[(a + 1) % n][(b + 1) % k], vs[a][(b + 1) % k]))
    bm.normal_update(); bm.to_mesh(me); bm.free(); return obj(me, m, id, 0, 0, (x, y, z), rot or {'z': (0, 0, 0), 'x': (0, 90, 0), 'y': (90, 0, 0)}[axis])

def tube(pts, r, m='rub', id=None, ribs=0, clamps=False, res=10):
    """Schlauch, Rohr oder Leitung entlang glatter Kurve"""
    cu = bpy.data.curves.new('k', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 6; cu.resolution_u = res; cu.use_fill_caps = True; s = cu.splines.new('BEZIER'); s.bezier_points.add(len(pts) - 1)
    for p, q in zip(s.bezier_points, pts): p.co = q; p.handle_left_type = p.handle_right_type = 'AUTO'
    o = bpy.data.objects.new('k', cu); bpy.context.collection.objects.link(o); cu.materials.append(M(m) if isinstance(m, str) else m); o.parent = CUR[0]; reg(o, id)
    P = [Vector(p) for p in pts]
    if clamps:
        for a, b in ((P[0], P[1]), (P[-1], P[-2])):
            d = (b - a).normalized(); q = d.to_track_quat('Z', 'Y').to_euler(); c = a + d * r * 0.9; k = ring(c.x, c.y, c.z, r * 1.03, r * 0.13, 'steel', id); k.rotation_euler = q; k.scale = (1, 1, 1.6)
    if ribs:
        dg = bpy.context.evaluated_depsgraph_get(); 
        for i in range(ribs):
            t = (i + 0.5) / ribs; f = t * (len(P) - 1); j = min(int(f), len(P) - 2); u = f - j; h = catm(P, j, u); h2 = catm(P, j, min(1, u + 0.02)); d = (h2 - h)
            if d.length < 1e-6: continue
            k = ring(h.x, h.y, h.z, r * 1.0, r * 0.16, m, id); k.rotation_euler = d.normalized().to_track_quat('Z', 'Y').to_euler()
    return o

def catm(P, j, u):
    p0 = P[max(j - 1, 0)]; p1 = P[j]; p2 = P[j + 1]; p3 = P[min(j + 2, len(P) - 1)]
    return 0.5 * ((2 * p1) + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u ** 3)

def bolt(x, y, z, s=0.06, axis='z', m='zinc', id=None):
    o = cyl(x, y, z, s, s * 0.7, m, id, axis, 6, b=0.004); cyl(x, y, z, s * 1.45, s * 0.16, m, id, axis, 20, b=0); return o

def bolts(x0, y0, x1, y1, z, nx, ny, s=0.055, m='zinc', id=None):
    for i in range(nx):
        for j in range(ny):
            if 0 < i < nx - 1 and 0 < j < ny - 1: continue
            bolt(x0 + (x1 - x0) * i / max(nx - 1, 1), y0 + (y1 - y0) * j / max(ny - 1, 1), z, s, m=m, id=id)

def pulley(x, y, z, r, w, axis='-y', grooves=5, m='iron', id=None):
    d = {'-y': Vector((0, -1, 0)), 'x': Vector((1, 0, 0)), '-x': Vector((-1, 0, 0)), 'y': Vector((0, 1, 0))}[axis]; p = Vector((x, y, z)); cyl(*p, r, w, m, id, axis); 
    for i in range(grooves): q = p + d * w * (i + 0.5) / grooves; k = ring(q.x, q.y, q.z, r, w / grooves * 0.32, m, id, 'y' if 'y' in axis else 'x')
    q = p + d * w; cyl(*q, r * 0.35, w * 0.12, 'steel', id, axis); bolt(*(q + d * w * 0.1), r * 0.16, axis, id=id)

def conn(x, y, z, w=0.22, d=0.16, h=0.16, rot=None, id=None, m='plas2', wire=None, col='rub'):
    """Steckverbinder mit Rippen und Leitung"""
    with group((x, y, z), rot or (0, 0, 0)):
        box(0, 0, 0, w, d, h, m, id, 0.015); box(0, 0, h, w * 0.86, d * 0.8, h * 0.35, m, id, 0.012); box(0, -d * 0.55, h * 0.3, w * 0.4, d * 0.12, h * 0.5, 'gry', id, 0.006)
        for i in range(3): box(-w * 0.3 + i * w * 0.3, 0, h * 1.35, w * 0.14, d * 0.5, h * 0.05, m, id, 0.004)
    if wire: tube([(x, y, z + h * 1.2)] + wire, 0.035, col, None)

def text(s, x, y, z, size, m='lab', rot=(0, 0, 0), id=None, ext=0.004):
    c = bpy.data.curves.new('t', 'FONT'); c.body = s; c.size = size; c.extrude = ext; c.align_x = 'CENTER'; c.align_y = 'CENTER'; o = bpy.data.objects.new('t', c); bpy.context.collection.objects.link(o); o.location = (x, y, z); o.rotation_euler = [math.radians(a) for a in rot]; c.materials.append(M(m)); o.parent = CUR[0]; return reg(o, id)

def sheet(f, nx, ny, m, id=None, thick=0.02):
    """Fläche aus Funktion f(u,v) -> xyz, mit Dicke"""
    bm = bmesh.new(); V = [[bm.verts.new(f(i / nx, j / ny)) for j in range(ny + 1)] for i in range(nx + 1)]
    for i in range(nx):
        for j in range(ny): bm.faces.new((V[i][j], V[i + 1][j], V[i + 1][j + 1], V[i][j + 1]))
    bm.normal_update(); me = bpy.data.meshes.new('s'); bm.to_mesh(me); bm.free(); o = obj(me, m, id)
    if thick: s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = thick
    return o

def light(loc, target, size, power, color=(1, 1, 1)):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = power; l.size = size; l.color = color; o = bpy.data.objects.new('l', l); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o

def camera(loc, target, lens=50, dof=None):
    c = bpy.data.cameras.new('c'); c.lens = lens; o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.scene.camera = o
    if dof: c.dof.use_dof = True; c.dof.focus_distance = (Vector(target) - Vector(loc)).length; c.dof.aperture_fstop = dof
    return o

def world(strength=0.35, color=(0.75, 0.82, 0.9)):
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; b = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); b.inputs[0].default_value = (*color, 1); b.inputs[1].default_value = strength

def render(path, w=1600, h=1067, samples=96, ids=True, exposure=0.0):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = samples; s.cycles.use_denoising = True; s.cycles.max_bounces = 6; s.render.resolution_x = w; s.render.resolution_y = h; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.view_settings.exposure = exposure
    s.render.image_settings.file_format = 'PNG'; s.render.filepath = path + '.png'; bpy.ops.render.render(write_still=True)
    if not ids: return
    E = {}
    def em(i):
        if i not in E:
            m = bpy.data.materials.new('id%d' % i); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); e = nt.nodes.new('ShaderNodeEmission'); o = nt.nodes.new('ShaderNodeOutputMaterial'); e.inputs[0].default_value = (((i * 37) % 251) / 255, i / 255, 0, 1) if i else (0, 0, 0, 1); nt.links.new(e.outputs[0], o.inputs[0]); E[i] = m
        return E[i]
    for o in bpy.data.objects:
        if o.type in ('MESH', 'CURVE', 'FONT'):
            for sl in o.material_slots: sl.link = 'OBJECT'; sl.material = em(o.pass_index)
        if o.type == 'LIGHT': o.hide_render = True
    s.world = None; s.cycles.samples = 1; s.cycles.use_denoising = False; s.cycles.pixel_filter_type = 'BOX'; s.cycles.filter_width = 0.01; s.view_settings.view_transform = 'Raw'; s.view_settings.look = 'None'; s.view_settings.exposure = 0; s.render.dither_intensity = 0
    if s.camera: s.camera.data.dof.use_dof = False
    s.render.filepath = path + '_id.png'; bpy.ops.render.render(write_still=True); json.dump({v: k for k, v in IDS.items()}, open(path + '_id.json', 'w'))
