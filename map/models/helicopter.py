# The rescue helicopter on the helideck: our own model of a Wessex-type SAR helicopter (the original's was a Wessex),
# built from measurements only. Blender script for cs2-map-mcp's model_build; also runs alone for previews:
#   blender -b --factory-startup -P map/models/helicopter.py -- <out dir>      -> helicopter_<view>.png
# Author space: CS2 inches, nose +X, left +Y, deck at z 0, the rotor mast on x = y = 0.
# PARAMS["part"]: "all" (default) | "body" | "rotor" (main rotor, hub at the origin) | "tail_rotor" (hub at the origin).
import math
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

P = globals().get("PARAMS") or {}
PART = P.get("part", "all")

MATS = {  # name: (vmat, preview colour, metallic, roughness)
    "orange": ("materials/mcp/rig_heli_orange/rig_heli_orange.vmat", (0.62, 0.13, 0.03), 0.0, 0.45),
    "white": ("materials/mcp/rig_paint_white/rig_paint_white.vmat", (0.72, 0.71, 0.67), 0.0, 0.45),
    "yellow": ("materials/mcp/rig_paint_yellow/rig_paint_yellow.vmat", (0.75, 0.5, 0.05), 0.0, 0.5),
    "steel": ("materials/metal/hr_metal/hr_metal_panel_001.vmat", (0.28, 0.29, 0.30), 0.7, 0.45),
    "dark": ("materials/models/props/de_train/hr_train_s2/train_steel/train_steel_beams_rusted_01.vmat", (0.05, 0.05, 0.055), 0.4, 0.6),
    "glass": ("materials/mcp/ref_glass/ref_glass.vmat", (0.03, 0.05, 0.06), 0.0, 0.08),
    "rubber": ("materials/vehicle/rubbertrainfloor001a.vmat", (0.02, 0.02, 0.02), 0.0, 0.85),
    "cloth": ("materials/pbr_defaults/default_cloth001.vmat", (0.16, 0.05, 0.03), 0.0, 0.9),
}
_mats = {}


def mat(name):
    if name not in _mats:
        vmat, col, metal, rough = MATS[name]
        m = bpy.data.materials.new("heli_" + name)
        m["source_vmat"] = vmat
        m.diffuse_color = (*col, 1)
        m.use_nodes = True
        b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        b.inputs["Base Color"].default_value = (*col, 1)
        b.inputs["Metallic"].default_value = metal
        b.inputs["Roughness"].default_value = rough
        _mats[name] = m
    return _mats[name]


def link(name, me, mats, smooth=35):
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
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
HULL = [(228, 60, 74, 7, 2.0), (224, 48, 86, 21, 2.0), (212, 36, 97, 35, 2.1), (190, 28, 104, 45, 2.3), (155, 24, 108, 50, 2.6),
        (100, 22, 112, 52, 3.0), (0, 22, 114, 52, 3.2), (-70, 24, 114, 50, 3.0), (-125, 36, 114, 42, 2.7), (-200, 58, 114, 29, 2.4),
        (-290, 78, 114, 18, 2.2), (-372, 92, 115, 11, 2.1)]
COCKPIT = [(168, 96, 108, 34, 2.4), (156, 94, 124, 39, 2.6), (138, 92, 142, 42, 2.8), (112, 92, 149, 43, 3.0), (72, 92, 149, 42, 3.0),
           (56, 92, 146, 38, 2.8), (-20, 92, 142, 27, 2.5), (-80, 92, 130, 18, 2.3), (-130, 92, 112, 8, 2.1)]
DOOR = (6, 72, 34, 100)   # x0, x1, z0, z1 of the open cabin door, left side (the escape zone's side)


def hull_at(st, x):
    """Section parameters at x."""
    s = smooth_stations(st, 4.0)
    return min(s, key=lambda r: abs(r[0] - x))


def side_y(st, x, z):
    """Half width of the skin at (x, z)."""
    _, z0, z1, w, n = hull_at(st, x)
    q = min(1.0, abs((z - (z0 + z1) / 2) / ((z1 - z0) / 2)))
    return w * (1 - q ** n) ** (1 / n)


