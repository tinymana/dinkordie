# Reduce a heavy textured .glb to a low-poly mesh, keeping its texture mapping.
# usage: lowpoly.py in.glb out_prefix target_faces tex_size
import io, json, struct, sys
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree
import fast_simplification
Image.MAX_IMAGE_PIXELS = None
CT = {5120: 'i1', 5121: 'u1', 5122: 'i2', 5123: 'u2', 5125: 'u4', 5126: 'f4'}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}

def read_glb(path):
    d = open(path, 'rb').read()
    jl = struct.unpack_from('<I', d, 12)[0]
    j = json.loads(d[20:20 + jl]); b = memoryview(d)[20 + jl + 8:]
    def acc(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]
        off = v.get('byteOffset', 0) + a.get('byteOffset', 0); n = NC[a['type']]
        dt = np.dtype('<' + CT[a['componentType']]); stride = v.get('byteStride', 0)
        if stride and stride != dt.itemsize * n:
            raw = np.frombuffer(b, np.uint8, stride * a['count'], off).reshape(a['count'], stride)[:, :dt.itemsize * n]
            return np.ascontiguousarray(raw).view(dt).reshape(a['count'], n)
        return np.frombuffer(b, dt, a['count'] * n, off).reshape(a['count'], n)
    P, UV, F = [], [], []; base = 0
    for m in j['meshes']:
        for p in m['primitives']:
            pos = acc(p['attributes']['POSITION']).astype(np.float64); uv = acc(p['attributes']['TEXCOORD_0']).astype(np.float64)
            idx = acc(p['indices']).reshape(-1, 3).astype(np.int64) if 'indices' in p else np.arange(len(pos)).reshape(-1, 3)
            P.append(pos); UV.append(uv); F.append(idx + base); base += len(pos)
    mat = j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']
    v = j['bufferViews'][j['images'][j['textures'][mat]['source']]['bufferView']]
    img = Image.open(io.BytesIO(bytes(b[v.get('byteOffset', 0): v.get('byteOffset', 0) + v['byteLength']]))).convert('RGB')
    return np.vstack(P), np.vstack(UV), np.vstack(F), img

def lowpoly(path, target, ts):
    P, UV, F, img = read_glb(path)
    # Weld duplicate positions so the surface is closed across texture seams.
    key = np.round(P * 20000).astype(np.int64)
    _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    Pw = P[first]; Fw = inv.reshape(-1)[F]
    Fw = Fw[(Fw[:, 0] != Fw[:, 1]) & (Fw[:, 1] != Fw[:, 2]) & (Fw[:, 0] != Fw[:, 2])]
    ratio = 1 - target / len(Fw)
    V2, F2 = fast_simplification.simplify(Pw.astype(np.float32), Fw.astype(np.int32), target_reduction=ratio, agg=6)
    V2 = V2.astype(np.float64); F2 = F2.astype(np.int64)
    # The source atlas is cut into many tiny charts, so its mapping cannot survive
    # simplification. Bake a new texture instead: every triangle gets its own
    # half-cell in a grid atlas, and each texel takes the colour of the nearest
    # point on the original surface.
    src = np.asarray(img.resize((2048, 2048), Image.LANCZOS))
    px = np.clip((UV % 1.0) * 2048, 0, 2047).astype(int)
    vcol = src[px[:, 1], px[:, 0]].astype(np.float32)
    tree = cKDTree(P)
    nF = len(F2); cells = (nF + 1) // 2
    grid = int(np.ceil(np.sqrt(cells))); c = ts // grid; m = 1.5
    yy, xx = np.mgrid[0:c, 0:c] + 0.5
    def bary(tri):
        (x0, y0), (x1, y1), (x2, y2) = tri
        det = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2)
        w0 = ((y1 - y2) * (xx - x2) + (x2 - x1) * (yy - y2)) / det
        w1 = ((y2 - y0) * (xx - x2) + (x0 - x2) * (yy - y2)) / det
        w = np.clip(np.stack([w0, w1, 1 - w0 - w1], -1), 0, None)
        return w / w.sum(-1, keepdims=True)
    triA = [(m, m), (c - 2.5 * m, m), (m, c - 2.5 * m)]
    triB = [(c - m, c - m), (2.5 * m, c - m), (c - m, 2.5 * m)]
    inA = (xx + yy) < c
    W = np.where(inA[..., None], bary(triA), bary(triB))  # (c, c, 3)
    atlas = np.zeros((grid * c, grid * c, 3), np.uint8)
    fidx = np.full((cells, 2), -1); fidx.reshape(-1)[:nF] = np.arange(nF)
    fa = np.where(fidx[:, 0] >= 0, fidx[:, 0], 0); fb = np.where(fidx[:, 1] >= 0, fidx[:, 1], fa)
    TA = V2[F2[fa]]; TB = V2[F2[fb]]  # (cells, 3, 3)
    pts = np.where(inA[None, ..., None], np.einsum('yxk,nkd->nyxd', W, TA), np.einsum('yxk,nkd->nyxd', W, TB))
    _, nn = tree.query(pts.reshape(-1, 3), workers=-1)
    cols = vcol[nn].reshape(cells, c, c, 3).astype(np.uint8)
    for k in range(cells):
        gy, gx = divmod(k, grid)
        atlas[gy * c:(gy + 1) * c, gx * c:(gx + 1) * c] = cols[k]
    V = V2[F2.reshape(-1)]; Fo = np.arange(nF * 3).reshape(-1, 3)
    U = np.zeros((nF * 3, 2))
    for f in range(nF):
        k, slot = divmod(f, 2); gy, gx = divmod(k, grid)
        U[f * 3:f * 3 + 3] = (np.array(triA if slot == 0 else triB) + [gx * c, gy * c]) / (grid * c)
    return V, U, Fo, Image.fromarray(atlas)

