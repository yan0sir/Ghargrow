"""Decal sheet, straw and grain for the CLAAS models. Usage: python textures.py out_folder (reads public/media/logo/claas.png)"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

OUT = sys.argv[1]
HERE = os.path.dirname(os.path.abspath(__file__))
F = "C:/Windows/Fonts/"
W = 1024
sheet = Image.new("RGBA", (W, W), (255, 255, 255, 0))
rects = {}
cur = [4, 4, 0]


def place(key, im):
    if cur[0] + im.width + 4 > W:
        cur[0], cur[1], cur[2] = 4, cur[1] + cur[2] + 6, 0
    sheet.paste(im, (cur[0], cur[1]))
    rects[key] = [cur[0], cur[1], im.width, im.height]
    cur[0] += im.width + 6
    cur[2] = max(cur[2], im.height)
    assert cur[1] + cur[2] < W, key


def tint(mask, col):
    im = Image.new("RGBA", mask.size, (*col, 255))
    im.putalpha(mask)
    return im


# wordmark: the red letters of the logo file, enlarged and re-hardened
logo = Image.open(os.path.join(HERE, "../../public/media/logo/claas.png")).convert("RGBA")
a = np.asarray(logo).astype(float)
red = (a[..., 0] > 150) & (a[..., 1] < 140) & (a[..., 2] < 140) & (a[..., 3] > 100)
xs, ys = np.where(red.any(0))[0], np.where(red.any(1))[0]
m = np.clip((255 - a[..., 1]) / 225, 0, 1) * (a[..., 3] / 255) * (a[..., 0] > 150)
m[:, : xs[0]] = 0
m = Image.fromarray((m * 255).astype(np.uint8)).crop((xs[0] - 1, ys[0] - 1, xs[-1] + 2, ys[-1] + 2))
m = m.resize((480, round(480 * m.height / m.width)), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.6))
m = m.point(lambda v: max(0, min(255, (v - 96) * 4)))
place("claas", tint(m, (214, 24, 28)))
small = m.resize((300, round(300 * m.height / m.width)), Image.LANCZOS)
place("claas_white", tint(small, (236, 238, 236)))


def word(key, lines, size=64):
    """lines: (text, colour, scale)"""
    ims = []
    for t, col, k in lines:
        f = ImageFont.truetype(F + "arialbi.ttf", int(size * k))
        b = f.getbbox(t)
        g = Image.new("L", (b[2] - b[0] + 8, b[3] - b[1] + 8), 0)
        ImageDraw.Draw(g).text((4 - b[0], 4 - b[1]), t, 255, font=f)
        ims.append(tint(g.resize((int(g.width * 1.18), g.height), Image.LANCZOS), col))
    w = max(i.width for i in ims)
    out = Image.new("RGBA", (w, sum(i.height for i in ims) - 6 * (len(ims) - 1)), (*lines[-1][1], 0))
    y = 0
    for i in ims:
        out.paste(i, (w - i.width, y), i)
        y += i.height - 6
    place(key, out)


K, G, WH = (24, 26, 26), (108, 112, 112), (238, 240, 236)
word("axion", [("820", G, 1), ("AXION", K, 0.72)])
word("arion", [("640C", G, 1), ("ARION", K, 0.72)])
word("quadrant", [("5200", WH, 1), ("QUADRANT", K, 0.72)])
word("markant", [("650", WH, 1), ("MARKANT", K, 0.8)])
word("dominator", [("260", WH, 1), ("DOMINATOR", K, 0.72)])
word("liner", [("LINER 2800", K, 0.9)])
word("disco93", [("DISCO 9300", K, 0.9)])
word("disco36", [("DISCO 3600", K, 0.9)])
word("evolution", [("EVOLUTION", (128, 148, 14), 1.35)])
word("c560", [("C 560", G, 0.7)])
word("roof_axion", [("AXION", (150, 154, 154), 0.8)])
word("roof_arion", [("ARION", (150, 154, 154), 0.8)])

# red and white warning board, speed disc, yellow warning label
b = Image.new("RGBA", (140, 140), (244, 244, 240, 255))
d = ImageDraw.Draw(b)
for i in range(-2, 5):
    d.polygon([(i * 70, 0), (i * 70 + 35, 0), (i * 70 + 35 - 140 + 70, 140), (i * 70 - 140 + 70, 140)], fill=(208, 26, 26, 255))
place("hatch", b)
b = Image.new("RGBA", (110, 110), (255, 255, 255, 0))
d = ImageDraw.Draw(b)
d.ellipse((2, 2, 108, 108), fill=(245, 245, 243, 255), outline=(20, 20, 20, 255), width=5)
d.text((55, 56), "40", (20, 20, 20, 255), font=ImageFont.truetype(F + "arialbd.ttf", 58), anchor="mm")
place("forty", b)
b = Image.new("RGBA", (70, 100), (246, 196, 18, 255))
d = ImageDraw.Draw(b)
d.polygon([(35, 10), (62, 54), (8, 54)], outline=(20, 20, 20, 255), width=5)
d.rectangle((33, 24, 37, 40), fill=(20, 20, 20, 255))
for y in (66, 76, 86):
    d.rectangle((10, y, 60, y + 3), fill=(40, 40, 40, 255))
place("warn", b)
sheet.save(f"{OUT}/claas_decal.png")
json.dump(rects, open(f"{OUT}/claas_decal.json", "w"))

# straw: thousands of short strokes, tiling
rng = np.random.default_rng(4)
N = 512
im = Image.new("RGB", (N * 2, N * 2), (150, 116, 56))
d = ImageDraw.Draw(im)
for i in range(16000):
    x, y = rng.random(2) * N
    ang = rng.normal(0, 0.55)
    L = rng.uniform(14, 60)
    k = rng.uniform(0.55, 1.12)
    c = tuple(int(min(255, v * k)) for v in (214, 178, 104))
    dx, dy = np.cos(ang) * L, np.sin(ang) * L
    for ox in (0, N):
        for oy in (0, N):
            d.line((x + ox - N / 2, y + oy - N / 2, x + ox + dx - N / 2, y + oy + dy - N / 2), fill=c, width=int(rng.integers(1, 4)))
im.crop((N // 2, N // 2, N // 2 + N, N // 2 + N)).save(f"{OUT}/straw.png")
print(rects)
