# 集中ガード 段階5（第1回）：本番の小物とドラゴンを Blender で作る
#
# 使い方（バックグラウンドで実行。画面は開かない）:
#   blender -b --factory-startup -P tools/blender/stage5_models.py -- <出力先フォルダ> [作る物の名前 ...]
#   例: blender -b --factory-startup -P tools/blender/stage5_models.py -- assets-private/stage5
# 出力:
#   <出力先>/models/<名前>.glb        … アプリ用のモデル（assets-private は gitignore 済み。公開リポジトリには入れない）
#   <出力先>/renders/<名前>_front.png / _angle.png … 確認用の画像
#   <出力先>/renders/dragon_<動き>.png             … ドラゴンの動きの確認
#   <出力先>/renders/overview.png                  … 全部を並べた1枚（大きさはそろえて並べる。実寸は札に書く）
#   <出力先>/report.json                           … 三角形の数・ファイルの大きさ
#
# 決まりごと:
#   - 長さはメートル。大きさと置き場所は room3d.js の仮の形に合わせる（位置はこれまでどおりコードの数字で動かす）。
#   - 向き：Blender の -Y が前（glTF では +Z。three.js のカメラの側）。上は +Z（glTF では +Y）。
#   - 色の決まり：真鍮＝スチームパンク、紫＝魔法、水色＝SF。紫は光らせない（ランプのルーンだけ、点いたときにアプリで薄く光らせる）。
#     明かりは暖かいオレンジ。光る物の強さはアプリで変えられるよう、部品に名前をつけて分けておく。
#   - 絵（テクスチャ）は使わない。色と形だけ。三角形の数は控えめに。
#   - ドラゴンはキャラの .vrm と同じ MToon で描く前提。dragon.glb の材質に VRMC_materials_mtoon を書き足すので、
#     three-vrm の MToonMaterialLoaderPlugin を登録した GLTFLoader で読むと、トゥーンの影と輪郭線がつく。
#     目・ほお・おなかの板・帯状のつやは、体の表面に貼った薄い形（MToon は頂点の色を使わないため）。
#     この確認画像（Blender の画像）はトゥーンではない。アプリと同じ見え方は three.js で描いて確かめる。

import bpy
import bmesh
import json
import math
import os
import sys
from mathutils import Vector, Matrix, Quaternion, Euler

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(ARGS[0] if ARGS else 'assets-private/stage5')
ONLY = set(ARGS[1:])
MODELS_DIR = os.path.join(OUT, 'models')
RENDERS_DIR = os.path.join(OUT, 'renders')
os.makedirs(MODELS_DIR, exist_ok=True)
os.makedirs(RENDERS_DIR, exist_ok=True)

# ---------- 色（room3d.js の COLORS に合わせる） ----------
def srgb(hexv):
    r, g, b = ((hexv >> 16) & 255) / 255, ((hexv >> 8) & 255) / 255, (hexv & 255) / 255
    lin = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (lin(r), lin(g), lin(b), 1.0)

C = {
    'brass': 0xc9a34a, 'brassDark': 0x7a5a26, 'wood': 0x4e2f1a, 'woodDark': 0x2e1d10, 'leather': 0x4a2018,
    'cyan': 0x5fe3ff, 'purple': 0x9a6bff, 'lampWarm': 0xffa04a, 'cushion': 0x5a2f36, 'cushionRim': 0x3e2026,
    'dragon': 0x1b1a20, 'belly': 0x847a8e, 'dragonRed': 0xd8202a, 'wingInner': 0x5a1420, 'horn': 0x3a3640,
    'paper': 0xe8d9b5, 'ink': 0x080808, 'feather': 0x3b1e5a, 'shaft': 0xd8cfc0, 'linen': 0xb9ae9c,
    'pillow': 0xf2ece0, 'blanket': 0x6a2f3a, 'blanketFold': 0x8a4a52, 'leaf': 0x3f7a4a, 'pot': 0x9a5a3a,
    'gaugeFace': 0xf0e2c0, 'needle': 0x8a2a1a, 'strap': 0x3a2618, 'bookCover': 0x5a2a2a, 'navy': 0x1a1a2e,
}

_mats = {}

def mat(name, color, metal=0.0, rough=0.6, emit=None, emit_strength=0.0, alpha=1.0):
    """色の材質（glTF の金属・粗さ・発光・透明に書き出せる形だけ使う）"""
    if name in _mats:
        return _mats[name]
    m = bpy.data.materials.new(name)
    try:
        m.use_nodes = True
    except Exception:
        pass
    bsdf = m.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = srgb(color) if isinstance(color, int) else color
    bsdf.inputs['Metallic'].default_value = metal
    bsdf.inputs['Roughness'].default_value = rough
    if emit is not None:
        bsdf.inputs['Emission Color'].default_value = srgb(emit)
        bsdf.inputs['Emission Strength'].default_value = emit_strength
    if alpha < 1.0:
        bsdf.inputs['Alpha'].default_value = alpha
        try:
            m.surface_render_method = 'BLENDED'
        except Exception:
            m.blend_method = 'BLEND'
    m.diffuse_color = srgb(color) if isinstance(color, int) else color
    _mats[name] = m
    return m

def M_brass(): return mat('brass', C['brass'], metal=0.9, rough=0.32)
def M_brassDark(): return mat('brass_dark', C['brassDark'], metal=0.85, rough=0.42)
def M_wood(): return mat('wood', C['wood'], rough=0.55)
def M_woodDark(): return mat('wood_dark', C['woodDark'], rough=0.6)
def M_cyanGlow(): return mat('cyan_glow', C['cyan'], rough=0.2, emit=C['cyan'], emit_strength=2.5)
def M_cyanHolo(): return mat('cyan_holo', C['cyan'], rough=0.2, emit=C['cyan'], emit_strength=1.5, alpha=0.55)
def M_purple(): return mat('purple_magic', C['purple'], rough=0.5)   # 光らせない

# ---------- 形を作る道具 ----------
def _new(obj, name, material, smooth=True):
    obj.name = name
    if material is not None:
        obj.data.materials.clear()
        obj.data.materials.append(material)
    if smooth:
        obj.data.shade_smooth()
    else:
        obj.data.shade_flat()
    return obj

# 小物を作るとき True（角を丸め、輪郭線が切れないなめらかな向きにする）。ドラゴン（承認済み）は False のまま作る
SOFT = False

def _apply(o, location=False, rotation=False, scale=False):
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=location, rotation=rotation, scale=scale)

def soften(o, radius, segs=3, angle=30):
    """角を丸め（Bevel）、平らな面は平らに見せる（Weighted Normal）。全部をなめらか扱いにして、トゥーンの輪郭線が角で切れないようにする"""
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    if radius and radius > 0:
        b = o.modifiers.new('bev', 'BEVEL')
        b.width = radius
        b.segments = segs
        b.limit_method = 'ANGLE'
        b.angle_limit = math.radians(angle)
        b.profile = 0.5
        try:
            b.miter_outer = 'MITER_ARC'
        except Exception:
            pass
        bpy.ops.object.modifier_apply(modifier=b.name)
    o.data.shade_smooth()
    w = o.modifiers.new('wn', 'WEIGHTED_NORMAL')
    w.mode = 'FACE_AREA'
    w.weight = 100
    w.keep_sharp = False
    bpy.ops.object.modifier_apply(modifier=w.name)
    return o

def lathe(name, prof, material, loc=(0, 0, 0), verts=24, bev=0.003, rot=(0, 0, 0)):
    """回転体（ろくろで挽いた形）。prof＝下から上への (半径, 高さ) の列。半径0は軸の上の1点"""
    bm = bmesh.new()
    rings = []
    for (r, z) in prof:
        if r < 1e-6:
            rings.append([bm.verts.new((0, 0, z))])
        else:
            rings.append([bm.verts.new((math.cos(2 * math.pi * k / verts) * r, math.sin(2 * math.pi * k / verts) * r, z)) for k in range(verts)])
    for a, b in zip(rings[:-1], rings[1:]):
        if len(a) == 1 and len(b) == 1:
            continue
        if len(a) == 1:
            for k in range(verts):
                bm.faces.new([a[0], b[k], b[(k + 1) % verts]])
        elif len(b) == 1:
            for k in range(verts):
                bm.faces.new([a[k], b[0], a[(k + 1) % verts]])
        else:
            for k in range(verts):
                bm.faces.new([a[k], a[(k + 1) % verts], b[(k + 1) % verts], b[k]])
    if len(rings[0]) > 1:
        bm.faces.new(list(reversed(rings[0])))
    if len(rings[-1]) > 1:
        bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = rot
    _new(o, name, material)
    return soften(o, bev, 2, angle=35)

def _spow(w, e):
    return math.copysign(abs(w) ** e, w)

def puffy(name, half, loc, material, p=0.3, seg=24, rings=14, rot=(0, 0, 0)):
    """ふっくらした角丸の形（超楕円体。p が小さいほど箱に近い）。枕・クッション・椅子の張り物。向きは式から正しく出す"""
    a, b, c = half
    bm = bmesh.new()
    vs, ns = [], []
    def add(phi, th):
        cp, sp, ct, st = math.cos(phi), math.sin(phi), math.cos(th), math.sin(th)
        v = bm.verts.new((a * _spow(cp, p) * _spow(ct, p), b * _spow(cp, p) * _spow(st, p), c * _spow(sp, p)))
        n = Vector((_spow(cp, 2 - p) * _spow(ct, 2 - p) / a, _spow(cp, 2 - p) * _spow(st, 2 - p) / b, _spow(sp, 2 - p) / c))
        vs.append(v)
        ns.append(n.normalized() if n.length > 1e-9 else Vector((0, 0, 1 if phi > 0 else -1)))
        return v
    bot = add(-math.pi / 2, 0)
    grid = [[add(-math.pi / 2 + math.pi * i / rings, 2 * math.pi * k / seg) for k in range(seg)] for i in range(1, rings)]
    top = add(math.pi / 2, 0)
    for k in range(seg):
        bm.faces.new([bot, grid[0][(k + 1) % seg], grid[0][k]])
        bm.faces.new([top, grid[-1][k], grid[-1][(k + 1) % seg]])
    for i in range(len(grid) - 1):
        for k in range(seg):
            bm.faces.new([grid[i][k], grid[i][(k + 1) % seg], grid[i + 1][(k + 1) % seg], grid[i + 1][k]])
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.shade_smooth()
    me.normals_split_custom_set_from_vertices([tuple(n) for n in ns])
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = rot
    o.data.materials.append(material)
    return o

def slab(name, outline, thick, material, loc=(0, 0, 0), bev=0.006, plane='XZ', rot=(0, 0, 0)):
    """平たい板（外形の点の列を厚みのぶん押し出す）。plane='XZ' は前（-Y）を向いた板、'XY' は寝かせた板"""
    bm = bmesh.new()
    def P(u, v, w):
        return (u, w, v) if plane == 'XZ' else (u, v, w)
    f = [bm.verts.new(P(u, v, -thick / 2)) for (u, v) in outline]
    g = [bm.verts.new(P(u, v, thick / 2)) for (u, v) in outline]
    n = len(outline)
    bm.faces.new(f)
    bm.faces.new(list(reversed(g)))
    for i in range(n):
        bm.faces.new([f[i], g[i], g[(i + 1) % n], f[(i + 1) % n]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = rot
    _new(o, name, material)
    return soften(o, bev, 2, angle=40)

def sphere(name, r, loc, material, seg=16, rings=10, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=rings, radius=r, location=loc)
    o = bpy.context.active_object
    o.scale = scale
    return _new(o, name, material)

def cyl(name, r, depth, loc, material, verts=16, rot=(0, 0, 0), r2=None, smooth=True, bev=None):
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=loc, rotation=rot)
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=r2, depth=depth, location=loc, rotation=rot)
    o = bpy.context.active_object
    o = _new(o, name, material, smooth)
    if SOFT:
        # 小物：ふちを丸め、ふたは平らに見せる（輪郭線が角で切れない）
        return soften(o, min(r, depth) * 0.25 if bev is None else bev, 2)
    # 側面だけなめらか、ふたは平ら（ふちが黒くならないように角度で分ける）
    for p in o.data.polygons:
        p.use_smooth = abs(p.normal.z) < 0.9 if rot == (0, 0, 0) else p.use_smooth
    return o

def box(name, size, loc, material, rot=(0, 0, 0), r=None, segs=3):
    """箱。小物（SOFT）では角を丸める（r＝丸みの半径。省略で短い辺の2割）"""
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.scale = size
    if not SOFT:
        return _new(o, name, material, smooth=False)
    _apply(o, scale=True)
    _new(o, name, material, smooth=True)
    return soften(o, min(min(size) * 0.2, 0.02) if r is None else r, segs)

def torus(name, R, r, loc, material, rot=(0, 0, 0), seg=24, mseg=8):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=seg, minor_segments=mseg, location=loc, rotation=rot)
    return _new(bpy.context.active_object, name, material)

def mesh_from(name, verts, faces, material, smooth=False):
    me = bpy.data.meshes.new(name)
    me.from_pydata([Vector(v) for v in verts], [], faces)
    me.update()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    return _new(o, name, material, smooth)

def tube(name, pts, radii, material, sides=10, closed=False):
    """点の列にそった管（しっぽ・アーム）。端はふさぐ。closed=True は輪（首輪）"""
    bm = bmesh.new()
    rings = []
    a = None
    for i, p in enumerate(pts):
        p = Vector(p)
        if closed:
            d = (Vector(pts[(i + 1) % len(pts)]) - Vector(pts[i - 1])).normalized()
        else:
            d = (Vector(pts[min(i + 1, len(pts) - 1)]) - Vector(pts[max(i - 1, 0)])).normalized()
        # 前の輪の向きを引き継いでねじれを防ぐ
        a = d.orthogonal().normalized() if a is None else (a - d * a.dot(d)).normalized()
        b = d.cross(a).normalized()
        ring = []
        for k in range(sides):
            t = 2 * math.pi * k / sides
            ring.append(bm.verts.new(p + (a * math.cos(t) + b * math.sin(t)) * radii[i]))
        rings.append(ring)
    nseg = len(rings) if closed else len(rings) - 1
    for i in range(nseg):
        r0, r1 = rings[i], rings[(i + 1) % len(rings)]
        # 輪の最後と最初のつなぎは、いちばん近い頂点から合わせる（ねじれを防ぐ）
        off = 0
        if closed and i == len(rings) - 1:
            off = min(range(sides), key=lambda k: (r1[k].co - r0[0].co).length)
        for k in range(sides):
            bm.faces.new([r0[k], r0[(k + 1) % sides], r1[(k + 1 + off) % sides], r1[(k + off) % sides]])
    if not closed:
        bm.faces.new(list(reversed(rings[0])))
        bm.faces.new(rings[-1])
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    _new(o, name, material)
    if SOFT and not closed:
        return soften(o, min(radii) * 0.4, 2)   # 端を丸める
    return o

def gear(name, R, thick, teeth, loc, material, rot=(0, 0, 0), tooth=None):
    """歯車（輪＋歯）。1つの物にまとめる"""
    parts = [torus(name + '_ring', R, thick, (0, 0, 0), material, seg=max(12, teeth * 2), mseg=6)]
    tw = tooth or (R * 0.35, R * 0.3, thick * 1.6)
    for i in range(teeth):
        a = 2 * math.pi * i / teeth
        t = box(name + '_t', tw, (math.cos(a) * (R + tw[1] * 0.6), math.sin(a) * (R + tw[1] * 0.6), 0), material, rot=(0, 0, a), segs=1)
        parts.append(t)
    o = join(parts, name)
    o.location = loc
    o.rotation_euler = rot
    return o

def join(objs, name):
    objs = [o for o in objs if o is not None]
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    # 拡大・回転は形に焼き込む（書き出しの前に）
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    if len(objs) > 1:
        bpy.ops.object.join()
    o = bpy.context.active_object
    o.name = name
    o.data.name = name
    return o

def bake(o):
    """位置も含めて形に焼き込む（部品の原点を原点にそろえる）"""
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return o

def root(name, parts, loc=(0, 0, 0)):
    """部品をまとめる空の親（glTF ではこの名前のノード。部品の名前でアプリから動かせる）"""
    e = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(e)
    e.empty_display_size = 0.05
    for p in parts:
        p.parent = e
    e.location = loc
    return e

