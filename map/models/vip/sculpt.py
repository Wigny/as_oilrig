# sculpt.py: turns the neutral base head into the VIP: heavy brow, hooded eyes, cheekbones, folds, square jaw, short beard.
# Everything is a function of position (inches, X front, Y left, Z up), so the dense head and any other mesh get the same change.
import numpy as np, math
def sm(x, lo, hi):
    x = np.clip((x - lo) / (hi - lo), 0, 1); return x * x * (3 - 2 * x)
def g(d, s): return np.exp(-(d / s) ** 2)
def seg(u, v, p, q):
    p, q = np.array(p, float), np.array(q, float); d = q - p; t = np.clip(((u - p[0]) * d[0] + (v - p[1]) * d[1]) / (d @ d), 0, 1); return np.hypot(u - p[0] - d[0] * t, v - p[1] - d[1] * t)
def path(u, v, P): return np.minimum.reduce([seg(u, v, P[i], P[i + 1]) for i in range(len(P) - 1)])

EYE = (1.828, 1.518, 72.75)
# the beard's upper edge by azimuth around (-1.5, 0): sideburn, cheek line, under the mouth corner
def az(P): return np.degrees(np.arctan2(np.abs(P[:, 1]), P[:, 0] + 1.5))
def beard(P):
    # 0..1: how much beard; soft cheek line, bare lips and a bare notch under the lower lip
    X, Y, Z = P.T; aY = np.abs(Y); a = az(P)
    top = np.interp(a, [0, 14, 22, 32, 45, 60, 72, 80, 88], [70.0, 70.0, 70.35, 70.3, 70.2, 70.55, 71.4, 72.9, 73.6])
    jaw = Z - (68.55 - .26 * (X + .3)); b = sm(top - Z, -.25, .55) * sm(jaw, -.55, .45) * sm(-a, -92, -80) * (1 - .55 * sm(Z, 70.9, 73.0))
    must = sm(Z, 70.02, 70.22) * sm(-Z, -71.02, -70.72) * sm(-aY, -1.85, -1.35) * (X > 1.6)
    side = sm(aY, 1.30, 1.55) * sm(-aY, -2.2, -1.8) * sm(Z, 68.9, 69.3) * sm(-Z, -70.9, -70.4) * (X > 1)
    lips = sm(1 - np.hypot(aY / 1.42, (Z - 69.86) / .37), -.10, .12) * (X > 1.5)
    notch = .75 * g(aY, .55) * g(Z - 69.18, .16) * (X > 2)
    return np.clip(np.maximum(np.maximum(b, must), side) * (1 - lips) * (1 - notch), 0, 1)
def shape(P):
    P = P.astype(float).copy(); X, Y, Z = P.T.copy(); aY = np.abs(Y); s = np.sign(Y); D = np.zeros_like(P); f = sm(X, -.3, 1.2)
    def add(w, x=0, y=0, z=0): D[:, 0] += w * x; D[:, 1] += w * y * s; D[:, 2] += w * z
    # brow: heavier, lower and closer over the eyes, knitted at the middle
    add(f * g(aY - 1.35, 1.15) * g(Z - 73.6, .42), .20, 0, -.10)
    add(f * g(aY - .55, .42) * g(Z - 73.45, .34), .10, -.05, -.10)
    add(f * g(aY - 2.45, .5) * g(Z - 73.35, .5), .07, .06, -.06)
    add(f * g(aY, .9) * g(Z - 74.7, .6), -.05)
    # temples in, cheekbones out, cheeks hollow
    add(g(aY - 3.1, .7) * g(Z - 74.1, .8) * sm(X, -1.5, .5), -.02, -.14)
    add(sm(X, -1, 1) * g(aY - 2.55, .75) * g(Z - 71.75, .5), .09, .11)
    add(sm(X, -.8, .8) * g(aY - 2.35, .6) * g(Z - 70.4, .7), -.06, -.07)
    # jaw and chin
    add(g(aY - 2.9, .9) * g(Z - 69.0, .9) * g(X - .2, 1.6), 0, .24, -.06)
    add(sm(X, 1.2, 2.6) * g(aY - .75, .6) * g(Z - 68.45, .55), .14, .16, -.10)
    add(sm(X, 1.8, 2.8) * g(aY, .6) * g(Z - 68.6, .6), .12, 0, -.05)
    # nose: stronger, slightly humped bridge, narrower wings, tip a little lower
    add(f * g(aY, .34) * g(Z - 72.45, .5), .15); add(f * g(aY - .32, .2) * g(Z - 72.2, .6), .05, .02)
    add(f * g(aY, .55) * g(Z - 71.45, .4), .06, 0, -.10); add(f * g(aY - .85, .3) * g(Z - 71.2, .35), 0, -.07)
    # mouth: narrower, corners down, lower lip fuller
    m = f * g(aY - 1.2, .55) * g(Z - 69.85, .4); add(m, 0, -.12, -.01)
    add(f * sm(1.2 - aY, 0, .6) * g(Z - 69.55, .17), .02); add(f * sm(1.2 - aY, 0, .6) * g(Z - 70.14, .13), .035)
    # neck a little thicker
    add(sm(69 - Z, 0, 2) * sm(Z, 63.5, 66) * g(X + 1.2, 2.6), 0, .16)
    P += D
    return P
