# Ghargrow home hero: the farm, built in Blender.
# Outputs: hero-land.glb (scenery + a low-poly centre-pivot kit), hero-height.bin (terrain heightmap),
# heroLayout.json (fields, road, heightmap frame) shared with the browser scene.
# Coordinates in comments are three.js ones (x right, y up, z toward the camera); Blender = (x, -z, y).
import bpy, bmesh, math, random, sys, json, struct
from mathutils import Vector, Matrix, noise

OUT_GLB, OUT_BIN, OUT_JSON = sys.argv[sys.argv.index("--") + 1:]
random.seed(11)
bpy.ops.wm.read_factory_settings(use_empty=True)

def sm(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)

# pivot fields: x, z, radius, crop (0 alfalfa, 1 wheat, 2 young crop, 3 stubble)
FIELDS = [
    (225, -25, 190, 0),
    (600, -250, 190, 1),
    (20, -680, 230, 2),
    (-440, -560, 230, 3),
]
ROAD = [(4, 120), (-50, 45), (-135, 0), (-140, -140), (-20, -260), (85, -330), (170, -430), (260, -900), (300, -1400)]
# round every bend (Chaikin corner cutting), then drop the points a straight run doesn't need
def _chaikin(pts, n):
    for _ in range(n):
        out = [pts[0]]
        for (ax, az), (bx, bz) in zip(pts, pts[1:]):
            out += [(0.75 * ax + 0.25 * bx, 0.75 * az + 0.25 * bz), (0.25 * ax + 0.75 * bx, 0.25 * az + 0.75 * bz)]
        out.append(pts[-1])
        pts = out
    return pts
def _rdp(pts, eps):
    if len(pts) < 3:
        return pts
    (ax, az), (bx, bz) = pts[0], pts[-1]
    L = math.hypot(bx - ax, bz - az) or 1e-9
    d = [abs((bx - ax) * (az - pz) - (ax - px) * (bz - az)) / L for px, pz in pts[1:-1]]
    i = max(range(len(d)), key=d.__getitem__)
    if d[i] < eps:
        return [pts[0], pts[-1]]
    return _rdp(pts[:i + 2], eps)[:-1] + _rdp(pts[i + 1:], eps)
ROAD = [(round(x, 2), round(z, 2)) for x, z in _rdp(_chaikin(ROAD, 4), 0.35)]
# the hay field in front of the camera: an oriented rectangle (centre, angle, half sizes); cut, raked into windrows, baled
HAY = {"c": (-20, -81), "a": -1.4208, "h": (72, 50)}
HU = (math.cos(HAY["a"]), math.sin(HAY["a"]))
HV = (-HU[1], HU[0])
def hay_local(x, z):
    dx, dz = x - HAY["c"][0], z - HAY["c"][1]
    return dx * HU[0] + dz * HU[1], dx * HV[0] + dz * HV[1]
def in_hay(x, z, pad=0):
    lu, lv = hay_local(x, z)
    return abs(lu) < HAY["h"][0] + pad and abs(lv) < HAY["h"][1] + pad
COMPOUND = (85, -345)

def seg_dist(px, pz, a, b):
    ax, az = a; bx, bz = b
    dx, dz = bx - ax, bz - az
    t = max(0, min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz)))
    return math.hypot(px - ax - t * dx, pz - az - t * dz)

def road_d(x, z):
    return min(seg_dist(x, z, ROAD[i], ROAD[i + 1]) for i in range(len(ROAD) - 1))

def in_field(x, z, pad=0):
    return in_hay(x, z, pad) or any(math.hypot(x - fx, z - fz) < R + pad for fx, fz, R, _ in FIELDS)

def H0(x, z):
    r = math.hypot(x, z + 250)
    base = noise.fractal(Vector((x / 700, z / 700, 0.37)), 0.6, 2.0, 5)
    hills = sm(450, 1100, r)
    near = sm(40, 200, math.hypot(x, z - 10))
    h = 1.4 * near * noise.noise(Vector((x / 110, z / 110, 1.7))) + hills * (20 * base + 12)
    # an escarpment along the horizon
    h += sm(-1500, -2200, z) * (75 + 40 * noise.fractal(Vector((x / 380, z / 380, 5.1)), 0.5, 2.0, 4))
    return h

# ── the patchwork: rectangular fields on a grid squared to the hay field (which is cell 0,0) ──
# types: 0 ploughed, 1 ripe wheat, 2 stubble with round bales, 3 fenced pasture, 4 pasture with a pond
PU, PV = 3 * HAY["h"][0], 3 * HAY["h"][1]
IU, IV = (-3, 13), (-11, 11)
def cell_c(iu, iv):
    return (HAY["c"][0] + iu * PU * HU[0] + iv * PV * HV[0], HAY["c"][1] + iu * PU * HU[1] + iv * PV * HV[1])
