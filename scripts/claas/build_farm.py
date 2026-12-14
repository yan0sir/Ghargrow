"""The homepage farm set: a stack of small bales, seed and fertilizer sacks, a pallet of spare parts and a grain cart.
Each is its own node, standing at the origin (the cart sits where the AXION tows it)."""
exec(compile(open(globals()["HERE"] + "/lib.py", encoding="utf-8").read(), "lib.py", "exec"), globals())

MAT.update({
    "wood": material("wood", rough=0.82, tex="wood"),
    "woody": material("woody", rough=0.82, tex="woody"),
    "sackw": material("sackw", hexc(0xE6E2D6), 0.72),
    "sackg": material("sackg", hexc(0x1F4A2A), 0.6),
    "card": material("card", hexc(0xB58D5C), 0.9),
    "green": material("green", hexc(0x3F7410), 0.34, coat=0.4),
})
REPEAT["wood"] = REPEAT["woody"] = 0.7
RECTS = json.load(open(f"{TEX}/farm_label.json"))
lab = material("label", rough=0.6, tex="farm_label")
_nt = lab.node_tree
_nt.links.new(next(n for n in _nt.nodes if n.type == "TEX_IMAGE").outputs[1], next(n for n in _nt.nodes if n.type == "BSDF_PRINCIPLED").inputs["Alpha"])
lab.surface_render_method = "BLENDED"
MAT["decal"] = lab

bales, sacks, spares, cart = Part("Bales"), Part("Sacks"), Part("Spares"), Part("Cart")
rng = np.random.default_rng(8)


def pallet(p, w, d):
    for i in range(7):
        rbox(p, "wood", (0, -d / 2 + 0.05 + i * (d - 0.1) / 6, 0.134), (w, 0.098, 0.022), 0.004)
    for i in range(3):
        rbox(p, "wood", (0, -d / 2 + 0.05 + i * (d - 0.1) / 2, 0.011), (w, 0.098, 0.022), 0.004)
        for x in (-w / 2 + 0.07, 0, w / 2 - 0.07):
            rbox(p, "woody", (x, -d / 2 + 0.05 + i * (d - 0.1) / 2, 0.061), (0.13, 0.098, 0.078), 0.005)
    for x in (-w / 2 + 0.07, 0, w / 2 - 0.07):
        rbox(p, "woody", (x, 0, 0.111), (0.098, d, 0.022), 0.004)


# ── bales ────────────────────────────────────────────────────────────────
kinds = []
for k in range(3):
    b = Part(f"B{k}")
    bale(b, (0, 0, 0), (0.98, 0.46, 0.4), 2, seed=20 + k, rough=0.008)
    kinds.append(b)
n = 0
for l in range(3):
    deep = 2 if l == 2 else 4
    for i in range(2):
        for j in range(deep):
            put(f"Bale{n}", kinds[n % 3], ((i - 0.5) * 1.0 + rng.normal(0, 0.012), (j - (deep - 1) / 2) * 0.475, 0.205 + l * 0.405), bales, rz=math.pi * (n % 2) + rng.normal(0, 0.018))
            n += 1
for x, y, z, a in ((1.85, -0.95, 0.205, 0.5), (2.15, 0.4, 0.205, 1.3), (1.95, -0.3, 0.61, 0.95)):
    put(f"Bale{n}", kinds[n % 3], (x, y, z), bales, rz=a)
    n += 1


# ── sacks ────────────────────────────────────────────────────────────────
def sack(name, mat, key):
    """a filled woven bag: pillow-shaped, sewn flat at both ends"""
    p = Part(name)
    L, W, H = 0.45, 0.285, 0.094

    def half(a, b, s):
        ex, ey = max(0.0, 1 - abs(a) ** 9), max(0.0, 1 - abs(b) ** 6)
        fold = 0.006 * math.sin(b * 17 + a * 3) * abs(a) ** 3 + 0.004 * math.sin(a * 13 + b * 5)
        return s * (H * (ex * ey) ** 0.42 + fold * (ex * ey) ** 0.3) + 0.003 * s

    nu, nv = (14, 10) if LOW else (34, 22)
    bm = bmesh.new()
    g = {}
    for s in (1, -1):
        for i in range(nu + 1):
            for j in range(nv + 1):
                a, b = 2 * i / nu - 1, 2 * j / nv - 1
                w = W * (1 - 0.05 * (1 - a * a)) * (1 + 0.03 * abs(a) ** 8)
                g[s, i, j] = bm.verts.new((a * L, b * w, half(a, b, s)))
    for s in (1, -1):
        for i in range(nu):
            for j in range(nv):
                bm.faces.new([g[s, i, j], g[s, i + 1, j], g[s, i + 1, j + 1], g[s, i, j + 1]])
    ring = [(i, 0) for i in range(nu)] + [(nu, j) for j in range(nv)] + [(i, nv) for i in range(nu, 0, -1)] + [(0, j) for j in range(nv, 0, -1)]
    for k, q in enumerate(ring):
        m = ring[(k + 1) % len(ring)]
        bm.faces.new([g[1, *q], g[1, *m], g[-1, *m], g[-1, *q]])
    dump(p, mat, bm)
    for s in (-1, 1):
        rbox(p, mat, (s * (L + 0.014), 0, 0), (0.04, W * 2, 0.009), 0.003)
        sweep(p, "tine" if mat == "sackw" else "sackw", [(s * (L + 0.008), -W, 0.006), (s * (L + 0.008), W, 0.006)], 0.0025, 5)
    f = lambda x, y, o: V((x, y, half(x / L, min(1, max(-1, y / W)), 1) + o))
    decal_wrap(p, key, f, 0, 0, 0.72, off=0.003, nu=24, nv=14)
    return p