# ---------- なめらかな体のための道具（メタボール・曲線） ----------
DRAGON_SKIN_TRIS = 9000   # ドラゴンの体（1つのメッシュ）の三角形のおおよその上限
MB_THRESH = 0.6

def mb_surf(stiff):
    """硬さ stiff・しきい値0.6の玉1つの表面は「半径×大きさ」の何倍の所にできるか（場 = 硬さ×(1-d²)³）"""
    return math.sqrt(1 - (MB_THRESH / stiff) ** (1 / 3))

def metaball_mesh(name, elems, res, stiff=4.0):
    """楕円の玉を溶け合わせて、つなぎ目のない1つのメッシュにする。elems: (中心, 半径xyz, …)"""
    mb = bpy.data.metaballs.new(name)
    mb.resolution = res
    mb.render_resolution = res
    mb.threshold = MB_THRESH
    o = bpy.data.objects.new(name, mb)
    bpy.context.collection.objects.link(o)
    for e in elems:
        c, r = e[0], e[1]
        R = max(r)
        el = mb.elements.new()
        el.type = 'ELLIPSOID'
        el.co = c
        el.radius = R / mb_surf(stiff)
        el.size_x, el.size_y, el.size_z = r[0] / R, r[1] / R, r[2] / R
        el.stiffness = stiff
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    bpy.data.objects.remove(o)
    bpy.data.metaballs.remove(mb)
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    return ob

def mb_field(p, c, r, stiff=4.0):
    """要素1つの場の強さ（楕円の距離で）。重みの割り振りに使う"""
    sf = mb_surf(stiff)
    d2 = sum(((p[i] - c[i]) / (r[i] / sf)) ** 2 for i in range(3))
    return stiff * (1 - d2) ** 3 if d2 < 1 else 0.0

def _cr(p0, p1, p2, p3, t):
    return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t)

def catmull_closed(pts, per):
    """閉じた点の列をなめらかな曲線の点に（ふちを丸くする）"""
    n = len(pts)
    return [_cr(pts[i - 1], pts[i], pts[(i + 1) % n], pts[(i + 2) % n], k / per) for i in range(n) for k in range(per)]

def catmull_open(pts, per):
    ext = [pts[0] * 2 - pts[1]] + list(pts) + [pts[-1] * 2 - pts[-2]]
    out = []
    for i in range(1, len(ext) - 2):
        for k in range(per):
            out.append(_cr(ext[i - 1], ext[i], ext[i + 1], ext[i + 2], k / per))
    out.append(pts[-1].copy())
    return out

# ---------- ドラゴンの見た目（キャラの .vrm と同じ MToon で描く） ----------
# lit＝明るい側の色・shade＝影の色（sRGB の16進）。unshaded は影をつけない（目・線）。vcol は頂点の色をかける（瞳の上下の色）
# outline はキャラと同じ「世界の長さ」の輪郭線。書き出したあと .glb の材質に VRMC_materials_mtoon を書き足す
DRAGON_LOOK = {
    'skin':     dict(lit=0x272b3c, shade=0x13141e, outline=True, rim=(0.02, 0.02, 0.03)),
    'belly':    dict(lit=0xa49ab4, shade=0x6a5f7c),
    'sheen':    dict(lit=0x46506a, shade=0x2c3346),     # キャラの髪と同じ帯状のつや（体に描く）
    'sheen_hi': dict(lit=0x8e9cb6, shade=0x5c6880),
    'blush':    dict(lit=0x47283a, shade=0x2c1824),     # ほおの淡い赤み
    'blush_line': dict(lit=0x6e3448, shade=0x47283a),
    'horn':     dict(lit=0x6b6178, shade=0x3a3346, outline=True),
    'wing_out': dict(lit=0x272b3c, shade=0x13141e, outline=True, rim=(0.02, 0.02, 0.03)),
    'wing_in':  dict(lit=0x8a1a2c, shade=0x4a0c18, outline=True),
    'eye_rim':  dict(lit=0x1a0a0e, unshaded=True),
    'eye_iris': dict(lit=0xd8202e, unshaded=True, emit=(0xff2a2a, 0.1)),
    'eye_iris_top': dict(lit=0x5a0a14, unshaded=True),
    'eye_iris_low': dict(lit=0xff8a66, unshaded=True, emit=(0xff8a66, 0.12)),
    'eye_pupil': dict(lit=0x200408, unshaded=True),
    'eye_hl':   dict(lit=0xffffff, unshaded=True, emit=(0xffffff, 0.4)),
    'line':     dict(lit=0x140a10, unshaded=True),
    'brass':    dict(lit=0xd9b158, shade=0x7d5a22, outline=True, rim=(0.30, 0.24, 0.10)),
    'cyan':     dict(lit=0x6fe8ff, unshaded=True, emit=(0x5fe3ff, 1.0)),
}
MOUTH_C = (0, -0.07, 0.086)    # 口のまわりの影と輪郭線を消す範囲（楕円の中心と半径。Blender の座標）
MOUTH_R = (0.042, 0.04, 0.026)
OUTLINE_W = 0.0005                                  # キャラは 0.0008（体が大きい）
OUTLINE_C = [0.0612460561, 0.008568122, 0.014443838]  # キャラの輪郭線の色（線形）

def M_dragon(key):
    name = 'dragon_' + key
    if name in _mats:
        return _mats[name]
    L = DRAGON_LOOK[key]
    m = mat(name, L['lit'], rough=0.7, emit=L['emit'][0] if 'emit' in L else None, emit_strength=L['emit'][1] if 'emit' in L else 0.0)
    if L.get('vcol'):
        b = m.node_tree.nodes.get('Principled BSDF')
        vc = m.node_tree.nodes.new('ShaderNodeVertexColor')
        vc.layer_name = 'Col'
        m.node_tree.links.new(vc.outputs['Color'], b.inputs['Base Color'])
    return m

# ---------- 小物の見た目（キャラと同じ MToon。影は1段・暗い輪郭線・平たい塗り分け。帯状のつやは入れない） ----------
# 書いていない材質は、明るい側の色から影の色を作る（暗く・少し鮮やかに・赤紫へ少し寄せる。キャラの影と同じ考え方）
PROP_LOOK = {
    'brass':        dict(lit=0xd9b158, shade=0x7d5a22, rim=(0.30, 0.24, 0.10)),
    'brass_dark':   dict(lit=0x9a7432, shade=0x4a3014, rim=(0.15, 0.12, 0.05)),
    'wood':         dict(lit=0x6a3e22, shade=0x341a0e),
    'wood_dark':    dict(lit=0x4a2e1a, shade=0x24130c),
    'leather':      dict(lit=0x62261e, shade=0x300e0c),
    'linen':        dict(lit=0xe4dccb, shade=0xa89482),
    'pillow':       dict(lit=0xf6f0e4, shade=0xc0aca0),
    'pillow_back':  dict(lit=0xece2cf, shade=0xb49e8c),
    'blanket':      dict(lit=0x8a3644, shade=0x4e1626),
    'blanket_fold': dict(lit=0xa85a62, shade=0x6a2a38),
    'cushion':      dict(lit=0x7a3a46, shade=0x421a26),
    'cushion_rim':  dict(lit=0x542a32, shade=0x2c1018),
    'clock_navy':   dict(lit=0x262a48, shade=0x14142a),
    'purple_magic': dict(lit=0xa77cff, shade=0x6a46c0, outline=False),   # 紫は光らせない
    'rune':         dict(lit=0x3a2a52, shade=0x22162e, outline=False),   # 点いたときだけアプリで薄く光らせる
    'needle':       dict(lit=0xa03222, shade=0x5a140c, outline=False),
    'ink':          dict(lit=0x141014, shade=0x0a080a),
    'cyan_glow':    dict(lit=0x7aeeff, unshaded=True, outline=False),
    'cyan_holo':    dict(lit=0x6fe8ff, unshaded=True, outline=False),
    'lamp_stone':   dict(lit=0xffc078, unshaded=True, outline=False),
    'needle_warm':  dict(lit=0xffc070, unshaded=True, outline=False),
    'watch_lens':   dict(lit=0x6fe8ff, unshaded=True, outline=False),
    'glass':        dict(lit=0xfff4dc, unshaded=True, outline=False),
    'goggle_lens':  dict(lit=0xbfefff, unshaded=True, outline=False),
    'puzzle_shard': dict(lit=0xddd0ff, shade=0xa490e0, outline=False),
    'crystal_purple': dict(lit=0xddd0ff, shade=0xa490e0, outline=False),
}
# 小物の影の強さ（一括）。1.0＝今の影、0.5＝半分（影の色を明るい側へ半分寄せる）、0.0＝影なし（輪郭線は残る）
# 本人の判断待ち（2026-12-19）。変えたら小物だけ作り直す（ドラゴンは別。DRAGON_LOOK のまま）
PROP_SHADE = 1.0
# 輪郭線の太さ（m。キャラは 0.0008）。家具はキャラと同じ、手に乗る物は細め、身につける物はもっと細く
OUTLINE_BY_FILE = {'blanketfit': 0.0008, 'desk': 0.0008, 'chair': 0.0008, 'window': 0.0008, 'bed': 0.0008, 'blanket': 0.0008, 'shelf': 0.0007,
                   'bedtable': 0.0007, 'watch': 0.0003, 'earring': 0.0002}
OUTLINE_SMALL = 0.0005

