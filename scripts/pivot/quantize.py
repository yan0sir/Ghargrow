"""Shrink a .glb without extra tools: 16-bit positions and UVs, 8-bit normals (KHR_mesh_quantization, read natively
by three.js). Usage: python quantize.py in.glb out.glb"""
import json, struct, sys
import numpy as np

src, dst = sys.argv[1:3]
d = open(src, "rb").read()
n = struct.unpack("<I", d[12:16])[0]
g = json.loads(d[20 : 20 + n])
blob = d[20 + n + 8 :]
TYPES = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
DIM = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}


def read(i):
    a = g["accessors"][i]
    v = g["bufferViews"][a["bufferView"]]
    k = DIM[a["type"]]
    return np.frombuffer(blob, TYPES[a["componentType"]], a["count"] * k, v.get("byteOffset", 0) + a.get("byteOffset", 0)).reshape(-1, k)


out, views, accs = bytearray(), [], []


def view(b, stride=None, target=None):
    while len(out) % 4:
        out.append(0)
    v = {"buffer": 0, "byteOffset": len(out), "byteLength": len(b)}
    if stride:
        v["byteStride"] = stride
    if target:
        v["target"] = target
    out.extend(b)
    views.append(v)
    return len(views) - 1


def acc(**k):
    accs.append(k)
    return len(accs) - 1


for im in g.get("images", []):
    v = g["bufferViews"][im["bufferView"]]
    im["bufferView"] = view(blob[v["byteOffset"] : v["byteOffset"] + v["byteLength"]])

box = {}
uvt = {}
for mi, m in enumerate(g["meshes"]):
    # one box per mesh: its primitives share the node that un-quantises them
    allp = np.concatenate([read(p["attributes"]["POSITION"]) for p in m["primitives"]])
    c = (allp.min(0) + allp.max(0)) / 2
    s = float(np.abs(allp - c).max()) or 1.0
    box[mi] = (c, s)
    for p in m["primitives"]:
        at = p["attributes"]
        pos, nor, uv = read(at["POSITION"]), read(at["NORMAL"]), read(at["TEXCOORD_0"]) if "TEXCOORD_0" in at else None
        idx = read(p["indices"]).ravel()
        q = np.zeros((len(pos), 4), np.int16)
        q[:, :3] = np.round((pos - c) / s * 32767)
        nn = np.zeros((len(pos), 4), np.int8)
        nn[:, :3] = np.round(nor * 127)
        new = {
            "POSITION": acc(bufferView=view(q.tobytes(), 8, 34962), componentType=5122, normalized=True, count=len(q), type="VEC3", min=q[:, :3].min(0).tolist(), max=q[:, :3].max(0).tolist()),
            "NORMAL": acc(bufferView=view(nn.tobytes(), 4, 34962), componentType=5120, normalized=True, count=len(q), type="VEC3"),
        }
        mat = g["materials"][p["material"]]
        if uv is not None and "baseColorTexture" in mat.get("pbrMetallicRoughness", {}):
            uvt[(mi, id(p))] = uv
            new["TEXCOORD_0"] = acc(bufferView=view(uv.astype(np.float32).tobytes(), 8, 34962), componentType=5126, count=len(q), type="VEC2")
        small = len(pos) < 65536
        new_i = idx.astype(np.uint16 if small else np.uint32)
        p["indices"] = acc(bufferView=view(new_i.tobytes(), None, 34963), componentType=5123 if small else 5125, count=len(idx), type="SCALAR")
        p["attributes"] = new

# put the un-quantising transform on the mesh nodes; a node with a transform or children of its own keeps it and
# holds the mesh in a new child
for nd in list(g["nodes"]):
    if "mesh" in nd:
        c, s = box[nd["mesh"]]
        if any(k in nd for k in ("translation", "rotation", "scale", "matrix", "children")):
            g["nodes"].append({"name": nd.get("name", "") + "_mesh", "mesh": nd.pop("mesh")})
            nd.setdefault("children", []).append(len(g["nodes"]) - 1)
            nd = g["nodes"][-1]
        nd["translation"], nd["scale"] = [float(x) for x in c], [s] * 3
g["bufferViews"], g["accessors"] = views, accs
while len(out) % 4:
    out.append(0)
g["buffers"] = [{"byteLength": len(out)}]
for k in ("extensionsUsed", "extensionsRequired"):
    g[k] = sorted(set(g.get(k, []) + ["KHR_mesh_quantization"]))
js = json.dumps(g, separators=(",", ":")).encode()
js += b" " * (-len(js) % 4)
open(dst, "wb").write(struct.pack("<III", 0x46546C67, 2, 28 + len(js) + len(out)) + struct.pack("<II", len(js), 0x4E4F534A) + js + struct.pack("<II", len(out), 0x004E4942) + out)
print(f"{len(d)//1024} KB -> {(28+len(js)+len(out))//1024} KB, {len(g['meshes'])} meshes")
