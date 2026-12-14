"""DISCO 9300 rear butterfly mower and DISCO 3600 front mower, in the coordinates of the AXION that carries them
(its rear axle is x = 0, its front linkage ends near x = 4.2). Faces +X, ground z = 0, near side -Y."""
exec(compile(open(globals()["HERE"] + "/lib.py", encoding="utf-8").read(), "lib.py", "exec"), globals())

L = 3.4  # cutter bar
N = 8
frame_ = Part("Frame")
shafts = Part("Shafts", (-1.6, 0, 0.95), frame_)
parts = [frame_, shafts]

disc = Part("D")
lathe_(disc, "dark", (0, 0, 0), (0, 0, 1), [(0, 0.1), (0.05, 0.1), (0.07, 0.085), (0.1, 0.05), (0.17, 0.03), (0.17, 0.018), (0, 0.018)], 32)
slab(disc, "dark", [(0.25 * math.cos(a), 0.16 * math.sin(a)) for a in (i / 28 * 6.2832 for i in range(28))], 0.012, 0.03, 0.006, plane="xy")
for s in (-1, 1):
    slab(disc, "chrome", [(s * 0.2, -0.025), (s * 0.31, -0.02), (s * 0.325, 0.02), (s * 0.2, 0.025)], 0.0, 0.006, 0.001, plane="xy")
    sweep(disc, "bolt", [(s * 0.205, 0, 0.03), (s * 0.205, 0, 0.045)], 0.018, 6)
parts.append(disc)