def _hex_rgb(h):
    return (((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255)

def auto_shade(rgb):
    import colorsys
    h, s, v = colorsys.rgb_to_hsv(*rgb)
    d = ((0.96 - h + 0.5) % 1.0) - 0.5
    return colorsys.hsv_to_rgb((h + d * 0.08) % 1.0, min(1.0, s * 1.12 + 0.06), v * 0.56)

def _to_lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

def _to_srgb(c):
    return c * 12.92 if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055

def _png_2x1():
    """左が黒・右が白の 2×1 の絵（輪郭線の太さ：黒＝なし、白＝そのまま。MToon は G を読む）"""
    import zlib, struct
    raw = b'\0' + bytes([0, 0, 0, 255, 255, 255, 255, 255])
    def chunk(t, d):
        return struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    return b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', 2, 1, 8, 6, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(raw)) + chunk(b'IEND', b'')

def _add_outline_tex(js, bins):
    png = _png_2x1()
    buf = bins[0]
    buf += b'\0' * ((4 - len(buf) % 4) % 4)
    off = len(buf)
    buf += png
    js.setdefault('bufferViews', []).append({'buffer': 0, 'byteOffset': off, 'byteLength': len(png)})
    js.setdefault('images', []).append({'bufferView': len(js['bufferViews']) - 1, 'mimeType': 'image/png', 'name': 'outline_width'})
    js.setdefault('samplers', []).append({'magFilter': 9729, 'minFilter': 9729, 'wrapS': 33071, 'wrapT': 33071})
    js.setdefault('textures', []).append({'source': len(js['images']) - 1, 'sampler': len(js['samplers']) - 1})
    return len(js['textures']) - 1

def inject_mtoon(path, outline_w=None):
    """書き出した .glb の材質に MToon（VRMC_materials_mtoon 1.0）の設定を書き足す。three-vrm の MToonMaterialLoaderPlugin で読む"""
    with open(path, 'rb') as f:
        data = f.read()
    jl = int.from_bytes(data[12:16], 'little')
    js = json.loads(data[20:20 + jl])
    rest = data[20 + jl:]
    bl = int.from_bytes(rest[0:4], 'little')
    bins = [bytearray(rest[8:8 + bl])]
    lin = lambda h: [round(x, 6) for x in srgb(h)[:3]]
    for m in js.get('materials', []):
        name = m.get('name', '')
        pbr = m.setdefault('pbrMetallicRoughness', {})
        if name.startswith('dragon_'):
            L = DRAGON_LOOK.get(name[len('dragon_'):])
            if L is None:
                continue
            ow = OUTLINE_W
            lit_l = lin(L['lit'])
            shade_l = [1.0, 1.0, 1.0] if L.get('vcol') else lin(L['lit'] if L.get('unshaded') else L['shade'])
            outline = bool(L.get('outline'))
        else:
            L = PROP_LOOK.get(name, {})
            ow = outline_w or OUTLINE_SMALL
            if 'lit' in L:
                lit_l = lin(L['lit'])
            else:
                lit_l = [round(x, 6) for x in pbr.get('baseColorFactor', [0.8, 0.8, 0.8, 1])[:3]]
            if L.get('unshaded'):
                shade_l = lit_l
            elif 'shade' in L:
                shade_l = lin(L['shade'])
            else:
                sh = auto_shade(tuple(_to_srgb(c) for c in lit_l))
                shade_l = [round(_to_lin(c), 6) for c in sh]
            shade_l = [round(sv + (lv - sv) * (1.0 - PROP_SHADE), 6) for sv, lv in zip(shade_l, lit_l)]
            outline = L.get('outline', m.get('alphaMode') != 'BLEND')
            # 発光は強さの拡張をやめて色に入れる（MToon は emissiveFactor だけ読む）
            ex = m.get('extensions', {})
            st = ex.pop('KHR_materials_emissive_strength', {}).get('emissiveStrength', 1.0)
            if 'emissiveFactor' in m:
                m['emissiveFactor'] = [round(min(1.0, c * min(st, 1.0)), 6) for c in m['emissiveFactor']]
            m.pop('metallicFactor', None)
            pbr['metallicFactor'] = 0.0
            pbr['roughnessFactor'] = 1.0
        ext = {'specVersion': '1.0', 'transparentWithZWrite': False, 'renderQueueOffsetNumber': 0,
               'shadeColorFactor': shade_l, 'shadingShiftFactor': -0.05, 'shadingToonyFactor': 0.95, 'giEqualizationFactor': 0.9,
               'matcapFactor': [0, 0, 0], 'parametricRimColorFactor': list(L.get('rim', (0.05, 0.05, 0.05))) if not L.get('unshaded') else [0, 0, 0],
               'parametricRimFresnelPowerFactor': 5.0, 'parametricRimLiftFactor': 0.0, 'rimLightingMixFactor': 1.0,
               'outlineWidthMode': 'worldCoordinates' if outline else 'none', 'outlineWidthFactor': ow if outline else 0.0,
               'outlineColorFactor': OUTLINE_C, 'outlineLightingMixFactor': 0.0,
               'uvAnimationScrollXSpeedFactor': 0.0, 'uvAnimationScrollYSpeedFactor': 0.0, 'uvAnimationRotationSpeedFactor': 0.0}
        if name == 'dragon_skin':
            ext['outlineWidthMultiplyTexture'] = {'index': _add_outline_tex(js, bins)}
        m.setdefault('extensions', {})['VRMC_materials_mtoon'] = ext
        alpha = pbr.get('baseColorFactor', [1, 1, 1, 1])[3] if len(pbr.get('baseColorFactor', [])) == 4 else 1.0
        pbr['baseColorFactor'] = [1.0, 1.0, 1.0, 1.0] if L.get('vcol') else lit_l + [alpha]
    used = js.setdefault('extensionsUsed', [])
    if 'VRMC_materials_mtoon' not in used:
        used.append('VRMC_materials_mtoon')
    if 'KHR_materials_emissive_strength' in used and not any('KHR_materials_emissive_strength' in m.get('extensions', {}) for m in js.get('materials', [])):
        used.remove('KHR_materials_emissive_strength')
    b = bytes(bins[0])
    b += b'\0' * ((4 - len(b) % 4) % 4)
    js['buffers'][0]['byteLength'] = len(b)
    rest = len(b).to_bytes(4, 'little') + b'BIN\0' + b
    jb = json.dumps(js, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
    jb += b' ' * ((4 - len(jb) % 4) % 4)
    total = 12 + 8 + len(jb) + len(rest)
    with open(path, 'wb') as f:
        f.write(b'glTF' + (2).to_bytes(4, 'little') + total.to_bytes(4, 'little'))
        f.write(len(jb).to_bytes(4, 'little') + b'JSON' + jb + rest)

# ---------- 1. ドラゴン（手のひら大・丸い2頭身） ----------
def build_dragon():
    groups = []   # (物, 骨の名前 or 重みの関数)

    def add(o, bone):
        groups.append((o, bone))
        return o

    # 3回目（キャラの MToon にそろえる）：輪郭のはっきりした形・アニメ風の目・トゥーン用の平たい色
    # 体：頭・ほお・鼻先・手足・しっぽ・翼の付け根を、溶け合う玉（メタボール）で1つの体に。玉は硬め（だらっと溶けない）
    E = [((0, 0.008, 0.046), (0.044, 0.05, 0.042), 'body'),
         ((0, -0.012, 0.068), (0.032, 0.03, 0.026), 'chest'),
         ((0, -0.04, 0.108), (0.05, 0.045, 0.044), 'head'),
         ((0, -0.078, 0.096), (0.022, 0.017, 0.015), 'head')]
    for sx, side in ((1, 'L'), (-1, 'R')):
        E += [((sx * 0.03, -0.062, 0.094), (0.016, 0.014, 0.013), 'head'),            # ほお
              ((sx * 0.027, -0.028, 0.032), (0.0105, 0.011, 0.014), 'leg_f.' + side),
              ((sx * 0.027, -0.036, 0.012), (0.012, 0.014, 0.01), 'leg_f.' + side),     # 前足
              ((sx * 0.033, 0.025, 0.022), (0.017, 0.02, 0.017), 'leg_h.' + side),     # もも
              ((sx * 0.034, 0.003, 0.008), (0.012, 0.018, 0.0085), 'leg_h.' + side),   # 後ろ足
              ((sx * 0.026, 0.018, 0.084), (0.008, 0.008, 0.007), 'chest')]            # 翼の付け根
    tail_pts = [(0, 0.045, 0.04), (0, 0.07, 0.031), (0.004, 0.093, 0.029), (0.013, 0.11, 0.036), (0.024, 0.122, 0.05), (0.033, 0.129, 0.066)]
    tail_r = [0.015, 0.012, 0.0095, 0.0072, 0.0052, 0.0032]
    tail_bone = lambda y: 'tail1' if y < 0.075 else ('tail2' if y < 0.103 else 'tail3')
    for i in range(len(tail_pts) - 1):
        a, b = Vector(tail_pts[i]), Vector(tail_pts[i + 1])
        for k in range(4):
            t = k / 4
            p = a.lerp(b, t)
            r = tail_r[i] + (tail_r[i + 1] - tail_r[i]) * t
            E.append((tuple(p), (r, r, r), tail_bone(p.y)))
    E.append((tail_pts[-1], (tail_r[-1],) * 3, 'tail3'))
    stiff = 6.0
    skin = metaball_mesh('d_skin', E, 0.0016, stiff)
    ntri = sum(len(p.vertices) - 2 for p in skin.data.polygons)
    dec = skin.modifiers.new('dec', 'DECIMATE')
    dec.ratio = min(1.0, DRAGON_SKIN_TRIS / max(1, ntri))
    bpy.ops.object.select_all(action='DESELECT')
    skin.select_set(True)
    bpy.context.view_layer.objects.active = skin
    bpy.ops.object.modifier_apply(modifier='dec')
    skin.data.shade_smooth()
    skin.data.materials.append(M_dragon('skin'))
    # 面の向き（法線）は玉の場の傾きから計算する：三角形を減らしても、トゥーンの影の境目がきれいに出る
    surf = mb_surf(stiff)
    nrms = []
    for v in skin.data.vertices:
        g = Vector((0, 0, 0))
        for c, r, _ in E:
            R = [ri / surf for ri in r]
            d = [(v.co[i] - c[i]) / R[i] for i in range(3)]
            d2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2]
            if d2 >= 1:
                continue
            k = stiff * 3 * (1 - d2) ** 2 * 2
            g += Vector((k * d[0] / R[0], k * d[1] / R[1], k * d[2] / R[2]))
        nrms.append(g.normalized() if g.length > 1e-9 else Vector((0, 0, 1)))
    # 口のまわり（鼻先の下・ほおの下）は影を出さない（本人の決定 2026-12-19「2. 口まわりの影なし」）：
    # 面の向きを光の側（前やや上）へ寄せる。あわせて、鼻先とほおのくぼみに出る輪郭線（口の下の黒い弧）も消す。
    # 輪郭線は MToon の「輪郭線の太さの絵」で弱める：UV の u に太さの割合（0.25＝なし〜0.75＝そのまま）を入れ、
    # inject_mtoon が 2×1 の白黒の絵を dragon_skin に書き足す
    mc, mr = Vector(MOUTH_C), Vector(MOUTH_R)
    up = Vector((0, -0.89, 0.45)).normalized()
    uvf = []
    for i, v in enumerate(skin.data.vertices):
        q = v.co - mc
        d = Vector((q.x / mr.x, q.y / mr.y, q.z / mr.z)).length
        uvf.append(0.0 if d < 0.9 else 1.0 if d > 1.3 else (d - 0.9) / 0.4)
        if d >= 1.25:
            continue
        n = nrms[i]
        if n.z > 0.3 and -n.y < 0.5:
            continue   # 上を向いた所（頭の上など）はそのまま
        w = 1.0 if d < 0.8 else 1 - (d - 0.8) / 0.45
        nrms[i] = n.lerp(up, w * 0.85).normalized()
    skin.data.normals_split_custom_set_from_vertices(nrms)
    uvl = skin.data.uv_layers.new(name='UVMap')
    for loop in skin.data.loops:
        uvl.data[loop.index].uv = (0.25 + 0.5 * uvf[loop.vertex_index], 0.5)
    # 重み：各要素の場の強さを骨ごとに足して割る（つなぎ目で自然にまざる）
    vgs = {n: skin.vertex_groups.new(name=n) for n in sorted(set(e[2] for e in E))}
    for v in skin.data.vertices:
        w = {}
        for c, r, bn in E:
            f = mb_field(v.co, c, r, stiff)
            if f > 0:
                w[bn] = w.get(bn, 0.0) + f * f
        if not w:
            c, r, bn = min(E, key=lambda e: (v.co - Vector(e[0])).length / max(e[1]))
            w = {bn: 1.0}
        top = sorted(w.items(), key=lambda kv: -kv[1])[:3]
        s3 = sum(x for _, x in top)
        for bn, x in top:
            vgs[bn].add([v.index], x / s3, 'REPLACE')
    groups.append((skin, None))   # 重みはつけ済み
    from mathutils.bvhtree import BVHTree
    bvh = BVHTree.FromPolygons([v.co.copy() for v in skin.data.vertices], [tuple(p.vertices) for p in skin.data.polygons])

    def hit(origin, direction):
        loc, nrm, _, _ = bvh.ray_cast(Vector(origin), Vector(direction).normalized())
        return loc, nrm
    # 胴だけの形（おなかの板を貼るとき、前にある前足に当たらないように）
    trunk = metaball_mesh('d_trunk', [e for e in E if e[2] in ('body', 'chest')], 0.0025, stiff)
    bvh_trunk = BVHTree.FromPolygons([v.co.copy() for v in trunk.data.vertices], [tuple(p.vertices) for p in trunk.data.polygons])
    bpy.data.objects.remove(trunk, do_unlink=True)

    def hit_belly(origin, direction):
        lf, nf, _, _ = bvh.ray_cast(Vector(origin), Vector(direction).normalized())
        lt, nt, _, _ = bvh_trunk.ray_cast(Vector(origin), Vector(direction).normalized())
        if lt is not None and (lf is None or (lt - lf).length > 0.003):
            return lt, nt
        return lf, nf

    def decal(name, outline_uv, frame, lift, material, bone, color_fn=None, rings=(0.5, 1.0), center=None, hitf=None):
        """平らな形（u,v の輪郭）を体の表面に貼る（光線で表面に合わせ、少し浮かせる）"""
        C, n, U, V = frame
        cu = center or (sum(p[0] for p in outline_uv) / len(outline_uv), sum(p[1] for p in outline_uv) / len(outline_uv))
        bm = bmesh.new()
        col_vals = []

        def put(u, v):
            P0 = C + U * u + V * v + n * 0.03
            loc, nr = (hitf or hit)(P0, -n)
            if loc is None:
                loc, nr = C + U * u + V * v, n
            col_vals.append(color_fn(u, v) if color_fn else (1, 1, 1))
            return bm.verts.new(loc + nr * lift)
        cv = put(*cu)
        rv = [[put(cu[0] + (p[0] - cu[0]) * t, cu[1] + (p[1] - cu[1]) * t) for p in outline_uv] for t in rings]
        m = len(outline_uv)
        for i in range(m):
            bm.faces.new([cv, rv[0][i], rv[0][(i + 1) % m]])
            for j in range(len(rv) - 1):
                bm.faces.new([rv[j][i], rv[j + 1][i], rv[j + 1][(i + 1) % m], rv[j][(i + 1) % m]])
        bm.normal_update()
        if sum(f.normal.dot(n) for f in bm.faces) < 0:
            for f in bm.faces:
                f.normal_flip()
        me = bpy.data.meshes.new(name)
        bm.to_mesh(me)
        bm.free()
        o = bpy.data.objects.new(name, me)
        bpy.context.collection.objects.link(o)
        _new(o, name, material)
        ca_ = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        for i, cval in enumerate(col_vals):
            ca_.data[i].color = (cval[0], cval[1], cval[2], 1.0)
        add(o, bone)
        return o

    def decal_strip(name, upper_uv, lower_uv, frame, lift, material, bone):
        """上のふちと下のふち（同じ点の数）の間を埋める帯（つや・まつげの線など、へこんだ形用）"""
        C, n, U, V = frame
        bm = bmesh.new()

        def put(u, v):
            loc, nr = hit(C + U * u + V * v + n * 0.03, -n)
            if loc is None:
                loc, nr = C + U * u + V * v, n
            return bm.verts.new(loc + nr * lift)
        up = [put(*q) for q in upper_uv]
        lo = [put(*q) for q in lower_uv]
        for i in range(len(up) - 1):
            bm.faces.new([lo[i], lo[i + 1], up[i + 1], up[i]])
        bm.normal_update()
        if sum(f.normal.dot(n) for f in bm.faces) < 0:
            for f in bm.faces:
                f.normal_flip()
        me = bpy.data.meshes.new(name)
        bm.to_mesh(me)
        bm.free()
        o = bpy.data.objects.new(name, me)
        bpy.context.collection.objects.link(o)
        _new(o, name, material)
        add(o, bone)
        return o

    def frame_at(origin, direction=(0, 1, 0)):
        loc, nrm = hit(origin, direction)
        U = Vector((0, 0, 1)).cross(nrm).normalized()
        if U.x < 0:
            U = -U
        V = nrm.cross(U).normalized()
        if V.z < 0:
            V = -V
        return (loc, nrm, U, V)

    def ellipse_segment(a, b, cx, cy, cut, upper, rot=0.0, n=24):
        """楕円を横の線（中心からの高さ cut×b）で切った上側（upper）か下側の形"""
        t0 = math.asin(max(-1.0, min(1.0, cut)))
        t1, t2 = (t0, math.pi - t0) if upper else (math.pi - t0, 2 * math.pi + t0)
        pts = []
        for k in range(n + 1):
            t = t1 + (t2 - t1) * k / n
            x, y = a * math.cos(t), b * math.sin(t)
            pts.append((cx + x * math.cos(rot) - y * math.sin(rot), cy + x * math.sin(rot) + y * math.cos(rot)))
        return pts

    def ellipse(a, b, cx=0.0, cy=0.0, n=40, rot=0.0, top_boost=0.0):
        pts = []
        for k in range(n):
            t = 2 * math.pi * k / n
            x, y = a * math.cos(t), b * math.sin(t)
            if top_boost and y > 0:
                y += top_boost * (math.sin(t) ** 2)
            xr = x * math.cos(rot) - y * math.sin(rot)
            yr = x * math.sin(rot) + y * math.cos(rot)
            pts.append((cx + xr, cy + yr))
        return pts

    # アニメ風の目：濃い縁（上は太いまつげの線）・赤い瞳（上は暗く下は明るい）・縦長の瞳孔・白い光2つ
    eye_centers = {}
    for sx, side in ((1, 'L'), (-1, 'R')):
        fr = frame_at((sx * 0.0185, -0.2, 0.113))
        eye_centers[side] = fr[0]
        a, b, tilt = 0.0086, 0.0108, -sx * 0.10
        decal('d_eye_rim_' + side, ellipse(a + 0.0006, b + 0.0006, 0, 0.0, rot=tilt), fr, 0.0003, M_dragon('eye_rim'), 'eye.' + side)
        # 上のまつげの太い線（目じりで少し外へはねる）
        upper, lower = [], []
        for k in range(25):
            t = math.radians(8 + 172 * k / 24) if sx > 0 else math.radians(172 - 172 * k / 24)
            th = 0.0006 + 0.0016 * math.sin(math.pi * k / 24) ** 0.7
            ex = 0.0018 if ((sx > 0 and k == 0) or (sx < 0 and k == 24)) else 0.0
            r_out = (math.cos(t) * (a + 0.0006 + th + ex * 0.4), math.sin(t) * (b + 0.0006 + th) + ex)
            r_in = (math.cos(t) * (a * 0.9), math.sin(t) * (b * 0.88))
            rot_ = lambda q: (q[0] * math.cos(tilt) - q[1] * math.sin(tilt), q[0] * math.sin(tilt) + q[1] * math.cos(tilt))
            upper.append(rot_(r_out))
            lower.append(rot_(r_in))
        decal_strip('d_eye_lash_' + side, upper, lower, fr, 0.00118, M_dragon('eye_rim'), 'eye.' + side)
        # 閉じた目の線（頭の骨につく。開いているときは目の下に隠れ、目が奥へ引っこむと見える）
        cu_, cl_ = [], []
        for k in range(17):
            uu = (-1 + 2 * k / 16) * (a + 0.0002)
            vv0 = -0.0012 + 0.0024 * (uu / a) ** 2 * 0.55
            th = 0.0005 + 0.0007 * math.sin(math.pi * k / 16)
            cu_.append((uu, vv0 + th * 0.5))
            cl_.append((uu, vv0 - th * 0.5))
        decal_strip('d_eye_closed_' + side, cu_, cl_, fr, 0.0002, M_dragon('eye_rim'), 'head')
        ia, ib, icy = a * 0.84, b * 0.86, -0.0006
        decal('d_eye_iris_' + side, ellipse(ia, ib, 0, icy, rot=tilt), fr, 0.00055, M_dragon('eye_iris'), 'eye.' + side)
        # 瞳の上は暗い赤、下は明るい赤（アニメの目の塗り分け。MToon は頂点の色を使わないので形で塗る）
        decal('d_eye_iris_top_' + side, ellipse_segment(ia, ib, 0, icy, 0.32, True, rot=tilt), fr, 0.00066, M_dragon('eye_iris_top'), 'eye.' + side, rings=(1.0,))
        decal('d_eye_iris_low_' + side, ellipse_segment(ia * 0.97, ib * 0.97, 0, icy, -0.4, False, rot=tilt), fr, 0.00066, M_dragon('eye_iris_low'), 'eye.' + side, rings=(1.0,))
        decal('d_eye_pupil_' + side, ellipse(a * 0.26, b * 0.6, 0, 0.0003, rot=tilt, n=24), fr, 0.0008, M_dragon('eye_pupil'), 'eye.' + side)
        decal('d_eye_hl_' + side, ellipse(0.0026, 0.0032, -0.0026, 0.0042, n=20), fr, 0.00105, M_dragon('eye_hl'), 'eye.' + side, rings=(1.0,))
        decal('d_eye_hl2_' + side, ellipse(0.0012, 0.0012, 0.0029, -0.0045, n=14), fr, 0.00105, M_dragon('eye_hl'), 'eye.' + side, rings=(1.0,))
        decal('d_eye_hl3_' + side, ellipse(0.0007, 0.0007, 0.0032, 0.0036, n=12), fr, 0.00105, M_dragon('eye_hl'), 'eye.' + side, rings=(1.0,))
    # 鼻の穴と口（小さく）
    for sx in (1, -1):
        fr = frame_at((sx * 0.0068, -0.2, 0.1))
        decal('d_nostril', ellipse(0.0014, 0.0009, n=14, rot=sx * 0.5), fr, 0.0003, M_dragon('line'), 'head', rings=(1.0,))
    fr = frame_at((0, -0.2, 0.0905))
    mouth = []
    for k in range(17):
        u = -0.0075 + 0.015 * k / 16
        mouth.append((u, 0.0018 * math.cos(u / 0.0075 * 2 * math.pi) - 0.0012 - 0.0012 * (u / 0.0075) ** 2))
    band = [(u, v + 0.00045) for u, v in mouth] + [(u, v - 0.00045) for u, v in reversed(mouth)]
    decal('d_mouth', band, fr, 0.0003, M_dragon('line'), 'head', rings=(1.0,), center=(0.0, -0.0012))
    # ほおの淡い赤み（だ円＋斜めの短い線3本）
    for sx in (1, -1):
        fr = frame_at((sx * 0.033, -0.2, 0.097))
        decal('d_blush', ellipse(0.006, 0.0036, n=24), fr, 0.0004, M_dragon('blush'), 'head', rings=(1.0,))
        for k in (-1, 0, 1):
            cu = k * 0.0026
            ln = [(cu - 0.0011, -0.0014), (cu + 0.0011, 0.0014)]
            up_ = [(x - 0.00035, y) for x, y in ln]
            lo_ = [(x + 0.00035, y) for x, y in ln]
            decal_strip('d_blush_line', up_, lo_, fr, 0.0006, M_dragon('blush_line'), 'head')

    # 帯状のつや（キャラの髪と同じ描き方）：頭の上と背中に、毛先のようにぎざぎざの帯と、明るい細い筋
    def sheen(name, origin_dir, center, half_u, v0, thick, bone, bend=0.009, streaks=5):
        dvec = Vector(origin_dir).normalized()
        frs = frame_at(Vector(center) + dvec * 0.2, -dvec)
        n_ = 28
        edge_u = lambda k: -half_u + 2 * half_u * k / n_
        top = lambda u_: v0 - bend * (u_ / half_u) ** 2
        thk = lambda u_: thick * max(0.0, 1 - (u_ / half_u) ** 2) ** 0.7
        up_ = [(edge_u(k), top(edge_u(k))) for k in range(n_ + 1)]
        lo_ = [(edge_u(k), top(edge_u(k)) - thk(edge_u(k))) for k in range(n_ + 1)]
        decal_strip(name, up_, lo_, frs, 0.0005, M_dragon('sheen'), bone)
        # 明るい細い筋（帯を横切る短い線。毛の流れのように少し斜め）
        for j in range(streaks):
            cu = -half_u * 0.62 + half_u * 1.24 * j / max(1, streaks - 1)
            ln_ = 0.55 + 0.35 * ((j * 7) % 3) / 2
            t0, t1 = top(cu) - thk(cu) * 0.08, top(cu) - thk(cu) * ln_
            m_ = 6
            spine = [(cu + 0.0012 * (k / m_), t0 + (t1 - t0) * k / m_) for k in range(m_ + 1)]
            wdt = [0.00045 * math.sin(math.pi * (k + 0.5) / (m_ + 1)) for k in range(m_ + 1)]
            decal_strip(name + '_hi', [(u_ - w_, v_) for (u_, v_), w_ in zip(spine, wdt)], [(u_ + w_, v_) for (u_, v_), w_ in zip(spine, wdt)], frs, 0.0007, M_dragon('sheen_hi'), bone)
    # 帯状のつやは本人の希望で外した（カチューシャのように見えるため）。戻すときは次の2行を生かす
    # sheen('d_sheen_head', (0, -0.68, 0.73), (0, -0.04, 0.108), 0.034, 0.012, 0.0085, 'head', bend=0.011)
    # sheen('d_sheen_back', (0, 0.55, 0.84), (0, 0.008, 0.046), 0.026, 0.004, 0.006, 'body', bend=0.006, streaks=4)
    # おなか：明るい板を4枚、上下に少しすき間をあけて貼る（すき間の黒い線で、ドラゴンらしい腹の板に）
    fb = (Vector((0, -0.2, 0.047)), Vector((0, -1, 0)), Vector((1, 0, 0)), Vector((0, 0, 1)))
    bounds_z = [0.017, 0.031, 0.045, 0.059, 0.073]
    for i in range(4):
        z0, z1 = bounds_z[i] + 0.0007, bounds_z[i + 1] - 0.0007
        zc, hh = (z0 + z1) / 2, (z1 - z0) / 2
        half_w = 0.021 * math.sqrt(max(0.05, 1 - ((zc - 0.047) / 0.042) ** 2))
        pts = []
        for k in range(36):
            t = 2 * math.pi * k / 36
            c_, s_ = math.cos(t), math.sin(t)
            pts.append((half_w * math.copysign(abs(c_) ** 0.5, c_), zc - 0.047 + hh * math.copysign(abs(s_) ** 0.5, s_)))
        C0 = Vector((0, -0.2, 0.047))
        frb = (C0, Vector((0, -1, 0)), Vector((1, 0, 0)), Vector((0, 0, 1)))
        decal('d_belly_%d' % i, pts, frb, 0.0011, M_dragon('belly'), 'chest' if zc > 0.05 else 'body', rings=(0.5, 1.0), center=(0.0, zc - 0.047), hitf=hit_belly)
    # 小さく丸い角（少し後ろへ反る。先は丸く）
    for sx, side in ((1, 'L'), (-1, 'R')):
        hc = Vector((0, -0.04, 0.108))
        dvec = Vector((sx * 0.42, 0.3, 0.86)).normalized()
        loc, nrm = hit(hc + dvec * 0.2, -dvec)
        back = Vector((0, 1, 0.15)).normalized()
        pts = [loc - dvec * 0.003, loc + dvec * 0.003 + back * 0.0006, loc + dvec * 0.0065 + back * 0.0018, loc + dvec * 0.0095 + back * 0.0034]
        horn = tube('d_horn_' + side, [tuple(p) for p in pts], [0.0064, 0.0058, 0.0048, 0.0038], M_dragon('horn'), sides=14)
        cap = sphere('d_horn_tip', 0.0038, tuple(pts[-1]), M_dragon('horn'), 14, 10)
        add(join([horn, cap], 'd_horn_' + side), 'head')
    # 細い真鍮の首輪：首の表面にそわせて1周
    nc = Vector((0, -0.022, 0.08))
    axis = Vector((0, -0.6, 0.8)).normalized()
    u = Vector((1, 0, 0))
    vv = axis.cross(u).normalized()
    ring = []
    for k in range(40):
        t = 2 * math.pi * k / 40
        d = u * math.cos(t) + vv * math.sin(t)
        loc, nrm = hit(nc, d)
        if loc is None:
            continue
        ring.append(tuple(loc + d * 0.0012))
    add(tube('d_collar', ring, [0.0024] * len(ring), M_dragon('brass'), sides=8, closed=True), 'chest')
    front = Vector(min(ring, key=lambda q: q[1]))
    ch = front + Vector((0, -0.004, -0.008))
    add(cyl('d_charm_bezel', 0.0072, 0.0035, tuple(ch), M_dragon('brass'), verts=24, rot=(math.radians(80), 0, 0)), 'chest')
    add(sphere('d_charm_core', 0.005, tuple(ch + Vector((0, -0.002, -0.0003))), M_dragon('cyan'), 16, 10), 'chest')
    add(tube('d_charm_loop', [tuple(front + Vector((0, 0.0, 0.001))), tuple(front + Vector((0, -0.002, -0.003))), tuple(ch + Vector((0, 0, 0.0062)))],
             [0.001, 0.001, 0.001], M_dragon('brass'), sides=6), 'chest')
    # しっぽの先の歯車の輪
    tdir = (Vector(tail_pts[-1]) - Vector(tail_pts[-2])).normalized()
    tpos = Vector(tail_pts[-2]).lerp(Vector(tail_pts[-1]), 0.45)
    add(gear('d_tail_gear', 0.0082, 0.0016, 8, tuple(tpos), M_dragon('brass'), rot=tdir.to_track_quat('Z', 'Y').to_euler(), tooth=(0.0032, 0.0026, 0.0024)), 'tail3')
    # 翼：前のふちはなめらか、後ろのふちは指の先がとがり、その間が内へ弓なりにへこむ膜（外は黒、内側は深い赤）
    wing_keys = {}
    for sx, side in ((1, 'L'), (-1, 'R')):
        X = lambda x, y, z: Vector((sx * x, y, z))
        S, Wr, P0 = X(0.026, 0.018, 0.086), X(0.068, 0.034, 0.114), X(0.114, 0.07, 0.118)
        F = [X(0.106, 0.08, 0.098), X(0.082, 0.074, 0.082), X(0.054, 0.058, 0.072)]
        B = X(0.03, 0.036, 0.075)
        wing_keys[side] = (S, Wr, P0)
        lead = catmull_open([S, Wr, P0], 8)
        outline = list(lead)
        chain = [P0] + F + [B]
        for i in range(len(chain) - 1):
            A, Bq = chain[i], chain[i + 1]
            ctrl = (A + Bq) / 2 + (Wr - (A + Bq) / 2) * (0.32 if i < len(chain) - 2 else 0.1)
            for k in range(1, 8):
                t = k / 8
                outline.append(A * (1 - t) ** 2 + ctrl * 2 * t * (1 - t) + Bq * t * t)
            outline.append(Bq.copy())
        outline = outline[:-1] + [B.lerp(S, 0.5)]
        hub = Wr + ((sum(outline, Vector()) / len(outline)) - Wr) * 0.3
        nrm = (Wr - S).cross(F[1] - S).normalized()
        if nrm.y < 0:
            nrm = -nrm   # 外（黒）は後ろ向き
        bm = bmesh.new()
        cup = lambda P, t: P + nrm * 0.005 * (1 - t * t) * 0.8
        cv = bm.verts.new(cup(hub, 0))
        ts = (0.34, 0.67, 1.0)
        rv = [[bm.verts.new(cup(hub.lerp(P, t), t)) for P in outline] for t in ts]
        n_ = len(outline)
        for i in range(n_):
            bm.faces.new([cv, rv[0][i], rv[0][(i + 1) % n_]])
            for j in range(len(rv) - 1):
                bm.faces.new([rv[j][i], rv[j + 1][i], rv[j + 1][(i + 1) % n_], rv[j][(i + 1) % n_]])
        bm.normal_update()
        if sum(f.normal.dot(nrm) for f in bm.faces) < 0:
            for f in bm.faces:
                f.normal_flip()
        me = bpy.data.meshes.new('d_wing_' + side)
        bm.to_mesh(me)
        bm.free()
        w = bpy.data.objects.new('d_wing_' + side, me)
        bpy.context.collection.objects.link(w)
        _new(w, 'd_wing_' + side, M_dragon('wing_out'))
        w.data.materials.append(M_dragon('wing_in'))
        sol = w.modifiers.new('thick', 'SOLIDIFY')
        sol.thickness = 0.0014
        sol.material_offset = 1
        sol.offset = 0
        bpy.ops.object.select_all(action='DESELECT')
        w.select_set(True)
        bpy.context.view_layer.objects.active = w
        bpy.ops.object.modifier_apply(modifier='thick')
        arm_ = tube('d_wing_arm_' + side, [tuple(cup(P, 1.0)) for P in lead], [0.0036 - 0.0026 * i / (len(lead) - 1) for i in range(len(lead))], M_dragon('wing_out'), sides=10)
        bones_ = [arm_]
        for Fi in F:
            fp = catmull_open([Wr, Wr.lerp(Fi, 0.5) + nrm * 0.0015, Fi], 5)
            bones_.append(tube('d_wing_finger', [tuple(cup(P, 1.0)) for P in fp], [0.0019 - 0.0013 * i / (len(fp) - 1) for i in range(len(fp))], M_dragon('wing_out'), sides=8))
        # 手首の小さな爪（角と同じ色）
        cl = tube('d_wing_claw', [tuple(Wr), tuple(Wr + X(0.002, -0.004, 0.004)), tuple(Wr + X(0.003, -0.007, 0.0065))], [0.0022, 0.0013, 0.0004], M_dragon('horn'), sides=8)
        bones_.append(cl)
        w = join([w] + bones_, 'd_wing_' + side)
        groups.append((w, ('wing', S, P0, side)))

    # 骨組み
    arm = bpy.data.armatures.new('dragon_rig')
    rig = bpy.data.objects.new('dragon_rig', arm)
    bpy.context.collection.objects.link(rig)
    bpy.ops.object.select_all(action='DESELECT')
    rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode='EDIT')
    eb = arm.edit_bones

    def bone(n, h, t, parent=None, connect=False):
        b = eb.new(n)
        b.head = h
        b.tail = t
        if parent:
            b.parent = eb[parent]
            b.use_connect = connect
        return b

    bone('root', (0, 0, 0), (0, 0, 0.03))
    bone('body', (0, 0.025, 0.045), (0, -0.015, 0.062), 'root')
    bone('chest', (0, -0.015, 0.062), (0, -0.03, 0.08), 'body', True)
    bone('head', (0, -0.03, 0.08), (0, -0.045, 0.15), 'chest', True)
    for sx, side in ((1, 'L'), (-1, 'R')):
        ec = eye_centers[side]
        bone('eye.' + side, tuple(ec), tuple(ec + Vector((0, -0.018, 0))), 'head')
        S_, W_, P_ = wing_keys[side]
        bone('wing.' + side, tuple(S_), tuple(W_), 'chest')
        bone('wing_tip.' + side, tuple(W_), tuple(P_), 'wing.' + side, True)
        bone('leg_f.' + side, (sx * 0.026, -0.03, 0.032), (sx * 0.026, -0.034, 0.008), 'chest')
        bone('leg_h.' + side, (sx * 0.032, 0.03, 0.034), (sx * 0.032, 0.034, 0.008), 'body')
    bone('tail1', (0, 0.045, 0.04), (0, 0.075, 0.031), 'body')
    bone('tail2', (0, 0.075, 0.031), (0.008, 0.103, 0.031), 'tail1', True)
    bone('tail3', (0.008, 0.103, 0.031), tail_pts[-1], 'tail2', True)
    bpy.ops.object.mode_set(mode='OBJECT')

    # 重み：部品ごとに骨（しっぽと翼は位置でなめらかに分ける）
    for o, b in groups:
        bake(o)
        if b is None:
            continue
        names = []
        if isinstance(b, str):
            vg = o.vertex_groups.new(name=b)
            vg.add([v.index for v in o.data.vertices], 1.0, 'REPLACE')
        elif b[0] == 'chain':
            marks = b[1]
            vgs = {n: o.vertex_groups.new(name=n) for _, n in marks}
            for v in o.data.vertices:
                y = v.co.y
                for i, (y0, n) in enumerate(marks):
                    y1 = marks[i + 1][0] if i + 1 < len(marks) else 9
                    if y < y1 or i == len(marks) - 1:
                        nxt = marks[i + 1][1] if i + 1 < len(marks) else None
                        if nxt and y > y1 - 0.01:
                            f = (y - (y1 - 0.01)) / 0.01
                            vgs[n].add([v.index], 1 - f * 0.5, 'REPLACE')
                            vgs[nxt].add([v.index], f * 0.5, 'REPLACE')
                        else:
                            vgs[n].add([v.index], 1.0, 'REPLACE')
                        break
        elif b[0] == 'wing':
            _, S, T, side = b
            g1 = o.vertex_groups.new(name='wing.' + side)
            g2 = o.vertex_groups.new(name='wing_tip.' + side)
            L = (T - S).length
            for v in o.data.vertices:
                f = max(0.0, min(1.0, ((v.co - S).dot((T - S).normalized()) / L - 0.35) / 0.4))
                g1.add([v.index], 1 - f, 'REPLACE')
                g2.add([v.index], f, 'REPLACE')
    # 体以外の部品は頂点の色を白に（three.js は頂点の色を材質の色にかけるので、白なら元の色のまま）
    for o, b in groups:
        if o.type == 'MESH' and 'Col' not in o.data.color_attributes:
            ca_ = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
            for d in ca_.data:
                d.color = (1.0, 1.0, 1.0, 1.0)
    body = join([o for o, _ in groups], 'dragon_body')
    body.parent = rig
    mod = body.modifiers.new('rig', 'ARMATURE')
    mod.object = rig

    # 動き（24コマ／秒）。アプリでは名前で選ぶ：idle・sleep・fly・spin・curl
    fps = 24
    bpy.context.scene.render.fps = fps
    rig.animation_data_create()
    rest = {pb.name: pb.bone.matrix_local.to_3x3() for pb in rig.pose.bones}

    def q(bname, axis, ang):
        """世界の軸のまわりに回す（骨の向きの空間に直す）"""
        a = rest[bname].inverted() @ Vector(axis)
        return Quaternion(a.normalized(), ang)

    def pose(frame, spec):
        """spec: {骨: {'rot': [(軸, 角度), ...], 'loc': (x,y,z), 'scale': (x,y,z)}}。書いていない骨は休みの形"""
        for pb in rig.pose.bones:
            s = spec.get(pb.name, {})
            pb.rotation_mode = 'QUATERNION'
            qq = Quaternion()
            for axis, ang in s.get('rot', []):
                qq = q(pb.name, axis, ang) @ qq
            pb.rotation_quaternion = qq
            loc = s.get('loc', (0, 0, 0))
            # 位置は世界の向きで書いて、骨の空間に直す
            pb.location = rest[pb.name].inverted() @ Vector(loc)
            pb.scale = s.get('scale', (1, 1, 1))
            pb.keyframe_insert('rotation_quaternion', frame=frame)
            pb.keyframe_insert('location', frame=frame)
            pb.keyframe_insert('scale', frame=frame)

    def action(name, keys):
        act = bpy.data.actions.new(name)
        act.use_fake_user = True
        rig.animation_data.action = act
        for f, spec in keys:
            pose(f, spec)
        # 頭と終わりが同じ形になるようにして、くり返しても途切れない
        return act

    X, Y, Z = (1, 0, 0), (0, 1, 0), (0, 0, 1)
    # 目を閉じる：縦につぶし、奥行きも浅くして、白い光の点も目の中に隠す
    blink = {'eye.L': {'loc': (0, 0.005, 0), 'scale': (1, 1, 0.3)}, 'eye.R': {'loc': (0, 0.005, 0), 'scale': (1, 1, 0.3)}}
    closed = {'eye.L': {'loc': (0, 0.005, 0), 'scale': (1, 1, 0.3)}, 'eye.R': {'loc': (0, 0.005, 0), 'scale': (1, 1, 0.3)}}
    wings_folded = {'wing.L': {'rot': [(Y, 0.55)]}, 'wing.R': {'rot': [(Y, -0.55)]}, 'wing_tip.L': {'rot': [(Y, 0.9)]}, 'wing_tip.R': {'rot': [(Y, -0.9)]}}

    def merge(*ds):
        out = {}
        for d in ds:
            for k, v in d.items():
                out.setdefault(k, {}).update(v)
        return out

    # idle：座って息をする・しっぽの先をゆらす・まばたき（2秒）
    action('idle', [
        (1, merge({'chest': {'scale': (1, 1, 1)}, 'tail3': {'rot': [(Z, 0.0)]}})),
        (12, merge({'chest': {'scale': (1.03, 1.03, 1.04)}, 'tail3': {'rot': [(Z, 0.35)]}})),
        (24, merge({'chest': {'scale': (1, 1, 1)}, 'tail3': {'rot': [(Z, 0.0)]}})),
        (30, merge({'chest': {'scale': (1.02, 1.02, 1.03)}, 'tail3': {'rot': [(Z, -0.25)]}})),
        (33, merge(blink, {'chest': {'scale': (1.02, 1.02, 1.03)}})),
        (36, merge({'chest': {'scale': (1.01, 1.01, 1.02)}})),
        (49, merge({'chest': {'scale': (1, 1, 1)}, 'tail3': {'rot': [(Z, 0.0)]}})),
    ])
    # sleep：机のクッションで丸くなって寝る（3秒で1回息）
    curl = merge(wings_folded, closed, {
        'root': {'loc': (0, 0, -0.008)},
        'body': {'rot': [(X, 0.12)]},
        'head': {'rot': [(X, 0.55), (Z, -0.75)]},
        'tail1': {'rot': [(Z, -0.7)]}, 'tail2': {'rot': [(Z, -0.9)]}, 'tail3': {'rot': [(Z, -0.8)]},
        'leg_f.L': {'rot': [(X, -0.9)]}, 'leg_f.R': {'rot': [(X, -0.9)]},
        'leg_h.L': {'rot': [(X, 0.9)]}, 'leg_h.R': {'rot': [(X, 0.9)]},
    })
    action('sleep', [
        (1, merge(curl, {'chest': {'scale': (1, 1, 1)}})),
        (36, merge(curl, {'chest': {'scale': (1.04, 1.04, 1.05)}})),
        (73, merge(curl, {'chest': {'scale': (1, 1, 1)}})),
    ])
    # fly：羽ばたいて浮く（0.67秒で1回羽ばたき）
    tuck = {'leg_f.L': {'rot': [(X, -0.7)]}, 'leg_f.R': {'rot': [(X, -0.7)]}, 'leg_h.L': {'rot': [(X, 0.8)]}, 'leg_h.R': {'rot': [(X, 0.8)]},
            'tail1': {'rot': [(X, -0.25)]}, 'tail2': {'rot': [(X, -0.2)]}}
    up = {'wing.L': {'rot': [(Y, -0.75)]}, 'wing.R': {'rot': [(Y, 0.75)]}, 'wing_tip.L': {'rot': [(Y, -0.35)]}, 'wing_tip.R': {'rot': [(Y, 0.35)]}}
    down = {'wing.L': {'rot': [(Y, 0.6)]}, 'wing.R': {'rot': [(Y, -0.6)]}, 'wing_tip.L': {'rot': [(Y, 0.25)]}, 'wing_tip.R': {'rot': [(Y, -0.25)]}}
    action('fly', [
        (1, merge(tuck, up, {'root': {'loc': (0, 0, 0.06)}})),
        (9, merge(tuck, down, {'root': {'loc': (0, 0, 0.052)}})),
        (17, merge(tuck, up, {'root': {'loc': (0, 0, 0.06)}})),
    ])
    # spin：うれしくて空中で一回転（1秒）。前の向きを軸に横に回る
    spin = []
    for i, f in enumerate((1, 7, 13, 19, 25)):
        ang = 2 * math.pi * i / 4
        spin.append((f, merge(tuck, up if i % 2 == 0 else down, {'root': {'loc': (0, 0, 0.06), 'rot': [((0, -1, 0), ang)]}})))
    action('spin', spin)
    # curl：布団の上で丸くなる（低く平たく、あごを前足にのせて。4秒で1回息）
    flat = merge(wings_folded, closed, {
        'root': {'loc': (0, 0, -0.012)},
        'body': {'scale': (1.06, 1.04, 0.88), 'rot': [(X, 0.05)]},
        'head': {'rot': [(X, 0.75), (Z, 0.5)]},
        'tail1': {'rot': [(Z, 0.8)]}, 'tail2': {'rot': [(Z, 1.0)]}, 'tail3': {'rot': [(Z, 0.9)]},
        'leg_f.L': {'rot': [(X, -1.2)]}, 'leg_f.R': {'rot': [(X, -1.2)]},
        'leg_h.L': {'rot': [(X, 1.1)]}, 'leg_h.R': {'rot': [(X, 1.1)]},
    })
    action('curl', [
        (1, merge(flat, {'chest': {'scale': (1, 1, 1)}})),
        (48, merge(flat, {'chest': {'scale': (1.035, 1.035, 1.04)}})),
        (97, merge(flat, {'chest': {'scale': (1, 1, 1)}})),
    ])
    # 休みの形（座っている）に戻しておく
    rig.animation_data.action = None
    for pb in rig.pose.bones:
        pb.rotation_quaternion = Quaternion()
        pb.location = (0, 0, 0)
        pb.scale = (1, 1, 1)
    r = root('dragon', [rig])
    return r

# ---------- 2. 机と椅子 ----------
def build_desk():
    top, w, d = 0.74, 2.0, 0.95
    wood, wd = M_wood(), M_woodDark()
    # 天板：角の丸い厚板＋下に一回り小さい段（縁に段がついて見える）
    parts = [box('desk_top', (w, d, 0.045), (0, 0, top - 0.0225), wood, r=0.014),
             box('desk_under', (w - 0.06, d - 0.06, 0.03), (0, 0, top - 0.055), wd, r=0.008)]
    # 挽いた脚（ろくろの形）＋真鍮の足先
    leg = [(0.0, 0.03), (0.024, 0.03), (0.03, 0.05), (0.026, 0.09), (0.018, 0.2), (0.016, 0.42), (0.022, 0.52),
           (0.03, 0.56), (0.032, 0.6), (0.032, top - 0.07), (0.0, top - 0.07)]
    foot = [(0.0, 0.0), (0.03, 0.0), (0.036, 0.012), (0.03, 0.03), (0.0, 0.03)]
    legs = []
    for sx in (-1, 1):
        for sy in (-1, 1):
            p = (sx * (w / 2 - 0.08), sy * (d / 2 - 0.08), 0)
            legs.append(lathe('desk_leg', leg, wd, loc=p, verts=14, bev=0.0))
            legs.append(lathe('desk_foot', foot, M_brass(), loc=p, verts=14, bev=0.003))
    woodlegs, brassfeet = legs[0::2], legs[1::2]
    parts.append(join(woodlegs, 'desk_legs'))
    parts.append(join(brassfeet, 'desk_feet'))
    # 前（カメラの側）と横の幕板
    parts.append(box('desk_apron', (w - 0.22, 0.028, 0.11), (0, -d / 2 + 0.08, top - 0.12), wd, r=0.008))
    for sx in (-1, 1):
        parts.append(box('desk_apron_side', (0.028, d - 0.22, 0.11), (sx * (w / 2 - 0.08), 0, top - 0.12), wd, r=0.008))
    # 引き出し（角の丸い板・真鍮の弓形の取っ手）と歯車の飾り
    parts.append(box('desk_drawer', (0.5, 0.03, 0.09), (0.45, -d / 2 + 0.066, top - 0.12), wood, r=0.01))
    parts.append(tube('desk_handle', [(0.39, -d / 2 + 0.05, top - 0.12), (0.41, -d / 2 + 0.032, top - 0.12), (0.49, -d / 2 + 0.032, top - 0.12), (0.51, -d / 2 + 0.05, top - 0.12)], [0.005] * 4, M_brass(), sides=8))
    parts.append(gear('desk_gear', 0.032, 0.005, 10, (-0.55, -d / 2 + 0.064, top - 0.12), M_brass(), rot=(math.pi / 2, 0, 0)))
    # 真鍮の角の金具（丸い角の薄い板）
    for sx in (-1, 1):
        for sy in (-1, 1):
            parts.append(box('desk_corner', (0.07, 0.07, 0.008), (sx * (w / 2 - 0.034), sy * (d / 2 - 0.034), top + 0.004), M_brass(), r=0.003))
    return root('desk', parts)

def build_chair():
    # 肘掛け椅子：ふっくらした張り物（座面・背・肘）を組む。前は -Y、原点は床の真ん中
    leather = mat('leather', C['leather'], rough=0.5)
    seatH, w = 0.48, 0.66
    parts = []
    parts.append(box('chair_base', (w - 0.04, 0.6, 0.16), (0, 0, seatH - 0.1), leather, r=0.035))
    parts.append(puffy('chair_cushion', (w / 2 - 0.1, 0.27, 0.05), (0, -0.03, seatH + 0.0), leather, p=0.28))
    parts.append(puffy('chair_back', (w / 2 - 0.04, 0.1, 0.42), (0, 0.25, seatH + 0.44), leather, p=0.24, rot=(math.radians(-8), 0, 0)))
    parts.append(puffy('chair_top', (w / 2 - 0.02, 0.12, 0.09), (0, 0.27, seatH + 0.82), leather, p=0.45, rot=(math.radians(-8), 0, 0)))
    for sx in (-1, 1):
        # 耳（chair_wing）と縦の真鍮のふち（chair_rim）は、本人の希望でなくした（2026-12-19「肩を押さえているように見える」）
        parts.append(puffy('chair_arm', (0.06, 0.29, 0.075), (sx * (w / 2 - 0.03), -0.01, seatH + 0.12), leather, p=0.32))
        # 肘の前の真鍮の丸い飾り
        parts.append(cyl('chair_arm_disc', 0.04, 0.012, (sx * (w / 2 - 0.03), -0.302, seatH + 0.12), M_brass(), verts=20, rot=(math.pi / 2, 0, 0), bev=0.004))
        for sy in (-1, 1):
            parts.append(lathe('chair_leg', [(0, 0), (0.024, 0), (0.03, 0.03), (0.034, 0.07), (0.028, 0.12), (0.03, seatH - 0.18), (0, seatH - 0.18)], M_woodDark(), loc=(sx * (w / 2 - 0.07), sy * 0.23, 0), verts=12, bev=0.004))
    studs = []
    for i in range(9):
        x = -w / 2 + 0.07 + i * (w - 0.14) / 8
        studs.append(sphere('chair_stud', 0.011, (x, 0.135, seatH + 0.8), M_brass(), 8, 6))
    for sx in (-1, 1):
        for i in range(4):
            studs.append(sphere('chair_stud', 0.009, (sx * (w / 2 - 0.03) + math.cos(i * math.pi / 2) * 0.045, -0.3, seatH + 0.12 + math.sin(i * math.pi / 2) * 0.045), M_brass(), 8, 6))
    parts.append(join(studs, 'chair_studs'))
    return root('chair', parts)

# ---------- 3. 窓枠 ----------
def build_window():
    W, H, fw = 2.2, 1.7, 0.08
    wd, w = M_woodDark(), M_wood()
    parts = [box('win_top', (W + fw * 2, 0.08, fw), (0, 0, H / 2 + fw / 2), wd, r=0.016),
             box('win_bottom', (W + fw * 2, 0.08, fw), (0, 0, -H / 2 - fw / 2), wd, r=0.016)]
    for sx in (-1, 1):
        parts.append(box('win_side', (fw, 0.08, H + fw * 2), (sx * (W / 2 + fw / 2), 0, 0), wd, r=0.016))
    # 内側の細い縁（明るい木。枠に段がついて見える）
    bead = [box('win_bead', (W, 0.02, 0.022), (0, -0.045, H / 2 - 0.011), w, r=0.007),
            box('win_bead', (W, 0.02, 0.022), (0, -0.045, -H / 2 + 0.011), w, r=0.007)]
    for sx in (-1, 1):
        bead.append(box('win_bead', (0.022, 0.02, H), (sx * (W / 2 - 0.011), -0.045, 0), w, r=0.007))
    parts.append(join(bead, 'win_bead'))
    parts.append(box('win_mullion', (0.04, 0.045, H), (0, 0.005, 0), wd, r=0.012))
    parts.append(box('win_transom', (W, 0.045, 0.04), (0, 0.005, 0.12), wd, r=0.012))
    # 窓台：前のふちが丸い厚板＋下の受け
    parts.append(box('win_sill', (W + 0.32, 0.2, 0.045), (0, -0.07, -H / 2 - fw - 0.0225), w, r=0.018))
    parts.append(box('win_sill_under', (W + 0.12, 0.06, 0.05), (0, -0.02, -H / 2 - fw - 0.07), wd, r=0.014))
    # 真鍮の留め金と蝶番
    parts.append(box('win_latch', (0.05, 0.022, 0.08), (0, -0.026, 0.12), M_brass(), r=0.008))
    for sx in (-1, 1):
        for z in (0.55, -0.55):
            parts.append(cyl('win_hinge', 0.013, 0.09, (sx * (W / 2 - 0.012), -0.04, z), M_brass(), verts=12, bev=0.004))
    return root('window', parts)

# ---------- 4. 壁掛け時計（真鍮の歯車＋紫の円＋水色のホログラムの歯車） ----------
def build_clock():
    r = 0.15
    rot = (math.pi / 2, 0, 0)   # 壁に向いて立てる（前は -Y）
    parts = [cyl('clock_face', r, 0.014, (0, 0, 0), mat('clock_navy', C['navy'], rough=0.8), verts=48, rot=rot, bev=0.003)]
    parts.append(torus('clock_rim', r + 0.012, 0.016, (0, -0.006, 0), M_brass(), rot=rot, seg=48, mseg=10))
    # 紫の円（魔法陣。光らせない）：二重の輪と六芒星
    pm = M_purple()
    parts.append(torus('clock_circle_a', 0.122, 0.0025, (0, -0.009, 0), pm, rot=rot, seg=48, mseg=6))
    parts.append(torus('clock_circle_b', 0.094, 0.0022, (0, -0.009, 0), pm, rot=rot, seg=40, mseg=6))
    star = []
    for k in range(2):
        for i in range(3):
            a0 = 2 * math.pi * i / 3 + k * math.pi / 3 + math.pi / 2
            a1 = 2 * math.pi * (i + 1) / 3 + k * math.pi / 3 + math.pi / 2
            p0 = Vector((math.cos(a0) * 0.094, -0.009, math.sin(a0) * 0.094))
            p1 = Vector((math.cos(a1) * 0.094, -0.009, math.sin(a1) * 0.094))
            star.append(tube('clock_star', [tuple(p0), tuple(p1)], [0.0018, 0.0018], pm, sides=6))
    parts.append(join(star, 'clock_hexagram'))
    dots = [sphere('clock_rune', 0.0045, (math.cos(2 * math.pi * i / 12) * 0.108, -0.01, math.sin(2 * math.pi * i / 12) * 0.108), pm, 10, 6) for i in range(12)]
    parts.append(join(dots, 'clock_runes'))
    # 後ろの真鍮の歯車（左下からはみ出す。アプリでゆっくり回す）
    parts.append(gear('clock_gear', 0.06, 0.012, 10, (-0.13, 0.012, -0.12), M_brass(), rot=rot))
    # 水色のホログラムの歯車（前に浮く）
    parts.append(gear('clock_holo', 0.05, 0.003, 8, (0.1, -0.05, 0.1), M_cyanHolo(), rot=rot, tooth=(0.014, 0.012, 0.002)))
    # 針（真鍮の葉の形。アプリで時刻に合わせて回す。原点が中心）
    def hand(name, L, wmax):
        pts = [(0, -0.014), (wmax * 0.5, 0), (wmax, L * 0.55), (0, L), (-wmax, L * 0.55), (-wmax * 0.5, 0)]
        return slab(name, pts, 0.003, M_brass(), loc=(0, -0.016 if name == 'clock_hour' else -0.02, 0), bev=0.0008)
    hour, minute = hand('clock_hour', 0.075, 0.009), hand('clock_min', 0.115, 0.006)
    parts += [hour, minute]
    parts.append(lathe('clock_pin', [(0, -0.024), (0.009, -0.024), (0.011, -0.018), (0.008, -0.012), (0, -0.012)], M_brass(), verts=16, bev=0.001, rot=(-math.pi / 2, 0, 0)))
    return root('clock', parts)

# ---------- 5. タイマー装置（真鍮の台＋水色） ----------
def build_timer():
    parts = [lathe('timer_base', [(0, 0), (0.056, 0), (0.06, 0.006), (0.056, 0.016), (0.048, 0.022), (0, 0.022)], M_brass(), verts=32, bev=0.002),
             lathe('timer_ring', [(0, 0.02), (0.042, 0.02), (0.044, 0.026), (0.038, 0.034), (0, 0.034)], M_brassDark(), verts=28, bev=0.0015)]
    claws = []
    for i in range(3):
        a = 2 * math.pi * i / 3 + math.pi / 6
        claws.append(tube('timer_claw', [(math.cos(a) * 0.04, math.sin(a) * 0.04, 0.03), (math.cos(a) * 0.033, math.sin(a) * 0.033, 0.046), (math.cos(a) * 0.024, math.sin(a) * 0.024, 0.056), (math.cos(a) * 0.019, math.sin(a) * 0.019, 0.055)], [0.0045, 0.004, 0.0032, 0.0026], M_brass(), sides=8))
    parts.append(join(claws, 'timer_claws'))
    parts.append(lathe('timer_core', [(0, 0.034), (0.02, 0.034), (0.021, 0.04), (0.017, 0.046), (0, 0.047)], M_cyanGlow(), verts=24, bev=0.0))
    # 台の斜面に外向きで貼りつく平たい計器（真鍮の縁・クリームの盤面・針）
    a = math.radians(-50)
    gl = (math.cos(a) * 0.055, math.sin(a) * 0.055, 0.012)
    grot = (math.radians(70), 0, math.radians(40))
    out = Vector((math.cos(a), math.sin(a), 0.35)).normalized()
    parts.append(cyl('timer_gauge', 0.0105, 0.003, gl, mat('gauge_face', C['gaugeFace'], rough=0.5), verts=20, rot=grot, bev=0.0006))
    parts.append(torus('timer_gauge_rim', 0.0112, 0.0018, tuple(Vector(gl) + out * 0.0012), M_brass(), rot=grot, seg=20, mseg=6))
    parts.append(box('timer_gauge_needle', (0.0012, 0.0012, 0.008), tuple(Vector(gl) + out * 0.0018), mat('needle', C['needle'], rough=0.5), rot=(math.radians(70), math.radians(35), math.radians(40)), r=0.0003, segs=1))
    return root('timer', parts)

# ---------- 6. 机のランプ（真鍮＋ガラスの球。点くと紫のルーンが薄く光る：アプリで lamp_rune を光らせる） ----------
def build_lamp(name='lamp', scale=1.0):
    b = M_brass()
    s = scale
    parts = [lathe(name + '_base', [(0, 0), (0.09 * s, 0), (0.094 * s, 0.008 * s), (0.086 * s, 0.018 * s), (0.06 * s, 0.026 * s), (0.03 * s, 0.032 * s), (0.016 * s, 0.04 * s), (0, 0.04 * s)], b, verts=32, bev=0.002 * s)]
    parts.append(torus(name + '_rune', 0.075 * s, 0.004 * s, (0, 0, 0.022 * s), mat('rune', 0x2a1d3a, rough=0.5, emit=C['purple'], emit_strength=0.0), seg=36, mseg=6))
    parts.append(tube(name + '_arm', [(0, 0, 0.03 * s), (0.02 * s, 0, 0.2 * s), (0.04 * s, 0, 0.33 * s), (0.1 * s, 0, 0.42 * s), (0.15 * s, 0, 0.44 * s)], [0.01 * s, 0.01 * s, 0.009 * s, 0.009 * s, 0.008 * s], b, sides=10))
    parts.append(lathe(name + '_cap', [(0, 0.41 * s), (0.036 * s, 0.41 * s), (0.03 * s, 0.43 * s), (0.014 * s, 0.45 * s), (0, 0.455 * s)], b, loc=(0.15 * s, 0, 0), verts=20, bev=0.0015 * s))
    parts.append(sphere(name + '_glass', 0.07 * s, (0.15 * s, 0, 0.36 * s), mat('glass', 0xfff2d8, rough=0.05, alpha=0.22), 24, 14))
    parts.append(sphere(name + '_stone', 0.026 * s, (0.15 * s, 0, 0.36 * s), mat('lamp_stone', 0xffb060, rough=0.3, emit=C['lampWarm'], emit_strength=3.0), 4, 2))
    return root(name, parts)

# ---------- 7. ドラゴンの三日月形のクッション ----------
def build_cushion():
    cm = mat('cushion', C['cushion'], rough=0.95)
    rimm = mat('cushion_rim', C['cushionRim'], rough=0.95)
    n = 22
    pts, radii = [], []
    for i in range(n + 1):
        t = i / n
        a = math.radians(-40 + 260 * t)   # 前（-Y）を開けて後ろを回る
        pts.append((math.cos(a) * 0.092, math.sin(a) * 0.08, 0.03))
        radii.append(0.012 + 0.03 * math.sin(math.pi * t) ** 0.8)
    crescent = tube('cushion_crescent', pts, radii, cm, sides=14)
    base = puffy('cushion_base', (0.108, 0.094, 0.016), (0, 0.01, 0.016), rimm, p=0.6, seg=32, rings=10)
    tassel = sphere('cushion_tassel', 0.008, (0.0, 0.123, 0.02), M_brass(), 10, 6)
    return root('cushion', [crescent, base, tassel])

# ---------- 8. ゴーグル（レンズは薄い水色） ----------
def build_goggles():
    b = M_brass()
    lens = mat('goggle_lens', 0xbfefff, metal=0.1, rough=0.08, alpha=0.55)
    parts = []
    for dx in (-0.045, 0.045):
        parts.append(lathe('gog_cup', [(0, 0.004), (0.03, 0.004), (0.034, 0.012), (0.033, 0.03), (0.0, 0.03)], b, loc=(dx, 0, 0), verts=24, bev=0.002))
        parts.append(torus('gog_rim', 0.031, 0.006, (dx, 0, 0.033), b, seg=28, mseg=8))
        parts.append(cyl('gog_lens', 0.029, 0.004, (dx, 0, 0.032), lens, verts=24, bev=0.001))
        for i in range(4):
            a = math.pi / 4 + i * math.pi / 2
            parts.append(sphere('gog_rivet', 0.004, (dx + math.cos(a) * 0.034, math.sin(a) * 0.034, 0.03), b, 8, 6))
    parts.append(tube('gog_bridge', [(-0.016, 0, 0.022), (-0.008, 0, 0.03), (0.008, 0, 0.03), (0.016, 0, 0.022)], [0.004] * 4, b, sides=8))
    strap = torus('gog_strap', 0.1, 0.007, (0, 0.06, 0.006), mat('strap', C['strap'], rough=0.9), seg=36, mseg=8)
    strap.scale = (1, 0.6, 0.35)
    parts.append(strap)
    return root('goggles', parts)

# ---------- 9. 羊皮紙・羽根ペン（羽は深い紫・光らない）・真鍮のインク壺 ----------
def build_writing():
    # 羊皮紙（端が少し巻いた紙）
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=8, y_subdivisions=12, size=1, location=(0, 0, 0))
    p = bpy.context.active_object
    p.scale = (0.26, 0.34, 1)
    bpy.ops.object.transform_apply(scale=True)
    for v in p.data.vertices:
        u = abs(v.co.y) / 0.17
        v.co.z = 0.002 + max(0, u - 0.7) ** 2 * 0.07
    paper = _new(p, 'parchment_sheet', mat('parchment', C['paper'], rough=0.95), smooth=True)
    sol = paper.modifiers.new('t', 'SOLIDIFY')
    sol.thickness = 0.0015
    bpy.ops.object.modifier_apply(modifier='t')
    soften(paper, 0)
    pr = root('parchment', [paper])
    # 羽根ペン（羽は深い紫。軸は象牙色、先は黒）
    fm = mat('quill_feather', C['feather'], rough=0.75)   # 光らせない
    shaft = tube('quill_shaft', [(0, 0, 0), (0, 0, 0.09), (0.004, 0, 0.17)], [0.0025, 0.002, 0.0012], mat('quill_shaft', C['shaft'], rough=0.6), sides=8)
    nib = cyl('quill_nib', 0.0028, 0.02, (0, 0, -0.01), mat('ink', C['ink'], rough=0.2), verts=8, r2=0.0003, rot=(math.pi, 0, 0), bev=0.0004)
    vane = []
    for sx in (1, -1):
        outline = [(0, 0.05), (sx * 0.012, 0.07), (sx * 0.018, 0.11), (sx * 0.014, 0.15), (sx * 0.004, 0.175), (0.003, 0.17)]
        outline = [Vector(q) for q in outline]
        sm = catmull_open(outline, 4)
        vane.append(slab('quill_vane', [(q.x, q.y) for q in sm] if sx < 0 else [(q.x, q.y) for q in reversed(sm)], 0.0009, fm, bev=0.0002))
    qr = root('quill', [shaft, nib, join(vane, 'quill_feather')])
    # インク壺（真鍮。ろくろの形）
    well = [lathe('ink_body', [(0, 0), (0.036, 0), (0.039, 0.006), (0.038, 0.03), (0.032, 0.042), (0.02, 0.048), (0.018, 0.056), (0.021, 0.06), (0.0, 0.06)], M_brass(), verts=24, bev=0.0015),
            cyl('ink_top', 0.014, 0.002, (0, 0, 0.0605), mat('ink', C['ink'], rough=0.2), verts=20, bev=0.0004),
            torus('ink_band', 0.0385, 0.003, (0, 0, 0.014), M_brassDark(), seg=24, mseg=6)]
    wr = root('inkwell', well)
    return [pr, qr, wr]

