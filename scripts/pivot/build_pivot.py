"""
Western CP600 centre pivot, one 38.38 m span, built in Blender at true scale (metres).

Dimensions follow the CP600 one-span drawing (42.54 m long, 5.64 m high, 5.18 m wide, 5 truss stations) and the
Western Center Pivot leaflet (168.3 mm pipe, outlets every 1.48 m, pivot legs with cross-ties, 5.9 m overhang).
Detail (sign, drop hoses, boots, boxes, panel) follows our field photos.

Axes: X along the span (pivot at 0, tower at 38.38), Z up, ground at z = 0, -Y faces the viewer.
Run inside Blender with TEX = the folder written by textures.py and HERE = this folder. PIPE (pipe radius) defaults to
the 168.3 mm CP600 pipe; the Small Field model is the same machine on its 127 mm pipe (PIPE = 0.0635).
Every named empty (Swivel, Door, GearMotor, WheelNear...) is a moving part on the website; see pivotRig in rigs.ts.
"""
exec(compile(open(globals()["HERE"] + "/lib.py", encoding="utf-8").read(), "lib.py", "exec"), globals())

SPAN = 38.38
PIPE_R = globals().get("PIPE", 0.0842)

# ── the curve of the span ────────────────────────────────────────────────
PIVOT_H = 4.16
X0 = 0.62  # span starts at the swivel elbow outlet


def pipe_z(x):
    if x <= SPAN:
        t = (x - X0) / (SPAN - X0)
        return PIVOT_H + 4 * 0.56 * t * (1 - t)
    t = (x - SPAN) / 5.9
    return PIVOT_H + 0.02 * t + 0.42 * t * t  # overhang held up by its stay cables


def P(x, dy=0.0, dz=0.0):
    return V((x, dy, pipe_z(x) + dz))


def slope(x):
    return (P(x + 0.05) - P(x - 0.05)).normalized()


# ═════════ 1. pivot point ═════════
pad = Part("Pad")
bevel_box(pad, "concrete", (0, 0, 0.2), 3.7, 3.7, 0.4, 0.03)

pp = Part("PivotPoint")
BASE, TOP, ZB, ZT = 1.5, 0.23, 0.42, 3.74


def leg(sx, sy, z):
    t = (z - ZB) / (ZT - ZB)
    w = BASE + (TOP - BASE) * t
    return V((sx * w, sy * w, z))


for sx in (-1, 1):
    for sy in (-1, 1):
        angle(pp, leg(sx, sy, ZB), leg(sx, sy, ZT), 0.1, 0.01, out=(-sx, 0, 0), side=(0, -sy, 0))
        f = leg(sx, sy, ZB)
        box(pp, "galv", (f.x, f.y, 0.408), 0.3, 0.3, 0.016)  # foot plate with anchor bolts
        for a in (-0.11, 0.11):
            for b in (-0.11, 0.11):
                tube(pp, "bolt", (f.x + a, f.y + b, 0.4), (f.x + a, f.y + b, 0.47), 0.012, 6)
                tube(pp, "bolt", (f.x + a, f.y + b, 0.416), (f.x + a, f.y + b, 0.436), 0.022, 6)
LEVELS = [0.62, 1.12, 1.66, 2.2, 2.72, 3.2, 3.62]
for z in LEVELS:
    for a, b, o in (((-1, -1), (1, -1), (0, -1, 0)), ((1, -1), (1, 1), (1, 0, 0)), ((1, 1), (-1, 1), (0, 1, 0)), ((-1, 1), (-1, -1), (-1, 0, 0))):
        A, B = leg(*a, z) + V(o) * 0.006, leg(*b, z) + V(o) * 0.006
        angle(pp, A, B, 0.07 if z < 3 else 0.055, 0.007, out=(0, 0, 1), side=tuple(-c for c in o))
        for q, s in ((A, 1), (B, -1)):
            bolt(pp, q + (B - A).normalized() * 0.06 * s + V((0, 0, 0.035)) + V(o) * 0.004, o)
# knee braces low down on each face
for sx in (-1, 1):
    for sy in (-1, 1):
        angle(pp, leg(sx, sy, 1.66), V((sx * 0.1, sy * BASE * 0.94, 0.64)), 0.055, 0.006, out=(0, sy, 0))
        angle(pp, leg(sx, sy, 1.66), V((sx * BASE * 0.94, sy * 0.1, 0.64)), 0.055, 0.006, out=(sx, 0, 0))
# collar that holds the riser at the top of the legs
box(pp, "galv", (0, 0, ZT), 0.58, 0.58, 0.018)
lathe(pp, "galv", (0, 0, ZT), (0, 0, 1), [(0.115, -0.12), (0.15, -0.12), (0.15, 0.06), (0.115, 0.06)], 32)

