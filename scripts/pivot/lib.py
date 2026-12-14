"""Shared Blender tools for the Western models: scene, materials, mesh helpers, the wheel."""
import math
import bpy
import numpy as np
from mathutils import Vector as V, Matrix

TEX = globals()["TEX"]

# ── scene ────────────────────────────────────────────────────────────────
old = bpy.data.scenes.get("WesternCP600")
if old:
    for o in [] if globals().get("KEEP") else list(old.collection.all_objects):  # KEEP: add to what is there
        bpy.data.objects.remove(o, do_unlink=True)
    sc = old
else:
    sc = bpy.data.scenes.new("WesternCP600")
bpy.context.window.scene = sc
sc.unit_settings.system = "METRIC"

# ── materials ────────────────────────────────────────────────────────────
def image(name, colour=True):
    im = bpy.data.images.load(f"{TEX}/{name}.png", check_existing=True)
    im.reload()
    im.colorspace_settings.name = "sRGB" if colour else "Non-Color"
    return im


def material(name, colour=(1, 1, 1), rough=0.5, metal=0.0, tex=None, orm=None, coat=0.0, double=False, emit=None):
    m = bpy.data.materials.get("CP_" + name) or bpy.data.materials.new("CP_" + name)
    m.use_backface_culling = not double
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    b = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(b.outputs[0], out.inputs[0])
    b.inputs["Base Color"].default_value = (*colour, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if coat:
        b.inputs["Coat Weight"].default_value = coat
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1)
        b.inputs["Emission Strength"].default_value = 1.0
    if tex:
        t = nt.nodes.new("ShaderNodeTexImage")
        t.image = image(tex)
        nt.links.new(t.outputs[0], b.inputs["Base Color"])
    if orm:
        t = nt.nodes.new("ShaderNodeTexImage")
        t.image = image(orm, False)
        s = nt.nodes.new("ShaderNodeSeparateColor")
        nt.links.new(t.outputs[0], s.inputs[0])
        nt.links.new(s.outputs[1], b.inputs["Roughness"])
        nt.links.new(s.outputs[2], b.inputs["Metallic"])
    return m


MAT = {
    "galv": material("galv", tex="galv_color", orm="galv_orm"),
    "steel": material("steel", tex="steel_color", orm="steel_orm"),
    "rubber": material("rubber", rough=0.9, tex="rubber_color"),
    "concrete": material("concrete", rough=0.93, tex="concrete_color"),
    "sign": material("sign", rough=0.35, tex="sign", coat=0.3),
    "face": material("face", rough=0.4, tex="panel_face"),
    "door": material("door", rough=0.28, metal=0.9, tex="door"),
    "black": material("black", (0.012, 0.012, 0.013), 0.55),
    "hose": material("hose", (0.62, 0.075, 0.03), 0.45),
    "conduit": material("conduit", (0.62, 0.02, 0.03), 0.42),
    "white": material("white", (0.74, 0.74, 0.71), 0.42),
    "yellow": material("yellow", (0.8, 0.42, 0.02), 0.45),
    "blue": material("blue", (0.02, 0.10, 0.34), 0.4),
    "cast": material("cast", (0.20, 0.235, 0.27), 0.5, 0.35),
    "bolt": material("bolt", (0.55, 0.56, 0.57), 0.3, 1.0),
    "brass": material("brass", (0.62, 0.42, 0.16), 0.3, 1.0),
    "lens": material("lens", (0.9, 0.42, 0.06), 0.15, emit=(0.5, 0.18, 0.02)),
    "art": material("art", rough=0.42, tex="face_art", coat=0.15),
    "nozzle": material("nozzle", (0.03, 0.32, 0.10), 0.4),
}
REPEAT = {"galv": 0.9, "steel": 0.8, "rubber": 0.7, "concrete": 1.6}  # metres per texture tile


