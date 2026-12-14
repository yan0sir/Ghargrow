"""Blender tools for the CLAAS machines, on top of scripts/pivot/lib.py: paint, bevelled solids, lofted bodywork,
tyres, decals and parts that share one mesh. Machines face +X, the ground is z = 0, the near side is -Y."""
import json
import os

import bmesh

exec(compile(open(os.path.join(globals()["HERE"], "../pivot/lib.py"), encoding="utf-8").read(), "lib.py", "exec"), globals())


def hexc(h):
    c = [((h >> s) & 255) / 255 for s in (16, 8, 0)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c)


MAT.update({
    "lime": material("lime", hexc(0xAFC40E), 0.3, coat=0.5),
    "white": material("paintwhite", hexc(0xEDEEEA), 0.32, coat=0.4),
    "dark": material("dark", hexc(0x3F4346), 0.5, 0.25),
    "plastic": material("plastic", hexc(0x1B1D1E), 0.62),
    "gloss": material("gloss", hexc(0x111314), 0.2, coat=0.4),
    "rim": material("rim", hexc(0xDE3A16), 0.36, coat=0.3),
    "red": material("red", hexc(0xC92A1C), 0.38, coat=0.3),
    "silver": material("silver", hexc(0xB4B8BA), 0.3, 0.9),
    "chrome": material("chrome", hexc(0xE4E6E8), 0.1, 1.0),
    "iron": material("iron", hexc(0x55595C), 0.48, 0.7),
    "tine": material("tine", hexc(0xD8341A), 0.4, 0.2),
    "shaft": material("shaft", hexc(0xEDBE14), 0.42),
    "canvas": material("canvas", hexc(0x4B4F52), 0.9, double=True),
    "tyre": material("tyre", hexc(0x1C1C1C), 0.88),
    "seat": material("seat", hexc(0x3A3F44), 0.95),
    "lamp": material("lamp", hexc(0xF6F6F0), 0.08, emit=(0.55, 0.54, 0.48)),
    "amber": material("amber", hexc(0xF08A12), 0.2, emit=(0.4, 0.13, 0.0)),
    "tail": material("tail", hexc(0xB8120E), 0.2, emit=(0.2, 0.0, 0.0)),
    "screen": material("screen", hexc(0x0C1A20), 0.15, emit=(0.02, 0.1, 0.13)),
    "straw": material("straw", rough=0.95, tex="straw"),
    "grain": material("grain", hexc(0xD9A63C), 0.85),
})
REPEAT["straw"] = 0.8


def _glass():
    m = material("glass", hexc(0x22332F), 0.04, double=True)
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Alpha"].default_value = 0.3
    m.surface_render_method = "BLENDED"
    return m


def _decal():
    m = material("decal", rough=0.38, tex="claas_decal")
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    t = next(n for n in nt.nodes if n.type == "TEX_IMAGE")
    nt.links.new(t.outputs[1], b.inputs["Alpha"])
    m.surface_render_method = "BLENDED"
    return m


MAT["glass"], MAT["decal"] = _glass(), _decal()
RECTS = json.load(open(f"{TEX}/claas_decal.json"))
LOW = globals().get("LOW", False)  # the far-away copies on the homepage: fewer segments
SEG = 0.45 if LOW else 1
sg = lambda n: max(6, int(round(n * SEG)))


# ── solids ───────────────────────────────────────────────────────────────
def dump(p, mat, bm, M=None):
    """add a bmesh to a part, with box-projected texture coordinates"""
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if M:
        bm.transform(M)
    bm.verts.index_update()
    bm.normal_update()
    k = REPEAT.get(mat, 1)
    vs = [v.co.copy() for v in bm.verts]
    fs, uvs = [], []
    for f in bm.faces:
        n = f.normal
        a = max(range(3), key=lambda i: abs(n[i]))
        i, j = ((1, 2), (0, 2), (0, 1))[a]
        fs.append(tuple(v.index for v in f.verts))
        uvs.append([(v.co[i] / k, v.co[j] / k) for v in f.verts])
    p.put(mat, vs, fs, uvs, True)
    bm.free()


def rot(axis, deg):
    return Matrix.Rotation(math.radians(deg), 4, axis)