def rect_dist(iu, iv, x, z):
    cx_, cz_ = cell_c(iu, iv)
    dx, dz = x - cx_, z - cz_
    lu, lv = dx * HU[0] + dz * HU[1], dx * HV[0] + dz * HV[1]
    ex, ev = max(abs(lu) - PU / 2, 0), max(abs(lv) - PV / 2, 0)
    return math.hypot(ex, ev)
ROAD_PTS = []
for a_, b_ in zip(ROAD, ROAD[1:]):
    n_ = int(math.hypot(b_[0] - a_[0], b_[1] - a_[1]) / 5) + 1
    ROAD_PTS += [(a_[0] + (b_[0] - a_[0]) * k / n_, a_[1] + (b_[1] - a_[1]) * k / n_) for k in range(n_ + 1)]
PLOTS = []
for iu in range(IU[0], IU[1] + 1):
    row = []
    for iv in range(IV[0], IV[1] + 1):
        t = -1
        if not (iu == 0 and iv == 0):
            ok = all(rect_dist(iu, iv, fx, fz) > R + 8 for fx, fz, R, _ in FIELDS)
            ok = ok and rect_dist(iu, iv, -5, 18) > 70 and rect_dist(iu, iv, *COMPOUND) > 70
            ok = ok and all(rect_dist(iu, iv, x, z) > 6 for x, z in ROAD_PTS)
            if ok:
                r = random.random()
                t = 0 if r < 0.24 else 1 if r < 0.55 else 2 if r < 0.75 else 3
        row.append(t)
    PLOTS.append(row)
# the pond sits in the pasture nearest the yard's east side
best = None
for iu in range(IU[0], IU[1] + 1):
    for iv in range(IV[0], IV[1] + 1):
        if PLOTS[iu - IU[0]][iv - IV[0]] >= 0:
            d = math.hypot(cell_c(iu, iv)[0] - 300, cell_c(iu, iv)[1] + 330)
            if best is None or d < best[0]:
                best = (d, iu, iv)
if best is None:
    for iu in range(IU[0], IU[1] + 1):
        for iv in range(IV[0], IV[1] + 1):
            if PLOTS[iu - IU[0]][iv - IV[0]] >= 0:
                d = math.hypot(cell_c(iu, iv)[0] - 300, cell_c(iu, iv)[1] + 330)
                if best is None or d < best[0]:
                    best = (d, iu, iv)
PLOTS[best[1] - IU[0]][best[2] - IV[0]] = 4
POND = (*cell_c(best[1], best[2]), 30.0)

CENTRE_H = [H0(fx, fz) for fx, fz, _, _ in FIELDS]
HAY_H = H0(*HAY["c"])

def H(x, z):
    h = H0(x, z)
    # pivot fields are levelled (towers need an even run); the road is graded a little
    for (fx, fz, R, _), ch in zip(FIELDS, CENTRE_H):
        w = 1 - sm(R - 20, R + 80, math.hypot(x - fx, z - fz))
        if w > 0:
            h = h + (ch + 0.25 * (h - ch) - h) * w
    # the hay field is worked flat-ish too
    lu, lv = hay_local(x, z)
    e = max(abs(lu) - HAY["h"][0], abs(lv) - HAY["h"][1], 0)
    w = 1 - sm(0, 40, e)
    if w > 0:
        h = h + (HAY_H + 0.3 * (h - HAY_H) - h) * w
    # the pond lies in a shallow hollow
    h -= 1.6 * (1 - sm(POND[2] - 6, POND[2] + 14, math.hypot(x - POND[0], z - POND[1])))
    return h

# ── heightmap ──
N, X0, Z0, SIZE = 513, -1600.0, -2900.0, 3200.0
OFF, SCALE = 30.0, 200.0
buf = bytearray()
for j in range(N):
    z = Z0 + SIZE * j / (N - 1)
    for i in range(N):
        x = X0 + SIZE * i / (N - 1)
        buf += struct.pack("<H", max(0, min(65535, round((H(x, z) + OFF) * SCALE))))
open(OUT_BIN, "wb").write(buf)
json.dump({
    "fields": [list(f) for f in FIELDS],
    "road": [list(p) for p in ROAD],
    "compound": list(COMPOUND),
    "hay": HAY,
    "plots": {"s": [PU, PV], "iu": list(IU), "iv": list(IV), "t": [t for row in PLOTS for t in row]},
    "pond": list(POND),
    "height": {"n": N, "x0": X0, "z0": Z0, "size": SIZE, "offset": OFF, "scale": SCALE},
}, open(OUT_JSON, "w"), indent=1)

