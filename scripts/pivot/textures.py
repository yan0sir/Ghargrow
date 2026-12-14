"""Textures for the Western CP600 centre-pivot model. Usage: python scripts/pivot/textures.py <out_dir>"""
import sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

out = sys.argv[1]
os.makedirs(out, exist_ok=True)
rng = np.random.default_rng(7)


def smooth(n, cells):
    """tileable smooth noise 0..1"""
    g = rng.random((cells, cells))
    t = np.arange(n) / n * cells
    i = t.astype(int)
    f = t - i
    f = f * f * (3 - 2 * f)
    j = (i + 1) % cells
    a = g[np.ix_(i, i)] * (1 - f)[None] + g[np.ix_(i, j)] * f[None]
    b = g[np.ix_(j, i)] * (1 - f)[None] + g[np.ix_(j, j)] * f[None]
    return a * (1 - f)[:, None] + b * f[:, None]


def fbm(n, base, octs=4):
    s = sum(smooth(n, base * 2**o) / 2**o for o in range(octs))
    return (s - s.min()) / (s.max() - s.min())


def save(rgb, name):
    Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)).save(f"{out}/{name}.png")


def spangle(n, count):
    """hot-dip galvanising: every zinc crystal is a cell with its own brightness (tileable voronoi)"""
    p = rng.random((count, 2)) * n
    v = rng.random(count)
    yy, xx = np.mgrid[0:n, 0:n]
    best = np.full((n, n), 1e9)
    idx = np.zeros((n, n), int)
    for k in range(count):
        dx = np.abs(xx - p[k, 0])
        dy = np.abs(yy - p[k, 1])
        d = np.minimum(dx, n - dx) ** 2 + np.minimum(dy, n - dy) ** 2
        m = d < best
        best[m] = d[m]
        idx[m] = k
    return v[idx]


N = 512
sp = np.asarray(Image.fromarray((spangle(N, 1500) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.4))) / 255
cloud = fbm(N, 3)
fine = rng.random((N, N))
val = 168 + (sp - 0.5) * 15 + (cloud - 0.5) * 16 + (fine - 0.5) * 8
galv = np.stack([val * 0.975, val * 1.0, val * 1.015], -1)
# faint white-rust bloom, as on real outdoor galvanised steel
bloom = np.clip((fbm(N, 5) - 0.62) * 3, 0, 1)[..., None]
save(galv * (1 - bloom * 0.3) + np.array([205, 208, 205]) * bloom * 0.3, "galv_color")
rough = 0.40 + (sp - 0.5) * 0.07 + (cloud - 0.5) * 0.07 + bloom[..., 0] * 0.1
metal = 0.9 - bloom[..., 0] * 0.15
save(np.stack([np.ones((N, N)) * 255, rough * 255, metal * 255], -1), "galv_orm")

# brushed stainless: long horizontal grain
g = np.repeat(rng.random((N, 1)), N, 1) * 0.7 + smooth(N, 8) * 0.3
save(np.stack([222 + (g - 0.5) * 7] * 3, -1) * np.array([1, 0.995, 0.975]), "steel_color")
save(np.stack([np.ones((N, N)) * 255, (0.24 + (g - 0.5) * 0.06) * 255, np.ones((N, N)) * 250], -1), "steel_orm")

# tyre rubber with dry field soil in the low spots
r = fbm(N, 4)
soil = np.clip((fbm(N, 6, 5) - 0.5) * 2.4, 0, 1)[..., None] * 0.55
base = np.stack([30 + r * 14] * 3, -1) + (fine[..., None] - 0.5) * 8
save(base * (1 - soil) + np.array([118, 98, 72]) * soil, "rubber_color")

# concrete: cloudy, pitted
c = 172 + (fbm(N, 4, 5) - 0.5) * 46 + (fine - 0.5) * 16
c[rng.random((N, N)) > 0.9965] -= 55
save(np.stack([c, c * 0.975, c * 0.925], -1), "concrete_color")

# Western tower sign: white wordmark on the red plate
mark = Image.open("public/media/logo/western.png").convert("RGBA")
W, H = 1024, 320
sign = Image.new("RGB", (W, H), (205, 24, 45))
mw = 800
mh = round(mw * mark.height / mark.width)
a = mark.resize((mw, mh), Image.LANCZOS).split()[3]
sign.paste((250, 250, 248), ((W - mw) // 2, (H - mh) // 2), a)
sign.save(f"{out}/sign.png")

# the real iControl panel face, squared up from our own product photo
photo = Image.open("public/media/img/part-icontrol-panel.webp").convert("RGB")
face = photo.transform((1024, 872), Image.QUAD, (248, 163, 248, 585, 740, 585, 740, 167), Image.BICUBIC)
face.save(f"{out}/panel_face.png")

# iControl Standard face for the close-up model: the line drawing in Western's leaflet, printed on silver-grey paint.
# Optional second argument: the drawing, cut from page 2 of the ICS-ENG-18 PDF at 2048 px wide.
if len(sys.argv) > 2:
    art = Image.open(sys.argv[2]).convert("L")
    art = art.crop((8, 14, 2034, 1396)).resize((2048, 1397), Image.LANCZOS)
    ink = np.asarray(art).astype(float).copy()
    H, W = ink.shape
    s = 2048 / 2026
    ox, oy = 8, 14
    ink[int((404 - oy) * s) : int((520 - oy) * s), int((1112 - ox) * s) : int((1122 - ox) * s)] = 255  # the needle is modelled
    # the darker field under the arc is everything a fill from the top corners cannot reach
    sky = Image.fromarray(np.where(ink < 246, 0, 255).astype(np.uint8))
    for x in (12, W // 2, W - 12):
        ImageDraw.floodfill(sky, (x, 12), 128)
    inside = np.asarray(sky.filter(ImageFilter.MaxFilter(1))) != 128
    paint = np.where(inside[..., None], [186, 189, 190], [214, 216, 216]).astype(float)
    for a, b, c_, e in ((637, 390, 884, 637), (992, 390, 1241, 638), (1366, 496, 1480, 532)):  # dials and the LCD are white
        paint[int((b - oy) * s) : int((e - oy) * s), int((a - ox) * s) : int((c_ - ox) * s)] = [244, 243, 236]
    k = ink[..., None] / 255
    save(paint * k + np.array([24, 25, 26]) * (1 - k), "face_art")

# door plate lettering on stainless
door = Image.open(f"{out}/steel_color.png").resize((1024, 872))
d = ImageDraw.Draw(door)
font = ImageFont.truetype("C:/Windows/Fonts/GOTHIC.TTF" if os.path.exists("C:/Windows/Fonts/GOTHIC.TTF") else "C:/Windows/Fonts/segoeui.ttf", 190)
b = d.textbbox((0, 0), "iControl", font=font)
d.text(((1024 - b[2]) / 2, (872 - b[3]) / 2), "iControl", font=font, fill=(45, 46, 46), stroke_width=1)
door.save(f"{out}/door.png")
print(os.listdir(out))