def body():
    # Orange over a white belly, split by a line that climbs along the tail.
    belly = lambda c: 1 if c.z < 50 + max(0.0, -c.x - 60) * 0.18 else 0
    hull = loft("hull", [section(*s, sides=48) for s in smooth_stations(HULL)], ["orange", "white", "steel"])
    bm = bmesh.new()   # cut the skin along the paint line, so the colours meet on a clean edge
    bm.from_mesh(hull.data)
    every = lambda: bm.verts[:] + bm.edges[:] + bm.faces[:]
    bmesh.ops.bisect_plane(bm, geom=every(), plane_co=(-60, 0, 0), plane_no=(1, 0, 0))
    for fore, no in ((True, (0, 0, 1)), (False, (0.18, 0, 1))):
        fs = [f for f in bm.faces if (f.calc_center_median().x > -60) == fore]
        geom = list({v for f in fs for v in f.verts}) + list({e for f in fs for e in f.edges}) + fs
        bmesh.ops.bisect_plane(bm, geom=geom, plane_co=(-60, 0, 50), plane_no=no)
    for f in bm.faces:
        f.material_index = belly(f.calc_center_median())
    bm.to_mesh(hull.data)
    bm.free()
    # The cabin: hollowed out through the open door.
    cx0, cx1, cz0, cz1 = -62, 88, 34, 102
    for lo, hi in [((cx0, -45, cz0), (cx1, 45, cz1)), ((DOOR[0], 30, DOOR[2]), (DOOR[1], 70, DOOR[3]))]:
        cut = box("cut", lo, hi, "steel", 0)
        mod = hull.modifiers.new("cut", "BOOLEAN")
        mod.operation, mod.solver, mod.object = "DIFFERENCE", "EXACT", cut
        bpy.context.view_layer.objects.active = hull
        bpy.ops.object.modifier_apply(modifier=mod.name)
        bpy.data.objects.remove(cut)
    for p in hull.data.polygons:   # the cavity's flat walls are the only faces that sit on its planes
        c = p.center
        if cx0 - .1 <= c.x <= cx1 + .1 and abs(c.y) <= 45.1 and cz0 - .1 <= c.z <= cz1 + .1:
            p.material_index = 2
    # Cockpit and the gearbox fairing behind it, glazed by insetting the skin's own faces.
    cp = loft("cockpit", [section(*s, sides=24) for s in smooth_stations(COCKPIT, 13)], ["orange", "glass", "dark"])
    bm = bmesh.new()
    bm.from_mesh(cp.data)
    glazed = [f for f in bm.faces if len(f.verts) == 4 and 72 < f.calc_center_median().x < 160 and 113 < f.calc_center_median().z < 143]
    r = bmesh.ops.inset_region(bm, faces=glazed, thickness=1.6, depth=-0.5, use_even_offset=True)
    for f in glazed:
        f.material_index = 1
    for f in r["faces"]:
        f.material_index = 2
    bm.to_mesh(cp.data)
    bm.free()
    for x in (72, 104, 134):       # window posts: rings following the skin
        ring = [Vector((x, p.y * 1.012, 118 + (p.z - 118) * 1.012)) for p in section(*hull_at(COCKPIT, x), sides=40)]
        tube("cockpit post", [p for p in ring if p.z > 109], 1.3, "orange", 6)
    for s in (-1, 1):
        tube("windscreen post", [(158 - k * 5, s * 6.5, side_top(COCKPIT, 158 - k * 5) + 0.4) for k in range(6)], 1.1, "orange", 6)

    # Nose: the engine intake's ring and grille, a landing light.
    disc("intake ring", (221, 0, 66), 19, 5, "steel", "X", 32, 2)
    disc("intake grille", (225.6, 0, 66), 15.5, 3.4, "dark", "X", 32)
    for k in range(-2, 3):
        half = math.sqrt(16.5 ** 2 - (k * 5) ** 2)
        box("intake slat", (228.4, -half, 65.3 + k * 5), (230.4, half, 66.7 + k * 5), "steel", 0.2)
    disc("landing light", (196, 0, 29), 6, 4, "glass", "Z", 20, 1)
    # Twin exhausts on each side, sooty, turned down and back.
    for s in (-1, 1):
        for dx in (0, 17):
            x = 150 - dx
            y = side_y(HULL, x, 74)
            tube("exhaust", [(x, s * (y - 6), 76), (x, s * (y + 4), 75), (x - 3, s * (y + 8), 71), (x - 8, s * (y + 9), 64)], 5.2, "dark", 14)
        # Cabin windows: rounded frames proud of the skin.
        wins = [(-20, 82), (-48, 82)] + ([(24, 82), (54, 82)] if s < 0 else [])
        for x, z in wins:
            y = (side_y(HULL, x, z - 9) + side_y(HULL, x, z + 9)) / 2
            tilt = math.atan2(side_y(HULL, x, z + 9) - side_y(HULL, x, z - 9), 18)
            R = Matrix.Rotation(-s * tilt, 3, "X")
            box("window frame", (x - 10.5, s * y - 1.2, z - 9.5), (x + 10.5, s * y + 1.2, z + 9.5), "dark", 1.0, R)
            box("window", (x - 8.8, s * y - 1.6, z - 7.8), (x + 8.8, s * y + 1.6, z + 7.8), "glass", 0.7, R)
        # Crew steps, footholds and grab rails up to the high cockpit.
        for z in (52, 74, 92):
            y = side_y(HULL, 112, z)
            tube("cockpit step", [(105, s * (y - 1), z), (105, s * (y + 4), z), (119, s * (y + 4), z), (119, s * (y - 1), z)], 0.9, "steel", 6)
        # Fuselage strakes and a belt seam.
        for a, b in ([(-110, 196)] if s < 0 else [(-110, DOOR[0] - DOOR[1] + DOOR[0] - 8), (DOOR[1] + 4, 196)]):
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
    dy = side_y(HULL, -30, 82) + 3.6
    box("door window frame", (-46, dy - 1, 72), (-14, dy + 1, 94), "dark", 1.0)
    box("door window", (-44, dy - 1.5, 74), (-16, dy + 1.5, 92), "glass", 0.7)
    for z in (z0 - 1.5, z1 + 1.5):
        tube("door rail", [(x, side_y(HULL, x, z) + 1.6, z) for x in range(x0 - slide - 4, x1 + 5, 8)], 1.0, "steel", 6)
    for x in (x0, x1):
        tube("door frame", [(x, side_y(HULL, x, z0 + (z1 - z0) * k / 8) + 0.3, z0 + (z1 - z0) * k / 8) for k in range(9)], 1.2, "yellow", 6)
    box("door sill", (x0, 44, z0 - 2), (x1, 53.5, z0 + 0.4), "yellow", 0.4)
    tube("cabin step", [(20, 50, 24), (20, 60, 15), (58, 60, 15), (58, 50, 24)], 1.4, "steel", 8)

    # Cabin: floor, the troop bench along the far wall, a stretcher and grab rail.
    box("cabin floor", (cx0, -44, cz0), (cx1, 44, cz0 + 1.2), "dark", 0)
    box("bench seat", (-56, -43, 50), (82, -26, 52.5), "cloth", 0.8)
    box("bench back", (-56, -44, 56), (82, -41.5, 82), "cloth", 0.8)
    for x in range(-50, 82, 26):
        tube("bench leg", [(x, -28, 35), (x, -28, 50)], 0.9, "steel", 6)
    box("stretcher", (-58, 10, 42), (0, 34, 45), "cloth", 1.0)
    for y in (10, 34):
        tube("stretcher pole", [(-61, y, 43.5), (4, y, 43.5)], 1.0, "steel", 6)
        for x in (-52, -6):
            tube("stretcher leg", [(x, y, 35), (x, y, 43)], 0.8, "steel", 6)
    tube("cabin grab rail", [(-55, 6, 97), (82, 6, 97)], 0.9, "yellow", 6)

    # Rescue hoist over the door.
    tube("hoist arm", [(40, 40, 112), (40, 58, 119), (40, 68, 119)], 2.2, "yellow", 8)
    tube("hoist brace", [(56, 42, 111), (42, 62, 119)], 1.2, "yellow", 6)
    disc("hoist drum", (40, 66, 114), 5, 5.5, "steel", "X", 20, 1)
    tube("hoist cable", [(40, 66, 109), (40, 66, 101)], 0.4, "dark", 6)
    tube("hoist hook", [(40, 66, 101), (40, 68, 99), (40, 67, 96.5), (40, 64.5, 97.5)], 0.7, "yellow", 6)

    # Main gear: wheels on V struts with a shock leg; the tail wheel.
    for s in (-1, 1):
        w = (96, s * 58, 13)
        disc("tyre", w, 13, 4.5, "rubber", "Y", 32, 2.6)
        disc("wheel hub", w, 6.5, 5, "white", "Y", 20, 0.8)
        tube("axle", [(96, s * 48, 13), (96, s * 63, 13)], 1.8, "steel", 8)
        tube("gear leg", [(96, s * 50, 13), (118, s * 38, 31)], 2.6, "steel", 10)
        tube("gear leg", [(96, s * 50, 13), (76, s * 38, 29)], 2.2, "steel", 10)
        tube("shock leg", [(96, s * 50, 14), (98, s * 51.5, 40), (98, s * 51.5, 66)], 3, "white", 12, [2.0, 2.0, 3.2])
    disc("tail tyre", (-296, 0, 9), 9, 3, "rubber", "Y", 24, 1.6)
    disc("tail hub", (-296, 0, 9), 4, 3.4, "white", "Y", 16, 0.5)
    for s in (-1, 1):
        tube("tail fork", [(-296, s * 4.4, 9), (-290, s * 4.4, 24), (-286, 0, 32)], 1.1, "steel", 8)
    tube("tail leg", [(-286, 0, 31), (-280, 0, 82)], 2.4, "steel", 10)
    tube("tail leg brace", [(-287, 0, 36), (-252, 0, 74)], 1.5, "steel", 8)

    # Tail pylon, swept up, with a stabiliser and the tail rotor's gearbox.
    def fin(name, a, b, m, flat=False):
        """Tapered aerofoil from station a to b: (x lead, x trail, z or y, half thickness)."""
        rings = []
        for t in (0, 0.33, 0.66, 1):
            lead, trail, h, th = (a[i] + (b[i] - a[i]) * t for i in range(4))
            c = lead - trail
            prof = [(0, 0), (.03, .55), (.12, .9), (.3, 1), (.6, .7), (.95, .15), (1, 0), (.95, -.15), (.6, -.7), (.3, -1), (.12, -.9), (.03, -.55)]
            rings.append([Vector((lead - u * c, h, 112 + v * th) if flat else (lead - u * c, v * th, h)) for u, v in prof])
        return loft(name, rings, [m], 30)
    fin("tail pylon", (-326, -386, 98, 9.5), (-392, -434, 186, 6.5), "orange")
    fin("pylon cap", (-392, -434, 186, 6.5), (-398, -432, 191, 3.5), "white")
    fin("stabiliser", (-352, -386, -44, 2.2), (-352, -386, 44, 2.2), "white", True)
    tube("tail gearbox", [(-415, 0, 178), (-415, 13, 178)], 6, "steel", 14, [7, 4.5])
    tube("tail shaft fairing", [(-120, 0, 113.5), (-230, 0, 115), (-335, 0, 115.5), (-368, 0, 128), (-400, 0, 171)], 4.2, "orange", 10)

    # Roof: mast fairing, vents, beacon, aerials.
    tube("mast", [(0, 0, 138), (0, 0, 164)], 5, "dark", 16, [7.5, 5])
    for s in (-1, 1):
        for k in range(5):
            y = side_y(COCKPIT, 24 - k * 7, 126)
            box("roof louvre", (22 - k * 7, s * y - 1.2, 119), (25 - k * 7, s * y + 1.2, 132), "dark", 0.4)
        disc("navigation light", (150, s * (side_y(HULL, 150, 92) + 1), 92), 2.2, 1.6, "glass", "Y", 12, 0.5)
    disc("beacon", (-150, 0, 121), 3.4, 3.5, "glass", "Z", 16, 1.2)
    tube("whip aerial", [(-215, 0, 113), (-222, 0, 146)], 0.6, "dark", 5, [0.8, 0.3])
    for s in (-1, 1):
        tube("wire aerial", [(-90, s * 40, 104), (-240, s * 23, 104)], 0.35, "dark", 4)
        for x, y in ((-90, 40), (-165, 31), (-240, 23)):
            tube("aerial post", [(x, s * (y - 6), 101), (x, s * y, 104)], 0.6, "steel", 5)
    # Collision: plain boxes. The cabin stays closed to players (one solid hull), so nobody gets stuck inside.
    for lo, hi in [((-125, -51, 22), (190, 51, 114)), ((190, -36, 34), (228, 36, 98)), ((-120, -36, 114), (160, 36, 148)),
                   ((-250, -30, 58), (-125, 30, 114)), ((-386, -16, 84), (-250, 16, 116)), ((-436, -8, 112), (-340, 8, 190)),
                   ((82, -63, 0), (110, 63, 26)), ((-306, -6, 0), (-276, 6, 84))]:
        box("body_col", lo, hi, "steel", 0)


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