def rbox(p, mat, c, size, r=0.02, R=None, seg=2):
    """box with rounded edges; R turns it about its centre"""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bm.transform(Matrix.Diagonal((*size, 1)))
    r = min(r, min(size) * 0.45)
    if r > 0.002 and not LOW:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=r, segments=seg, profile=0.5, affect="EDGES")
    dump(p, mat, bm, Matrix.Translation(V(c)) @ (R or Matrix()))


def rounded(pts, seg=5):
    """polygon with a corner radius per point: (x, z[, r])"""
    out, n = [], len(pts)
    seg = 2 if LOW else seg
    for i, q in enumerate(pts):
        c, r = V(q[:2]), (q[2] if len(q) > 2 else 0)
        if not r:
            out.append(tuple(c))
            continue
        a, b = V(pts[i - 1][:2]) - c, V(pts[(i + 1) % n][:2]) - c
        r = min(r, a.length * 0.49, b.length * 0.49)
        a, b = c + a.normalized() * r, c + b.normalized() * r
        for t in range(seg + 1):
            u = t / seg
            out.append(tuple(a * (1 - u) ** 2 + c * 2 * u * (1 - u) + b * u * u))
    return out


def slab(p, mat, pts, y0, y1, r=0.015, plane="xz", at=0.0, R=None, warp=None, seg=2):
    """an outline pushed through from y0 to y1 with softened edges. plane 'xz' extrudes along Y, 'yz' along X, 'xy' along Z"""
    pts = rounded(pts)
    bm = bmesh.new()
    to = {"xz": lambda a, b, t: (a, t, b), "yz": lambda a, b, t: (t, a, b), "xy": lambda a, b, t: (a, b, t)}[plane]
    lo = [bm.verts.new(to(a, b, y0)) for a, b in pts]
    hi = [bm.verts.new(to(a, b, y1)) for a, b in pts]
    n = len(pts)
    bm.faces.new(lo)
    bm.faces.new(hi)
    for i in range(n):
        bm.faces.new((lo[i], lo[(i + 1) % n], hi[(i + 1) % n], hi[i]))
    r = min(r, abs(y1 - y0) * 0.45)
    if r > 0.002 and not LOW:
        rim = [e for e in bm.edges if len({v in lo for v in e.verts}) == 1]
        bmesh.ops.bevel(bm, geom=rim, offset=r, segments=seg, profile=0.5, affect="EDGES", clamp_overlap=True)
    if warp:
        for v in bm.verts:
            v.co = warp(v.co)
    dump(p, mat, bm, R)


def loft(p, mat, rings, caps=True, closed=True):
    """skin through rings of the same number of points"""
    bm = bmesh.new()
    vs = [[bm.verts.new(q) for q in r] for r in rings]
    n = len(rings[0])
    for a, b in zip(vs, vs[1:]):
        for i in range(n if closed else n - 1):
            j = (i + 1) % n
            bm.faces.new((a[i], a[j], b[j], b[i]))
    if caps and closed:
        bm.faces.new(vs[0])
        bm.faces.new(vs[-1])
    dump(p, mat, bm)


def shell(p, mat, f, nu, nv, t=0.02, back=None):
    """a curved panel f(u, v) with thickness t (pushed along the inward normal)"""
    nu, nv = max(2, int(nu * (0.5 if LOW else 1))), max(2, int(nv * (0.5 if LOW else 1)))
    P = [[V(f(i / nu, j / nv)) for j in range(nv + 1)] for i in range(nu + 1)]
    Q = []
    for i in range(nu + 1):
        row = []
        for j in range(nv + 1):
            du = P[min(i + 1, nu)][j] - P[max(i - 1, 0)][j]
            dv = P[i][min(j + 1, nv)] - P[i][max(j - 1, 0)]
            row.append(P[i][j] + du.cross(dv).normalized() * t)
        Q.append(row)
    bm = bmesh.new()
    A = [[bm.verts.new(q) for q in r] for r in P]
    B = [[bm.verts.new(q) for q in r] for r in Q]
    for i in range(nu):
        for j in range(nv):
            bm.faces.new((A[i][j], A[i + 1][j], A[i + 1][j + 1], A[i][j + 1]))
            bm.faces.new((B[i][j], B[i][j + 1], B[i + 1][j + 1], B[i + 1][j]))
    for i in range(nu):
        for j in (0, nv):
            bm.faces.new((A[i][j], A[i + 1][j], B[i + 1][j], B[i][j]))
    for j in range(nv):
        for i in (0, nu):
            bm.faces.new((A[i][j], A[i][j + 1], B[i][j + 1], B[i][j]))
    dump(p, mat, bm)


