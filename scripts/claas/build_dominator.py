"""DOMINATOR 260 straw-walker combine with a C 560 header. Faces +X, ground z = 0, near side -Y."""
exec(compile(open(globals()["HERE"] + "/lib.py", encoding="utf-8").read(), "lib.py", "exec"), globals())

body = Part("Body")
drum = Part("Drum", (0.35, 0, 1.78), body)
concave = Part("Concave", (0.35, 0, 1.78), body)
walk = [Part(f"Walker{i+1}", (-2.1, (i - 2) * 0.285, 1.95), body) for i in range(5)]
front = Part("PanelFront", (0.0, -1.5, 3.05), body)
rear = Part("PanelRear", (-2.0, -1.5, 3.05), body)
tank = Part("Tank", (-0.4, 0, 3.2), body)
lidF, lidR = Part("LidFront", (0.3, 0, 4.02), tank), Part("LidRear", (-1.1, 0, 4.02), tank)
heap = Part("Grain", (-0.4, 0, 3.55), tank)
auger = Part("Auger", (0.25, 1.12, 3.62), body)
chop = Part("Chopper", (-4.35, 0, 1.45), body)
cover = Part("ChopperCover", (-4.35, 0, 1.6), body)
cab = Part("Cab", (1.75, 0, 2.6), body)
head = Part("Header", (3.4, 0, 0.6), body)
reel = Part("Reel", (4.25, 0, 1.42), head)
screw = Part("Screw", (3.52, 0, 0.66), head)

HW = 1.42  # half width of the body

# ── core: frame, side walls, engine deck ─────────────────────────────────
for s in (-1, 1):
    y = s * 0.78
    if s < 0:  # near side: a frame with service openings, so the drum and walkers show behind the raised panels
        for q in ([(1.35, 1.2), (1.35, 1.36), (-4.4, 1.5), (-4.5, 1.36), (-3.2, 1.2)], [(1.2, 2.3), (1.35, 2.5), (1.1, 2.75), (-3.9, 2.75, 0.2), (-4.35, 2.3)],
                  [(1.35, 1.3), (1.35, 2.5), (0.8, 2.5), (0.8, 1.3)], [(0.0, 1.3), (0.0, 2.4), (-0.14, 2.4), (-0.14, 1.3)], [(-2.08, 1.4), (-2.08, 2.4), (-2.16, 2.4), (-2.16, 1.4)], [(-4.2, 1.45), (-4.2, 2.45), (-4.6, 2.0, 0.1), (-4.6, 1.5)]):
            slab(body, "iron", q, y - 0.012, y + 0.012, 0.004)
    else:
        slab(body, "iron", [(1.35, 1.2), (1.35, 2.5), (1.1, 2.75), (-3.9, 2.75, 0.2), (-4.6, 2.0, 0.1), (-4.6, 1.5), (-3.2, 1.2)], y - 0.012, y + 0.012, 0.004)
    rbox(body, "dark", (-1.2, s * 0.74, 1.02), (4.9, 0.12, 0.22), 0.02)
    rbox(body, "dark", (-1.4, s * 1.0, 2.82), (5.2, 0.5, 0.08), 0.02)
for x in (1.1, 0.0, -1.2, -2.6, -3.8):
    rbox(body, "dark", (x, 0, 1.0), (0.1, 1.5, 0.14), 0.015)
# sieve box, fan, rethresher and belts visible behind the open panels
slab(body, "silver", [(-0.6, 1.3), (-3.9, 1.36), (-3.9, 1.46), (-0.6, 1.4)], -0.74, 0.74, 0.008)
for i in range(0 if LOW else 26):
    rbox(body, "galv", (-0.75 - i * 0.12, 0, 1.46), (0.075, 1.44, 0.008), 0, rot("Y", 28))
lathe_(body, "dark", (0.1, 0, 1.05), (0, 1, 0), [(0, -0.72), (0.32, -0.72), (0.32, 0.72), (0, 0.72)], 32)
for s in (-1, 1):
    y = s * 0.84
    for x, z, r in ((0.35, 1.78, 0.36), (-0.35, 2.15, 0.2), (0.1, 1.05, 0.24), (-1.0, 1.5, 0.16), (-3.5, 2.2, 0.26), (1.05, 1.5, 0.17)):
        if s < 0 and (x, z) not in ((0.1, 1.05), (-1.0, 1.5), (1.05, 1.5)):
            continue
        lathe_(body, "iron", (x, y, z), (0, s, 0), [(0, 0), (r, 0), (r, 0.03), (r * 0.9, 0.045), (r, 0.06), (r, 0.09), (r * 0.82, 0.09), (r * 0.7, 0.05), (r * 0.3, 0.05), (r * 0.28, 0.11), (0, 0.11)], 36)
    for path in ([(0.35, 1.42), (0.1, 0.81), (-0.14, 1.08), (-0.02, 1.9), (0.3, 2.14), (0.7, 1.86)], [(-0.35, 2.35), (-3.5, 2.46), (-3.76, 2.2), (-3.5, 1.94), (-0.4, 1.95), (-0.55, 2.15)]):
        if s < 0:
            continue
        q = [(a, y + s * 0.045, b) for a, b in path]
        pipe(body, "plastic", q + [q[0]], 0.022, 8, 5)