# ---------- 10. 結晶のパズル（薄紫の透明。完成で水色に光る：アプリで puzzle_shard_* の発光を水色にする） ----------
def build_puzzle():
    shard = mat('puzzle_shard', 0xd9ccff, rough=0.12, emit=C['cyan'], emit_strength=0.0, alpha=0.7)
    parts = []
    # 組み上がった形：縦長の八面体を6つのかけらに分ける（上3つ・下3つ）。結晶なので角は立てたまま
    top, bot, rr = 0.06, -0.06, 0.028
    for k, zt in enumerate((top, bot)):
        for i in range(3):
            a0 = 2 * math.pi * i / 3
            a1 = 2 * math.pi * (i + 1) / 3
            v = [(0, 0, zt), (math.cos(a0) * rr, math.sin(a0) * rr, 0), (math.cos(a1) * rr, math.sin(a1) * rr, 0), (0, 0, 0)]
            f = [(0, 1, 2), (0, 3, 1), (0, 2, 3), (1, 3, 2)] if k == 0 else [(0, 2, 1), (0, 1, 3), (0, 3, 2), (1, 2, 3)]
            o = mesh_from('puzzle_shard_%d' % (k * 3 + i), v, f, shard)
            bpy.ops.object.select_all(action='DESELECT')
            o.select_set(True)
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.origin_set(type='ORIGIN_GEOMETRY', center='MEDIAN')
            o.location.z += 0.07
            parts.append(o)
    parts.append(lathe('puzzle_stand', [(0, 0), (0.03, 0), (0.032, 0.004), (0.026, 0.009), (0.012, 0.01), (0, 0.01)], M_brass(), verts=20, bev=0.001))
    return root('puzzle', parts)