# riser pipe with its bottom elbow and water inlet
R_R = 0.108
bend = [V((0, 0.28 - 0.28 * math.sin(a), 1.0 - 0.28 * math.cos(a))) for a in [math.pi / 2 * i / 8 for i in range(9)]]
sweep(pp, "galv", [V((0, 2.15, 0.72)), V((0, 0.9, 0.72))] + bend + [V((0, 0, 2.4)), V((0, 0, 3.86))], R_R, 24)
flange(pp, (0, 0, 1.12), (0, 0, 1), R_R, 0.17)
flange(pp, (0, 0.9, 0.72), (0, 1, 0), R_R, 0.17)
flange(pp, (0, 2.1, 0.72), (0, 1, 0), R_R, 0.17)
for y in (1.35, 1.95):  # inlet pipe supports
    box(pp, "galv", (0, y, 0.5), 0.16, 0.04, 0.3)
# pressure gauge on the riser
tube(pp, "brass", (0, -0.1, 2.5), (0, -0.2, 2.5), 0.012, 8)
lathe(pp, "steel", (0, -0.2, 2.5), (0, -1, 0), [(0, 0), (0.06, 0), (0.062, 0.035), (0.054, 0.038)], 28)
lathe(pp, "white", (0, -0.235, 2.5), (0, -1, 0), [(0.054, 0), (0, 0.001)], 28, False)
box_axes(pp, "black", (0.012, -0.2375, 2.512), V((0.026, 0, 0.026)), (0, 0.001, 0), V((-0.003, 0, 0.003)))
# ladder up the +X side... the operator climbs on the side away from the span
for s in (-1, 1):
    tube(pp, "galv", (-BASE - 0.02, s * 0.2, 0.42), (-TOP - 0.1, s * 0.2, 3.95), 0.019, 8)
for i in range(11):
    t = (i + 0.7) / 11.4
    x = -BASE - 0.02 + (BASE - TOP - 0.08) * t
    z = 0.42 + 3.53 * t
    tube(pp, "galv", (x, -0.2, z), (x, 0.2, z), 0.013, 8)
# power cable strapped to the riser
sweep(pp, "black", [(0.1, -0.06, 0.45), (0.12, -0.06, 1.0), (0.118, -0.05, 1.4), (0.118, -0.05, 2.4), (0.118, -0.05, 3.7)], 0.016, 8)
for z in (1.5, 2.0, 2.7, 3.2):
    lathe(pp, "black", (0, 0, z), (0, 0, 1), [(0.11, -0.008), (0.137, -0.008), (0.137, 0.008), (0.11, 0.008)], 24)

# swivel elbow + collector ring: turns with the span
sw = Part("Swivel", (0, 0, 3.86))
lathe(sw, "galv", (0, 0, 3.9), (0, 0, 1), [(0.108, -0.05), (0.168, -0.05), (0.168, 0.0), (0.15, 0.012), (0.15, 0.05), (0.118, 0.06)], 36)
rb = 0.23
el = [V((rb - rb * math.cos(a), 0, 3.93 + rb * math.sin(a))) for a in [math.pi / 2 * i / 10 for i in range(11)]]
sweep(sw, "steel", [V((0, 0, 3.88))] + el + [V((0.4, 0, PIVOT_H))], 0.112, 28)
flange(sw, (0.4, 0, PIVOT_H), (1, 0, 0), 0.112, 0.175)
sweep(sw, "black", [V((0.42, 0, PIVOT_H)), V((0.47, 0, PIVOT_H)), V((0.53, 0, PIVOT_H)), V((0.6, 0, PIVOT_H)), V((0.64, 0, PIVOT_H))], [0.1, 0.122, 0.112, 0.122, 0.1], 24)
for x in (0.45, 0.61):
    lathe(sw, "steel", (x, 0, PIVOT_H), (1, 0, 0), [(0.116, -0.008), (0.127, -0.008), (0.127, 0.008), (0.116, 0.008)], 24)
# J-pipe through the elbow into the collector ring
tube(sw, "galv", (0, 0, 4.0), (0, 0, 4.42), 0.032, 14)
lathe(sw, "galv", (0, 0, 4.4), (0, 0, 1), [(0.03, 0), (0.15, 0), (0.15, 0.012), (0.03, 0.012)], 32, False)
lathe(sw, "white", (0, 0, 4.412), (0, 0, 1), [(0.0, 0), (0.125, 0), (0.13, 0.01), (0.13, 0.25), (0.15, 0.255), (0.15, 0.275), (0.13, 0.31), (0.07, 0.33), (0, 0.335)], 36)
for z in (4.47, 4.60):
    lathe(sw, "steel", (0, 0, z), (0, 0, 1), [(0.13, -0.007), (0.136, -0.007), (0.136, 0.007), (0.13, 0.007)], 36)
