"""
Cart of a Western linear system, after the LS400: four driven wheels, A-frame, riser, side elbow that tows the hose,
engine-generator, fuel tank and iControl panel (see western-irrigation.com/products/linears/ls400). Same axes and
scale as build_pivot.py: the website hangs the pivot's spans, towers and swivel on it. Travels along Y.
"""
exec(compile(open(globals()["HERE"] + "/lib.py", encoding="utf-8").read(), "lib.py", "exec"), globals())

BEAM, WY, WX, WR_ = 0.3, 1.85, 0.62, 0.63
ct = Part("Cart")
for s in (-1, 1):
    box(ct, "galv", (s * BEAM, 0, 0.84), 0.1, 4.2, 0.16)
for y in (-1.45, -1.2, -0.3, 0.2, 1.15, 1.45):
    box(ct, "galv", (0, y, 0.89), 2 * BEAM, 0.07, 0.07)
ZB, ZT = 0.92, 3.74


def leg(e, s, z):
    t = (z - ZB) / (ZT - ZB)
    return V((e * (0.34 - 0.06 * t), s * (1.5 - 1.28 * t), z))


for e in (-1, 1):
    for s in (-1, 1):
        angle(ct, leg(e, s, ZB), leg(e, s, ZT), 0.09, 0.009, out=(0, -s, 0), side=(-e, 0, 0))
        box(ct, "galv", leg(e, s, ZB) + V((0, 0, 0.01)), 0.18, 0.24, 0.016)
        for dx in (-0.06, 0.06):
            for dy in (-0.09, 0.09):
                tube(ct, "bolt", leg(e, s, ZB) + V((dx, dy, 0)), leg(e, s, ZB) + V((dx, dy, 0.045)), 0.013, 6)
for s in (-1, 1):  # ladders between each pair of legs
    for z in (1.4, 1.9, 2.4, 2.85, 3.25, 3.6):
        a, b = leg(-1, s, z) + V((0, s * 0.01, 0)), leg(1, s, z) + V((0, s * 0.01, 0))
        angle(ct, a, b, 0.055, 0.006, out=(0, 0, 1), side=(0, -s, 0))
        for q, d in ((a, 1), (b, -1)):
            bolt(ct, q + V((d * 0.04, s * 0.004, 0.028)), (0, s, 0.3))
for e in (-1, 1):  # ties and braces along the cart
    for z in (1.9, 2.85):
        angle(ct, leg(e, -1, z) + V((e * 0.01, 0, 0)), leg(e, 1, z) + V((e * 0.01, 0, 0)), 0.06, 0.006, out=(0, 0, 1), side=(-e, 0, 0))
    angle(ct, leg(e, -1, 1.9) + V((e * 0.02, 0, 0)), leg(e, 1, 2.85) + V((e * 0.02, 0, 0)), 0.05, 0.006, out=(0, 0, 1), side=(-e, 0, 0))
box(ct, "galv", (0, 0, ZT), 0.62, 0.5, 0.018)
lathe(ct, "galv", (0, 0, ZT), (0, 0, 1), [(0.115, -0.12), (0.15, -0.12), (0.15, 0.06), (0.115, 0.06)], 32)
# riser, turning out to the hose side at the bottom
R_R = 0.108
bend = [V((-0.26 + 0.26 * math.sin(a), 0, 0.82 - 0.26 * math.cos(a))) for a in [math.pi / 2 * i / 8 for i in range(9)]]
sweep(ct, "galv", [V((-0.98, 0, 0.56))] + bend + [V((0, 0, 2.4)), V((0, 0, 3.86))], R_R, 24)
flange(ct, (0, 0, 1.25), (0, 0, 1), R_R, 0.17)
flange(ct, (0, 0, 2.6), (0, 0, 1), R_R, 0.17)
tube(ct, "brass", (-0.1, 0, 2.2), (-0.2, 0, 2.2), 0.012, 8)
lathe(ct, "steel", (-0.2, 0, 2.2), (-1, 0, 0), [(0, 0), (0.06, 0), (0.062, 0.035), (0.054, 0.038)], 28)
lathe(ct, "white", (-0.235, 0, 2.2), (-1, 0, 0), [(0.054, 0), (0, 0.001)], 28, False)
sweep(ct, "black", [(0.12, 0.04, 1.0), (0.12, 0.04, 2.4), (0.12, 0.04, 3.75)], 0.016, 8)
for z in (1.6, 2.1, 2.9, 3.4):
    lathe(ct, "black", (0, 0, z), (0, 0, 1), [(0.11, -0.008), (0.14, -0.008), (0.14, 0.008), (0.11, 0.008)], 24)
