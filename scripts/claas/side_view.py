# The tractor seen square from the side, for the home page's "We Stay in the Field" scene: the body with holes
# where the near wheels go, and each near wheel on its own so the page can turn it.
# blender -b --factory-startup -P scripts/claas/side_view.py -- <out folder>
#   writes right-*.png (facing right, for English) and left-*.png (facing left, for Arabic) and prints the layout
import bpy, sys, math, os
import numpy as np
from mathutils import Vector as V

out = os.path.abspath(sys.argv[sys.argv.index("--") + 1])
here = os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=os.path.join(here, "../../public/models/axion.glb"))
bpy.context.view_layer.update()
meshes = [o for o in sc.objects if o.type == "MESH"]
pts = np.array([list(o.matrix_world @ V(c)) for o in meshes for c in o.bound_box])
lo, hi = pts.min(0), pts.max(0)
W, H = hi[0] - lo[0], hi[2] - lo[2]
cx, cz = (lo[0] + hi[0]) / 2, (lo[2] + hi[2]) / 2
print("BOUNDS", lo.round(3), hi.round(3))


def family(n):
    o = sc.objects[n]
    return [c for c in o.children_recursive if c.type == "MESH"]


world = bpy.data.worlds.new("W"); sc.world = world; world.use_nodes = True
bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
bg.inputs[0].default_value = (1, .98, .95, 1); bg.inputs[1].default_value = .55


def area(loc, size, power, aim):
    l = bpy.data.lights.new("L", "AREA"); l.size = size; l.energy = power
    o = bpy.data.objects.new("L", l); sc.collection.objects.link(o)
    o.location = loc; o.rotation_euler = (V(aim) - V(loc)).to_track_quat("-Z", "Y").to_euler()
    return o


cam = bpy.data.objects.new("C", bpy.data.cameras.new("C")); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = "ORTHO"; cam.data.clip_end = 100
r = sc.render
r.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = 48; sc.cycles.use_denoising = True
sc.cycles.max_bounces = 5
r.film_transparent = True; r.image_settings.file_format = "PNG"; r.image_settings.color_mode = "RGBA"
sc.view_settings.view_transform = "Standard"

for side, s, front, rear in (("right", -1, "WheelFN", "WheelRN"), ("left", 1, "WheelFF", "WheelRF")):
    lights = [
        area((cx - 3, s * 6, 7), 5, 430, (cx, 0, 1.2)),
        area((cx + 4, s * 7, 3), 4, 200, (cx, 0, 1.4)),
        area((cx, -s * 5, 6), 5, 260, (cx, 0, 2)),
    ]
    cam.rotation_euler = (math.pi / 2, 0, 0 if s < 0 else math.pi)
    near = {"front": family(front), "rear": family(rear)}
    # body, with the near wheels cut out of it
    for o in meshes: o.hide_render = False; o.is_holdout = any(o in n for n in near.values())
    cam.location = (cx, s * 20, cz); cam.data.ortho_scale = W
    r.resolution_x, r.resolution_y = 1500, round(1500 * H / W)
    r.filepath = f"{out}/{side}-body.png"; bpy.ops.render.render(write_still=True)
    for name, parts in near.items():
        p = np.array([list(o.matrix_world @ V(c)) for o in parts for c in o.bound_box])
        c = sc.objects[{"front": front, "rear": rear}[name]].matrix_world.translation
        d = max(p[:, 0].max() - c.x, c.x - p[:, 0].min(), p[:, 2].max() - c.z, c.z - p[:, 2].min()) * 2.02
        for o in meshes: o.is_holdout = False; o.hide_render = o not in parts
        cam.location = (c.x, s * 20, c.z); cam.data.ortho_scale = d
        r.resolution_x = r.resolution_y = 640
        r.filepath = f"{out}/{side}-{name}.png"; bpy.ops.render.render(write_still=True)
        u = (c.x - lo[0]) / W if s < 0 else (hi[0] - c.x) / W
        print("LAYOUT", side, name, "left %.3f%% top %.3f%% width %.3f%%" % ((u - d / W / 2) * 100, ((hi[2] - c.z) - d / 2) / H * 100, d / W * 100), "ratio", round(W / H, 4))
    for l in lights: bpy.data.objects.remove(l)
