# The tractor's drive from the services scene into the home page's planner: it sets off side-on (matching side_view.py
# exactly, so the page can swap one for the other), turns to face the reader, then heads off the other way.
# A second drive follows on from there (frames 64 to 110): out of the planner, past the reader again and back the first
# way, to stand above the branches beside the map.
# blender -b --factory-startup -P scripts/claas/turn_view.py -- <out folder> <right|left> [first:end:step]
#   writes <side>-000.png ...; the picture is PAD_W x PAD_H times the side view's box, on the same centre
import bpy, sys, math, os
import numpy as np
from mathutils import Vector as V, Matrix as M

args = sys.argv[sys.argv.index("--") + 1:]
out, side = os.path.abspath(args[0]), args[1]
LEG, TOTAL = 64, 111
which = range(TOTAL)[slice(*(int(x) if x else None for x in args[2].split(":")))] if len(args) > 2 else range(TOTAL)
PAD_W, PAD_H, PX = 1.16, 1.3, 1000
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

world = bpy.data.worlds.new("W"); sc.world = world; world.use_nodes = True
bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
bg.inputs[0].default_value = (1, .98, .95, 1); bg.inputs[1].default_value = .55

# camera and lights go round the tractor together, which is the same as the tractor turning on the spot
s = -1 if side == "right" else 1
rig = bpy.data.objects.new("Rig", None); sc.collection.objects.link(rig); rig.location = (cx, 0, cz)
bpy.context.view_layer.update()


def hold(o):
    o.parent = rig; o.matrix_parent_inverse = rig.matrix_world.inverted()


def area(loc, size, power, aim):
    l = bpy.data.lights.new("L", "AREA"); l.size = size; l.energy = power
    o = bpy.data.objects.new("L", l); sc.collection.objects.link(o)
    o.location = loc; o.rotation_euler = (V(aim) - V(loc)).to_track_quat("-Z", "Y").to_euler(); hold(o)


area((cx - 3, s * 6, 7), 5, 430, (cx, 0, 1.2))
area((cx + 4, s * 7, 3), 4, 200, (cx, 0, 1.4))
area((cx, -s * 5, 6), 5, 260, (cx, 0, 2))
cam = bpy.data.objects.new("C", bpy.data.cameras.new("C")); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = "ORTHO"; cam.data.clip_end = 100; cam.data.ortho_scale = W * PAD_W; hold(cam)

r = sc.render
prefs = bpy.context.preferences.addons["cycles"].preferences
r.engine = "CYCLES"; sc.cycles.samples = 32; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 5
try:
    prefs.compute_device_type = "OPTIX"; prefs.get_devices()
    for d in prefs.devices: d.use = d.type == "OPTIX"
    sc.cycles.device = "GPU"
except Exception as e: print("CPU", e)
r.use_persistent_data = True
r.film_transparent = True; r.image_settings.file_format = "PNG"; r.image_settings.color_mode = "RGBA"
sc.view_settings.view_transform = "Standard"
r.resolution_x, r.resolution_y = PX, round(PX * H * PAD_H / (W * PAD_W))
print("RATIO", W / H, r.resolution_y)

wheels = {n: (sc.objects[n], sc.objects[n].matrix_world.copy()) for n in ("WheelFN", "WheelFF", "WheelRN", "WheelRF")}
# share of the way: degrees turned, front wheels' steer
YAW = ([0, .14, .5, .64, .88, 1], [0, 7, 84, 104, 146, 150])
STEER = ([0, .12, .3, .7, .92, 1], [0, 16, 20, 17, 5, 0])
YAW2 = ([0, .1, .38, .72, 1], [150, 142, 88, 40, 30])
STEER2 = ([0, .1, .3, .6, .9, 1], [0, -14, -20, -16, -4, 0])
fine = np.linspace(0, 1, 401)


def curve(k, u):  # the keys, rounded off
    v = np.interp(fine, *k); v[1:-1] = [np.interp(np.clip(x + np.linspace(-1, 1, 21) * min(.09, x, 1 - x), 0, 1), *k).mean() for x in fine[1:-1]]
    return float(np.interp(u, fine, v))


for i in which:
    back = i >= LEG
    u = (i - LEG + 1) / (TOTAL - LEG) if back else i / (LEG - 1)
    rig.rotation_euler.z = math.radians(curve(YAW2 if back else YAW, u)) * (1 if s < 0 else -1)
    pitch = math.radians(11) * (lambda t: t * t * (3 - 2 * t))(1 if back else min(1, u / .6))
    d = 20
    cam.location = (cx, s * d * math.cos(pitch), cz + d * math.sin(pitch))
    cam.rotation_euler = (math.pi / 2 - pitch, 0, 0 if s < 0 else math.pi)
    for n, (o, m0) in wheels.items():
        c = M.Translation(m0.translation); turn = M.Identity(4)
        if n[5] == "F": turn = M.Rotation(math.radians(curve(STEER2 if back else STEER, u)) * s, 4, "Z")
        roll = M.Rotation(math.radians(i * (8.5 if n[5] == "R" else 11)), 4, "Y")
        o.matrix_world = c @ turn @ roll @ c.inverted() @ m0
    r.filepath = f"{out}/{side}-{i:03d}.png"; bpy.ops.render.render(write_still=True)