# crop dividers in front of and behind the wheels
for s in (-1, 1):
    for e in (-1, 1):
        sweep(ct, "galv", [V((e * BEAM, s * 2.1, 0.86)), V((e * 0.75, s * 2.45, 1.0)), V((e * 0.8, s * 2.75, 0.95)), V((e * 0.8, s * 3.0, 0.45))], 0.021, 10)
# fuel tank on the front half of the deck
bevel_box(ct, "black", (0, -0.8, 1.2), 0.5, 0.72, 0.52, 0.05)
for y in (-1.0, -0.6):
    box(ct, "galv", (0, y, 1.465), 0.52, 0.04, 0.006)
    for e in (-1, 1):
        box(ct, "galv", (e * 0.255, y, 1.2), 0.006, 0.04, 0.53)
lathe(ct, "cast", (0.12, -0.8, 1.455), (0, 0, 1), [(0, 0), (0.045, 0), (0.05, 0.03), (0, 0.034)], 18)

# elbow that swings with the hose
el = Part("Elbow", (-1.0, 0, 0.56))
flange(el, (-1.0, 0, 0.56), (1, 0, 0), R_R, 0.17)
lathe(el, "steel", (-1.1, 0, 0.56), (1, 0, 0), [(0.112, -0.05), (0.14, -0.05), (0.145, -0.02), (0.145, 0.03), (0.135, 0.05), (0.112, 0.05)], 30)
bd = [V((-1.14 - 0.22 * math.sin(a), -0.22 + 0.22 * math.cos(a), 0.56 - 0.16 * (a / (math.pi / 2)))) for a in [math.pi / 2 * i / 10 for i in range(11)]]
sweep(el, "galv", [V((-1.04, 0, 0.56))] + bd + [V((-1.36, -0.5, 0.3))], 0.1, 24)
flange(el, (-1.36, -0.47, 0.318), bd[-1] - V((-1.36, -0.5, 0.3)), 0.1, 0.155, bolts=6)
hs = Part("Hose")
cable(hs, "black", [(-1.36, -0.5, 0.3), (-1.36, -0.85, 0.14), (-1.37, -1.4, 0.083), (-1.42, -3.0, 0.08), (-1.85, -4.5, 0.08), (-2.9, -5.1, 0.08), (-3.85, -4.2, 0.08), (-4.0, -2.0, 0.08), (-4.0, 4.0, 0.08), (-4.0, 11.0, 0.08)], 0.08, 18, 10)

# engine-generator in its canopy, behind the riser
gs = Part("Genset", (0, 0.72, 0.93))
box(gs, "black", (0, 0.72, 0.97), 0.5, 0.9, 0.08)
bevel_box(gs, "white", (0, 0.72, 1.36), 0.52, 0.94, 0.7, 0.035)
for e in (-1, 1):
    for k in range(9):  # louvres
        box(gs, "black", (e * 0.2605, 0.93, 1.2 + k * 0.036), 0.004, 0.36, 0.016)
    box(gs, "black", (e * 0.2605, 0.69, 1.36), 0.003, 0.008, 0.6)
    box(gs, "bolt", (e * 0.264, 0.64, 1.36), 0.012, 0.02, 0.09)
    box(gs, "conduit", (e * 0.2605, 0.42, 1.56), 0.003, 0.22, 0.035)
