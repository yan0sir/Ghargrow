"""Stickers for the Arcusin machines. python textures_arcusin.py <public/media/logo/arcusin.png> <texture folder>"""
import json, sys
from PIL import Image, ImageDraw, ImageFont

logo, OUT = sys.argv[1], sys.argv[2]
F = "C:/Windows/Fonts/"
bold = lambda s: ImageFont.truetype(F + "arialbd.ttf", s)
ital = lambda s: ImageFont.truetype(F + "arialbi.ttf", s)
S = 1024
sheet = Image.new("RGBA", (S, S), (255, 255, 255, 0))
rects, y0 = {}, 4


def place(key, im):
    global y0
    sheet.paste(im, (4, y0), im)
    rects[key] = [4, y0, im.width, im.height]
    y0 += im.height + 6
    assert y0 < S, key


lg = Image.open(logo).convert("RGBA")
lg = lg.crop(lg.getbbox())
lg.thumbnail((700, 200))
a = lg.getchannel("A")
for key, col in (("logo_dark", (52, 56, 60)), ("logo_white", (246, 246, 244))):
    im = Image.new("RGBA", lg.size, col + (0,))
    im.putalpha(a)
    place(key, im)


def words(key, size, parts, font):
    im = Image.new("RGBA", size, (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    x = 6
    for text, col in parts:
        d.text((x, size[1] / 2), text, col, font=font, anchor="lm")
        x += d.textlength(text, font=font)
    place(key, im)


R, D, Wt = (206, 32, 40, 255), (70, 74, 78, 255), (244, 244, 242, 255)
words("autostack", (700, 120), [("AUTO", D), ("STACK", R)], ital(104))
words("xp", (300, 120), [("XP54", R)], ital(96))
words("forstack", (760, 120), [("FOR", R), ("STACK", Wt)], ital(104))
sheet.save(f"{OUT}/arc_decal.png")
json.dump(rects, open(f"{OUT}/arc_decal.json", "w"))
