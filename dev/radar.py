"""The radar (overview) of as_oilrig in two layers, as CS2 does for stacked maps (Nuke, Vertigo): topside (main deck,
roofs, helipad) and below deck (CT quarters, Middle, Basement, Side). The cs2map MCP's own radar draws one layer of
top surfaces, which on this rig hides every room under the deck (decisions.md 2026-12-21).

Floors come from the original's cells (with the remake's carved regions taken out) and the remake's solid package
meshes; per pixel, the highest floor within the layer is shaded by height, and anything standing 20-60 units over
that floor is drawn as wall. Writes:
  addon/resource/overviews/as_oilrig.txt                    (committed; also copied to the game addon)
  addon/panorama/images/overheadmaps/as_oilrig_radar.psd    (generated, not committed)
  addon/panorama/images/overheadmaps/as_oilrig_lower_radar.psd
The HUD layout references both images, so `node mode/tools/deploy.mjs` compiles them.

Usage: python -I dev/radar.py <oilrig_cells.json> <package dir> [<game addon dir>]
"""
import json
import struct
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SIZE = 1024
POS_X, POS_Y, SCALE = -1000.0, 1000.0, 3.3          # upper-left world corner, units per pixel
SPLIT = -200                                          # below it: the lower layer
LAYERS = {'': (SPLIT, 400), '_lower': (-800, SPLIT)}
BG = np.array([16, 22, 30])
LOW, HIGH = np.array([52, 64, 76]), np.array([170, 182, 190])
WALL = np.array([8, 10, 13])
NONSOLID = ('sky', 'nodraw', 'clip', 'aaatrigger', 'origin')
TOOLS = ('tools', 'clip', 'nodraw', 'trigger', 'water', 'sea_storm', 'moonpool_water')


def boxes(cells_path, pkg_dir):
    regions = json.loads((pkg_dir / 'replaced.json').read_text())
    carved = [r for r in regions if 'cell' not in r]
    moved = {(tuple(r['cell'][0]), tuple(r['cell'][1])): r['to'] for r in regions if 'cell' in r}
    out = []
    for e in json.loads(Path(cells_path).read_text()):
        if e.get('kind') != 'solid' or e.get('classname') in ('func_illusionary', 'func_water'):
            continue
        for faces in e['cells']:
            if all(f['tex'].lower().startswith(NONSOLID) or f['tex'].startswith('!') for f in faces):
                continue
            vs = np.array([v for f in faces for v in f['v']], float)
            lo, hi = vs.min(0), vs.max(0)
            key = (tuple(lo.round().astype(int)), tuple(hi.round().astype(int)))
            if key in moved:
                lo, hi = np.array(moved[key][0], float), np.array(moved[key][1], float)
            c = (lo + hi) / 2
            if any(all(r['mins'][k] < c[k] < r['maxs'][k] for k in range(3)) for r in carved):
                continue
            out.append((lo, hi))
    for f in sorted(pkg_dir.glob('args_*.json')):
        if f.stem in ('args_probes', 'args_original0', 'args_seaview'):
            continue
        for o in json.loads(f.read_text()).get('operations', []):
            if o.get('op') != 'add_mesh' or any(t in (o.get('material') or '') for t in TOOLS):
                continue
            if (o.get('options') or {}).get('physicsType') == 'none':
                continue
            s = o['shape']
            if s.get('shape') == 'box':
                out.append((np.array(s['mins'], float), np.array(s['maxs'], float)))
            elif s.get('polygon') and 'z0' in s:
                p = np.array(s['polygon'], float)
                out.append((np.array([*p.min(0), s['z0']]), np.array([*p.max(0), s['z1']])))
    return out


def pix(lo, hi):
    """Pixel rectangle [c0, c1) x [r0, r1) covered by a world box."""
    c0, c1 = int((lo[0] - POS_X) / SCALE), int(np.ceil((hi[0] - POS_X) / SCALE))
    r0, r1 = int((POS_Y - hi[1]) / SCALE), int(np.ceil((POS_Y - lo[1]) / SCALE))
    return max(c0, 0), min(c1, SIZE), max(r0, 0), min(r1, SIZE)


