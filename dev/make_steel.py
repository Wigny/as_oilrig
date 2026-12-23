"""Our steel set (addon/materials/oilrig/steel/): paint over primer over steel, plus galvanised, rusted and the helideck's
non-skid. All tile. The paint is white and tinted by each .vmat through a tint mask, so chips, primer and rust keep their
own colours and one set of textures serves every colour. Writes the textures and the .vmat files.
Usage: python dev/make_steel.py [painted rusted galvanised nonskid deckline]"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

OUT = Path(__file__).parent.parent / 'addon/materials/oilrig/steel'
OUT.mkdir(parents=True, exist_ok=True)
lerp = lambda a, b, t: a + (b - a) * t
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def noise(n, cx, cy, rng):
    """Smooth tiling value noise, cx by cy cells, 0..1."""
    g = rng.random((cy, cx))
    def axis(c):
        t = np.arange(n) * c / n; i = t.astype(int); f = t - i
        return i, (i + 1) % c, f * f * (3 - 2 * f)
    y0, y1, fy = axis(cy); x0, x1, fx = axis(cx)
    top = g[y0][:, x0] * (1 - fx) + g[y0][:, x1] * fx
    return top * (1 - fy)[:, None] + (g[y1][:, x0] * (1 - fx) + g[y1][:, x1] * fx) * fy[:, None]


def fbm(n, c, octaves, rng, sx=1, sy=1):
    s = sum(noise(n, max(1, int(c * sx)) * 2 ** o, max(1, int(c * sy)) * 2 ** o, rng) * .55 ** o for o in range(octaves))
    return (s - s.min()) / (s.max() - s.min())


def blur(a, r):                                   # tiling box blur, twice
    for _ in range(2):
        for ax in (0, 1):
            c = np.cumsum(np.concatenate([np.take(a, range(-r - 1, 0), ax), a, np.take(a, range(r), ax)], ax), ax)
            a = (np.take(c, range(2 * r + 1, c.shape[ax]), ax) - np.take(c, range(0, c.shape[ax] - 2 * r - 1), ax)) / (2 * r + 1)
    return a


def run_down(a, length):                          # smear downwards: rust washed out of a chip
    out, k = a.copy(), 1
    while k < length:
        out = np.maximum(out, np.roll(out, k, 0) * .82); k *= 2
    return out


def normal(h, strength):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * strength; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * strength
    l = np.sqrt(dx ** 2 + dy ** 2 + 1)
    return np.stack([-dx / l, -dy / l, 1 / l], -1) * .5 + .5


def save(name, **maps):
    for k, a in maps.items():
        Image.fromarray((np.clip(a, 0, 1) * 255).round().astype('uint8')).save(OUT / f'{name}_{k}.png', optimize=True)


rgb = lambda *c: np.array(c, float) / 255
mix = lambda a, b, t: a * (1 - t[..., None]) + b * t[..., None]


def rust_color(n, rng):
    a = fbm(n, 6, 6, rng)
    return mix(mix(rgb(58, 34, 24) * np.ones((n, n, 3)), rgb(98, 60, 40), step(.25, .6, a)), rgb(128, 84, 54), step(.62, .9, a) * .7)


def painted():
    n, rng = 2048, np.random.default_rng(1)
    big, mid, fine = fbm(n, 3, 5, rng), fbm(n, 12, 5, rng), fbm(n, 64, 4, rng)
    where = step(.55, .85, big)                   # damage gathers in a few places instead of everywhere
    d = .58 * mid + .42 * fine + .07 * where
    chip = step(.80, .812, d)                     # through to steel
    primer = step(.775, .787, d)                  # the paint's edge: primer shows as a thin ring
    core = step(.835, .88, d)
    stain = np.clip(run_down(blur(chip, 2), 190) * fbm(n, 90, 2, rng, 1, .06) * 1.1, 0, 1) * (1 - primer)
    streak = fbm(n, 40, 3, rng, 1, .08)
    peel = fbm(n, 128, 2, rng)
    shade = .86 + .07 * (big - .5) - .06 * step(.6, .95, streak) + .015 * (peel - .5)
    grime = step(.55, .95, fbm(n, 5, 6, rng)) * .16
    color = np.repeat(shade[..., None], 3, -1) * (1 - grime[..., None] * rgb(110, 140, 170))
    rust = rust_color(n, rng)
    color = mix(color, rgb(122, 70, 40), stain * .55)
    color = mix(color, rgb(122, 108, 98), primer)
    steel = mix(rgb(120, 118, 114) * np.ones((n, n, 3)), rust, step(.3, .55, fine + core * .4))
    color = mix(color, steel, chip)
    metal = chip * (1 - step(.3, .55, fine + core * .4))
    rough = .46 + .10 * (big - .5) + .10 * (peel - .5) + .5 * grime + .16 * stain
    rough = lerp(lerp(rough, .72, primer), lerp(.82, .42, metal), chip)
    h = .10 * peel + .9 * (1 - primer) + .35 * (1 - chip) + .25 * chip * fine
    save('painted', color=color, tint=1 - primer, metal=metal, rough=rough, normal=normal(blur(h, 1), 2.2))


def rusted():
    n, rng = 1024, np.random.default_rng(2)
    a, b, fine = fbm(n, 4, 6, rng), fbm(n, 9, 6, rng), fbm(n, 90, 3, rng)
    color = rust_color(n, rng) * (.82 + .3 * (fine[..., None] - .5))
    scale = step(.60, .66, b)                     # flaking mill scale
    color = mix(color, rgb(52, 46, 44), scale * .55)
    old = step(.90, .92, a)                       # what is left of the paint
    color = mix(color, rgb(128, 126, 118), old * .75)
    rough = np.clip(.86 - .18 * scale - .22 * old + .1 * (fine - .5), 0, 1)
    h = .5 * fbm(n, 24, 5, rng) + .4 * scale + .5 * old + .2 * fine
    save('rusted', color=color, metal=scale * .25, rough=rough, normal=normal(h, 3))


def galvanised():
    n, rng = 1024, np.random.default_rng(3)
    k = 44; gy, gx = np.mgrid[0:k, 0:k]           # spangle: zinc crystals, each its own grey
    px = ((gx + rng.random((k, k))) * n / k).ravel(); py = ((gy + rng.random((k, k))) * n / k).ravel()
    tone = rng.random(k * k); yy, xx = np.mgrid[0:n, 0:n]
    best, cell = np.full((n, n), 1e9), np.zeros((n, n), int)
    cy, cx = yy * k // n, xx * k // n
    for oy in range(-1, 2):
        for ox in range(-1, 2):
            i = ((cy + oy) % k) * k + (cx + ox) % k
            dx = abs(xx - px[i]); dy = abs(yy - py[i]); dist = np.minimum(dx, n - dx) ** 2 + np.minimum(dy, n - dy) ** 2
            m = dist < best; best[m] = dist[m]; cell[m] = i[m]
    t = blur(tone[cell], 1); big, streak = fbm(n, 4, 5, rng), fbm(n, 36, 3, rng, 1, .1)
    white = step(.62, .95, big) * .5              # white rust
    v = .50 + .035 * (t - .5) - .07 * step(.55, .95, streak) + .05 * (big - .5)
    color = mix(v[..., None] * np.array([.985, 1, 1.02]), rgb(176, 178, 176), white * .5)
    save('galvanised', color=color, metal=np.clip(.85 - white, 0, 1), rough=.50 + .10 * (t - .5) + .3 * white + .08 * (streak - .5),
         normal=normal(fbm(n, 20, 4, rng) * .5, 1.2))


def nonskid():
    n, rng = 1024, np.random.default_rng(4)
    grit = blur(rng.random((n, n)), 1); grit = (grit - grit.min()) / (grit.max() - grit.min())
    big, mid = fbm(n, 3, 6, rng), fbm(n, 14, 5, rng)
    bald = step(.66, .80, .7 * big + .3 * mid)    # grit walked and rolled off
    color = np.repeat((.80 + .20 * (grit - .5) * (1 - bald * .7) - .05 * step(.3, .9, mid) + .05 * bald)[..., None], 3, -1)
    save('nonskid', color=color, rough=lerp(.90, .66, bald) - .04 * grit, normal=normal(grit * (1 - .75 * bald), .9))


def deckline(name='deckline', base=None):
    """Paint lines on the non-skid: worn through to the deck where the grit is bald and in scuffs. Same normal and roughness."""
    n, rng = 1024, np.random.default_rng(5)
    deck = np.asarray(Image.open(OUT / 'nonskid_color.png')) / 255 * rgb(*(base or DECK_GREEN))
    worn = step(.50, .62, .45 * fbm(n, 5, 5, rng) + .35 * fbm(n, 30, 4, rng) + .2 * fbm(n, 60, 2, rng, .15, 1)) * .85
    paint = np.repeat((.88 + .10 * (fbm(n, 90, 2, rng) - .5))[..., None], 3, -1)
    save(name, color=mix(paint, deck, worn), tint=1 - worn)


def decklinegrey():
    deckline('decklinegrey', DECK_GREY)


DECK_GREEN = (88, 120, 98)      # helideck green, bleached: light enough that a dark uniform stands out on it
DECK_GREY = (112, 116, 114)      # indoor decks
VMAT = '''// Written by dev/make_steel.py: change it there.
Layer0
{{
	"shader" "csgo_complex.vfx"
	"F_METALNESS_TEXTURE" "{has_metal}"
	"F_TINT_MASK" "{has_tint}"
	"g_flModelTintAmount" "1.000"
	"g_vColorTint" "[{r:.4f} {g:.4f} {b:.4f} 0.000000]"
	"TextureColor" "materials/oilrig/steel/{tex}_color.png"
{extra}	"TextureNormal" "materials/oilrig/steel/{shared}_normal.png"
	"TextureRoughness" "materials/oilrig/steel/{shared}_rough.png"
	"g_bFogEnabled" "1"
	SystemAttributes
	{{
		"PhysicsSurfaceProperties" "{surface}"
	}}
}}
'''


def vmat(name, tex, color=(255, 255, 255), surface='metal'):
    tint, metal = (OUT / f'{tex}_tint.png').exists(), (OUT / f'{tex}_metal.png').exists()
    extra = (f'\t"TextureTintMask" "materials/oilrig/steel/{tex}_tint.png"\n' if tint else '') + \
            (f'\t"TextureMetalness" "materials/oilrig/steel/{tex}_metal.png"\n' if metal else '\t"g_flMetalness" "0.000"\n')
    r, g, b = (c / 255 for c in color)
    shared = 'nonskid' if tex.startswith('deckline') else tex
    (OUT / f'{name}.vmat').write_text(VMAT.format(has_metal=int(metal), has_tint=int(tint), r=r, g=g, b=b, tex=tex, shared=shared, extra=extra, surface=surface), newline='\n')


for draw in (painted, rusted, galvanised, nonskid, deckline, decklinegrey):      # name some to redraw only those
    if len(sys.argv) < 2 or draw.__name__ in sys.argv[1:]:
        draw()
# The rig's neutrals, then the accents: one per zone (map/areas/palettes.mjs)
for name, c in {'white': (232, 228, 214), 'bulkhead': (186, 187, 176), 'grey': (150, 155, 156), 'dark': (84, 90, 94),
                'red': (158, 44, 34), 'orange': (206, 92, 32), 'yellow': (222, 164, 36), 'green': (52, 104, 82),
                'blue': (44, 88, 126), 'teal': (52, 122, 122), 'olive': (112, 112, 58), 'sky': (112, 154, 178)}.items():
    vmat(f'paint_{name}', 'painted', c)
vmat('rusted', 'rusted'); vmat('galvanised', 'galvanised'); vmat('deck_nonskid', 'nonskid', DECK_GREEN)
vmat('deck_line_white', 'deckline', (226, 224, 214)); vmat('deck_line_yellow', 'deckline', (214, 160, 44))
vmat('deck_grey', 'nonskid', DECK_GREY)
vmat('deck_grey_line_white', 'decklinegrey', (226, 224, 214)); vmat('deck_grey_line_yellow', 'decklinegrey', (214, 160, 44))
