# Turntable render: TT_FILES (glb paths), TT_OUT (path stem), TT_FRAMES, TT_RES, TT_ELEV (deg), TT_STILL (only frame 1)
import bpy, math
from mathutils import Vector as V

sc = bpy.data.scenes.get("TT") or bpy.data.scenes.new("TT")
bpy.context.window.scene = sc
for o in list(sc.objects):
    if len(o.users_scene) > 1:
        sc.collection.objects.unlink(o)
    else:
        bpy.data.objects.remove(o, do_unlink=True)
for c in list(sc.collection.children):
    sc.collection.children.unlink(c)

if globals().get("TT_FROM"):  # use a freshly built scene as it is (its materials render exactly as built)
    new = list(bpy.data.scenes[TT_FROM].collection.all_objects)
    for o in new:
        sc.collection.objects.link(o)
else:
    before = set(bpy.data.objects)
    for f in TT_FILES:
        bpy.ops.import_scene.gltf(filepath=f)
    new = [o for o in bpy.data.objects if o not in before]
    for o in new:
        for c in list(o.users_collection):
            c.objects.unlink(o)
        sc.collection.objects.link(o)
for o in new:
    if o.name.split(".")[0] in globals().get("TT_HIDE", ()):
        for d in [o] + list(o.children_recursive):
            d.hide_render = True
bpy.context.view_layer.update()

# bounds of visible meshes
lo, hi = V((1e9,) * 3), V((-1e9,) * 3)
for o in new:
    if o.type != "MESH" or o.hide_render or any(p.hide_render for p in [o.parent] if p):
        continue
    for c in o.bound_box:
        w = o.matrix_world @ V(c)
        lo, hi = V(map(min, lo, w)), V(map(max, hi, w))
ctr = (lo + hi) / 2
piv = bpy.data.objects.new("TTPivot", None)
sc.collection.objects.link(piv)
piv.location = (ctr.x, ctr.y, lo.z)
bpy.context.view_layer.update()
for o in new:
    if o.parent is None:
        mw = o.matrix_world.copy()
        o.parent = piv
        o.matrix_world = mw
# radius in plan, height
r = max(((V((x, y, 0)) - V((ctr.x, ctr.y, 0))).length for x in (lo.x, hi.x) for y in (lo.y, hi.y)))
h = hi.z - lo.z

# camera
cam = bpy.data.objects.new("TTCam", bpy.data.cameras.new("TTCam"))
sc.collection.objects.link(cam)
sc.camera = cam
cam.data.lens = 50
fov = 2 * math.atan(18 / 50)
e = math.radians(globals().get("TT_ELEV", 16))
rad = max(r, h * 0.9) * globals().get("TT_FIT", 1.0)
d = rad / math.sin(fov / 2) * 1.02
t = V((ctr.x, ctr.y, lo.z + h * 0.42))
cam.location = t + V((0, -math.cos(e), math.sin(e))) * d
cam.rotation_euler = (t - cam.location).to_track_quat("-Z", "Y").to_euler()
cam.data.clip_end = d * 4

