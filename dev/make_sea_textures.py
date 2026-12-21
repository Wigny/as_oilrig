"""Wave textures for the storm sea (addon/materials/oilrig/sea_storm.vmat): a tileable height map of open-ocean swell
and its normal map. Sums of directional waves with whole-number frequencies (so the tile repeats seamlessly), long
swell from the south-west plus shorter chop from other directions, then a little fine ripple.
Usage: python -I dev/make_sea_textures.py   (writes addon/materials/oilrig/sea_storm_waves_{normal,height}.png)
"""
import math
import random
from pathlib import Path

import numpy as np
from PIL import Image

SIZE = 512
OUT = Path(__file__).resolve().parent.parent / 'addon' / 'materials' / 'oilrig'


def height() -> np.ndarray:
    rng = random.Random(56)
    y, x = np.mgrid[0:SIZE, 0:SIZE] / SIZE
    h = np.zeros((SIZE, SIZE))
    # [count, frequency range, amplitude, direction spread (rad)] per band: swell, chop, ripple.
    for count, (f0, f1), amp, spread in [(5, (2, 4), 1.0, 0.5), (10, (5, 11), 0.35, 1.4), (16, (14, 30), 0.035, math.pi)]:
        for _ in range(count):
            f = rng.uniform(f0, f1)
            a = math.radians(225) + rng.uniform(-spread, spread)
            kx, ky = round(f * math.cos(a)), round(f * math.sin(a))
            if kx == 0 and ky == 0:
                continue
            phase = x * kx + y * ky
            # Sharpened crests (troughs wide, crests narrow) like real wind waves.
            s = np.sin(2 * math.pi * phase + rng.uniform(0, 2 * math.pi))
            h += amp * rng.uniform(0.6, 1.0) * (1 - np.abs(np.cos(math.pi * (s + 1) / 4))) / max(1.0, math.hypot(kx, ky) / f0)
    h -= h.min()
    return h / h.max()


def normal(h: np.ndarray, strength: float = 14.0) -> np.ndarray:
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * strength
    dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * strength
    n = np.dstack([-dx, -dy, np.ones_like(h)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    return np.round((n * 0.5 + 0.5) * 255).astype(np.uint8)


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    h = height()
    Image.fromarray(np.round(h * 255).astype(np.uint8)).save(OUT / 'sea_storm_waves_height.png')
    Image.fromarray(normal(h)).save(OUT / 'sea_storm_waves_normal.png')
    print('written to', OUT)