# ---------- 11. 壁棚（結晶・計器・植物） ----------
def build_shelf():
    w = 0.72
    parts = [box('shelf_board', (w, 0.17, 0.03), (0, -0.085, 0), M_woodDark(), r=0.01),
             box('shelf_lip', (w - 0.02, 0.02, 0.016), (0, -0.165, 0.016), M_wood(), r=0.006)]
    for sx in (-1, 1):
        x = sx * (w / 2 - 0.06)
        # 渦巻きの真鍮の受け
        pts = [(x, -0.01, -0.1), (x, -0.01, -0.03), (x, -0.06, -0.018), (x, -0.12, -0.02), (x, -0.13, -0.045), (x, -0.11, -0.06), (x, -0.09, -0.05)]
        parts.append(tube('shelf_bracket', [tuple(q) for q in catmull_open([Vector(q) for q in pts], 3)], [0.006] * 19, M_brass(), sides=8))
    parts.append(sphere('shelf_crystal', 0.04, (-0.22, -0.09, 0.12), mat('crystal_purple', 0xd9ccff, rough=0.15, alpha=0.75), 6, 2, (0.8, 0.8, 1.3)))
    parts.append(lathe('shelf_crystal_base', [(0, 0.015), (0.026, 0.015), (0.028, 0.02), (0.02, 0.03), (0, 0.03)], M_brass(), loc=(-0.22, -0.09, 0), verts=16, bev=0.001))
    parts.append(lathe('shelf_gauge', [(0, 0), (0.05, 0), (0.052, 0.006), (0.048, 0.026), (0.04, 0.03), (0, 0.03)], M_brass(), loc=(0.02, -0.065, 0.065), verts=24, bev=0.002, rot=(math.pi / 2, 0, 0)))
    parts.append(cyl('shelf_gauge_face', 0.036, 0.002, (0.02, -0.096, 0.065), mat('gauge_face', C['gaugeFace'], rough=0.5), verts=24, rot=(math.pi / 2, 0, 0), bev=0.0005))
    parts.append(box('shelf_needle', (0.004, 0.002, 0.03), (0.02, -0.099, 0.075), mat('needle', C['needle'], rough=0.4), r=0.0008, segs=1))
    pot = [lathe('pot', [(0, 0.015), (0.03, 0.015), (0.034, 0.03), (0.04, 0.07), (0.044, 0.076), (0.04, 0.084), (0, 0.084)], mat('pot', C['pot'], rough=0.8), loc=(0.24, -0.08, 0), verts=18, bev=0.002)]
    leafm = mat('leaf', C['leaf'], rough=0.8)
    for i in range(7):
        a = 2 * math.pi * i / 7
        tilt = 0.9 if i % 2 else 0.6
        c = Vector((0.24, -0.08, 0.1)) + Vector((math.cos(a) * 0.028, math.sin(a) * 0.028, 0.02 + 0.02 * (i % 2)))
        leaf = puffy('leaf', (0.034, 0.014, 0.004), tuple(c), leafm, p=0.9, seg=14, rings=6, rot=(0, -tilt, a))
        pot.append(leaf)
    pot.append(puffy('leaf', (0.03, 0.012, 0.004), (0.24, -0.08, 0.15), leafm, p=0.9, seg=14, rings=6, rot=(0, -1.4, 0.4)))
    parts.append(join(pot, 'shelf_plant'))
    return root('shelf', parts)