# lower side sheets: dark grey, stepped round the front wheel as in the photo
for s in (-1, 1):
    slab(body, "dark", [(0.15, 1.3, 0.05), (-0.35, 0.72, 0.08), (-1.95, 0.66, 0.06), (-2.3, 1.0, 0.1), (-2.55, 1.5, 0.05), (0.15, 1.6)], s * 1.2 - 0.03, s * 1.2 + 0.03, 0.015)
    rbox(body, "plastic", (-1.2, s * 1.235, 0.98), (0.8, 0.02, 0.36), 0.008)
    for k in (-1.55, -0.85):
        rbox(body, "silver", (k, s * 1.25, 1.12), (0.05, 0.02, 0.09), 0.006)
    slab(body, "dark", [(-2.5, 1.5), (-2.65, 1.2, 0.05), (-3.6, 1.28, 0.2), (-4.05, 1.62), (-4.05, 1.75)], s * 1.2 - 0.025, s * 1.2 + 0.025, 0.012)

# ── bodywork: white front wedge, lime middle with the pointed lower edge, lime rear ─────────────────────
for s, a, b in ((-1, front, rear), (1, body, body)):
    y0, y1 = s * HW, s * (HW + 0.07)
    bow = lambda v, s=s: V((v.x, v.y + s * (0.05 * math.sin(max(0.0, min(1.0, (v.z - 1.1) / 2.0)) * math.pi) - 0.16 * max(0.0, (-2.2 - v.x) / 2.4) ** 2), v.z))
    slab(a, "white", [(1.34, 3.16, 0.05), (1.34, 1.72, 0.08), (0.78, 1.5, 0.1), (0.36, 2.06, 0.06), (-0.42, 2.62, 0.05), (-0.42, 3.16)], y0, y1, 0.02, warp=bow)
    slab(a, "lime", [(-0.44, 3.16), (-0.44, 2.64), (0.36, 2.06, 0.06), (0.76, 1.48, 0.08), (0.2, 1.4), (-0.55, 0.86, 0.06), (-0.92, 0.9, 0.06), (-1.3, 1.36, 0.1), (-2.1, 1.42), (-2.1, 3.16)], y0, y1, 0.02, warp=bow)
    slab(b, "lime", [(-2.13, 3.16), (-2.13, 1.42), (-3.7, 1.62, 0.1), (-4.5, 1.72, 0.1), (-4.52, 2.46, 0.2), (-4.1, 3.0, 0.3), (-3.2, 3.14, 0.1)], y0, y1, 0.02, warp=bow)
    yy = s * (HW + 0.126)
    side_decal(a, "claas", 0.42, yy, 2.78, 0.98, s)
    side_decal(a, "dominator", -1.55, yy - s * 0.006, 2.24, 0.72, s, 0.04)
    rbox(b, "gloss", (-2.6, s * (HW + 0.10), 1.62), (0.1, 0.03, 0.05), 0.01)
    for z in (1.75, 2.95):
        rbox(b, "silver", (-2.3, s * (HW + 0.085), z), (0.14, 0.03, 0.03), 0.008)
    # louvre field in the rear panel
    for i in range(0 if LOW else 10):
        rbox(b, "plastic", (-3.55, s * (HW + 0.01 - 0.16 * (1.35 / 2.4) ** 2 + 0.085), 2.2 + i * 0.05), (0.62, 0.03, 0.02), 0.006, rot("X", 30 * s))
# rear wall and roof of the body
slab(body, "lime", [(-1.3, 1.7, 0.1), (1.3, 1.7, 0.1), (1.3, 2.4, 0.2), (1.1, 3.0, 0.3), (-1.1, 3.0, 0.3), (-1.3, 2.4, 0.2)], -4.6, -4.5, 0.03, plane="yz")
decal(body, "claas", (-4.605, 0, 2.68), 0.8, (0, -1, 0), (0, 0, 1))
for s in (-1, 1):
    rbox(body, "plastic", (-4.62, s * 1.1, 2.1), (0.05, 0.16, 0.36), 0.02)
    for z, m in ((2.2, "tail"), (2.1, "amber"), (2.0, "tail")):
        lamp(body, (-4.66, s * 1.1, z), (-1, 0, 0), 0.042, 0.02, m)
slab(body, "dark", [(1.3, 3.1), (1.3, 3.2), (-3.1, 3.2, 0.05), (-4.2, 3.02, 0.1), (-4.4, 2.7), (-4.4, 2.6), (-3.1, 3.1)], -1.38, 1.38, 0.02)
# engine bay behind the tank: block, big round air filter, radiator drum, rails
slab(body, "iron", [(-2.0, 3.2), (-2.0, 3.62, 0.06), (-2.9, 3.62, 0.06), (-2.9, 3.2)], -0.45, 0.35, 0.03)
for i in range(6):
    rbox(body, "silver", (-2.08 - i * 0.14, -0.05, 3.66), (0.1, 0.24, 0.08), 0.015)
