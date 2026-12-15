"""Arcusin bale handlers and the Ghargrow bags, for the turntables on the category pages.
MODEL = autostack | grabpack | forstack | alfalfa | sulphur. Faces +X, ground z = 0, near side -Y.
Textures: textures_arcusin.py (stickers) and textures_bags.py (bag faces from the product photos)."""
exec(compile(open(globals()["HERE"] + "/lib.py", encoding="utf-8").read(), "lib.py", "exec"), globals())

MODEL = globals().get("MODEL", "autostack")
MAT.update({
    "char": material("char", hexc(0x3B3F43), 0.45, 0.2, coat=0.3),
    "pale": material("pale", hexc(0xD9DCDD), 0.35, coat=0.4),
    "arcred": material("arcred", hexc(0xC8211B), 0.36, coat=0.4),
    "sackw": material("sackw", hexc(0xECEBE4), 0.7),
    "bag_alfalfa": material("bag_alfalfa", rough=0.62, tex="bag_alfalfa"),
    "bag_sulphur": material("bag_sulphur", rough=0.55, tex="bag_sulphur"),
})
RECTS = json.load(open(f"{TEX}/arc_decal.json"))
_d = material("label", rough=0.4, tex="arc_decal")  # "label": build() leaves its winding alone
_nt = _d.node_tree
_nt.links.new(next(n for n in _nt.nodes if n.type == "TEX_IMAGE").outputs[1], next(n for n in _nt.nodes if n.type == "BSDF_PRINCIPLED").inputs["Alpha"])
_d.surface_render_method = "BLENDED"
MAT["decal"] = _d
rng = np.random.default_rng(5)
body = Part("Body")
hid = []


def bale_kinds(size, n=3):
    out = []
    for k in range(n):
        b = Part(f"BaleKind{k}")
        bale(b, (0, 0, 0), size, 2, seed=40 + k, rough=0.01)
        out.append(b)
    hid.extend(out)
    return out


def block(name, kinds, size, c, nx, ny, nz, skip=()):
    """a stack of bales, long side along X, bottom centre at c"""
    L, W, H = size
    k = 0
    for i in range(nx):
        for j in range(ny):
            for l in range(nz):
                if (i, j, l) in skip:
                    continue
                at = V(c) + V(((i - (nx - 1) / 2) * (L + 0.01), (j - (ny - 1) / 2) * (W + 0.01), H / 2 + l * (H + 0.005)))
                put(f"{name}{k}", kinds[k % len(kinds)], at + V((rng.normal(0, 0.01), rng.normal(0, 0.006), 0)), body, rz=math.pi * (k % 2) + rng.normal(0, 0.012))
                k += 1


def wheel_pair(name, R, W, x, y, rim="silver"):
    w = agwheel(name, R, W, R * 0.55, 20, 0.03, hub=0.08, nuts=8, dish=0.06, rim=rim)
    hid.append(w)
    for k, xx in enumerate(x):
        put(f"{name}N{k}", w, (xx, -y, R), body)
        put(f"{name}F{k}", w, (xx, y, R), body, mirror=True)


