"""LINER 2800 twin-rotor central swather. Faces +X, ground z = 0, near side -Y."""
exec(compile(open(globals()["HERE"] + "/lib.py", encoding="utf-8").read(), "lib.py", "exec"), globals())

ARMS = 12
body = Part("Body")
link = Part("SteerRod", (0.6, 0, 0.98), body)
parts = [body, link]
RZ = 0.98  # rotor hub height

# one tine arm, along +X from the hub: steel tube, clamp, four double coil tines with a 10 degree bend
arm = Part("A")
rod(arm, "silver", (0.3, 0, 0), (1.06, 0, 0), 0.026, 14)
rod(arm, "chrome", (1.0, 0, 0), (1.68, 0, 0), 0.02, 14)
rod(arm, "iron", (0.98, 0, 0), (1.06, 0, 0), 0.033, 14)
sweep(arm, "silver", [(1.0, 0.0, 0.03), (1.03, 0.04, 0.05), (1.08, 0.045, 0.03), (1.07, 0, 0.03)], 0.005, 6)
for i in range(4):
    x = 1.22 + i * 0.125
    spring(arm, "tine", (x - 0.034, 0, 0), (x + 0.034, 0, 0), 0.036, 0.0075, 4 if LOW else 5, 6)
    rbox(arm, "tine", (x, 0, 0.035), (0.03, 0.03, 0.022), 0.006)
    for s in (-1, 1):
        q = V((x + s * 0.034, 0, 0))
        sweep(arm, "tine", [q + V((0, -0.036, 0)), q + V((0, -0.04, -0.3)), q + V((0, -0.06, -0.62)), q + V((0, 0.02, -0.9))], 0.0052, 6)

# small running wheel
cw = agwheel("CW", 0.2, 0.15, 0.1, 18, 0.008, hub=0.035, nuts=5, dish=0.03, sweepback=0.12)
tw = agwheel("TW", 0.38, 0.26, 0.2, 26, 0.014, hub=0.07, nuts=6, dish=0.05, sweepback=0.2)

# ── headstock, drawbar, main beam ────────────────────────────────────────
for s in (-1, 1):
    slab(body, "dark", [(2.78, 0.42, 0.05), (3.12, 0.46, 0.06), (3.12, 0.62, 0.06), (2.84, 0.98, 0.08), (2.66, 0.98, 0.05)], s * 0.42 - 0.025, s * 0.42 + 0.025, 0.01)
    rod(body, "silver", (3.06, s * 0.36, 0.54), (3.06, s * 0.52, 0.54), 0.03, 14)
    rod(body, "dark", (2.72, s * 0.3, 0.5), (2.72, s * 0.3, 0.1), 0.028, 12)
    rbox(body, "dark", (2.72, s * 0.3, 0.09), (0.18, 0.12, 0.025), 0.008)
rbox(body, "dark", (2.8, 0, 0.6), (0.14, 0.9, 0.16), 0.025)
slab(body, "lime", [(2.85, 0.6, 0.06), (2.85, 1.0, 0.1), (2.3, 1.34, 0.2), (-2.1, 1.38, 0.1), (-2.2, 1.2, 0.06), (2.1, 1.12, 0.25), (2.6, 0.62, 0.1)], -0.13, 0.13, 0.025, seg=3)
slab(body, "white", [(2.0, 1.3, 0.04), (1.9, 1.6, 0.1), (1.45, 1.62, 0.12), (1.2, 1.36, 0.06)], -0.2, 0.2, 0.05, seg=4)
for s in (-1, 1):
    side_decal(body, "claas", 1.6, s * 0.202, 1.47, 0.36, s)
    side_decal(body, "liner", -0.7, s * 0.132, 1.29, 0.72, s)
slab(body, "iron", [(1.1, 0.86, 0.06), (1.1, 1.14, 0.04), (1.6, 1.14, 0.04), (1.6, 0.86, 0.06)], -0.2, 0.2, 0.04, seg=3)
pto(body, (3.05, 0, 0.78), (1.62, 0, 1.0), 0.05)
for i in range(4):
    pipe(body, "gloss", [(3.3, -0.09 + i * 0.06, 1.2), (3.0, -0.1 + i * 0.07, 1.65), (2.4, -0.09 + i * 0.06, 1.6), (1.9, -0.06 + i * 0.04, 1.5)], 0.012, 8)

