# v45：L字の机（desk_l）と丸い椅子（chair_round）。stage5_models.py の道具をそのまま使う
#   blender -b --factory-startup -P v45_models.py -- <出力先> <stage5_models.py のパス>
import sys, os, math
ARGV = sys.argv[sys.argv.index('--') + 1:]
SRC = ARGV[1]
sys.argv = sys.argv[:sys.argv.index('--') + 1] + [ARGV[0], 'desk_l', 'chair_round']
code = open(SRC, encoding='utf-8').read()
code = code.replace("\nmain()\nprint('STAGE5_DONE', OUT)", '\n')
exec(compile(code, SRC, 'exec'))

def rounded(pts, radii, per=8):
    """多角形の角を丸める（radii は角ごとの半径。0 は角のまま）"""
    out = []
    n = len(pts)
    for i in range(n):
        p = Vector(pts[i]); a = Vector(pts[i - 1]); b = Vector(pts[(i + 1) % n])
        r = radii[i]
        if r <= 0:
            out.append((p.x, p.y)); continue
        da = (a - p).normalized(); db = (b - p).normalized()
        ang = math.acos(max(-1, min(1, da.dot(db))))
        t = r / math.tan(ang / 2)
        s = p + da * t; e = p + db * t
        bis = (da + db).normalized()
        c = p + bis * (r / math.sin(ang / 2))
        a0 = math.atan2(s.y - c.y, s.x - c.x); a1 = math.atan2(e.y - c.y, e.x - c.x)
        d = a1 - a0
        while d > math.pi: d -= 2 * math.pi
        while d < -math.pi: d += 2 * math.pi
        for k in range(per + 1):
            q = a0 + d * k / per
            out.append((c.x + r * math.cos(q), c.y + r * math.sin(q)))
    return out

# room3d.js の LAYOUT.ldesk（three の z は Blender の -y）
# 2026-12-20 本人：窓側の板の左に伸びた分は切ってL字に（x0 をキーボード机の外側にそろえる。T字だったときは -1.8）
LONG = (-0.801, 1.7, -1.55, -0.734)
NARROW = (-0.801, -0.351, -0.734, 1.077)