box(sw, "steel", (0.0, -0.14, 4.6), 0.04, 0.02, 0.06)
cable(sw, "black", [(0.12, 0.0, 4.45), (0.28, 0.0, 4.43), (0.42, 0.01, 4.36), (0.62, 0.02, PIVOT_H + 0.11), (0.9, 0.02, pipe_z(0.9) + 0.1)], 0.016, 8)

# ═════════ 2. iControl panel (stainless), on the near face of the legs ═════════
pn = Part("Panel")
PW, PH, PD = 0.76, 0.66, 0.3
PC = V((0.0, -1.28, 1.98))
fy = PC.y - PD / 2
for s in (-1, 1):  # uprights between two cross-ties
    angle(pp, (s * 0.3, -leg(1, 1, 1.66).y - 0.02, 1.6), (s * 0.3, -leg(1, 1, 2.2).y - 0.02, 2.34), 0.05, 0.006, out=(0, -1, 0))
    tube(pp, "galv", (s * 0.3, -1.0, 2.2), (s * 0.3, -1.14, 2.2), 0.02, 8)
t = 0.012
box(pn, "steel", (PC.x, PC.y + PD / 2, PC.z), PW, t, PH)
box(pn, "steel", (PC.x - PW / 2, PC.y, PC.z), t, PD, PH)
box(pn, "steel", (PC.x + PW / 2, PC.y, PC.z), t, PD, PH)
box(pn, "steel", (PC.x, PC.y, PC.z - PH / 2), PW + t, PD, t)
box(pn, "steel", (PC.x, PC.y - 0.015, PC.z + PH / 2), PW + 0.05, PD + 0.05, t)  # rain lip
# rubber seal round the opening, then the control face just inside
for dx, dz, w, h in ((0, PH / 2 - 0.02, PW, 0.02), (0, -PH / 2 + 0.02, PW, 0.02), (PW / 2 - 0.02, 0, 0.02, PH), (-PW / 2 + 0.02, 0, 0.02, PH)):
    box(pn, "black", (PC.x + dx, fy + 0.012, PC.z + dz), w, 0.02, h)
FW, FH = PW - 0.07, PH - 0.07
pn.put("face", [(-FW / 2, fy + 0.035, PC.z - FH / 2), (FW / 2, fy + 0.035, PC.z - FH / 2), (FW / 2, fy + 0.035, PC.z + FH / 2), (-FW / 2, fy + 0.035, PC.z + FH / 2)], [(0, 1, 2, 3)], [[(0, 0), (1, 0), (1, 1), (0, 1)]], False)
# raised controls where the photo shows them: main switch, voltmeter, timer, rotary knobs
def on_face(u, v):
    return V((-FW / 2 + u * FW, fy + 0.035, PC.z + FH / 2 - v * FH))
lathe(pn, "black", on_face(0.858, 0.18), (0, -1, 0), [(0.034, 0), (0.034, 0.018), (0, 0.019)], 24, False)
box(pn, "cast", on_face(0.858, 0.18) + V((0, -0.026, 0)), 0.014, 0.018, 0.062)
for u in (0.442, 0.528, 0.608, 0.706, 0.158):
    v = 0.63
    lathe(pn, "bolt", on_face(u, v), (0, -1, 0), [(0.017, 0), (0.017, 0.008), (0, 0.009)], 18, False)
    box(pn, "black", on_face(u, v) + V((0, -0.016, 0)), 0.009, 0.016, 0.03)
# cables and the red corrugated conduit underneath
for i, (x, m, r) in enumerate(((-0.2, "black", 0.012), (0.02, "black", 0.018), (0.16, "black", 0.011), (-0.08, "nozzle", 0.006))):
    z0 = PC.z - PH / 2
    lathe(pn, "black", (x, PC.y, z0), (0, 0, -1), [(0, 0), (r * 1.9, 0), (r * 1.9, 0.03), (r, 0.035)], 14)
    cable(pn, m, [(x, PC.y, z0), (x, PC.y, z0 - 0.2), (x * 0.6 + 0.03, PC.y + 0.1, z0 - 0.5), (0.05, PC.y + 0.5, z0 - 0.85), (0.09, -0.4, 0.7), (0.1, -0.1, 0.5)], r, 8)
arch = [(-0.27, -0.95, 0.42), (-0.28, -1.1, 0.8), (-0.24, -1.2, 1.16), (-0.1, -1.22, 1.3), (0.04, -1.2, 1.16), (0.08, -1.08, 0.8), (0.1, -0.9, 0.42)]
cable(pn, "conduit", arch, 0.023, 10, 9, ribs=0.006)

