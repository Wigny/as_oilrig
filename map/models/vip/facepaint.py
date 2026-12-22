# facepaint.py: colour, roughness, relief and skin-scatter of the sculpted head. P: texel positions, P0: the same points before sculpting.
import numpy as np, math
import headkit, sculpt
from sculpt import sm, g, path
def rgb(*c): return np.array(c, 'f') / 255
def mix(a, b, t): t = np.asarray(t, 'f')[:, None]; return a * (1 - t) + b * t
def paint(P, P0, ao, dent, eyes, hairline, fbm, MH, log):
    X, Y, Z = P.T; aY = np.abs(Y); n = len(P); front = sm(X, .2, 1.6); med = fbm(P + 9, .9); fine = fbm(P + 31, 6, 2); mott = fbm(P + 12, 2.6, 3)
    # skin: the photo, warmed to CS2's palette, a little contrast back in
    s = headkit.photo(P0, MH, r'jartur69_middle*\*.png'); m = s[(X > 1.5) & (Z > 71) & (Z < 75)].mean(0); side = sm(sculpt.az(P), 42, 62); s = mix(s, np.tile(m, (n, 1)), .75 * side); s = s * (rgb(178, 126, 101) / m); l = s.mean(1, keepdims=True); s = np.clip(l + (s - l) * 1.05, 0, 1)
    s *= (1 + .05 * med + .045 * mott + .02 * fine)[:, None]
    # blood under the skin: nose, cheekbones, ears; cooler and darker round the eyes and jaw
    warm = .9 * g(X - 3.8, .9) * g(aY, .8) * g(Z - 71.45, .6) + .55 * g(aY - 2.2, .9) * g(Z - 71.6, .55) * front + .8 * sm(aY, 3.6, 4.0) * sm(Z, 69.6, 70.4) * (Z < 73.8) + .3 * g(aY, .7) * g(Z - 73.7, .4) * front
    s = mix(s, s * np.array([1.03, .82, .76], 'f'), .55 * np.clip(warm * (1 + .5 * mott), 0, 1))
    c = eyes; dE = np.minimum(*[np.linalg.norm(P - e, axis=1) for e in c]) - .57; dz = Z - c[0][2]; near = np.clip(dE - .05, 0, 9)
    s = mix(s, s * np.array([.66, .55, .54], 'f'), .50 * np.exp(-(near / .45) ** 2) * front * np.where(dz > 0, 1, .55))
    s = mix(s, s * np.array([.80, .74, .78], 'f'), .55 * g(path(aY, Z, [(.75, 72.3), (1.1, 71.98), (1.6, 71.9), (2.05, 72.05)]), .17) * front)
    # folds: dark and reddish in the creases, lit on their edges
    h = sculpt.creases(P); s = s * (1 + 3.2 * np.clip(h, 0, .05))[:, None]; s = mix(s, s * np.array([.52, .40, .38], 'f'), np.clip(-h * 9, 0, .42))
    # lips: weathered, close to the skin
    lip = sm(1 - np.hypot(aY / 1.34, (Z - 69.86) / .33), -.05, .25) * sm(X, 1.8, 2.4); s = mix(s, rgb(142, 84, 74) * (1 + .12 * fine + .10 * mott)[:, None], .55 * lip); s = mix(s, rgb(58, 28, 25), .8 * g(Z - (69.90 - .05 * (aY / 1.3) ** 2), .045) * (aY < 1.36) * (X > 1.9))
    # lash line
    k = np.sqrt(np.clip(1 - ((aY - 1.55) / .60) ** 2, 0, 1)); zu, zl = .03 + .17 * k, -.02 - .25 * k; lid = np.exp(-(near / .10) ** 2) * (X > .7) * (np.abs(aY - 1.55) < .68)
    s = mix(s, rgb(168, 112, 92) * (1 + .04 * mott)[:, None], .55 * lid * sm(-dz, .0, .15)); s = mix(s, rgb(150, 84, 72), .45 * lid * g(dz - zl, .035)); s = mix(s, rgb(60, 36, 30), .35 * lid * g(dz - zl + .05, .02))
    s = mix(s, rgb(30, 20, 17), .92 * lid * sm(zu + .075 - dz, -.03, .03) * (dz > -.02)); ao = np.maximum(ao, .80 * lid)
    rough = .56 - .07 * np.clip(warm, 0, 1) + .05 * fine + .04 * g(dz, .8) * 0; sss = np.ones(n, 'f'); H = h * 0 + .0014 * fbm(P, 16, 2) + .0022 * fbm(P + 3, 7, 2)
    def hair(mask, tone, streak, A, dark):
        # mask 0..1 over the area, A strand noise -1..1
        nonlocal s, rough, sss, H
        a = sm(mask + .42 * A, .20, .66) * sm(mask, .02, .22); col = tone * (1 + .75 * A)[:, None] + np.array([.030, .022, .016], 'f') * np.clip(A, 0, 1)[:, None]; col = mix(col, rgb(150, 134, 116), streak); s = mix(s, col, a * dark); rough = rough * (1 - a) + (.68 - .10 * A) * a; sss = sss * (1 - .9 * a); H = H + .030 * A * a
        return a
    # beard: clumps running down and forward; grey coming in at the chin
    b = sculpt.beard(P); big, thin = sculpt.strands(P, fbm); A = np.clip(.75 * big + .85 * thin, -1, 1); grey = np.clip(.55 * sm(thin + .4 * big, .15, .75) * (g(aY - .8, .75) * sm(69.6 - Z, 0, .7) + .25), 0, .6)
    root = sm(b, .02, .35); s = mix(s, s * np.array([.62, .60, .62], 'f'), .75 * root); hair(b, rgb(47, 36, 30), grey, A, .96)
    # brows: thick, low and straight, hairs combed outward
    q = (aY > .25) & (aY < 2.9) & (Z > 72.9) & (Z < 74.3) & (X > .2); t = np.clip((aY - .45) / 2.1, 0, 1); ln = np.interp(t, [0, .2, .45, .7, 1], [73.33, 73.47, 73.62, 73.62, 73.38]); w = np.interp(t, [0, .12, .5, 1], [.13, .19, .17, .06]); ang = np.interp(t, [0, .25, 1], [1.0, .45, -.25])
    u = aY * np.cos(ang) + Z * np.sin(ang); v = -aY * np.sin(ang) + Z * np.cos(ang); BA = fbm(np.stack([u * .22, v, np.sign(Y) * 3], 1), 9, 3); bm = np.where(q, np.exp(-(np.abs(Z - ln) / w) ** 3) * sm(aY, .32, .60) * sm(-aY, -2.72, -2.35), 0); hair(bm * .95, rgb(54, 39, 31), np.zeros(n), np.clip(1.3 * BA, -1, 1), .93)
    # head hair: short on top, faded at the sides, stubble dots where it thins out
    hl = hairline(P) + .30 * fbm(P + 4, 2.2, 4) - .25 * g(aY - 2.5, .7) * front; dens = sm(hl, -.35, .45) * (.50 + .50 * sm(Z, 73.4, 75.4)); HA = np.clip(1.2 * fbm(np.stack([X * .35 + Z * .2, Y, Z * .5 - X * .2], 1), 8, 3), -1, 1); dots = fbm(P + 77, 13, 2)
    s = mix(s, s * np.array([.60, .60, .64], 'f'), .8 * dens); a = np.clip(dens * (.80 + .34 * HA + .35 * dots * (1 - sm(Z, 74, 75.4))), 0, .93); s = mix(s, rgb(50, 38, 31) * (1 + .60 * HA)[:, None], a); rough = rough * (1 - a) + .74 * a; sss *= 1 - .85 * a; H += .020 * HA * dens
    s = s * (.42 + .58 * np.clip(ao, 0, 1))[:, None] ** np.array([.85, 1.1, 1.15], 'f')
    return np.clip(s, 0, 1), np.clip(rough, .3, .95), H, np.clip(sss, 0, 1)