# ---------- 12. ベッドと毛布 ----------
def build_bed():
    # 原点：ベッドの足側の端の床、壁ぎわ。+X が頭の側（room3d.js の BED.x0〜x1 に合わせる）。前は -Y
    L, D, frameTop, matTop = 2.2, 1.0, 0.42, 0.58
    wd, w = M_woodDark(), M_wood()
    parts = [box('bed_rail_front', (L, 0.05, 0.2), (L / 2, -D + 0.025, frameTop - 0.1), w, r=0.014),
             box('bed_rail_back', (L, 0.05, 0.2), (L / 2, -0.025, frameTop - 0.1), w, r=0.014)]
    # 足の板と頭の板：上が弓なりの板（外形を押し出して角を丸める）
    def board(name, x, h0, h1, thick):
        pts = []
        n = 16
        for i in range(n + 1):
            t = i / n
            y = -D - 0.02 + (D + 0.04) * t
            pts.append((y, h0 + (h1 - h0) * math.sin(math.pi * t) ** 0.7))
        pts += [(0.02, 0.06), (-D - 0.02, 0.06)]
        o = slab(name, pts, thick, w, bev=0.016)
        o.rotation_euler = (0, 0, math.pi / 2)
        o.location = (x, 0, 0)
        return o
    parts.append(board('bed_footboard', -0.035, 0.56, 0.64, 0.05))
    parts.append(board('bed_headboard', L + 0.035, 0.95, 1.06, 0.06))
    # 4本の柱（ろくろの形＋上の玉）
    for (x, top) in ((-0.035, 0.68), (L + 0.035, 1.02)):
        for y in (-D - 0.005, 0.005):
            parts.append(lathe('bed_post', [(0, 0), (0.04, 0), (0.044, 0.03), (0.036, 0.08), (0.034, top - 0.08), (0.04, top - 0.06), (0.044, top - 0.04), (0.02, top - 0.025), (0.03, top - 0.012), (0.032, top + 0.01), (0.024, top + 0.03), (0, top + 0.036)], wd, loc=(x, y, 0), verts=14, bev=0.004))
    # 真鍮の飾り（頭の板の歯車）
    parts.append(gear('bed_gear', 0.07, 0.008, 12, (L + 0.002, -D / 2, 0.8), M_brass(), rot=(0, math.pi / 2, 0)))
    parts.append(box('mattress', (L - 0.01, D - 0.04, matTop - frameTop + 0.02), (L / 2, -D / 2, (frameTop + matTop) / 2 - 0.01), mat('linen', C['linen'], rough=0.95), r=0.05, segs=4))
    parts.append(puffy('pillow', (0.2, 0.3, 0.055), (1.9, -D / 2, matTop + 0.05), mat('pillow', C['pillow'], rough=0.95), p=0.55))
    parts.append(puffy('backrest_pillow', (0.31, 0.25, 0.08), (1.55, -D / 2, matTop + 0.075), mat('pillow_back', 0xe9e0cf, rough=0.95), p=0.6))
    r = root('bed', parts)
    # 毛布（たたんで広げた厚手の1枚。体に合わせた形はアプリが作る。ここでは色・厚み・折り返しの見本）
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=20, y_subdivisions=14, size=1, location=(0, 0, 0))
    b = bpy.context.active_object
    b.scale = (1.4, D + 0.04, 1)
    bpy.ops.object.transform_apply(scale=True)
    hw = (D + 0.04) / 2
    for v in b.data.vertices:
        y = v.co.y / hw
        v.co.z = 0.08 * max(0, 1 - y * y) ** 0.5
        if y < -0.85:
            k = (-0.85 - y) / 0.15
            v.co.z = 0.08 * max(0, 1 - 0.85 ** 2) ** 0.5 * (1 - k) - 0.14 * k * k   # 手前になめらかに垂れる
            v.co.y = -hw * 0.85 - 0.03 * math.sin(k * math.pi / 2)
    bl = _new(b, 'blanket_sheet', mat('blanket', C['blanket'], rough=1.0), smooth=True)
    s = bl.modifiers.new('t', 'SOLIDIFY')
    s.thickness = 0.03
    bpy.ops.object.select_all(action='DESELECT')
    bl.select_set(True)
    bpy.context.view_layer.objects.active = bl
    bpy.ops.object.modifier_apply(modifier='t')
    soften(bl, 0.008, 2, angle=50)
    fold = tube('blanket_fold', [(0.0, -hw - 0.01 + i * (2 * hw + 0.02) / 8, 0.09 * (1 - 0.6 * ((-1 + i / 4) ** 2))) for i in range(9)], [0.032] * 9, mat('blanket_fold', C['blanketFold'], rough=1.0), sides=14)
    fold.scale = (1.4, 1, 0.65)
    fold.location = (0.7, 0, 0)
    br = root('blanket', [bl, fold])
    return [r, br]

