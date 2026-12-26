# The rescue helicopter at the escape: our own model of a Wessex-type SAR helicopter (the original's was a Wessex),
# shaped by hand to a Wessex's proportions. Blender script for cs2-map-mcp's model_build. The whole aircraft shares one texture
# sheet, baked from the model itself (panel seams, rivets, chipped edges, soot, grime, varied gloss) into
# addon/materials/assassination/helicopter/. After any change of shape, bake again before building:
#   blender -b --factory-startup -P art/helicopter.py -- bake <texture dir> <size> <preview dir>
#   blender -b --factory-startup -P art/helicopter.py -- preview <texture dir> <preview dir>
# As an actor_build script it makes the flying model instead: bones root, rotor, tail_rotor; clips landing, idle, takeoff.
#   blender -b --factory-startup -P art/helicopter.py -- flight <texture dir> <out dir>   (check frames, flight.json)
# Author space: CS2 inches, nose +X, left +Y, deck at z 0, the rotor mast on x = y = 0.
# PARAMS["part"]: "all" (default) | "body" | "rotor" (main rotor, hub at the origin) | "tail_rotor" (hub at the origin).
import math
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

P = globals().get("PARAMS") or {}
PART = P.get("part", "all")

VMAT = "materials/assassination/helicopter/helicopter.vmat"
# Surfaces: base colour, metalness, roughness, kind (paint chips to primer and metal; bare metal; plain).
MATS = {
    "orange": ((0.50, 0.085, 0.018), 0.0, 0.40, "paint"),
    "white": ((0.56, 0.55, 0.50), 0.0, 0.42, "paint"),
    "yellow": ((0.55, 0.33, 0.03), 0.0, 0.48, "paint"),
    "steel": ((0.30, 0.30, 0.30), 0.9, 0.42, "metal"),
    "dark": ((0.030, 0.030, 0.032), 0.0, 0.55, "paint"),
    "exhaust": ((0.10, 0.075, 0.06), 0.85, 0.62, "metal"),
    "glass": ((0.012, 0.018, 0.020), 0.0, 0.07, "glass"),
    "rubber": ((0.022, 0.021, 0.020), 0.0, 0.82, "plain"),
    "cloth": ((0.085, 0.030, 0.018), 0.0, 0.92, "plain"),
}
_mats = {}
_part = "body"


def mat(name):
    if name not in _mats:
        m = bpy.data.materials.new("heli_" + name)
        m["surface"] = name
        _mats[name] = m
    return _mats[name]


def link(name, me, mats, smooth=35):
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    ob["part"] = _part
    for m in mats:
        me.materials.append(mat(m))
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
        me.set_sharp_from_angle(angle=math.radians(smooth))
    return ob


def from_bm(name, bm, mats, smooth=35):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    return link(name, me, mats, smooth)


def section(x, z0, z1, w, n, y0=0.0, sides=32):
    """A superellipse ring in the YZ plane (n 2 = ellipse, higher = boxier)."""
    zc, h = (z0 + z1) / 2, (z1 - z0) / 2
    out = []
    for i in range(sides):
        a = 2 * math.pi * (i + 0.5) / sides
        c, s = math.cos(a), math.sin(a)
        out.append(Vector((x, y0 + w * math.copysign(abs(c) ** (2 / n), c), zc + h * math.copysign(abs(s) ** (2 / n), s))))
    return out


def loft(name, rings, mats, smooth=35, face_mat=None):
    bm = bmesh.new()
    vs = [[bm.verts.new(p) for p in r] for r in rings]
    k = len(rings[0])
    for a, b in zip(vs, vs[1:]):
        for i in range(k):
            f = bm.faces.new((a[i], a[(i + 1) % k], b[(i + 1) % k], b[i]))
            if face_mat:
                f.material_index = face_mat(f.calc_center_median())
    bm.faces.new(vs[0])
    bm.faces.new(vs[-1])
    return from_bm(name, bm, mats, smooth)


def smooth_stations(st, step=9.0):
    """Catmull-Rom through hand-set stations, so the skin has no facets along its length."""
    out = []
    for i in range(len(st) - 1):
        p0, p1, p2, p3 = st[max(i - 1, 0)], st[i], st[i + 1], st[min(i + 2, len(st) - 1)]
        n = max(1, round(abs(p2[0] - p1[0]) / step))
        for k in range(n):
            t = k / n
            out.append(tuple(p1[j] + (p2[j] - p1[j]) * t if j == 0 else
                             0.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t
                                    + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t ** 3) for j in range(len(p1))))
    out.append(st[-1])
    return out


def tube(name, pts, r, m, sides=10, radii=None):
    pts = [Vector(p) for p in pts]
    rings = []
    for i, p in enumerate(pts):
        d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        u = d.orthogonal().normalized() if i == 0 else (prev - d * prev.dot(d)).normalized()
        prev, v = u, d.cross(u)
        rr = radii[i] if radii else r
        rings.append([p + u * rr * math.cos(2 * math.pi * k / sides) + v * rr * math.sin(2 * math.pi * k / sides) for k in range(sides)])
    return loft(name, rings, [m])


def box(name, lo, hi, m, bevel=0.6, rot=None):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    lo, hi = Vector(lo), Vector(hi)
    for v in bm.verts:
        v.co = Vector((v.co[i] * (hi[i] - lo[i]) for i in range(3)))
    if bevel:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=2, affect="EDGES")
    if rot is not None:
        bmesh.ops.transform(bm, matrix=rot.to_4x4(), verts=bm.verts)
    bmesh.ops.translate(bm, vec=(lo + hi) / 2, verts=bm.verts)
    return from_bm(name, bm, [m])


def disc(name, c, r, half, m, axis="Y", sides=28, bevel=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=sides, radius1=r, radius2=r, depth=2 * half)
    if bevel:
        rim = [e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-4]
        bmesh.ops.bevel(bm, geom=rim, offset=bevel, segments=3, affect="EDGES")
    R = {"X": Matrix.Rotation(math.pi / 2, 4, "Y"), "Y": Matrix.Rotation(math.pi / 2, 4, "X"), "Z": Matrix.Identity(4)}[axis]
    bmesh.ops.transform(bm, matrix=Matrix.Translation(Vector(c)) @ R, verts=bm.verts)
    return from_bm(name, bm, [m])


# ---- Fuselage ----
# x, bottom, top, half width, squareness
HULL = [(147, 42, 60, 14, 2.2), (143, 35, 68, 24, 2.3), (130, 25, 78, 31, 2.5), (109, 20, 96, 36, 2.7), (80, 20, 107, 38, 3.0),
        (40, 22, 110, 38, 3.2), (-60, 23, 110, 38, 3.2), (-110, 25, 109, 37, 3.0), (-148, 27, 106, 29, 2.7), (-182, 29, 102, 21, 2.4),
        (-264, 34, 93, 14, 2.2), (-312, 38, 86, 10, 2.1), (-345, 41, 82, 8, 2.1), (-362, 47, 74, 5, 2.0), (-368, 55, 66, 2, 2.0)]
COCKPIT = [(92, 90, 103, 26, 2.4), (80, 90, 114, 32, 2.6), (66, 90, 130, 34, 2.8), (51, 90, 143, 34, 3.0), (10, 90, 146, 34, 3.0),
           (-38, 90, 145, 33, 3.0), (-71, 90, 135, 30, 2.8), (-100, 90, 121, 24, 2.5), (-124, 90, 109, 12, 2.2)]
