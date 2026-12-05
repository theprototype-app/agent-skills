"""A cluster of pointed hexagonal crystals, base at the origin so it stands on whatever it is placed on.
Run: blender_bg.sh <job> make_crystal.py crystal.glb [--height 0.35] [--color 0.2,0.7,1.0] [--seed 7]"""
import argparse, math, random, sys, bpy, mathutils

ap = argparse.ArgumentParser()
ap.add_argument("out")
ap.add_argument("--height", type=float, default=0.35, help="tallest point in metres")
ap.add_argument("--color", default="0.2,0.7,1.0", help="linear r,g,b")
ap.add_argument("--seed", type=int, default=7)
args = ap.parse_args(sys.argv[sys.argv.index("--") + 1:])
rgb = tuple(float(v) for v in args.color.split(","))
rnd = random.Random(args.seed)

bpy.ops.wm.read_factory_settings(use_empty=True)
mat = bpy.data.materials.new("Crystal")
mat.use_nodes = True
bsdf = mat.node_tree.nodes["Principled BSDF"]
bsdf.inputs["Base Color"].default_value = (*rgb, 1)
bsdf.inputs["Roughness"].default_value = 0.15
bsdf.inputs["Metallic"].default_value = 0.1
bsdf.inputs["Emission Color"].default_value = (*rgb, 1)
bsdf.inputs["Emission Strength"].default_value = 0.35

def shard(name, height, radius, offset, lean, turn):
    ring = [(radius * math.cos(i * math.pi / 3), radius * math.sin(i * math.pi / 3)) for i in range(6)]
    verts = [(x * 0.75, y * 0.75, 0) for x, y in ring] + [(x, y, height * 0.72) for x, y in ring] + [(0, 0, height)]
    faces = [tuple(range(5, -1, -1))]
    faces += [(i, (i + 1) % 6, (i + 1) % 6 + 6, i + 6) for i in range(6)]
    faces += [(i + 6, (i + 1) % 6 + 6, 12) for i in range(6)]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = (offset[0], offset[1], 0)
    obj.rotation_euler = (0, lean, turn)
    return obj

h = args.height
parts = [shard("Shard_Main", h, h * 0.16, (0, 0), 0.0, 0.0)]
for i in range(4):
    a = i * math.pi / 2 + rnd.uniform(-0.3, 0.3)
    parts.append(shard(f"Shard_{i + 1}", h * rnd.uniform(0.38, 0.62), h * rnd.uniform(0.07, 0.1),
                       (math.cos(a) * h * 0.17, math.sin(a) * h * 0.17), rnd.uniform(0.25, 0.45), a))
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
# leaning shards dip below the base: lift everything so the lowest point is exactly 0
bpy.context.view_layer.update()
low = min((o.matrix_world @ v.co).z for o in parts for v in o.data.vertices)
for o in parts:
    o.data.transform(mathutils.Matrix.Translation((0, 0, -low)))
root = bpy.data.objects.new("Crystal", None)
bpy.context.scene.collection.objects.link(root)
for o in parts:
    o.parent = root
bpy.ops.export_scene.gltf(filepath=args.out, export_format="GLB", export_yup=True, export_apply=True,
                          use_selection=False, export_extras=True)
print("EXPORTED", args.out)
