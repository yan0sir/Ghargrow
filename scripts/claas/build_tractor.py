"""AXION 820 and ARION 640C. Run inside Blender with TEX, HERE and MODEL = "axion" | "arion" (LOW = True for the far copy).
Rear axle at x = 0, faces +X."""
exec(compile(open(globals()["HERE"] + "/lib.py", encoding="utf-8").read(), "lib.py", "exec"), globals())

AX = globals().get("MODEL", "axion") == "axion"
if AX:
    WB, RR, RW, FR, FW = 2.98, 0.98, 0.68, 0.76, 0.56
    X0, XN, TIP, P = 1.24, 3.02, 3.80, 4.2
    top = lambda x: 2.17 - 0.028 * (x - X0) - 0.028 * (x - X0) ** 2
    wid = lambda x: 0.505 - 0.02 * (x - X0)
    CH = 0.0
else:
    WB, RR, RW, FR, FW = 2.82, 0.92, 0.60, 0.70, 0.50
    X0, XN, TIP, P = 1.2, 2.60, 3.62, 2.6
    top = lambda x: 2.06 - 0.05 * (x - X0) - 0.055 * (x - X0) ** 2
    wid = lambda x: 0.485 - 0.028 * (x - X0)
    CH = -0.1  # the cab sits a little lower
TY, FY = 1.02, 0.98  # wheel centres
EN, EM = 4.6, 3.4
low = lambda x: 1.43 - 0.13 * (x - X0)


def nose(x):
    q = max(0.0, min(1.0, (x - XN) / (TIP - XN)))
    return (1 - q**P) ** (1 / P)


def inside(x, y, z):
    if x < X0 or x > TIP or z < low(x):
        return False
    k = nose(x)
    h = (top(x) - low(x)) * k
    w = wid(x) * (0.8 + 0.2 * k)
    return h > 1e-4 and abs(y / w) ** EN + ((z - low(x)) / h) ** EM <= 1


body = Part("Body")
hood = Part("Hood", (X0 + 0.06, 0, top(X0)), body)
engine = Part("Engine", (2.4, 0, 1.3), body)
fan = Part("Fan", (3.02 if AX else 2.86, 0, 1.52), engine)
cab = Part("Cab", (0.45, 0, 1.5 + CH), body)
mounts = Part("Mounts", (0.45, 0, 1.4), body)
lift = Part("Lift", (-0.36, 0, 0.92), body)
front = Part("FrontLink", (WB + 0.75, 0, 0.95), body)
heads = [Part(f"Head{i+1}", (1.72 + i * 0.185, 0, 1.72), engine) for i in range(6)]
gears = [Part("GearA", (0.66, 0, 1.0), body), Part("GearB", (1.13, 0, 1.06), body), Part("GearC", (1.55, 0, 0.98), body)]


# ── bonnet ───────────────────────────────────────────────────────────────
def skin(u, v):
    q = u
    ph = max(0.0, (q - 0.5) / 0.5) * math.radians(89.9)
    x = X0 + (XN - X0) * min(1, q / 0.5) + (TIP - XN) * math.sin(ph) ** (2 / P)
    k = math.cos(ph) ** (2 / P)
    h, w = (top(x) - low(x)) * k, wid(x) * (0.8 + 0.2 * k)
    th = math.pi * v
    c, s = math.cos(th), math.sin(th)
    return (x, -w * math.copysign(abs(c) ** (2 / EN), c), low(x) + h * s ** (2 / EM))


shell(hood, "lime", skin, 56, 44, -0.018)
near = lambda a, b, o: (lambda q: V((a, q.y - o, b)))(cast(inside, (a, -1.2, b), (0, 1, 0)) or V((a, -wid(a), b)))
face = lambda a, b, o: (lambda q: V((q.x + o, a, b)))(cast(inside, (TIP + 0.4, a, b), (-1, 0, 0), 3) or V((TIP, a, b)))
over = lambda a, b, o: (lambda q: V((a, b, q.z + o)))(cast(inside, (a, b, 2.8), (0, 0, -1), 2.4))


def sides(mat, pts, **k):
    patch(hood, mat, pts, near, **k)
    patch(hood, mat, pts, lambda a, b, o: (lambda q: V((q.x, -q.y, q.z)))(near(a, b, o)), **k)


def slats(x0, x1, n, z0, z1, lean, w=0.022):
    """curved air slats let into a black recess"""
    sides("gloss", [(x0 - 0.05, z0 - 0.03, 0.05), (x1 + 0.05, z0 - 0.03, 0.05), (x1 + 0.05 - lean, z1 + 0.02, 0.05), (x0 - 0.05 - lean, z1 + 0.02, 0.05)], off=0.004)
    for i in range(n):
        x = x0 + (x1 - x0) * i / (n - 1)
        sides("lime", [(x - w, z0), (x + w * 0.4, z0), (x + w * 0.4 - lean, z1), (x - w - lean, z1)], off=0.016, depth=0.02, step=0.08)