DOOR = (-58, 8, 34, 96)   # x0, x1, z0, z1 of the open cabin door, left side (the escape zone's side)


def hull_at(st, x):
    """Section parameters at x, on the lofted skin itself."""
    s = smooth_stations(st, 9.0 if st is HULL else 13.0)
    for a, b in zip(s, s[1:]):
        if b[0] <= x <= a[0]:
            u = (a[0] - x) / (a[0] - b[0])
            return tuple(p + (q - p) * u for p, q in zip(a, b))
    return s[0] if x > s[0][0] else s[-1]


def side_y(st, x, z):
    """Half width of the skin at (x, z)."""
    _, z0, z1, w, n = hull_at(st, x)
    q = min(1.0, abs((z - (z0 + z1) / 2) / ((z1 - z0) / 2)))
    return w * (1 - q ** n) ** (1 / n)


def body():
    # Orange over a white belly, split by a line that climbs along the tail.
    belly = lambda c: 1 if c.z < 46 + max(0.0, -c.x - 60) * 0.02 else 0
    hull = loft("hull", [section(*s, sides=48) for s in smooth_stations(HULL)], ["orange", "white", "steel"])
    bm = bmesh.new()   # cut the skin along the paint line, so the colours meet on a clean edge
    bm.from_mesh(hull.data)
    every = lambda: bm.verts[:] + bm.edges[:] + bm.faces[:]
    bmesh.ops.bisect_plane(bm, geom=every(), plane_co=(-60, 0, 0), plane_no=(1, 0, 0))
    for fore, no in ((True, (0, 0, 1)), (False, (0.02, 0, 1))):
        fs = [f for f in bm.faces if (f.calc_center_median().x > -60) == fore]
        geom = list({v for f in fs for v in f.verts}) + list({e for f in fs for e in f.edges}) + fs
        bmesh.ops.bisect_plane(bm, geom=geom, plane_co=(-60, 0, 46), plane_no=no)
    for f in bm.faces:
        f.material_index = belly(f.calc_center_median())
    bm.to_mesh(hull.data)
    bm.free()
    # The cabin: hollowed out through the open door.
    cx0, cx1, cz0, cz1 = -100, 14, 34, 97
    for lo, hi in [((cx0, -26, cz0), (cx1, 26, cz1)), ((DOOR[0], 25, DOOR[2]), (DOOR[1], 70, DOOR[3]))]:
        cut = box("cut", lo, hi, "steel", 0)
        mod = hull.modifiers.new("cut", "BOOLEAN")
        mod.operation, mod.solver, mod.object = "DIFFERENCE", "EXACT", cut
        bpy.context.view_layer.objects.active = hull
        bpy.ops.object.modifier_apply(modifier=mod.name)
        bpy.data.objects.remove(cut)
    for p in hull.data.polygons:   # the cavity's flat walls are the only faces that sit on its planes
        c = p.center
        if cx0 - .1 <= c.x <= cx1 + .1 and abs(c.y) <= 26.1 and cz0 - .1 <= c.z <= cz1 + .1:
            p.material_index = 2
    # Cockpit and the gearbox fairing behind it, glazed by insetting the skin's own faces.
    cp = loft("cockpit", [section(*s, sides=24) for s in smooth_stations(COCKPIT, 13)], ["orange", "glass", "dark"])
    bm = bmesh.new()
    bm.from_mesh(cp.data)
    bm.faces.ensure_lookup_table()
    glazed = []   # by strip around the ring, so the panes' edges follow the skin
    for f in bm.faces:
        if len(f.verts) == 4:
            i, x = f.index % 24, f.calc_center_median().x
            if (14 < x < 51 and i in (23, 0, 1, 2, 8, 9, 10, 11)) or (51 <= x < 86 and (i <= 11 or i == 23)):
                glazed.append(f)
    for f in bm.faces:            # the engine's ribbed grille over the back of the fairing
        if len(f.verts) == 4 and -112 < f.calc_center_median().x < -71 and f.index % 24 <= 11:
            f.material_index = 2
    r = bmesh.ops.inset_region(bm, faces=glazed, thickness=1.6, depth=-0.5, use_even_offset=True)
    for f in glazed:
        f.material_index = 1
    for f in r["faces"]:
        f.material_index = 2
    bm.to_mesh(cp.data)
    bm.free()
    for x in (14, 33, 51):       # window posts: rings following the skin
        ring = [Vector((x, p.y * 1.012, 117 + (p.z - 117) * 1.012)) for p in section(*hull_at(COCKPIT, x), sides=40)]
        over = sorted((p for p in ring if p.z > 109), key=lambda p: (math.atan2(p.z - 117, p.y) + math.pi / 2) % (2 * math.pi))
        tube("cockpit post", over, 1.3, "orange", 6)
    for x in range(-108, -70, 6):   # the grille's ribs
        ring = [Vector((x, p.y * 1.01, 117 + (p.z - 117) * 1.01)) for p in section(*hull_at(COCKPIT, x), sides=40)]
        over = sorted((p for p in ring if p.z > side_top(COCKPIT, x) * 0.5 + 47), key=lambda p: p.y)
        tube("grille rib", over, 0.9, "steel", 5)
    for s in (-1, 1):
        tube("windscreen post", [(84 - k * 4, s * 11, side_top(COCKPIT, 84 - k * 4) + 0.1) for k in range(9)], 1.1, "orange", 6)

    # Nose: the engine intake's ring and grille, a landing light.
    loft("intake ring", [section(*q, sides=40) for q in ((134, 38, 66, 27, 2.6), (146, 38, 65, 27, 2.6), (148, 39.5, 63.5, 25, 2.6))], ["steel"])
    loft("intake grille", [section(*q, sides=40) for q in ((140, 41, 62, 23, 2.6), (148.8, 41, 62, 23, 2.6))], ["dark"])
    for k in range(-3, 4):
        half = 9.6 * (1 - abs(k * 6 / 23) ** 2.6) ** (1 / 2.6)
        box("intake rib", (148, k * 6 - 0.7, 51.5 - half), (150.4, k * 6 + 0.7, 51.5 + half), "steel", 0.2)
    disc("landing light", (112, 0, 20), 6, 4, "glass", "Z", 20, 1)
    # Twin exhausts on each side, one above the other, sooty, turned down and back.
    for s in (-1, 1):
        for z in (76, 59):
            x, y = 70, side_y(HULL, 70, z)
            tube("exhaust", [(x, s * (y - 6), z), (x, s * (y + 4), z - 1), (x - 4, s * (y + 8), z - 4), (x - 10, s * (y + 9), z - 9)], 5.2, "exhaust", 14)
        # Cabin windows: rounded frames proud of the skin.
        wins = [(-84, 73), (-49, 73)] if s < 0 else []
        for x, z in wins:
            y = (side_y(HULL, x, z - 9) + side_y(HULL, x, z + 9)) / 2
            tilt = math.atan2(side_y(HULL, x, z + 9) - side_y(HULL, x, z - 9), 18)
            R = Matrix.Rotation(-s * tilt, 3, "X")
            box("window frame", (x - 15.5, s * y - 1.2, z - 11.5), (x + 15.5, s * y + 1.2, z + 11.5), "dark", 1.0, R)
            box("window", (x - 13.6, s * y - 1.6, z - 9.6), (x + 13.6, s * y + 1.6, z + 9.6), "glass", 0.7, R)
        # Crew steps, footholds and grab rails up to the high cockpit.
        for z in (54, 70, 84):
            y = side_y(HULL, 44, z)
            tube("cockpit step", [(38, s * (y - 1), z), (38, s * (y + 4), z), (50, s * (y + 4), z), (50, s * (y - 1), z)], 0.9, "steel", 6)
        # The mechanics' walkway under the cockpit, and a belt seam.
        lo, hi = sorted((s * 31, s * 40.5))
        box("walkway", (0, lo, 93), (86, hi, 94.6), "steel", 0.4)
        for x in range(4, 86, 9):
            box("walkway tread", (x, lo, 94.4), (x + 2, hi, 95.2), "dark", 0)
        for a, b in ([(-128, 108)] if s < 0 else [(-128, DOOR[0] - DOOR[1] + DOOR[0] - 8), (DOOR[1] + 4, 108)]):
            tube("belt seam", [(a + (b - a) * k / 24, s * (side_y(HULL, a + (b - a) * k / 24, 66) + 0.1), 66) for k in range(25)], 0.55, "white", 5)

    # The open door: slid aft on its rails, against the skin.
    x0, x1, z0, z1 = DOOR
    slide = x1 - x0 + 3
    rows = 9
    rings = []
    bm = bmesh.new()
    for off in (1.4, 3.6):
        rings.append([[bm.verts.new((x, side_y(HULL, x, z0 + (z1 - z0) * k / rows) + off, z0 + (z1 - z0) * k / rows)) for k in range(rows + 1)]
                      for x in (x0 - slide, (x0 + x1) / 2 - slide, x1 - slide)])
    for g in rings:
        for a, b in zip(g, g[1:]):
            for k in range(rows):
                bm.faces.new((a[k], a[k + 1], b[k + 1], b[k]))
    edge = lambda g: [r[0] for r in g] + g[-1][1:] + [r[-1] for r in reversed(g[:-1])] + list(reversed(g[0][1:-1]))
    e0, e1 = edge(rings[0]), edge(rings[1])
    for i in range(len(e0)):
        j = (i + 1) % len(e0)
        bm.faces.new((e0[i], e0[j], e1[j], e1[i]))
    from_bm("sliding door", bm, ["orange"])
    dy = side_y(HULL, -94, 80) + 3.6
    box("door window frame", (-109, dy - 1.6, 64), (-79, dy + 1, 86), "dark", 1.0)
    box("door window", (-107, dy - 2, 66), (-81, dy + 1.5, 84), "glass", 0.7)
    for z in (z0 - 1.5, z1 + 1.5):
        tube("door rail", [(x, side_y(HULL, x, z) + 1.6, z) for x in range(x0 - slide - 4, x1 + 5, 8)], 1.0, "steel", 6)
    for x in (x0, x1):
        tube("door frame", [(x, side_y(HULL, x, z0 + (z1 - z0) * k / 8) + 0.3, z0 + (z1 - z0) * k / 8) for k in range(9)], 1.2, "yellow", 6)
    box("door sill", (x0, 25, z0 - 2), (x1, 35, z0 + 0.4), "yellow", 0.4)
    tube("cabin step", [(-45, 27, 25), (-45, 41, 15), (-7, 41, 15), (-7, 27, 25)], 1.4, "steel", 8)

    # Cabin: floor, the troop bench along the far wall, a stretcher and grab rail.
    box("cabin floor", (cx0, -25.9, cz0), (cx1, 26, cz0 + 1.2), "dark", 0)
    box("bench seat", (-96, -25, 50), (10, -9, 52.5), "cloth", 0.8)
    box("bench back", (-96, -25.8, 56), (10, -23.4, 74), "cloth", 0.8)
    for x in range(-90, 10, 24):
        tube("bench leg", [(x, -11, 35), (x, -11, 50)], 0.9, "steel", 6)
    box("stretcher", (-96, -4, 42), (-64, 20, 45), "cloth", 1.0)
    for y in (-4, 20):
        tube("stretcher pole", [(-99, y, 43.5), (-60, y, 43.5)], 1.0, "steel", 6)
        for x in (-90, -70):
            tube("stretcher leg", [(x, y, 35), (x, y, 43)], 0.8, "steel", 6)
    tube("cabin grab rail", [(-98, 6, 93), (12, 6, 93)], 0.9, "yellow", 6)

    # Rescue hoist over the door.
    tube("hoist arm", [(-25, 24, 106), (-25, 42, 116), (-25, 53, 116)], 2.2, "yellow", 8)
    tube("hoist brace", [(-9, 26, 105), (-23, 47, 115.5)], 1.2, "yellow", 6)
    disc("hoist drum", (-25, 51, 111), 5, 5.5, "steel", "X", 20, 1)
    tube("hoist cable", [(-25, 51, 106), (-25, 51, 99)], 0.4, "dark", 6)
    tube("hoist hook", [(-25, 51, 99), (-25, 53, 97), (-25, 52, 94.5), (-25, 49.5, 95.5)], 0.7, "yellow", 6)

    # Main gear: wheels on V struts with a shock leg; the tail wheel.
    for s in (-1, 1):
        w = (29, s * 72, 14)
        disc("tyre", w, 14, 4.5, "rubber", "Y", 32, 2.6)
        disc("wheel hub", w, 7, 5, "white", "Y", 20, 0.8)
        tube("axle", [(29, s * 61, 15), (29, s * 77, 14)], 1.8, "steel", 8)
        tube("gear leg", [(29, s * 63, 15), (52, s * 26, 27)], 2.6, "steel", 10)
        tube("gear leg", [(29, s * 63, 15), (10, s * 26, 27)], 2.2, "steel", 10)
        tube("shock leg", [(29, s * 63, 15), (27, s * 51, 50), (24, s * 37, 90)], 3, "white", 12, [2.0, 2.0, 3.0])
    disc("tail tyre", (-306, 0, 9), 9, 3, "rubber", "Y", 24, 1.6)
    disc("tail hub", (-306, 0, 9), 4, 3.4, "white", "Y", 16, 0.5)
    for s in (-1, 1):
        tube("tail fork", [(-306, s * 4.4, 9), (-301, s * 4.4, 19), (-297, 0, 26)], 1.1, "steel", 8)
    tube("tail leg", [(-297, 0, 25), (-289, 0, 48)], 2.4, "steel", 10)
    tube("tail leg brace", [(-298, 0, 24), (-262, 0, 40)], 1.5, "steel", 8)

    # Tail pylon, swept up, with a stabiliser and the tail rotor's gearbox.
    def fin(name, a, b, m, flat=False):
        """Tapered aerofoil from station a to b: (x lead, x trail, z or y, half thickness)."""
        rings = []
        for t in (0, 0.33, 0.66, 1):
            lead, trail, h, th = (a[i] + (b[i] - a[i]) * t for i in range(4))
            c = lead - trail
            prof = FIN + [(u, -v) for u, v in reversed(FIN[1:-1])]
            rings.append([Vector((lead - u * c, h, 97 + v * th) if flat else (lead - u * c, v * th, h)) for u, v in prof])
        return loft(name, rings, [m], 30)
    fin("tail pylon", (*FIN_LOW, 8.0), (*FIN_TOP, 5.0), "orange")
    fin("pylon cap", (*FIN_TOP, 5.0), (-389, -422, 148, 2.6), "white")
    fin("stabiliser", (-331, -362, -36, 2.0), (-331, -362, 36, 2.0), "white", True)
    tube("tail gearbox", [(-400, 0, 137), (-400, 13, 137)], 6, "steel", 14, [7, 4.5])

    # Roof: mast fairing, vents, beacon, aerials.
    tube("mast", [(0, 0, 140), (0, 0, 157)], 5, "dark", 16, [7.5, 5])
    for s in (-1, 1):
        disc("navigation light", (98, s * (side_y(HULL, 98, 80) + 1), 80), 2.2, 1.6, "glass", "Y", 12, 0.5)
    disc("beacon", (-160, 0, 107), 3.4, 3.5, "glass", "Z", 16, 1.2)
    tube("whip aerial", [(-215, 0, 97), (-222, 0, 133)], 0.6, "dark", 5, [0.8, 0.3])
    for s in (-1, 1):
        out = [(x, s * (side_y(HULL, x, 84) + 5), 86) for x in (-135, -185, -235)]
        tube("wire aerial", out, 0.35, "dark", 4)
        for x, y, z in out:
            tube("aerial post", [(x, y - s * 6, z - 2), (x, y, z)], 0.6, "steel", 5)
    # Lettering wrapped onto the skin, painted (it takes the same wear): RESCUE on the tail boom, the rig's 56 on the pylon.
    for s in (-1, 1):
        lettering("RESCUE", 16, s, (-196, 69), "white", lambda x, z: side_y(HULL, x, z))
        lettering("56", 13, s, (-377, 105), "white", pylon_y)

    # Collision: plain boxes. The cabin stays closed to players (one solid hull), so nobody gets stuck inside.
    for lo, hi in [((-130, -38, 22), (85, 38, 110)), ((85, -36, 20), (149, 36, 94)), ((-115, -32, 110), (78, 32, 146)),
                   ((-245, -26, 28), (-130, 26, 106)), ((-366, -12, 36), (-245, 12, 94)), ((-426, -7, 60), (-322, 7, 146)),
                   ((14, 26, 0), (44, 77, 28)), ((14, -77, 0), (44, -26, 28)), ((-316, -6, 0), (-292, 6, 42))]:
        box("body_col", lo, hi, "steel", 0)