pipe(body, "rim", [(-2.2, 0.3, 3.5), (-2.3, 0.5, 3.66), (-2.6, 0.5, 3.7), (-2.8, 0.4, 3.5)], 0.05, 14)
lathe_(body, "plastic", (-2.5, 0.95, 3.5), (1, 0, 0), [(0, -0.4), (0.2, -0.4), (0.24, -0.34), (0.24, 0.3), (0.2, 0.36), (0, 0.36)], 32)
rbox(body, "plastic", (-2.45, -0.98, 3.5), (1.0, 0.34, 0.62), 0.05)
lathe_(body, "dark", (-2.45, -1.16, 3.5), (0, -1, 0), [(0, 0), (0.28, 0), (0.28, 0.03), (0, 0.03)], 36)
for i in range(0 if LOW else 12):
    a = math.pi * i / 12
    rod(body, "silver", (-2.45 - 0.27 * math.cos(a), -1.195, 3.5 - 0.27 * math.sin(a)), (-2.45 + 0.27 * math.cos(a), -1.195, 3.5 + 0.27 * math.sin(a)), 0.004, 5)
rod(body, "gloss", (-3.1, 0.62, 3.1), (-3.1, 0.62, 4.0), 0.07, 20)
pipe(body, "gloss", [(-3.1, 0.62, 3.95), (-3.12, 0.62, 4.08), (-3.22, 0.62, 4.16)], 0.06, 16)
for y in (-1.25, 1.25):
    rail(body, "dark", [(-1.75, y, 3.2), (-1.75, y, 4.0), (-3.6, y, 4.0), (-3.6, y, 3.1)], 0.018, 0.1)
ladder(body, -4.72, -0.85, 1.7, 3.2, 0.34, "y", 6, "silver", 0.016)
lathe_(body, "amber", (-3.6, -1.25, 4.02), (0, 0, 1), [(0, 0), (0.05, 0), (0.055, 0.02), (0.04, 0.12), (0, 0.14)], 20)

# ── threshing: drum with rasp bars, grid concave, beater ─────────────────
lathe_(drum, "iron", drum.o, (0, 1, 0), [(0.0, -0.71), (0.235, -0.71), (0.235, 0.71), (0, 0.71)], 40)
for y in (-0.7, -0.35, 0, 0.35, 0.7):
    lathe_(drum, "dark", drum.o + V((0, y, 0)), (0, 1, 0), [(0.2, -0.012), (0.272, -0.012), (0.272, 0.012), (0.2, 0.012), (0.2, -0.012)], 40)
for i in range(8):
    a = 45 * i
    e = V((math.cos(math.radians(a)), 0, math.sin(math.radians(a))))
    rbox(drum, "silver", drum.o + e * 0.282, (0.04, 1.42, 0.075), 0.01, rot("Y", -a))
    for k in range(0 if LOW else 24):
        rbox(drum, "silver", drum.o + e * 0.304 + V((0, -0.68 + k * 0.059, 0)), (0.012, 0.016, 0.07), 0, rot("Y", -a) @ rot("X", 24 if i % 2 else -24))
rod(drum, "chrome", drum.o - V((0, 0.82, 0)), drum.o + V((0, 0.82, 0)), 0.04, 20)
for i in range(9):
    a = math.radians(195 + i * 14)
    c = concave.o + V((math.cos(a) * 0.36, 0, math.sin(a) * 0.36))
    rbox(concave, "galv", c, (0.05, 1.42, 0.014), 0.003, rot("Y", -math.degrees(a)))
for k in range(0 if LOW else 30):
    y = -0.7 + k * 0.0483
    pts = arc((concave.o.x, concave.o.z), 0.37, 192, 310, 12)
    sweep(concave, "galv", [(x, y, z) for x, z in pts], 0.006, 5)
for y in (-0.72, 0, 0.72):
    pts = arc((concave.o.x, concave.o.z), 0.36, 190, 312, 14) + list(reversed(arc((concave.o.x, concave.o.z), 0.43, 190, 312, 14)))
    slab(concave, "galv", pts, y - 0.01, y + 0.01, 0.003)
lathe_(body, "iron", (-0.35, 0, 2.15), (0, 1, 0), [(0, -0.71), (0.1, -0.71), (0.1, 0.71), (0, 0.71)], 20)
for i in range(6):
    rbox(body, "iron", (-0.35 + 0.14 * math.cos(i * 1.047), 0, 2.15 + 0.14 * math.sin(i * 1.047)), (0.12, 1.4, 0.015), 0.003, rot("Y", -60 * i))

