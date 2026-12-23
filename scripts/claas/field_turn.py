# A slow turn round a product standing in its own surroundings, for the home page's category stage.
# blender -b --factory-startup -P scripts/claas/field_turn.py -- <tractor|pivot|stacker|seeds> <out stem> [still]
#   writes <out>.mp4 (144 frames) and <out>.png (first frame); "still" writes only the picture
import bpy, sys, math, os
import numpy as np
from mathutils import Vector as V

a = sys.argv[sys.argv.index("--") + 1:]
kind, out, still = a[0], os.path.abspath(a[1]), len(a) > 2
here = os.path.dirname(os.path.abspath(__file__))
CFG = {  # model, camera height in degrees, share of the frame filled, first angle
    "tractor": ("axion.glb", 25, 0.80, 42),
    "pivot": ("cp600.glb", 27, 0.95, -32),
    "stacker": ("autostack.glb", 26, 0.84, 42),
    "seeds": ("alfalfa.glb", 27, 0.62, -14),
}
model, elev, fill, start = CFG[kind]
rng = np.random.default_rng(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=os.path.join(here, "../../public/models", model))
bpy.context.view_layer.update()
pts = np.array([list(o.matrix_world @ V(c)) for o in sc.objects if o.type == "MESH" for c in o.bound_box])
lo, hi = pts.min(0), pts.max(0)
print("BOUNDS", kind, lo.round(2), hi.round(2))
print("PARTS", [o.name for o in sc.objects][:60])
cx, cy, z0 = (lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2]
R = float(np.hypot(hi[0] - lo[0], hi[1] - lo[1]) / 2)
U = R / 3.4  # size of things on the ground, 1 for the tractor