FIN = [(0, 0), (.03, .55), (.12, .9), (.3, 1), (.6, .7), (.95, .15), (1, 0)]   # half section: chord, thickness


FIN_LOW, FIN_TOP = (-313, -371, 56), (-383, -424, 143)   # leading edge, trailing edge, height


def pylon_y(x, z):
    t = (z - FIN_LOW[2]) / (FIN_TOP[2] - FIN_LOW[2])
    lead, trail, th = FIN_LOW[0] + (FIN_TOP[0] - FIN_LOW[0]) * t, FIN_LOW[1] + (FIN_TOP[1] - FIN_LOW[1]) * t, 8 - 3 * t
    u = min(1, max(0, (lead - x) / (lead - trail)))
    for (a, p), (b, q) in zip(FIN, FIN[1:]):
        if a <= u <= b:
            return th * (p + (q - p) * (u - a) / (b - a))
    return 0


def lettering(text, height, s, at, m, skin):
    """Text as a thin mesh laid on the skin of side s (1 left, -1 right), centred on (x, z)."""
    cu = bpy.data.curves.new("txt", "FONT")
    cu.body, cu.size, cu.align_x, cu.align_y, cu.space_character = text, height * 1.38, "CENTER", "CENTER", 1.12
    cu.offset = 0.35
    tmp = bpy.data.objects.new("txt", cu)
    bpy.context.scene.collection.objects.link(tmp)
    bm = bmesh.new()
    bm.from_mesh(tmp.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh())
    bpy.data.objects.remove(tmp)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    for axis, lim in ((0, 80), (1, 12)):
        no = [0, 0, 0]
        no[axis] = 1
        for k in range(-lim, lim + 1, 4):
            bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=[k * n for n in no], plane_no=no)
    for v in bm.verts:            # read from outside: on the left side (seen towards -Y) forward is to the viewer's left
        x, z = at[0] - s * v.co.x, at[1] + v.co.y
        v.co = (x, s * (skin(x, z) + 0.3), z)
    ob = from_bm("lettering", bm, [m], 0)
    me = ob.data
    if me.polygons and sum(p.normal.y * s * p.area for p in me.polygons) < 0:
        me.flip_normals()
    return ob