# the door, hinged on its left edge (as seen from the front)
dr = Part("Door", (-PW / 2 - 0.005, fy - 0.012, PC.z), pn)
box(dr, "steel", (PC.x, fy - 0.012, PC.z), PW + 0.02, 0.014, PH + 0.01)
for dx, w, h in ((-PW / 2, t, PH), (PW / 2, t, PH)):
    box(dr, "steel", (PC.x + dx, fy - 0.004, PC.z), w, 0.03, h)
dr.put("door", [(-PW / 2, fy - 0.0195, PC.z - PH / 2), (PW / 2, fy - 0.0195, PC.z - PH / 2), (PW / 2, fy - 0.0195, PC.z + PH / 2), (-PW / 2, fy - 0.0195, PC.z + PH / 2)], [(0, 1, 2, 3)], [[(0, 0), (1, 0), (1, 1), (0, 1)]], False)
box(dr, "white", (PC.x, fy + 0.012, PC.z - 0.05), 0.4, 0.03, 0.34)  # document pocket inside
for dz in (-0.2, 0.2):
    tube(dr, "steel", (-PW / 2 - 0.008, fy - 0.014, PC.z + dz - 0.04), (-PW / 2 - 0.008, fy - 0.014, PC.z + dz + 0.04), 0.009, 10)
    box(dr, "bolt", (PW / 2 + 0.012, fy + 0.0, PC.z + dz), 0.018, 0.07, 0.03)
    sweep(dr, "bolt", [(PW / 2 + 0.024, fy + 0.03, PC.z + dz - 0.012), (PW / 2 + 0.026, fy + 0.07, PC.z + dz - 0.012), (PW / 2 + 0.026, fy + 0.07, PC.z + dz + 0.012), (PW / 2 + 0.024, fy + 0.03, PC.z + dz + 0.012)], 0.003, 6)

# ═════════ 3. span ═════════
spn = Part("Span")
xs = np.linspace(X0 + 0.02, SPAN - 0.3, 64)
sweep(spn, "galv", [P(x) for x in xs], PIPE_R, 24)
# pipe joints
for i in range(1, 6):
    x = X0 + (SPAN - X0) * i / 6
    flange(spn, P(x), slope(x), PIPE_R, 0.135, bolts=6)
# truss stations (5, every 5.93 m, deepest and widest in the middle) with spreader and four diagonals each
ST = [(8.12 - 0.35, 0.80, 3.68), (13.7, 1.3, 3.30), (19.63, 1.48, 3.16), (25.56, 1.3, 3.30), (31.5, 0.84, 3.66)]
for x, w, z in ST:
    n = [V((x, s * w, z)) for s in (-1, 1)]
    angle(spn, n[0], n[1], 0.06, 0.007, out=(0, 0, 1))
    for s, q in zip((-1, 1), n):
        for dx in (-0.95, 0.95):
            top = P(x + dx, s * 0.075, -0.05)
            angle(spn, q, top, 0.05, 0.006, out=(0, -s, 0.6))
            bolt(spn, top, (0, s, 0), 0.015)
        box(spn, "galv", q + V((0, 0, 0.0)), 0.2, 0.014, 0.12)  # gusset
        for dx in (-0.06, 0.06):
            bolt(spn, q + V((dx, s * 0.007, 0)), (0, s, 0))
    for dx in (-0.95, 0.95):  # saddle plates on the pipe
        c = P(x + dx)
        lathe(spn, "galv", c, slope(x + dx), [(PIPE_R, -0.05), (PIPE_R + 0.009, -0.05), (PIPE_R + 0.009, 0.05), (PIPE_R, 0.05)], 20)
# truss rods (16 mm) from the pivot end through every station to the tower
for s in (-1, 1):
    nodes = [P(0.95, s * 0.09, -0.07)] + [V((x, s * w, z - 0.02)) for x, w, z in ST] + [V((SPAN - 0.62, s * 0.16, PIVOT_H - 0.12))]
    for a, b in zip(nodes, nodes[1:]):
        tube(spn, "galv", a, b, 0.0105, 8)
        for q, d in ((a, b - a), (b, a - b)):  # forged heads
            d = d.normalized()
            sweep(spn, "galv", [q + d * 0.02, q + d * 0.07], 0.02, 8)
# outlets every 1.48 m: a drop on every second one, a plug on the others
outlets = []
x = 2.1
i = 0
while x < SPAN + 5.9:
    outlets.append((x, i % 2 == 0))
    x += 1.48
    i += 1
# the cable laid along the pipe, with its straps
CX = list(np.linspace(0.9, SPAN - 0.75, 70))
sweep(spn, "black", [P(x, 0.035, PIPE_R + 0.012 + 0.006 * math.sin(x * 2.1)) for x in CX], 0.015, 8)
for x in np.arange(1.6, SPAN - 1, 1.48):
    lathe(spn, "black", P(x), slope(x), [(PIPE_R, -0.01), (PIPE_R + 0.004, -0.01), (PIPE_R + 0.004, 0.01), (PIPE_R, 0.01)], 16)