def rod(p, mat, a, b, r, seg=12, r2=None):
    sweep(p, mat, [a, b], [r, r if r2 is None else r2], sg(seg))


def pipe(p, mat, pts, r, seg=10, sub=6):
    cable(p, mat, pts, r, sg(seg), 3 if LOW else sub)


def ram(p, a, b, r=0.035, f=0.58):
    """hydraulic cylinder: black barrel, chrome rod, eyes"""
    a, b = V(a), V(b)
    d = (b - a).normalized()
    m = a.lerp(b, f)
    rod(p, "gloss", a, m, r, 16)
    rod(p, "iron", m - d * 0.03, m + d * 0.012, r * 1.16, 16)
    rod(p, "chrome", m, b, r * 0.52, 12)
    _, s, _ = frame(d)
    for q in (a, b):
        rod(p, "iron", q - V((0, r * 0.9, 0)), q + V((0, r * 0.9, 0)), r * 0.85, 12)


def spring(p, mat, a, b, R, r, turns, seg=6):
    a, b = V(a), V(b)
    d, s, u = frame(b - a)
    n = int(turns * (6 if LOW else 12))
    sweep(p, mat, [a.lerp(b, i / n) + (s * math.cos(i / n * turns * 6.2832) + u * math.sin(i / n * turns * 6.2832)) * R for i in range(n + 1)], r, seg)


def gear(p, mat, c, axis, r, w, teeth, bore=0.3):
    """spur gear with a web and a bore"""
    d, s, u = frame(axis)
    c = V(c)
    pts = []
    for i in range(teeth):
        for f, k in ((0.0, 0.9), (0.22, 0.9), (0.34, 1.0), (0.64, 1.0), (0.78, 0.9)):
            a = (i + f) / teeth * 2 * math.pi
            pts.append((math.cos(a) * r * k, math.sin(a) * r * k))
    n = len(pts)
    rings = []
    for rad, h in ((bore, -0.5), (None, -0.5), (None, 0.5), (bore, 0.5)):
        row = []
        for i, (x, y) in enumerate(pts):
            if rad:
                q = math.hypot(x, y)
                x, y = x / q * r * rad, y / q * r * rad
            row.append(c + s * x + u * y + d * (h * w))
        rings.append(row)
    bm = bmesh.new()
    vs = [[bm.verts.new(q) for q in row] for row in rings]
    for a in range(4):
        A, B = vs[a], vs[(a + 1) % 4]
        for i in range(n):
            bm.faces.new((A[i], A[(i + 1) % n], B[(i + 1) % n], B[i]))
    dump(p, mat, bm)


def lug_nuts(p, c, axis, r, n, size=0.014, h=0.02, mat="bolt"):
    d, s, u = frame(axis)
    for i in range(n):
        a = 2 * math.pi * i / n
        q = V(c) + (s * math.cos(a) + u * math.sin(a)) * r
        sweep(p, mat, [q, q + d * h], size, 6)


def lathe_(p, mat, c, axis, prof, seg=40):
    lathe(p, mat, c, axis, prof, sg(seg))


def lamp(p, c, d, r=0.055, depth=0.05, mat="lamp"):
    """round work light: black housing, bright ring, lens"""
    c, d = V(c), V(d).normalized()
    lathe_(p, "plastic", c, d, [(0, -depth), (r * 0.9, -depth * 0.7), (r * 1.18, 0), (r * 1.18, 0.012), (r, 0.012), (r, 0.004), (0, 0.004)], 24)
    lathe_(p, mat, c, d, [(0, 0.008), (r * 0.6, 0.007), (r, 0.002), (0, 0.001)], 24)


def decal(p, key, c, w, u=(1, 0, 0), v=(0, 0, 1), h=None):
    """a sticker centred at c: u is its reading direction, v its up direction"""
    x, y, W, H = RECTS[key]
    h = h or w * H / W
    c, u, v = V(c), V(u).normalized() * w / 2, V(v).normalized() * h / 2
    S = 1024
    uv = [(x / S, 1 - (y + H) / S), ((x + W) / S, 1 - (y + H) / S), ((x + W) / S, 1 - y / S), (x / S, 1 - y / S)]
    p.put("decal", [c - u - v, c + u - v, c + u + v, c - u + v], [(0, 1, 2, 3)], [uv], False)


