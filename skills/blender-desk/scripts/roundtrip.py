"""GLB -> Blender -> GLB with the usual fixes; names, hierarchy and animations are kept.
Run: blender --background --factory-startup --python-exit-code 1 --python roundtrip.py -- in.glb out.glb [--scale 0.01]
     [--decimate 0.5] [--recalc-normals] [--edit my_edit.py]
--edit runs YOUR reviewed script (it sees `bpy` and `objects`) between import and export."""
import argparse, sys, bpy, mathutils

ap = argparse.ArgumentParser()
ap.add_argument("src"); ap.add_argument("dst")
ap.add_argument("--scale", type=float, default=1.0, help="0.01 when the model came in 100x too big (cm vs m)")
ap.add_argument("--decimate", type=float, default=1.0, help="keep this ratio of faces on every mesh, e.g. 0.5")
ap.add_argument("--recalc-normals", action="store_true")
ap.add_argument("--edit", help="a Python file to run on the imported objects")
args = ap.parse_args(sys.argv[sys.argv.index("--") + 1:])

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=args.src)
objects = list(bpy.context.scene.objects)
roots = [o for o in objects if o.parent is None]
for r in roots:
    r.scale = [s * args.scale for s in r.scale]
for o in objects:
    if o.type != "MESH": continue
    if args.decimate < 1.0:
        o.modifiers.new("Decimate", "DECIMATE").ratio = args.decimate
    if args.recalc_normals:
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.select_all(action="DESELECT"); o.select_set(True)
        bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode="OBJECT")
if args.edit:
    exec(compile(open(args.edit).read(), args.edit, "exec"), {"bpy": bpy, "objects": objects})
skinned = any(m.type == "ARMATURE" for o in objects for m in getattr(o, "modifiers", []))
if not skinned:   # applying transforms on a rig breaks it; leave rigs alone
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
tris = sum(len(o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.loop_triangles) for o in objects if o.type == "MESH")
pts = [o.matrix_world @ mathutils.Vector(c) for o in objects if o.type == "MESH" for c in o.bound_box]
size = [round(max(p[i] for p in pts) - min(p[i] for p in pts), 3) for i in range(3)] if pts else [0, 0, 0]
bpy.ops.export_scene.gltf(filepath=args.dst, export_format="GLB", export_yup=True, export_apply=True,
                          export_animations=True, export_extras=True)
print(f"EXPORTED {args.dst} objects={len(objects)} tris={tris} size_m(x,y,z-up)={size}")