# ---------- 12b. 体にかぶさる毛布（布の計算。姿ごとの形はシェイプキー） ----------
# 寝た形の体とベッドの形（three.js で骨を曲げたあとの頂点）を <出力先>/work/collide_<姿>.obj から読み、
# 平らな毛布を上から落として、かぶさった形を作る。姿：sleep（眠る・肩まで）／read（寝る前の読書・胸まで、枕にもたれる）。
# 体の形はキャラ（.vrm）から作るので、別のキャラでは作り直す。work/ も assets-private の中（公開しない）
BLANKET_POSES = ('sleep', 'read')
BLANKET_GRID = (56, 40)          # 長さ（足→頭）×幅の分け目
BLANKET_FRAMES = 70
DEBUG_CLOTH = False

def _blanket_drop(kind, meta, wd):
    bpy.ops.wm.obj_import(filepath=os.path.join(wd, 'collide_%s.obj' % kind))
    col = bpy.context.selected_objects[0]
    col.name = 'collide_' + kind
    _apply(col, rotation=True, scale=True)   # 読み込みの向きの直しを形に焼き込む
    cm = col.modifiers.new('c', 'COLLISION')
    col.collision.thickness_outer = 0.006
    try:
        col.collision.use_culling = False   # 面の裏表に関係なくぶつかる
    except Exception:
        pass
    col.collision.cloth_friction = 60.0   # すべり落ちないように（手前に垂れた分に引かれて落ちていた）
    # three（Y が上）→ Blender（Z が上）：x はそのまま、y = -z、z = y
    B = lambda p: Vector((p[0], -p[2], p[1]))
    hips, head = B(meta['hips']), B(meta['head'])
    sh = (B(meta['leftUpperArm']) + B(meta['rightUpperArm'])) / 2
    chest = B(meta['chest'])
    top_x = sh.x - 0.03 if kind == 'sleep' else chest.x + 0.04   # 眠る：肩まで／読書：胸まで
    x0, x1 = 1.84, top_x
    y0, y1 = 0.43, 1.52               # 手前（12cm 垂れる）〜壁ぎわ
    # 落とし始める高さ：かぶせる範囲のいちばん高い所の少し上
    zt = 0.0
    for v in col.data.vertices:
        c = col.matrix_world @ v.co
        if x0 <= c.x <= x1 and y0 <= c.y <= y1:
            zt = max(zt, c.z)
    nx, ny = BLANKET_GRID
    bm = bmesh.new()
    vs = [[bm.verts.new((x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny, zt + 0.03)) for j in range(ny + 1)] for i in range(nx + 1)]
    for i in range(nx):
        for j in range(ny):
            f = bm.faces.new([vs[i][j], vs[i + 1][j], vs[i + 1][j + 1], vs[i][j + 1]])
            f.material_index = 1 if i >= nx - 4 else 0   # 頭の側の端は折り返し（明るい色）
    me = bpy.data.meshes.new('blanket_' + kind)
    bm.to_mesh(me)
    bm.free()
    sheet = bpy.data.objects.new('blanket_' + kind, me)
    bpy.context.collection.objects.link(sheet)
    cl = sheet.modifiers.new('cloth', 'CLOTH')
    st = cl.settings
    st.quality = 8
    st.mass = 0.6
    st.tension_stiffness = 8
    st.compression_stiffness = 8
    st.shear_stiffness = 4
    st.bending_stiffness = 6.0   # 厚手の毛布（細かく折れない）
    st.air_damping = 2.0
    cl.collision_settings.distance_min = 0.006
    cl.collision_settings.collision_quality = 4
    try:
        cl.collision_settings.friction = 60.0
    except Exception:
        pass
    cl.point_cache.frame_start = 1
    cl.point_cache.frame_end = BLANKET_FRAMES
    sc = bpy.context.scene
    sc.frame_start, sc.frame_end = 1, BLANKET_FRAMES
    for f in range(1, BLANKET_FRAMES + 1):
        sc.frame_set(f)
        if DEBUG_CLOTH and f in (2, 5, 10, 20, 40, BLANKET_FRAMES):
            dg = bpy.context.evaluated_depsgraph_get()
            cs = [v.co for v in sheet.evaluated_get(dg).data.vertices]
            print('cloth', kind, f, 'x', round(min(c.x for c in cs), 3), round(max(c.x for c in cs), 3), 'y', round(min(c.y for c in cs), 3), round(max(c.y for c in cs), 3), 'z', round(min(c.z for c in cs), 3), round(max(c.z for c in cs), 3))
    dg = bpy.context.evaluated_depsgraph_get()
    co = [v.co.copy() for v in sheet.evaluated_get(dg).data.vertices]
    sc.frame_set(1)
    # 細かいしわ・ぎざぎざをならす（格子の上下左右の平均へ少し寄せる。2回）
    nx, ny = BLANKET_GRID
    for _ in range(2):
        nco = [c.copy() for c in co]
        for i in range(nx + 1):
            for j in range(ny + 1):
                nb = [co[a * (ny + 1) + b] for a, b in ((i - 1, j), (i + 1, j), (i, j - 1), (i, j + 1)) if 0 <= a <= nx and 0 <= b <= ny]
                avg = sum(nb, Vector((0, 0, 0))) / len(nb)
                k = i * (ny + 1) + j
                nco[k] = co[k].lerp(avg, 0.35)
                nco[k].z = max(nco[k].z, co[k].z)   # 体にめりこまないよう、下へは動かさない
        co = nco
    bpy.data.objects.remove(sheet)
    bpy.data.objects.remove(col)
    return co, (x0, x1, y0, y1)