def both(f):
    """run f for the near (-1) and far (+1) side"""
    for s in (-1, 1):
        f(s)


def side_decal(p, key, x, y, z, w, s, tilt=0.0):
    """sticker on a side panel; s = -1 near side, +1 far side (reads correctly on both)"""
    e = V((math.cos(tilt), 0, math.sin(tilt)))
    if s < 0:
        decal(p, key, (x, y - 0.004, z), w, e, (-e.z, 0, e.x))
    else:
        decal(p, key, (x, y + 0.004, z), w, -e, (-e.z, 0, e.x))


# ── wheels, rolling along X; the dish faces the near side (-Y). Mirror an instance for the far side ──────
def agwheel(name, R, W, RI, lugs=22, rib=0.05, deep=0.05, hub=0.12, nuts=10, dish=0.12, rim="rim", sweepback=0.42, parent=None):
    """tractor or flotation tyre on a dished rim: radius, width, rim radius, bars per side, bar height, dish depth"""
    p = Part(name, (0, 0, 0), parent)
    ax = V((0, -1, 0))
    c = V()
    B = R - rib
    h = W / 2
    T = B - RI
    side = [(RI + 0.004, h * 0.72), (RI + 0.03 * T / 0.3, h * 0.8), (RI + T * 0.2, h * 0.93), (RI + T * 0.4, h * 1.0), (RI + T * 0.62, h * 0.995), (RI + T * 0.82, h * 0.93), (B - T * 0.05, h * 0.84), (B, h * 0.74)]
    lathe_(p, "tyre", c, ax, side + [(B + 0.008, h * 0.35), (B + 0.011, 0), (B + 0.008, -h * 0.35)] + [(r, -o) for r, o in reversed(side)], 88)
    if not LOW:
        for s in (-1, 1):
            for f, o, w in ((0.12, 0.872, 0.007), (0.16, 0.9, 0.004), (0.52, 1.0, 0.005), (0.7, 0.975, 0.01)):
                r = RI + T * f
                lathe_(p, "tyre", c, ax, [(r - w, s * (h * o - 0.002)), (r - w * 0.5, s * (h * o + 0.006)), (r + w * 0.5, s * (h * o + 0.006)), (r + w, s * (h * o - 0.002))], 88)
    _, sv, uv = frame(ax)
    M = 4 if LOW else 8
    wd0 = 2 * math.pi * R / lugs * 0.15
    for s in (-1, 1):
        for k in range(lugs):
            a0 = 2 * math.pi * (k + (0.5 if s > 0 else 0)) / lugs
            vs, fs, uvs = [], [], []
            for i in range(M):
                q = i / (M - 1)
                yy = -h * 0.08 + q * h * 1.07
                a1 = a0 - sweepback * q**0.85 * (W / R) / 0.62
                over = max(0, (q - 0.74) / 0.26)
                rt = R - 0.014 * q - T * 0.2 * over**2
                rb = B - 0.015 - T * 0.24 * over**1.5
                wd = wd0 * (1 + 0.35 * q)
                for r, da in ((rb, -wd * 1.3), (rt, -wd * 0.82), (rt, wd * 0.82), (rb, wd * 1.3)):
                    ang = a1 + da / R
                    vs.append(ax * (s * yy) + (sv * math.cos(ang) + uv * math.sin(ang)) * r)
            for i in range(M - 1):
                for j in range(3):
                    fs.append((i * 4 + j, i * 4 + j + 1, (i + 1) * 4 + j + 1, (i + 1) * 4 + j))
            fs += [(0, 1, 2, 3), ((M - 1) * 4, (M - 1) * 4 + 1, (M - 1) * 4 + 2, (M - 1) * 4 + 3)]
            p.put("tyre", vs, fs, [[(0, 0)] * 4 for _ in fs], True)
    # rim: rolled flanges, drop centre, dished disc with a raised ring, hub and nuts
    o = h * 0.74
    ring = [(RI + 0.034, -o - 0.016), (RI + 0.036, -o), (RI + 0.004, -o + 0.012), (RI - 0.01, -o + 0.05), (RI - 0.045, -h * 0.2), (RI - 0.045, h * 0.2), (RI - 0.01, o - 0.05), (RI + 0.004, o - 0.012), (RI + 0.036, o), (RI + 0.034, o + 0.016)]
    lathe_(p, rim, c, ax, ring + [(r - 0.009, q) for r, q in reversed(ring)] + [ring[0]], 72)
    d0 = h * 0.1
    disc = [(RI - 0.05, d0 - 0.03), (RI * 0.88, d0 - 0.02), (RI * 0.8, d0 + dish * 0.35), (RI * 0.68, d0 + dish * 0.8), (RI * 0.6, d0 + dish), (RI * 0.52, d0 + dish), (RI * 0.48, d0 + dish * 0.82), (0.0, d0 + dish * 0.82)]
    lathe_(p, rim, c, ax, disc + [(r, q - 0.012) for r, q in reversed(disc)] + [disc[0]], 72)
    q0 = d0 + dish * 0.82
    hr = max(hub, RI * 0.3)
    lathe_(p, "iron", c, ax, [(hr, q0), (hr * 0.98, q0 + 0.02), (hr * 0.62, q0 + 0.026), (hr * 0.58, q0 + 0.1 * RI / 0.5), (hr * 0.5, q0 + 0.125 * RI / 0.5), (0, q0 + 0.13 * RI / 0.5), (0, q0 - 0.005), (hr, q0 - 0.005), (hr, q0)], 40)
    if not LOW:
        lug_nuts(p, c + ax * (q0 + 0.018), ax, hr * 0.8, nuts, 0.028 * RI, 0.04 * RI)
    rod(p, "brass", ax * (d0 - 0.01) + sv * (RI - 0.075), ax * (d0 + 0.04) + sv * (RI - 0.07), 0.006, 8)
    # back of the hub
    rod(p, "iron", (0, 0.0, 0), (0, h * 0.8, 0), hr * 0.75, 24)
    return p


