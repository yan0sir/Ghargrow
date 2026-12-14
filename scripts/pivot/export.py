"""Export the CP600 scene to the website. Run inside Blender after build_pivot.py with OUT = path for the raw .glb;
then shrink it: python scripts/pivot/quantize.py raw.glb public/models/cp600.glb"""
import bpy

sc = bpy.data.scenes["WesternCP600"]
bpy.context.window.scene = sc
bpy.ops.object.select_all(action="DESELECT")
for o in sc.collection.all_objects:
    if o.type in ("MESH", "EMPTY"):
        o.select_set(True)
bpy.ops.export_scene.gltf(
    filepath=globals()["OUT"], export_format="GLB", use_selection=True, export_apply=True, export_yup=True,
    export_animations=False, export_image_format="WEBP", export_image_quality=82,
    use_active_scene=True,
)
