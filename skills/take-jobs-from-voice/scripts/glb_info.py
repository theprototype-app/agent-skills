"""Print a GLB's node tree, meshes, materials, animations and any external URIs (there must be none). Pure stdlib.
Run: python3 glb_info.py model.glb"""
import json, struct, sys
data = open(sys.argv[1], "rb").read()
magic, version, length = struct.unpack_from("<4sII", data, 0)
assert magic == b"glTF", "not a GLB"
clen, ctype = struct.unpack_from("<I4s", data, 12)
gltf = json.loads(data[20:20 + clen])
nodes = gltf.get("nodes", [])
def walk(i, depth=0):
    n = nodes[i]
    print("  " * depth + f"- {n.get('name', i)}" + (" (mesh)" if "mesh" in n else "") +
          (f" scale={n['scale']}" if "scale" in n else ""))
    for c in n.get("children", []): walk(c, depth + 1)
for s in gltf.get("scenes", []):
    for r in s.get("nodes", []): walk(r)
uris = [x.get("uri") for k in ("buffers", "images") for x in gltf.get(k, []) if x.get("uri")]
print(f"bytes={len(data)} meshes={len(gltf.get('meshes', []))} materials={[m.get('name') for m in gltf.get('materials', [])]}"
      f" animations={[a.get('name') for a in gltf.get('animations', [])]} external_uris={uris or 'none'}")