INST = []


def put(name, src, loc, parent=None, mirror=False, rz=0.0, ry=0.0, rx=0.0):
    """place a copy of a part's meshes (shared data) somewhere else"""
    INST.append((name, src, V(loc), parent, mirror, rz, ry, rx))


def build(parts, hidden=()):
    """write everything. `hidden` parts only lend their meshes to copies made with put()"""
    made = {}
    for q in parts:
        made[q.name] = q.write()
    meshes = {o.data for o in sc.collection.all_objects if o.type == "MESH"}
    for me in meshes:
        if me.materials[0].name in ("CP_decal", "CP_label"):
            continue
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        for f in bm.faces:
            f.smooth = True
        for e in bm.edges:
            e.smooth = not (len(e.link_faces) == 2 and e.calc_face_angle(0) > 0.62)
        bm.to_mesh(me)
        bm.free()
    for name, src, loc, parent, mirror, rz, ry, rx in INST:
        e = bpy.data.objects.new(name, None)
        sc.collection.objects.link(e)
        e.location = loc - (parent.o if parent else V())
        e.rotation_euler = (rx, ry, rz)
        e.scale = (1, -1 if mirror else 1, 1)
        if parent:
            e.parent = made[parent.name]
        for ch in made[src.name].children:
            if ch.type == "MESH":
                o = bpy.data.objects.new(f"{name}_{ch.data.name}", ch.data)
                sc.collection.objects.link(o)
                o.parent = e
    for q in hidden:
        for ch in list(made[q.name].children):
            bpy.data.objects.remove(ch, do_unlink=True)
        bpy.data.objects.remove(made[q.name], do_unlink=True)
    bpy.context.view_layer.update()
    for me in list(bpy.data.meshes):
        if not me.users:
            bpy.data.meshes.remove(me)
    return sum(sum(len(f.vertices) - 2 for f in o.data.polygons) for o in sc.collection.all_objects if o.type == "MESH")


OLD_NAMES = [o for o in bpy.data.objects if not o.users_scene]
for o in OLD_NAMES:
    bpy.data.objects.remove(o, do_unlink=True)


# ── panels that follow a body ────────────────────────────────────────────
def cast(inside, o, d, far=4.0):
    """first point of a solid (inside(x, y, z) -> bool) met from o along d"""
    o, d = V(o), V(d)
    n, lo = 160, 0.0
    for i in range(1, n + 1):
        t = far * i / n
        if inside(*(o + d * t)):
            hi = t
            break
        lo = t
    else:
        return None
    for _ in range(22):
        m = (lo + hi) / 2
        if inside(*(o + d * m)):
            hi = m
        else:
            lo = m
    return o + d * hi


