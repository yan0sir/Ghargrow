"""Printed labels and wood for the homepage farm set. Usage: python textures_farm.py out_folder"""
import json, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

OUT = sys.argv[1]
F = "C:/Windows/Fonts/"
bold = lambda s: ImageFont.truetype(F + "arialbd.ttf", s)
reg = lambda s: ImageFont.truetype(F + "arial.ttf", s)
S = 1024
sheet = Image.new("RGBA", (S, S), (255, 255, 255, 0))
rects, y0 = {}, 4


def place(key, im):
    global y0
    sheet.paste(im, (4, y0))
    rects[key] = [4, y0, im.width, im.height]
    y0 += im.height + 6
    assert y0 < S, key


def label(key, size, bg, rows, band=None):
    im = Image.new("RGBA", size, bg)
    d = ImageDraw.Draw(im)
    if band:
        d.rectangle(band[0], fill=band[1])
    for text, font, y, col in rows:
        d.text((size[0] / 2, y), text, col, font=font, anchor="mm")
    place(key, im)


G, D, L, W = (67, 120, 14, 255), (16, 41, 26, 255), (198, 243, 92, 255), (255, 255, 255, 255)
label("seed", (760, 330), (241, 238, 230, 255), [("GHARGROW", bold(112), 76, D), ("CERTIFIED SEED", reg(52), 158, G), ("ALFALFA  25 KG", bold(54), 270, W)], ((0, 222, 760, 318), G))
label("npk", (760, 330), (31, 74, 42, 255), [("GHARGROW", bold(112), 76, W), ("NPK 20-20-20", bold(60), 158, L), ("FERTILIZER  50 KG", bold(50), 270, D)], ((0, 222, 760, 318), L))
label("crate", (700, 180), (255, 255, 255, 0), [("GENUINE PARTS", bold(82), 56, (44, 36, 24, 235)), ("GHARGROW", bold(56), 138, (44, 84, 14, 235))])
label("cart", (640, 100), (255, 255, 255, 0), [("GHARGROW", bold(104), 50, (240, 242, 236, 255))])
sheet.save(f"{OUT}/farm_label.png")
json.dump(rects, open(f"{OUT}/farm_label.json", "w"))

# planed softwood, grain along u
rng = np.random.default_rng(2)
N = 512
v = np.linspace(0, 1, N, endpoint=False)[:, None]
u = np.linspace(0, 1, N, endpoint=False)[None, :]
g = np.zeros((N, N))
for k in range(1, 40):
    g += np.sin(2 * np.pi * (k * v + rng.random()) + 0.9 * np.sin(2 * np.pi * (u + rng.random())) * (1 + k / 14)) / k**0.65
g = (g - g.min()) / (g.max() - g.min())
g = g * 0.8 + 0.2 * np.repeat(rng.random((N, 1)), N, 1)
a, b = np.array([150, 110, 66.0]), np.array([206, 168, 116.0])
im = Image.fromarray((a + (b - a) * g[..., None]).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))
im.save(f"{OUT}/wood.png")
im.rotate(90).save(f"{OUT}/woody.png")
