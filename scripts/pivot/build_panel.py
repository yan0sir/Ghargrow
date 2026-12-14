"""
Western iControl Standard control panel at true scale, for its own product page. The face artwork is the drawing in
Western's leaflet (ICS-ENG-18); every switch, meter and knob on it is modelled. Front faces -Y, centre at z = 1.3.
"""
exec(compile(open(globals()["HERE"] + "/lib.py", encoding="utf-8").read(), "lib.py", "exec"), globals())

im = image("face_art")
IW, IH = im.size
FW = 0.72
FH = FW * IH / IW
C = V((0, 0, 1.3))
PW, PH, PD = FW + 0.05, FH + 0.05, 0.26
FY = -PD / 2 + 0.035  # the control face sits just inside the opening
K = FW / IW
SC = 2048 / 2026  # positions below are read off the uncropped drawing (see textures.py)
def U(px): return (px - 8) * SC
def W_(py): return (py - 14) * SC
X1, Y1 = 8 + IW / SC, 14 + IH / SC  # bottom right corner of the face in those positions


def A(px, py, d=0.0):
    """a point on the face from its pixel position in the artwork; d = height above the face"""
    return V((-FW / 2 + U(px) * K, FY - d, C.z + FH / 2 - W_(py) * K))


def patch(p, x0, y0, x1, y1, d):
    a, b = A(x0, y1, d), A(x1, y0, d)
    p.put("art", [(a.x, a.y, a.z), (b.x, a.y, a.z), (b.x, a.y, b.z), (a.x, a.y, b.z)], [(0, 1, 2, 3)], [[(U(x0) / IW, 1 - W_(y1) / IH), (U(x1) / IW, 1 - W_(y1) / IH), (U(x1) / IW, 1 - W_(y0) / IH), (U(x0) / IW, 1 - W_(y0) / IH)]], False)


def block(p, mat, x0, y0, x1, y1, d0, d1):
    a, b = A(x0, y1), A(x1, y0)
    box(p, mat, ((a.x + b.x) / 2, FY - (d0 + d1) / 2, (a.z + b.z) / 2), b.x - a.x, d1 - d0, b.z - a.z)


FWD = (0, -1, 0)
# ── enclosure on its stand ──
en = Part("Enclosure")
t = 0.008
box(en, "steel", (0, PD / 2, C.z), PW, t, PH)
for s in (-1, 1):
    box(en, "steel", (s * PW / 2, 0, C.z), t, PD, PH)
box(en, "steel", (0, 0, C.z - PH / 2), PW + t, PD, t)
box(en, "steel", (0, -0.012, C.z + PH / 2), PW + 0.04, PD + 0.05, t)
box(en, "steel", (0, -PD / 2 - 0.035, C.z + PH / 2 - 0.008), PW + 0.04, 0.004, 0.02)  # rain lip
for dx, dz, w, h in ((0, PH / 2 - 0.011, PW, 0.014), (0, -PH / 2 + 0.011, PW, 0.014), (PW / 2 - 0.011, 0, 0.014, PH), (-PW / 2 + 0.011, 0, 0.014, PH)):
    box(en, "black", (dx, -PD / 2 + 0.004, C.z + dz), w, 0.014, h)
for s in (-1, 1):
    y = PD / 2 + 0.03
    angle(en, (s * 0.26, y, 0.0), (s * 0.26, y, 1.85), 0.06, 0.007, out=(0, 1, 0), side=(-s, 0, 0))
    box(en, "galv", (s * 0.26, y + 0.02, 0.008), 0.2, 0.22, 0.014)
    for dx in (-0.07, 0.07):
        for dy in (-0.08, 0.08):
            bolt(en, (s * 0.26 + dx, y + 0.02 + dy, 0.015), (0, 0, 1), 0.013, 0.012, 0.018)
    for z in (C.z - 0.17, C.z + 0.17):
        bolt(en, (s * 0.26 - s * 0.03, PD / 2 - 0.02, z), (0, 1, 0), 0.011, 0.02, 0.03)
for z in (0.42, 1.78):
    angle(en, (-0.42, PD / 2 + 0.045, z), (0.42, PD / 2 + 0.045, z), 0.06, 0.007, out=(0, 0, 1), side=(0, 1, 0))
angle(en, (-0.26, PD / 2 + 0.05, 0.45), (0.26, PD / 2 + 0.05, 0.98), 0.045, 0.006, out=(0, 0, 1), side=(0, 1, 0))
# glands, cables and the red conduit
z0 = C.z - PH / 2
for x, m, r in ((-0.26, "black", 0.011), (-0.16, "black", 0.016), (-0.05, "black", 0.011), (0.05, "nozzle", 0.006), (0.15, "black", 0.018)):
    lathe(en, "black", (x, 0.02, z0), (0, 0, -1), [(0, 0), (r * 2, 0), (r * 2, 0.012), (r * 1.6, 0.014), (r * 1.5, 0.032), (r, 0.036)], 16)
    cable(en, m, [(x, 0.02, z0), (x, 0.02, z0 - 0.18), (x * 0.75, 0.05, z0 - 0.45), (x * 0.45, 0.1, z0 - 0.75), (x * 0.4, 0.12, 0.0)], r, 10)