tube(gs, "cast", (0.1, 1.0, 1.7), (0.1, 1.0, 1.84), 0.03, 14)
sweep(gs, "cast", [(0.1, 1.0, 1.82), (0.1, 1.0, 1.9), (0.1, 1.05, 1.95), (0.1, 1.16, 1.96)], 0.026, 14)

# stainless panel on the hose side of the legs, facing out
pn = Part("CartPanel", (-0.5, -0.62, 1.98))
box(pn, "steel", (-0.5, -0.62, 1.98), 0.26, 0.76, 0.6)
box(pn, "steel", (-0.5, -0.62, 2.29), 0.32, 0.82, 0.012)
x = -0.6315
pn.put("door", [(x, -0.24, 1.68), (x, -1.0, 1.68), (x, -1.0, 2.28), (x, -0.24, 2.28)], [(0, 1, 2, 3)], [[(0, 0), (1, 0), (1, 1), (0, 1)]], False)
for z in (1.8, 2.16):
    box(pn, "bolt", (x - 0.004, -0.98, z), 0.02, 0.03, 0.05)
for y in (-0.9, -0.34):
    angle(ct, (-0.36, y, 1.62), (-0.36, y, 2.4), 0.05, 0.006, out=(-1, 0, 0))
for i, y in enumerate((-0.8, -0.62, -0.46)):
    lathe(pn, "black", (-0.5, y, 1.68), (0, 0, -1), [(0, 0), (0.028, 0), (0.028, 0.03), (0.014, 0.035)], 14)
    cable(pn, "black", [(-0.5, y, 1.68), (-0.5, y, 1.45), (-0.42, y + 0.1, 1.15), (-0.3, y + 0.15 * i, 0.95)], 0.013, 8)

# drive: an axle and worm gearbox at each end, its motor towards the middle
dv = Part("CartDrive")
for s in (-1, 1):
    y = s * WY
    tube(dv, "cast", (-0.5, y, WR_), (0.5, y, WR_), 0.045, 18)
    bevel_box(dv, "cast", (0, y, WR_), 0.3, 0.32, 0.34, 0.05)
    for e in (-1, 1):
        lathe(dv, "cast", (e * 0.15, y, WR_), (e, 0, 0), [(0, 0), (0.12, 0), (0.12, 0.03), (0.08, 0.05), (0.075, 0.16), (0.1, 0.165), (0.1, 0.19), (0, 0.192)], 28)
        box(dv, "galv", (e * BEAM, y, 0.76), 0.02, 0.34, 0.26)
    lathe(dv, "cast", (0, y - s * 0.16, WR_), (0, -s, 0), [(0, 0), (0.1, 0), (0.1, 0.03), (0.108, 0.035), (0.096, 0.05), (0.094, 0.3), (0.108, 0.305), (0.108, 0.33), (0.09, 0.39), (0, 0.4)], 30)
    for k in range(22):
        a = 2 * math.pi * k / 22
        o = V((math.cos(a), 0, math.sin(a)))
        box_axes(dv, "cast", V((0, y - s * 0.335, WR_)) + o * 0.101, o * 0.013, (0, 0.12, 0), V((0, 1, 0)).cross(o) * 0.0028)
    bevel_box(dv, "cast", (0, y - s * 0.34, WR_ + 0.13), 0.12, 0.14, 0.08, 0.015)

ws = []
for i, (e, s) in enumerate(((-1, -1), (1, -1), (-1, 1), (1, 1))):
    w = Part(f"CartWheel{i + 1}", (e * WX, s * WY, WR_))
    wheel(w, w.o, e)
    ws.append(w)
tris = finish([ct, el, hs, gs, pn, dv] + ws)
result = {"tris": tris}
