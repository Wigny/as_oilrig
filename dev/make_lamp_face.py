"""The lamp faces' texture set (addon/materials/oilrig/lamp_face_*.png): a prismatic plastic diffuser, dusty in the
grooves, lit evenly from behind. Tiles. Usage: python dev/make_lamp_face.py"""
from pathlib import Path
import numpy as np
from PIL import Image

N, CELL = 512, 32                      # texels, prism pitch (4 units at the material's 64-unit tile)
out = Path(__file__).parent.parent / 'addon/materials/oilrig'
rng = np.random.default_rng(56)
y, x = np.mgrid[0:N, 0:N]
fx, fy = (x % CELL) / CELL - .5 + .5 / CELL, (y % CELL) / CELL - .5 + .5 / CELL
edge = np.maximum(abs(fx), abs(fy)) * 2            # 0 in the prism's middle, 1 in the groove


def noise(cells):                      # smooth tiling noise, 0..1
    g = rng.random((cells, cells)); t = np.arange(N) * cells / N; i = t.astype(int); f = t - i; f = f * f * (3 - 2 * f)
    a = g[i][:, i] * (1 - f) + g[i][:, (i + 1) % cells] * f
    b = g[(i + 1) % cells][:, i] * (1 - f) + g[(i + 1) % cells][:, (i + 1) % cells] * f
    return a * (1 - f[:, None]) + b * f[:, None]


dirt = np.clip(.6 * noise(4) + .4 * noise(16) - .45, 0, 1) * 1.2
groove = np.clip((edge - .82) / .18, 0, 1)
soot = np.clip(groove * .35 + dirt * .5, 0, 1)
color = np.stack([.86 - .30 * soot, .85 - .33 * soot, .80 - .38 * soot], -1)
mask = np.clip(1 - .45 * groove - .5 * dirt, .15, 1)
rough = .38 + .35 * soot
pyramid = np.where(abs(fx) > abs(fy), 0, 1)        # each prism is a low pyramid
nx, ny = np.where(pyramid == 0, np.sign(fx), 0) * .28, np.where(pyramid == 1, np.sign(fy), 0) * .28
l = np.sqrt(nx ** 2 + ny ** 2 + 1)
normal = np.stack([nx / l, -ny / l, 1 / l], -1) * .5 + .5
for name, a in [('color', color), ('illum', mask), ('rough', rough), ('normal', normal)]:
    Image.fromarray((np.clip(a, 0, 1) * 255).round().astype('uint8')).save(out / f'lamp_face_{name}.png')