def side_top(st, x):
    return hull_at(st, x)[2]


def rotor(z=0.0):
    """Main rotor: 4 drooping blades on an articulated hub."""
    o = Vector((0, 0, z))
    disc("rotor hub", o, 11, 4, "steel", "Z", 24, 1.5)
    disc("rotor cap", o + Vector((0, 0, 6)), 7, 3, "dark", "Z", 20, 1.5)
    disc("swash plate", o - Vector((0, 0, 12)), 9, 1.4, "steel", "Z", 24, 0.5)
    for q in range(4):
        R = Matrix.Rotation(math.radians(45 + 90 * q), 3, "Z")
        at = lambda x, y, h: o + R @ Vector((x, y, h))
        tube("blade cuff", [at(9, 0, 0), at(24, 0, 0), at(40, 0, .6)], 3, "dark", 10, [4, 3.4, 2.2])
        tube("pitch link", [at(8, 6, -12), at(14, 6, 0)], 0.8, "steel", 6)
        rings = []
        for k in range(13):
            r = 34 + (330 - 34) * k / 12
            droop = -13 * (k / 12) ** 2
            tw = math.radians(8 - 8 * k / 12)
            c = 17 if k else 12
            prof = [(.25, 0), (.2, .055), (.05, .075), (-.3, .045), (-.75, 0), (-.3, -.03), (.05, -.045), (.2, -.04)]
            rings.append([at(r, (u * math.cos(tw) - v * math.sin(tw)) * c, droop + (u * math.sin(tw) + v * math.cos(tw)) * c) for u, v in prof])
        tip = lambda c, R=R: 1 if (R.inverted() @ (c - o)).x > 306 else 0
        loft("blade", rings, ["dark", "yellow"], 30, tip)


def tail_rotor(c=(0, 0, 0)):
    c = Vector(c)
    disc("tail hub", c, 5, 3, "steel", "Y", 16, 1)
    for q in range(4):
        R = Matrix.Rotation(math.radians(20 + 90 * q), 3, "Y")
        rings = []
        for k in range(6):
            r = 4 + 50 * k / 5
            w = 2.2 if k == 0 else 4.2
            rings.append([c + R @ Vector((r, th, u)) for u, th in [(w, 0), (w * .5, .7), (-w * .4, .6), (-w, 0), (-w * .4, -.6), (w * .5, -.7)]])
        loft("tail blade", rings, ["dark", "yellow"], 30, lambda p, R=R: 1 if (p - c).length > 44 else 0)


# ---- Assembly: every part is always built, so the shared texture sheet is laid out the same way each time ----
for ob in list(bpy.data.objects):
    if ob.type in {"MESH", "LIGHT", "CAMERA"}:
        bpy.data.objects.remove(ob)