def patch(p, mat, outline, to3d, off=0.006, depth=0.012, step=0.06):
    """a thin panel with the given (a, b) outline laid on a curved body: to3d(a, b, offset) -> point"""
    pts = rounded(outline)
    bm = bmesh.new()
    bm.faces.new([bm.verts.new((a, b, 0)) for a, b in pts])
    step *= 2 if LOW else 1
    for ax in (0, 1):
        lo, hi = min(q[ax] for q in pts), max(q[ax] for q in pts)
        n = max(1, math.ceil((hi - lo) / step))
        for i in range(1, n):
            co, no = [0, 0, 0], [0, 0, 0]
            co[ax], no[ax] = lo + (hi - lo) * i / n, 1
            bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no)
    edge = [e for e in bm.edges if e.is_boundary]
    r = bmesh.ops.extrude_edge_only(bm, edges=edge)
    low = {v for v in r["geom"] if isinstance(v, bmesh.types.BMVert)}
    for v in bm.verts:
        v.co = to3d(v.co.x, v.co.y, off - (depth if v in low else 0))
    dump(p, mat, bm)


def arc(c, r, a0, a1, n=12):
    """points (x, z) on a circle, degrees"""
    n = max(4, n // 2) if LOW else n
    return [(c[0] + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), c[1] + r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]


def rail(p, mat, pts, r=0.018, bend=0.08, seg=10):
    """bent round-tube rail through corner points"""
    q = [V(x) for x in pts]
    out = [q[0]]
    for a, b, c in zip(q, q[1:], q[2:]):
        u, w = (a - b), (c - b)
        k = min(bend, u.length * 0.45, w.length * 0.45)
        u, w = b + u.normalized() * k, b + w.normalized() * k
        m = 2 if LOW else 5
        out += [u * (1 - t) ** 2 + b * 2 * t * (1 - t) + w * t * t for t in (i / m for i in range(m + 1))]
    out.append(q[-1])
    sweep(p, mat, out, r, sg(seg))


def ladder(p, x, y, z0, z1, w, axis="x", n=None, mat="silver", r=0.018, rail_top=0.0):
    """two stiles and rungs; axis = direction of its width"""
    e = V((1, 0, 0)) if axis == "x" else V((0, 1, 0))
    c = V((x, y, 0))
    for s in (-1, 1):
        rod(p, mat, c + e * (s * w / 2) + V((0, 0, z0)), c + e * (s * w / 2) + V((0, 0, z1 + rail_top)), r, 10)
    n = n or int((z1 - z0) / 0.3)
    for i in range(n):
        z = z0 + (i + 0.5) * (z1 - z0) / n
        rbox(p, mat, c + V((0, 0, z)), (w, 0.05, 0.03) if axis == "x" else (0.05, w, 0.03), 0.008)


def chain(p, mat, a, b, r=0.011, sag=0.05):
    """a hanging chain, links turned in turn"""
    a, b = V(a), V(b)
    L = (b - a).length
    if LOW:
        return rod(p, mat, a, b, r, 6)
    n = int(L / (r * 5))
    pt = lambda t: a.lerp(b, t) - V((0, 0, sag * 4 * t * (1 - t)))
    for i in range(n):
        q0, q1 = pt(i / n), pt((i + 1) / n)
        d, s, u = frame(q1 - q0)
        e = s if i % 2 else u
        m, h = (q0 + q1) / 2, (q1 - q0).length * 0.72
        loop = [m + d * h * math.cos(t) + e * r * 1.9 * math.sin(t) for t in (k / 10 * 2 * math.pi for k in range(11))]
        sweep(p, mat, loop, r * 0.62, 5, caps=False)


def decal_wrap(p, key, to3d, a, b, w, flip=False, tilt=0.0, nu=10, nv=4, off=0.012):
    """a sticker that follows a curved panel: to3d(a, b, offset), centred at (a, b), reading along +a (or -a)"""
    x, y, W, H = RECTS[key]
    h, S = w * H / W, 1024
    ct, st = math.cos(tilt), math.sin(tilt)
    vs, fs, uvs = [], [], []
    uv = lambda i, j: ((x + W * i / nu) / S, 1 - (y + H * (1 - j / nv)) / S)
    for j in range(nv + 1):
        for i in range(nu + 1):
            u, v = (i / nu - 0.5) * w * (-1 if flip else 1), (j / nv - 0.5) * h
            vs.append(to3d(a + u * ct - v * st, b + u * st + v * ct, off))
    for j in range(nv):
        for i in range(nu):
            k = j * (nu + 1) + i
            fs.append((k, k + 1, k + nu + 2, k + nu + 1))
            uvs.append([uv(i, j), uv(i + 1, j), uv(i + 1, j + 1), uv(i, j + 1)])
    p.put("decal", vs, fs, uvs, True)


def bale(p, c, size, n, along="x", seed=1, twine="tine", rough=0.012):
    """a straw bale with slightly uneven faces and n twines round its length"""
    rng = np.random.default_rng(seed)
    L, W, H = size
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=3 if LOW else 9, use_grid_fill=True)
    for v in bm.verts:
        q = V((v.co.x * L, v.co.y * W, v.co.z * H))
        for i, s in enumerate((L, W, H)):  # soft edges
            q[i] *= 1 - 0.02 * sum(abs(2 * v.co[j]) ** 8 for j in range(3) if j != i)
        v.co = q + V(rng.normal(0, rough, 3))
    dump(p, "straw", bm, Matrix.Translation(V(c)))
    for i in range(n):
        y = (i + 0.5) / n * W * 0.94 - W * 0.47
        h, l = H / 2 + rough * 0.9, L / 2 + rough * 0.9
        sweep(p, twine, [V(c) + V(q) for q in ((-l, y, -h * 0.9), (-l, y, h * 0.9), (-l * 0.96, y, h), (0, y, h + 0.008), (l * 0.96, y, h), (l, y, h * 0.9), (l, y, -h * 0.9), (l * 0.96, y, -h), (0, y, -h), (-l * 0.96, y, -h), (-l, y, -h * 0.9))], 0.005, 5, caps=False)