lathe(en, "black", (0.29, 0.02, z0), (0, 0, -1), [(0, 0), (0.045, 0), (0.045, 0.03), (0.03, 0.035)], 20)
cable(en, "conduit", [(0.29, 0.02, z0), (0.29, 0.02, z0 - 0.2), (0.27, 0.03, z0 - 0.5), (0.2, 0.08, z0 - 0.8), (0.18, 0.1, 0.0)], 0.023, 12, 9, ribs=0.005)

# ── door, hinged on the left ──
fy = -PD / 2
dr = Part("Door", (-PW / 2 - 0.004, fy - 0.01, C.z))
box(dr, "steel", (0, fy - 0.011, C.z), PW + 0.012, 0.004, PH + 0.012)
for s in (-1, 1):
    box(dr, "steel", (s * (PW / 2 + 0.004), fy - 0.001, C.z), 0.004, 0.022, PH + 0.012)
    box(dr, "steel", (0, fy - 0.001, C.z + s * (PH / 2 + 0.004)), PW + 0.012, 0.022, 0.004)
dr.put("door", [(-PW / 2, fy - 0.0135, C.z - PH / 2), (PW / 2, fy - 0.0135, C.z - PH / 2), (PW / 2, fy - 0.0135, C.z + PH / 2), (-PW / 2, fy - 0.0135, C.z + PH / 2)], [(0, 1, 2, 3)], [[(0, 0), (1, 0), (1, 1), (0, 1)]], False)
box(dr, "white", (0.02, fy + 0.004, C.z - 0.06), 0.3, 0.026, 0.3)  # document pocket
for dx in (-0.06, 0.06):
    bevel_box(dr, "nozzle", (0.02 + dx, fy + 0.016, C.z - 0.05), 0.035, 0.004, 0.15, 0.001)
box(dr, "white", (-0.24, fy - 0.006, C.z + 0.02), 0.17, 0.003, 0.36)  # wiring diagram
for dz in (-0.16, 0.16):
    tube(dr, "steel", (-PW / 2 - 0.008, fy - 0.012, C.z + dz - 0.035), (-PW / 2 - 0.008, fy - 0.012, C.z + dz + 0.035), 0.008, 12)
    lathe(dr, "bolt", (PW / 2 - 0.035, fy - 0.013, C.z + dz), FWD, [(0, 0), (0.014, 0), (0.014, 0.004), (0.009, 0.006), (0, 0.006)], 24)
    box(dr, "black", (PW / 2 - 0.035, fy - 0.0195, C.z + dz), 0.003, 0.002, 0.012)

# ── control face ──
fc = Part("Face")
patch(fc, 8, 14, X1, Y1, 0)
box(fc, "steel", (0, FY + 0.003, C.z), FW, 0.004, FH)
for px, py in ((50, 56), (X1 - 42, 56), (50, Y1 - 42), (X1 - 42, Y1 - 42)):
    lathe(fc, "bolt", A(px, py), FWD, [(0, 0.003), (0.005, 0.003), (0.006, 0)], 14)
# the holes the modules leave when they slide out
for r in ((640, 392, 880, 633), (995, 392, 1238, 637), (164, 392, 446, 1104)):
    block(fc, "black", *r, 0.0, 0.0008)
# pilot lights, reset button, fuse cap, key lock
for py in (691, 729, 768, 806, 845):
    lathe(fc, "lens", A(1453, py), FWD, [(0.0034, 0), (0.0034, 0.002), (0.002, 0.0035), (0, 0.004)], 16)
lathe(fc, "black", A(610, 845), FWD, [(0.0135, 0), (0.0135, 0.005), (0.012, 0.007), (0, 0.007)], 28)
lathe(fc, "bolt", A(617, 1226), FWD, [(0.0146, 0), (0.0146, 0.004), (0.012, 0.005)], 28)
lathe(fc, "black", A(617, 1226), FWD, [(0.012, 0.003), (0.011, 0.012), (0, 0.013)], 28)
lathe(fc, "bolt", A(1779, 865), FWD, [(0.0105, 0), (0.0105, 0.004), (0.009, 0.006), (0, 0.006)], 24)
box(fc, "bolt", A(1779, 865, 0.016), 0.003, 0.02, 0.012)
# hour meter
lathe(fc, "black", A(1422, 513), FWD, [(0.0352, 0), (0.0352, 0.006), (0.033, 0.009), (0, 0.009)], 44)
patch(fc, 1356, 482, 1490, 545, 0.0093)
for px, py in ((1422, 424), (1372, 587), (1472, 587)):
    lathe(fc, "bolt", A(px, py, 0.009), FWD, [(0, 0.002), (0.003, 0.002), (0.0035, 0)], 12)

