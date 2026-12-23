# Our storm sky: ambientCG's EveningSkyHDRI030B (CC0, a photographed storm at sunset) graded to the 1.6 sky's colours:
# steel-blue storm cloud, an orange-red band under it where the sun sets, a violet gap on the opposite horizon (1.6 had the whole storm violet).
# The sun is turned to where the map's light comes from (u of the picture), the lower half is a dim mirror (the sea covers it).
# Usage: blender -b --factory-startup --python map/sky/grade_sky.py -- <source.exr> <out.exr> [preview.png]
import sys

import bpy
import numpy as np

W, H = 4096, 2048
SUN_U = 0.4785      # where the stock sunset had its sun, so env_sky and light_environment keep their angles
LEVEL = 0.085       # median brightness of the cloud deck

args = sys.argv[sys.argv.index('--') + 1:]


def load(path):
    im = bpy.data.images.load(path)
    w, h = im.size
    p = np.empty(w * h * im.channels, 'f')
    im.pixels.foreach_get(p)
    p = p.reshape(h, w, im.channels)[..., :3]
    k = w // W
    return p.reshape(H, k, W, k, 3).mean((1, 3)) if k > 1 else p


def save(path, a, fmt):
    im = bpy.data.images.new('sky', a.shape[1], a.shape[0], float_buffer=fmt != 'PNG')
    im.pixels.foreach_set(np.dstack([a, np.ones(a.shape[:2], 'f')]).astype('f').ravel())
    if fmt == 'PNG':
        im.filepath_raw = path; im.file_format = 'PNG'; im.save(); return
    s = bpy.context.scene.render.image_settings
    s.file_format = 'OPEN_EXR'; s.color_depth = '16'; s.exr_codec = 'ZIP'; s.color_mode = 'RGB'
    im.save_render(path)


def smooth(x, a, b):
    x = np.clip((x - a) / (b - a), 0, 1)
    return x * x * (3 - 2 * x)


def blur_x(a, n):
    k = np.ones(2 * n + 1) / (2 * n + 1)
    pad = np.concatenate([a[-n:], a, a[:n]])
    return np.convolve(pad, k, 'valid')


sky = load(args[0])                                    # rows from the bottom up
lum = sky @ np.array([.2126, .7152, .0722], 'f')
el = (np.arange(H) + .5) / H * 180 - 90                # elevation of each row
band = (el > .5) & (el < 12)
sun = int(np.argmax(blur_x(np.minimum(lum[band], 60).sum(0), 40)))
shift = int(round(SUN_U * W)) - sun
sky, lum = np.roll(sky, shift, 1), np.roll(lum, shift, 1)
print('sun column', sun, 'moved by', shift)

upper = lum[(el > 8)]
L = lum / np.median(upper)
du = np.abs((np.arange(W) / W - SUN_U + .5) % 1 - .5) * 360       # degrees from the sun
E = np.broadcast_to(el[:, None], L.shape)
A = np.broadcast_to(du[None, :], L.shape)



def blur2(a, n):
    # Box blur, three passes: wraps sideways, holds the edge rows.
    for _ in range(3):
        for ax in (1, 0):
            p = np.pad(a, ((0, 0), (n + 1, n)) if ax else ((n + 1, n), (0, 0)), 'wrap' if ax else 'edge').astype('f8')
            c = np.cumsum(p, ax)
            a = ((c[:, 2 * n + 1:] - c[:, :-2 * n - 1]) if ax else (c[2 * n + 1:] - c[:-2 * n - 1])) / (2 * n + 1)
    return a.astype('f')


# Local contrast: the painted 1.6 clouds have pale torn edges on near-black bodies. Broad light is evened out (the photo's
# opening is far brighter than the rest), the cloud's own relief is pushed.
lg = np.log2(np.maximum(L, 1e-3))
wide, fine = blur2(lg, 110), blur2(lg, 14)
relief = 1.75 * (fine - wide) + .95 * (lg - fine)
hold = smooth(E, 1.5, 8)
L = 2 ** (np.clip(wide, -1.2, 3.5) * (1 - .55 * hold) + relief * (.35 + .65 * hold))

# Contrast in the deck, highlights rolled off so the gaps glow instead of burning out.
v = np.maximum(L, 1e-4) ** 1.1
v = np.where(v > 1.6, 1.6 + 4.6 * (1 - np.exp(-(v - 1.6) / 9)), v)
# The clear strip under the storm is thin in 1.6: above it the cloud closes, and the zenith is the darkest part.
strip = np.exp(-(np.maximum(E, 0) / 9) ** 2)
v = np.where(v > 1.3, 1.3 + (v - 1.3) * (.62 + .38 * strip), v)
v = v * (1 - .32 * smooth(E, 25, 75))