def creases(P):
    # height along the normal (inches) of folds and wrinkles
    X, Y, Z = P.T; aY = np.abs(Y); f = sm(X, .3, 1.4); h = np.zeros(len(P))
    j = .06 * np.sin(Z * 5 + np.sign(Y)) * .4      # the two sides differ a little
    d = path(aY + j, Z, [(.88, 71.45), (1.22, 71.1), (1.58, 70.5), (1.72, 69.9)]); h += f * (-.042 * g(d, .11) + .028 * g(path(aY + j, Z, [(1.15, 71.55), (1.55, 71.1), (1.9, 70.5)]), .22))
    h += f * -.036 * g(path(aY + .05 * np.sin(Z * 7), Z, [(.24, 73.15), (.30, 73.7), (.36, 74.05)]), .055) + f * .030 * g(aY - .02, .13) * g(Z - 73.6, .35)
    h += f * -.030 * g(path(aY, Z, [(.72, 72.35), (1.05, 71.98), (1.55, 71.85), (2.05, 72.0)]), .07) + f * .022 * g(path(aY, Z, [(.95, 72.2), (1.5, 72.05), (2.0, 72.15)]), .10)
    for a, b in (((2.42, 72.85), (2.85, 73.05)), ((2.42, 72.72), (2.9, 72.68)), ((2.38, 72.6), (2.8, 72.32))): h += sm(X, -.5, .5) * -.022 * g(seg(aY, Z, a, b), .035)
    for z0, k in ((74.25, 1), (74.68, .8), (75.1, .5)): h += f * -.016 * k * g(Z - z0 - .10 * np.cos(Y * 1.25) - .04 * np.sin(Y * 4 + z0), .06) * sm(-aY, -2.2, -1.2)
    h += f * -.05 * g(path(aY, Z, [(1.42, 69.72), (1.55, 69.3)]), .07) - f * .05 * g(aY, .10) * g(Z - 68.45, .35) - .04 * f * g(Z - 69.12, .10) * g(aY, .7)
    return h
def lids(P, E, N):
    # hooded, slightly narrowed eyes: the upper lid comes down over the eyeball, the lower one up a little
    P = P.copy()
    for c in E:
        d = P - c; r = np.linalg.norm(d, axis=1); up = np.exp(-(np.clip(r - .58, 0, 9) / .26) ** 2) * sm(d[:, 2], -.02, .20) * (d[:, 0] > .05); dn = np.exp(-(np.clip(r - .58, 0, 9) / .20) ** 2) * sm(-d[:, 2], .0, .22) * (d[:, 0] > .05)
        lat = d[:, 1] * np.sign(c[1]); P[:, 2] += -.055 * up * (1 + .3 * lat / .6) + .035 * dn
        d = P - c; r = np.linalg.norm(d, axis=1); u = d / r[:, None]; inner = (N * u).sum(1) < 0; act = ((up > .12) | (dn > .12)) & (np.abs(d[:, 1]) < .56) & (r < .80); q = act & inner; P[q] = c + u[q] * np.clip(r[q], .565, .585)[:, None]; q = act & ~inner & (r < .625); P[q] = c + u[q] * .625
    return P
def strands(P, fbm):
    # beard hair relief: clumps that run down and forward along the jaw
    X, Y, Z = P.T; a = np.arctan2(Y, X + 1.5); u = a * 3.4 + .30 * np.sign(Y) * (Z - 69) * sm(np.abs(Y), .4, 1.6); q = np.stack([u, Z * .16, X * .10], 1)
    big = fbm(np.stack([u, Z * .30, X * .15], 1), 2.6, 2); fine = fbm(q, 9, 3); return big, fine
def head(o, E, crop=None):
    me = o.data; n = len(me.vertices); p = np.empty(n * 3, 'f'); me.vertices.foreach_get('co', p); p = p.reshape(-1, 3).astype(float)
    N = np.empty(n * 3, 'f'); me.vertices.foreach_get('normal', N); N = N.reshape(-1, 3).copy(); p = shape(p); p = lids(p, E, N); me.vertices.foreach_set('co', p.astype('f').ravel()); me.update()
    N = np.empty(n * 3, 'f'); me.vertices.foreach_get('normal', N); N = N.reshape(-1, 3); b = beard(p)
    h = creases(p) * (1 - .8 * b) + .10 * b * (1 + .35 * np.sin(np.arctan2(p[:, 1], p[:, 0] + 1.5) * 26 + 2.2 * p[:, 2]) * sm(-p[:, 2], -69.6, -68.2) * .35)
    p += N * h[:, None]; me.vertices.foreach_set('co', p.astype('f').ravel()); me.update()
def eye(o): pass
