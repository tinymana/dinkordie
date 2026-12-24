# Fit a simple humanoid skeleton to a low-poly character (from lowpoly.py),
# compute skin weights, and write a rigged .glb.
# usage: rig.py prefix out.glb
import io, json, struct, sys
import numpy as np
from PIL import Image, ImageDraw

pre, out = sys.argv[1], sys.argv[2]
d = np.load(pre + '.npz'); V, U, F = d['V'], d['U'], d['F']
img = Image.open(pre + '.png').convert('RGB')
H = V[:, 1].max()
V[:, 0] -= (V[:, 0].min() + V[:, 0].max()) / 2
ss = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))

def slab(y0, y1, side=0, xmax=9):
    m = (V[:, 1] >= y0 * H) & (V[:, 1] <= y1 * H) & (np.abs(V[:, 0]) < xmax)
    if side: m &= V[:, 0] * side > 0.01
    return V[m]

# --- Landmarks ---------------------------------------------------------------
J = {}
_core = slab(0.5, 0.85, 0, 0.1)
zc = float(np.median(_core[:, 2]))
zmid = lambda y: zc
for name, y in [('Hips', 0.53), ('Spine', 0.60), ('Chest', 0.69), ('Head', 0.855), ('HeadTop', 1.0)]:
    J[name] = np.array([0, y * H, zmid(min(y, 0.97))])
chest = slab(0.66, 0.70, 0, 0.30)
shx = np.abs(chest[:, 0]).max() * 0.92
for side, S in ((1, 'Left'), (-1, 'Right')):
    tipv = V[V[:, 0] * side > 0.93 * np.abs(V[:, 0]).max()]
    tip = tipv.mean(0)
    sh = np.array([side * shx, 0.815 * H, J['Chest'][2]])
    ax = tip - sh; L = np.linalg.norm(ax); ax /= L
    def on_arm(f):
        t = (V - sh) @ ax
        m = (np.abs(t - f * L) < 0.03) & (V[:, 0] * side > shx * 0.9)
        return V[m].mean(0) if m.sum() > 3 else sh + ax * f * L
    J[S + 'Arm'] = sh; J[S + 'ForeArm'] = on_arm(0.44); J[S + 'Hand'] = on_arm(0.80); J[S + 'HandTip'] = tip
    ank = slab(0.05, 0.09, side).mean(0); knee = slab(0.26, 0.30, side).mean(0)
    foot = slab(0.0, 0.04, side)
    J[S + 'UpLeg'] = np.array([ank[0] * 0.62, 0.515 * H, J['Hips'][2]])
    J[S + 'Leg'] = knee; J[S + 'Foot'] = ank
    J[S + 'Toe'] = np.array([foot[:, 0].mean(), 0.02 * H, foot[:, 2].max() - 0.03])

BONES = [('Hips', None, 'Spine'), ('Spine', 'Hips', 'Chest'), ('Chest', 'Spine', 'Head'), ('Head', 'Chest', 'HeadTop')]
for S in ('Left', 'Right'):
    BONES += [(S + 'Arm', 'Chest', S + 'ForeArm'), (S + 'ForeArm', S + 'Arm', S + 'Hand'), (S + 'Hand', S + 'ForeArm', S + 'HandTip'),
              (S + 'UpLeg', 'Hips', S + 'Leg'), (S + 'Leg', S + 'UpLeg', S + 'Foot'), (S + 'Foot', S + 'Leg', S + 'Toe')]
names = [b[0] for b in BONES]; bi = {n: i for i, n in enumerate(names)}