g0 = low(TIP)
if AX:
    # tall black grille wrapped over the nose, black side windows, white name plate
    patch(hood, "gloss", [(-0.3, g0 + 0.18, 0.1), (0.3, g0 + 0.18, 0.1), (0.33, g0 + 0.5, 0.08), (0.27, 1.82, 0.12), (-0.27, 1.82, 0.12), (-0.33, g0 + 0.5, 0.08)], face, off=0.012, step=0.05)
    for i in range(9 if not LOW else 0):
        z = g0 + 0.25 + i * 0.048
        patch(hood, "plastic", [(-0.25, z), (0.25, z), (0.25, z + 0.018), (-0.25, z + 0.018)], face, off=0.02, step=0.08)
    sides("gloss", [(2.62, 1.36, 0.1), (3.5, 1.27, 0.12), (3.6, 1.72, 0.14), (3.35, 1.9, 0.1), (2.72, 1.98, 0.1)], off=0.008, step=0.05)
    slats(2.16, 2.46, 6, 1.46, 1.98, 0.06)
    sides("white", [(1.3, 1.62, 0.03), (1.98, 1.6, 0.1), (1.94, 2.02, 0.05), (1.3, 2.06, 0.03)], off=0.006)
    sides("plastic", [(1.3, 1.5), (2.6, 1.34, 0.04), (2.6, 1.375, 0.04), (1.3, 1.545)], off=0.008)
    L1 = [(y, g0 + 0.34) for y in (-0.385, 0.385)] + [(y, 1.62) for y in (-0.375, 0.375)]
    LC = (0.0, 1.71, 0.3)
else:
    # ARION: black mask on the sloping nose, pairs of round lamps under it, rib vents in the side
    patch(hood, "gloss", [(-0.23, g0 + 0.34, 0.08), (0.23, g0 + 0.34, 0.08), (0.27, 1.66, 0.12), (-0.27, 1.66, 0.12)], face, off=0.01, step=0.045)
    sides("gloss", [(2.66, 1.4, 0.08), (3.0, 1.36, 0.08), (3.08, 1.6, 0.1), (2.9, 1.74, 0.08), (2.72, 1.76, 0.08)], off=0.008, step=0.05)
    slats(2.2, 2.5, 5, 1.5, 1.82, 0.05, 0.024)
    sides("white", [(1.26, 1.68, 0.03), (1.98, 1.64, 0.03), (2.06, 1.88, 0.05), (1.26, 1.94, 0.03)], off=0.006)
    sides("plastic", [(1.26, 1.5), (2.5, 1.36, 0.04), (2.5, 1.39, 0.04), (1.26, 1.535)], off=0.008)
    L1 = [(y, g0 + 0.16) for y in (-0.33, -0.2, 0.2, 0.33)] + [(y, g0 + 0.36) for y in (-0.33, 0.33)]
    LC = (0.0, 1.56, 0.26)
for y, z in L1:
    q = cast(inside, (TIP + 0.4, y, z), (-1, 0, 0), 3)
    lamp(hood, q + V((0.026, 0, 0)), (1, y * 0.5, 0.05), 0.052 if AX else 0.05, 0.06)
q = cast(inside, (TIP + 0.4, LC[0], LC[1]), (-1, 0, 0), 3)
q2 = cast(inside, (TIP + 0.4, 0, LC[1] + 0.05), (-1, 0, 0), 3)
decal(hood, "claas_white", q + V((0.03, 0, 0.0)), LC[2], (0, 1, 0), q2 - q)
far = lambda a, b, o: (lambda q: V((q.x, -q.y, q.z)))(near(a, b, o))
for s in (-1, 1):
    f = near if s < 0 else far
    decal_wrap(hood, "claas", f, 1.66, 1.94 if AX else 1.82, 0.46 if AX else 0.42, s > 0, -0.03)
    decal_wrap(hood, "axion" if AX else "arion", f, 1.72 if AX else 1.6, 1.75 if AX else 1.6, 0.34 if AX else 0.28, s > 0, -0.03)

# ── chassis, axles, gearbox, engine ──────────────────────────────────────
slab(body, "dark", [(-0.42, 0.66, 0.08), (0.3, 0.6, 0.1), (1.35, 0.66, 0.05), (1.35, 1.18, 0.05), (0.25, 1.28, 0.1), (-0.42, 1.2, 0.1)], -0.3, 0.3, 0.03)
slab(body, "iron", [(-0.36, 0.72, 0.1), (0.34, 0.72, 0.1), (0.34, 1.22, 0.12), (-0.36, 1.22, 0.12)], -0.38, 0.38, 0.03)
for x in (0.42, 0.86, 1.28):
    rbox(body, "iron", (x, 0, 0.93), (0.05, 0.68, 0.6), 0.02)