# ── five straw walkers: stepped troughs with raised saw-tooth sides ──────
for w in walk:
    y = w.o.y
    for st in range(4):
        x0, x1 = -0.25 - st * 0.95, -0.25 - (st + 1) * 0.95
        za, zb = 1.92 - st * 0.05, 2.06 - st * 0.05
        slab(w, "galv", [(x0, za), (x1, zb), (x1, zb - 0.025), (x0, za - 0.03)], y - 0.125, y + 0.125, 0.004)
        for k in range(0 if LOW else 8):
            t = (k + 0.5) / 8
            rbox(w, "dark", (x0 + (x1 - x0) * t, y, za + (zb - za) * t + 0.002), (0.05, 0.2, 0.006), 0)
        for s in (-1, 1):
            tooth = []
            for k in range(5):
                a, b = x0 + (x1 - x0) * k / 5, x0 + (x1 - x0) * (k + 1) / 5
                z = lambda x: za + (zb - za) * (x - x0) / (x1 - x0)
                tooth += [(a, z(a) + 0.03), (b, z(b) + 0.13)]
            slab(w, "silver", tooth + [(x1, zb - 0.06), (x0, za - 0.06)], y + s * 0.126 - 0.004, y + s * 0.126 + 0.004, 0)
    for x in (-0.9, -3.3):
        rod(w, "iron", (x, y - 0.13, 1.86), (x, y + 0.13, 1.86), 0.045, 16)
        rbox(w, "iron", (x, y, 1.92), (0.12, 0.1, 0.12), 0.02)

# ── grain tank, lids, unloading auger ────────────────────────────────────
TX0, TX1 = 1.0, -1.72
slab(tank, "white", [(TX0, 3.2), (TX0 + 0.04, 3.95, 0.05), (TX1, 3.95, 0.05), (TX1, 3.2)], -1.3, -1.25, 0.012)
slab(tank, "white", [(TX0, 3.2), (TX0 + 0.04, 3.95, 0.05), (TX1, 3.95, 0.05), (TX1, 3.2)], 1.25, 1.3, 0.012)
for x in (TX0, TX1):
    rbox(tank, "white", (x, 0, 3.57), (0.05, 2.56, 0.74), 0.012)
rbox(tank, "dark", ((TX0 + TX1) / 2, 0, 3.24), (TX0 - TX1, 2.5, 0.04), 0.01)
for s in (-1, 1):
    rbox(tank, "white", ((TX0 + TX1) / 2, s * 1.29, 3.97), (TX0 - TX1 + 0.1, 0.08, 0.05), 0.015)
for x in (TX0 + 0.02, TX1):
    rbox(tank, "white", (x, 0, 3.97), (0.08, 2.6, 0.05), 0.015)
rod(tank, "silver", (-0.4, 0.4, 3.4), (-0.4, -0.9, 3.9), 0.09, 18)
for lid, x0, x1 in ((lidF, TX0 + 0.04, -0.34), (lidR, -0.38, TX1)):
    sgn = 1 if x0 > 0 else -1
    slab(lid, "white", [(x0, 4.0, 0.02), ((x0 + x1) / 2, 4.06, 0.3), (x1, 4.12, 0.02), (x1, 4.15, 0.02), ((x0 + x1) / 2, 4.1, 0.3), (x0, 4.04, 0.02)] if lid is lidF else [(x0, 4.12, 0.02), ((x0 + x1) / 2, 4.06, 0.3), (x1, 4.0, 0.02), (x1, 4.04, 0.02), ((x0 + x1) / 2, 4.1, 0.3), (x0, 4.15, 0.02)], -1.3, 1.3, 0.01)
    for i in range(5):
        y = -1.0 + i * 0.5
        rbox(lid, "dark", ((x0 + x1) / 2, y, 4.1), (abs(x1 - x0) * 0.7, 0.02, 0.02), 0.005)
bm = bmesh.new()
rng = np.random.default_rng(2)
G = 12 if LOW else 34
gv = [[bm.verts.new((TX1 + 0.03 + (TX0 - TX1 - 0.04) * i / G, -1.24 + 2.48 * j / G, 3.28 + 0.62 * (math.cos((i / G - 0.5) * 2.4) * math.cos((j / G - 0.5) * 2.2)) ** 1.2 + rng.random() * 0.012)) for j in range(G + 1)] for i in range(G + 1)]
for i in range(G):
    for j in range(G):
        bm.faces.new((gv[i][j], gv[i + 1][j], gv[i + 1][j + 1], gv[i][j + 1]))
dump(heap, "grain", bm)
ao = auger.o
rod(body, "white", (0.25, 1.12, 2.9), (0.25, 1.12, 3.5), 0.19, 28)
lathe_(body, "dark", (0.25, 1.12, 3.42), (0, 0, 1), [(0.16, 0), (0.24, 0), (0.24, 0.05), (0.16, 0.05), (0.16, 0)], 32)
pipe(auger, "white", [ao + V((0, 0, -0.12)), ao + V((-0.02, 0, 0.05)), ao + V((-0.14, 0, 0.16)), ao + V((-0.4, 0, 0.19))], 0.185, 28, 5)
rod(auger, "white", ao + V((-0.3, 0, 0.185)), ao + V((-4.1, 0, 0.38)), 0.165, 32)
for t in (0.02, 0.5, 0.97):
    q = (ao + V((-0.3, 0, 0.185))).lerp(ao + V((-4.1, 0, 0.38)), t)
    lathe_(auger, "silver", q, (-1, 0, 0.05), [(0.14, -0.025), (0.185, -0.025), (0.185, 0.025), (0.14, 0.025), (0.14, -0.025)], 32)