# --- Skin weights ------------------------------------------------------------
N = len(V); W = np.zeros((N, len(BONES)))
y = V[:, 1] / H
# Torso column, blended by height.
t1 = ss(0.565, 0.625, y); t2 = ss(0.66, 0.73, y); t3 = ss(0.835, 0.875, y)
W[:, bi['Hips']] = 1 - t1; W[:, bi['Spine']] = t1 * (1 - t2); W[:, bi['Chest']] = t2 * (1 - t3); W[:, bi['Head']] = t3
JW = 0.05  # half-width of the blend around a joint, metres
def chain(points, bones, member):
    """Blend along a limb: points are joint positions, bones the bone per segment."""
    Wc = np.zeros((N, len(BONES)))
    segs = [np.linalg.norm(points[k + 1] - points[k]) for k in range(len(bones))]
    # Distance along the chain, taken from the nearest segment.
    best = np.full(N, 1e9); s_along = np.zeros(N)
    acc = 0
    for k in range(len(bones)):
        a, b = points[k], points[k + 1]; ab = b - a
        t = np.clip((V - a) @ ab / (ab @ ab), -0.3 if k == 0 else 0, 1.3 if k == len(bones) - 1 else 1)
        dist = np.linalg.norm(V - (a + np.outer(np.clip(t, 0, 1), ab)), axis=1)
        upd = dist < best; best[upd] = dist[upd]; s_along[upd] = acc + t[upd] * segs[k]
        acc += segs[k]
    w = np.ones(N); acc = 0
    for k, bn in enumerate(bones):
        lo = ss(acc - JW, acc + JW, s_along) if k > 0 else np.ones(N)
        acc += segs[k]
        hi = 1 - ss(acc - JW, acc + JW, s_along) if k < len(bones) - 1 else np.ones(N)
        Wc[:, bi[bn]] = lo * hi
    return Wc, best, s_along
for side, S in ((1, 'Left'), (-1, 'Right')):
    # Legs: everything below the hip line on this side, blended into the hips above it.
    pts = [J[S + 'UpLeg'], J[S + 'Leg'], J[S + 'Foot'], J[S + 'Toe']]
    Wc, _, _ = chain(pts, [S + 'UpLeg', S + 'Leg', S + 'Foot'], None)
    leg = (1 - ss(0.455, 0.545, y)) * ss(-0.035, 0.035, V[:, 0] * side)
    W = W * (1 - leg[:, None]) + Wc * leg[:, None]
for side, S in ((1, 'Left'), (-1, 'Right')):
    pts = [J[S + 'Arm'], J[S + 'ForeArm'], J[S + 'Hand'], J[S + 'HandTip']]
    Wc, dist, s_along = chain(pts, [S + 'Arm', S + 'ForeArm', S + 'Hand'], None)
    ax = pts[1] - pts[0]; ax /= np.linalg.norm(ax)
    t = (V - pts[0]) @ ax
    arm = ss(-0.03, 0.09, t) * (1 - ss(0.075, 0.13, dist)) * (V[:, 0] * side > 0)
    W = W * (1 - arm[:, None]) + Wc * arm[:, None]
W /= W.sum(1, keepdims=True)
top = np.argsort(-W, axis=1)[:, :4]
JN = top.astype(np.uint8); WT = np.take_along_axis(W, top, 1); WT /= WT.sum(1, keepdims=True)

# --- Normals (smooth across faces that share a position) ----------------------
key = np.round(V * 20000).astype(np.int64); _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.reshape(-1)
fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); acc = np.zeros((inv.max() + 1, 3))
for k in range(3): np.add.at(acc, inv[F[:, k]], fn)
Nn = acc[inv]; Nn /= np.linalg.norm(Nn, axis=1, keepdims=True) + 1e-12

# --- Debug picture: skeleton over the mesh ------------------------------------
def dbg(view):
    S_ = 620; im = Image.new('RGB', (S_, S_), (40, 20, 70)); dr = ImageDraw.Draw(im); s = (S_ - 30) / H
    P2 = lambda p: (S_ / 2 + (p[0] if view == 'front' else p[2] * 2.2) * s, S_ - 15 - p[1] * s)
    dom = top[:, 0]; pal = [(255, 80, 80), (80, 255, 80), (80, 120, 255), (255, 220, 60), (255, 90, 220), (80, 240, 240), (255, 150, 60), (170, 120, 255)]
    for p, b in zip(V[::3], dom[::3]): x, yy = P2(p); dr.point((x, yy), fill=pal[b % 8])
    for n, par, child in BONES: dr.line([P2(J[n]), P2(J[child])], fill=(255, 255, 255), width=2)
    return im