def mat(name, rough=1.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Roughness"].default_value = rough
    b.inputs["Specular IOR Level"].default_value = 0.15
    return m, m.node_tree, b


def soup(name, verts, faces, cols, up=True):
    """one mesh from loose faces, with a colour per vertex, lit as if every face looked at the sky"""
    me = bpy.data.meshes.new(name)
    me.from_pydata([], [], [])
    n, k = len(faces), faces.shape[1]
    me.vertices.add(len(verts)); me.vertices.foreach_set("co", verts.astype("f").ravel())
    me.loops.add(n * k); me.loops.foreach_set("vertex_index", faces.astype("i").ravel())
    me.polygons.add(n); me.polygons.foreach_set("loop_start", np.arange(n, dtype="i") * k)
    at = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
    at.data.foreach_set("color", np.c_[cols, np.ones(len(cols))].astype("f").ravel())
    me.update(calc_edges=True)
    m, nt, b = mat(name)
    v = nt.nodes.new("ShaderNodeVertexColor"); v.layer_name = "Col"
    nt.links.new(v.outputs[0], b.inputs["Base Color"])
    if up:
        no = nt.nodes.new("ShaderNodeCombineXYZ"); no.inputs[2].default_value = 1
        nt.links.new(no.outputs[0], b.inputs["Normal"])
    me.materials.append(m)
    o = bpy.data.objects.new(name, me)
    sc.collection.objects.link(o)
    return o


def scatter(n, rad):
    """points thicker near the middle, out to rad"""
    r = rad * rng.random(n) ** 0.72
    t = rng.random(n) * 2 * math.pi
    return cx + r * np.cos(t), cy + r * np.sin(t), r


def leaves(name, x, y, h, length, width, base, tip, flat=0.5, per=7):
    """little plants: pointed leaves leaning out from each spot"""
    n = len(x) * per
    X, Y, H = (np.repeat(q, per) for q in (x, y, h))
    t = rng.random(n) * 2 * math.pi
    spread = rng.random(n) * 0.5 * length
    px, py = X + np.cos(t) * spread, Y + np.sin(t) * spread
    L = length * (0.6 + rng.random(n) * 0.7)
    hz = H * (0.35 + rng.random(n) * 0.65)
    d = np.c_[np.cos(t), np.sin(t)]
    s = np.c_[-np.sin(t), np.cos(t)] * width
    c = np.c_[px, py, z0 + hz]
    tipz = hz + L * (1 - flat) * rng.random(n)
    p0 = np.c_[px, py, z0 + hz * 0.75]
    p1 = np.c_[px + d[:, 0] * L * .5 + s[:, 0], py + d[:, 1] * L * .5 + s[:, 1], z0 + (hz + tipz) / 2]
    p2 = np.c_[px + d[:, 0] * L, py + d[:, 1] * L, z0 + tipz]
    p3 = np.c_[px + d[:, 0] * L * .5 - s[:, 0], py + d[:, 1] * L * .5 - s[:, 1], z0 + (hz + tipz) / 2]
    verts = np.stack([p0, p1, p2, p3], 1).reshape(-1, 3)
    f = np.arange(n * 4).reshape(-1, 4)
    k = rng.random(n)[:, None] * 0.75 + 0.25 * (hz / max(1e-6, h.max()))[:, None]
    col = np.array(base) * (1 - k) + np.array(tip) * k
    return soup(name, verts, f, np.repeat(col, 4, 0))


def straw(name, x, y, length, width, a_, b_, lift, angle=None, wob=6.3):
    """cut stems lying on the ground"""
    n = len(x)
    t = (rng.random(n) - .5) * wob + (0 if angle is None else angle)
    L = length * (0.5 + rng.random(n))
    d = np.c_[np.cos(t), np.sin(t)] * L[:, None] / 2
    s = np.c_[-np.sin(t), np.cos(t)] * width / 2
    zz = z0 + lift * rng.random(n)
    tilt = (rng.random(n) - .5) * length * 0.35
    mk = lambda sx, sy, k: np.c_[x + d[:, 0] * sx + s[:, 0] * sy, y + d[:, 1] * sx + s[:, 1] * sy, np.maximum(z0 + .002, zz + tilt * k)]
    verts = np.stack([mk(-1, -1, -1), mk(1, -1, 1), mk(1, 1, 1), mk(-1, 1, -1)], 1).reshape(-1, 3)
    k = rng.random(n)[:, None]
    return soup(name, verts, np.arange(n * 4).reshape(-1, 4), np.repeat(np.array(a_) * (1 - k) + np.array(b_) * k, 4, 0))


def ground(dark, light, scale, bump=0.3, rows=0.0):
    bpy.ops.mesh.primitive_plane_add(size=R * 400, location=(cx, cy, z0 - 0.004 * U))
    g = bpy.context.active_object
    m, nt, b = mat("Ground")
    N, Lk = nt.nodes, nt.links
    co = N.new("ShaderNodeTexCoord")
    n1 = N.new("ShaderNodeTexNoise"); n1.inputs["Scale"].default_value = scale; n1.inputs["Detail"].default_value = 10; n1.inputs["Roughness"].default_value = .7
    n2 = N.new("ShaderNodeTexNoise"); n2.inputs["Scale"].default_value = scale / 14; n2.inputs["Detail"].default_value = 4
    ad = N.new("ShaderNodeMath"); ad.operation = "MULTIPLY_ADD"; ad.inputs[1].default_value = .55
    rp = N.new("ShaderNodeValToRGB")
    rp.color_ramp.elements[0].position, rp.color_ramp.elements[1].position = .54, .96
    rp.color_ramp.elements[0].color, rp.color_ramp.elements[1].color = (*dark, 1), (*light, 1)
    for q in (n1, n2): Lk.new(co.outputs["Object"], q.inputs["Vector"])
    Lk.new(n2.outputs[0], ad.inputs[0]); Lk.new(n1.outputs[0], ad.inputs[2])
    Lk.new(ad.outputs[0], rp.inputs[0]); Lk.new(rp.outputs[0], b.inputs["Base Color"])
    bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = bump; bp.inputs["Distance"].default_value = .12 * U
    Lk.new(n1.outputs[0], bp.inputs["Height"]); Lk.new(bp.outputs[0], b.inputs["Normal"])
    g.data.materials.append(m)
    return g


GREEN, FRESH = (0.032, 0.080, 0.013), (0.17, 0.30, 0.050)
HAY, PALE = (0.30, 0.24, 0.075), (0.66, 0.54, 0.22)

if kind in ("tractor", "stacker"):
    # a mown strip with cut hay on it, the standing alfalfa on both sides
    half = (hi[1] - lo[1]) / 2 + (1.5 if kind == "tractor" else 2.6)
    ground((0.045, 0.10, 0.018), (0.12, 0.22, 0.045), 2.2)
    n = 90000
    x = cx + (rng.random(n) - .5) * 150
    x[: n * 2 // 3] = cx + (rng.random(n * 2 // 3) - .5) * 44
    y = cy + (rng.random(n) - .5) * 2 * half
    straw("Stubble", x, y, .34, .022, HAY, PALE, .05)
    bpy.ops.mesh.primitive_plane_add(size=1, location=(cx, cy, z0 - .001))
    s = bpy.context.active_object
    s.scale = (900, half * 2 + .3, 1)
    m, nt, b = mat("Cut")
    q = nt.nodes.new("ShaderNodeTexNoise"); q.inputs["Scale"].default_value = 3; q.inputs["Detail"].default_value = 9
    co = nt.nodes.new("ShaderNodeNewGeometry"); nt.links.new(co.outputs["Position"], q.inputs["Vector"])
    rp = nt.nodes.new("ShaderNodeValToRGB"); rp.color_ramp.elements[0].color, rp.color_ramp.elements[1].color = (.20, .16, .055, 1), (.50, .41, .17, 1)
    nt.links.new(q.outputs[0], rp.inputs[0]); nt.links.new(rp.outputs[0], b.inputs["Base Color"])
    s.data.materials.append(m)
    x, y, r = scatter(150000, 62)
    ok = np.abs(y - cy) > half + rng.random(len(y)) * .25
    x, y, r = x[ok], y[ok], r[ok]
    leaves("Alfalfa", x, y, .28 + .26 * rng.random(len(x)), .17, .034, GREEN, FRESH)
    if kind == "stacker":  # bales waiting in line
        from random import Random
        rd = Random(3)
        m, nt, b = mat("Bale")
        q = nt.nodes.new("ShaderNodeTexNoise"); q.inputs["Scale"].default_value = 26; q.inputs["Detail"].default_value = 8
        rp = nt.nodes.new("ShaderNodeValToRGB"); rp.color_ramp.elements[0].position, rp.color_ramp.elements[1].position = .3, .72
        rp.color_ramp.elements[0].color, rp.color_ramp.elements[1].color = (.33, .20, .06, 1), (.76, .53, .23, 1)
        co = nt.nodes.new("ShaderNodeTexCoord"); mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (.25, 1, 1)
        nt.links.new(co.outputs["Object"], mp.inputs[0]); nt.links.new(mp.outputs[0], q.inputs["Vector"])
        nt.links.new(q.outputs[0], rp.inputs[0]); nt.links.new(rp.outputs[0], b.inputs["Base Color"])
        for i in list(range(-7, 0)) + list(range(1, 9)):
            side = 1 if i % 2 else -1
            bpy.ops.mesh.primitive_cube_add(size=1, location=(cx + i * 4.6 + (3 if i > 0 else -3), cy + side * (half - .9), z0 + .19))
            o = bpy.context.active_object
            o.scale, o.rotation_euler.z = (.92, .46, .37), rd.uniform(-.25, .25)
            bv = o.modifiers.new("b", "BEVEL"); bv.width, bv.segments = .04, 2
            o.data.materials.append(m)
elif kind == "pivot":
    # as in the hero: alfalfa behind the pivot, wet soil under it, dry sand still waiting in front
    ground((0.050, 0.095, 0.022), (0.12, 0.21, 0.045), .9)
    def strip(name, y0, y1, A, B, z, sc_):
        bpy.ops.mesh.primitive_plane_add(size=1, location=(cx, (y0 + y1) / 2, z0 + z))
        o = bpy.context.active_object
        o.scale = (R * 300, y1 - y0, 1)
        m, nt, b = mat(name)
        q = nt.nodes.new("ShaderNodeTexNoise"); q.inputs["Scale"].default_value = sc_; q.inputs["Detail"].default_value = 9
        co = nt.nodes.new("ShaderNodeNewGeometry"); nt.links.new(co.outputs["Position"], q.inputs["Vector"])
        rp = nt.nodes.new("ShaderNodeValToRGB"); rp.color_ramp.elements[0].position, rp.color_ramp.elements[1].position = .3, .7
        rp.color_ramp.elements[0].color, rp.color_ramp.elements[1].color = (*A, 1), (*B, 1)
        nt.links.new(q.outputs[0], rp.inputs[0]); nt.links.new(rp.outputs[0], b.inputs["Base Color"])
        o.data.materials.append(m)
    strip("Sand", 2, R * 150, (.52, .40, .22), (.70, .57, .35), .01, 1.1)
    strip("Wet", -6, 2.6, (.085, .046, .022), (.17, .095, .048), .02, 1.4)
    x, y, r = scatter(260000, R * 5)
    gone = np.clip((-y - 1.5) / 7, 0, 1) * np.clip((R * 5 - r) / (R * 1.6), 0, 1)  # thins out toward the pivot and far away
    ok = rng.random(len(y)) < gone
    leaves("Alfalfa", x[ok], y[ok], .25 + .35 * rng.random(ok.sum()), .42, .085, GREEN, FRESH, per=6)
    x, y, r = scatter(9000, R * 4)
    ok = y > 1
    leaves("Young", x[ok], y[ok], np.full(ok.sum(), .12), .26, .06, (.09, .19, .03), (.22, .38, .08), per=4)
    mist = bpy.data.materials.new("Mist"); mist.use_nodes = True
    nt = mist.node_tree; nt.nodes.clear()
    em, tr, mx, o_ = (nt.nodes.new(k) for k in ("ShaderNodeEmission", "ShaderNodeBsdfTransparent", "ShaderNodeMixShader", "ShaderNodeOutputMaterial"))
    em.inputs[0].default_value = (.93, .96, 1, 1); mx.inputs[0].default_value = .13
    nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(em.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], o_.inputs[0])
    mist.surface_render_method = "BLENDED"
    for i in range(14):
        bpy.ops.mesh.primitive_cone_add(vertices=28, radius1=2.1, radius2=.05, depth=1.5, end_fill_type="NOTHING", location=(4 + i * 2.9, 0, z0 + .85))
        o = bpy.context.active_object
        o.data.materials.append(mist); o.visible_shadow = False
else:
    ground((0.055, 0.028, 0.013), (0.20, 0.115, 0.058), 9 / U, bump=.9)
    # clods
    x, y, r = scatter(2600, R * 14)
    x, y = x[r > R * .8], y[r > R * .8]
    co = np.array([(1, 0, 0), (0, 1, 0), (-1, 0, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)], float)
    fc = np.array([(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (1, 0, 5), (2, 1, 5), (3, 2, 5), (0, 3, 5)])

    def lumps(name, x, y, size, squash, A, B, lift):
        n = len(x)
        s = size * (0.55 + rng.random(n) * .9)
        t = rng.random(n) * 6.3
        v = np.repeat(co[None], n, 0) * (0.8 + rng.random((n, 6, 1)) * .4) * s[:, None, None]
        v[..., 0] *= squash
        vx = v[..., 0] * np.cos(t)[:, None] - v[..., 1] * np.sin(t)[:, None]
        vy = v[..., 0] * np.sin(t)[:, None] + v[..., 1] * np.cos(t)[:, None]
        w = np.stack([vx + x[:, None], vy + y[:, None], v[..., 2] * .8 + z0 + lift * s[:, None]], -1)
        k = rng.random(n)[:, None]
        soup(name, w.reshape(-1, 3), (fc[None] + np.arange(n)[:, None, None] * 6).reshape(-1, 3), np.repeat(np.array(A) * (1 - k) + np.array(B) * k, 6, 0), up=False)

    lumps("Clods", x, y, R * .05, 1.2, (.06, .032, .016), (.17, .10, .052), .1)
    # the seed: thrown thick round the bag, thinner further out
    n = 26000
    r = R * (.25 + 6.8 * rng.random(n) ** 2.1)
    t = rng.random(n) * 6.3
    lumps("Seed", cx + r * np.cos(t), cy + r * np.sin(t), R * .021, 1.55, (.42, .25, .055), (.86, .66, .24), .6)
    x, y, r = scatter(900, R * 12)
    ok = r > R * 1.5
    leaves("Sprouts", x[ok], y[ok], np.full(ok.sum(), R * .10), R * .13, R * .032, (.06, .17, .02), (.24, .46, .07), per=5)

# sky light, a warm sun, a little haze far off
w = bpy.data.worlds.new("W"); sc.world = w; w.use_nodes = True
bg = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND")
bg.inputs[0].default_value, bg.inputs[1].default_value = (.72, .84, 1, 1), .75
sun = bpy.data.objects.new("Sun", bpy.data.lights.new("Sun", "SUN"))
sc.collection.objects.link(sun)
sun.data.energy, sun.data.angle, sun.data.color = 4.2, math.radians(1.5), (1, .93, .80)
sun.rotation_euler = (math.radians(46), 0, math.radians(-28))

# the camera goes round; far enough out that the product fits from every side
cam = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam")); sc.collection.objects.link(cam); sc.camera = cam
arm = bpy.data.objects.new("Arm", None); sc.collection.objects.link(arm)
cam.data.lens = 58
e = math.radians(elev)
h = hi[2] - lo[2]
half_fov = math.atan(18 / 58)
d = max(R, h * .75) / math.sin(half_fov) / fill
arm.location = (cx, cy, z0 + h * (.40 if kind != "pivot" else .2))
cam.parent = arm
off = V((0, -math.cos(e), math.sin(e))) * d
cam.location = off
cam.rotation_euler = (-off).to_track_quat("-Z", "Y").to_euler()
cam.data.shift_y = -.045  # room for the names under it
cam.data.clip_start, cam.data.clip_end = d / 60, d * 60
F = 144
sc.frame_start, sc.frame_end, sc.render.fps = 1, F, 24
arm.rotation_euler.z = math.radians(start); arm.keyframe_insert("rotation_euler", index=2, frame=1)
arm.rotation_euler.z -= 2 * math.pi; arm.keyframe_insert("rotation_euler", index=2, frame=F + 1)
for k in arm.animation_data.action.layers[0].strips[0].channelbags[0].fcurves[0].keyframe_points:
    k.interpolation = "LINEAR"

sc.render.engine = "BLENDER_EEVEE"
sc.view_settings.view_transform = "Standard"
sc.render.resolution_x = sc.render.resolution_y = 760
sc.eevee.taa_render_samples = 24
sc.eevee.use_shadows = True
im = sc.render.image_settings
sc.frame_set(1)
im.file_format = "PNG"
sc.render.filepath = out + ".png"
bpy.ops.render.render(write_still=True)
if not still:
    im.media_type = "VIDEO"
    im.file_format = "FFMPEG"
    ff = sc.render.ffmpeg
    ff.format, ff.codec, ff.constant_rate_factor, ff.gopsize, ff.audio_codec = "MPEG4", "H264", "MEDIUM", 48, "NONE"
    sc.render.filepath = out + ".mp4"
    bpy.ops.render.render(animation=True)