if MODEL == "autostack":
    # chassis and drawbar
    for s in (-1, 1):
        rbox(body, "char", (-0.9, s * 0.55, 0.72), (5.6, 0.16, 0.2), 0.02)
    for x in (-3.4, -1.9, -0.4, 1.0):
        rbox(body, "char", (x, 0, 0.72), (0.14, 1.26, 0.16), 0.02)
    sweep(body, "char", [(1.6, -0.5, 0.72), (3.2, -0.1, 0.62), (4.3, 0, 0.55)], 0.08, 10)
    sweep(body, "char", [(1.6, 0.5, 0.72), (3.2, 0.1, 0.62)], 0.08, 10)
    rod(body, "iron", (4.3, 0, 0.55), (4.6, 0, 0.5), 0.05, 14)
    rbox(body, "char", (4.25, 0, 0.3), (0.08, 0.08, 0.5), 0.01)
    pto(body, (1.4, 0.2, 0.86), (4.5, 0.15, 0.6), 0.045)
    wheel_pair("Wheel", 0.52, 0.42, (-1.35, -2.55), 1.02)
    # load table: plate, side rails, raised front bulkhead
    rbox(body, "char", (-1.2, 0, 0.88), (4.8, 2.46, 0.08), 0.01)
    for s in (-1, 1):
        rbox(body, "char", (-1.2, s * 1.24, 1.0), (4.8, 0.06, 0.24), 0.01)
        slab(body, "pale", [(0.95, 0.9), (1.45, 0.9), (1.45, 2.0), (1.15, 3.3), (0.95, 3.3)], s * 1.27 - 0.025, s * 1.27 + 0.025, 0.01)
        for z in (1.6, 2.4, 3.2):
            rbox(body, "char", (1.0, s * 1.3, z), (0.1, 0.05, 0.08), 0.01)
    rbox(body, "pale", (1.2, 0, 2.1), (0.08, 2.5, 2.4), 0.01)
    for z in (1.4, 2.0, 2.6):
        rbox(body, "char", (1.26, 0, z), (0.06, 2.5, 0.1), 0.01)
    side_decal(body, "autostack", 1.2, -1.3, 2.55, 0.48, -1, tilt=0.0)
    side_decal(body, "autostack", 1.2, 1.3, 2.55, 0.48, 1)
    side_decal(body, "logo_dark", 1.2, -1.3, 1.45, 0.48, -1)
    side_decal(body, "logo_dark", 1.2, 1.3, 1.45, 0.48, 1)
    decal(body, "xp", (1.29, -0.7, 3.0), 0.5, (0, 1, 0))
    decal(body, "logo_dark", (1.29, 0.4, 3.0), 0.9, (0, 1, 0))
    # tilting rear frame and its rams
    for s in (-1, 1):
        rbox(body, "char", (-3.65, s * 1.18, 1.9), (0.12, 0.12, 2.1), 0.015)
        ram(body, (-2.6, s * 1.0, 0.8), (-3.55, s * 1.1, 2.4), 0.05)
    rbox(body, "char", (-3.65, 0, 2.92), (0.12, 2.48, 0.12), 0.015)
    for y in (-0.6, 0, 0.6):
        rbox(body, "char", (-3.65, y, 1.9), (0.08, 0.06, 2.0), 0.01)
    kinds = bale_kinds((0.92, 0.46, 0.36))
    block("Load", kinds, (0.92, 0.46, 0.36), (-1.2, 0, 0.92), 5, 5, 5, skip={(0, j, 4) for j in range(5)} | {(0, j, 3) for j in (0, 4)})
    # elevator on the near side lifting the next bale
    for s in (-0.25, 0.25):
        sweep(body, "char", [(3.4, -1.55 + s, 0.12), (1.5, -1.55 + s, 1.0)], 0.04, 8)
    for i in range(12):
        t = i / 11
        a = V((3.4, -1.55, 0.14)).lerp(V((1.5, -1.55, 1.02)), t)
        rod(body, "iron", a + V((0, -0.27, 0)), a + V((0, 0.27, 0)), 0.014, 8)
    rbox(body, "char", (3.55, -1.55, 0.12), (0.4, 0.7, 0.08), 0.01, rot("Y", 10))
    for s in (-1, 1):
        lathe_(body, "tyre", (3.55, -1.55 + s * 0.4, 0.17), (0, 1, 0), [(0, -0.05), (0.17, -0.05), (0.17, 0.05), (0, 0.05)], 20)
    put("Lift0", kinds[0], (2.55, -1.55, 0.62), body, ry=math.atan2(0.88, 1.9))
    put("Lift1", kinds[1], (1.75, -1.55, 0.95), body, ry=math.atan2(0.88, 1.9) * 0.6)
    for s in (-1, 1):
        lamp(body, (-3.75, s * 1.1, 0.95), (-1, 0, 0), 0.06, 0.03, "tail")
        lamp(body, (1.5, s * 1.28, 3.25), (1, 0, 0), 0.05, 0.03, "amber")