# ── rear chassis: dark arch, steered wheels, warning boards ──────────────
CX = -2.35
arch = [(CX + 0.1, y * 0.98, z) for y, z in ((-0.92, 0.5), (-0.86, 0.85), (-0.62, 1.14), (-0.25, 1.28), (0.25, 1.28), (0.62, 1.14), (0.86, 0.85), (0.92, 0.5))]
pipe(body, "dark", arch, 0.07, 18, 5)
rbox(body, "lime", (CX + 0.14, 0, 1.3), (0.34, 0.42, 0.2), 0.04)
decal(body, "claas", (CX - 0.035, 0, 1.3), 0.3, (0, -1, 0), (0, 0, 1))
for s in (-1, 1):
    rod(body, "iron", (CX + 0.1, s * 0.9, 0.3), (CX + 0.1, s * 0.9, 0.62), 0.04, 16)
    b = Part("Steer" + ("N" if s < 0 else "F"), (CX + 0.1, s * 0.9, 0.38), body)
    rod(b, "dark", (CX + 0.1, s * 0.9, 0.38), (CX + 0.1, s * 1.0, 0.38), 0.05, 18)
    slab(b, "iron", [(CX + 0.06, s * 0.9 - 0.03), (CX + 0.36, s * 0.84 - 0.02, 0.02), (CX + 0.36, s * 0.84 + 0.02, 0.02), (CX + 0.06, s * 0.9 + 0.03)], 0.5, 0.53, 0.006, plane="xy")
    parts.append(b)
    put("SteerWheel" + ("N" if s < 0 else "F"), tw, (CX + 0.1, s * 1.1, 0.38), b, mirror=s > 0)
    rod(link, "chrome", (CX + 0.44, s * 0.84, 0.515), (-1.85, s * 0.12, 0.7), 0.016, 12)
    # boards and lamps
    rbox(body, "dark", (CX - 0.02, s * 0.98, 1.06), (0.03, 0.08, 0.36), 0.008)
    rbox(body, "white", (CX - 0.04, s * 1.08, 1.24), (0.016, 0.44, 0.44), 0.004)
    decal(body, "hatch", (CX - 0.052, s * 1.08, 1.24), 0.42, (0, -1, 0), (0, 0, 1), 0.42)
    decal(body, "hatch", (CX - 0.028, s * 1.08, 1.24), 0.42, (0, 1, 0), (0, 0, 1), 0.42)
    rbox(body, "plastic", (CX - 0.05, s * 1.06, 0.95), (0.05, 0.26, 0.1), 0.015)
    lamp(body, (CX - 0.08, s * 1.12, 0.95), (-1, 0, 0), 0.034, 0.02, "tail")
    lamp(body, (CX - 0.08, s * 1.0, 0.95), (-1, 0, 0), 0.034, 0.02, "amber")
decal(body, "forty", (CX - 0.09, 0.82, 0.98), 0.2, (0, -1, 0), (0, 0, 1))
# steering rods along the frame
rod(link, "iron", (2.75, 0.2, 0.72), (2.2, 0.17, 1.0), 0.02, 12)
rod(link, "silver", (2.2, 0.17, 1.0), (-1.8, 0.17, 1.06), 0.024, 14)
slab(link, "iron", [(-1.74, 1.12, 0.03), (-1.8, 0.68, 0.04), (-1.9, 0.68, 0.04), (-1.86, 1.12, 0.03)], 0.1, 0.2, 0.01)