seed_, npk = sack("SackSeed", "sackw", "seed"), sack("SackNpk", "sackg", "npk")
pallet(sacks, 1.25, 1.05)
z, n = 0.235, 0
for layer in range(5):
    for i in (-1, 1):
        a = rng.normal(0, 0.025)
        if layer % 2:
            put(f"Sack{n}", npk, (i * 0.005, i * 0.285, z), sacks, rz=a)
        else:
            put(f"Sack{n}", seed_, (i * 0.29, 0, z), sacks, rz=math.pi / 2 + a)
        n += 1
    z += 0.172
# one leaning on the stack, one lying in front
put("SackLean", seed_, (-0.28, -0.8, 0.41), sacks, rz=-math.pi / 2 + 0.06, ry=math.radians(64))
put("SackFlat", npk, (1.12, -0.5, 0.098), sacks, rz=0.35)

# ── spare parts ──────────────────────────────────────────────────────────
pallet(spares, 1.6, 1.2)
c = V((-0.36, 0.02, 0.0))
for s in (-1, 1):
    for i in range(5):
        rbox(spares, "wood", c + V((0, s * 0.29, 0.21 + i * 0.118)), (0.8, 0.018, 0.108), 0.004)
        rbox(spares, "woody", c + V((s * 0.391, 0, 0.21 + i * 0.118)), (0.018, 0.56, 0.108), 0.004)
    for x in (-0.36, 0.36):
        rbox(spares, "wood", c + V((x, s * 0.308, 0.446)), (0.075, 0.02, 0.59), 0.004)
    for q in (0.17, 0.72):
        rbox(spares, "wood", c + V((0, s * 0.308, q)), (0.65, 0.02, 0.07), 0.004)
for i in range(6):
    rbox(spares, "woody", c + V((-0.345 + i * 0.138, 0, 0.752)), (0.13, 0.63, 0.02), 0.004)
decal(spares, "crate", c + V((0, -0.301, 0.445)), 0.62)
t1 = agwheel("T1", 0.42, 0.28, 0.2, 20, 0.022, hub=0.05, nuts=6, dish=0.04, sweepback=0.25)
t2 = agwheel("T2", 0.5, 0.3, 0.24, 22, 0.026, hub=0.06, nuts=8, dish=0.05, sweepback=0.3)
for i in range(2):
    put(f"Tyre{i}", t1, (0.5, 0.06, 0.3 + i * 0.29), spares, rx=-math.pi / 2, ry=i * 0.4)
put("TyreLean", t2, (0.62, -0.8, 0.48), spares, rx=math.radians(-15), rz=0.35)
gear(spares, "silver", c + V((-0.12, -0.02, 0.8)), (0.12, -0.2, 1), 0.17, 0.05, 26, 0.3)
gear(spares, "iron", c + V((0.2, 0.1, 0.79)), (0, 0, 1), 0.1, 0.05, 18, 0.3)
rbox(spares, "card", (-0.92, -0.72, 0.11), (0.34, 0.26, 0.22), 0.006, rot("Z", 18))
rbox(spares, "card", (-0.9, -0.72, 0.3), (0.26, 0.2, 0.16), 0.006, rot("Z", -8))
for i in range(3):  # oil filters
    lathe_(spares, "lime", (-0.5 + i * 0.13, -0.78 - 0.03 * i, 0), (0, 0, 1), [(0, 0), (0.048, 0), (0.05, 0.01), (0.05, 0.13), (0.046, 0.145), (0.03, 0.15), (0, 0.15)], 28)
    lathe_(spares, "dark", (-0.5 + i * 0.13, -0.78 - 0.03 * i, 0.15), (0, 0, 1), [(0, 0), (0.044, 0), (0.044, 0.012), (0, 0.012)], 24)