# ── mesh builder: everything is collected per (part, material) and written as one mesh each ──────────
class Part:
    def __init__(self, name, origin=(0, 0, 0), parent=None):
        self.name, self.o, self.parent = name, V(origin), parent
        self.buf = {}

    def put(self, mat, verts, faces, uvs, smooth=True):
        b = self.buf.setdefault(mat, {"v": [], "f": [], "uv": [], "s": []})
        n = len(b["v"])
        b["v"] += [tuple(V(p) - self.o) for p in verts]
        b["f"] += [tuple(i + n for i in f) for f in faces]
        b["uv"] += uvs
        b["s"] += [smooth] * len(faces) if isinstance(smooth, bool) else smooth

    def write(self):
        e = bpy.data.objects.new(self.name, None)
        e.empty_display_size = 0.2
        sc.collection.objects.link(e)
        e.location = self.o - (self.parent.o if self.parent else V())
        if self.parent:
            e.parent = bpy.data.objects[self.parent.name]
        for mat, b in self.buf.items():
            me = bpy.data.meshes.new(f"{self.name}_{mat}")
            me.from_pydata(b["v"], [], b["f"])
            uv = me.uv_layers.new(name="UVMap")
            uv.data.foreach_set("uv", np.array([c for f in b["uv"] for c in f], dtype=np.float32).ravel())
            me.polygons.foreach_set("use_smooth", b["s"])
            me.materials.append(MAT[mat])
            me.update()
            ob = bpy.data.objects.new(me.name, me)
            sc.collection.objects.link(ob)
            ob.parent = e
        return e


def frame(d):
    d = V(d).normalized()
    a = V((0, 0, 1)) if abs(d.z) < 0.95 else V((0, 1, 0))
    s = d.cross(a).normalized()
    return d, s, s.cross(d).normalized()


def sweep(p, mat, path, r, seg=10, caps=True):
    """round tube along a path; r is one radius or one per point"""
    path = [V(q) for q in path]
    rs = r if isinstance(r, (list, tuple)) else [r] * len(path)
    k = REPEAT.get(mat, 1)
    vs, fs, uvs, sm = [], [], [], []
    _, s, u = frame(path[1] - path[0])
    L = 0
    Ls = []
    for i, c in enumerate(path):
        t = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
        s = (s - t * s.dot(t)).normalized()
        u = t.cross(s)
        if i:
            L += (c - path[i - 1]).length
        Ls.append(L)
        for j in range(seg):
            a = 2 * math.pi * j / seg
            vs.append(c + (s * math.cos(a) + u * math.sin(a)) * rs[i])
    R = max(rs)
    wrap = max(1, round(2 * math.pi * R / k * 4)) / 4  # texture follows the real circumference
    for i in range(len(path) - 1):
        for j in range(seg):
            j2 = (j + 1) % seg
            fs.append((i * seg + j, i * seg + j2, (i + 1) * seg + j2, (i + 1) * seg + j))
            a, b = j / seg * wrap, (j + 1) / seg * wrap
            uvs.append([(Ls[i] / k, a), (Ls[i] / k, b), (Ls[i + 1] / k, b), (Ls[i + 1] / k, a)])
            sm.append(True)
    if caps:
        for base, rev in ((0, True), ((len(path) - 1) * seg, False)):
            f = [base + j for j in range(seg)]
            fs.append(tuple(reversed(f)) if rev else tuple(f))
            uvs.append([(math.cos(2 * math.pi * j / seg) * R / k, math.sin(2 * math.pi * j / seg) * R / k) for j in range(seg)])
            sm.append(False)
    p.put(mat, vs, fs, uvs, sm)


def cable(p, mat, pts, r, seg=8, sub=7, ribs=0.0):
    """a cable hanging through the given points (Catmull-Rom, so no kinks); ribs > 0 makes corrugated conduit"""
    q = [V(x) for x in pts]
    q = [q[0] * 2 - q[1]] + q + [q[-1] * 2 - q[-2]]
    out = []
    for i in range(1, len(q) - 2):
        a, b, c, d = q[i - 1 : i + 3]
        for k in range(sub):
            t = k / sub
            out.append(0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3))
    out.append(q[-2])
    if ribs:  # even steps along the curve, radius alternating
        fine, want, run = [out[0]], 0.011, 0.0
        for a, b in zip(out, out[1:]):
            L = (b - a).length
            while run + L >= want:
                a = a + (b - a) * ((want - run) / L)
                L = (b - a).length
                fine.append(a)
                run = 0.0
            run += L
        out = fine
        r = [r + (ribs if i % 2 else 0) for i in range(len(out))]
    sweep(p, mat, out, r, seg)