HUB, TAIL_HUB = (0, 0, 162), (-400, 15, 137)
body()
_part = "rotor"
rotor(HUB[2])
_part = "tail_rotor"
tail_rotor(TAIL_HUB)


def join(part):
    obs = [o for o in bpy.data.objects if o.type == "MESH" and o["part"] == part and not o.name.split(".")[0].endswith("_col")]
    bpy.ops.object.select_all(action="DESELECT")
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.object.join()
    obs[0].name = "helicopter_" + part
    return obs[0]


SKIN = [join(p) for p in ("body", "rotor", "tail_rotor")]
bpy.ops.object.select_all(action="DESELECT")
for o in SKIN:
    o.select_set(True)
    while o.data.uv_layers:
        o.data.uv_layers.remove(o.data.uv_layers[0])
    o.data.uv_layers.new(name="UVMap")
bpy.context.view_layer.objects.active = SKIN[0]
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=0.0012, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
bpy.ops.object.mode_set(mode="OBJECT")


# ---- The surface: worn aircraft paint, as nodes over the model's own coordinates ----
class Nodes:
    def __init__(self, m):
        m.use_nodes = True
        self.t = m.node_tree
        self.t.nodes.clear()

    def n(self, kind, **kw):
        x = self.t.nodes.new(kind)
        for k, v in kw.items():
            setattr(x, k, v)
        return x

    def put(self, sock, v):
        if isinstance(v, bpy.types.NodeSocket):
            self.t.links.new(v, sock)
        elif v is not None:
            sock.default_value = v

    def m(self, op, a, b=None, c=None, clamp=False):
        x = self.n("ShaderNodeMath", operation=op, use_clamp=clamp)
        for s, v in zip(x.inputs, (a, b, c)):
            self.put(s, v)
        return x.outputs[0]

    def step(self, v, lo, hi, a=0.0, b=1.0):
        x = self.n("ShaderNodeMapRange", interpolation_type="SMOOTHSTEP")
        for s, q in zip(x.inputs, (v, lo, hi, a, b)):
            self.put(s, q)
        return x.outputs[0]

    def noise(self, scale, detail=4.0, rough=0.55, off=0.0):
        """Noise with features of about 1/scale inches; scale may differ per axis."""
        sc = scale if isinstance(scale, tuple) else (scale,) * 3
        mp = self.n("ShaderNodeMapping")
        self.put(mp.inputs["Vector"], self.pos)
        mp.inputs["Scale"].default_value = sc
        mp.inputs["Location"].default_value = (off, off * 0.7, off * 1.3)
        x = self.n("ShaderNodeTexNoise")
        self.put(x.inputs["Vector"], mp.outputs[0])
        x.inputs["Scale"].default_value = 1.0
        x.inputs["Detail"].default_value = detail
        x.inputs["Roughness"].default_value = rough
        return x.outputs[0]

    def mix(self, f, a, b):
        x = self.n("ShaderNodeMix", data_type="RGBA")
        col = lambda v: (*v, 1) if isinstance(v, tuple) and len(v) == 3 else v
        for s, v in ((x.inputs[0], f), (x.inputs[6], col(a)), (x.inputs[7], col(b))):
            self.put(s, v)
        return x.outputs[2]

    def scale(self, c, f):
        g = self.n("ShaderNodeCombineColor")
        for i in range(3):
            self.put(g.inputs[i], f)
        x = self.n("ShaderNodeMix", data_type="RGBA", blend_type="MULTIPLY")
        x.inputs[0].default_value = 1
        self.put(x.inputs[6], c)
        self.put(x.inputs[7], g.outputs[0])
        return x.outputs[2]