sheet = Image.new('RGB', (1240, 620)); sheet.paste(dbg('front'), (0, 0)); sheet.paste(dbg('side'), (620, 0)); sheet.save(pre + '_rig.png')

# --- Write GLB ----------------------------------------------------------------
blobs = []; views = []; accs = []
def add(arr, target=None, mm=False, typ='VEC3', ct=5126):
    b = arr.tobytes(); off = sum(len(x) for x in blobs); pad = (-len(b)) % 4
    blobs.append(b + b'\0' * pad); v = {'buffer': 0, 'byteOffset': off, 'byteLength': len(b)}
    if target: v['target'] = target
    views.append(v); a = {'bufferView': len(views) - 1, 'componentType': ct, 'count': len(arr), 'type': typ}
    if mm: a['min'] = arr.min(0).tolist(); a['max'] = arr.max(0).tolist()
    accs.append(a); return len(accs) - 1
aP = add(V.astype('<f4'), 34962, True); aN = add(Nn.astype('<f4'), 34962); aU = add(U.astype('<f4'), 34962, typ='VEC2')
aJ = add(JN, 34962, typ='VEC4', ct=5121); aW = add(WT.astype('<f4'), 34962, typ='VEC4')
aI = add(F.reshape(-1).astype('<u4'), 34963, typ='SCALAR', ct=5125)
ibm = np.tile(np.eye(4, dtype='<f4'), (len(BONES), 1, 1))
for i, (n, par, ch) in enumerate(BONES): ibm[i, 3, :3] = -J[n]  # column-major: translation in the last row
aB = add(ibm.reshape(-1, 16), typ='MAT4')
jb = io.BytesIO(); img.save(jb, 'JPEG', quality=88); jb = jb.getvalue(); off = sum(len(x) for x in blobs)
blobs.append(jb + b'\0' * ((-len(jb)) % 4)); views.append({'buffer': 0, 'byteOffset': off, 'byteLength': len(jb)})
nodes = []
for n, par, ch in BONES:
    t = J[n] - (J[par] if par else 0)
    nodes.append({'name': n, 'translation': [float(x) for x in t], 'children': [bi[c[0]] for c in BONES if c[1] == n]})
for nd in nodes:
    if not nd['children']: del nd['children']
nodes.append({'name': 'Body', 'mesh': 0, 'skin': 0})
g = {'asset': {'version': '2.0', 'generator': 'dinkordie rig.py'}, 'scene': 0, 'scenes': [{'nodes': [0, len(BONES)]}], 'nodes': nodes,
     'meshes': [{'primitives': [{'attributes': {'POSITION': aP, 'NORMAL': aN, 'TEXCOORD_0': aU, 'JOINTS_0': aJ, 'WEIGHTS_0': aW}, 'indices': aI, 'material': 0}]}],
     'skins': [{'joints': list(range(len(BONES))), 'inverseBindMatrices': aB, 'skeleton': 0}],
     'materials': [{'name': 'Baked', 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': 1}}],
     'textures': [{'source': 0, 'sampler': 0}], 'samplers': [{'magFilter': 9729, 'minFilter': 9729, 'wrapS': 33071, 'wrapT': 33071}],
     'images': [{'bufferView': len(views) - 1, 'mimeType': 'image/jpeg'}], 'accessors': accs, 'bufferViews': views,
     'buffers': [{'byteLength': sum(len(x) for x in blobs)}]}
js = json.dumps(g, separators=(',', ':')).encode(); js += b' ' * ((-len(js)) % 4); bn = b''.join(blobs)
with open(out, 'wb') as f:
    f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(bn))); f.write(struct.pack('<I4s', len(js), b'JSON')); f.write(js)
    f.write(struct.pack('<I4s', len(bn), b'BIN\0')); f.write(bn)
print(out, 28 + len(js) + len(bn), 'bytes; joints:', {k: np.round(v, 2).tolist() for k, v in J.items() if 'Left' in k or k in ('Hips', 'Head')})
