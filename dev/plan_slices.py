"""Top-down plans of the original's cells, one panel per height, to read an area's layout before rebuilding it.

For each height z a panel shows floors (cells whose top lies within 40 below z: light), walls and solids at body
height (cells that span z + 36: dark), and entity cells (ladders, func_walls: orange). Grid every 64 units, labelled
every 256. The input is the local BSP cell dump (map/original/bsp_cells.mjs output), never committed.

Usage: python dev/plan_slices.py <cells.json> <out.png> <x0> <y0> <x1> <y1> <z> [<z> ...]
"""
import json
import sys

from PIL import Image, ImageDraw, ImageFont

SCALE = 0.5  # pixels per unit


def hull(points):
    pts = sorted(set(points))
    if len(pts) < 3:
        return pts
    def cross(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    lower, upper = [], []
    for p in pts:
        while len(lower) >= 2 and cross(lower[-2], lower[-1], p) <= 0:
            lower.pop()
        lower.append(p)
    for p in reversed(pts):
        while len(upper) >= 2 and cross(upper[-2], upper[-1], p) <= 0:
            upper.pop()
        upper.append(p)
    return lower[:-1] + upper[:-1]


def main():
    cells_path, out = sys.argv[1], sys.argv[2]
    x0, y0, x1, y1 = (float(v) for v in sys.argv[3:7])
    zs = [float(v) for v in sys.argv[7:]]
    ents = json.load(open(cells_path))
    cells = []
    for e in ents:
        for c in e['cells']:
            vs = [v for f in c for v in f['v']]
            zlo, zhi = min(v[2] for v in vs), max(v[2] for v in vs)
            xy = hull([(round(v[0], 1), round(v[1], 1)) for v in vs])
            if max(p[0] for p in xy) < x0 or min(p[0] for p in xy) > x1 or max(p[1] for p in xy) < y0 or min(p[1] for p in xy) > y1:
                continue
            tex = [f['tex'] for f in c]
            if all(t in ('sky', 'nodraw', 'aaatrigger', 'clip') for t in tex):
                continue
            cells.append((zlo, zhi, xy, e['classname'], tex))
    w, h = int((x1 - x0) * SCALE), int((y1 - y0) * SCALE)
    img = Image.new('RGB', (w * len(zs) + 8 * (len(zs) - 1), h + 20), 'white')
    draw = ImageDraw.Draw(img)
    font = ImageFont.load_default()
    for i, z in enumerate(zs):
        ox = i * (w + 8)
        px = lambda p: (ox + (p[0] - x0) * SCALE, 20 + (y1 - p[1]) * SCALE)  # north up
        draw.text((ox + 4, 4), f'z {z:g}', fill='black', font=font)
        for g in range(int(x0 // 64) * 64, int(x1) + 1, 64):
            a = px((g, y0)); b = px((g, y1))
            draw.line([a, b], fill=(225, 225, 235) if g % 256 else (170, 170, 200))
            if g % 256 == 0:
                draw.text((a[0] + 2, h + 8), str(g), fill=(120, 120, 160), font=font)
        for g in range(int(y0 // 64) * 64, int(y1) + 1, 64):
            a = px((x0, g)); b = px((x1, g))
            draw.line([a, b], fill=(225, 225, 235) if g % 256 else (170, 170, 200))
            if g % 256 == 0:
                draw.text((ox + 2, a[1] + 2), str(g), fill=(120, 120, 160), font=font)
        for zlo, zhi, xy, cls, tex in sorted(cells, key=lambda c: c[1]):
            if len(xy) < 3:
                continue
            poly = [px(p) for p in xy]
            if cls != 'worldspawn' and zlo <= z + 36 < zhi + 40:
                draw.polygon(poly, fill=(240, 150, 60), outline=(160, 80, 0))
            elif zlo <= z + 36 < zhi:
                water = any(t.startswith('!') for t in tex)
                draw.polygon(poly, fill=(90, 150, 230) if water else (60, 60, 70), outline=(20, 20, 20))
            elif z - 40 < zhi <= z + 8:
                draw.polygon(poly, fill=(200, 205, 190), outline=(150, 150, 140))
    img.save(out)


if __name__ == '__main__':
    main()
