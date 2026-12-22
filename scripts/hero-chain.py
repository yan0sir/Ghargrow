# Ghargrow home hero (field chain): one light file with the tractor, mower, rake, small baler and bale stacker.
# Every part that never moves on its own is joined into one mesh per machine, so the scene stays quick to draw.
# blender -b --factory-startup -P scripts/hero-chain.py -- public/models raw.glb
#   then: python scripts/pivot/quantize.py raw.glb public/models/hero-chain.glb
import bpy, sys, os, re

src, out = sys.argv[sys.argv.index("--") + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
# name, file, share of the triangles kept, parts that keep moving, parts left out
SETS = [
    ("Tractor", "axion-low.glb", 0.6, r"^Wheel[FR][NF]$", r"^(Gear[ABC]|Engine)$"),
    ("Disco", "disco.glb", 0.3, r"^$", r"^$"),
    ("Liner", "liner.glb", 0.1, r"^(Rotor[NF]|Steer[NF])$", r"^Gear"),
    ("Markant", "markant.glb", 0.4, r"^(Pickup|Fork|Flywheel|Wheel[NF]|GaugeN|Ram|Conrod|Crank)$", r"^Bale$"),
    ("Autostack", "autostack.glb", 0.3, r"^Wheel[NF]\d$", r"^(Load|Lift)\d+$"),
]
for name, f, ratio, moving, drop in SETS:
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(src, f))
    new = [o for o in bpy.data.objects if o not in before]
    bpy.context.view_layer.update()
    base = lambda o: re.sub(r"\.\d+$", "", o.name)
    def owner(o):
        """the nearest moving part above this object, '' for the fixed body, None if it is left out"""
        own = ""
        p = o
        while p:
            if re.search(drop, base(p)): return None
            if not own and re.search(moving, base(p)): own = base(p)
            p = p.parent
        return own
    groups, pivots = {}, {}
    for o in new:
        if re.search(moving, base(o)): pivots.setdefault(base(o), o.matrix_world.copy())
        if o.type == "MESH":
            w = owner(o)
            if w is not None: groups.setdefault(w, []).append(o)
    root = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(root)
    n = 0
    keep = set()
    for w, obs in groups.items():
        for o in obs:
            o.data = o.data.copy()
            mw = o.matrix_world.copy()
            o.parent = None
            o.matrix_world = mw
        bpy.context.view_layer.update()
        bpy.ops.object.select_all(action="DESELECT")
        for o in obs: o.select_set(True)
        bpy.context.view_layer.objects.active = obs[0]
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        if len(obs) > 1: bpy.ops.object.join()
        o = bpy.context.view_layer.objects.active
        o.name = f"{name}_{w or 'Body'}"
        if name == "Autostack" and not w:  # two small lamps that hang in the air beside the panel's cut corners
            import bmesh
            bm = bmesh.new(); bm.from_mesh(o.data)
            bmesh.ops.delete(bm, geom=[v for v in bm.verts if 1.465 < v.co.x < 1.52 and v.co.z > 3.17], context="VERTS")
            bm.to_mesh(o.data); bm.free()
        m = o.modifiers.new("weld", "WELD"); m.merge_threshold = 0.0015
        m = o.modifiers.new("dec", "DECIMATE"); m.ratio = ratio; m.use_collapse_triangulate = True
        bpy.ops.object.modifier_apply(modifier="weld"); bpy.ops.object.modifier_apply(modifier="dec")
        o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons))
        if w:  # its own origin back at the axle or shaft it turns on
            c = pivots[w].translation.copy()
            o.data.transform(__import__("mathutils").Matrix.Translation(-c))
            o.location = c
        o.parent = root
        keep.add(o); n += len(o.data.polygons)
    for o in new:
        try:
            if o not in keep: bpy.data.objects.remove(o, do_unlink=True)
        except ReferenceError: pass
    bpy.context.view_layer.update()
    bb = [o.matrix_world @ v.co for o in keep for v in o.data.vertices]
    print("MACH", name, n, "tris; x %.2f..%.2f  z(three) %.2f..%.2f  y %.2f..%.2f" % (min(v.x for v in bb), max(v.x for v in bb), -max(v.y for v in bb), -min(v.y for v in bb), min(v.z for v in bb), max(v.z for v in bb)), sorted(o.name for o in keep))
bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", export_apply=True, export_yup=True, export_image_format="WEBP")
print("SIZE", os.path.getsize(out) // 1024, "KB")
