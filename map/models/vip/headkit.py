# headkit.py: carries a CC0 photo skin (MakeHuman community) over to our head by matching landmarks.
import bpy, glob, os
import numpy as np
from mathutils.bvhtree import BVHTree

# --- photo skin
# matching points, ours -> MakeHuman's (inches, both facing +X); y is mirrored
LM = [((3.70, 0, 71.5), (6.62, 0, 71.4)), ((3.17, 0, 70.72), (6.22, 0, 70.8)), ((2.6, .9, 71.14), (5.75, .62, 71.28)), ((2.59, 0, 73.0), (5.94, 0, 73.1)), ((2.76, 0, 73.75), (6.03, 0, 73.9)),
      ((3.6, 0, 69.88), (6.16, 0, 70.18)), ((2.75, 1.38, 69.82), (5.45, .95, 70.18)), ((3.45, 0, 70.24), (6.3, 0, 70.56)), ((3.62, 0, 69.55), (5.95, 0, 69.73)), ((3.5, 0, 68.6), (5.85, 0, 69.0)), ((2.9, 0, 67.95), (5.3, 0, 68.5)),
      ((2.2, .94, 72.62), (5.45, .72, 72.8)), ((1.75, 2.24, 72.83), (4.95, 1.76, 72.9)), ((2.35, 1.55, 73.15), (5.55, 1.27, 73.1)), ((2.35, 1.5, 72.25), (5.5, 1.27, 72.62)), ((2.35, 1.5, 73.5), (5.6, 1.2, 73.67)),
      ((-2.3, 4.0, 72.97), (2.03, 3.3, 73.03)), ((-2.16, 3.95, 71.86), (1.82, 3.3, 72.05)), ((-1.5, 3.6, 70.6), (2.25, 2.95, 71.06)), ((-.3, 2.95, 69.2), (3.2, 2.35, 69.6)),
      ((-2.3, 0, 77.87), (2.03, 0, 77.6)), ((-6.42, 0, 73.7), (-1.53, 0, 74.0)), ((2.31, 0, 75.5), (5.6, 0, 75.4)), ((-1.8, 3.64, 74.5), (2.2, 2.95, 74.5)), ((1.4, 2.6, 74.3), (4.7, 2.2, 74.3)), ((1.6, 2.35, 71.2), (4.85, 1.85, 71.4)),
      ((1.57, 0, 67.6), (2.9, 0, 68.2)), ((1.57, 0, 66.5), (2.76, 0, 67.2)), ((-1.2, 2.8, 67.5), (1.3, 1.87, 68.0)), ((-3.95, 0, 67.0), (-.47, 0, 69.0)), ((-1.2, 3.0, 65.0), (1.3, 2.0, 66.0)), ((-4.6, 0, 65.0), (-.9, 0, 66.8))]
def photo(P, root, skin):
    a = []; b = []
    for q, r in LM:
        a.append(q); b.append(r)
        if q[1]: a.append((q[0], -q[1], q[2])); b.append((r[0], -r[1], r[2]))
    a, b = np.array(a, float), np.array(b, float); n = len(a); K = np.linalg.norm(a[:, None] - a[None], axis=2) + np.eye(n) * .02; Q = np.hstack([a, np.ones((n, 1))])
    M = np.block([[K, Q], [Q.T, np.zeros((4, 4))]]); C = np.linalg.solve(M, np.vstack([b, np.zeros((4, 3))]))
    v = []; vt = []; F = []; U = []; g = ''
    for l in open(root + r'\base.obj'):
        p = l.split()
        if not p: continue
        if p[0] == 'v': x, y, z = map(float, p[1:4]); v.append((z * 3.937, x * 3.937, y * 3.937))
        elif p[0] == 'vt': vt.append((float(p[1]), float(p[2])))
        elif p[0] == 'g': g = p[1]
        elif p[0] == 'f' and g == 'body': q = [tuple(int(k) - 1 for k in x.split('/')[:2]) for x in p[1:]]; [(F.append([q[i][0] for i in t]), U.append([q[i][1] for i in t])) for t in ((0, 1, 2), (0, 2, 3)) if len(q) > t[2]]
    v = np.array(v); vt = np.array(vt); F = np.array(F); U = np.array(U); v[:, 2] += 77.6 - v[F].max((0, 1))[2]
    # only the UV island of the face: the mouth's and the eye sockets' insides are islands of their own, painted red
    par = np.arange(len(vt))
    for _ in range(400):
        m = par[U].min(1); q = par.copy(); [np.minimum.at(q, U[:, i], m) for i in range(3)]; q = q[q]
        if (q == par).all(): break
        par = q
    lab = par[U[:, 0]]; c = v[F].mean(1); fr = (c[:, 0] > 5) & (np.abs(c[:, 1]) < 2) & (c[:, 2] > 73.8) & (c[:, 2] < 75.5); isl = np.bincount(lab[fr]).argmax(); F, U = F[lab == isl], U[lab == isl]
    k = (v[F][:, :, 2].min(1) > 63.5) & (np.abs(v[F][:, :, 1]).max(1) < 6); F, U = F[k], U[k]
    bv = BVHTree.FromPolygons(v.tolist(), F.tolist()); im = bpy.data.images.load(glob.glob(root + '\\x\\skins\\' + skin)[0]); W_, H_ = im.size; px = np.empty(W_ * H_ * 4, 'f'); im.pixels.foreach_get(px); px = px.reshape(H_, W_, 4)[..., :3]
    q_ = 8; px = px.reshape(H_ // q_, q_, W_ // q_, q_, 3).mean((1, 3)); H_ //= q_; W_ //= q_      # soft tones only: its single hairs and pores stretch into scratches
    out = np.zeros((len(P), 3), 'f'); near = bv.find_nearest
    for s in range(0, len(P), 200000):
        p = P[s:s + 200000].astype(float); q = np.zeros((len(p), 3))
        for i in range(n): q += np.linalg.norm(p - a[i], axis=1)[:, None] * C[i]
        q += np.hstack([p, np.ones((len(p), 1))]) @ C[n:]
        h = [near(x) for x in q.tolist()]; f = np.array([x[2] for x in h]); c = np.array([tuple(x[0]) for x in h]); A, B, D = v[F[f, 0]], v[F[f, 1]], v[F[f, 2]]
        e0, e1, e2 = B - A, D - A, c - A; d00, d01, d11, d20, d21 = [(i * j).sum(1) for i, j in ((e0, e0), (e0, e1), (e1, e1), (e2, e0), (e2, e1))]; dn = d00 * d11 - d01 ** 2 + 1e-12; w1 = np.clip((d11 * d20 - d01 * d21) / dn, 0, 1); w2 = np.clip((d00 * d21 - d01 * d20) / dn, 0, 1)
        t = vt[U[f, 0]] * (1 - w1 - w2)[:, None] + vt[U[f, 1]] * w1[:, None] + vt[U[f, 2]] * w2[:, None]
        x = np.clip(t[:, 0] * W_ - .5, 0, W_ - 1.001); y = np.clip(t[:, 1] * H_ - .5, 0, H_ - 1.001); i, j = x.astype(int), y.astype(int); fx, fy = (x - i)[:, None], (y - j)[:, None]
        out[s:s + len(p)] = (px[j, i] * (1 - fx) + px[j, i + 1] * fx) * (1 - fy) + (px[j + 1, i] * (1 - fx) + px[j + 1, i + 1] * fx) * fy
    return out