# ── modules that slide out: percentage timer, voltmeter, iControlRemote ──
tm = Part("Timer")
block(tm, "black", 644, 396, 876, 629, -0.07, 0.0)
block(tm, "white", 636, 388, 884, 637, 0.0012, 0.006)
patch(tm, 637, 389, 883, 636, 0.0063)
dl = Part("Dial", A(760, 513), tm)
lathe(dl, "black", A(760, 513, 0.0063), FWD, [(0.019, 0), (0.019, 0.003), (0.0125, 0.005), (0.0115, 0.019), (0.0095, 0.021), (0, 0.021)], 40)
for k in range(20):
    a = 2 * math.pi * k / 20
    tube(dl, "black", A(760, 513, 0.012) + V((math.cos(a), 0, math.sin(a))) * 0.0122, A(760, 513, 0.026) + V((math.cos(a), 0, math.sin(a))) * 0.0113, 0.0011, 5)
box(dl, "white", A(760, 513, 0.0098) + V((0, 0, 0.0155)), 0.0016, 0.0012, 0.0062)
box(dl, "white", A(760, 513, 0.0275) + V((0, 0, 0.005)), 0.0014, 0.0012, 0.009)

vm = Part("Voltmeter")
block(vm, "black", 1000, 398, 1233, 632, -0.07, 0.0)
block(vm, "white", 990, 388, 1243, 640, 0.0012, 0.005)
patch(vm, 992, 390, 1241, 638, 0.0053)
for r in ((984, 382, 1249, 396), (984, 628, 1249, 644), (984, 382, 998, 644), (1235, 382, 1249, 644)):
    block(vm, "black", *r, 0.001, 0.013)
block(vm, "black", 1040, 524, 1193, 636, 0.0055, 0.009)
nd = Part("Needle", A(1116, 560), vm)
tube(nd, "conduit", A(1116, 560, 0.0072), A(1116, 420, 0.0072), 0.0007, 6)

rm = Part("Remote")
block(rm, "black", 170, 400, 440, 1096, -0.05, 0.0)
block(rm, "white", 159, 388, 451, 1109, 0.0012, 0.005)
patch(rm, 159, 388, 451, 1109, 0.0053)
box(rm, "nozzle", A(305, 470, 0.0058), 0.05, 0.002, 0.004)
lathe(rm, "lens", A(305, 540, 0.0053), FWD, [(0.0034, 0), (0.0034, 0.002), (0.002, 0.0035), (0, 0.004)], 16)


def knob(p, px, py, r, d0):
    """rotary switch: chrome ring, round base, raised grip with a white pointer"""
    c = A(px, py, d0)
    lathe(p, "bolt", c, FWD, [(r * 1.08, 0), (r * 1.08, 0.003), (r * 0.98, 0.005), (r * 0.8, 0.005)], 36)
    lathe(p, "black", c, FWD, [(r * 0.95, 0.003), (r * 0.93, 0.010), (r * 0.85, 0.012), (0, 0.012)], 36)
    bevel = r * 0.27
    box(p, "black", c + V((0, -0.0175, 0)), bevel * 2, 0.013, r * 1.8)
    for e in (-1, 1):
        lathe(p, "black", c + V((0, -0.011, e * r * 0.9)), FWD, [(bevel, 0), (bevel, 0.013), (0, 0.013)], 16)
    box(p, "white", c + V((0, -0.0243, r * 0.55)), 0.0022, 0.001, r * 0.85)


kr = Part("KnobRemote", A(306, 844), rm)
knob(kr, 306, 844, 0.0148, 0.0053)
sw = Part("Switches")
ks = []
for i, px in enumerate((755, 893, 1028, 1165, 1306)):
    k = Part(f"Knob{i + 1}", A(px, 844), sw)
    knob(k, px, 844, 0.0148, 0)
    tube(sw, "black", A(px, 844, -0.04), A(px, 844, 0.0), 0.0115, 18)
    ks.append(k)
mn = Part("MainSwitch", A(1597, 207))
lathe(mn, "black", A(1597, 207), FWD, [(0.0302, 0), (0.0302, 0.008), (0.027, 0.012), (0.0235, 0.012), (0.0225, 0.02), (0.016, 0.022), (0, 0.022)], 44)
box(mn, "black", A(1660, 207, 0.021), 0.058, 0.012, 0.0115)
box(mn, "conduit", A(1715, 207, 0.0275), 0.012, 0.0015, 0.005)

tris = finish([en, dr, fc, tm, dl, vm, nd, rm, kr, sw] + ks + [mn])
result = {"tris": tris}