def tube(p, mat, a, b, r, seg=10):
    sweep(p, mat, [a, b], r, seg)


def box_axes(p, mat, c, ax, ay, az, uv01=None):
    """box from centre and three half-axis vectors. uv01: +ay face carries the full 0..1 image"""
    c, ax, ay, az = V(c), V(ax), V(ay), V(az)
    if ax.cross(ay).dot(az) < 0:
        ax = -ax
        flip = True
    else:
        flip = False
    k = REPEAT.get(mat, 1)
    vs, fs, uvs = [], [], []
    for n, s, t in ((ax, ay, az), (-ax, az, ay), (ay, az, ax), (-ay, ax, az), (az, ax, ay), (-az, ay, ax)):
        i = len(vs)
        vs += [c + n - s - t, c + n + s - t, c + n + s + t, c + n - s + t]
        fs.append((i, i + 1, i + 2, i + 3))
        w, h = s.length * 2 / k, t.length * 2 / k
        uvs.append([(0, 0), (w, 0), (w, h), (0, h)] if w >= h else [(0, 0), (0, w), (h, w), (h, 0)])
    p.put(mat, vs, fs, uvs, False)


def box(p, mat, c, w, d, h):
    box_axes(p, mat, c, (w / 2, 0, 0), (0, d / 2, 0), (0, 0, h / 2))


def bevel_box(p, mat, c, w, d, h, r=0.02):
    """box with softly rounded vertical and top edges (moulded / folded covers)"""
    c = V(c)
    ring = []
    for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        for q in range(4):
            a = math.radians(a0 + q * 30)
            ring.append((sx * (w / 2 - r) + math.cos(a) * r, sy * (d / 2 - r) + math.sin(a) * r))
    n = len(ring)
    k = REPEAT.get(mat, 1)
    levels = [(-h / 2 , 1 - r * 0.6 / max(w, d)), (-h / 2 + r * 0.5, 1), (h / 2 - r, 1), (h / 2 - r * 0.3, 1 - r * 0.6 / max(w, d) * 2), (h / 2, 1 - r * 2.2 / max(w, d) * 2)]
    vs = [c + V((x * s, y * s, z)) for z, s in levels for x, y in ring]
    per = [0]
    for i in range(n):
        per.append(per[-1] + math.dist(ring[i], ring[(i + 1) % n]))
    fs, uvs, sm = [], [], []
    for l in range(len(levels) - 1):
        for i in range(n):
            j = (i + 1) % n
            fs.append((l * n + i, l * n + j, (l + 1) * n + j, (l + 1) * n + i))
            z0, z1 = levels[l][0], levels[l + 1][0]
            uvs.append([(per[i] / k, z0 / k), (per[i + 1] / k, z0 / k), (per[i + 1] / k, z1 / k), (per[i] / k, z1 / k)])
            sm.append(True)
    top = (len(levels) - 1) * n
    fs.append(tuple(top + i for i in range(n)))
    uvs.append([(x / k, y / k) for x, y in ring])
    fs.append(tuple(reversed(range(n))))
    uvs.append([(x / k, y / k) for x, y in reversed(ring)])
    p.put(mat, vs, fs, uvs, sm + [False, False])


def angle(p, a, b, w=0.075, t=0.008, out=(0, 0, 1), side=None, mat="galv"):
    """steel angle (L profile) from a to b: one leg lies along `out`, the other along `side`"""
    a, b = V(a), V(b)
    d = (b - a).normalized()
    o = V(out)
    o = (o - d * o.dot(d)).normalized()
    s = d.cross(o) if side is None else V(side)
    s = (s - d * s.dot(d) - o * s.dot(o)).normalized()
    L = d * (b - a).length / 2
    m = (a + b) / 2
    box_axes(p, mat, m + o * w / 2, L, s * t / 2, o * w / 2)
    box_axes(p, mat, m + s * w / 2, L, o * t / 2, s * w / 2)