# ── geometry builder ──
def mat(name, rgb, metal=0.0, rough=0.8):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.use_backface_culling = False
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*rgb, 1)
    b.inputs["Metallic"].default_value = metal
    b.inputs["Roughness"].default_value = rough
    # vertex colour tints the base colour (exported as COLOR_0)
    vc = m.node_tree.nodes.new("ShaderNodeVertexColor")
    vc.layer_name = "Col"
    mix = m.node_tree.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.blend_type = "MULTIPLY"
    mix.inputs["Factor"].default_value = 1.0
    mix.inputs[6].default_value = (*rgb, 1)
    m.node_tree.links.new(vc.outputs["Color"], mix.inputs[7])
    m.node_tree.links.new(mix.outputs[2], b.inputs["Base Color"])
    return m

def srgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c)

class B:
    def __init__(self, name, mats):
        self.name, self.mats = name, mats
        self.bm = bmesh.new()
        self.col = self.bm.loops.layers.color.new("Col")

    def face(self, vs, mi, c):
        try:
            f = self.bm.faces.new(vs)
        except ValueError:
            return
        f.material_index = mi
        f.smooth = getattr(self, "_sm", False)
        for l in f.loops:
            l[self.col] = (*c, 1)

    def v(self, p):
        # three.js (x, y, z) -> Blender (x, -z, y)
        return self.bm.verts.new((p[0], -p[2], p[1]))

    def rod(self, a, b, r, mi=0, c=(1, 1, 1), seg=6, r2=None, caps=False):
        a, b = Vector(a), Vector(b)
        d = b - a
        if d.length < 1e-5:
            return
        zz = d.normalized(); xx = zz.orthogonal().normalized(); yy = zz.cross(xx)
        r2 = r if r2 is None else r2
        ring = lambda o, rr: [self.v(o + (xx * math.cos(t) + yy * math.sin(t)) * rr) for t in (k * 2 * math.pi / seg for k in range(seg))]
        ra, rb = ring(a, r), ring(b, r2)
        self._sm = True
        for k in range(seg):
            q = (k + 1) % seg
            self.face([ra[k], ra[q], rb[q], rb[k]], mi, c)
        self._sm = False
        if caps:
            self.face(list(reversed(ra)), mi, c)
            if r2 > 1e-4:
                self.face(rb, mi, c)

    def box(self, cen, size, rot=0.0, mi=0, c=(1, 1, 1)):
        cx, cy, cz = cen; sx, sy, sz = size
        cs, sn = math.cos(rot), math.sin(rot)
        pts = []
        for dy in (-sy / 2, sy / 2):
            for dx, dz in ((-sx / 2, -sz / 2), (sx / 2, -sz / 2), (sx / 2, sz / 2), (-sx / 2, sz / 2)):
                pts.append(self.v((cx + dx * cs - dz * sn, cy + dy, cz + dx * sn + dz * cs)))
        lo, hi = pts[:4], pts[4:]
        self.face(list(reversed(lo)), mi, c); self.face(hi, mi, c)
        for k in range(4):
            q = (k + 1) % 4
            self.face([lo[k], lo[q], hi[q], hi[k]], mi, c)

    def blob(self, cen, rad, mi=0, c=(1, 1, 1), sub=1, rough=0.35, ao=None):
        M = Matrix.Translation((cen[0], -cen[2], cen[1])) @ Matrix.Diagonal((rad[0], rad[2], rad[1], 1))
        res = bmesh.ops.create_icosphere(self.bm, subdivisions=sub, radius=1.0, matrix=M)
        vs = res["verts"]
        seed = random.random() * 100
        for vv in vs:
            n = (vv.co - Vector((cen[0], -cen[2], cen[1])))
            vv.co += n * rough * noise.noise(n * 0.9 + Vector((seed, 0, 0)))
        fs = {f for vv in vs for f in vv.link_faces}
        for f in fs:
            f.smooth = True
            f.material_index = mi
            k = 0.85 + 0.3 * random.random()
            for l in f.loops:
                kk = k
                if ao:
                    y = l.vert.co.z
                    kk *= 0.45 + 0.75 * sm(ao[0], ao[1], y) + 0.15 * max(0.0, (l.vert.co.z - cen[1]) / max(rad[1], 0.01))
                l[self.col] = (c[0] * kk, c[1] * kk, c[2] * kk, 1)

    def done(self, parent=None):
        bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces)
        me = bpy.data.meshes.new(self.name)
        self.bm.to_mesh(me)
        for m in self.mats:
            me.materials.append(m)
        ob = bpy.data.objects.new(self.name, me)
        bpy.context.scene.collection.objects.link(ob)
        if parent:
            ob.parent = parent
        return ob

