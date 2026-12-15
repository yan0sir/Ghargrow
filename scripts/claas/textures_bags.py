"""Bag faces for the seed and fertilizer models, straightened out of the product photos.
python textures_bags.py <public/media/img> <texture folder>"""
import sys
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

src, out = sys.argv[1], sys.argv[2]
# corners in the photo: top-left, bottom-left, bottom-right, top-right
BAGS = {
    "bag_alfalfa": ("og-p-alfalfa.webp", [(560, 197), (748, 850), (1060, 690), (873, 106)]),
    "bag_sulphur": ("og-p-sulphur.webp", [(497, 232), (680, 862), (1108, 770), (978, 132)]),
}
for name, (f, q) in BAGS.items():
    im = Image.open(f"{src}/{f}").convert("RGB")
    flat = im.transform((640, 1024), Image.QUAD, [c for p in q for c in p], Image.BICUBIC)
    flat = ImageEnhance.Brightness(flat).enhance(1.06)
    # fade the outer edge into plain bag white, so no ground from the photo shows at the seams
    m = Image.new("L", flat.size, 0)
    ImageDraw.Draw(m).rectangle((26, 26, flat.width - 27, flat.height - 27), fill=255)
    m = m.filter(ImageFilter.GaussianBlur(12))
    flat = Image.composite(flat, Image.new("RGB", flat.size, (236, 236, 230)), m)
    flat.save(f"{out}/{name}.png")