def surface(m):
    """Colour, (roughness, metalness, occlusion) and bump sockets of one surface."""
    base, metal, rough, kind = MATS[m["surface"]]
    N = Nodes(m)
    M = N.m
    geo = N.n("ShaderNodeNewGeometry")
    N.pos = geo.outputs["Position"]
    xyz = N.n("ShaderNodeSeparateXYZ")
    N.put(xyz.inputs[0], N.pos)
    x, y, z = xyz.outputs
    nxyz = N.n("ShaderNodeSeparateXYZ")
    N.put(nxyz.inputs[0], geo.outputs["Normal"])
    up = nxyz.outputs[2]
    ao = N.n("ShaderNodeAmbientOcclusion", samples=16)
    ao.inputs["Distance"].default_value = 16
    ao = ao.outputs["AO"]
    big, mid, fine = N.noise(0.02, 3), N.noise(0.13, 5), N.noise(0.9, 4, 0.6)
    col = N.n("ShaderNodeRGB")
    col.outputs[0].default_value = (*base, 1)
    col = col.outputs[0]
    r, mt, h = rough, metal, 0.0

    # Edge wear: where a rounded copy of the normal leaves the true one, broken up by noise.
    bev = N.n("ShaderNodeBevel", samples=8)
    bev.inputs["Radius"].default_value = 0.7
    dot = N.n("ShaderNodeVectorMath", operation="DOT_PRODUCT")
    N.put(dot.inputs[0], bev.outputs[0])
    N.put(dot.inputs[1], geo.outputs["Normal"])
    edge = M("MULTIPLY", N.step(M("SUBTRACT", 1.0, dot.outputs["Value"]), 0.01, 0.10), N.step(ao, 0.35, 0.65))

    if kind == "paint" and m["surface"] in ("orange", "white"):
        # Sheet panels: seams every 38 along the aircraft and at frame heights, a rivet row each side, a lap step.
        fx = M("SUBTRACT", M("PINGPONG", M("ADD", x, 500.0), 19.0), 0.0)
        dx = fx
        lines = [34.0, 58.0, 84.0, 104.0, 127.0, 154.0]
        dz = M("ABSOLUTE", M("SUBTRACT", z, lines[0]))
        for q in lines[1:]:
            dz = M("MINIMUM", dz, M("ABSOLUTE", M("SUBTRACT", z, q)))
        steep = N.step(M("ABSOLUTE", up), 0.75, 0.55)         # heights only make seams on the sides
        seam = M("MAXIMUM", N.step(dx, 0.26, 0.10), M("MULTIPLY", N.step(dz, 0.26, 0.10), steep))
        cell = lambda v, s: M("SUBTRACT", M("PINGPONG", v, s / 2), 0.0)
        dot2 = lambda a, b: N.step(M("SQRT", M("ADD", M("MULTIPLY", a, a), M("MULTIPLY", b, b))), 0.36, 0.20)
        around = M("ADD", z, M("MULTIPLY", M("ABSOLUTE", y), M("SUBTRACT", 1.0, steep)))
        rivet = M("MAXIMUM", dot2(M("SUBTRACT", dx, 1.3), cell(around, 2.4)),
                  M("MULTIPLY", dot2(M("SUBTRACT", dz, 1.3), cell(x, 2.4)), steep))
        # Each panel its own shade, as repaints and replaced sheets leave it.
        wn = N.n("ShaderNodeTexWhiteNoise", noise_dimensions="2D")
        cv = N.n("ShaderNodeCombineXYZ")
        N.put(cv.inputs[0], M("FLOOR", M("DIVIDE", M("ADD", x, 500.0), 38.0)))
        N.put(cv.inputs[1], M("FLOOR", M("DIVIDE", M("ADD", z, 16.0), 25.0)))
        N.put(wn.inputs["Vector"], cv.outputs[0])
        shade = M("ADD", 0.88, M("MULTIPLY", wn.outputs[0], 0.18))
        col = N.scale(col, shade)
        col = N.mix(M("MULTIPLY", N.step(up, 0.2, 0.95), M("MULTIPLY", big, 0.38)), col, tuple(0.55 * c + 0.25 for c in base))   # sun-bleached top
        r = M("ADD", r, M("MULTIPLY", M("SUBTRACT", wn.outputs[0], 0.5), 0.12))
        col = N.mix(M("MULTIPLY", seam, 0.72), col, (0.025, 0.022, 0.018))
        # Thin sheet over frames is never flat: shallow dents between the seams.
        dent = M("MULTIPLY", N.noise((0.075, 0.075, 0.095), 1.0, 0.4, 7), 0.34)
        h = M("ADD", M("ADD", dent, M("MULTIPLY", rivet, 0.05)), M("MULTIPLY", seam, -0.10))
        near = N.step(M("MINIMUM", dx, M("ADD", dz, M("MULTIPLY", M("SUBTRACT", 1.0, steep), 50.0))), 2.6, 0.4)
        edge = M("MAXIMUM", edge, M("MULTIPLY", near, M("MULTIPLY", N.step(N.noise(0.030, 3, 0.55, 21), 0.44, 0.66), 0.74)))
    else:
        h = M("MULTIPLY", N.noise(0.5, 3), 0.02)

    if kind == "paint":
        # Chips to the yellow-green primer, their middles down to aluminium; fine scratches.
        cn = M("ADD", M("MULTIPLY", N.noise(0.75, 6, 0.68, 3), 0.65), M("MULTIPLY", N.noise(0.09, 2, 0.5, 11), 0.35))
        lvl = M("ADD", cn, M("MULTIPLY", edge, 0.19))
        chip, bare = N.step(lvl, 0.655, 0.675), N.step(lvl, 0.685, 0.70)
        col = N.mix(chip, col, (0.20, 0.19, 0.075))
        col = N.mix(bare, col, (0.42, 0.42, 0.41))
        r = M("ADD", M("ADD", r, M("MULTIPLY", M("SUBTRACT", mid, 0.5), 0.42)), M("MULTIPLY", M("SUBTRACT", fine, 0.5), 0.16))
        r = M("ADD", M("MULTIPLY", r, M("SUBTRACT", 1.0, chip)), M("MULTIPLY", chip, 0.5))
        mt = M("MULTIPLY", bare, 0.9)
        h = M("SUBTRACT", h, M("MULTIPLY", chip, 0.035))
    elif kind == "metal":
        col = N.scale(col, M("ADD", 0.62, M("MULTIPLY", mid, 0.76)))
        rust = N.step(M("ADD", N.noise(0.35, 6, 0.65, 5), M("MULTIPLY", M("SUBTRACT", 1.0, ao), 0.16)), 0.60, 0.70)
        col = N.mix(M("MULTIPLY", rust, 0.75), col, (0.13, 0.050, 0.020))
        r = M("ADD", M("ADD", r, M("MULTIPLY", M("SUBTRACT", mid, 0.5), 0.5)), M("MULTIPLY", rust, 0.35))
        mt = M("MULTIPLY", metal, M("SUBTRACT", 1.0, rust))
    elif kind == "plain":
        col = N.scale(col, M("ADD", 0.6, M("MULTIPLY", mid, 0.9)))
        r = M("ADD", r, M("MULTIPLY", M("SUBTRACT", mid, 0.5), 0.2))

    # Dirt: soot swept back from the exhausts, rain streaks down the sides, grime in corners and towards the belly.
    streak = N.noise((0.42, 0.42, 0.028), 5, 0.6, 2)
    back = N.step(x, 70.0, 56.0)
    soot = M("MULTIPLY", M("MULTIPLY", back, N.step(x, -95.0, 48.0)),
             N.step(M("ABSOLUTE", M("SUBTRACT", z, M("ADD", 60.0, M("MULTIPLY", M("SUBTRACT", 60.0, x), 0.04)))), 21.0, 3.0))
    soot = M("MULTIPLY", M("MULTIPLY", soot, N.step(M("ABSOLUTE", y), 27.0, 34.0)), M("ADD", 0.55, M("MULTIPLY", N.noise((0.03, 0.2, 0.22), 5, 0.6, 9), 0.9)))
    low = N.step(z, 74.0, 14.0)
    side = N.step(M("ABSOLUTE", up), 0.95, 0.6)
    grime = M("ADD", M("MULTIPLY", M("MULTIPLY", N.step(streak, 0.50, 0.76), side), 0.42), M("MULTIPLY", N.step(ao, 0.86, 0.30), 0.62))
    grime = M("ADD", grime, M("MULTIPLY", low, M("MULTIPLY", N.step(mid, 0.36, 0.74), 0.40)))
    grime = M("ADD", grime, M("MULTIPLY", N.step(big, 0.50, 0.75), 0.12), clamp=True)
    if kind == "glass":     # panes stay clear in the middle, salt and dust at the rim and in streaks
        grime = M("ADD", M("MULTIPLY", N.step(ao, 0.92, 0.45), 0.35), M("MULTIPLY", N.step(streak, 0.5, 0.8), 0.16), clamp=True)
        col = N.mix(grime, col, (0.17, 0.165, 0.15))
        r = M("ADD", M("ADD", r, M("MULTIPLY", grime, 0.6)), M("MULTIPLY", N.step(mid, 0.4, 0.8), 0.08))
    else:
        col = N.mix(M("MULTIPLY", grime, 0.8), col, (0.055, 0.043, 0.030))
        col = N.mix(M("MULTIPLY", soot, 0.92, clamp=True), col, (0.012, 0.011, 0.010))
        dirt = M("MAXIMUM", grime, soot)
        r = M("ADD", M("MULTIPLY", r, M("SUBTRACT", 1.0, M("MULTIPLY", dirt, 0.6))), M("MULTIPLY", dirt, 0.52))
        mt = M("MULTIPLY", mt, M("SUBTRACT", 1.0, M("MULTIPLY", dirt, 0.7)))
    orm = N.n("ShaderNodeCombineColor")
    N.put(orm.inputs[0], M("MAXIMUM", M("MINIMUM", r, 0.97), 0.05))
    N.put(orm.inputs[1], mt)
    N.put(orm.inputs[2], ao)
    bump = N.n("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 1.0
    bump.inputs["Distance"].default_value = 1.0
    N.put(bump.inputs["Height"], h)
    return N, col, orm.outputs[0], bump.outputs[0]


def bake(out, size):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    try:   # the GPU when Cycles can use it
        pref = bpy.context.preferences.addons["cycles"].preferences
        for kind in ("OPTIX", "CUDA", "HIP", "ONEAPI", "METAL"):
            try:
                pref.compute_device_type = kind
            except TypeError:
                continue
            pref.refresh_devices()
            if any(d.type == kind for d in pref.devices):
                for d in pref.devices:
                    d.use = d.type == kind
                sc.cycles.device = "GPU"
                break
    except Exception as e:
        print("CPU bake:", e)
    print("BAKE DEVICE", sc.cycles.device)
    sc.cycles.samples = 12
    sc.cycles.use_denoising = False
    imgs = {}
    for k in ("color", "orm", "normal"):
        im = imgs[k] = bpy.data.images.new(k, size, size, alpha=False, float_buffer=(k != "color"))
        im.colorspace_settings.name = "sRGB" if k == "color" else "Non-Color"
    built = []
    for m in _mats.values():
        N, col, orm, nrm = surface(m)
        em, out_n = N.n("ShaderNodeEmission"), N.n("ShaderNodeOutputMaterial")
        dif, img = N.n("ShaderNodeBsdfDiffuse"), N.n("ShaderNodeTexImage")
        N.put(dif.inputs["Normal"], nrm)
        N.t.nodes.active = img
        built.append((N, col, orm, em, dif, out_n, img))
    bpy.ops.object.select_all(action="DESELECT")
    for o in SKIN:
        o.select_set(True)
    for o in bpy.data.objects:
        if o.name.split(".")[0].endswith("_col"):
            o.hide_render = True
    for k in ("color", "orm", "normal"):
        for N, col, orm, em, dif, out_n, img in built:
            img.image = imgs[k]
            if k != "normal":
                N.put(em.inputs[0], col if k == "color" else orm)
            N.t.links.new((dif if k == "normal" else em).outputs[0], out_n.inputs[0])
        for i, o in enumerate(SKIN):
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.select_all(action="DESELECT")
            o.select_set(True)
            bpy.ops.object.bake(type="NORMAL" if k == "normal" else "EMIT", margin=max(4, size // 256), use_clear=(i == 0))
        print("BAKED", k, flush=True)

    import numpy as np
    def save(name, px, srgb=False):
        im = bpy.data.images.new(name, px.shape[1], px.shape[0], alpha=False)
        im.colorspace_settings.name = "sRGB" if srgb else "Non-Color"
        im.pixels.foreach_set(px.astype(np.float32).ravel())
        im.filepath_raw, im.file_format = f"{out}/helicopter_{name}.png", "PNG"
        im.save()
    get = lambda k: (lambda a: (imgs[k].pixels.foreach_get(a), a.reshape(size, size, 4))[1])(np.empty(size * size * 4, np.float32))
    save("color", get("color"), True)
    orm = np.clip(get("orm"), 0, 1)
    for i, n in enumerate(("rough", "metal", "ao")):
        g = np.ones_like(orm)
        g[..., :3] = orm[..., i:i + 1]
        if n != "rough":    # broad, soft maps: half size is enough
            g = g.reshape(size // 2, 2, size // 2, 2, 4).mean((1, 3))
        save(n, g)
    save("normal", get("normal"))


def dress(tex):
    """One material with the baked maps, for previews; in a model build only its vmat path counts."""
    m = bpy.data.materials.new("heli_skin")
    m["source_vmat"] = VMAT
    if tex:
        N = Nodes(m)
        p, out = N.n("ShaderNodeBsdfPrincipled"), N.n("ShaderNodeOutputMaterial")
        N.t.links.new(p.outputs[0], out.inputs[0])
        for k, s in (("color", "Base Color"), ("rough", "Roughness"), ("metal", "Metallic"), ("normal", "Normal")):
            i = N.n("ShaderNodeTexImage", image=bpy.data.images.load(f"{tex}/helicopter_{k}.png"))
            i.image.colorspace_settings.name = "sRGB" if k == "color" else "Non-Color"
            v = i.outputs[0]
            if k == "normal":
                nm = N.n("ShaderNodeNormalMap")
                N.put(nm.inputs["Color"], v)
                v = nm.outputs[0]
            N.put(p.inputs[s], v)
    for o in SKIN:
        o.data.materials.clear()
        o.data.materials.append(m)
        for q in o.data.polygons:
            q.material_index = 0


def stage():
    """Ground, sun, cloudy sky and camera for the check renders."""
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.samples = 48
    sc.cycles.use_denoising = True
    bpy.ops.mesh.primitive_plane_add(size=4000)
    g = bpy.data.materials.new("ground")
    N = Nodes(g)
    d, o = N.n("ShaderNodeBsdfDiffuse"), N.n("ShaderNodeOutputMaterial")
    d.inputs[0].default_value = (.10, .12, .11, 1)
    N.t.links.new(d.outputs[0], o.inputs[0])
    bpy.context.object.data.materials.append(g)
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
    sun.data.energy, sun.data.angle, sun.data.color = 3.2, 0.03, (1, .86, .7)
    sun.rotation_euler = (math.radians(52), 0, math.radians(150))
    sc.collection.objects.link(sun)
    w = bpy.data.worlds.new("w")     # a cloudy gradient sky, so glossy paint has something to reflect
    sc.world = w
    N = Nodes(w)
    tc = N.n("ShaderNodeTexCoord")
    N.pos = tc.outputs["Generated"]
    s = N.n("ShaderNodeSeparateXYZ")
    N.put(s.inputs[0], N.pos)
    sky = N.mix(N.step(s.outputs[2], -0.05, 0.6), (.62, .60, .60), (.16, .23, .36))
    sky = N.mix(N.step(N.noise((3.0, 3.0, 7.0), 5), 0.45, 0.7), sky, (.70, .70, .72))
    bg, o = N.n("ShaderNodeBackground"), N.n("ShaderNodeOutputWorld")
    N.put(bg.inputs[0], sky)
    bg.inputs[1].default_value = 0.8
    N.t.links.new(bg.outputs[0], o.inputs[0])
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    cam.data.clip_end = 20000
    sc.collection.objects.link(cam)
    sc.camera = cam


def preview(out):
    vis = [o for o in SKIN]
    tris = sum(len(p.vertices) - 2 for o in vis for p in o.data.polygons)
    pts = [o.matrix_world @ v.co for o in vis for v in o.data.vertices]
    print("TRIS", tris, "BOUNDS", [round(min(p[i] for p in pts), 1) for i in range(3)], [round(max(p[i] for p in pts), 1) for i in range(3)])
    for o in bpy.data.objects:
        if o.name.split(".")[0].endswith("_col"):
            o.hide_render = True
    stage()
    sc, cam = bpy.context.scene, bpy.context.scene.camera
    sc.render.resolution_x, sc.render.resolution_y = 1200, 700
    for name, pos, tgt, lens in [("front_left", (430, 330, 100), (0, 0, 80), 38), ("left", (-90, 1100, 110), (-90, 0, 95), 50),
                                 ("rear_right", (-560, -430, 170), (-120, 0, 95), 38), ("door", (20, 190, 64), (-20, 0, 74), 24)]:
        cam.location = pos
        cam.data.lens = lens
        cam.rotation_euler = (Vector(tgt) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()
        sc.render.filepath = f"{out}/helicopter_{name}.png"
        bpy.ops.render.render(write_still=True)


# ---- Flight: straight down and straight up beside the pad's own column of air, so that any place with open sky will do.
# It comes and goes sideways only above CLEAR, over whatever stands around the pad. ----
FPS, ROTOR, TAIL = 30, 30, 72     # degrees a frame: whole turns in every clip, so the clips join without a jump
CLIPS = {"landing": 360, "idle": 60, "takeoff": 420}
DOWN = 11.4                       # seconds: wheels on the deck
CLEAR = 1200                      # height above which it flies sideways


def ease(t, a, b):
    u = min(1.0, max(0.0, (t - a) / (b - a)))
    return u * u * (3 - 2 * u)


def track(clip, t):
    """Where the mast's foot is: x ahead, y left, z up from the parked spot."""
    if clip == "landing":
        # Over the pad at 5 s, still CLEAR above it; then down, slower and slower, the last 90 at walking pace.
        far = max(0.0, 1 - t / 5.0)
        fall = min(1.0, max(0.0, (t - 3.4) / 6.0))
        fall = fall * fall * (3 - 2 * fall)
        return Vector((-4200 * far ** 1.8, -900 * far ** 2.2, CLEAR * (1 - fall) + 500 * far ** 1.5 + 90 * (1 - ease(t, 8.6, DOWN))))
    if clip == "takeoff":
        up = CLEAR * ease(t, 0.3, 7.5)
        u = max(0.0, t - 5.6)
        return Vector((70 * u ** 2 * ease(u, 0, 2.0), -6 * u ** 2.6 * ease(u, 0, 3), up + 30 * u ** 1.7))
    return Vector((0, 0, 0))


def pose(clip, t):
    """The airframe's matrix: on its track, nose along the way it flies, leaning as a helicopter must to speed up, brake and turn."""
    d = 0.1
    at = track(clip, t)
    v0, v1 = (at - track(clip, t - d)) / d, (track(clip, t + d) - at) / d
    v, a = (v0 + v1) / 2, (v1 - v0) / d
    fast = ease(v.xy.length, 60, 420)
    yaw = math.atan2(v.y, max(v.x, 1.0)) * fast
    ahead = a.x * math.cos(yaw) + a.y * math.sin(yaw)
    aside = -a.x * math.sin(yaw) + a.y * math.cos(yaw)
    air = ease(at.z, 4, 60)
    lean = lambda g, top: max(-top, min(top, math.degrees(math.atan2(g, 386))))
    pitch = air * (lean(ahead, 13) + 0.7 * math.sin(1.9 * t))
    roll = air * (-lean(aside, 16) + 0.9 * math.sin(1.3 * t + 1))
    c = Matrix.Translation((0, 0, 90))
    R = Matrix.Rotation(yaw, 4, "Z") @ Matrix.Rotation(math.radians(pitch), 4, "Y") @ Matrix.Rotation(math.radians(roll), 4, "X")
    settle = -1.6 * ease(t, DOWN - 0.15, DOWN + 0.1) * (1 - ease(t, DOWN + 0.1, DOWN + 0.55)) if clip == "landing" else 0.0
    return Matrix.Translation(at + Vector((0, 0, settle))) @ c @ R @ c.inverted()


def rig():
    for o in [o for o in bpy.data.objects if o.name.split(".")[0].endswith("_col")]:
        bpy.data.objects.remove(o)      # flying it has no collision; the map keeps a clip box where it parks
    bpy.context.scene.render.fps = FPS
    arm = bpy.data.armatures.new("helicopter_skeleton")
    ob = bpy.data.objects.new("helicopter_rig", arm)
    bpy.context.scene.collection.objects.link(ob)
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    heads = {"root": (0, 0, 0), "rotor": HUB, "tail_rotor": TAIL_HUB}
    for n, h in heads.items():
        b = arm.edit_bones.new(n)
        b.head, b.tail = h, Vector(h) + Vector((0, 0, 20))
        if n != "root":
            b.parent = arm.edit_bones["root"]
    bpy.ops.object.mode_set(mode="OBJECT")
    for o in SKIN:
        bone = {"body": "root"}.get(o["part"], o["part"])
        o.vertex_groups.new(name=bone).add(range(len(o.data.vertices)), 1.0, "REPLACE")
        o.modifiers.new("Skeleton", "ARMATURE").object = ob
        o.parent = ob
    ob.animation_data_create()
    rest = {n: arm.bones[n].matrix_local.copy() for n in heads}
    clips = dict(CLIPS)
    # actor_build is written for walkers and insists on these two names: short copies of idle, never played.
    clips.update(walk=12, turn=12)
    for clip, frames in clips.items():
        act = bpy.data.actions.new(clip)
        act.use_fake_user = True
        ob.animation_data.action = act
        last = {}
        for f in range(frames + 1):
            M = {"root": pose(clip, f / FPS)}
            for n, axis, turn in (("rotor", "Z", ROTOR), ("tail_rotor", "Y", TAIL)):
                h = Matrix.Translation(heads[n])
                M[n] = h @ Matrix.Rotation(math.radians(turn * f % 360), 4, axis) @ h.inverted()
            for n, m in M.items():
                loc, q, _ = (rest[n].inverted() @ m @ rest[n]).decompose()
                if n in last and last[n].dot(q) < 0:
                    q.negate()
                last[n] = q
                b = ob.pose.bones[n]
                b.rotation_mode, b.location, b.rotation_quaternion = "QUATERNION", loc, q
                b.keyframe_insert("location", frame=f + 1)
                b.keyframe_insert("rotation_quaternion", frame=f + 1)
    return ob


def flight_check(out):
    """Poses for the clearance test, and a strip of frames of the flight as it is keyed."""
    import json
    ob = rig()
    for c in CLIPS:
        for t in (0, CLIPS[c] / FPS):
            print("END", c, round(t, 2), [round(v, 2) for v in track(c, t)])
    data = {c: [[list(r) for r in pose(c, f / FPS)] for f in range(0, CLIPS[c] + 1, 3)] for c in CLIPS}
    json.dump(data, open(f"{out}/flight.json", "w"))
    stage()
    sc = bpy.context.scene
    sc.cycles.samples = 12
    sc.render.resolution_x, sc.render.resolution_y = 640, 400
    cam = sc.camera
    cam.data.lens = 24
    for clip, secs in (("landing", (1.5, 4, 6, 7.5, 9.5, 12)), ("takeoff", (0, 2.5, 5, 7, 9, 12))):
        ob.animation_data.action = bpy.data.actions[clip]
        for s in secs:
            sc.frame_set(round(s * FPS) + 1)
            at = (ob.matrix_world @ ob.pose.bones["root"].matrix).translation + Vector((0, 0, 90))
            cam.location = (260, 900, 66)      # a player's eye, west of the pad
            cam.rotation_euler = (at - cam.location).to_track_quat("-Z", "Y").to_euler()
            cam.data.lens = min(110, max(20, (at - cam.location).length / 42))
            sc.render.filepath = f"{out}/{clip}_{s}.png"
            bpy.ops.render.render(write_still=True)


if __name__ == "__main__" and "--" in sys.argv:
    args = sys.argv[sys.argv.index("--") + 1:]
    if args[0] == "bake":
        bake(args[1], int(args[2]))
    dress(args[1])
    if args[0] == "flight":
        flight_check(args[-1])
    else:
        preview(args[-1])
elif __name__ == "__actor__":   # actor_build
    dress(None)
    rig()
else:                       # model_build
    dress(None)
    if PART != "all":       # one part alone, its hub at the origin
        for o in SKIN:
            if o["part"] != PART:
                bpy.data.objects.remove(o)
            elif PART != "body":
                o.data.transform(Matrix.Translation(-Vector(HUB if PART == "rotor" else TAIL_HUB)))
        if PART != "body":
            for o in [o for o in bpy.data.objects if o.name.split(".")[0].endswith("_col")]:
                bpy.data.objects.remove(o)