M_BARK = mat("H_bark", srgb("6b5a47"), rough=0.95)
M_LEAF = mat("H_leaf", srgb("5a6b3a"), rough=0.9)
M_PALM = mat("H_palmtrunk", srgb("8a7458"), rough=0.95)
M_FROND = mat("H_frond", srgb("6c8440"), rough=0.85)
M_SCRUB = mat("H_scrub", srgb("7d7a4c"), rough=1.0)
M_WALL = mat("H_wall", srgb("d9d3c6"), rough=0.85)
M_ROOF = mat("H_roof", srgb("9ea6ab"), metal=0.6, rough=0.45)
M_SILO = mat("H_silo", srgb("c8cdd0"), metal=0.7, rough=0.35)
M_CONC = mat("H_concrete", srgb("a39d92"), rough=0.95)
M_GALV = mat("H_galv", srgb("b9c0c5"), metal=0.75, rough=0.42)
M_TYRE = mat("H_tyre", srgb("262624"), rough=0.9)
M_MOTOR = mat("H_motor", srgb("c9c4b4"), rough=0.6)
M_DROP = mat("H_drop", srgb("d4572a"), rough=0.6)
M_BLACK = mat("H_black", srgb("1d1e1f"), rough=0.7)
M_SIGN = mat("H_sign", srgb("c8262a"), rough=0.5)
M_POST = mat("H_post", srgb("8a7a62"), rough=0.95)
M_STEEL = mat("H_steel", srgb("8d949a"), metal=0.6, rough=0.5)
M_WATER = mat("H_water", srgb("6d8992"), metal=0.3, rough=0.08)
M_COW = mat("H_cow", srgb("ffffff"), rough=0.85)

scen = bpy.data.objects.new("Scenery", None)
bpy.context.scene.collection.objects.link(scen)

# -- trees: a few prototypes (modelled at the origin, three variants each) + where each one stands --
PLACE = {"euc": [], "palm": [], "scrub": []}

def eucalyptus_proto(name, h):
    t = B(name, [M_BARK, M_LEAF])
    lean = Vector((random.uniform(-0.6, 0.6), 0, random.uniform(-0.6, 0.6)))
    top = Vector((0, h * 0.62, 0)) + lean
    t.rod((0, -0.3, 0), top, 0.32, 0, (1, 1, 1), seg=6, r2=0.16)
    for k in range(11):
        u = k / 10
        cy = h * (0.5 + 0.42 * u)
        rr = (3.0 - u * 1.5) * (0.75 + random.random() * 0.45)
        spread = 2.6 * (1 - 0.6 * u)
        t.blob((top.x + random.uniform(-spread, spread), cy, top.z + random.uniform(-spread, spread)), (rr, rr * 0.8, rr), 1, (1, 1, 1), sub=2, rough=0.5, ao=(h * 0.45, h))
    return t.done()

def palm_proto(name, h):
    t = B(name, [M_PALM, M_FROND])
    bend = Vector((random.uniform(-0.8, 0.8), 0, random.uniform(-0.8, 0.8)))
    pts = [Vector((0, -0.3, 0)) + bend * (u * u) + Vector((0, h * u, 0)) for u in (0, 0.25, 0.5, 0.75, 1.0)]
    for a, b in zip(pts, pts[1:]):
        t.rod(a, b, 0.33, 0, (1, 1, 1), seg=8)
    crown = pts[-1]
    for f in range(22):
        ang = f / 22 * 2 * math.pi + random.random() * 0.25
        up = 0.6 if f % 2 else 0.1
        L = 4.0 + random.random() * 1.6
        d = Vector((math.cos(ang), 0, math.sin(ang)))
        side = Vector((-d.z, 0, d.x))
        prev = None
        for k in range(8):
            u = k / 7
            p = crown + d * (L * u) + Vector((0, up * 2.4 * u - 3.0 * u * u, 0))
            w = 0.6 * math.sin(math.pi * min(1, u * 1.1 + 0.05))
            a, b = t.v(p - side * w + Vector((0, 0.12 * w, 0))), t.v(p + side * w + Vector((0, 0.12 * w, 0)))
            m = t.v(p - Vector((0, 0.1 * w, 0)))
            if prev:
                c = (0.85 + 0.25 * random.random(),) * 3
                t.face([prev[0], prev[2], m, a], 1, c)
                t.face([prev[2], prev[1], b, m], 1, c)
            prev = (a, b, m)
    return t.done()