for s in (-1, 1):
    lathe_(body, "iron", (0, s * 0.38, RR), (0, s, 0), [(0, 0), (0.25, 0), (0.25, 0.06), (0.2, 0.1), (0.16, 0.3), (0.2, 0.34), (0.2, 0.4), (0, 0.4)], 32)
    lug_nuts(body, (0, s * 0.43, RR), (0, s, 0), 0.225, 10, 0.016, 0.02)
    # frame rails to the nose
    slab(body, "dark", [(1.3, 0.74, 0.03), (WB + 0.55, 0.86, 0.03), (WB + 0.62, 1.08, 0.03), (1.3, 1.04, 0.03)], s * 0.3 - 0.02, s * 0.3 + 0.02, 0.008)
slab(body, "iron", [(1.36, 0.55, 0.08), (2.5, 0.6, 0.08), (2.5, 0.86), (1.36, 0.86)], -0.2, 0.2, 0.03)  # sump
# sprung front axle: beam, steering ram, hubs
rbox(body, "dark", (WB, 0, FR), (0.2, 1.05, 0.17), 0.04)
lathe_(body, "iron", (WB, 0, FR), (1, 0, 0), [(0, -0.2), (0.12, -0.2), (0.19, -0.06), (0.19, 0.06), (0.1, 0.2), (0, 0.2)], 28)
rod(body, "iron", (1.35, 0, 0.72), (WB - 0.15, 0, FR - 0.02), 0.045, 14)
for s in (-1, 1):
    rod(body, "iron", (WB, s * 0.46, FR), (WB, s * 0.74, FR), 0.13, 28)
    rod(body, "iron", (WB, s * 0.58, FR - 0.2), (WB, s * 0.58, FR + 0.2), 0.055, 16)
    ram(body, (WB - 0.17, s * 0.06, FR + 0.02), (WB - 0.17, s * 0.54, FR + 0.02), 0.032)
    ram(body, (WB - 0.02, s * 0.3, FR + 0.1), (WB + 0.02, s * 0.27, FR + 0.36), 0.04, 0.6)
    # engine side covers under the bonnet line
    slab(body, "plastic", [(1.28, 1.0, 0.04), (2.25, 1.0, 0.1), (2.1, 1.32, 0.1), (1.28, 1.46, 0.04)], s * 0.43 - 0.015, s * 0.43 + 0.015, 0.01)
# engine: block, head, filters, turbo, belts, radiators
slab(engine, "iron", [(1.5, 0.84, 0.04), (2.82, 0.84, 0.04), (2.82, 1.5, 0.04), (1.5, 1.5, 0.04)], -0.21, 0.21, 0.02)
slab(engine, "dark", [(1.54, 1.48), (2.78, 1.48), (2.78, 1.64, 0.02), (1.54, 1.64, 0.02)], -0.17, 0.17, 0.015)
for i in range(6):
    for s in (-1, 1):
        rbox(engine, "dark", (1.72 + i * 0.185, s * 0.22, 1.2), (0.12, 0.03, 0.42), 0.012)
rod(engine, "iron", (1.62, 0.25, 1.56), (2.7, 0.25, 1.56), 0.05, 16)  # exhaust manifold
for i in range(6):
    rod(engine, "iron", (1.72 + i * 0.185, 0.16, 1.56), (1.72 + i * 0.185, 0.26, 1.56), 0.032, 12)
    pipe(engine, "silver", [(1.72 + i * 0.185, -0.12, 1.7), (1.72 + i * 0.185, -0.2, 1.66), (1.74 + i * 0.16, -0.24, 1.5)], 0.007, 6)
lathe_(engine, "iron", (2.2, 0.32, 1.72), (1, 0, 0), [(0, -0.12), (0.06, -0.12), (0.11, -0.07), (0.12, 0), (0.08, 0.05), (0.07, 0.14), (0, 0.14)], 28)
pipe(engine, "gloss", [(2.34, 0.32, 1.72), (2.6, 0.34, 1.74), (2.8, 0.3, 1.6), (2.96, 0.26, 1.5)], 0.045, 14)
for x in (1.66, 1.82):
    rod(engine, "white", (x, -0.3, 1.02), (x, -0.3, 1.3), 0.055, 20)
    rod(engine, "iron", (x, -0.3, 1.3), (x, -0.3, 1.36), 0.06, 20)
for z, r, y in ((1.1, 0.12, 0), (1.4, 0.07, -0.14), (1.42, 0.06, 0.16)):
    lathe_(engine, "silver", (2.86, y, z), (1, 0, 0), [(0, 0), (r, 0), (r * 0.92, 0.015), (r, 0.03), (0, 0.03)], 28)