dp = Part("Drops")
ov = Part("Overhang")
NOZ = []


def drop(p, x):
    """gooseneck over the pipe, hose, weight and sprinkler"""
    top = P(x, 0, PIPE_R)
    s = -1
    tube(p, "galv", top - V((0, 0, 0.02)), top + V((0, 0, 0.06)), 0.02, 12)
    tube(p, "yellow", top + V((0, 0, 0.055)), top + V((0, 0, 0.095)), 0.026, 12)
    R = 0.125
    arc = [top + V((0, s * (R - R * math.cos(a)), 0.1 + 0.05 + R * math.sin(a))) for a in [math.pi * i / 12 for i in range(13)]]
    sweep(p, "black", [top + V((0, 0, 0.09))] + arc + [arc[-1] - V((0, 0, 0.12))], 0.017, 10)
    q = arc[-1] - V((0, 0, 0.12))
    tube(p, "yellow", q, q - V((0, 0, 0.05)), 0.024, 12)
    z = 1.72
    n = V((x, q.y, z))
    # the hose hangs with the slightest bow
    L = q.z - 0.05 - z
    sweep(p, "hose", [V((x + 0.012 * math.sin(math.pi * i / 6), q.y, q.z - 0.05 - L * i / 6)) for i in range(7)], 0.0125, 10)
    # regulator (black barrel), then the sprinkler: cap, four thin struts, coloured nozzle, deflector plate
    lathe(p, "black", n, (0, 0, -1), [(0, -0.02), (0.018, -0.02), (0.03, 0.0), (0.033, 0.02), (0.033, 0.09), (0.024, 0.11), (0.024, 0.13)], 16)
    lathe(p, "black", n - V((0, 0, 0.13)), (0, 0, -1), [(0, 0), (0.042, 0), (0.044, 0.014), (0.02, 0.022), (0, 0.022)], 16)
    lathe(p, "nozzle", n - V((0, 0, 0.152)), (0, 0, -1), [(0.02, 0), (0.016, 0.03), (0, 0.034)], 12)
    for k in range(3):
        a = 2 * math.pi * k / 3 + 0.4
        o = V((math.cos(a), math.sin(a), 0))
        sweep(p, "black", [n + o * 0.038 - V((0, 0, 0.138)), n + o * 0.055 - V((0, 0, 0.18)), n + o * 0.055 - V((0, 0, 0.215)), n + o * 0.03 - V((0, 0, 0.25))], 0.0055, 6)
    lathe(p, "black", n - V((0, 0, 0.215)), (0, 0, -1), [(0, -0.01), (0.034, 0.0), (0.036, 0.008), (0.036, 0.034), (0.03, 0.05), (0, 0.05)], 16)
    NOZ.append((round(x, 3), round(q.y, 3), round(z - 0.2, 3)))


for x, has in outlets:
    if x > SPAN + 5.6 or abs(x - SPAN) < 0.75:
        continue
    p = ov if x > SPAN else dp
    if has:
        drop(p, x)
    else:
        tp = P(x, 0, PIPE_R)
        tube(p if x > SPAN else spn, "galv", tp - V((0, 0, 0.02)), tp + V((0, 0, 0.045)), 0.02, 12)
        tube(p if x > SPAN else spn, "black", tp + V((0, 0, 0.045)), tp + V((0, 0, 0.065)), 0.024, 6)

# ═════════ 4. drive tower ═════════
tw = Part("Tower")
BZ, BY = 0.74, 1.78  # base beam height / where the legs stand on it
tube(tw, "galv", (SPAN, -BY - 0.28, BZ), (SPAN, BY + 0.28, BZ), 0.084, 24)
TOPX, BOTX, TZ = 0.62, 0.16, PIVOT_H - 0.03


def tleg(s, e, z):
    """tower leg: side s (±Y), end e (±X): ladders that widen towards the pipe"""
    t = (z - BZ) / (TZ - BZ)
    return V((SPAN + e * (BOTX + (TOPX - BOTX) * t), s * (BY + (0.1 - BY) * t), z))