def scrub_proto(name):
    t = B(name, [M_SCRUB])
    for k in range(4):
        r = 0.6 + random.random() * 0.6
        t.blob((random.uniform(-0.6, 0.6), r * 0.3, random.uniform(-0.6, 0.6)), (r, r * 0.6, r), 0, (1, 1, 1), sub=1, rough=0.4)
    return t.done()


lay = json.load(open(OUT_JSON))
lay["place"] = PLACE
json.dump(lay, open(OUT_JSON, "w"), separators=(",", ":"))

# ── the farm compound: sheds, grain silos, an elevated water tank ──
bld = B("Buildings", [M_WALL, M_ROOF, M_SILO, M_CONC])
ang = math.atan2(-330 - 0, 85 - 14)  # road heading
rot = -ang
cx, cz = COMPOUND
base = H(cx, cz)
def local(dx, dz):
    cs, sn = math.cos(rot), math.sin(rot)
    return cx + dx * cs - dz * sn, cz + dx * sn + dz * cs
def shed(dx, dz, L, W, Hh, roof):
    x, z = local(dx, dz)
    bld.box((x, base + Hh / 2 - 0.5, z), (L, Hh + 1, W), rot, 0, (1, 1, 1))
    # gable roof: two sloped slabs
    cs, sn = math.cos(rot), math.sin(rot)
    for s in (-1, 1):
        nz = s * W / 4
        yy = base + Hh + roof / 2
        px, pz = x - nz * sn, z + nz * cs
        slab = B("tmp", [])
        bld.box((px, yy, pz), (L + 1, 0.25, W / 2 * 1.08), rot, 1, (1, 1, 1))
    # tilt handled by a ridge: a thin box along the top
    bld.box((x, base + Hh + roof, z), (L + 1, 0.3, 0.6), rot, 1, (1, 1, 1))
shed(-20, -18, 40, 20, 8.5, 2.4)
shed(26, -24, 28, 16, 7.5, 2.0)
shed(0, 30, 22, 12, 6.0, 1.8)
bld.box((cx, base - 0.2, cz), (120, 0.4, 90), rot, 3, (1, 1, 1))  # yard slab
for k in range(4):
    x, z = local(-38 + k * 11, 14)
    y = base
    bld.rod((x, y - 0.5, z), (x, y + 17, z), 4.6, 2, (1, 1, 1), seg=20, caps=True)
    bld.rod((x, y + 17, z), (x, y + 21.5, z), 4.7, 2, (0.92, 0.92, 0.92), seg=20, r2=0.35, caps=True)
    bld.rod((x, y - 0.5, z), (x, y + 3, z), 4.9, 3, (1, 1, 1), seg=20)
# elevated water tank: the tallest thing on the farm
x, z = local(48, 22)
for lx, lz in ((-2.6, -2.6), (2.6, -2.6), (2.6, 2.6), (-2.6, 2.6)):
    bld.rod((x + lx * 1.4, base - 0.3, z + lz * 1.4), (x + lx, base + 22, z + lz), 0.28, 2, (0.8, 0.8, 0.8))
bld.rod((x, base + 22, z), (x, base + 28, z), 4.4, 2, (1, 1, 1), seg=18, caps=True)
bld.rod((x, base + 28, z), (x, base + 30, z), 4.5, 1, (1, 1, 1), seg=18, r2=0.2, caps=True)

bld.bm.free()  # the yard buildings are left out of the scene

# ── centre-pivot kit (galvanised, low-poly), one span = 46.4 m, pipe 3.9 m up at the towers ──
L = 46.4
PY = 3.9
DROPS = [2.1 + i * 2.96 for i in range(15)]
span = B("PivotSpan", [M_GALV, M_TYRE, M_MOTOR, M_DROP, M_BLACK])
def pipe_y(x):
    return PY + 0.55 * math.sin(math.pi * x / L)
xs = [L * i / 12 for i in range(13)]
for a, b in zip(xs, xs[1:]):
    span.rod((a, pipe_y(a), 0), (b, pipe_y(b), 0), 0.085, 0, seg=10)
# under-truss: two bottom chords hung below the pipe, struts and diagonals
def chord(x, s):
    return (x, pipe_y(x) - 1.75 * math.sin(math.pi * x / L) ** 0.8, s * 0.55 * math.sin(math.pi * x / L) ** 0.5)