pipe(engine, "plastic", [(2.875, 0.12, 1.1), (2.875, 0.22, 1.42), (2.875, 0.16, 1.48), (2.875, -0.14, 1.475), (2.875, -0.2, 1.4), (2.875, -0.12, 1.1), (2.875, 0, 0.985), (2.875, 0.12, 1.1)], 0.012, 6)
fx = fan.o.x
for i in range(9):
    a = 2 * math.pi * i / 9
    e = V((0, math.cos(a), math.sin(a)))
    t = V((0, -math.sin(a), math.cos(a)))
    box_ = [fan.o + e * r + (t * w + V((1, 0, 0)) * h) for r, w, h in ((0.05, -0.03, -0.02), (0.22, -0.05, -0.025), (0.22, 0.05, 0.025), (0.05, 0.03, 0.02))]
    loft(fan, "plastic", [box_, [q + V((0.006, 0, 0)) for q in box_]])
lathe_(fan, "plastic", fan.o, (1, 0, 0), [(0, -0.04), (0.06, -0.04), (0.06, 0.04), (0, 0.04)], 20)
rbox(engine, "plastic", (fx + 0.09, 0, 1.48), (0.06, 0.66 if AX else 0.56, 0.62 if AX else 0.5), 0.02)
for i in range(3):
    w = (0.6 - i * 0.04) * (1 if AX else 0.85)
    rbox(engine, "silver", (fx + 0.16 + i * 0.07, 0, 1.46 - i * 0.04), (0.04, w, 0.54 - i * 0.07), 0.006)
    for j in range(0 if LOW else 13):
        rbox(engine, "dark", (fx + 0.183 + i * 0.07, 0, 1.24 + j * 0.034), (0.004, w - 0.05, 0.01), 0)
for h in heads:
    rbox(h, "silver", (h.o.x, 0, 1.69), (0.15, 0.24, 0.09), 0.02)
    rod(h, "gloss", (h.o.x, 0, 1.73), (h.o.x, 0, 1.77), 0.035, 16)
    for s in (-1, 1):
        sweep(h, "bolt", [(h.o.x, s * 0.09, 1.73), (h.o.x, s * 0.09, 1.75)], 0.012, 6)
# gear set that fans out of the gearbox
for p, r, n, w in ((gears[0], 0.33, 34, 0.1), (gears[1], 0.19, 20, 0.12), (gears[2], 0.28, 28, 0.09)):
    gear(p, "silver", p.o, (0, 1, 0), r, w, n)
    lathe_(p, "iron", p.o, (0, 1, 0), [(0.03, -w * 0.62), (r * 0.36, -w * 0.62), (r * 0.36, w * 0.62), (0.03, w * 0.62), (0.03, -w * 0.62)], 32)
    lathe_(p, "brass", p.o, (0, 1, 0), [(r * 0.42, -w * 0.53), (r * 0.6, -w * 0.53), (r * 0.6, w * 0.53), (r * 0.42, w * 0.53), (r * 0.42, -w * 0.53)], 32)
    rod(p, "chrome", p.o - V((0, 0.13, 0)), p.o + V((0, 0.13, 0)), 0.035, 18)

# fuel tank, steps, battery box
for s in (-1, 1):
    slab(body, "plastic", [(0.98 + (0.02 if s < 0 else 0), 0.6, 0.12), (1.86, 0.62, 0.14), (1.86, 1.02, 0.1), (1.52, 1.3, 0.12), (0.98, 1.32, 0.05)], s * 0.36, s * 0.74, 0.05, seg=3)
    for i in range(4):
        z = 0.42 + i * 0.27
        y = 0.86 - i * 0.03
        rbox(body, "plastic", (1.2, s * y, z), (0.44, 0.22, 0.035), 0.012)
        rbox(body, "silver", (1.2, s * y, z + 0.019), (0.38, 0.17, 0.006), 0.002)
    for x in (0.97, 1.43):
        slab(body, "plastic", [(0.95, 0.38), (0.98, 0.38), (0.86, 1.36), (0.8, 1.36)], x - 0.012, x + 0.012, 0.005, plane="yz", warp=(lambda v, s=s: V((v.x, v.y * s, v.z))))

