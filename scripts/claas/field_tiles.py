# The ground of the category stage (field_turn.py) seen from straight above, as two pictures that repeat without seams:
# standing alfalfa and cut hay. The home page planner lays them under its 3D machines (PlanStage.tsx).
# blender -b --factory-startup -P scripts/claas/field_tiles.py -- <out folder>
import bpy, sys, math, os
import numpy as np

out = os.path.abspath(sys.argv[sys.argv.index("--") + 1])
T = 7.0  # metres each picture covers
rng = np.random.default_rng(7)
GREEN, FRESH = (0.032, 0.080, 0.013), (0.17, 0.30, 0.050)
HAY, PALE = (0.30, 0.24, 0.075), (0.66, 0.54, 0.22)


def soup(verts, cols):
    n = len(verts) // 4
    me = bpy.data.meshes.new("M")
    me.vertices.add(n * 4); me.vertices.foreach_set("co", verts.astype("f").ravel())
    me.loops.add(n * 4); me.loops.foreach_set("vertex_index", np.arange(n * 4, dtype="i"))
    me.polygons.add(n); me.polygons.foreach_set("loop_start", np.arange(n, dtype="i") * 4)
    at = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
    at.data.foreach_set("color", np.c_[np.repeat(cols, 4, 0), np.ones(n * 4)].astype("f").ravel())
    me.update(calc_edges=True)
    m = bpy.data.materials.new("M"); m.use_nodes = True; nt = m.node_tree
    b = next(q for q in nt.nodes if q.type == "BSDF_PRINCIPLED")
    b.inputs["Roughness"].default_value = 1; b.inputs["Specular IOR Level"].default_value = .15
    v = nt.nodes.new("ShaderNodeVertexColor"); v.layer_name = "Col"; nt.links.new(v.outputs[0], b.inputs["Base Color"])
    no = nt.nodes.new("ShaderNodeCombineXYZ"); no.inputs[2].default_value = 1; nt.links.new(no.outputs[0], b.inputs["Normal"])
    me.materials.append(m)
    for i in (-1, 0, 1):  # neighbours, so what crosses an edge comes back in on the other side
        for j in (-1, 0, 1):
            o = bpy.data.objects.new("M", me); o.location = (i * T, j * T, 0); bpy.context.scene.collection.objects.link(o)


def alfalfa(n=60000):
    x, y = (rng.random((2, n)) - .5) * T
    h = np.full(n, .4); t = rng.random(n) * 6.3; L = .17 * (.6 + rng.random(n) * .7); w = .034
    z = .54 * (.2 + .8 * rng.random(n)); tz = z + L * .5 * rng.random(n)
    d, s = np.c_[np.cos(t), np.sin(t)] * L[:, None], np.c_[-np.sin(t), np.cos(t)] * w
    p = lambda a, b, c: np.c_[x + d[:, 0] * a + s[:, 0] * b, y + d[:, 1] * a + s[:, 1] * b, c]
    k = (rng.random(n) * .75 + .25 * z / .54)[:, None]
    soup(np.stack([p(0, 0, z), p(.5, 1, (z + tz) / 2), p(1, 0, tz), p(.5, -1, (z + tz) / 2)], 1).reshape(-1, 3), np.array(GREEN) * (1 - k) + np.array(FRESH) * k)
    return (.045, .10, .018)


def hay(n=26000):
    x, y = (rng.random((2, n)) - .5) * T
    t = (rng.random(n) - .5) * 6.3; L = .34 * (.5 + rng.random(n)) / 2
    z = .05 * rng.random(n) + .004; ti = (rng.random(n) - .5) * .1
    d, s = np.c_[np.cos(t), np.sin(t)] * L[:, None], np.c_[-np.sin(t), np.cos(t)] * .011
    p = lambda a, b: np.c_[x + d[:, 0] * a + s[:, 0] * b, y + d[:, 1] * a + s[:, 1] * b, np.maximum(.002, z + ti * a)]
    k = rng.random(n)[:, None]
    soup(np.stack([p(-1, -1), p(1, -1), p(1, 1), p(-1, 1)], 1).reshape(-1, 3), np.array(HAY) * (1 - k) + np.array(PALE) * k)
    return (.33, .27, .10)


for name, make in (("alfalfa", alfalfa), ("hay", hay)):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    base = make()
    bpy.ops.mesh.primitive_plane_add(size=T * 4)
    m = bpy.data.materials.new("G"); m.use_nodes = True
    b = next(q for q in m.node_tree.nodes if q.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = (*base, 1); b.inputs["Roughness"].default_value = 1
    bpy.context.active_object.data.materials.append(m)
    w = bpy.data.worlds.new("W"); sc.world = w; w.use_nodes = True
    bg = next(q for q in w.node_tree.nodes if q.type == "BACKGROUND")
    bg.inputs[0].default_value, bg.inputs[1].default_value = (.72, .84, 1, 1), .75
    sun = bpy.data.objects.new("S", bpy.data.lights.new("S", "SUN")); sc.collection.objects.link(sun)
    sun.data.energy, sun.data.angle, sun.data.color = 4.2, math.radians(1.5), (1, .93, .80)
    sun.rotation_euler = (math.radians(46), 0, math.radians(-28))
    cam = bpy.data.objects.new("C", bpy.data.cameras.new("C")); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.type = "ORTHO"; cam.data.ortho_scale = T; cam.location.z = 10
    sc.render.engine = "BLENDER_EEVEE"; sc.eevee.taa_render_samples = 48; sc.eevee.use_shadows = True
    sc.view_settings.view_transform = "Standard"
    sc.render.resolution_x = sc.render.resolution_y = 1024
    sc.render.filepath = f"{out}/{name}.png"; bpy.ops.render.render(write_still=True)