for s in (-1, 1):
    for a, b in zip(xs, xs[1:]):
        span.rod(chord(a, s), chord(b, s), 0.028, 0, seg=4)
    for x in xs[1:-1]:
        span.rod((x, pipe_y(x), 0), chord(x, s), 0.022, 0, seg=4)
    for a, b in zip(xs, xs[1:]):
        span.rod((a, pipe_y(a), 0), chord(b, s), 0.016, 0, seg=3)
for x in xs[1:-1]:
    span.rod(chord(x, -1), chord(x, 1), 0.016, 0, seg=3)
# drops with sprinkler heads at 1.5 m
def drop(b, x, top):
    # gooseneck over the pipe, the orange hose, a black weight, the spinner head at 1.5 m
    g = [(x - 0.16, top, 0), (x - 0.14, top + 0.2, 0), (x, top + 0.27, 0), (x + 0.14, top + 0.2, 0), (x + 0.16, top + 0.02, 0)]
    for a, c in zip(g, g[1:]):
        b.rod(a, c, 0.022, 0, seg=5)
    b.rod((x + 0.16, top, 0), (x + 0.16, 2.0, 0), 0.018, 3, seg=5)
    b.rod((x + 0.16, 2.0, 0), (x + 0.16, 1.68, 0), 0.032, 4, seg=6, caps=True)
    b.rod((x + 0.16, 1.68, 0), (x + 0.16, 1.58, 0), 0.02, 0, seg=5)
    b.rod((x + 0.16, 1.58, 0), (x + 0.16, 1.5, 0), 0.075, 4, seg=8, r2=0.05, caps=True)
for x in DROPS:
    drop(span, x, pipe_y(x) + 0.06)
# tower: A-frame legs to a base beam across the wheel track
T = L
for s in (-1, 1):
    span.rod((T, PY, 0), (T - 0.25, 0.75, s * 1.95), 0.06, 0, seg=5)
    span.rod((T, PY, 0), (T + 0.25, 0.75, s * 1.95), 0.06, 0, seg=5)
span.rod((T, 0.75, -2.0), (T, 0.75, 2.0), 0.09, 0, seg=5)
span.rod((T - 0.25, 2.2, -1.0), (T + 0.25, 2.2, 1.0), 0.03, 0, seg=3)
span.box((T, 0.95, 0), (0.45, 0.35, 0.5), 0, 2)  # gear motor
span.rod((T, 0.95, -0.25), (T, 0.75, -1.85), 0.03, 0, seg=4)
span.rod((T, 0.95, 0.25), (T, 0.75, 1.85), 0.03, 0, seg=4)
for s in (-1, 1):
    # a chunky tractor tyre with lugs, and the galvanised rim
    zc = s * 1.95
    span.rod((T - 0.19, 0.62, zc), (T + 0.19, 0.62, zc), 0.6, 1, seg=20, caps=True)
    for k in range(16):
        a = k / 16 * 2 * math.pi
        cz_, cy_ = zc + math.cos(a) * 0.6, 0.62 + math.sin(a) * 0.6
        span.box((T - 0.08 * (1 if k % 2 else -1), cy_, cz_), (0.2, 0.07, 0.12), 0, 1)
    span.rod((T - 0.21, 0.62, zc), (T + 0.21, 0.62, zc), 0.36, 0, seg=12, caps=True)
span.done()

centre = B("PivotCentre", [M_GALV, M_CONC, M_MOTOR])
centre.box((0, 0.15, 0), (4.5, 0.5, 4.5), 0, 1)
for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
    centre.rod((sx * 1.6, 0.35, sz * 1.6), (sx * 0.25, 4.3, sz * 0.25), 0.07, 0, seg=5)
centre.rod((0, 0.3, 0), (0, PY + 0.7, 0), 0.16, 0, seg=10)
centre.rod((0, PY + 0.4, 0), (0.9, PY, 0), 0.1, 0, seg=8)
centre.box((1.6, 1.4, -1.6), (0.9, 1.4, 0.45), 0.5, 2)
centre.done()

over = B("PivotOverhang", [M_GALV, M_DROP, M_BLACK, M_TYRE, M_SIGN])
OL = 14.0
for a, b in zip([OL * i / 6 for i in range(7)], [OL * i / 6 for i in range(1, 7)]):
    over.rod((a, PY - a * 0.03, 0), (b, PY - b * 0.03, 0), 0.06, 0, seg=8)
