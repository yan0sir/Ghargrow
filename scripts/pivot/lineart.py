"""Line drawings for the product pages. Run inside Blender after a build script with OUT = png path, optionally
SPANS = how many spans to string together and VIEW = (camera, target, lens)."""
import bpy
from mathutils import Vector as V

sc = bpy.data.scenes["WesternCP600"]
bpy.context.window.scene = sc
cam = bpy.data.objects.get("CPCam")
if not cam:
    cam = bpy.data.objects.new("CPCam", bpy.data.cameras.new("CPCam"))
    sc.collection.objects.link(cam)
sc.camera = cam
bpy.context.view_layer.update()
STEP = 37.94  # one span to the next: the pipe of the next span starts in the joint of the last tower
for k in range(1, globals().get("SPANS", 1)):
    for name in ("Span", "Drops", "Tower", "DriveShafts", "GearMotor", "WheelNear", "WheelFar"):
        for o in bpy.data.objects[name].children:
            c = o.copy()
            c.parent = None
            c.matrix_world = o.matrix_world.copy()
            c.location.x += STEP * k
            sc.collection.objects.link(c)
if globals().get("SPANS", 1) > 1:
    for name in ("Sign", "Overhang"):
        bpy.data.objects[name].location.x += STEP * (SPANS - 1)
p, t, lens = globals().get("VIEW", ((57, -19, 4.6), (30.2, 0, 2.3), 43))
p, t = V(p), V(t)
cam.location, cam.data.lens = p, lens
cam.rotation_euler = (t - p).to_track_quat("-Z", "Y").to_euler()
white = bpy.data.materials.get("CP_lineart") or bpy.data.materials.new("CP_lineart")
nt = white.node_tree
nt.nodes.clear()
e, o = nt.nodes.new("ShaderNodeEmission"), nt.nodes.new("ShaderNodeOutputMaterial")
e.inputs[1].default_value = 1.0
nt.links.new(e.outputs[0], o.inputs[0])
vl = sc.view_layers[0]
keep = (vl.material_override, sc.view_settings.view_transform, sc.world, sc.render.use_freestyle)
vl.material_override, sc.view_settings.view_transform, sc.world = white, "Standard", None
sc.render.use_freestyle = True
fs = vl.freestyle_settings
fs.crease_angle = 2.35
ls = fs.linesets[0] if fs.linesets else fs.linesets.new("lines")
ls.select_silhouette = ls.select_crease = ls.select_border = True
if not ls.linestyle:
    ls.linestyle = bpy.data.linestyles.new("cp")
ls.linestyle.thickness, ls.linestyle.color = 1.5, (0.1, 0.1, 0.1)
sc.render.resolution_x, sc.render.resolution_y = 2400, 1640
sc.render.film_transparent = True
sc.render.image_settings.file_format = "PNG"
sc.render.image_settings.color_mode = "RGBA"
sc.render.filepath = globals()["OUT"]
bpy.ops.render.render(write_still=True)
vl.material_override, sc.view_settings.view_transform, sc.world, sc.render.use_freestyle = keep