def build_blanket_fit():
    wd = os.path.join(OUT, 'work')
    with open(os.path.join(wd, 'bed_meta.json'), encoding='utf-8') as f:
        meta = json.load(f)
    shapes = {k: _blanket_drop(k, meta[k], wd)[0] for k in BLANKET_POSES}
    # 基本の形＝眠る形。ほかの姿はシェイプキー（glTF のモーフ。アプリで姿に合わせて切り替える）
    nx, ny = BLANKET_GRID
    bm = bmesh.new()
    base = shapes['sleep']
    vs = [bm.verts.new(c) for c in base]
    for i in range(nx):
        for j in range(ny):
            a = i * (ny + 1) + j
            f = bm.faces.new([vs[a], vs[a + ny + 1], vs[a + ny + 2], vs[a + 1]])
            f.material_index = 1 if i >= nx - 4 else 0
    me = bpy.data.meshes.new('blanket_fit_sheet')
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new('blanket_fit_sheet', me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(mat('blanket', C['blanket'], rough=1.0))
    o.data.materials.append(mat('blanket_fold', C['blanketFold'], rough=1.0))
    # 厚み：上の面と下の面（シェイプキーと一緒に動くよう、押し出しは自分で作る）
    n = len(base)
    def thick(cs):
        mm = bpy.data.meshes.new('t')
        mm.from_pydata([tuple(c) for c in cs], [], [(i * (ny + 1) + j, (i + 1) * (ny + 1) + j, (i + 1) * (ny + 1) + j + 1, i * (ny + 1) + j + 1) for i in range(nx) for j in range(ny)])
        mm.update()
        nrm = [v.normal.copy() for v in mm.vertices]
        bpy.data.meshes.remove(mm)
        return [c - nr * 0.016 for c, nr in zip(cs, nrm)]
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.verts.ensure_lookup_table()
    top = [bm.verts[i] for i in range(n)]
    low = [bm.verts.new(c) for c in thick(base)]
    for f in list(bm.faces):
        ids = [v.index for v in f.verts]
        nf = bm.faces.new([low[k] for k in reversed(ids)])
        nf.material_index = f.material_index
    # ふち（4辺）
    def edge_ring():
        ring = [(0, j) for j in range(ny)] + [(i, ny) for i in range(nx)] + [(nx, j) for j in range(ny, 0, -1)] + [(i, 0) for i in range(nx, 0, -1)]
        return [i * (ny + 1) + j for (i, j) in ring]
    rg = edge_ring()
    for k in range(len(rg)):
        a, b = rg[k], rg[(k + 1) % len(rg)]
        bm.faces.new([top[a], low[a], low[b], top[b]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(me)
    bm.free()
    me.shade_smooth()
    o.shape_key_add(name='Basis')
    for k in BLANKET_POSES:
        if k == 'sleep':
            continue
        sk = o.shape_key_add(name=k)
        cs = shapes[k]
        lo = thick(cs)
        for i in range(n):
            sk.data[i].co = cs[i]
            sk.data[n + i].co = lo[i]
    return root('blanketfit', [o])

# ---------- 13. 手前の小さな丸い机・小さいランプ・本 ----------
def build_bedtable():
    Rr, H = 0.19, 0.52
    parts = [lathe('bt_top', [(0, H - 0.032), (Rr - 0.01, H - 0.032), (Rr, H - 0.022), (Rr, H - 0.008), (Rr - 0.008, H), (0, H)], M_wood(), verts=40, bev=0.004),
             torus('bt_rim', Rr - 0.004, 0.006, (0, 0, H - 0.034), M_brass(), seg=40, mseg=6),
             lathe('bt_post', [(0, 0.06), (0.036, 0.06), (0.04, 0.09), (0.026, 0.14), (0.022, 0.3), (0.03, 0.4), (0.034, 0.45), (0.04, H - 0.03), (0, H - 0.03)], M_woodDark(), verts=16, bev=0.004)]
    feet = []
    for i in range(3):
        a = i * 2 * math.pi / 3
        ca, sa = math.cos(a), math.sin(a)
        pts = [(ca * 0.02, sa * 0.02, 0.1), (ca * 0.07, sa * 0.07, 0.07), (ca * 0.12, sa * 0.12, 0.025), (ca * 0.15, sa * 0.15, 0.012)]
        feet.append(tube('bt_foot', pts, [0.02, 0.017, 0.014, 0.013], M_woodDark(), sides=10))
        feet.append(sphere('bt_toe', 0.016, (ca * 0.152, sa * 0.152, 0.014), M_brass(), 10, 6))
    ft, toes = feet[0::2], feet[1::2]
    parts.append(join(ft, 'bt_feet'))
    parts.append(join(toes, 'bt_toes'))
    t = root('bedtable', parts)
    small = build_lamp('bedlamp', 0.72)
    # 本（閉じた本。おやすみのあと机に置く）
    book = [box('book_cover', (0.15, 0.11, 0.024), (0, 0, 0.012), mat('book_cover', C['bookCover'], rough=0.7), r=0.005),
            box('book_pages', (0.144, 0.102, 0.018), (0.005, 0, 0.012), mat('book_pages', 0xf1e6cf, rough=0.9), r=0.003),
            box('book_band', (0.014, 0.114, 0.027), (-0.05, 0, 0.012), M_brass(), r=0.003)]
    bk = root('book', book)
    return [t, small, bk]

# ---------- 14. 身につける物 ----------
def build_watch():
    # 計器の腕時計（丸い計器＋水色のレンズ。右手首用。原点は文字盤の真ん中、上が +Z）
    parts = [lathe('watch_case', [(0, -0.0045), (0.02, -0.0045), (0.0225, -0.002), (0.0225, 0.003), (0.02, 0.0045), (0, 0.0045)], M_brass(), verts=28, bev=0.0008),
             torus('watch_bezel', 0.0205, 0.0025, (0, 0, 0.0045), M_brassDark(), seg=28, mseg=6),
             cyl('watch_face', 0.017, 0.001, (0, 0, 0.0047), mat('watch_face', 0x18223a, rough=0.4), verts=24, bev=0.0002),
             puffy('watch_lens', (0.018, 0.018, 0.0022), (0, 0, 0.0058), mat('watch_lens', C['cyan'], rough=0.05, emit=C['cyan'], emit_strength=0.4, alpha=0.45), p=0.8, seg=24, rings=8),
             box('watch_needle', (0.002, 0.014, 0.001), (0, 0.004, 0.0054), mat('needle_warm', 0xffc070, rough=0.3, emit=0xffa04a, emit_strength=0.5), r=0.0003, segs=1),
             cyl('watch_crown', 0.003, 0.005, (0.024, 0, 0), M_brass(), verts=10, rot=(0, math.pi / 2, 0), bev=0.0008)]
    band = torus('watch_band', 0.03, 0.004, (0, 0, -0.03), mat('strap', C['strap'], rough=0.9), rot=(math.pi / 2, 0, 0), seg=28, mseg=6)
    band.scale = (1, 1, 2.2)
    parts.append(band)
    return root('watch', parts)

def build_earring():
    # ピアス（真鍮の爪で留めた紫の石。光らない。左耳用。原点は耳に通す所）
    stone = sphere('earring_stone', 0.0045, (0, 0, -0.012), mat('earring_stone', 0x7a4ad0, rough=0.15), 10, 6, (1, 1, 1.3))
    claws = [tube('earring_claw', [(0, 0, -0.016), (math.cos(a) * 0.0048, math.sin(a) * 0.0048, -0.012), (math.cos(a) * 0.003, math.sin(a) * 0.003, -0.008)], [0.0007, 0.0007, 0.0006], M_brass(), sides=6)
             for a in (0, math.pi / 2, math.pi, 3 * math.pi / 2)]
    hook = torus('earring_hook', 0.0035, 0.0006, (0, 0, -0.004), M_brass(), rot=(math.pi / 2, 0, 0), seg=16, mseg=6)
    return root('earring', [stone, join(claws, 'earring_claws'), hook])

BUILDERS = [
    ('dragon', build_dragon), ('desk', build_desk), ('chair', build_chair), ('window', build_window), ('clock', build_clock),
    ('timer', build_timer), ('lamp', lambda: build_lamp('lamp', 1.0)), ('cushion', build_cushion), ('goggles', build_goggles),
    ('writing', build_writing), ('puzzle', build_puzzle), ('shelf', build_shelf), ('bed', build_bed), ('bedtable', build_bedtable),
    ('watch', build_watch), ('earring', build_earring),
]
# 体にかぶさる毛布は、体の形（work/collide_*.obj）があるときだけ作る
if os.path.exists(os.path.join(OUT, 'work', 'bed_meta.json')):
    BUILDERS.append(('blanketfit', build_blanket_fit))

# ---------- 書き出し・数える ----------
def descendants(o):
    out = [o]
    for c in o.children:
        out += descendants(c)
    return out

def tri_count(objs):
    dg = bpy.context.evaluated_depsgraph_get()
    n = 0
    for o in objs:
        if o.type != 'MESH':
            continue
        me = o.evaluated_get(dg).to_mesh()
        me.calc_loop_triangles()
        n += len(me.loop_triangles)
        o.evaluated_get(dg).to_mesh_clear()
    return n

def export_glb(r, path):
    bpy.ops.object.select_all(action='DESELECT')
    for o in descendants(r):
        o.select_set(True)
    kw = dict(filepath=path, export_format='GLB', use_selection=True, export_apply=True, export_yup=True,
              export_animations=True, export_extras=False, export_cameras=False, export_lights=False)
    try:
        bpy.ops.export_scene.gltf(export_animation_mode='ACTIONS', **kw)
    except TypeError:
        bpy.ops.export_scene.gltf(**kw)

def glb_animations(path):
    with open(path, 'rb') as f:
        data = f.read()
    ln = int.from_bytes(data[12:16], 'little')
    js = json.loads(data[20:20 + ln])
    return [a.get('name') for a in js.get('animations', [])], len(js.get('meshes', [])), len(js.get('materials', []))

# ---------- 確認用の画像 ----------
def setup_render():
    sc = bpy.context.scene
    for eng in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT'):
        try:
            sc.render.engine = eng
            break
        except Exception:
            continue
    sc.render.resolution_x = 640
    sc.render.resolution_y = 640
    sc.render.film_transparent = False
    try:
        sc.eevee.taa_render_samples = 24
    except Exception:
        pass
    try:
        sc.view_settings.view_transform = 'Standard'
    except Exception:
        pass
    w = bpy.data.worlds.new('w') if not sc.world else sc.world
    sc.world = w
    try:
        w.use_nodes = True
    except Exception:
        pass
    bg = w.node_tree.nodes.get('Background')
    bg.inputs[0].default_value = (0.05, 0.045, 0.05, 1)
    bg.inputs[1].default_value = 1.0
    # 明かり：上からの白い光・暖かいオレンジの横の光・後ろの弱い光
    def light(name, kind, loc, energy, color, size=1.0):
        ld = bpy.data.lights.new(name, kind)
        ld.energy = energy
        ld.color = color
        if kind == 'AREA':
            ld.size = size
        lo = bpy.data.objects.new(name, ld)
        sc.collection.objects.link(lo)
        lo.location = loc
        lo.rotation_euler = (Vector((0, 0, 0)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
        return lo
    L = [light('key', 'AREA', (2, -3, 4), 380, (1, 0.97, 0.92), 3), light('warm', 'AREA', (-3, -1.5, 1.5), 140, (1, 0.7, 0.45), 2),
         light('rim', 'AREA', (0, 4, 3), 200, (0.8, 0.85, 1), 2)]
    cam_d = bpy.data.cameras.new('cam')
    cam = bpy.data.objects.new('cam', cam_d)
    sc.collection.objects.link(cam)
    sc.camera = cam
    return cam, L

def bounds(objs):
    dg = bpy.context.evaluated_depsgraph_get()
    mn = Vector((1e9, 1e9, 1e9))
    mx = Vector((-1e9, -1e9, -1e9))
    for o in objs:
        if o.type != 'MESH':
            continue
        oe = o.evaluated_get(dg)
        me = oe.to_mesh()
        for v in me.vertices:
            p = oe.matrix_world @ v.co
            mn = Vector((min(mn.x, p.x), min(mn.y, p.y), min(mn.z, p.z)))
            mx = Vector((max(mx.x, p.x), max(mx.y, p.y), max(mx.z, p.z)))
        oe.to_mesh_clear()
    return mn, mx

def shoot(cam, lights, objs, path, view):
    mn, mx = bounds(objs)
    c = (mn + mx) / 2
    size = max((mx - mn).length, 0.02)
    d = Vector((0, -1, 0.25)) if view == 'front' else Vector((0.9, -1, 0.6))
    d.normalize()
    cam.data.lens = 50
    cam.data.clip_start = size * 0.01
    cam.data.clip_end = size * 100
    fov = 2 * math.atan(18 / 50)
    dist = size * 0.55 / math.tan(fov / 2) + size * 0.2
    cam.location = c + d * dist
    cam.rotation_euler = (c - cam.location).to_track_quat('-Z', 'Y').to_euler()
    # 光は物の大きさに合わせて置き直す
    for lo, dirv in zip(lights, (Vector((0.5, -0.8, 1)), Vector((-1, -0.5, 0.4)), Vector((0, 1, 0.8)))):
        lo.location = c + dirv.normalized() * size * 2.5
        lo.rotation_euler = (c - lo.location).to_track_quat('-Z', 'Y').to_euler()
        lo.data.size = size * 1.5
        lo.data.energy = {'key': 90, 'warm': 35, 'rim': 45}[lo.name] * (size * 2.5) ** 2 / 4
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)

def set_visible(objs, on):
    for o in objs:
        o.hide_render = not on
        o.hide_viewport = False

# ---------- 実行 ----------
def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    cam, lights = setup_render()
    report = {}
    built = []   # (名前, ルートの一覧)
    for name, fn in BUILDERS:
        if ONLY and name not in ONLY:
            continue
        global SOFT
        SOFT = name != 'dragon'   # ドラゴン（承認済み）は前の作り方のまま
        res = fn()
        SOFT = False
        roots = res if isinstance(res, list) else [res]
        built.append((name, roots))
    # まず全部を隠す
    for _, roots in built:
        for r in roots:
            set_visible(descendants(r), False)
    for name, roots in built:
        allobjs = [o for r in roots for o in descendants(r)]
        set_visible(allobjs, True)
        files = []
        for r in roots:
            path = os.path.join(MODELS_DIR, r.name + '.glb')
            export_glb(r, path)
            inject_mtoon(path, None if name == 'dragon' else OUTLINE_BY_FILE.get(r.name, OUTLINE_SMALL))
            anims, nmesh, nmat = glb_animations(path)
            files.append({'file': os.path.relpath(path, OUT), 'bytes': os.path.getsize(path), 'tris': tri_count(descendants(r)), 'meshes': nmesh, 'materials': nmat, 'animations': anims})
        mn, mx = bounds(allobjs)
        report[name] = {'files': files, 'size_m': [round(mx.x - mn.x, 3), round(mx.y - mn.y, 3), round(mx.z - mn.z, 3)]}
        shoot(cam, lights, allobjs, os.path.join(RENDERS_DIR, name + '_front.png'), 'front')
        shoot(cam, lights, allobjs, os.path.join(RENDERS_DIR, name + '_angle.png'), 'angle')
        if name == 'dragon':
            rig = bpy.data.objects.get('dragon_rig')
            for act, frame in (('idle', 1), ('sleep', 36), ('fly', 1), ('spin', 7), ('curl', 48)):
                rig.animation_data.action = bpy.data.actions[act]
                bpy.context.scene.frame_set(frame)
                shoot(cam, lights, allobjs, os.path.join(RENDERS_DIR, 'dragon_' + act + '.png'), 'angle')
            rig.animation_data.action = None
            for pb in rig.pose.bones:
                pb.rotation_quaternion = Quaternion()
                pb.location = (0, 0, 0)
                pb.scale = (1, 1, 1)
            bpy.context.scene.frame_set(1)
        set_visible(allobjs, False)
        print('done', name, json.dumps(report[name], ensure_ascii=False))
    # 一部だけ作り直したときは、前の記録に上書きで足す
    rp = os.path.join(OUT, 'report.json')
    if ONLY and os.path.exists(rp):
        with open(rp, encoding='utf-8') as f:
            old = json.load(f)
        old.update(report)
        report = old
    with open(rp, 'w', encoding='utf-8') as f:
        json.dump(report, f, ensure_ascii=False, indent=1)
    if not ONLY:
        overview(cam, lights, built, report)   # 一覧は全部作ったときだけ作り直す

def overview(cam, lights, built, report):
    """全部を並べた1枚（大きさはそろえる。札に実寸）"""
    sc = bpy.context.scene
    n = len(built)
    cols = 4
    rows = (n + cols - 1) // cols
    cell = 1.0
    font = None
    for fp in ('C:/Windows/Fonts/YuGothB.ttc', 'C:/Windows/Fonts/meiryo.ttc'):
        if os.path.exists(fp):
            try:
                font = bpy.data.fonts.load(fp)
                break
            except Exception:
                pass
    labels = {'dragon': 'ドラゴン', 'desk': '机', 'chair': '椅子', 'window': '窓枠', 'clock': '壁掛け時計', 'timer': 'タイマー装置', 'lamp': '机のランプ',
              'cushion': '三日月のクッション', 'goggles': 'ゴーグル', 'writing': '羊皮紙・羽根ペン・インク壺', 'puzzle': '結晶のパズル', 'shelf': '壁棚',
              'bed': 'ベッドと毛布', 'bedtable': '丸い机・小さいランプ・本', 'watch': '計器の腕時計', 'earring': 'ピアス'}
    for i, (name, roots) in enumerate(built):
        allobjs = [o for r in roots for o in descendants(r)]
        set_visible(allobjs, True)
        if name == 'bedtable':
            # 一覧では小さいランプと本を天板にのせて見せる（書き出し済みの .glb は原点のまま）
            roots[1].location = (-0.05, 0.05, 0.52)
            roots[2].location = (0.07, -0.05, 0.52)
            bpy.context.view_layer.update()
        mn, mx = bounds(allobjs)
        size = max(mx.x - mn.x, mx.y - mn.y, mx.z - mn.z, 0.01)
        k = 0.78 * cell / size
        col, row = i % cols, i // cols
        target = Vector((col * cell * 1.15, 0, -row * cell * 1.3))
        c = (mn + mx) / 2
        # 並べるときだけ親を動かす（書き出しのあと）
        x_off = 0.0
        for r in roots:
            # 同じ組の親どうしの位置関係を保つため、位置も原点を中心に同じ倍率で縮める
            r.location = r.location * k
            r.scale = (k, k, k)
        bpy.context.view_layer.update()
        mn2, mx2 = bounds(allobjs)
        c2 = Vector(((mn2.x + mx2.x) / 2, (mn2.y + mx2.y) / 2, mn2.z))
        for r in roots:
            r.location += target - c2
        bpy.ops.object.text_add(location=target + Vector((0, -0.3, -0.16)), rotation=(math.radians(80), 0, 0))
        t = bpy.context.active_object
        sz = report[name]['size_m']
        t.data.body = labels.get(name, name) + '\n' + '×'.join('%.2f' % v for v in sz) + ' m'
        if font:
            t.data.font = font
        t.data.size = 0.085
        t.data.align_x = 'CENTER'
        t.data.materials.append(mat('label', 0xf3e5c4, rough=0.9, emit=0xf3e5c4, emit_strength=0.6))
    mnA = Vector((-0.6, -1, -(rows - 1) * 1.3 - 0.5))
    mxA = Vector(((cols - 1) * 1.15 + 0.6, 1, 1.0))
    c = (mnA + mxA) / 2
    sc.render.resolution_x = 1600
    sc.render.resolution_y = int(1600 * (mxA.z - mnA.z) / (mxA.x - mnA.x)) + 80
    cam.data.type = 'ORTHO'
    cam.data.sensor_fit = 'HORIZONTAL'
    cam.data.ortho_scale = (mxA.x - mnA.x) * 1.05
    cam.location = c + Vector((0, -8, 1.2))
    cam.rotation_euler = (c - cam.location).to_track_quat('-Z', 'Y').to_euler()
    cam.data.clip_end = 100
    for lo, dirv in zip(lights, (Vector((0.5, -0.8, 1)), Vector((-1, -0.5, 0.4)), Vector((0, 1, 0.8)))):
        lo.location = c + dirv.normalized() * 8
        lo.rotation_euler = (c - lo.location).to_track_quat('-Z', 'Y').to_euler()
        lo.data.size = 8
        lo.data.energy = {'key': 1500, 'warm': 600, 'rim': 700}[lo.name]
    sc.render.filepath = os.path.join(RENDERS_DIR, 'overview.png')
    bpy.ops.render.render(write_still=True)

main()
print('STAGE5_DONE', OUT)