over.rod((0, PY + 1.6, 0), (OL, PY - OL * 0.03, 0), 0.012, 0, seg=3)
over.rod((0, PY, 0), (0, PY + 1.6, 0), 0.04, 0, seg=4)
for x in (3, 6, 9, 12):
    drop(over, x, PY - x * 0.03 + 0.04)
# the end gun, pointing out and up
ex = OL + 0.2
over.rod((OL, PY - OL * 0.03, 0), (ex, PY + 0.25, 0), 0.05, 0, seg=6)
over.rod((ex, PY + 0.25, 0), (ex + 0.65, PY + 0.62, 0), 0.04, 0, seg=6, r2=0.022)
over.done()
# the last tower carries the brand plate (a plain red sign, like on the real machines)
sign = B("PivotSign", [M_SIGN, M_GALV])
sign.box((0, PY + 1.05, 0), (0.06, 0.42, 1.15), 0, 0)
sign.rod((0, PY + 0.1, 0), (0, PY + 0.85, 0), 0.03, 1, seg=4)
sign.done()

# ── fences round the pastures near the yard: posts every 6 m and two rails ──
fen = B("Fences", [M_POST])
for iu in range(IU[0], IU[1] + 1):
    for iv in range(IV[0], IV[1] + 1):
        t = PLOTS[iu - IU[0]][iv - IV[0]]
        cxx, czz = cell_c(iu, iv)
        if t < 3 or math.hypot(cxx + 20, czz + 250) > 620:
            continue
        hu, hv = PU / 2 - 3, PV / 2 - 3
        corners = [(-hu, -hv), (hu, -hv), (hu, hv), (-hu, hv), (-hu, -hv)]
        prev = None
        for (au, av), (bu, bv) in zip(corners, corners[1:]):
            n = max(1, int(math.hypot(bu - au, bv - av) / 9))
            for k in range(n):
                u = au + (bu - au) * k / n; v = av + (bv - av) * k / n
                x = cxx + u * HU[0] + v * HV[0]; z = czz + u * HU[1] + v * HV[1]
                y = H(x, z)
                fen.box((x, y + 0.55, z), (0.14, 1.3, 0.14), 0, 0, (1, 1, 1))
                if prev:
                    for ry in (0.55, 1.05):
                        fen.rod((prev[0], prev[1] + ry, prev[2]), (x, y + ry, z), 0.05, 0, (1, 1, 1), seg=3)
                prev = (x, y, z)
fen.done(scen)

# ── a power line on lattice pylons across the middle distance ──
pw = B("Power", [M_STEEL])
A_, Bp = (-1500.0, -520.0), (1500.0, -1000.0)
L_ = math.hypot(Bp[0] - A_[0], Bp[1] - A_[1]); dl = ((Bp[0] - A_[0]) / L_, (Bp[1] - A_[1]) / L_); sd = (-dl[1], dl[0])
tops = []
k = 0.0
while k <= L_:
    x, z = A_[0] + dl[0] * k, A_[1] + dl[1] * k
    if any(math.hypot(x - fx, z - fz) < R + 10 for fx, fz, R, _ in FIELDS):
        k += 40
        continue
    y = H(x, z)
    Ht = 34.0
    legs = []
    for su, sv in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
        b0 = (x + (su * dl[0] + sv * sd[0]) * 3.6, y - 0.5, z + (su * dl[1] + sv * sd[1]) * 3.6)
        t0 = (x + (su * dl[0] + sv * sd[0]) * 0.8, y + Ht, z + (su * dl[1] + sv * sd[1]) * 0.8)
        pw.rod(b0, t0, 0.16, 0, (1, 1, 1), seg=4)
        legs.append((b0, t0))
    for lv in range(6):
        f0, f1 = lv / 6, (lv + 1) / 6
        for q in range(4):
            a0 = Vector(legs[q][0]).lerp(Vector(legs[q][1]), f0); b1 = Vector(legs[(q + 1) % 4][0]).lerp(Vector(legs[(q + 1) % 4][1]), f1)
            pw.rod(tuple(a0), tuple(b1), 0.07, 0, (1, 1, 1), seg=3)
    arms = []
    for ay, half in ((Ht * 0.68, 7.5), (Ht * 0.86, 5.5)):
        pa = (x - sd[0] * half, y + ay, z - sd[1] * half); pb = (x + sd[0] * half, y + ay, z + sd[1] * half)
        pw.rod(pa, pb, 0.18, 0, (1, 1, 1), seg=4)
        pw.rod(pa, (x, y + ay + 2.5, z), 0.08, 0, (1, 1, 1), seg=3)
        pw.rod(pb, (x, y + ay + 2.5, z), 0.08, 0, (1, 1, 1), seg=3)
        arms += [(pa[0], pa[1] - 1.6, pa[2]), (pb[0], pb[1] - 1.6, pb[2])]
    pw.rod((x, y + Ht, z), (x, y + Ht + 3, z), 0.12, 0, (1, 1, 1), seg=4)
    tops.append(arms)
    k += 320