def pto(p, a, b, r=0.042):
    """drive shaft with yellow guard tubes, black cones and joints"""
    a, b = V(a), V(b)
    d = (b - a).normalized()
    rod(p, "iron", a, b, r * 0.55, 12)
    m = a.lerp(b, 0.52)
    rod(p, "shaft", a + d * 0.12, m, r, 18)
    rod(p, "shaft", m - d * 0.02, b - d * 0.12, r * 0.84, 18)
    for q, e in ((a, d), (b, -d)):
        lathe_(p, "plastic", q, e, [(r * 0.8, 0.19), (r * 1.15, 0.17), (r * 1.8, 0.04), (r * 1.8, 0.02), (r * 1.6, 0.02), (r * 0.8, 0.16), (r * 0.8, 0.19)], 22)
        rbox(p, "iron", q + e * 0.05, (0.07, 0.07, 0.07), 0.015)


def tines(p, c, r0, r1, half, rows, per, mat="silver", r=0.0045, bend=-0.35, axis_mat="dark"):
    """pick-up reel along Y: bars on a spider with curved spring tines"""
    c = V(c)
    rod(p, axis_mat, c - V((0, half, 0)), c + V((0, half, 0)), r0 * 0.45, 20)
    for k in range(rows):
        a = 2 * math.pi * k / rows
        e, t = V((math.cos(a), 0, math.sin(a))), V((-math.sin(a), 0, math.cos(a)))
        rod(p, axis_mat, c + e * r0 - V((0, half, 0)), c + e * r0 + V((0, half, 0)), 0.014, 8)
        for i in range(per if not LOW else per // 3):
            y = -half + 0.04 + i * (2 * half - 0.08) / ((per if not LOW else per // 3) - 1)
            o = c + V((0, y, 0))
            sweep(p, mat, [o + e * r0, o + e * (r0 * 0.4 + r1 * 0.6) + t * bend * 0.02, o + e * r1 + t * bend * (r1 - r0) * 0.5], r, 5)
    for y in (-half, 0, half):
        for k in range(rows):
            a = 2 * math.pi * k / rows
            rod(p, axis_mat, c + V((0, y, 0)), c + V((math.cos(a) * r0, y, math.sin(a) * r0)), 0.012, 6)