def unit(tag, o, y0, y1, d, white_front=False):
    """a mowing unit: bar with discs, guard, conditioner, hood. d = -1 runs to the near side"""
    ox, oy, oz = o
    w = Part(tag, o, frame_)
    guard, hood, rot_ = Part("Guard" + tag, o, w), Part("Hood" + tag, o, w), Part("Rotor" + tag, (ox - 0.62, (y0 + y1) / 2, 0.34), w)
    ym, ln = (y0 + y1) / 2, abs(y1 - y0)
    lo, hi = min(y0, y1), max(y0, y1)
    X = lambda x: ox + x
    # wave-shaped cutter bar with skids
    wave = []
    for i in range(N * (4 if LOW else 8) + 1):
        t = i / (N * (4 if LOW else 8))
        wave.append((X(0.16 + 0.07 * math.cos((t * N - 0.5) * 2 * math.pi)), lo + t * ln))
    slab(w, "dark", wave + [(X(-0.2), hi), (X(-0.2), lo)], 0.045, 0.085, 0.008, plane="xy")
    slab(w, "silver", [(X(0.1), 0.03), (X(0.18), 0.05), (X(0.18), 0.04), (X(0.1), 0.018), (X(-0.2), 0.014), (X(-0.2), 0.03)], lo + 0.02, hi - 0.02, 0)
    for i in range(N):
        y = lo + (i + 0.5) * ln / N
        rod(w, "iron", (X(0.02), y, 0.08), (X(0.02), y, 0.1), 0.075, 22)
        put(f"Disc{tag}{i + 1}", disc, (X(0.02), y, 0.085), w, rz=0.75 * (i % 2) * 2.09)
        if not LOW:
            lug_nuts(w, (X(-0.12), y, 0.085), (0, 0, 1), 0.05, 5, 0.008, 0.008)
    # conditioner with V tines
    c = rot_.o
    rod(rot_, "iron", c - V((0, ln / 2 - 0.12, 0)), c + V((0, ln / 2 - 0.12, 0)), 0.085, 24)
    for i in range(12 if LOW else 30):
        y = -ln / 2 + 0.18 + i * (ln - 0.36) / (11 if LOW else 29)
        for k in range(3 if LOW else 4):
            a = math.radians(k * (120 if LOW else 90) + i * 37)
            e = V((math.cos(a), 0, math.sin(a)))
            for s in (-1, 1):
                rod(rot_, "silver", c + V((0, y, 0)) + e * 0.08, c + V((0, y + s * 0.025, 0)) + e * 0.23, 0.0075, 5)
    for y in (lo + 0.03, hi - 0.03):
        slab(w, "lime", [(X(0.1), 0.1, 0.05), (X(0.22), 0.5, 0.1), (X(-0.1), 0.78, 0.1), (X(-0.75), 0.74, 0.1), (X(-0.95), 0.4, 0.1), (X(-0.8), 0.14, 0.08)], y - 0.012, y + 0.012, 0.004)
    # carrier: lime tube along the unit with plates, gearbox, yellow drive shaft
    rbox(w, "lime", (X(-0.28), ym, 0.86), (0.16, ln - 0.1, 0.14), 0.025)
    rail(w, "lime", [(X(0.3), lo + 0.12, 0.66), (X(0.3), lo + 0.12, 0.84), (X(0.3), hi - 0.12, 0.84), (X(0.3), hi - 0.12, 0.66)], 0.022, 0.1)
    for f in (0.06, 0.36, 0.64, 0.94):
        y = lo + f * ln
        slab(w, "lime", [(X(-0.36), 0.8, 0.02), (X(-0.2), 0.95, 0.04), (X(0.32), 0.84, 0.04), (X(0.32), 0.78, 0.04), (X(-0.2), 0.78)], y - 0.012, y + 0.012, 0.004)
    # guard: canvas top on lime edges, rounded skirt falling in front
    prof = rounded([(X(-0.2), 0.8), (X(0.28), 0.8, 0.12), (X(0.72), 0.68, 0.16), (X(0.8), 0.18)], 6)
    th = 0.012
    bm = bmesh.new()
    ny = 6 if LOW else 26
    rows = []
    for j in range(ny + 1):
        y = lo - 0.04 + j / ny * (ln + 0.08)
        end = 0.06 * max(0.0, abs(2 * j / ny - 1) - 0.9) / 0.1
        rows.append([bm.verts.new((x - end * (x > X(0.3)) - (0.012 * math.sin(j * 2.4) if z < 0.5 else 0), y, z)) for x, z in prof])
    for a, b in zip(rows, rows[1:]):
        for i in range(len(prof) - 1):
            bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    me_mat = "canvasw" if white_front else "canvas"
    dump(guard, me_mat, bm)
    for y in (lo - 0.04, hi + 0.04):
        slab(guard, "canvas", prof + [(X(-0.2), 0.18)], y - 0.004, y + 0.004, 0.001)
    q = prof[len(prof) // 2]
    for a in (0.28, 0.6):
        k = min(range(len(prof)), key=lambda i: abs(prof[i][0] - X(a)))
        rod(guard, "lime", (prof[k][0], lo, prof[k][1] + 0.012), (prof[k][0], hi, prof[k][1] + 0.012), 0.014, 8)
    if white_front:
        side_x = X(0.8) + 0.006
        decal(guard, "claas", (side_x + 0.03, ym - 0.7, 0.42), 0.8, (0, 1, 0), (-0.12, 0, 1))
        decal(guard, "disco36", (side_x + 0.03, ym + 0.95, 0.42), 0.62, (0, 1, 0), (-0.12, 0, 1))
    # conditioner hood: white plate with lime ribs and the name, swath doors
    hp = rounded([(X(-0.22), 0.82), (X(-0.75), 0.86, 0.16), (X(-1.12), 0.6, 0.14), (X(-1.2), 0.28), (X(-1.18), 0.28), (X(-1.1), 0.59, 0.13), (X(-0.75), 0.835, 0.15), (X(-0.22), 0.795)], 6)
    slab(hood, "dark", hp, lo, hi, 0.003)
    slab(hood, "white", [(X(-0.86), 0.84), (X(-1.125), 0.62, 0.1), (X(-1.205), 0.31), (X(-1.2), 0.31), (X(-1.12), 0.62, 0.1), (X(-0.86), 0.834)], lo + 0.5, hi - 0.5, 0.002, warp=lambda v: V((v.x - 0.004, v.y, v.z + 0.004)))
    for i in range(6):
        y = lo + 0.06 + i * (ln - 0.12) / 5
        slab(hood, "lime", [(X(-0.3), 0.84), (X(-0.76), 0.88, 0.16), (X(-1.15), 0.62, 0.14), (X(-1.24), 0.26, 0.02), (X(-1.2), 0.26), (X(-1.1), 0.6, 0.12), (X(-0.76), 0.83, 0.14), (X(-0.3), 0.8)], y - 0.014, y + 0.014, 0.004)
    rod(hood, "lime", (X(-1.22), lo, 0.27), (X(-1.22), hi, 0.27), 0.022, 12)
    decal(hood, "claas", (X(-1.196), ym, 0.49), 0.56, (0, -1, 0), (0.24, 0, 1))
    decal(hood, "disco36" if white_front else "disco93", (X(-1.196), ym - 0.656, 0.48), 0.54, (0, -1, 0), (0.24, 0, 1))
    return w, guard, hood, rot_


MAT["canvasw"] = material("canvasw", hexc(0xE4E6E2), 0.7, double=True)

# ── rear: headstock on the lower links, beam, white gear cover, folding arms ───────────────────────────
for s in (-1, 1):
    slab(frame_, "dark", [(-1.28, 0.42, 0.05), (-1.2, 0.66, 0.05), (-1.4, 1.5, 0.06), (-1.56, 1.5, 0.06), (-1.5, 0.42, 0.05)], s * 0.42 - 0.03, s * 0.42 + 0.03, 0.01)
    rod(frame_, "silver", (-1.2, s * 0.36, 0.57), (-1.2, s * 0.5, 0.57), 0.03, 14)
    rail(frame_, "dark", [(-1.75, s * 0.42, 0.8), (-1.72, s * 0.5, 0.4), (-1.72, s * 0.5, 0.06)], 0.03, 0.06)
    rbox(frame_, "dark", (-1.72, s * 0.5, 0.05), (0.2, 0.14, 0.03), 0.01)
rbox(frame_, "dark", (-1.46, 0, 0.6), (0.14, 0.9, 0.14), 0.02)
rbox(frame_, "dark", (-1.48, 0, 1.42), (0.14, 0.9, 0.14), 0.02)
slab(frame_, "lime", [(-1.42, 1.1, 0.06), (-1.42, 1.48, 0.08), (-2.6, 1.42, 0.12), (-2.95, 1.12, 0.1), (-2.9, 0.98, 0.06), (-2.5, 1.02, 0.1)], -0.17, 0.17, 0.03, seg=3)
slab(frame_, "white", [(-1.5, 1.44, 0.06), (-1.6, 1.72, 0.14), (-2.1, 1.74, 0.2), (-2.6, 1.42, 0.1)], -0.23, 0.23, 0.07, seg=4)
decal(frame_, "warn", (-1.8, -0.234, 1.58), 0.09)
slab(frame_, "iron", [(-2.0, 0.74, 0.06), (-2.0, 1.02, 0.06), (-2.45, 1.02, 0.06), (-2.45, 0.74, 0.06)], -0.2, 0.2, 0.04, seg=3)
for i in range(4):
    pipe(frame_, "gloss", [(-0.55, -0.1 + i * 0.06, 1.3), (-0.95, -0.12 + i * 0.07, 1.62), (-1.5, -0.1 + i * 0.06, 1.6), (-1.7, -0.08 + i * 0.05, 1.45)], 0.012, 8)
pto(shafts, (-0.62, 0, 0.82), (-2.0, 0, 0.88), 0.055)
for s, tag in ((-1, "WingN"), (1, "WingF")):
    # arm from the beam out to the unit, float and folding cylinders, mower suspension
    slab(frame_, "lime", [(0.12, 1.2, 0.06), (0.12, 1.4, 0.08), (0.75, 1.42, 0.12), (1.42, 1.16, 0.12), (1.42, 0.98, 0.05), (1.3, 0.96, 0.05), (0.7, 1.2, 0.15)], -2.5, -2.3, 0.025, plane="yz", warp=lambda v, s=s: V((v.x, v.y * s, v.z)), seg=3)
    ram(frame_, (-2.3, s * 0.24, 1.56), (-2.36, s * 1.25, 1.2), 0.05)
    pto(shafts, (-2.2, s * 0.2, 0.88), (-2.5, s * 1.5, 0.96), 0.05)
    y0, y1 = s * 1.2, s * (1.2 + L)
    u = unit(tag, (-2.55, s * 1.28, 0.95), y0, y1, s)
    w = u[0]
    parts += u
    slab(w, "lime", [(s * 1.2, 0.86, 0.04), (s * 1.2, 1.1, 0.06), (s * 1.5, 1.14, 0.08), (s * 2.9, 0.98, 0.08), (s * 2.9, 0.9, 0.03)], -2.62, -2.44, 0.02, plane="yz")
    slab(w, "iron", [(-2.72, 0.88, 0.05), (-2.72, 1.06, 0.06), (-2.36, 1.06, 0.06), (-2.36, 0.88, 0.05)], s * 1.5 - 0.12, s * 1.5 + 0.12, 0.03, seg=3)
    ram(w, (-2.75, s * 1.35, 1.12), (-2.8, s * 2.5, 1.02), 0.036)
    lathe_(w, "gloss", (-2.75, s * 2.75, 1.12), (0, 0, 1), [(0, -0.09), (0.05, -0.08), (0.075, -0.03), (0.075, 0.03), (0.05, 0.08), (0, 0.09)], 24)  # float accumulator
    # swath belt behind the unit: lime cradle with a dark moving belt
    b = Part("Belt" + tag, (-3.95, s * 2.6, 0.62), w)
    bp = rounded([(-3.78, 0.36, 0.05), (-4.5, 0.36, 0.05), (-4.5, 0.43, 0.05), (-3.78, 0.43, 0.05)], 4)
    slab(b, "gloss", bp, min(s * 1.3, s * 4.4), max(s * 1.3, s * 4.4), 0.004)
    for i in range(0 if LOW else 16):
        rbox(b, "dark", (-4.14, s * (1.4 + i * 0.2), 0.437), (0.68, 0.025, 0.016), 0.005)
    for x in (-3.76, -4.53):
        rbox(b, "lime", (x, s * 2.85, 0.4), (0.04, 3.16, 0.13), 0.012)
    for y in (1.28, 4.42):
        rod(b, "silver", (-3.76, s * y, 0.395), (-4.53, s * y, 0.395), 0.05, 18)
    for y in (1.7, 4.0):
        rail(b, "lime", [(-4.14, s * y, 0.5), (-4.14, s * y, 0.98), (-3.4, s * y, 0.98), (-3.1, s * y, 0.9)], 0.028, 0.1)
    parts.append(b)
# rear lighting bar with warning boards
rbox(frame_, "dark", (-2.98, 0, 1.2), (0.06, 2.3, 0.08), 0.012)
for s in (-1, 1):
    decal(frame_, "hatch", (-3.02, s * 0.82, 1.2), 0.44, (0, -1, 0), (0, 0, 1), 0.2)
    rbox(frame_, "white", (-3.005, s * 0.82, 1.2), (0.02, 0.46, 0.22), 0.004)
    rbox(frame_, "plastic", (-3.01, s * 0.48, 1.2), (0.05, 0.16, 0.1), 0.015)
    lamp(frame_, (-3.045, s * 0.5, 1.2), (-1, 0, 0), 0.034, 0.02, "tail")

# ── front: DISCO 3600 on the tractor's front linkage ─────────────────────
FX = 4.95
u = unit("Front", (FX, 0, 0.95), -1.7, 1.7, 1, True)
parts += u
w = u[0]
for s in (-1, 1):
    slab(w, "lime", [(4.1, 0.5, 0.05), (4.1, 1.15, 0.08), (4.24, 1.2, 0.05), (4.7, 0.95, 0.06), (4.75, 0.82, 0.04), (4.28, 0.9, 0.08), (4.24, 0.5, 0.05)], s * 0.45 - 0.03, s * 0.45 + 0.03, 0.012)
    slab(w, "dark", [(3.72, 0.8, 0.05), (3.76, 0.94, 0.05), (4.16, 0.66, 0.05), (4.12, 0.54, 0.05)], s * 0.36 - 0.025, s * 0.36 + 0.025, 0.01)
    spring(w, "shaft", (4.3, s * 0.62, 1.1), (4.78, s * 0.62, 0.9), 0.04, 0.009, 12, 6)
    # lamps on a hoop
    rail(w, "lime", [(4.7, s * 0.9, 0.86), (4.7, s * 0.9, 1.1), (4.7, s * 1.5, 1.1), (4.7, s * 1.5, 0.86)], 0.018, 0.08)
slab(w, "lime", [(4.1, 1.05, 0.05), (4.1, 1.22, 0.06), (4.6, 1.3, 0.12), (5.1, 1.0, 0.1), (5.0, 0.86, 0.05), (4.55, 1.06, 0.1)], -0.14, 0.14, 0.03, seg=3)
rbox(w, "dark", (4.14, 0, 0.62), (0.12, 0.9, 0.12), 0.02)
ram(w, (3.78, 0, 1.15), (4.12, 0, 1.12), 0.03)
pto(w, (3.82, 0, 0.8), (4.62, 0, 0.94), 0.045)
slab(w, "iron", [(4.6, 0.84, 0.05), (4.6, 1.02, 0.05), (4.9, 1.02, 0.05), (4.9, 0.84, 0.05)], -0.16, 0.16, 0.03, seg=3)
for s in (-1, 1):
    rbox(w, "white", (5.62, s * 1.42, 0.86), (0.02, 0.42, 0.2), 0.004)
    decal(w, "hatch", (5.634, s * 1.42, 0.86), 0.4, (0, 1, 0), (0, 0, 1), 0.18)
    rod(w, "dark", (5.6, s * 1.42, 0.8), (5.3, s * 1.42, 0.82), 0.012, 8)
TRIS = build(parts, (disc,))