# auto-framing (TT_AUTO, default on): every angle of the turn must fit, centred in the frame
if globals().get("TT_AUTO", True):
    from bpy_extras.object_utils import world_to_camera_view as w2c
    sc.render.resolution_x = sc.render.resolution_y = 100
    pts = []
    for o in new:
        if o.type == "MESH" and not o.hide_render:
            pts += [o.matrix_world @ V(c) for c in o.bound_box]
    rel = [p - V((ctr.x, ctr.y, 0)) for p in pts]
    turn = []
    for k in range(36):
        a = 2 * math.pi * k / 36
        ca, sa = math.cos(a), math.sin(a)
        turn += [V((ctr.x + q.x * ca - q.y * sa, ctr.y + q.x * sa + q.y * ca, q.z)) for q in rel]
    fill = globals().get("TT_FILL", 0.86)
    for _ in range(6):
        bpy.context.view_layer.update()
        pr = [w2c(sc, cam, p) for p in turn]
        x0, x1 = min(p.x for p in pr), max(p.x for p in pr)
        y0, y1 = min(p.y for p in pr), max(p.y for p in pr)
        ext = max(x1 - x0, y1 - y0)
        q = cam.matrix_world.to_quaternion()
        right, upv = q @ V((1, 0, 0)), q @ V((0, 1, 0))
        span = 2 * d * math.tan(fov / 2)
        t = t + right * ((x0 + x1) / 2 - 0.5) * span + upv * ((y0 + y1) / 2 - 0.5) * span
        d *= ext / fill
        cam.location = t + V((0, -math.cos(e), math.sin(e))) * d
        cam.rotation_euler = (t - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam.data.clip_end = d * 4

# ground that is white where lit, grey in shadow
bpy.ops.mesh.primitive_plane_add(size=rad * 40, location=(ctr.x, ctr.y, lo.z))
g = bpy.context.active_object
for c in list(g.users_collection):
    c.objects.unlink(g)
sc.collection.objects.link(g)
mat = bpy.data.materials.new("TTGround")
nt = mat.node_tree
nt.nodes.clear()
dif = nt.nodes.new("ShaderNodeBsdfDiffuse")
s2r = nt.nodes.new("ShaderNodeShaderToRGB")
mul = nt.nodes.new("ShaderNodeMath"); mul.operation = "MULTIPLY"; mul.inputs[1].default_value = TT_GAIN if "TT_GAIN" in globals() else 0.55; mul.use_clamp = True
em = nt.nodes.new("ShaderNodeEmission")
out = nt.nodes.new("ShaderNodeOutputMaterial")
nt.links.new(dif.outputs[0], s2r.inputs[0])
bw = nt.nodes.new("ShaderNodeRGBToBW")
nt.links.new(s2r.outputs[0], bw.inputs[0])
nt.links.new(bw.outputs[0], mul.inputs[0])
nt.links.new(mul.outputs[0], em.inputs[0])
nt.links.new(em.outputs[0], out.inputs[0])
g.data.materials.append(mat)

# world: white to the camera, soft grey light for the model
w = bpy.data.worlds.get("TTWorld") or bpy.data.worlds.new("TTWorld")
sc.world = w
wn = w.node_tree
wn.nodes.clear()
lp = wn.nodes.new("ShaderNodeLightPath")
b1 = wn.nodes.new("ShaderNodeBackground"); b1.inputs[0].default_value = (0.85, 0.87, 0.9, 1); b1.inputs[1].default_value = 0.9
b2 = wn.nodes.new("ShaderNodeBackground"); b2.inputs[0].default_value = (1, 1, 1, 1); b2.inputs[1].default_value = 1
mx = wn.nodes.new("ShaderNodeMixShader")
wo = wn.nodes.new("ShaderNodeOutputWorld")
wn.links.new(lp.outputs["Is Camera Ray"], mx.inputs[0])
wn.links.new(b1.outputs[0], mx.inputs[1])
wn.links.new(b2.outputs[0], mx.inputs[2])
wn.links.new(mx.outputs[0], wo.inputs[0])

sun = bpy.data.objects.new("TTSun", bpy.data.lights.new("TTSun", "SUN"))
sc.collection.objects.link(sun)
sun.data.energy = 3.2
sun.data.angle = math.radians(6)
sun.rotation_euler = (math.radians(38), 0, math.radians(-30))

# render
try:
    sc.render.engine = "BLENDER_EEVEE"
except TypeError:
    sc.render.engine = "BLENDER_EEVEE_NEXT"
sc.view_settings.view_transform = "Standard"
sc.view_settings.look = "None"
sc.render.film_transparent = False
sc.render.resolution_x = sc.render.resolution_y = TT_RES
sc.render.resolution_percentage = 100
try:
    sc.eevee.taa_render_samples = 32
    sc.eevee.use_shadows = True
    sc.eevee.fast_gi_method = "GLOBAL_ILLUMINATION"
    sc.eevee.use_fast_gi = True
except Exception:
    pass
N = TT_FRAMES
sc.frame_start, sc.frame_end = 1, N
sc.render.fps = 24
piv.rotation_euler = (0, 0, math.radians(globals().get("TT_START", 0)))
piv.keyframe_insert("rotation_euler", index=2, frame=1)
piv.rotation_euler.z += 2 * math.pi
piv.keyframe_insert("rotation_euler", index=2, frame=N + 1)
for fc in (piv.animation_data.action.fcurves if hasattr(piv.animation_data.action, "fcurves") else []):
    for k in fc.keyframe_points:
        k.interpolation = "LINEAR"
try:
    for k in piv.animation_data.action.layers[0].strips[0].channelbags[0].fcurves[0].keyframe_points:
        k.interpolation = "LINEAR"
except Exception:
    pass

im = sc.render.image_settings
if globals().get("TT_STILL"):
    sc.frame_set(1)
    im.file_format = "PNG"
    sc.render.filepath = TT_OUT + ".png"
    bpy.ops.render.render(write_still=True, scene=sc.name)
else:
    try:
        im.media_type = "VIDEO"
    except Exception:
        pass
    im.file_format = "FFMPEG"
    sc.render.ffmpeg.format = "MPEG4"
    sc.render.ffmpeg.codec = "H264"
    sc.render.ffmpeg.constant_rate_factor = "MEDIUM"
    sc.render.ffmpeg.gopsize = 24
    sc.render.ffmpeg.audio_codec = "NONE"
    sc.render.filepath = TT_OUT + ".mp4"
    bpy.ops.render.render(animation=True, scene=sc.name)
    sc.frame_set(1)
    try:
        im.media_type = "IMAGE"
    except Exception:
        pass
    im.file_format = "PNG"
    sc.render.filepath = TT_OUT + ".png"
    bpy.ops.render.render(write_still=True, scene=sc.name)
