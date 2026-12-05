"""Example: build a bevelled crate with a named lid pivot and export a self-contained GLB.
Run: blender --background --factory-startup --python-exit-code 1 --python build_prop.py -- out.glb"""
import sys, bpy

out = sys.argv[sys.argv.index("--") + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)          # empty scene, no default cube/camera/light

mat = bpy.data.materials.new("Wood")
mat.use_nodes = True
bsdf = mat.node_tree.nodes["Principled BSDF"]
bsdf.inputs["Base Color"].default_value = (0.55, 0.35, 0.18, 1)
bsdf.inputs["Roughness"].default_value = 0.7

bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0.5))   # Blender is Z-up; the exporter converts to +Y up
body = bpy.context.active_object
body.name = "Crate"
body.data.materials.append(mat)
bev = body.modifiers.new("Bevel", "BEVEL"); bev.width = 0.03; bev.segments = 2

bpy.ops.object.empty_add(location=(0, -0.5, 1.0))            # a named pivot the app keeps as a node
pivot = bpy.context.active_object
pivot.name = "LidHinge"
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 1.03))
lid = bpy.context.active_object
lid.name = "Lid"; lid.scale = (1.02, 1.02, 0.06); lid.data.materials.append(mat)
lid.parent = pivot; lid.matrix_parent_inverse = pivot.matrix_world.inverted()

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)  # no unapplied scale in the file
bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", export_yup=True, export_apply=True,
                          use_selection=False, export_extras=True)
print("EXPORTED", out)