elif MODEL == "grabpack":
    T = 0.07  # square tube
    W2, Z0, Z1 = 0.78, 0.22, 2.05
    for y in (-W2, W2):
        rbox(body, "arcred", (0, y, (Z0 + Z1) / 2), (T, T, Z1 - Z0), 0.008)
    for y in (-0.06, 0.06):
        rbox(body, "arcred", (0, y, (Z0 + Z1) / 2), (T, T * 0.7, Z1 - Z0), 0.008)
    for z in (Z0, 0.82, 1.38, Z1):
        rbox(body, "arcred", (0, 0, z), (T, 2 * W2 + T, T), 0.008)
    for y in (-0.45, 0.45):
        rbox(body, "arcred", (0.02, y, (Z0 + Z1) / 2), (T * 0.7, T * 0.7, Z1 - Z0 - 0.1), 0.006)
    # clamping hooks on every rung, as on the photo: black housings with spring-steel hooks
    for z in (0.55, 1.1, 1.65):
        for y in (-0.62, -0.28, 0.28, 0.62):
            rbox(body, "plastic", (0.06, y, z), (0.08, 0.1, 0.14), 0.01)
            pts = [V((0.08, y, z + 0.05)) + V((0.14 * math.sin(a), 0, 0.1 * math.cos(a))) for a in np.linspace(0, math.pi * 1.25, 9)]
            sweep(body, "gloss", pts, 0.012, 6)
    # forks underneath
    for y in (-0.62, -0.21, 0.21, 0.62):
        rbox(body, "plastic", (0.02, y, Z0 - 0.06), (0.09, 0.06, 0.16), 0.008)
        loft(body, "gloss", [[(0.06, y - 0.025, Z0 - 0.15), (0.06, y + 0.025, Z0 - 0.15), (0.06, y + 0.025, Z0 - 0.11), (0.06, y - 0.025, Z0 - 0.11)],
                             [(0.95, y - 0.012, Z0 - 0.15), (0.95, y + 0.012, Z0 - 0.15), (0.95, y + 0.012, Z0 - 0.14), (0.95, y - 0.012, Z0 - 0.14)]])
    # mounting posts and hydraulics
    for y in (-0.38, 0.38):
        rbox(body, "gloss", (-0.04, y, Z1 + 0.42), (0.08, 0.08, 0.95), 0.008)
        ram(body, (-0.08, y * 0.6, Z1 - 0.2), (-0.08, y * 0.6, Z1 + 0.6), 0.03)
    decal(body, "logo_dark", (0.04, 0, 0.5), 0.5, (0, 1, 0))

elif MODEL == "forstack":
    L0, L1 = -2.6, 2.4
    hull = [(L1, 0.75, 0.05), (L1 + 0.3, 1.25, 0.08), (L1, 1.75, 0.05), (L0 + 0.6, 2.05, 0.06), (L0, 1.7, 0.05), (L0, 0.8, 0.05)]
    for s in (-1, 1):
        slab(body, "char", hull, s * 1.12 - 0.03, s * 1.12 + 0.03, 0.01)
        slab(body, "char", [(L1, 1.75), (L0 + 0.6, 2.05), (L0 + 0.6, 2.12), (L1, 1.82)], s * 0.9 - 0.25, s * 0.9 + 0.25, 0.01, warp=lambda v, s=s: V((v.x, v.y, v.z - 0.35 * abs(v.y) + 0.3)))
        side_decal(body, "forstack", -0.2, s * 1.155, 1.78, 1.1, s, tilt=0.06)
        side_decal(body, "logo_white", -0.2, s * 1.155, 1.5, 1.3, s, tilt=0.06)
    rbox(body, "char", (-0.1, 0, 0.78), (5.0, 2.24, 0.06), 0.01)
    rbox(body, "char", (-0.1, 0, 1.95), (4.6, 1.3, 0.05), 0.01)
    for x in (-1.6, -0.1, 1.4):
        rbox(body, "iron", (x, 0, 2.0), (0.6, 0.5, 0.05), 0.01)
    sweep(body, "char", [(2.2, -0.45, 0.85), (3.6, -0.08, 0.7), (4.4, 0, 0.62)], 0.08, 10)
    sweep(body, "char", [(2.2, 0.45, 0.85), (3.6, 0.08, 0.7)], 0.08, 10)
    rod(body, "iron", (4.4, 0, 0.62), (4.7, 0, 0.58), 0.05, 14)
    rbox(body, "char", (4.35, 0, 0.36), (0.08, 0.08, 0.55), 0.01)
    wheel_pair("Wheel", 0.58, 0.46, (-0.75, 0.55), 1.42)
    for s in (-1, 1):
        rbox(body, "char", (-0.1, s * 1.42, 1.28), (2.5, 0.5, 0.04), 0.01)
    # mast and fork at the back, with a block of big bales on the deck behind it
    for s in (-1, 1):
        rbox(body, "char", (L0 - 0.1, s * 0.95, 1.9), (0.16, 0.16, 3.2), 0.02)
        ram(body, (L0 + 0.2, s * 0.7, 1.0), (L0 + 0.05, s * 0.85, 3.1), 0.055)
    rbox(body, "char", (L0 - 0.1, 0, 3.45), (0.16, 2.06, 0.14), 0.02)
    for s in (-1, 1):
        rod(body, "plastic", (L0 - 0.1, s * 0.7, 3.5), (L0 - 0.1, s * 0.7, 4.3), 0.02, 8)
    for y in (-0.8, -0.27, 0.27, 0.8):
        rbox(body, "char", (L0 - 0.75, y, 0.62), (1.2, 0.09, 0.06), 0.01)
    kinds = bale_kinds((1.2, 0.8, 0.7))
    block("Load", kinds, (1.2, 0.8, 0.7), (L0 - 0.8, 0, 0.66), 1, 2, 4)
    for s in (-1, 1):
        lamp(body, (L0 - 0.2, s * 1.08, 1.0), (-1, 0, 0), 0.06, 0.03, "tail")
        lamp(body, (L0 + 0.6, s * 1.15, 2.05), (0, s, 0), 0.04, 0.02, "amber")