def draw(bs, zmin, zmax):
    floor = np.full((SIZE, SIZE), -np.inf)
    for lo, hi in bs:
        if zmin <= hi[2] < zmax and hi[0] - lo[0] >= 8 and hi[1] - lo[1] >= 8:
            c0, c1, r0, r1 = pix(lo, hi)
            if c0 < c1 and r0 < r1:
                np.maximum(floor[r0:r1, c0:c1], hi[2], out=floor[r0:r1, c0:c1])
    wall = np.zeros((SIZE, SIZE), bool)
    for lo, hi in bs:
        c0, c1, r0, r1 = pix(lo, hi)
        if c0 >= c1 or r0 >= r1:
            continue
        f = floor[r0:r1, c0:c1]
        wall[r0:r1, c0:c1] |= np.isfinite(f) & (lo[2] < f + 60) & (hi[2] > f + 20)
    has = np.isfinite(floor)
    t = np.clip((np.where(has, floor, zmin) - zmin) / (zmax - zmin), 0, 1)[..., None]
    rgb = np.where(has[..., None], LOW + (HIGH - LOW) * t, BG)
    edge = has & ~np.roll(has, 1, 0) | has & ~np.roll(has, -1, 0) | has & ~np.roll(has, 1, 1) | has & ~np.roll(has, -1, 1)
    # a step of more than 40 between neighbouring floors (a roof edge, a raised platform) is a wall line too
    z = np.where(has, floor, -1e4)
    step = np.zeros_like(has)
    for ax in (0, 1):
        d = np.abs(np.diff(z, axis=ax)) > 40
        if ax == 0:
            step[1:, :] |= d
        else:
            step[:, 1:] |= d
    line = wall | edge | (step & has)
    line = line | np.roll(line, 1, 0) | np.roll(line, 1, 1)
    rgb = np.where(line[..., None], WALL, rgb)
    img = Image.fromarray(rgb.astype(np.uint8), 'RGB').filter(ImageFilter.SMOOTH)
    return img


def write_psd(img, path):
    """A minimal uncompressed 8-bit RGB Photoshop file (what resourcecompiler needs to make a texture)."""
    w, h = img.size
    planes = b''.join(band.tobytes() for band in img.split())
    data = (b'8BPS' + struct.pack('>H6xHIIHH', 1, 3, h, w, 8, 3) + struct.pack('>I', 0) + struct.pack('>I', 0)
            + struct.pack('>I', 0) + struct.pack('>H', 0) + planes)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)


def main():
    cells, pkg = sys.argv[1], Path(sys.argv[2])
    game = Path(sys.argv[3]) if len(sys.argv) > 3 else None
    bs = boxes(cells, pkg)
    for suffix, (zmin, zmax) in LAYERS.items():
        img = draw(bs, zmin, zmax)
        write_psd(img, ROOT / 'addon/panorama/images/overheadmaps' / f'as_oilrig{suffix}_radar.psd')
        img.save(ROOT / 'dev' / f'radar{suffix or "_top"}_preview.png')
    spawns = json.loads((pkg / 'args_entities.json').read_text())['operations']
    def first(cls):
        for o in spawns:
            if o.get('classname') == cls:
                x, y = o['origin'][:2]
                return (x - POS_X) / (SCALE * SIZE), (POS_Y - y) / (SCALE * SIZE)
    lines = ['"as_oilrig"', '{', '\t"material"\t"overviews/as_oilrig"',
             f'\t"pos_x"\t\t"{POS_X:.0f}"', f'\t"pos_y"\t\t"{POS_Y:.0f}"', f'\t"scale"\t\t"{SCALE:.3f}"']
    for key, cls in (('CTSpawn', 'info_player_counterterrorist'), ('TSpawn', 'info_player_terrorist')):
        p = first(cls)
        if p:
            lines += [f'\t"{key}_x"\t"{p[0]:.2f}"', f'\t"{key}_y"\t"{p[1]:.2f}"']
    lines += ['\t"verticalsections"', '\t{',
              '\t\t"default"\t{ "AltitudeMax" "10000" "AltitudeMin" "%d" }' % SPLIT,
              '\t\t"lower"\t\t{ "AltitudeMax" "%d" "AltitudeMin" "-10000" }' % SPLIT, '\t}', '}']
    text = '\n'.join(lines) + '\n'
    for target in [ROOT / 'addon/resource/overviews/as_oilrig.txt'] + ([game / 'resource/overviews/as_oilrig.txt'] if game else []):
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(text, encoding='utf-8')
    print(text)


if __name__ == '__main__':
    main()
