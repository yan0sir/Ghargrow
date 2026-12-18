# Ghargrow home hero: light copies of the Liner rake and the Quadrant baler for the hay field.
import bpy, sys, os
src, out = sys.argv[sys.argv.index("--") + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
for name, f, ratio in (("Liner", "liner.glb", 0.03), ("Quadrant", "quadrant.glb", 0.035)):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(src, f))
    new = [o for o in bpy.data.objects if o not in before]
    root = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(root)
    for o in new:
        o.name = f"{name}_{o.name}"
        if o.parent is None:
            o.parent = root
        if o.type == "MESH":
            o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons))
            w = o.modifiers.new("weld", "WELD")
            w.merge_threshold = 0.003
            m = o.modifiers.new("dec", "DECIMATE")
            m.ratio = ratio
            m.use_collapse_triangulate = True
    tris = 0
    dg = bpy.context.evaluated_depsgraph_get()
    for o in new:
        if o.type == "MESH":
            tris += len(o.evaluated_get(dg).data.loop_triangles) if hasattr(o.evaluated_get(dg).data, "loop_triangles") else 0
    print("MACH", name, len(new), "objects")
# the decals are too small to read from the hero's distance: plain paint only
for m in bpy.data.materials:
    if m.node_tree:
        for n in list(m.node_tree.nodes):
            if n.type == "TEX_IMAGE":
                m.node_tree.nodes.remove(n)
bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", export_apply=True, export_yup=True)
print("SIZE", os.path.getsize(out) // 1024, "KB")