for s in (-1, 1):
    for e in (-1, 1):
        a, b = tleg(s, e, BZ + 0.02), tleg(s, e, TZ)
        angle(tw, a, b, 0.09, 0.009, out=(-e, 0, 0), side=(0, -s, 0.3))
        bolt(tw, b + V((0, s * 0.01, -0.04)), (0, s, 0), 0.018)
    for z in (1.25, 1.95, 2.62, 3.22, 3.72):  # cross-ties
        a, b = tleg(s, -1, z) + V((0, s * 0.012, 0)), tleg(s, 1, z) + V((0, s * 0.012, 0))
        angle(tw, a, b, 0.055, 0.006, out=(0, 0, 1), side=(0, -s, 0))
        for q, d in ((a, 1), (b, -1)):
            bolt(tw, q + V((d * 0.03, s * 0.004, 0.028)), (0, s, 0.4))
    angle(tw, tleg(s, -1, 2.62), tleg(s, 1, TZ - 0.06), 0.055, 0.006, out=(0, 0, 1), side=(0, -s, 0))  # diagonal
    box(tw, "galv", (SPAN, s * BY, BZ + 0.09), 0.44, 0.2, 0.014)  # leg shoe
    for dx in (-0.17, 0.17):
        box(tw, "galv", (SPAN + dx, s * BY, BZ + 0.15), 0.014, 0.2, 0.14)
        for dy in (-0.07, 0.07):
            tube(tw, "bolt", (SPAN + dx * 0.75, s * BY + dy, BZ - 0.1), (SPAN + dx * 0.75, s * BY + dy, BZ + 0.12), 0.01, 6)
    # long braces back to the span, and out to the overhang
    a = tleg(s, -1, 2.62)
    tube(tw, "galv", a, P(32.9, s * 0.07, -0.07), 0.03, 12)
    tube(tw, "galv", tleg(s, 1, 2.62), P(SPAN + 2.35, s * 0.07, -0.07), 0.03, 12)
    tube(tw, "galv", V((31.5, s * 0.84, 3.66)), tleg(s, -1, 3.72), 0.026, 12)
lathe(tw, "galv", P(32.9), slope(32.9), [(PIPE_R, -0.06), (PIPE_R + 0.01, -0.06), (PIPE_R + 0.01, 0.06), (PIPE_R, 0.06)], 20)
# crop divider bar across the tower with its bent ends
z = 1.95
for dx in (-0.24, 0.24):
    tube(tw, "galv", (SPAN + dx, -1.28, z), (SPAN + dx, 1.28, z), 0.017, 8)
for s in (-1, 1):
    sweep(tw, "galv", [V((SPAN, s * 1.0, z)), V((SPAN, s * 2.25, z)), V((SPAN, s * 2.36, z - 0.06)), V((SPAN, s * 2.75, z - 0.85))], 0.021, 10)
bevel_box(tw, "white", (SPAN, 0, z + 0.2), 0.2, 0.3, 0.26, 0.03)
box(tw, "conduit", (SPAN + 0.101, 0, z + 0.24), 0.002, 0.14, 0.03)
cable(tw, "black", [(SPAN, 0.05, z + 0.07), (SPAN + 0.1, 0.1, z - 0.3), (SPAN + 0.05, 0.1, 1.1), (SPAN + 0.12, 0.12, BZ + 0.22)], 0.012, 8)
# ball and socket joint between span and overhang: cast housing, rubber boot, clamps
zt = PIVOT_H
lathe(tw, "galv", (SPAN - 0.28, 0, pipe_z(SPAN - 0.28)), (1, 0, 0), [(PIPE_R, -0.2), (0.118, -0.18), (0.125, -0.02), (0.15, 0.0), (0.15, 0.03), (0.12, 0.05)], 28)
sweep(tw, "black", [V((SPAN - 0.24 + 0.06 * i, 0, zt)) for i in range(9)], [0.105, 0.125, 0.112, 0.125, 0.112, 0.125, 0.112, 0.125, 0.105], 28)
for x in (SPAN - 0.2, SPAN + 0.2):
    lathe(tw, "steel", (x, 0, zt), (1, 0, 0), [(0.118, -0.01), (0.131, -0.01), (0.131, 0.01), (0.118, 0.01)], 28)
    box(tw, "bolt", (x, 0, zt + 0.14), 0.02, 0.05, 0.025)
# tower control box on the joint, its cam and cables
bevel_box(tw, "white", (SPAN, 0, zt + 0.34), 0.3, 0.34, 0.34, 0.035)
box(tw, "galv", (SPAN, 0, zt + 0.155), 0.46, 0.24, 0.012)
box(tw, "conduit", (SPAN, -0.1715, zt + 0.38), 0.13, 0.002, 0.04)
box(tw, "black", (SPAN, -0.1715, zt + 0.33), 0.13, 0.002, 0.03)
for s in (-1, 1):
    cable(tw, "black", [(SPAN + s * 0.12, s * 0.08, zt + 0.2), (SPAN + s * 0.3, s * 0.24, zt + 0.02), (SPAN + s * 0.45, s * 0.2, zt - 0.16), (SPAN + s * 0.62, s * 0.1, zt + 0.02), (SPAN + s * 0.78, 0.035, pipe_z(SPAN + s * 0.78) + PIPE_R + 0.01)], 0.014, 8)