def normals(V, F):
    n = np.zeros_like(V); fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    key = np.round(V * 20000).astype(np.int64); _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.reshape(-1)
    acc = np.zeros((inv.max() + 1, 3))
    for k in range(3): np.add.at(acc, inv[F[:, k]], fn)
    n = acc[inv]; return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)

def preview(V, U, F, img, out, view='front', size=500):
    tex = np.asarray(img); TS = tex.shape[0]
    Vv = V.copy()
    if view == 'side': Vv = Vv[:, [2, 1, 0]] * [1, 1, -1]
    if view == 'back': Vv = Vv * [-1, 1, -1]
    mn, mx = V.min(0), V.max(0); s = (size - 20) / max(mx[1] - mn[1], mx[0] - mn[0])
    c = Vv[F].mean(1); order = np.argsort(c[:, 2])
    uvc = U[F].mean(1); px = np.clip((uvc * TS).astype(int), 0, TS - 1)
    col = tex[px[:, 1], px[:, 0]]
    fn = np.cross(Vv[F[:, 1]] - Vv[F[:, 0]], Vv[F[:, 2]] - Vv[F[:, 0]]); fn /= np.linalg.norm(fn, axis=1, keepdims=True) + 1e-12
    sh = 0.55 + 0.45 * np.clip(fn[:, 2], 0, 1)
    from PIL import ImageDraw
    im = Image.new('RGB', (size, size), (40, 20, 70)); d = ImageDraw.Draw(im)
    cx = (Vv[:, 0].min() + Vv[:, 0].max()) / 2
    for f in order:
        if fn[f, 2] <= 0: continue
        pts = [(size / 2 + (Vv[i, 0] - cx) * s, size - 10 - (Vv[i, 1] - mn[1]) * s) for i in F[f]]
        d.polygon(pts, fill=tuple(int(x) for x in col[f] * sh[f]))
    im.save(out)

if __name__ == '__main__':
    src, out, target, ts = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
    V, U, F, img = lowpoly(src, target, ts)
    V[:, 1] -= V[:, 1].min()
    print(out, 'verts', len(V), 'faces', len(F), 'size', np.round(V.max(0) - V.min(0), 2))
    np.savez(out + '.npz', V=V, U=U, F=F)
    img.save(out + '.png')
    for v in ('front', 'side', 'back'): preview(V, U, F, img, f'{out}_{v}.png', v)