def bolt(p, c, d, r=0.016, h=0.014, shank=0.022):
    c, d = V(c), V(d).normalized()
    sweep(p, "bolt", [c, c + d * h], r, 6)
    sweep(p, "bolt", [c + d * h, c + d * (h + shank)], r * 0.5, 6)


def lathe(p, mat, c, axis, prof, seg=32, smooth=True, arc=1.0):
    """profile of (radius, offset along axis) turned round an axis through c"""
    c = V(c)
    d, s, u = frame(axis)
    k = REPEAT.get(mat, 1)
    vs, fs, uvs = [], [], []
    n = len(prof)
    run = [0]
    for i in range(1, n):
        run.append(run[-1] + math.dist(prof[i], prof[i - 1]))
    R = max(r for r, _ in prof)
    wrap = max(1, round(2 * math.pi * R / k))
    for j in range(seg):
        a = 2 * math.pi * j / seg
        e = s * math.cos(a) + u * math.sin(a)
        vs += [c + e * r + d * h for r, h in prof]
    for j in range(seg):
        j2 = (j + 1) % seg
        for i in range(n - 1):
            f = (j * n + i, j2 * n + i, j2 * n + i + 1, j * n + i + 1)
            q = [(j / seg * wrap, run[i] / k), ((j + 1) / seg * wrap, run[i] / k), ((j + 1) / seg * wrap, run[i + 1] / k), (j / seg * wrap, run[i + 1] / k)]
            fs.append(f)
            uvs.append(q)
    p.put(mat, vs, fs, uvs, smooth)


def flange(p, c, axis, r, r_out, t=0.016, bolts=8, seg=24):
    """a bolted pipe joint: two plates and a ring of bolts"""
    d, s, u = frame(axis)
    c = V(c)
    for o in (-1, 1):
        lathe(p, "galv", c + d * o * (t / 2 + 0.002), d, [(r, -t / 2), (r_out, -t / 2), (r_out, t / 2), (r, t / 2)], seg, False)
    for i in range(bolts):
        a = 2 * math.pi * (i + 0.5) / bolts
        q = c + (s * math.cos(a) + u * math.sin(a)) * (r + r_out) / 2 * 1.02
        tube(p, "bolt", q - d * (t + 0.016), q + d * (t + 0.016), 0.011, 6)


# ═════════ wheels: 14.9-24 R1 tyre on a galvanised rim ═════════
WR, WW, RI = 0.63, 0.38, 0.325