for ob in list(bpy.data.objects):
    if PART and ob.type in {"MESH", "LIGHT", "CAMERA"}:
        bpy.data.objects.remove(ob)
if PART in ("all", "body"):
    body()
if PART in ("all", "rotor"):
    rotor(168 if PART == "all" else 0)
if PART in ("all", "tail_rotor"):
    tail_rotor((-415, 15, 178) if PART == "all" else (0, 0, 0))

# ---- Previews when run alone ----
if __name__ == "__main__" and "--" in sys.argv:
    out = sys.argv[sys.argv.index("--") + 1]
    dg = bpy.context.evaluated_depsgraph_get()
    vis = [o for o in bpy.data.objects if o.type == "MESH" and not o.name.split(".")[0].endswith("_col")]
    tris = sum(len(p.vertices) - 2 for o in vis for p in o.data.polygons)
    pts = [o.matrix_world @ v.co for o in vis for v in o.data.vertices]
    print("TRIS", tris, "BOUNDS", [round(min(p[i] for p in pts), 1) for i in range(3)], [round(max(p[i] for p in pts), 1) for i in range(3)])
    for o in bpy.data.objects:
        if o.name.split(".")[0].endswith("_col"):
            o.hide_render = True
    sc = bpy.context.scene
    bpy.ops.mesh.primitive_plane_add(size=4000)
    g = bpy.data.materials.new("ground")
    g.use_nodes = True
    next(n for n in g.node_tree.nodes if n.type == "BSDF_PRINCIPLED").inputs["Base Color"].default_value = (.12, .14, .13, 1)
    bpy.context.object.data.materials.append(g)
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
    sun.data.energy, sun.data.angle = 3.5, 0.05
    sun.rotation_euler = (math.radians(48), 0, math.radians(150))
    sc.collection.objects.link(sun)
    w = bpy.data.worlds.new("w")
    sc.world = w
    w.use_nodes = True
    bg = next((n for n in w.node_tree.nodes if n.type == "BACKGROUND"), None)
    if bg:
        bg.inputs[0].default_value = (.45, .52, .62, 1)
        bg.inputs[1].default_value = 0.8
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    cam.data.clip_end = 20000
    sc.collection.objects.link(cam)
    sc.camera = cam
    sc.render.resolution_x, sc.render.resolution_y = 1200, 700
    for name, pos, tgt, lens in [("front_left", (520, 420, 150), (0, 0, 85), 40), ("left", (-90, 1100, 110), (-90, 0, 95), 50),
                                 ("rear_right", (-640, -420, 210), (-60, 0, 90), 40), ("door", (90, 230, 72), (20, 0, 72), 28)]:
        cam.location = pos
        cam.data.lens = lens
        cam.rotation_euler = (Vector(tgt) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()
        sc.render.filepath = f"{out}/helicopter_{name}.png"
        bpy.ops.render.render(write_still=True)