pipe(auger, "plastic", [ao + V((-4.08, 0, 0.38)), ao + V((-4.3, 0, 0.38)), ao + V((-4.5, 0, 0.24)), ao + V((-4.62, 0, 0.0))], [0.19] * 1 + [0.19] * 0 or 0.19, 28, 5) if False else sweep(auger, "plastic", [ao + V(q) for q in ((-4.08, 0, 0.38), (-4.26, 0, 0.375), (-4.4, 0, 0.31), (-4.52, 0, 0.18), (-4.6, 0, 0.0))], [0.18, 0.2, 0.205, 0.2, 0.19], sg(28))

# ── chopper ──────────────────────────────────────────────────────────────
co = chop.o
rod(chop, "iron", co - V((0, 0.7, 0)), co + V((0, 0.7, 0)), 0.09, 28)
rod(chop, "chrome", co - V((0, 0.82, 0)), co + V((0, 0.82, 0)), 0.035, 16)
for i in range(36):
    a = (i % 4) * 90 + (i // 4) * 22
    e = V((math.cos(math.radians(a)), 0, math.sin(math.radians(a))))
    y = -0.66 + i * 0.0377
    rbox(chop, "dark", co + e * 0.1 + V((0, y, 0)), (0.06, 0.028, 0.05), 0.004, rot("Y", -a))
    rbox(chop, "chrome", co + e * 0.2 + V((0, y, 0)), (0.17, 0.007, 0.045), 0.002, rot("Y", -a))
for i in range(0 if LOW else 28):
    rbox(body, "silver", (-4.08, -0.68 + i * 0.05, 1.3), (0.2, 0.005, 0.07), 0, rot("Y", 30))
slab(cover, "dark", [(-3.98, 1.78, 0.05), (-4.3, 1.9, 0.15), (-4.78, 1.62, 0.1), (-4.74, 1.58), (-4.3, 1.84, 0.14), (-3.98, 1.74)], -0.84, 0.84, 0.01)
for s in (-1, 1):
    slab(cover, "dark", [(-3.98, 1.78, 0.05), (-4.3, 1.9, 0.15), (-4.78, 1.62, 0.1), (-4.9, 1.2, 0.05), (-4.2, 1.08, 0.1), (-3.98, 1.2)], s * 0.85 - 0.012, s * 0.85 + 0.012, 0.005)
    lathe_(cover, "iron", (-4.35, s * 0.88, 1.45), (0, s, 0), [(0, 0), (0.16, 0), (0.16, 0.06), (0.12, 0.06), (0.1, 0.03), (0, 0.03)], 28)
slab(cover, "dark", [(-4.6, 1.16), (-5.15, 0.92, 0.03), (-5.15, 0.95, 0.03), (-4.6, 1.2)], -0.86, 0.86, 0.006)
for i in range(7):
    y = -0.72 + i * 0.24
    slab(cover, "dark", [(-4.62, 1.15), (-5.14, 0.92), (-5.1, 0.78, 0.03), (-4.66, 0.98)], y - 0.006, y + 0.006, 0.002)

# ── cab ──────────────────────────────────────────────────────────────────
Z0, Z1 = 2.5, 3.92
XA0, XA1, XC = 2.62, 2.78, 1.28  # raked windscreen: top further forward
W0, W1 = 0.82, 0.9
rbox(cab, "dark", (1.9, 0, Z0 - 0.06), (1.5, 1.8, 0.16), 0.04)
slab(cab, "white", [(1.25, Z0 - 0.2), (2.62, Z0 - 0.24, 0.1), (2.74, Z0 + 0.02, 0.08), (2.64, Z0 + 0.14, 0.05), (1.25, Z0 + 0.06)], -0.9, 0.9, 0.04)
decal(cab, "claas", (2.75, 0, Z0 - 0.06), 0.56, (0, 1, 0), (-0.1, 0, 1))
for s in (-1, 1):
    rbox(cab, "lime", (2.6, s * 0.78, Z0 - 0.2), (0.24, 0.3, 0.2), 0.05, seg=3)
    lamp(cab, (2.725, s * 0.78, Z0 - 0.2), (1, 0, -0.05), 0.07, 0.03)
    for a, b in (((XA0, W0, Z0), (XA1, W1, Z1)), ((XC, W0, Z0), (XC, W1, Z1)), ((1.72, W0 + 0.01, Z0), (1.72, W1 + 0.01, Z1))):
        rod(cab, "plastic", (a[0], s * a[1], a[2]), (b[0], s * b[1], b[2]), 0.035, 12)
    for x0, x1, t0, t1 in ((XA0, 1.72, XA1, 1.72), (1.72, XC, 1.72, XC)):
        shell(cab, "glass", lambda u, v, s=s: ((x0 + (x1 - x0) * u) * (1 - v) + (t0 + (t1 - t0) * u) * v, s * (W0 + (W1 - W0) * v + 0.02 * math.sin(math.pi * v)), Z0 + (Z1 - Z0) * v), 5, 6, 0.008 * s)
    rail(cab, "gloss", [(2.5, s * 0.92, Z0 + 0.1), (2.55, s * 1.02, Z0 + 0.2), (2.6, s * 1.04, Z0 + 0.95), (2.62, s * 0.94, Z0 + 1.05)], 0.015)
    rail(cab, "gloss", [(2.74, s * 0.92, Z1 - 0.1), (3.02, s * 1.2, Z1 - 0.05), (3.02, s * 1.22, Z1 - 0.4)], 0.016)
    rbox(cab, "gloss", (3.02, s * 1.23, Z1 - 0.4), (0.07, 0.22, 0.44), 0.035, seg=3)
    rbox(cab, "chrome", (2.983, s * 1.23, Z1 - 0.4), (0.006, 0.18, 0.38), 0.002)
shell(cab, "glass", lambda u, v: (XA0 + (XA1 - XA0) * v + 0.16 * math.sin(math.pi * u), (u * 2 - 1) * (W0 + (W1 - W0) * v), Z0 + (Z1 - Z0) * v), 14, 6, 0.008)
shell(cab, "glass", lambda u, v: (XC, (1 - u * 2) * (W0 + (W1 - W0) * v), Z0 + (Z1 - Z0) * v), 4, 4, 0.008)


def croof(z, g=0.0):
    return [(x, y, z) for x, y in rounded([(1.02 + g, -1.0 + g, 0.12), (2.7 - g, -1.0 + g, 0.2), (3.02 - g, -0.5, 0.35), (3.02 - g, 0.5, 0.35), (2.7 - g, 1.0 - g, 0.2), (1.02 + g, 1.0 - g, 0.12)], 7)]


loft(cab, "plastic", [croof(Z1 - 0.02, 0.1), croof(Z1 + 0.02, 0.02), croof(Z1 + 0.1, 0.0)])
loft(cab, "white", [croof(Z1 + 0.102, -0.004), croof(Z1 + 0.16, 0.0), croof(Z1 + 0.2, 0.04), croof(Z1 + 0.22, 0.14), croof(Z1 + 0.226, 0.4)])
for y in (-0.66, -0.36, 0.36, 0.66):
    lamp(cab, (3.03 - (0.12 if abs(y) > 0.5 else 0), y, Z1 + 0.06), (1, y * 0.4, -0.1), 0.058, 0.04)
lathe_(cab, "amber", (1.2, -0.8, Z1 + 0.22), (0, 0, 1), [(0, 0), (0.06, 0), (0.065, 0.02), (0.05, 0.12), (0, 0.15)], 24)
fl = Z0 + 0.03
slab(cab, "seat", [(1.52, fl + 0.42, 0.05), (2.02, fl + 0.4, 0.08), (2.02, fl + 0.54, 0.06), (1.56, fl + 0.52, 0.06)], -0.26, 0.26, 0.05, seg=3)
slab(cab, "seat", [(1.46, fl + 0.44, 0.06), (1.64, fl + 0.44, 0.06), (1.54, fl + 1.08, 0.08), (1.4, fl + 1.06, 0.06)], -0.25, 0.25, 0.05, seg=3)
rbox(cab, "plastic", (1.74, 0, fl + 0.2), (0.4, 0.4, 0.4), 0.04)
rod(cab, "plastic", (2.42, 0, fl), (2.28, 0, fl + 0.74), 0.045, 14)
d, sv_, uv_ = frame((0.2, 0, -0.12))
rc = V((2.27, 0, fl + 0.76))
sweep(cab, "plastic", [rc + (sv_ * math.cos(t) + uv_ * math.sin(t)) * 0.19 for t in (i / 26 * 6.2832 for i in range(27))], 0.016, 8, caps=False)
rbox(cab, "dark", (1.9, -0.44, fl + 0.6), (0.62, 0.16, 0.12), 0.03)
rod(cab, "gloss", (2.12, -0.44, fl + 0.64), (2.15, -0.44, fl + 0.82), 0.03, 14, 0.038)
rbox(cab, "gloss", (2.34, -0.5, fl + 0.96), (0.04, 0.3, 0.22), 0.015, rot("Z", -20))
rbox(cab, "screen", (2.318, -0.493, fl + 0.96), (0.008, 0.26, 0.17), 0.002, rot("Z", -20))
# platform, rail and ladder on the far (driver's) side, fire extinguisher near side
for s in (-1, 1):
    rbox(body, "dark", (1.72, s * 1.2, Z0 - 0.14), (1.5, 0.62, 0.05), 0.012)
    rail(body, "silver", [(2.4, s * 1.46, Z0 - 0.12), (2.4, s * 1.46, Z0 + 0.8), (1.4, s * 1.46, Z0 + 0.8), (1.4, s * 1.46, Z0 - 0.12)], 0.018, 0.12)
ladder(body, 1.95, 1.62, 0.62, 2.36, 0.4, "x", 6, "dark", 0.022)
ladder(body, 1.95, -1.62, 0.62, 2.36, 0.4, "x", 6, "dark", 0.022)
rod(body, "red", (1.42, -1.2, Z0 - 0.1), (1.42, -1.2, Z0 + 0.26), 0.065, 20)

# ── axles ────────────────────────────────────────────────────────────────
for s in (-1, 1):
    rod(body, "iron", (1.02, s * 0.5, 0.92), (1.02, s * 1.16, 0.92), 0.16, 28)
    rbox(body, "dark", (1.02, s * 0.72, 1.05), (0.5, 0.3, 0.5), 0.04)
    rod(body, "iron", (-3.2, 0, 0.78), (-3.2, s * 1.0, 0.64), 0.09, 16)
    rod(body, "iron", (-3.2, s * 1.0, 0.44), (-3.2, s * 1.0, 0.84), 0.07, 16)
ram(body, (-3.36, -0.4, 0.74), (-3.36, 0.4, 0.74), 0.04)
rbox(body, "dark", (-3.2, 0, 0.95), (0.3, 0.5, 0.36), 0.04)
wf = agwheel("WF", 0.86, 0.62, 0.45, 20, 0.056, hub=0.16, nuts=12, dish=0.13)
wb = agwheel("WB", 0.6, 0.4, 0.31, 18, 0.042, hub=0.11, nuts=8, dish=0.07)
put("WheelFN", wf, (1.02, -1.45, 0.86))
put("WheelFF", wf, (1.02, 1.45, 0.86), mirror=True)
put("WheelRN", wb, (-3.2, -1.2, 0.6))
put("WheelRF", wb, (-3.2, 1.2, 0.6), mirror=True)

# ── feeder house ─────────────────────────────────────────────────────────
slab(head, "dark", [(1.3, 1.42), (1.3, 2.2, 0.1), (1.7, 2.16, 0.1), (3.2, 1.12), (3.2, 0.42), (2.9, 0.42, 0.1)], -0.62, 0.62, 0.03)
for s in (-1, 1):
    slab(head, "lime", [(1.95, 1.44, 0.08), (2.2, 1.78, 0.08), (3.22, 1.12), (3.22, 0.4), (2.95, 0.42, 0.05)], s * 0.66 - 0.02, s * 0.66 + 0.02, 0.01)
    lathe_(head, "iron", (2.75, s * 0.7, 0.98), (0, s, 0), [(0, 0), (0.17, 0), (0.17, 0.05), (0.13, 0.05), (0.1, 0.02), (0, 0.02)], 28)
    ram(body, (1.35, s * 0.42, 0.9), (2.6, s * 0.42, 0.62), 0.055)
pipe(head, "gloss", [(2.0, -0.72, 1.75), (2.5, -0.95, 1.95), (3.0, -1.05, 1.5), (3.25, -1.0, 1.1)], 0.018, 8)
pipe(head, "gloss", [(2.0, -0.76, 1.72), (2.5, -1.02, 1.85), (3.0, -1.12, 1.4), (3.25, -1.08, 1.0)], 0.018, 8)

# ── header: 5.6 m, white end sheets, lime dividers, red reel and intake auger ──────────────────────────
L = 2.72
slab(head, "lime", [(3.14, 0.28), (3.2, 0.28), (3.24, 1.16, 0.04), (3.14, 1.16, 0.04)], -L, L, 0.01)
rod(head, "lime", (3.18, -L, 1.18), (3.18, L, 1.18), 0.06, 20)
trough = [(3.2, 0.34), (3.28, 0.2, 0.06), (3.6, 0.15, 0.06), (4.28, 0.16), (4.28, 0.135), (3.6, 0.12, 0.06), (3.24, 0.17, 0.06), (3.16, 0.34)]
slab(head, "iron", trough, -L, L, 0.004)
for s in (-1, 1):
    y = s * L
    slab(head, "lime", [(3.1, 0.18, 0.05), (4.4, 0.12, 0.04), (4.5, 0.3, 0.1), (3.95, 0.86, 0.2), (3.1, 1.26, 0.1)], y - 0.05, y + 0.05, 0.02)
    slab(head, "white", [(3.16, 0.4, 0.06), (4.2, 0.28, 0.06), (3.86, 0.8, 0.14), (3.16, 1.1, 0.06)], y + s * 0.045, y + s * 0.085, 0.016)
    side_decal(head, "claas", 3.55, y + s * 0.086, 0.72, 0.52, s)
    side_decal(head, "c560", 3.4, y + s * 0.086, 0.54, 0.2, s)
    loft(head, "lime", [[(4.4, y - 0.06, 0.1), (4.4, y + 0.06, 0.1), (4.4, y + 0.06, 0.36), (4.4, y - 0.06, 0.36)], [(4.8, y - 0.035, 0.1), (4.8, y + 0.035, 0.1), (4.8, y + 0.035, 0.24), (4.8, y - 0.035, 0.24)], [(5.15, y - 0.012, 0.11), (5.15, y + 0.012, 0.11), (5.15, y + 0.012, 0.14), (5.15, y - 0.012, 0.14)]])
    # reel arm and its ram, drive cover
    slab(head, "lime", [(3.12, 1.16, 0.04), (3.18, 1.3, 0.06), (3.8, 1.56, 0.1), (4.5, 1.46, 0.05), (4.5, 1.38, 0.05), (3.8, 1.46, 0.1)], y - s * 0.1 - 0.03, y - s * 0.1 + 0.03, 0.01)
    ram(head, (3.3, y - s * 0.1, 0.96), (3.75, y - s * 0.1, 1.46), 0.032)
# knife: fingers and triangular sections
for i in range(36 if LOW else 72):
    y = -L + 0.05 + i * (2 * L - 0.1) / (35 if LOW else 71)
    loft(head, "iron", [[(4.26, y - 0.016, 0.13), (4.26, y + 0.016, 0.13), (4.26, y + 0.016, 0.17), (4.26, y - 0.016, 0.17)], [(4.4, y - 0.004, 0.135), (4.4, y + 0.004, 0.135), (4.4, y + 0.004, 0.15), (4.4, y - 0.004, 0.15)]])
    if not LOW:
        slab(head, "chrome", [(4.26, y + 0.004), (4.26, y + 0.072), (4.35, y + 0.038)], 0.157, 0.161, 0, plane="xy")
for i in range(0 if LOW else 14):  # crop lifters
    y = -L + 0.2 + i * (2 * L - 0.4) / 13
    rail(head, "silver", [(4.3, y, 0.14), (4.72, y, 0.08), (4.46, y, 0.24)], 0.008, 0.04, 6)
# intake auger with two opposed flights and retractable fingers
so = screw.o
rod(screw, "red", so - V((0, L - 0.08, 0)), so + V((0, L - 0.08, 0)), 0.17, 36)
for s in (-1, 1):
    n = 60 if LOW else 170
    rows = []
    for i in range(n + 1):
        t = i / n
        y = s * (L - 0.1 - t * (L - 0.75))
        a = t * 2 * math.pi * 4.2
        e = V((math.cos(a), 0, math.sin(a)))
        rows.append([so + V((0, y - 0.005, 0)) + e * 0.165, so + V((0, y - 0.005, 0)) + e * 0.29, so + V((0, y + 0.005, 0)) + e * 0.29, so + V((0, y + 0.005, 0)) + e * 0.165])
    loft(screw, "red", rows)
for i in range(16):
    a = i * 1.35
    y = -0.6 + i * 0.08
    rod(screw, "silver", so + V((math.cos(a) * 0.16, y, math.sin(a) * 0.16)), so + V((math.cos(a) * 0.3, y, math.sin(a) * 0.3)), 0.009, 8)
# pick-up reel: red end discs, six bats with spring tines
ro = reel.o
rod(reel, "red", ro - V((0, L - 0.16, 0)), ro + V((0, L - 0.16, 0)), 0.07, 24)
hexa = [(math.cos(math.radians(60 * i + 30)), math.sin(math.radians(60 * i + 30))) for i in range(6)]
for y in (-L + 0.2, -0.9, 0.9, L - 0.2):
    end = abs(y) > 2
    if end:
        slab(reel, "red", [(ro.x + c * 0.5, ro.z + s * 0.5, 0.05) for c, s in hexa], y - 0.01, y + 0.01, 0.004)
    for i in range(6):
        c, s = hexa[i]
        c2, s2 = hexa[(i + 1) % 6]
        rbox(reel, "red", ro + V((c * 0.27, y, s * 0.27)), (0.52, 0.03, 0.045), 0.008, rot("Y", -(60 * i + 30)))
        rod(reel, "red", ro + V((c * 0.5, y, s * 0.5)), ro + V((c2 * 0.5, y, s2 * 0.5)), 0.016, 8)
for c, s in hexa:
    q = ro + V((c * 0.53, 0, s * 0.53))
    rod(reel, "red", q - V((0, L - 0.16, 0)), q + V((0, L - 0.16, 0)), 0.026, 12)
    for i in range(12 if LOW else 34):
        y = -L + 0.26 + i * (2 * L - 0.52) / (11 if LOW else 33)
        rod(reel, "tine", q + V((0, y, 0)), q + V((-0.05, y, -0.22)), 0.0055, 5)
TRIS = build([body, drum, concave, *walk, front, rear, tank, lidF, lidR, heap, auger, chop, cover, cab, head, reel, screw, wf, wb], (wf, wb))