# ── rotors ───────────────────────────────────────────────────────────────
RY = 2.14
for s, t in ((-1, "N"), (1, "F")):
    c = V((0.0, s * RY, RZ))
    # telescopic arm from the frame: lime box, inner slide, spring and black shaft to the gearbox
    slab(body, "lime", [(0.1, 1.16, 0.04), (0.1, 1.36, 0.06), (1.5, 1.52, 0.05), (1.5, 1.36, 0.04)], -0.1, 0.1, 0.02, plane="yz", warp=lambda v, s=s: V((v.x, v.y * s, v.z)))
    slab(body, "dark", [(1.4, 1.38), (1.4, 1.48), (RY + 0.16, 1.55, 0.04), (RY + 0.16, 1.43, 0.04)], -0.07, 0.07, 0.012, plane="yz", warp=lambda v, s=s: V((v.x, v.y * s, v.z)))
    ram(body, (0.16, s * 0.2, 1.5), (0.16, s * 1.5, 1.62), 0.04)
    pto(body, (1.0, s * 0.24, 1.0), (0.3, s * (RY - 0.3), 1.14), 0.05)
    carrier = Part("Carrier" + t, c, body)
    dome, gr, rt = Part("Dome" + t, c, body), Part("Gear" + t, c, body), Part("Rotor" + t, c, body)
    parts += [carrier, dome, gr, rt]
    # hub the arms plug into, with a socket for each arm
    lathe_(rt, "lime", c, (0, 0, 1), [(0.08, -0.09), (0.34, -0.09), (0.36, -0.06), (0.36, 0.03), (0.33, 0.055), (0.08, 0.055), (0.08, -0.09)], 48)
    for i in range(ARMS):
        a = 2 * math.pi * i / ARMS
        e = V((math.cos(a), math.sin(a), 0))
        rod(rt, "lime", c + e * 0.3, c + e * 0.48, 0.042, 16)
        rod(rt, "iron", c + e * 0.47, c + e * 0.5, 0.046, 16)
        put(f"Arm{t}{i + 1}", arm, c, rt, rz=a)
    # drive: crown wheel and pinion under the dome
    gear(gr, "silver", c + V((0, 0, 0.085)), (0, 0, 1), 0.25, 0.045, 44, 0.28)
    lathe_(gr, "brass", c + V((0, 0, 0.11)), (0, 0, 1), [(0.07, 0), (0.13, 0), (0.13, 0.02), (0.07, 0.02), (0.07, 0)], 32)
    lathe_(gr, "silver", c + V((0.24, 0, 0.17)), (1, 0, 0), [(0, -0.05), (0.035, -0.05), (0.07, 0.04), (0, 0.04)], 20)
    rod(gr, "chrome", c + V((0.2, 0, 0.17)), c + V((0.4, 0, 0.17)), 0.026, 14)
    rod(body, "iron", c + V((0, 0, 0.05)), c + V((0, 0, 0.5)), 0.05, 20)
    lathe_(dome, "lime", c, (0, 0, 1), [(0.34, 0.06), (0.335, 0.09), (0.29, 0.17), (0.2, 0.25), (0.13, 0.28), (0.12, 0.34), (0.07, 0.34), (0.07, 0.27), (0.18, 0.235), (0.27, 0.16), (0.31, 0.09), (0.31, 0.06), (0.34, 0.06)], 48)
    lug_nuts(dome, c + V((0, 0, 0.1)), (0, 0, 1), 0.32, 12, 0.011, 0.012)
    rod(dome, "gloss", c + V((0.2, 0, 0.17)), c + V((0.38, 0, 0.17)), 0.075, 24)
    for y in (-0.1, 0.1):  # hanger to the arm
        slab(body, "dark", [(-0.12, 1.28, 0.03), (-0.08, 1.56, 0.05), (0.08, 1.56, 0.05), (0.12, 1.28, 0.03)], s * RY + y - 0.01, s * RY + y + 0.01, 0.003)
    spring(body, "shaft", (0, s * RY, 1.5), (0, s * RY, 1.74), 0.045, 0.01, 7, 8)
    rod(body, "chrome", (0, s * RY, 1.4), (0, s * RY, 1.78), 0.015, 12)
    # running gear under the rotor
    rod(carrier, "iron", c + V((0, 0, -0.55)), c + V((0, 0, -0.08)), 0.055, 20)
    for x, y in ((0.62, 0.5), (0.62, -0.5), (-0.62, 0.5), (-0.62, -0.5)):
        q = c + V((x, y, 0))
        pipe(carrier, "dark", [c + V((0, 0, -0.5)), c + V((x * 0.6, y * 0.6, -0.48)), q + V((0, -0.11, -0.52)), q + V((0, -0.11, -0.78))], 0.03, 12)
        rod(carrier, "iron", q + V((0, -0.12, -0.78)), q + V((0, 0.02, -0.78)), 0.018, 10)
        put(f"Run{t}{'FR'[x < 0]}{'12'[y < 0]}", cw, q + V((0, 0.0, -0.78)), carrier)
    # crop guard hoop on a lime stay, outside half only
    hoop = [c + V((1.92 * math.cos(a), s * 1.92 * math.sin(a), 0.06)) for a in (math.radians(-8 + 196 * i / 40) for i in range(41))]
    sweep(body, "gloss", hoop, 0.017, sg(10))
    pipe(body, "lime", [c + V((0, s * 0.02, 0.5)), c + V((0, s * 0.8, 0.5)), c + V((0, s * 1.7, 0.42)), c + V((0, s * 1.92, 0.06))], 0.024, 10)
    pipe(body, "lime", [c + V((0.05, 0, 0.42)), c + V((-1.0, 0, 0.4)), c + V((-1.8, 0, 0.3)), c + V((-1.93, 0, 0.06))], 0.02, 10)
# swath curtain hanging between the rotors
rod(body, "lime", (-1.1, -0.42, 1.02), (1.1, -0.42, 1.02), 0.018, 10)
TRIS = build(parts + [arm, cw, tw], (arm, cw, tw))
