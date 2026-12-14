"""Line drawing of the CP600 for the product page. Run inside Blender after build_pivot.py with OUT = png path."""
import bpy
from mathutils import Vector as V

sc = bpy.data.scenes["WesternCP600"]
bpy.context.window.scene = sc
cam = bpy.data.objects.get("CPCam")
if not cam:
    cam = bpy.data.objects.new("CPCam", bpy.data.cameras.new("CPCam"))
    sc.collection.objects.link(cam)
sc.camera = cam
p, t = V((57, -19, 4.6)), V((30.2, 0, 2.3))
cam.location, cam.data.lens = p, 43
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