# ── grain cart, behind the AXION ─────────────────────────────────────────
X = -4.5
ring = lambda x0, x1, w, z: [(X + x0, -w, z), (X + x1, -w, z), (X + x1, w, z), (X + x0, w, z)]
loft(cart, "green", [ring(-1.3, 1.3, 0.5, 0.98), ring(-2.35, 2.35, 1.3, 1.95), ring(-2.45, 2.45, 1.34, 2.75)], caps=False)
loft(cart, "dark", [ring(-2.38, 2.38, 1.27, 2.45), ring(-2.4, 2.4, 1.29, 2.74)], caps=False)
for a, b in (((-2.45, -1.34), (2.45, -1.34)), ((2.45, -1.34), (2.45, 1.34)), ((2.45, 1.34), (-2.45, 1.34)), ((-2.45, 1.34), (-2.45, -1.34))):
    sweep(cart, "green", [(X + a[0], a[1], 2.76), (X + b[0], b[1], 2.76)], 0.05, 8)
for s in (-1, 1):
    for i in range(6):
        x = -2.1 + i * 0.84
        sweep(cart, "green", [(X + x * 0.56, s * 0.53, 1.0), (X + x * 0.97, s * 1.32, 1.95), (X + x, s * 1.36, 2.73)], 0.032, 6)
    decal(cart, "cart", (X, s * 1.365, 2.36), 2.1, (-s, 0, 0))
    for x in (-0.95, 0.95):
        sweep(cart, "dark", [(X + x, s * 0.55, 0.8), (X + x * 1.1, s * 0.95, 1.5)], 0.05, 6)
bm = bmesh.new()  # the load, heaped in the middle
nx, ny = 18, 10
gv = [[bm.verts.new((X - 2.38 + 4.76 * i / nx, -1.26 + 2.52 * j / ny, 2.52 + 0.5 * (math.sin(math.pi * i / nx) * math.sin(math.pi * j / ny)) ** 0.8 + rng.normal(0, 0.008))) for j in range(ny + 1)] for i in range(nx + 1)]
for i in range(nx):
    for j in range(ny):
        bm.faces.new((gv[i][j], gv[i + 1][j], gv[i + 1][j + 1], gv[i][j + 1]))
dump(cart, "grain", bm)
rbox(cart, "dark", (X, 0, 0.82), (3.0, 0.3, 0.2), 0.03)
rbox(cart, "dark", (X, 0, 0.8), (0.3, 2.5, 0.22), 0.03)
for s in (-1, 1):
    sweep(cart, "dark", [(X + 1.5, s * 0.5, 0.86), (-1.5, s * 0.08, 0.6)], 0.07, 8)
rod(cart, "iron", (-1.55, 0, 0.6), (-0.98, 0, 0.55), 0.06, 14)
rod(cart, "green", (X + 2.3, -1.0, 1.1), (X + 2.6, -1.1, 3.3), 0.19, 20)  # unloading auger, folded across the front
rod(cart, "green", (X + 2.62, -1.1, 3.25), (X + 2.62, 1.3, 2.3), 0.17, 20)
rod(cart, "plastic", (X + 2.62, 1.28, 2.3), (X + 2.62, 1.5, 1.95), 0.19, 20)
for s in (-1, 1):
    lamp(cart, (X - 2.3, s * 1.0, 1.7), (-1, 0, 0), 0.06, 0.03, "tail")
w = agwheel("W", 0.85, 0.65, 0.42, 22, 0.045, hub=0.12, nuts=10, dish=0.12)
put("CartN", w, (X, -1.5, 0.85), cart)
put("CartF", w, (X, 1.5, 0.85), cart, mirror=True)

hid = (*kinds, seed_, npk, t1, t2, w)
TRIS = build([bales, sacks, spares, cart, *hid], hid)
ONLY = globals().get("ONLY")  # names to keep, so the cart can travel in a file of its own
if ONLY:
    for o in [o for o in sc.collection.all_objects if o.parent is None and o.name not in ONLY]:
        for ch in [*o.children_recursive, o]:
            bpy.data.objects.remove(ch, do_unlink=True)
if globals().get("SPREAD"):  # only to look at them side by side
    for name, at in (("Bales", (0, 0, 0)), ("Sacks", (3.6, -1, 0)), ("Spares", (-2.6, -1.5, 0)), ("Cart", (3.5, 5.5, 0))):
        bpy.data.objects[name].location = at
    bpy.context.view_layer.update()
