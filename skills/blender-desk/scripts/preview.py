"""Render a small PNG of a GLB from a 3/4 view with Cycles on the CPU (works headless, no GPU).
Run: blender --background --factory-startup --python-exit-code 1 --python preview.py -- model.glb preview.png"""
import os, sys, bpy, mathutils
src, png = (os.path.abspath(p) for p in sys.argv[sys.argv.index("--") + 1:][:2])   # relative render paths land at the drive root on Windows
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
pts = [o.matrix_world @ mathutils.Vector(c) for o in bpy.context.scene.objects if o.type == "MESH" for c in o.bound_box]
lo = mathutils.Vector([min(p[i] for p in pts) for i in range(3)]); hi = mathutils.Vector([max(p[i] for p in pts) for i in range(3)])
centre, size = (lo + hi) / 2, max((hi - lo).length, 0.01)
cam = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam")); bpy.context.scene.collection.objects.link(cam)
cam.location = centre + mathutils.Vector((1.2, -1.6, 0.9)) * size
cam.rotation_euler = (centre - cam.location).to_track_quat("-Z", "Y").to_euler()
sun = bpy.data.objects.new("Sun", bpy.data.lights.new("Sun", "SUN")); bpy.context.scene.collection.objects.link(sun)
sun.rotation_euler = (0.8, 0.2, 0.6); sun.data.energy = 3
world = bpy.data.worlds.new("W"); world.use_nodes = True; world.node_tree.nodes["Background"].inputs[1].default_value = 0.6
sc = bpy.context.scene; sc.world = world; sc.camera = cam
sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = 16
sc.render.resolution_x = sc.render.resolution_y = 384; sc.render.filepath = png
bpy.ops.render.render(write_still=True)
print("PREVIEW", png)
