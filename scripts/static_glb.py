# Write a low-poly mesh from lowpoly.py as a plain (unrigged) .glb. usage: static_glb.py prefix out.glb
import io, json, struct, sys
import numpy as np
from PIL import Image
pre, out = sys.argv[1], sys.argv[2]
d = np.load(pre + '.npz'); V, U, F = d['V'], d['U'], d['F']; img = Image.open(pre + '.png').convert('RGB')
V = V - (V.min(0) + V.max(0)) / 2
key = np.round(V * 20000).astype(np.int64); _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.reshape(-1)
fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); acc = np.zeros((inv.max() + 1, 3))
for k in range(3): np.add.at(acc, inv[F[:, k]], fn)
Nn = acc[inv]; Nn /= np.linalg.norm(Nn, axis=1, keepdims=True) + 1e-12
blobs, views, accs = [], [], []
def add(arr, target=None, mm=False, typ='VEC3', ct=5126):
    b = arr.tobytes(); off = sum(len(x) for x in blobs); blobs.append(b + b'\0' * ((-len(b)) % 4))
    v = {'buffer': 0, 'byteOffset': off, 'byteLength': len(b)}
    if target: v['target'] = target
    views.append(v); a = {'bufferView': len(views) - 1, 'componentType': ct, 'count': len(arr), 'type': typ}
    if mm: a['min'] = arr.min(0).tolist(); a['max'] = arr.max(0).tolist()
    accs.append(a); return len(accs) - 1
aP = add(V.astype('<f4'), 34962, True); aN = add(Nn.astype('<f4'), 34962); aU = add(U.astype('<f4'), 34962, typ='VEC2')
aI = add(F.reshape(-1).astype('<u4'), 34963, typ='SCALAR', ct=5125)
jb = io.BytesIO(); img.save(jb, 'JPEG', quality=88); jb = jb.getvalue(); off = sum(len(x) for x in blobs)
blobs.append(jb + b'\0' * ((-len(jb)) % 4)); views.append({'buffer': 0, 'byteOffset': off, 'byteLength': len(jb)})
g = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0}],
     'meshes': [{'primitives': [{'attributes': {'POSITION': aP, 'NORMAL': aN, 'TEXCOORD_0': aU}, 'indices': aI, 'material': 0}]}],
     'materials': [{'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': 1}}],
     'textures': [{'source': 0, 'sampler': 0}], 'samplers': [{'magFilter': 9729, 'minFilter': 9729, 'wrapS': 33071, 'wrapT': 33071}],
     'images': [{'bufferView': len(views) - 1, 'mimeType': 'image/jpeg'}], 'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': sum(len(x) for x in blobs)}]}
js = json.dumps(g, separators=(',', ':')).encode(); js += b' ' * ((-len(js)) % 4); bn = b''.join(blobs)
with open(out, 'wb') as f:
    f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(bn))); f.write(struct.pack('<I4s', len(js), b'JSON')); f.write(js); f.write(struct.pack('<I4s', len(bn), b'BIN\0')); f.write(bn)
print(out, 28 + len(js) + len(bn))