for ta, tb in zip(tops, tops[1:]):
    for pa, pb in zip(ta, tb):
        n = 14
        pts = []
        for i in range(n + 1):
            f = i / n
            pts.append((pa[0] + (pb[0] - pa[0]) * f, pa[1] + (pb[1] - pa[1]) * f - 9 * 4 * f * (1 - f), pa[2] + (pb[2] - pa[2]) * f))
        for p0, p1 in zip(pts, pts[1:]):
            pw.rod(p0, p1, 0.11, 0, (1, 1, 1), seg=3)
pw.done(scen)

# ── the pond: a flat sheet of water with a ragged edge ──
pond = B("Pond", [M_WATER])
pc = [pond.v((POND[0], H(POND[0], POND[1]) + 1.25, POND[1]))]
ring = []
for i in range(48):
    a = i / 48 * 2 * math.pi
    r = POND[2] * (1 + 0.18 * noise.noise(Vector((math.cos(a) * 1.3, math.sin(a) * 1.3, 4.2))) + 0.25 * math.cos(a * 2 + 0.6))
    x, z = POND[0] + math.cos(a) * r * 1.3, POND[1] + math.sin(a) * r * 0.8
    ring.append(pond.v((x, pc[0].co.z, z)))
for i in range(48):
    pond.face([pc[0], ring[(i + 1) % 48], ring[i]], 0, (1, 1, 1))
pond.done(scen)

# ── wind turbines on the ridge: a tower (with its nacelle) and a rotor that turns, placed in the browser ──
M_TURB = mat("H_turbine", srgb("eef0ee"), rough=0.5)
tw = B("Turbine", [M_TURB])
tw.rod((0, -1, 0), (0, 80, 0), 2.1, 0, (1, 1, 1), seg=14, r2=1.2)
tw.box((0, 81.2, -0.6), (2.6, 2.8, 8.0), 0, 0, (1, 1, 1))
tw.bm.free()  # turbines left out
rot_ = B("TurbineRotor", [M_TURB])
rot_.blob((0, 0, 0), (1.2, 1.2, 1.6), 0, (1, 1, 1), sub=1, rough=0.0)
for k in range(3):
    a = k * 2 * math.pi / 3
    d = (math.cos(a), math.sin(a))
    n = (-d[1], d[0])
    pts = []
    for i, (r, w) in enumerate(((1.0, 1.3), (8, 2.1), (20, 1.6), (34, 1.0), (45, 0.4))):
        pts.append((rot_.v((d[0] * r - n[0] * w * 0.25, d[1] * r - n[1] * w * 0.25, 0.25)), rot_.v((d[0] * r + n[0] * w * 0.75, d[1] * r + n[1] * w * 0.75, 0.0))))
    for (a0, b0), (a1, b1) in zip(pts, pts[1:]):
        rot_.face([a0, b0, b1, a1], 0, (1, 1, 1))
rot_.bm.free()
TURBINES = [(-860, -1480), (-470, -1620), (-90, -1760), (300, -1660), (690, -1560)]
lay = json.load(open(OUT_JSON))
lay["turbines"] = [[x, z, round(H(x, z), 2)] for x, z in TURBINES]
json.dump(lay, open(OUT_JSON, "w"), separators=(",", ":"))

# ── a grazing cow, instanced over the pastures in the browser ──
cow = B("Cow", [M_COW])
cow.box((0, 1.05, 0), (2.1, 0.95, 0.8), 0, 0, (1, 1, 1))
cow.box((1.25, 0.95, 0), (0.55, 0.45, 0.42), 0.0, 0, (1, 1, 1))
cow.box((1.5, 0.65, 0), (0.35, 0.3, 0.32), 0, 0, (1, 1, 1))
for lx in (-0.8, 0.75):
    for lz in (-0.27, 0.27):
        cow.box((lx, 0.3, lz), (0.17, 0.7, 0.17), 0, 0, (0.75, 0.75, 0.75))
cow.rod((-1.05, 1.3, 0), (-1.2, 0.5, 0), 0.04, 0, (1, 1, 1), seg=3)
cow.done()

bpy.ops.export_scene.gltf(filepath=OUT_GLB, export_format="GLB", export_apply=True, export_vertex_color="ACTIVE", export_yup=True)
print("DONE", len(buf))