# Two halves, as in 1.6: open silver-lit cloud round the sunset; opposite it the storm, closed down to the sea and almost
# black-blue, with one small violet gap.
from_gap = np.broadcast_to((((np.arange(W) / W - SUN_U - 140 / 360 + .5) % 1 - .5) * 360)[None, :], L.shape)     # degrees
storm = smooth(A, 52, 118)
gap = np.exp(-(from_gap / 21) ** 2) * np.exp(-(np.maximum(E, 0) / 13) ** 2)      # the photo's own opening there
v = v * (1.35 * (1 - storm) + .84 * storm)
v = v * (1 - .60 * storm * np.exp(-(np.maximum(E, 0) / 17) ** 2) * (1 - gap)) * (1 + 1.1 * gap)

lo, mid, hi = (np.array(c, 'f') for c in ((.36, .50, .74), (.62, .74, .96), (.98, 1.03, 1.16)))
t = smooth(np.log2(np.maximum(v, 1e-3)), -1.6, .2)[..., None]
u = smooth(np.log2(np.maximum(v, 1e-3)), .2, 1.6)[..., None]
col = lo * (1 - t) + mid * t
col = col * (1 - u) + hi * u

indigo = v[..., None] * 0 + np.array((.36, .54, .90), 'f')
col = col * (1 - .72 * storm[..., None]) + indigo * .72 * storm[..., None]

# Warm light: strong and red-orange low by the sun, fading up into the cloud's underside.
near = np.exp(-(A / 50) ** 4)
low = np.exp(-(np.maximum(E, 0) / 7.5) ** 2)
glow = (near * (.06 + .94 * low) * smooth(v, .7, 2.2))[..., None]
red, orange = np.array((2.0, .23, .07), 'f'), np.array((7.0, 3.6, 1.1), 'f')
R2 = A ** 2 + ((E - 2.6) * 1.15) ** 2                      # the sun: small, with a short glow
k = 0
warm = red * (1 - k) + orange * k
col = col * (1 - glow) + warm * glow
under = (np.exp(-(A / 60) ** 2) * np.exp(-(np.maximum(E, 0) / 13) ** 2) * .42)[..., None]
col = col * (1 - under) + np.array((1.75, .46, .40), 'f') * under
# The opposite gap: violet-pink.
back = (gap * smooth(v, .5, 1.5))[..., None]
col = col * (1 - back) + np.array((.88, .68, 1.18), 'f') * back

out = v[..., None] * col * LEVEL

# The last degrees over the sea: haze in each direction's own colour, so sky and fogged sea meet softly.
ref = out[(el > 1.2) & (el < 3.5)].mean(0)
ref = np.stack([blur_x(ref[:, c], 90) for c in range(3)], 1)
h = (1 - smooth(E, -.2, 2.2 - 1.4 * storm))[..., None]
out = out * (1 - h * .85) + ref[None] * h * .85
above = smooth(E, -.3, .5)[..., None]                       # added over the haze, or the haze would smear it
out = out + above * (np.array((4.2, 2.9, 1.3), 'f') * np.exp(-R2 / 1.1 ** 2)[..., None] + np.array((.34, .13, .03), 'f') * np.exp(-R2 / 6.5 ** 2)[..., None])
# Below the horizon: the mirrored sky, dimmed and blurred.
half = H // 2
mirror = out[half:][::-1]
small = mirror.reshape(half // 16, 16, W // 16, 16, 3).mean((1, 3))
for _ in range(4):
    small = (np.roll(small, 1, 1) + small * 2 + np.roll(small, -1, 1)) / 4
    small[1:-1] = (small[:-2] + small[1:-1] * 2 + small[2:]) / 4
big = np.repeat(np.repeat(small, 16, 0), 16, 1)
for ax in (0, 1):                                      # no blocks
    for _ in range(2):
        c = np.cumsum(np.concatenate([np.take(big, range(-8, 0), ax) if ax else np.repeat(big[:1], 8, 0), big, np.take(big, range(0, 9), ax) if ax else np.repeat(big[-1:], 9, 0)], ax), ax)
        n = big.shape[ax]
        big = (np.take(c, range(17, 17 + n), ax) - np.take(c, range(0, n), ax)) / 17 if c.shape[ax] >= 17 + n else big
fade = smooth(-E[:half], 0, 6)[..., None]
out[:half] = (ref[None] * (1 - fade) + big * fade) * (1 - .55 * fade)

out = np.clip(out, 0, 12)
print('upper mean', out[half:].mean((0, 1)), 'max', out.max((0, 1)))
save(args[1], out, 'EXR')
if len(args) > 2:
    p = out[::2, ::2]
    save(args[2], np.clip(p / (1 + p * .25), 0, 1) ** (1 / 2.2), 'PNG')