# ── rear fenders ─────────────────────────────────────────────────────────
Rf = RR + 0.13
for s in (-1, 1):
    def top_(u, v, s=s):
        a = math.radians(8 + 158 * u)
        r = Rf + 0.075 * (1 - v) ** 1.5 - 0.02 * v**6 + 0.02 * math.sin(math.pi * u)
        return (r * math.cos(a) * (1.0 if a < 1.57 else 1.02), s * (0.66 + 0.56 * v), RR + r * math.sin(a))

    shell(body, "lime", top_, 34, 10, -0.02 * s)

    def lip(u, v, s=s):
        a = math.radians(2 + 168 * u)
        r = Rf + 0.004 - 0.09 * v**2.2
        return (r * math.cos(a), s * (1.2 + 0.17 * v), RR + r * math.sin(a))

    shell(body, "plastic", lip, 34, 5, -0.018 * s)
    # inner wall from the fender down to the axle
    wall = arc((0, RR), Rf + 0.05, 10, 165, 24)
    slab(body, "lime", wall + [(-0.75, 1.25), (0.75, 1.15)], s * 0.66 - 0.015, s * 0.66 + 0.015, 0.006)
    # tail lamps and work light on the rear edge
    a = math.radians(152)
    c = V((Rf * 1.02 * math.cos(a) - 0.05, s * 0.93, RR + Rf * math.sin(a) + 0.02))
    rbox(body, "plastic", c, (0.07, 0.34, 0.12), 0.03, rot("Y", 30))
    for dy, m in ((-0.08, "tail"), (0.08, "amber")):
        lamp(body, c + V((-0.035, s * dy, 0.01)), (-0.95, 0, 0.3), 0.045, 0.02, m)
    # front fenders on stays
    def ff(u, v, s=s):
        a = math.radians(24 + 136 * u)
        r = FR + 0.1 + 0.03 * math.cos(u * 3) - 0.05 * abs(v * 2 - 1) ** 3
        return (WB + r * math.cos(a), s * (FY - FW * 0.56 + FW * 1.12 * v), FR + r * math.sin(a))

    shell(body, "plastic", ff, 26, 10, -0.016 * s)
    pipe(body, "dark", [(WB, s * 0.46, FR + 0.04), (WB - 0.02, s * 0.5, FR + 0.5), (WB, s * 0.62, FR + FR + 0.02), (WB, s * 0.9, FR + FR + 0.07)], 0.026, 12)

# ── front linkage with weight ────────────────────────────────────────────
slab(body, "dark", [(WB + 0.34, 0.72, 0.05), (WB + 0.74, 0.72, 0.05), (WB + 0.78, 1.1, 0.06), (WB + 0.34, 1.14, 0.04)], -0.3, 0.3, 0.025)
fxx = WB + 0.78
for s in (-1, 1):
    slab(front, "dark", [(fxx - 0.1, 0.94, 0.05), (fxx + 0.1, 0.98, 0.05), (fxx + 0.5, 0.64, 0.05), (fxx + 0.44, 0.54, 0.05), (fxx + 0.02, 0.8, 0.04)], s * 0.3 - 0.03, s * 0.3 + 0.03, 0.01)
    ram(front, (fxx - 0.02, s * 0.36, 0.66), (fxx + 0.2, s * 0.36, 0.9), 0.035)
    lathe_(front, "silver", (fxx + 0.47, s * 0.42, 0.59), (0, s, 0), [(0, -0.05), (0.07, -0.05), (0.07, 0.05), (0, 0.05)], 20)
ram(front, (fxx + 0.02, 0, 1.18), (fxx + 0.44, 0, 1.12), 0.032, 0.6)
lathe_(front, "shaft", (fxx + 0.06, 0, 0.8), (1, 0, 0), [(0.0, 0), (0.11, 0), (0.11, 0.1), (0.095, 0.1), (0.09, 0.01), (0, 0.01)], 24)
x1 = fxx + 0.44
wt = [(-0.62, 0.62, 0.08), (0.62, 0.62, 0.08), (0.66, 0.9, 0.08), (0.56, 1.04, 0.08), (0.3, 1.06, 0.05), (0.24, 0.98, 0.04), (-0.24, 0.98, 0.04), (-0.3, 1.06, 0.05), (-0.56, 1.04, 0.08), (-0.66, 0.9, 0.08)]
slab(front, "iron", wt, x1, x1 + 0.42, 0.016, plane="yz", seg=4)
slab(front, "dark", [(-0.24, 0.68, 0.03), (0.24, 0.68, 0.03), (0.24, 0.74, 0.03), (-0.24, 0.74, 0.03)], x1 + 0.4, x1 + 0.425, 0.004, plane="yz")
decal(front, "claas_white", (x1 + 0.426, 0, 0.86), 0.44, (0, 1, 0), (0, 0, 1))

# ── rear linkage: lower links, lift rods, rams, top link, drawbar ─────────
for s in (-1, 1):
    slab(lift, "dark", [(-0.3, 0.6, 0.05), (-0.36, 0.5, 0.05), (-1.18, 0.5, 0.05), (-1.24, 0.56, 0.05), (-1.18, 0.64, 0.05), (-0.36, 0.7, 0.05)], s * 0.42 - 0.02, s * 0.42 + 0.02, 0.008)
    lathe_(lift, "silver", (-1.2, s * 0.42, 0.57), (0, 1, 0), [(0.03, -0.035), (0.075, -0.035), (0.085, 0), (0.075, 0.035), (0.03, 0.035), (0.03, -0.035)], 24)
    slab(lift, "iron", [(-0.1, 1.32, 0.06), (-0.12, 1.2, 0.05), (-0.74, 1.3, 0.05), (-0.74, 1.4, 0.05)], s * 0.3 - 0.03, s * 0.3 + 0.03, 0.01)
    rod(lift, "silver", (-0.7, s * 0.31, 1.35), (-0.78, s * 0.4, 0.95), 0.022, 12)
    rod(lift, "iron", (-0.78, s * 0.4, 0.98), (-0.84, s * 0.42, 0.6), 0.035, 14)
    ram(lift, (-0.36, s * 0.36, 0.72), (-0.6, s * 0.34, 1.3), 0.045)
    rod(lift, "iron", (-0.46, s * 0.2, 0.6), (-0.98, s * 0.39, 0.56), 0.016, 10)