def build_desk_l():
    top, th = 0.74, 0.05
    x0, x1 = LONG[0], LONG[1]
    yb, yf = -LONG[2], -LONG[3]          # 奥（壁）1.55、手前 0.734
    nx0, nx1 = NARROW[0], NARROW[1]
    ye = -NARROW[3]                       # 細い板の先 -1.077
    wood, wd, br = M_wood(), M_woodDark(), M_brass()
    L_ONLY = abs(x0 - nx0) < 1e-6        # L字（長い板の左端＝キーボード机の外側）
    if L_ONLY:
        P = [(x0, yb), (x1, yb), (x1, yf), (nx1, yf), (nx1, ye), (nx0, ye)]
        R_ = [0, 0, 0.05, 0.09, 0.16, 0.16]
    else:
        P = [(x0, yb), (x1, yb), (x1, yf), (nx1, yf), (nx1, ye), (nx0, ye), (nx0, yf), (x0, yf)]
        R_ = [0, 0, 0.05, 0.09, 0.16, 0.16, 0.09, 0.05]
    outline = rounded(P, R_)
    parts = [slab('desk_top', outline, th, wood, loc=(0, 0, top - th / 2), bev=0.012, plane='XY')]
    # 下の一回り小さい段
    inset = 0.035
    if L_ONLY:
        Pi = [(x0 + inset, yb - 0.02), (x1 - inset, yb - 0.02), (x1 - inset, yf + inset), (nx1 - inset, yf + inset), (nx1 - inset, ye + inset), (nx0 + inset, ye + inset)]
        Ri = [0, 0, 0.03, 0.06, 0.13, 0.13]
    else:
        Pi = [(x0 + 0.02, yb - 0.02), (x1 - inset, yb - 0.02), (x1 - inset, yf + inset), (nx1 - inset, yf + inset), (nx1 - inset, ye + inset),
              (nx0 + inset, ye + inset), (nx0 + inset, yf + inset), (x0 + 0.02, yf + inset)]
        Ri = [0, 0, 0.03, 0.06, 0.13, 0.13, 0.06, 0.03]
    parts.append(slab('desk_under', rounded(Pi, Ri), 0.03, wd, loc=(0, 0, top - th - 0.015), bev=0.006, plane='XY'))
    # 挽いた脚と真鍮の足先
    lh = top - th - 0.03
    leg = [(0.0, 0.03), (0.024, 0.03), (0.03, 0.05), (0.026, 0.09), (0.018, 0.2), (0.016, 0.42), (0.022, 0.52),
           (0.03, 0.56), (0.032, 0.6), (0.032, lh), (0.0, lh)]
    foot = [(0.0, 0.0), (0.03, 0.0), (0.036, 0.012), (0.03, 0.03), (0.0, 0.03)]
    spots = [(x0 + 0.08, yb - 0.08), (x1 - 0.08, yb - 0.08), (x1 - 0.08, yf + 0.08),
             (nx0 + 0.08, ye + 0.13), (nx1 - 0.08, ye + 0.13)]
    if not L_ONLY: spots.append((x0 + 0.08, yf + 0.08))
    legs = [lathe('desk_leg', leg, wd, loc=(x, y, 0), verts=14, bev=0.0) for x, y in spots]
    feet = [lathe('desk_foot', foot, br, loc=(x, y, 0), verts=14, bev=0.003) for x, y in spots]
    parts.append(join(legs, 'desk_legs'))
    parts.append(join(feet, 'desk_feet'))
    # 幕板（前と横）
    ah, az = 0.1, top - th - 0.06
    ap = []
    ap.append(box('desk_apron', (x1 - nx1 - 0.2, 0.026, ah), ((x1 + nx1) / 2 + 0.02, yf + 0.06, az), wd, r=0.008))
    if L_ONLY:
        # 左の外側は奥の壁から細い板の先まで一続き
        ap.append(box('desk_apron', (0.026, (yb - ye) - 0.3, ah), (nx0 + 0.06, (yb + ye) / 2, az), wd, r=0.008))
        ap.append(box('desk_apron', (0.026, (yf - ye) - 0.3, ah), (nx1 - 0.06, (yf + ye) / 2 + 0.03, az), wd, r=0.008))
    else:
        ap.append(box('desk_apron', (nx0 - x0 - 0.2, 0.026, ah), ((x0 + nx0) / 2, yf + 0.06, az), wd, r=0.008))
        for sx in (nx0 + 0.06, nx1 - 0.06):
            ap.append(box('desk_apron', (0.026, (yf - ye) - 0.3, ah), (sx, (yf + ye) / 2 + 0.03, az), wd, r=0.008))
    ap.append(box('desk_apron', (0.026, yb - yf - 0.2, ah), (x1 - 0.06, (yb + yf) / 2, az), wd, r=0.008))
    parts.append(join(ap, 'desk_aprons'))
    # 引き出し（長い板の前）と歯車の飾り
    dx = 0.95
    parts.append(box('desk_drawer', (0.5, 0.03, 0.085), (dx, yf + 0.046, az), wood, r=0.01))
    parts.append(tube('desk_handle', [(dx - 0.06, yf + 0.03, az), (dx - 0.04, yf + 0.012, az), (dx + 0.04, yf + 0.012, az), (dx + 0.06, yf + 0.03, az)], [0.005] * 4, br, sides=8))
    parts.append(gear('desk_gear', 0.032, 0.005, 10, (0.3, yf + 0.044, az), br, rot=(math.pi / 2, 0, 0)))
    # 手前のふち（真鍮の細い線）：手前の辺に沿って
    rim_pts = [(x0, yf), (nx0, yf)]
    def edge_tube(pts):
        return tube('desk_rim', [(x, y, top + 0.002) for x, y in pts], [0.006] * len(pts), br, sides=8)
    # 丸めた外形のうち、奥の辺（y=yb）と左の端（x=x0）以外をなぞる
    front = [p for p in outline if p[1] < yb - 1e-6 and p[0] > x0 + 1e-6]
    # 右の端（x1, yb）から始まる順にそろえる
    parts.append(tube('desk_rim', [(x, y, top + 0.002) for x, y in front], [0.006] * len(front), br, sides=8))
    # 真鍮の角の金具（細い板の先の2つ）
    for x in (nx0 + 0.05, nx1 - 0.05):
        parts.append(cyl('desk_corner', 0.028, 0.008, (x, ye + 0.07, top + 0.004), br, verts=20))
    return root('desk_l', parts)

