# 2D line illustration of the pivot in the homepage gallery photo (traced over public/media/gallery/10.webp, 1238x800)
import sys, math
from PIL import Image, ImageDraw
out = sys.argv[1]
K = 4  # draw at 4x the photo, saved at 2x
W, H = 1238, 800
im = Image.new("RGBA", (W * K, H * K), (0, 0, 0, 0))
d = ImageDraw.Draw(im)
INK = (74, 84, 94, 255)
ROD = (128, 138, 148, 255)
PIPE = (212, 218, 224, 255)
DARK = (52, 58, 64, 255)

def P(x, y): return (x * K, y * K)
def line(a, b, w, c): d.line([P(*a), P(*b)], fill=c, width=max(1, round(w * K)))
def dot(a, r, c): x, y = P(*a); d.ellipse([x - r * K, y - r * K, x + r * K, y + r * K], fill=c)

pipe = [(0, 48), (20, 59), (98, 96), (227, 160), (449, 268), (800, 443), (890, 497), (1130, 602)]
def size(x):  # tyre radius along the arm (perspective)
    pts = [(0, 3.6), (98, 5), (449, 9.5), (890, 13), (1130, 14.5)]
    for (x0, a), (x1, b) in zip(pts, pts[1:]):
        if x <= x1: return a + (b - a) * (x - x0) / (x1 - x0)
    return pts[-1][1]
def on_pipe(x):
    for (x0, y0), (x1, y1) in zip(pipe, pipe[1:]):
        if x <= x1: return y0 + (y1 - y0) * (x - x0) / (x1 - x0)
    return pipe[-1][1]

towers = [((20, 59), (10, 85), (39, 83)), ((98, 96), (85, 129), (122, 126)), ((449, 268), (422, 330), (480, 315)), ((890, 497), (850, 593), (922, 553))]
spans = [(20, 98), (98, 227), (227, 449), (449, 890)]

# drops (behind everything): hanging hoses every few metres
for a, b in spans + [(890, 1125)]:
    n = max(3, round((b - a) / (size((a + b) / 2) * 2.6)))
    for i in range(1, n):
        x = a + (b - a) * i / n
        y = on_pipe(x); L = size(x) * 4.6
        line((x, y), (x - L * 0.06, y + L), 0.4 + size(x) * 0.05, DARK)
        dot((x - L * 0.06, y + L), 0.35 + size(x) * 0.05, DARK)

# trusses: a sagging lower chord between towers, posts and braces
for a, b in spans:
    ya, yb = on_pipe(a), on_pipe(b)
    def chord(t):
        x = a + (b - a) * t
        return (x, on_pipe(x) + size(x) * 1.35 * math.sin(math.pi * t))
    prev = chord(0)
    for k in range(1, 41):
        c = chord(k / 40); line(prev, c, 0.3 + size(c[0]) * 0.05, ROD); prev = c
    m = max(3, round((b - a) / (size((a + b) / 2) * 3.4)))
    for i in range(1, m):
        t = i / m; c = chord(t); top = (c[0], on_pipe(c[0]))
        line(top, c, 0.4 + size(c[0]) * 0.07, ROD)
        t2 = (i + 0.5) / m; x2 = a + (b - a) * t2
        line(c, (x2, on_pipe(x2)), 0.3 + size(c[0]) * 0.05, ROD)

# overhang stay cable and sign frame
line((917, 457), (1128, 600), 0.7, ROD)
line((890, 497), (877, 473), 0.9, ROD); line((877, 473), (917, 457), 0.9, ROD); line((917, 457), (897, 492), 0.9, ROD)
d.ellipse([*P(889, 467), *P(902, 477)], fill=(206, 54, 44, 255), outline=(255, 255, 255, 255), width=K)

# centre: pad, legs, motor
pad = [(197, 200), (233, 193), (268, 203), (232, 211)]
d.polygon([P(*p) for p in pad], fill=(226, 221, 212, 255), outline=INK, width=K)
for f in [(208, 199), (221, 207), (258, 203), (244, 195)]: line((227, 161), f, 0.9, ROD)
line((214, 186), (250, 190), 0.6, ROD); line((221, 175), (244, 178), 0.6, ROD)
d.rectangle([*P(224, 186), *P(233, 199)], fill=DARK)

# the pipe: white with an ink edge
for w, c in [(6.2, INK), (4.4, PIPE)]:
    for (a, b) in zip(pipe, pipe[1:]):
        wa = w * (0.45 + size(a[0]) / 14.5 * 0.55)
        line(a, b, wa, c)
for (x, y) in pipe[1:-1]: dot((x, y), size(x) * 0.13, INK)
dot((227, 158), 2.2, (238, 240, 242, 255)); d.ellipse([*P(224.8, 155.8), *P(229.2, 160.2)], outline=INK, width=K)
# end gun
line((1130, 602), (1149, 594), 1.2, INK)

# towers: A-frame legs, axle, gearbox, tyres
for top, w1, w2 in towers:
    r = size(top[0])
    line(top, w1, 0.5 + r * 0.06, INK); line(top, w2, 0.5 + r * 0.06, INK)
    mid = ((top[0] * 0.35 + w1[0] * 0.65), (top[1] * 0.35 + w1[1] * 0.65)); mid2 = ((top[0] * 0.35 + w2[0] * 0.65), (top[1] * 0.35 + w2[1] * 0.65))
    line(mid, mid2, 0.4 + r * 0.04, INK)
    line(w1, w2, 0.6 + r * 0.08, INK)
    g = ((w1[0] + w2[0]) / 2, (w1[1] + w2[1]) / 2 - r * 0.1)
    d.ellipse([*P(g[0] - r * 0.35, g[1] - r * 0.28), *P(g[0] + r * 0.35, g[1] + r * 0.28)], fill=(240, 232, 206, 255), outline=INK, width=K)
    for wc in (w1, w2):
        x, y = wc
        d.ellipse([*P(x - r * 0.55, y - r), *P(x + r * 0.55, y + r)], fill=DARK)
        d.ellipse([*P(x - r * 0.25, y - r * 0.5), *P(x + r * 0.25, y + r * 0.5)], fill=(200, 204, 208, 255))

im.resize((W * 2, H * 2), Image.LANCZOS).save(out)