ram(lift, (-0.42, 0, 1.22), (-1.12, 0, 1.06), 0.032, 0.62)
rod(lift, "silver", (-1.14, -0.06, 1.05), (-1.14, 0.06, 1.05), 0.05, 16)
rbox(lift, "dark", (-0.42, 0, 0.98), (0.12, 0.34, 0.5), 0.02)
rod(lift, "silver", (-0.47, 0, 0.82), (-0.62, 0, 0.82), 0.035, 18)
slab(lift, "dark", [(-0.3, 0.36), (-1.02, 0.36, 0.06), (-1.02, 0.42, 0.06), (-0.3, 0.44)], -0.06, 0.06, 0.01)
for i in range(4):
    for s in (-1, 1):
        rod(lift, "shaft" if i % 2 else "red", (-0.46, s * (0.1 + 0.05 * (i // 2)), 1.34 - (i % 2) * 0.07), (-0.54, s * (0.1 + 0.05 * (i // 2)), 1.33 - (i % 2) * 0.07), 0.018, 12)

# ── cab ──────────────────────────────────────────────────────────────────
z0, z1 = 1.36 + CH, 2.9 + CH
A0, A1 = V((1.24, 0.6, z0 + 0.16)), V((1.12, 0.69, z1))
B0, B1 = V((0.5, 0.72, z0 + 0.1)), V((0.46, 0.71, z1))
C0, C1 = V((-0.5, 0.62, z0 + 0.44)), V((-0.46, 0.66, z1))
m = lambda q, s: V((q.x, q.y * s, q.z))
slab(cab, "plastic", [(-0.5, z0 + 0.42, 0.05), (0.12, z0 + 0.3, 0.2), (0.48, z0, 0.1), (1.22, z0, 0.06), (1.27, z0 + 0.18, 0.04), (0.6, z0 + 0.2, 0.1), (0.1, z0 + 0.46, 0.1), (-0.5, z0 + 0.5, 0.04)], -0.62, 0.62, 0.02)
for s in (-1, 1):
    for a, b, r in ((A0, A1, 0.034), (B0, B1, 0.036), (C0, C1, 0.036)):
        pa, pb = m(a, s), m(b, s)
        mid = (pa + pb) / 2 + V((0.015, s * 0.035, 0))
        pipe(cab, "plastic", [pa, mid, pb], r, 12)
    rod(cab, "plastic", m(A1, s), m(C1, s), 0.036, 12)
    # door and rear quarter glass, gently bowed
    for q0, q1, q2, q3, bow in ((A0, B0, B1, A1, 0.05), (B0, C0, C1, B1, 0.04)):
        def gl(u, v, s=s, q=(q0, q1, q2, q3), b=bow):
            lo, hi = q[0].lerp(q[1], u), q[3].lerp(q[2], u)
            w = lo.lerp(hi, v)
            return (w.x, s * (w.y + b * math.sin(math.pi * v) * 0.7 + 0.012 * math.sin(math.pi * u)), w.z)

        shell(cab, "glass", gl, 6, 8, 0.008 * s)
    pipe(cab, "plastic", [m(A0, s), V((0.95, s * 0.7, z0 + 0.03)), m(B0, s)], 0.026, 10)
    pipe(cab, "plastic", [m(B0, s), V((0.1, s * 0.7, z0 + 0.34)), m(C0, s)], 0.026, 10)
    rail(cab, "gloss", [(1.14, s * 0.72, z0 + 0.45), (1.14, s * 0.8, z0 + 0.5), (1.08, s * 0.8, z0 + 1.1), (1.08, s * 0.74, z0 + 1.15)], 0.014, 0.05)  # grab rail
    rbox(cab, "silver", (0.6, s * 0.775, z0 + 0.62), (0.12, 0.02, 0.035), 0.01)  # door handle
    # mirrors on arms, indicator
    rail(cab, "gloss", [(1.1, s * 0.7, z1 - 0.16), (1.24, s * 1.02, z1 - 0.1), (1.24, s * 1.06, z1 - 0.42)], 0.016, 0.06)
    rbox(cab, "gloss", (1.25, s * 1.08, z1 - 0.3), (0.07, 0.2, 0.4), 0.035, seg=3)
    rbox(cab, "chrome", (1.212, s * 1.08, z1 - 0.3), (0.006, 0.16, 0.34), 0.002)
    rail(cab, "gloss", [(1.2, s * 0.64, z0 + 0.62), (1.24, s * 0.86, z0 + 0.62)], 0.014)
    rbox(cab, "amber", (1.25, s * 0.9, z0 + 0.62), (0.06, 0.1, 0.055), 0.018)
    # roof work lights at the back
    lamp(cab, (-0.6, s * 0.5, z1 + 0.06), (-1, 0, -0.1), 0.05)
rod(cab, "plastic", m(A1, -1), m(A1, 1), 0.034, 12)
rod(cab, "plastic", m(C1, -1), m(C1, 1), 0.034, 12)
shell(cab, "glass", lambda u, v: (lambda w: (w.x + 0.07 * math.sin(math.pi * u), w.y, w.z))(m(A0, -1).lerp(m(A0, 1), u).lerp(m(A1, -1).lerp(m(A1, 1), u), v)), 10, 6, 0.008)
shell(cab, "glass", lambda u, v: (lambda w: (w.x - 0.05 * math.sin(math.pi * u), w.y, w.z))(m(C0, -1).lerp(m(C0, 1), u).lerp(m(C1, -1).lerp(m(C1, 1), u), v)), 10, 6, -0.008)
pipe(cab, "gloss", [(1.31, 0.1, z0 + 0.3), (1.325, -0.12, z0 + 0.66), (1.28, -0.2, z0 + 0.98)], 0.009, 8)  # wiper
# roof: rounded white cap on a black headliner, deep black visor with lamps and the model name
RX0, RX1, RY = -0.66, 1.26, 0.82


def roof(k, z, g=0.0):
    pts = rounded([(RX0 + g, -RY + g + 0.06, 0.16), (RX1 - 0.16 - g, -RY + g, 0.2), (RX1 - g, -0.42, 0.3), (RX1 - g, 0.42, 0.3), (RX1 - 0.16 - g, RY - g, 0.2), (RX0 + g, RY - g - 0.06, 0.16)], 7)
    return [(x, y, z) for x, y in pts]


loft(cab, "plastic", [roof(0, z1 - 0.02, 0.06), roof(0, z1 + 0.02, 0.01), roof(0, z1 + 0.11, 0.0)])
loft(cab, "white", [roof(0, z1 + 0.112, -0.004), roof(0, z1 + 0.15, 0.0), roof(0, z1 + 0.185, 0.03), roof(0, z1 + 0.205, 0.1), roof(0, z1 + 0.212, 0.3)])
vis = [(-0.8, z1 - 0.05, 0.06), (0.8, z1 - 0.05, 0.06), (0.8, z1 + 0.1, 0.05), (0.5, z1 + 0.17, 0.1), (-0.5, z1 + 0.17, 0.1), (-0.8, z1 + 0.1, 0.05)]
slab(cab, "gloss", vis, 1.06, 1.3, 0.035, plane="yz", seg=3, warp=lambda v: V((v.x - 0.16 * abs(v.y / 0.8) ** 2.2, v.y, v.z)))
for y in (-0.62, -0.44, 0.44, 0.62):
    lamp(cab, (1.302 - 0.16 * abs(y / 0.8) ** 2.2, y, z1 + 0.045), (1, y * 0.35, -0.08), 0.052, 0.03)
decal(cab, "roof_axion" if AX else "roof_arion", (1.306, 0, z1 + 0.06), 0.36, (0, 1, 0), (0, 0, 1))
rod(cab, "plastic", (-0.5, -0.66, z1 + 0.16), (-0.5, -0.66, z1 + 0.28), 0.02, 10)
lathe_(cab, "amber", (-0.5, -0.66, z1 + 0.28), (0, 0, 1), [(0, 0), (0.055, 0), (0.06, 0.02), (0.05, 0.11), (0.03, 0.135), (0, 0.14)], 24)
rod(cab, "plastic", (-0.2, 0.3, z1 + 0.2), (-0.35, 0.3, z1 + 0.6), 0.006, 6)
# inside: seat, wheel, dash, armrest with screen, headliner
fl = z0 + 0.1
rbox(cab, "dark", (0.5, 0, fl + 0.02), (1.35, 1.1, 0.05), 0.02)
slab(cab, "seat", [(-0.02, fl + 0.48, 0.05), (0.5, fl + 0.46, 0.08), (0.5, fl + 0.6, 0.06), (0.04, fl + 0.58, 0.06)], -0.26, 0.26, 0.05, seg=3)
slab(cab, "seat", [(-0.08, fl + 0.5, 0.06), (0.1, fl + 0.5, 0.06), (0.0, fl + 1.12, 0.08), (-0.14, fl + 1.1, 0.06)], -0.25, 0.25, 0.05, seg=3)
slab(cab, "seat", [(-0.12, fl + 1.12, 0.04), (-0.02, fl + 1.13, 0.04), (-0.05, fl + 1.32, 0.05), (-0.14, fl + 1.3, 0.05)], -0.15, 0.15, 0.04, seg=3)
decal(cab, "claas", (0.0, 0, fl + 1.23), 0.2, (0, 1, 0), (-0.1, 0, 1))
lathe_(cab, "plastic", (0.22, 0, fl + 0.02), (0, 0, 1), [(0, 0), (0.22, 0), (0.2, 0.08), (0.15, 0.12), (0.18, 0.42), (0.2, 0.45), (0, 0.45)], 20)
slab(cab, "dark", [(0.94, fl, 0.05), (1.16, fl, 0.05), (1.2, fl + 0.66, 0.06), (0.9, fl + 0.76, 0.08)], -0.3, 0.3, 0.05, seg=3)
rod(cab, "plastic", (0.94, 0, fl + 0.66), (0.79, 0, fl + 0.8), 0.04, 14)
d, sv_, uv_ = frame((0.15, 0, -0.14))
ringc = V((0.77, 0, fl + 0.82))
sweep(cab, "plastic", [ringc + (sv_ * math.cos(t) + uv_ * math.sin(t)) * 0.2 for t in (i / 28 * 6.2832 for i in range(29))], 0.017, 8, caps=False)
for a in (0, 2.1, 4.2):
    rod(cab, "plastic", ringc, ringc + (sv_ * math.cos(a) + uv_ * math.sin(a)) * 0.2, 0.013, 8)
slab(cab, "dark", [(0.0, fl + 0.62, 0.03), (0.56, fl + 0.64, 0.06), (0.56, fl + 0.72, 0.04), (0.0, fl + 0.7, 0.03)], -0.46, -0.32, 0.03)
rod(cab, "gloss", (0.46, -0.38, fl + 0.7), (0.5, -0.38, fl + 0.84), 0.028, 14, 0.036)
rod(cab, "plastic", (0.62, -0.4, fl + 0.7), (0.72, -0.42, fl + 0.96), 0.012, 8)
rbox(cab, "gloss", (0.74, -0.42, fl + 1.02), (0.035, 0.28, 0.2), 0.015, rot("Z", -20))
rbox(cab, "screen", (0.72, -0.413, fl + 1.02), (0.008, 0.24, 0.16), 0.002, rot("Z", -20))
# exhaust beside the right-hand pillar
ex = V((1.36, -0.66, 0))
rod(body, "iron", ex + V((0.12, 0.2, 1.4)), ex + V((0, 0, 1.6 + CH)), 0.05, 14)
rod(body, "gloss", ex + V((0, 0, 1.55 + CH)), ex + V((0, 0, 2.42 + CH)), 0.085, 24)
rod(body, "silver", ex + V((0, 0, 1.9 + CH)), ex + V((0, 0, 1.94 + CH)), 0.089, 24)
rod(body, "silver", ex + V((0, 0, 2.3 + CH)), ex + V((0, 0, 2.34 + CH)), 0.089, 24)
pipe(body, "gloss", [ex + V((0, 0, 2.4 + CH)), ex + V((0, 0, 2.8 + CH)), ex + V((-0.02, 0, 3.0 + CH)), ex + V((-0.1, 0, 3.1 + CH))], 0.05, 18)
# four sprung cab mounts
for x, y in ((1.06, 0.48), (-0.28, 0.5)):
    for s in (-1, 1):
        zz = z0 + (-0.14 if x > 0 else 0.12)
        spring(mounts, "rim", (x, s * y, zz), (x, s * y, zz + 0.22), 0.055, 0.011, 5, 8)
        rod(mounts, "gloss", (x, s * y, zz - 0.04), (x, s * y, zz + 0.12), 0.03, 16)
        rod(mounts, "chrome", (x, s * y, zz + 0.1), (x, s * y, zz + 0.24), 0.014, 12)
        for q in (-0.01, 0.22):
            rod(mounts, "iron", (x, s * y, zz + q), (x, s * y, zz + q + 0.015), 0.07, 20)

wr = agwheel("WR", RR, RW, RR * 0.54, 22, 0.062, hub=0.16, nuts=10, dish=0.13)
wf = agwheel("WF", FR, FW, FR * 0.53, 20, 0.052, hub=0.15, nuts=10, dish=0.1)
put("WheelRN", wr, (0, -TY, RR))
put("WheelRF", wr, (0, TY, RR), mirror=True)
put("WheelFN", wf, (WB, -FY, FR))
put("WheelFF", wf, (WB, FY, FR), mirror=True)
TRIS = build([body, hood, engine, fan, cab, mounts, lift, front, *heads, *gears, wr, wf], (wr, wf))