else:  # a 25 kg bag standing up, printed front and back
    tex = "bag_" + MODEL
    Wd, Hh, T = 0.25, 0.4, 0.085
    nu, nv = 24, 36
    g, vs, fs, uvs = {}, [], [], []

    def thick(a, b):
        ex, ey = max(0.0, 1 - abs(a) ** 6), max(0.0, 1 - abs(b) ** 7)
        return T * (ex * ey) ** 0.4 * (1.0 + 0.22 * max(0.0, -b)) + 0.004

    for s in (-1, 1):
        for i in range(nu + 1):
            for j in range(nv + 1):
                a, b = 2 * i / nu - 1, 2 * j / nv - 1
                w = Wd * (1 - 0.04 * (1 - b * b)) * (1 + 0.04 * max(0.0, -b))
                g[s, i, j] = len(vs)
                vs.append(V((a * w, s * thick(a, b), Hh * (b + 1) + 0.004)))
    # the print reads correctly from both sides: the front looks down -Y, the back down +Y
    for s in (-1, 1):
        for i in range(nu):
            for j in range(nv):
                f = (g[s, i, j], g[s, i + 1, j], g[s, i + 1, j + 1], g[s, i, j + 1])
                u0, u1, v0, v1 = i / nu, (i + 1) / nu, j / nv, (j + 1) / nv
                if s < 0:
                    fs.append(f)
                    uvs.append([(u0, v0), (u1, v0), (u1, v1), (u0, v1)])
                else:
                    fs.append(f[::-1])
                    uvs.append([(1 - u0, v1), (1 - u1, v1), (1 - u1, v0), (1 - u0, v0)])
    body.put(tex, vs, fs, uvs, True)
    ring = [(i, 0) for i in range(nu)] + [(nu, j) for j in range(nv)] + [(i, nv) for i in range(nu, 0, -1)] + [(0, j) for j in range(nv, 0, -1)]
    seam = []
    for k, q in enumerate(ring):
        m = ring[(k + 1) % len(ring)]
        seam.append((g[1, *q], g[1, *m], g[-1, *m], g[-1, *q]))
    body.put("sackw", vs, seam, [[(0, 0), (1, 0), (1, 1), (0, 1)]] * len(seam), True)
    for z in (0.012, 2 * Hh - 0.004):
        rbox(body, "sackw", (0, 0, z), (2 * Wd + 0.02, 0.018, 0.026), 0.004)

TRIS = build([body, *hid], hid)