# V frame with the Western sign and the run light
sg = Part("Sign")
HT, HW = 5.62, 0.86
for s in (-1, 1):
    angle(sg, (SPAN, s * 0.13, zt + 0.05), (SPAN, s * HW, HT), 0.05, 0.006, out=(0, -s, 0))
angle(sg, (SPAN, -HW, HT), (SPAN, HW, HT), 0.05, 0.006, out=(0, 0, -1))
hw2 = 0.13 + (HW - 0.13) * ((5.16 - zt - 0.05) / (HT - zt - 0.05))
angle(sg, (SPAN, -hw2, 5.16), (SPAN, hw2, 5.16), 0.04, 0.005, out=(0, 0, 1))
# chamfered red plate, readable from both sides
w, h, c = 0.56, 0.18, 0.08
cz = 5.39
outl = [(-w, h), (w, h), (w, -h + c), (w - c, -h), (-w + c, -h), (-w, -h + c)]
for sd in (-1, 1):
    vs = [V((SPAN + sd * 0.012, sd * a, cz + b)) for a, b in outl]
    f = tuple(reversed(range(6)))
    uvq = [((a + w) / (2 * w), (b + h) / (2 * h)) for a, b in outl]
    sg.put("sign", vs, [f], [[uvq[i] for i in f]], False)
for i in range(6):
    a, b = outl[i], outl[(i + 1) % 6]
    sg.put("conduit", [V((SPAN - 0.012, a[0], cz + a[1])), V((SPAN + 0.012, a[0], cz + a[1])), V((SPAN + 0.012, b[0], cz + b[1])), V((SPAN - 0.012, b[0], cz + b[1]))], [(0, 1, 2, 3)], [[(0, 0), (1, 0), (1, 1), (0, 1)]], False)
tube(sg, "galv", (SPAN, 0, HT), (SPAN, 0, HT + 0.1), 0.014, 10)
lathe(sg, "black", (SPAN, 0, HT + 0.1), (0, 0, 1), [(0, 0), (0.035, 0), (0.035, 0.03), (0, 0.03)], 18)
lathe(sg, "lens", (SPAN, 0, HT + 0.13), (0, 0, 1), [(0.03, 0), (0.033, 0.06), (0.024, 0.1), (0, 0.112)], 20)
# stay cables that hold the overhang up
for s in (-1, 1):
    tube(sg, "galv", (SPAN, s * HW, HT), P(SPAN + 5.4, s * 0.05, PIPE_R), 0.005, 6)
    tube(sg, "galv", (SPAN, s * HW, HT), P(SPAN + 3.1, s * 0.05, PIPE_R), 0.005, 6)
    tube(sg, "galv", (SPAN, s * HW, HT), P(26.2, s * 0.05, PIPE_R), 0.005, 6)

# overhang and end gun
sweep(ov, "galv", [P(x) for x in np.linspace(SPAN + 0.2, SPAN + 5.9, 14)], PIPE_R, 22)
lathe(ov, "galv", P(SPAN + 5.9), slope(SPAN + 5.85), [(0, 0.012), (0.1, 0.012), (0.1, -0.012), (PIPE_R, -0.012)], 22, False)
flange(ov, P(SPAN + 0.55), slope(SPAN + 0.55), PIPE_R, 0.135, bolts=6)
ex = SPAN + 5.72
e0 = P(ex, 0, 0.06)
tube(ov, "galv", e0, e0 + V((0, 0, 0.14)), 0.036, 16)
lathe(ov, "blue", e0 + V((0, 0, 0.14)), (0, 0, 1), [(0.036, 0), (0.06, 0.004), (0.06, 0.03), (0.045, 0.04), (0.052, 0.12), (0.06, 0.13), (0.06, 0.15), (0.036, 0.155)], 20)
g0 = e0 + V((0, 0, 0.3))
sweep(ov, "black", [g0, g0 + V((0, 0, 0.1)), g0 + V((0.06, 0, 0.17)), g0 + V((0.38, 0, 0.33))], [0.034, 0.036, 0.034, 0.02], 16)
lathe(ov, "brass", g0 + V((0.38, 0, 0.33)), (0.32, 0, 0.16), [(0.024, -0.02), (0.024, 0.03), (0.012, 0.034)], 14)
# impact arm: pivots on a post over the barrel, spoon in the jet, counterweight behind
tube(ov, "cast", g0 + V((0.04, 0, 0.15)), g0 + V((0.04, 0, 0.27)), 0.013, 10)
sweep(ov, "cast", [g0 + V((-0.13, 0, 0.17)), g0 + V((0.04, 0, 0.25)), g0 + V((0.40, 0, 0.405))], 0.011, 8)
box(ov, "cast", g0 + V((0.42, 0, 0.385)), 0.06, 0.05, 0.05)
box(ov, "cast", g0 + V((-0.14, 0, 0.165)), 0.06, 0.06, 0.07)