def wheel(p, c, out=1):
    """a wheel rolling along Y; `out` is the side (±X) its dish and hub face"""
    c = V(c)
    ax = V((out, 0, 0))
    B = WR - 0.042  # tread base
    half = WW / 2
    prof = []
    side = [(RI + 0.005, half * 0.70), (RI + 0.03, half * 0.82), (RI + 0.09, half * 0.97), (RI + 0.15, half * 1.0), (RI + 0.2, half * 0.97), (B - 0.02, half * 0.88), (B, half * 0.74)]
    prof = side + [(B + 0.006, half * 0.35), (B + 0.008, 0), (B + 0.006, -half * 0.35)] + [(r, -h) for r, h in reversed(side)]
    lathe(p, "rubber", c, ax, prof, 72)
    # bead rings on the sidewalls
    for s in (-1, 1):
        for r, h in ((RI + 0.05, half * 0.895), (RI + 0.175, half * 0.998)):
            lathe(p, "rubber", c, ax, [(r - 0.008, s * (h - 0.002)), (r - 0.004, s * (h + 0.005)), (r + 0.004, s * (h + 0.005)), (r + 0.008, s * (h - 0.002))], 72)
    # chevron lugs: each starts past the centre line and curves back to wrap over the shoulder
    _, sv, uv = frame(ax)
    N = 20
    for s in (-1, 1):
        for k in range(N):
            a0 = 2 * math.pi * (k + (0.5 if s > 0 else 0)) / N
            row = []
            M = 7
            for i in range(M):
                q = i / (M - 1)
                yy = -0.018 + q * (half * 1.0 + 0.018)
                sweepa = a0 - 0.40 * q**0.85
                over = max(0, (q - 0.72) / 0.28)
                rt = WR - 0.010 * q - 0.055 * over**2  # crown, then down the shoulder
                rb = B - 0.012 - 0.07 * over**1.5
                wd = 0.024 + 0.010 * q
                row.append((yy, sweepa, rt, rb, wd))
            vs, fs, uvs = [], [], []
            for yy, a, rt, rb, wd in row:
                for r, da in ((rb, -wd * 1.25), (rt, -wd * 0.85), (rt, wd * 0.85), (rb, wd * 1.25)):
                    ang = a + da / WR
                    vs.append(c + ax * (s * yy) + (sv * math.cos(ang) + uv * math.sin(ang)) * r)
            for i in range(M - 1):
                for j in range(3):
                    f = (i * 4 + j, i * 4 + j + 1, (i + 1) * 4 + j + 1, (i + 1) * 4 + j)
                    uvq = [(i * 0.05 + k * 0.13, j * 0.06), (i * 0.05 + k * 0.13, j * 0.06 + 0.06), (i * 0.05 + 0.05 + k * 0.13, j * 0.06 + 0.06), (i * 0.05 + 0.05 + k * 0.13, j * 0.06)]
                    fs.append(f if s < 0 else tuple(reversed(f)))
                    uvs.append(uvq if s < 0 else list(reversed(uvq)))
            for base, rev in ((0, True), ((M - 1) * 4, False)):
                f = (base, base + 1, base + 2, base + 3)
                rev = rev if s < 0 else not rev
                fs.append(tuple(reversed(f)) if not rev else f)
                uvs.append([(0, 0), (0.06, 0), (0.06, 0.06), (0, 0.06)])
            p.put("rubber", vs, fs, uvs, False)
    # rim: rolled flanges, drop centre, dished disc, hub and nuts
    h = half * 0.72
    rim = [(RI + 0.028, -h - 0.012), (RI + 0.03, -h), (RI, -h + 0.012), (RI - 0.012, -h + 0.05), (RI - 0.05, -0.04), (RI - 0.05, 0.04), (RI - 0.012, h - 0.05), (RI, h - 0.012), (RI + 0.03, h), (RI + 0.028, h + 0.012)]
    lathe(p, "galv", c, ax, rim + [(r - 0.007, o) for r, o in reversed(rim)] + [rim[0]], 56)
    disc = [(RI - 0.052, -0.02), (RI - 0.075, -0.015), (0.2, 0.035), (0.17, 0.045), (0.15, 0.03), (0.0, 0.03)]
    lathe(p, "galv", c, ax, disc + [(r, o - 0.01) for r, o in reversed(disc)] + [disc[0]], 56)
    lathe(p, "cast", c, ax, [(0.09, 0.03), (0.085, 0.075), (0.06, 0.09), (0.0, 0.092)], 28)
    for k in range(8):
        a = 2 * math.pi * k / 8
        q = c + (sv * math.cos(a) + uv * math.sin(a)) * 0.122
        sweep(p, "bolt", [q + ax * 0.03, q + ax * 0.052], 0.016, 6)
        sweep(p, "bolt", [q + ax * 0.052, q + ax * 0.068], 0.009, 6)
    tube(p, "brass", c + sv * (RI - 0.07) + ax * 0.0, c + sv * (RI - 0.07) + ax * 0.06, 0.007, 8)



def finish(parts):
    """write every part, then recalculate normals so closed pieces face out (flat image planes keep their winding)"""
    import bmesh

    for q in parts:
        q.write()
    for o in sc.collection.all_objects:
        if o.type != "MESH" or o.name.split("_")[-1].split(".")[0] in ("sign", "face", "door", "art"):
            continue
        bm = bmesh.new()
        bm.from_mesh(o.data)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(o.data)
        bm.free()
    return sum(sum(len(f.vertices) - 2 for f in o.data.polygons) for o in sc.collection.all_objects if o.type == "MESH")