def build_chair_round():
    # room3d.js の buildChair（three の (x, y, z) → Blender の (x, -z, y)）。アプリで 0.8 倍される
    cloth = mat('chair_cloth', 0x8e3a34, rough=0.85)
    dark = mat('chair_metal', 0x2b2420, metal=0.3, rough=0.5)
    br = M_brass()
    def B(x, y, z): return (x, -z, y)
    parts = []
    parts.append(puffy('chair_seat', (0.34, 0.32, 0.1), B(0, 0.47, 0.1), cloth, p=0.62))
    parts.append(puffy('chair_back', (0.38, 0.17, 0.54), B(0, 0.98, -0.18), cloth, p=0.6, rot=(-0.18, 0, 0)))
    parts.append(puffy('chair_head', (0.2, 0.09, 0.1), B(0, 1.38, -0.1), cloth, p=0.7, rot=(-0.18, 0, 0)))
    for sx in (-1, 1):
        parts.append(puffy('chair_arm', (0.07, 0.26, 0.07), B(sx * 0.33, 0.66, 0.05), cloth, p=0.75))
        parts.append(puffy('chair_arm_post', (0.06, 0.06, 0.12), B(sx * 0.33, 0.55, 0.05), cloth, p=0.8))
        parts.append(cyl('chair_arm_disc', 0.035, 0.012, B(sx * 0.33, 0.66, 0.05 + 0.262), br, verts=20, rot=(math.pi / 2, 0, 0), bev=0.004))
    parts.append(cyl('chair_stem', 0.03, 0.34, B(0, 0.22, 0.08), dark, verts=16))
    parts.append(cyl('chair_stem_ring', 0.042, 0.03, B(0, 0.36, 0.08), br, verts=20, bev=0.006))
    parts.append(cyl('chair_base', 0.29, 0.04, B(0, 0.04, 0.08), dark, verts=40, bev=0.012))
    parts.append(torus('chair_base_rim', 0.285, 0.008, B(0, 0.06, 0.08), br, seg=40))
    return root('chair_round', parts)

BUILDERS[:] = [('desk_l', build_desk_l), ('chair_round', build_chair_round)]
OUTLINE_BY_FILE['desk_l'] = 0.0008
OUTLINE_BY_FILE['chair_round'] = 0.0008
main()

# アプリのカメラ（VIEW45）と同じ位置から、机と椅子を置いた絵
sc = bpy.context.scene
desk = bpy.data.objects['desk_l']; chair = bpy.data.objects['chair_round']
for r in (desk, chair):
    set_visible(descendants(r), True)
desk.location = (0, 0, 0); desk.scale = (1, 1, 1); desk.rotation_euler = (0, 0, 0)
chair.location = (0.24, 0.317, 0)
chair.rotation_euler = (0, 0, math.radians(-(51 + 41.58)))
chair.scale = (0.8, 0.8, 0.8)
bpy.context.view_layer.update()
cam = sc.camera
cam.data.type = 'PERSP'
cam.data.sensor_fit = 'VERTICAL'
cam.data.angle = math.radians(41.03)
cam.data.clip_start = 0.02; cam.data.clip_end = 50
cam.location = (-0.719, -0.35, 1.028)
cam.rotation_euler = (Vector((0.598, 1.153, 0.947)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
sc.render.resolution_x = 1280; sc.render.resolution_y = 720
for o in sc.objects:
    if o.type == 'LIGHT':
        o.location = cam.location + Vector((0.5, -0.3, 1.5)) if o.name == 'key' else (Vector((-1, 2, 2)) if o.name == 'warm' else Vector((1.5, 2.5, 2)))
        o.rotation_euler = (Vector((0, 0.8, 0.5)) - o.location).to_track_quat('-Z', 'Y').to_euler()
        o.data.size = 2
        o.data.energy = {'key': 250, 'warm': 120, 'rim': 120}[o.name]
sc.render.filepath = os.path.join(RENDERS_DIR, 'set_camera.png')
bpy.ops.render.render(write_still=True)
cam.location = (-0.2, -2.6, 2.6)
cam.data.angle = math.radians(50)
cam.rotation_euler = (Vector((0, 0.4, 0.4)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
sc.render.filepath = os.path.join(RENDERS_DIR, 'set_above.png')
bpy.ops.render.render(write_still=True)
print('V45_DONE', OUT)