# drive train: centre gearmotor, shafts, wheel gearboxes
ds = Part("DriveShafts")
DX = SPAN + 0.3
for s in (-1, 1):
    tube(ds, "galv", (DX, s * 0.2, 0.63), (DX, s * 1.72, 0.63), 0.021, 8)
    for y in (0.3, 1.62):  # flexible couplers
        lathe(ds, "black", (DX, s * y, 0.63), (0, 1, 0), [(0.02, -0.05), (0.05, -0.045), (0.055, 0), (0.05, 0.045), (0.02, 0.05)], 18)
        for o in (-0.055, 0.055):
            lathe(ds, "galv", (DX, s * y + o, 0.63), (0, 1, 0), [(0.02, -0.006), (0.06, -0.006), (0.06, 0.006), (0.02, 0.006)], 18, False)
    # worm gearbox: cast body, ribs, hub to the wheel, filler plug
    y = s * 1.9
    bevel_box(ds, "cast", (SPAN + 0.27, y, 0.62), 0.22, 0.3, 0.34, 0.05)
    lathe(ds, "cast", (SPAN + 0.27, y, 0.62), (1, 0, 0), [(0, -0.13), (0.13, -0.13), (0.15, -0.1), (0.15, 0.1), (0.12, 0.13), (0.07, 0.14), (0.07, 0.24), (0.1, 0.245), (0.1, 0.26), (0, 0.262)], 30)
    lathe(ds, "cast", (DX, y - s * 0.15, 0.63), (0, -s, 0), [(0.05, 0), (0.07, 0.0), (0.06, 0.05), (0.03, 0.055)], 20)
    for k in range(6):
        a = 2 * math.pi * k / 6
        bolt(ds, (SPAN + 0.14, y + math.cos(a) * 0.115, 0.62 + math.sin(a) * 0.115), (-1, 0, 0), 0.012, 0.01, 0.0)
    box(ds, "galv", (SPAN + 0.13, y, 0.7), 0.26, 0.3, 0.02)  # mounting bracket to the beam

gm = Part("GearMotor", (DX, 0, 0.63))
bevel_box(gm, "cast", (DX, 0, 0.64), 0.2, 0.22, 0.28, 0.045)
for s in (-1, 1):
    lathe(gm, "cast", (DX, s * 0.11, 0.63), (0, s, 0), [(0.07, 0), (0.062, 0.03), (0.04, 0.035), (0.026, 0.09), (0, 0.092)], 22)
# finned electric motor on top, with junction box and fan cowl
mc = V((DX + 0.0, 0.0, 0.9))
lathe(gm, "cast", (DX, -0.15, 0.89), (0, 1, 0), [(0, 0), (0.1, 0), (0.108, 0.02), (0.1, 0.035), (0.094, 0.04), (0.094, 0.27), (0.108, 0.275), (0.108, 0.3), (0.1, 0.36), (0.07, 0.375), (0, 0.375)], 32)
for k in range(26):
    a = 2 * math.pi * k / 26
    if 60 < math.degrees(a) < 120:
        continue
    o = V((math.cos(a), 0, math.sin(a)))
    box_axes(gm, "cast", V((DX, 0.005, 0.89)) + o * 0.101, o * 0.013, (0, 0.112, 0), V((0, 1, 0)).cross(o) * 0.0028)
bevel_box(gm, "cast", (DX, 0.0, 1.03), 0.12, 0.14, 0.08, 0.015)
tube(gm, "black", (DX + 0.05, 0.03, 1.03), (DX + 0.1, 0.03, 1.03), 0.014, 10)
box(gm, "bolt", (DX + 0.1005, -0.02, 0.66), 0.002, 0.09, 0.05)  # rating plate
box(gm, "cast", (DX, 0, 0.79), 0.15, 0.15, 0.06)
for dx in (-0.07, 0.07):
    for dy in (-0.09, 0.09):
        tube(gm, "bolt", (DX + dx, dy, 0.46), (DX + dx, dy, 0.53), 0.011, 6)
box(gm, "galv", (DX - 0.13, 0, 0.5), 0.5, 0.26, 0.016)  # mounting plate

WX = SPAN + 0.27 + 0.3
w1 = Part("WheelNear", (WX, -1.9, WR))
wheel(w1, w1.o)
w2 = Part("WheelFar", (WX, 1.9, WR))
wheel(w2, w2.o)

tris = finish((pad, pp, sw, pn, dr, spn, dp, tw, sg, ov, ds, gm, w1, w2))
result = {"tris": tris, "nozzles": NOZ}
