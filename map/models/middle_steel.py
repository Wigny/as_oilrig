"""The finished rooms' steelwork. Middle: the lift's lattice masts and hoist, open stairs, one winding guardrail, the column.
The Basement (parts named pool_*, built as rig_base_<part>, placed by map/areas/moonpool.mjs): its rails, jib, tensioner and main.

Built with cs2map model_build(name="rig_mid_<part>", script=<this file>, params={"part": ...}, collision="none"): the
original's cells keep the collision, these are what players see. Placed by map/areas/middle.mjs. Every part is
authored in map coordinates less its ORIGIN, so a part and the cells it follows can be compared number by number.
"""
import math

import bpy
from mathutils import Matrix, Vector

STEEL = "materials/oilrig/steel/"
MATS = {  # name: (vmat, inches per texture tile)
    "red": (STEEL + "paint_red.vmat", 128), "yellow": (STEEL + "paint_yellow.vmat", 128),
    "grey": (STEEL + "paint_grey.vmat", 128), "white": (STEEL + "paint_white.vmat", 128), "dark": (STEEL + "paint_dark.vmat", 128),
    "orange": (STEEL + "paint_orange.vmat", 128), "green": (STEEL + "paint_green.vmat", 128), "rust": (STEEL + "rusted.vmat", 96),
    "blue": (STEEL + "paint_blue.vmat", 128), "sky": (STEEL + "paint_sky.vmat", 128), "teal": (STEEL + "paint_teal.vmat", 128), "olive": (STEEL + "paint_olive.vmat", 128),
    "bulkhead": (STEEL + "paint_bulkhead.vmat", 128),
    "galv": (STEEL + "galvanised.vmat", 96),
    "tread": ("materials/models/props/de_train/hr_train_s2/train_steel/train_steel_treadplate_01.vmat", 64),
}
ORIGIN = {"rails": (-384, -758, -400), "hoist": (-268, -1020, 0), "process": (32, -880, -506), "westpipes": (-556, -1016, -504),
          "cabletray": (-20, -705, -492), "safety": (44, -780, -590), "door_leaf": (-574, -1163, -610), "hpu": (13, -1157, -656), "cargo": (23, -960, -656),
          "stairwall": (-384, -588, -380), "pool_rails": (480, -600, -728), "pool_deckrail": (174, -672, -470), "pool_jib": (477, -650, -330),
          "pool_tensioner": (448, -474, -660), "pool_main": (480, -290, -416), "hall_main": (20, -1330, -540), "hall_rail": (670, -1150, -560), "long_low": (1070, -192, -290), "long_up": (240, -192, -180), "top_feet": (-384, -750, -144),
          "ramp_rails": (-260, 0, -380), "ramp_pipes": (-137, -300, -350),
          "side_rail": (170, 166, -8), "side_duct": (250, 300, -42),
          "ct_rails": (240, 160, -384), "ct_pipes": (130, -243, -462)}


class Builder:
    """One mesh with its own vertex normals, so chamfers shade as rounded edges."""

    def __init__(self, origin=(0, 0, 0)):
        self.o, self.v, self.n, self.f, self.uv, self.m = Vector(origin), [], [], [], [], []
        self.names, self.k = [], 0

    def add(self, verts, norms, faces, mat):
        if mat not in self.names:
            self.names.append(mat)
        base, tile = len(self.v), MATS[mat][1]
        self.k += 1
        shift = (self.k * 0.37) % 1, (self.k * 0.61) % 1      # each piece shows another part of the wear
        for f in faces:
            pts = [Vector(verts[i]) for i in f]
            nf = (pts[1] - pts[0]).cross(pts[2] - pts[0])
            want = sum((Vector(norms[i]) for i in f), Vector())
            if nf.dot(want) < 0:
                f, pts = f[::-1], pts[::-1]
            ax = max(range(3), key=lambda a: abs(nf[a]))
            a, b = [(1, 2), (0, 2), (0, 1)][ax]
            self.f.append([base + i for i in f])
            self.uv.append([(p[a] / tile + shift[0], p[b] / tile + shift[1]) for p in pts])
            self.m.append(self.names.index(mat))
        self.v += [Vector(p) - self.o for p in verts]
        self.n += [Vector(q).normalized() for q in norms]

    def box(self, centre, size, mat, rot=None, c=0.35):
        """A chamfered box; rot: a 3x3 matrix whose columns are the box's axes."""
        rot, h = rot or Matrix.Identity(3), [s / 2 for s in size]
        c = min(c, min(h) * 0.45)
        verts, norms, index = [], [], {}
        for ax in range(3):
            for s in (-1, 1):
                for i in (-1, 1):
                    for j in (-1, 1):
                        p, q, (a, b) = [0, 0, 0], [0, 0, 0], [k for k in range(3) if k != ax]
                        p[ax], p[a], p[b], q[ax] = s * h[ax], i * (h[a] - c), j * (h[b] - c), s
                        signs = [0, 0, 0]
                        signs[ax], signs[a], signs[b] = s, i, j
                        index[(ax, tuple(signs))] = len(verts)
                        verts.append(Vector(centre) + rot @ Vector(p))
                        norms.append(rot @ Vector(q))
        faces = []
        for ax in range(3):
            a, b = [k for k in range(3) if k != ax]
            for s in (-1, 1):
                def at(i, j):
                    g = [0, 0, 0]
                    g[ax], g[a], g[b] = s, i, j
                    return index[(ax, tuple(g))]
                faces.append([at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)])
            for i in (-1, 1):                      # the edges running along ax
                for j in (-1, 1):
                    def edge(face, e):
                        g = [0, 0, 0]
                        g[ax], g[a], g[b] = e, i, j
                        return index[(face, tuple(g))]
                    faces.append([edge(a, -1), edge(a, 1), edge(b, 1), edge(b, -1)])
        for i in (-1, 1):
            for j in (-1, 1):
                for k in (-1, 1):
                    faces.append([index[(ax, (i, j, k))] for ax in range(3)])
        self.add(verts, norms, faces, mat)

    def beam(self, a, b, w, h, mat, up=(0, 0, 1), c=0.35):
        """A bar from a to b, w across and h along up."""
        a, b = Vector(a), Vector(b)
        x = (b - a).normalized()
        y = Vector(up).cross(x)
        y = y.normalized() if y.length > 1e-4 else Vector((0, 1, 0))
        self.box((a + b) / 2, ((b - a).length, w, h), mat, Matrix((x, y, x.cross(y))).transposed(), c)

    def tube(self, path, r, mat, sides=12, cap=True):
        path = [Vector(p) for p in path]
        verts, norms, faces = [], [], []
        d = (path[1] - path[0]).normalized()
        u = d.orthogonal().normalized()
        for i, p in enumerate(path):
            t = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
            u = (u - t * u.dot(t)).normalized()
            w = t.cross(u)
            for k in range(sides):
                q = u * math.cos(2 * math.pi * k / sides) + w * math.sin(2 * math.pi * k / sides)
                verts.append(p + q * r)
                norms.append(q)
        for i in range(len(path) - 1):
            for k in range(sides):
                faces.append([i * sides + k, i * sides + (k + 1) % sides, (i + 1) * sides + (k + 1) % sides, (i + 1) * sides + k])
        self.add(verts, norms, faces, mat)
        if cap:
            for e, s in ((0, -1), (len(path) - 1, 1)):
                t = (path[e] - path[e - s]).normalized()
                self.add(verts[e * sides:(e + 1) * sides], [t] * sides, [list(range(sides))], mat)

    def cyl(self, a, b, r, mat, sides=20):
        self.tube([a, b], r, mat, sides)

    def bolt(self, at, out, r=0.75, h=0.6, mat="galv"):
        at = Vector(at)
        self.tube([at, at + Vector(out) * h], r, mat, 6)

    def text(self, words, centre, sgn, size, mat, flat=False, along_x=False):
        """Letters size high, painted on: facing sgn along Y (or along X), or flat on a deck and read from the south."""
        cu = bpy.data.curves.new("t", "FONT")
        cu.body, cu.align_x, cu.align_y = words, "CENTER", "CENTER"
        cu.font = bpy.data.fonts.load("C:/Windows/Fonts/impact.ttf", check_existing=True)       # as on the map's signs
        cu.size = size * 1.26
        ob = bpy.data.objects.new("t", cu)
        me = ob.to_mesh()
        x, y, z = centre
        pts = [(x + v.co.x, y + v.co.y, z) if flat else (x - sgn * v.co.x, y, z + v.co.y) for v in me.vertices]
        if along_x:
            pts = [(x, y + sgn * v.co.x, z + v.co.y) for v in me.vertices]
        self.add(pts, [(0, 0, 1) if flat else (sgn, 0, 0) if along_x else (0, sgn, 0)] * len(pts), [list(p.vertices) for p in me.polygons], mat)
        ob.to_mesh_clear()
        bpy.data.objects.remove(ob)

    def done(self, name):
        me = bpy.data.meshes.new(name)
        me.from_pydata([tuple(v) for v in self.v], [], self.f)
        for n in self.names:
            mat = bpy.data.materials.new(n)
            mat["source_vmat"] = MATS[n][0]
            me.materials.append(mat)
        layer = me.uv_layers.new(name="UVMap")
        for p, uv, m in zip(me.polygons, self.uv, self.m):
            p.material_index, p.use_smooth = m, True
            for li, c in zip(p.loop_indices, uv):
                layer.data[li].uv = c
        me.normals_split_custom_set_from_vertices([tuple(n) for n in self.n])
        bpy.context.collection.objects.link(bpy.data.objects.new(name, me))


def rounded(points, r=7, n=5):
    """The path with its corners bent like pipe."""
    pts = [Vector(p) for p in points]
    out = [pts[0]]
    for a, b, c in zip(pts, pts[1:], pts[2:]):
        k = min(r, (b - a).length * 0.45, (c - b).length * 0.45)
        p, q = b + (a - b).normalized() * k, b + (c - b).normalized() * k
        if (b - a).normalized().dot((c - b).normalized()) > 0.999:
            out.append(b)
            continue
        for i in range(n + 1):
            t = i / n
            out.append(p * (1 - t) ** 2 + b * 2 * t * (1 - t) + q * t * t)
    return out + [pts[-1]]


UP = 34          # the rails' centre over the steps and landings
# The original's caution bars, joined: one rail winding down the well, and the outer rail of each west landing and flight.
INNER = [(-482, -738, -150), (-288, -738, -238), (-286, -738, -238), (-286, -678, -238), (-288, -678, -238), (-480, -678, -322),
         (-482, -678, -322), (-482, -738, -322), (-480, -738, -322), (-288, -738, -422), (-286, -738, -422), (-286, -678, -422),
         (-288, -678, -422), (-480, -678, -526), (-482, -678, -526), (-482, -738, -526), (-480, -738, -526), (-288, -738, -622)]
OUTER = [[(-574, -830, -150), (-481, -830, -150), (-288, -830, -238), (-218, -830, -270)],
         [(-574, -830, -322), (-481, -830, -322), (-288, -830, -422), (-226, -830, -454)],
         [(-574, -830, -526), (-481, -830, -526), (-288, -830, -622), (-224, -830, -654)]]


def rails():
    b = Builder(ORIGIN["rails"])

    def run(points, floors):
        b.tube(rounded(points), 1.7, "yellow", 12)
        # The knee rail, and posts at every corner and at most 52 apart; where the rail dips to the floor it has neither.
        low = [(x, y, z - 17) for x, y, z in points if z - 17 > floors(x, z) + 6]
        if len(low) > 1:
            b.tube(rounded(low, 5), 1.0, "yellow", 8)
        for p, q in zip(points, points[1:]):
            p, q = Vector(p), Vector(q)
            length = (q - p).length
            if length < 8:
                continue
            n = max(1, math.ceil(length / 52))
            for i in range(n + 1):
                inset = 5 if i in (0, n) else 0
                s = p + (q - p) * (i / n) + (q - p).normalized() * (inset if i == 0 else -inset)
                foot = max(s.z - UP, floors(s.x, s.z))
                if s.z - foot < 10:
                    continue
                b.tube([(s.x, s.y, foot), (s.x, s.y, s.z)], 1.25, "yellow", 10)
                b.box((s.x, s.y, foot + 0.5), (5.5, 4, 1), "yellow")
                for dx in (-1.9, 1.9):
                    b.bolt((s.x + dx, s.y, foot + 1), (0, 0, 1), 0.55, 0.5)
    run(INNER, lambda x, z: -9999)
    decks = [-272, -456, -656]
    for points, deck in zip(OUTER, decks):
        run(points, lambda x, z, d=deck: d)
    b.done("rails")


# Flights: x of the high (west) end and the low (east) end, their heights, and the two sides.
FLIGHTS = {"1": (-480, -288, -184, -272, -832, -736), "2": (-480, -288, -356, -272, -680, -584),
           "3": (-457, -288, -368, -456, -832, -736), "4": (-480, -288, -560, -456, -680, -584),
           "5": (-480, -288, -560, -656, -832, -736)}


def stairs(which):
    x0, x1, z0, z1, y0, y1 = FLIGHTS[which]
    b = Builder((-384, (y0 + y1) / 2, (z0 + z1) / 2))
    n = max(3, round(abs(z1 - z0) / 7.6))
    run, rise = (x1 - x0) / n, (z1 - z0) / n
    down = 1 if rise < 0 else -1
    for i in range(n):
        x, z = x0 + (i + 0.5) * run, z0 + (i + 0.5) * rise
        b.box((x, (y0 + y1) / 2, z - 0.7), (run + 1.2, y1 - y0 - 5, 1.4), "tread", c=0.3)
        nose = x + down * (run / 2 + 0.2)
        b.box((nose, (y0 + y1) / 2, z - 0.9), (1.6, y1 - y0 - 5, 2.0), "yellow", c=0.4)
        for y in (y0 + 3.2, y1 - 3.2):                 # the angle each tread is bolted to
            b.box((x, y, z - 2.6), (run - 3, 1.6, 2.4), "dark", c=0.2)
    # Channel stringers down both sides, webs inwards, with the flanges turned out over the well.
    a, e = Vector((x0, 0, z0)), Vector((x1, 0, z1))
    d = (e - a).normalized()
    up = Vector((0, 1, 0)).cross(d)
    up = up if up.z > 0 else -up
    for y, s in ((y0 + 1.6, -1), (y1 - 1.6, 1)):
        off = Vector((0, y, 0))
        for lift, w, h, y_off in ((-5.5, 1.0, 13.0, 0), (0.6, 3.2, 1.0, s * 0.9), (-11.6, 3.2, 1.0, s * 0.9)):
            v = off + up * lift + Vector((0, y_off, 0))
            b.beam(a + v, e + v, w, h, "grey", up, 0.3)
    b.done("stairs" + which)


def mast():
    """One 172-high length of lattice mast; four stand on each other. The shaft lies towards +X, +Y."""
    b, h, H = Builder(), 5.2, 172
    for x in (-h, h):
        for y in (-h, h):
            b.box((x - math.copysign(0.9, x), y, H / 2), (2.6, 0.9, H), "red", c=0.2)
            b.box((x, y - math.copysign(0.9, y), H / 2), (0.9, 2.6, H), "red", c=0.2)
    bays = 4
    step = H / bays
    for i in range(bays + 1):
        z = min(max(i * step, 1), H - 1)
        for s in (-h, h):
            b.box((0, s, z), (2 * h, 0.8, 1.9), "red", c=0.2)
            b.box((s, 0, z), (0.8, 2 * h, 1.9), "red", c=0.2)
        if i == bays:
            break
        lo, hi, t = i * step + 2, (i + 1) * step - 2, 1 if i % 2 else -1
        for s in (-h, h):
            b.beam((-t * h, s, lo), (t * h, s, hi), 0.6, 1.5, "red", (0, 1, 0), 0.15)
            b.beam((s, -t * h, lo), (s, t * h, hi), 0.6, 1.5, "red", (1, 0, 0), 0.15)
    # The splice plates between lengths, the guide rail the lift runs on, and the hoist ropes.
    for x, y in ((-h - 0.6, 0), (h + 0.6, 0)):
        b.box((x, y, 4), (0.6, 9, 8), "red", c=0.15)
        for dy in (-3, 3):
            b.bolt((x + math.copysign(0.3, x), dy, 4), (math.copysign(1, x), 0, 0))
    b.box((0, 0, H / 2), (1.2, 3.8, H), "galv", c=0.2)
    b.box((0, 0, H / 2), (3.8, 1.2, H), "galv", c=0.2)
    for dy in (-1.6, 1.6):
        b.tube([(2.9, dy, 0), (2.9, dy, H)], 0.4, "dark", 6)
    b.done("mast")


def mast_base():
    b = Builder()
    b.box((0, 0, 0.8), (18, 18, 1.6), "dark")
    b.box((0, 0, 5), (12.6, 12.6, 7), "red", c=0.6)
    for x in (-7.3, 7.3):
        for y in (-7.3, 7.3):
            b.bolt((x, y, 1.6), (0, 0, 1), 1.0, 1.1)
    b.done("mast_base")


def hoist():
    """The headframe under the shaft's roof (z 0..31): two crane girders between end beams on the masts, and the winch."""
    b = Builder(ORIGIN["hoist"])

    def girder(p, q, w, h, mat, stiff=48):
        p, q = Vector(p), Vector(q)
        d = (q - p).normalized()
        side = Vector((0, 0, 1)).cross(d)
        b.beam(p, q, w * 0.72, h - 3, mat)
        for s in (-1, 1):
            b.beam(p + Vector((0, 0, s * (h / 2 - 0.9))), q + Vector((0, 0, s * (h / 2 - 0.9))), w, 1.8, mat)
        for i in range(1, int((q - p).length // stiff) + 1):
            c = p + d * (i * stiff - stiff / 2)
            for s in (-1, 1):
                b.box(c + side * s * w * 0.42, (0.9 if abs(d.x) > 0.5 else w * 0.14, w * 0.14 if abs(d.x) > 0.5 else 0.9, h - 4), mat, c=0.15)
    for x in (-442, -94):
        girder((x, -1189, 13), (x, -848, 13), 11, 18, "red")
    for y in (-1052, -988):
        girder((-450, y, 13), (-86, y, 13), 10, 22, "yellow")
        b.beam((-436, y, 25), (-100, y, 25), 2.4, 2, "galv")
    for y, sgn in ((-1052 - 5.2, -1), (-988 + 5.2, 1)):          # the safe load, stencilled on both girders' outer faces
        b.text("SWL 10 T", (-350, y, 13), sgn, 11, "dark")
    # The winch: a frame across the girders, a roped drum, its gearbox and motor.
    for x in (-306, -230):
        b.beam((x, -1056, 8), (x, -984, 8), 5, 6, "dark")
    b.cyl((-300, -1020, 15), (-244, -1020, 15), 8.5, "galv", 24)
    for i in range(22):
        x = -296 + i * 2.2
        ring = [(x, -1020 + 9.0 * math.cos(t * math.pi / 8), 15 + 9.0 * math.sin(t * math.pi / 8)) for t in range(17)]
        b.tube(ring, 0.75, "dark", 6, False)
    for x in (-301, -243):
        b.cyl((x - 1, -1020, 15), (x + 1, -1020, 15), 12, "yellow", 28)
    b.box((-232, -1020, 14), (16, 22, 24), "dark", c=1.2)
    b.cyl((-224, -1020, 14), (-196, -1020, 14), 8, "grey", 24)
    for i in range(9):
        b.cyl((-221 + i * 2.8, -1020, 14), (-219.8 + i * 2.8, -1020, 14), 8.9, "grey", 24)
    # Ropes over a sheave on every mast.
    for x, sx in ((-436, -1), (-100, 1)):
        for y, sy in ((-1180, -1), (-860, 1)):
            b.cyl((x, y - 1.4, 16), (x, y + 1.4, 16), 7, "dark", 24)
            b.cyl((x, y - 2.4, 16), (x, y + 2.4, 16), 2, "galv", 12)
            for d in (-1.6, 1.6):
                b.tube([(-272 + sx * 20 + d, -1020 + sy * 8, 21), (x + d * 0.5, y, 23)], 0.4, "dark", 6)
    b.done("hoist")


def lift_deck():
    """What the lift's plain plate wears (origin: the middle of its top): an edge frame, a painted border and its load. Rides along."""
    b, X, Y, H = Builder(), 180, 172, 22
    for s in (-1, 1):
        for axis, reach, half in ((0, X, Y), (1, Y, X)):
            def at(along, out, z):
                return (s * (reach + out), along, z) if axis == 0 else (along, s * (reach + out), z)

            def size(along, out, z):
                return (out, along, z) if axis == 0 else (along, out, z)
            run = 2 * half - 28                      # clear of the masts at the corners
            b.box(at(0, 0.3, -H / 2), size(run, 0.6, H - 2), "dark", c=0.1)
            b.box(at(0, 0.7, -1.2), size(run, 1.6, 2.6), "yellow", c=0.4)
            b.box(at(0, 0.7, -H + 1.6), size(run, 1.6, 2.4), "dark", c=0.4)
            n = 8
            for i in range(n + 1):
                b.box(at((i / n - 0.5) * (run - 4), 0.8, -H / 2), size(1.6, 1.2, H - 5), "dark", c=0.2)
    top = 0.3

    def patch(x0, y0, x1, y1, mat):
        b.add([(x0, y0, top), (x1, y0, top), (x1, y1, top), (x0, y1, top)], [(0, 0, 1)] * 4, [[0, 1, 2, 3]], mat)
    ix, iy, w = X - 16, Y - 16, 6
    patch(-ix, -iy, ix, -iy + w, "yellow")
    patch(-ix, iy - w, ix, iy, "yellow")
    patch(-ix, -iy + w, -ix + w, iy - w, "yellow")
    patch(ix - w, -iy + w, ix, iy - w, "yellow")
    b.text("MAX 10 T", (0, 0, top), 1, 44, "white", True)
    b.done("lift_deck")


def lift_sign():
    """The lift's name, painted large on the shaft's south wall (origin: the letters' middle, on the wall)."""
    b = Builder()
    b.box((0, -2.6, 0), (184, 5, 112), "bulkhead", c=0.6)
    for x in (-88, 88):
        for z in (-52, 0, 52):
            b.bolt((x, -0.1, z), (0, 1, 0), 1.1, 0.7)
    b.text(PARAMS.get("words", "LIFT 1"), (0, 0, 0), 1, PARAMS.get("size", 96), "red")
    b.done("lift_sign")


def column():
    """One 171-high length of the laced column round the original's 46 x 42 one: slim corner angles, flat lacing, end battens."""
    b, w, d, H = Builder(), 23, 21, 171
    for x in (-1, 1):
        for y in (-1, 1):
            b.box((x * (w - 2), y * (d + 0.7), H / 2), (6, 1.4, H), "grey", c=0.45)
            b.box((x * (w + 0.7), y * (d - 2), H / 2), (1.4, 6, H), "grey", c=0.45)
    for s in (-1, 1):                                   # the dark core the lacing stands in front of
        b.box((0, s * (d + 0.15), H / 2), (2 * w - 8, 0.3, H), "dark", c=0.1)
        b.box((s * (w + 0.15), 0, H / 2), (0.3, 2 * d - 8, H), "dark", c=0.1)
    n, lo, hi = 5, 8, H - 8
    for i in range(n):
        z0, z1, t = lo + (hi - lo) * i / n, lo + (hi - lo) * (i + 1) / n, 1 if i % 2 else -1
        for s in (-1, 1):
            b.beam((-t * (w - 2), s * (d + 1.8), z0), (t * (w - 2), s * (d + 1.8), z1), 0.7, 3, "grey", (0, 0, 1), 0.2)
            b.beam((s * (w + 1.8), -t * (d - 2), z0), (s * (w + 1.8), t * (d - 2), z1), 0.7, 3, "grey", (0, 0, 1), 0.2)
            if i:
                b.bolt((-t * (w - 2), s * (d + 2.1), z0), (0, s, 0), 0.9, 0.6)
                b.bolt((s * (w + 2.1), -t * (d - 2), z0), (s, 0, 0), 0.9, 0.6)
    for z in (4, H - 4):
        for s in (-1, 1):
            b.box((0, s * (d + 1.8), z), (2 * w + 2, 0.8, 8), "grey", c=0.25)
            b.box((s * (w + 1.8), 0, z), (0.8, 2 * d + 2, 8), "grey", c=0.25)
    b.done("column")


def column_base():
    b, w, d = Builder(), 23, 21
    b.box((0, 0, 1), (2 * w + 14, 2 * d + 14, 2), "dark", c=0.5)
    for x in (-1, 1):
        for y in (-1, 1):
            b.box((x * (w - 5), y * (d + 4), 8), (1.2, 5, 12), "grey", c=0.3)
            b.box((x * (w + 4), y * (d - 5), 8), (5, 1.2, 12), "grey", c=0.3)
            b.bolt((x * (w + 4.4), y * (d + 4.4), 2), (0, 0, 1), 1.3, 1.6)
    b.done("column_base")


def flange(b, at, d, r, mat="dark", gap=True):
    """A bolted joint: two discs face to face with a ring of bolts through them, across d."""
    at, d = Vector(at), Vector(d).normalized()
    for s in ((-1, 1) if gap else (1,)):
        b.cyl(at + d * s * 0.25, at + d * s * 1.75, r, mat, 24)
    u = d.orthogonal().normalized()
    w, n = d.cross(u), 8 if r > 7 else 6
    for i in range(n):
        t = 2 * math.pi * (i + 0.5) / n
        p = at + (u * math.cos(t) + w * math.sin(t)) * (r - 1.3)
        b.tube([p - d * 2.5, p + d * 2.5], 0.7, "galv", 6)


def handwheel(b, at, d, r, mat="red"):
    at, d = Vector(at), Vector(d).normalized()
    u = d.orthogonal().normalized()
    w = d.cross(u)
    ring = [at + (u * math.cos(t * math.pi / 12) + w * math.sin(t * math.pi / 12)) * r for t in range(25)]
    b.tube(ring, 0.6, mat, 8, False)
    for i in range(5):
        t = 2 * math.pi * i / 5
        b.tube([at - d * 0.8, at + (u * math.cos(t) + w * math.sin(t)) * r], 0.45, mat, 6)
    b.cyl(at - d * 1.4, at + d * 0.8, 1.2, mat, 10)


def gate_valve(b, at, along, stem, r, reach):
    """On a pipe of radius r running along: a swollen body between flanges, a bolted bonnet and a handwheel at reach along stem."""
    at, a, s = Vector(at), Vector(along).normalized(), Vector(stem).normalized()
    L = r * 1.5
    b.cyl(at - a * L, at + a * L, r * 1.05, "dark", 24)
    b.cyl(at - a * r * 0.75, at + a * r * 0.75, r * 1.3, "dark", 24)
    for e in (-1, 1):
        flange(b, at + a * e * (L + 1), a, r * 1.5)
    b.cyl(at, at + s * r * 1.75, r * 0.8, "dark", 20)
    flange(b, at + s * r * 1.85, s, r * 1.1)
    top = at + s * reach
    for e in (-1, 1):                                    # the yoke
        b.beam(at + s * r * 1.9 + a * e * r * 0.55, top - s * 1.5 + a * e * r * 0.28, 1.1, 0.9, "dark", a.cross(s), 0.2)
    b.cyl(at + s * r * 1.9, top + s * 2, 0.6, "galv", 8)
    handwheel(b, top, s, r * 1.15)


def lagged(b, path, r, bend, mat="galv", every=44):
    """An insulated line: sheet cladding with a band at every joint, and at both ends of each straight."""
    b.tube(rounded(path, bend, 8), r, mat, 20)
    pts = [Vector(p) for p in path]
    for i, (p, q) in enumerate(zip(pts, pts[1:])):
        d, n = (q - p).normalized(), (q - p).length
        lo, hi = bend if i else 3, n - (bend if i < len(pts) - 2 else 3)
        k = max(1, round((hi - lo) / every))
        for j in range(k + 1):
            c = p + d * (lo + (hi - lo) * j / k)
            b.cyl(c - d * 0.7, c + d * 0.7, r + 0.3, mat, 20)


def hanger(b, at, r, wall, d=(0, 1, 0)):
    """A bracket from the wall point under the pipe, and the strap that holds it (d: the pipe's direction)."""
    at, wall, d = Vector(at), Vector(wall), Vector(d)
    out = Vector((wall.x - at.x, wall.y - at.y, 0)).normalized()
    foot = at - Vector((0, 0, r + 1.2))
    b.beam(foot - out * (r + 1), Vector((wall.x, wall.y, foot.z)), 3, 2.2, "dark")
    b.beam(Vector((wall.x, wall.y, foot.z - 14)) - out * 0.6, foot - out * r * 0.4, 2, 1.6, "dark", d)
    b.box(Vector((wall.x, wall.y, foot.z - 6)) - out * 0.5, (1, 6, 20) if abs(out.x) > 0.5 else (6, 1, 20), "dark")
    for z in (2, -13.5):
        b.bolt(Vector((wall.x, wall.y, foot.z + z)) - out * 1, -out, 0.8, 0.7)
    up = Vector((0, 0, 1))
    ring = [at + (out * math.cos(t * math.pi / 10) + up * math.sin(t * math.pi / 10)) * (r + 0.4) for t in range(21)]
    for e in (-0.7, 0, 0.7):
        b.tube([p + d * e for p in ring], 0.35, "dark", 6, False)


def tag(b, words, at, size=5):
    """A name plate facing -X, read from the room."""
    x, y, z = at
    w = len(words) * size * 0.56 + 4
    b.box((x, y, z), (0.6, w, size + 3), "white", c=0.15)
    b.text(words, (x - 0.35, y, z), -1, size, "dark", along_x=True)


def gauge(b, at, out, r=3.2):
    at, out = Vector(at), Vector(out)
    b.cyl(at, at + out * 1.6, r, "dark", 20)
    b.cyl(at + out * 1.6, at + out * 1.75, r - 0.5, "white", 20)
    b.beam(at + out * 1.9, at + out * 1.9 + Vector((0, 0.35 * r, 0.6 * r)), 0.35, 0.3, "red", out, 0.05)


def process():
    """The lift's cooling-water main: out of the hydraulic unit, up the corner, along the east wall and round the north
    one into the slab over it; its shut-off drop and the fire-water line under it."""
    b, Z, X, W = Builder(ORIGIN["process"]), -506, 32, 43.4
    lagged(b, [(X, -1166, -580), (X, -1166, Z), (X, -600, Z), (-190, -600, Z), (-190, -600, -470)], 8, 20)
    flange(b, (X, -1166, -574), (0, 0, 1), 11.5)
    b.cyl((X, -1166, -582), (X, -1166, -576), 9.5, "dark", 24)
    # The riser out of its elbow's back, to the deck over it.
    lagged(b, [(X, -1166, Z + 6), (X, -1166, -161)], 8, 0)
    flange(b, (X, -1166, Z + 16), (0, 0, 1), 11.5)
    flange(b, (X, -1166, -330), (0, 0, 1), 11.5)
    b.cyl((X, -1166, -163), (X, -1166, -160), 12, "dark", 24)
    b.cyl((-190, -600, -475), (-190, -600, -472), 12, "dark", 24)
    for y in (-1120, -1010, -850, -740, -640):
        hanger(b, (X, y, Z), 8, (W, y, Z))
    for x in (0, -110):
        hanger(b, (x, -600, Z), 8, (x, -578, Z), (1, 0, 0))
    gate_valve(b, (X, -930, Z), (0, 1, 0), (-1, 0, 0), 8, 24)
    # The drop to the shut-off valve on the wall, over the stock one's own room.
    b.tube(rounded([(X, -1062, Z), (X, -1062, -530), (37, -1062, -536), (37, -1062, -608)], 5), 4.2, "galv", 16)
    flange(b, (X, -1062, Z - 11), (0, 0, 1), 7)
    gate_valve(b, (37, -1062, -566), (0, 0, 1), (-1, 0, 0), 4.2, 13)
    gauge(b, (X - 8, -1040, Z), (-1, 0, 0))
    # Fire water, red, under the main, with its drop to the hose cabinet.
    F, FX = -531, 38
    b.tube(rounded([(FX, -1146, -161), (FX, -1146, F), (FX, -592, F), (-214, -592, F), (-214, -592, -470)], 8), 3.4, "red", 14)
    for y in (-1090, -970, -880, -790, -690):
        b.box(((FX + W) / 2, y, F), (W - FX, 2.4, 2.4), "dark")
        b.cyl((FX, y - 1.2, F), (FX, y + 1.2, F), 4.1, "dark", 16)
    for y in (-1030, -720):
        flange(b, (FX, y, F), (0, 1, 0), 6, "red")
    b.tube([(FX + 1, -842, F), (FX + 1, -842, -588)], 2.4, "red", 12)
    flange(b, (FX + 1, -842, F - 8), (0, 0, 1), 5, "red")
    # The hose cabinet it feeds.
    b.box((40.6, -842, -606), (7, 30, 36), "red", c=1.2)
    b.box((36.9, -842, -606), (0.8, 26, 32), "red", c=0.3)
    b.box((36.3, -831, -606), (1, 1.6, 6), "galv", c=0.3)
    b.text("FIRE HOSE", (36.4, -842, -597), -1, 4.6, "white", along_x=True)
    tag(b, "CW-101", (X - 8.3, -985, Z), 6)
    tag(b, "CW-101", (X - 8.3, -690, Z), 6)
    tag(b, "FW-02", (FX - 3.6, -1000, F), 3.6)
    b.done("process")


def westpipes():
    """The three lines along the west wall, off the ground floor's cable run, turning up before the landing to the roof."""
    b, X = Builder(ORIGIN["westpipes"]), -576
    for off, z, r, mat, y in ((10, -516, 3.5, "red", -846), (20, -504, 5, "bulkhead", -858), (30, -492, 4, "dark", -872)):
        b.tube(rounded([(X + off, -1190, z), (X + off, y, z), (X + off, y, 28)], 12, 7), r, mat, 16)
        for at, d in (((X + off, -1100, z), (0, 1, 0)), ((X + off, -920, z), (0, 1, 0)), ((X + off, y, -380), (0, 0, 1)), ((X + off, y, -180), (0, 0, 1))):
            flange(b, at, d, r + 2.6, "dark" if mat != "red" else "red")
    for y in (-1160, -1064, -968, -888):
        b.box((X + 18, y, -523.5), (36, 3, 2.4), "dark")
        b.beam((X + 2, y, -545), (X + 30, y, -524), 2.4, 1.6, "dark", (0, 1, 0))
        b.box((X + 2.5, y, -532), (1.2, 7, 30), "dark")
        for off, z, r in ((20, -509, 5), (30, -496, 4)):
            b.box((X + off, y, (z - 522) / 2), (2, 2, z + 522), "dark")
    for z in (-430, -260, -90):
        b.box((X + 19, -859, z), (38, 40, 2.4), "dark")
    gate_valve(b, (X + 20, -1016, -504), (0, 1, 0), (0, 0, 1), 5, 17)
    b.done("westpipes")


def cabletray():
    """A ladder tray under the low deck's slab, its cables laid in it, on threaded rods."""
    b, x, z = Builder(ORIGIN["cabletray"]), -20, -492
    y0, y1 = -824, -622
    for s in (-1, 1):
        b.box((x + s * 9, (y0 + y1) / 2, z), (0.8, y1 - y0, 5), "galv")
        b.box((x + s * 8.2, (y0 + y1) / 2, z + 2.3), (2, y1 - y0, 0.6), "galv")
    n = 18
    for i in range(n + 1):
        b.box((x, y0 + 4 + (y1 - y0 - 8) * i / n, z - 1.6), (17.6, 2, 0.8), "galv")
    rng = [0.7, -0.5, 0.3, -0.8, 0.5, -0.2]
    for i, (r, mat) in enumerate(((1.3, "dark"), (1.0, "dark"), (1.5, "dark"), (0.8, "red"), (1.1, "dark"), (0.9, "dark"))):
        cx = x - 6.6 + i * 2.7
        path = [(cx + rng[(i + k) % 6] * 0.5, y0 - 2 + (y1 - y0 + 4) * k / 10, z - 1.2 + r) for k in range(11)]
        b.tube(path, r, mat, 8)
    for y in (y0 + 12, (y0 + y1) / 2, y1 - 12):
        b.box((x, y, z - 3.4), (24, 2.4, 2), "galv")
        for s in (-1, 1):
            b.tube([(x + s * 10.8, y, z - 4.4), (x + s * 10.8, y, -472)], 0.4, "galv", 6)
    b.done("cabletray")


def safety():
    """The east wall's muster point: the board, lifejackets and breathing sets in their cabinets."""
    b, W = Builder(ORIGIN["safety"]), 46

    def cabinet(y, z, w, h, mat, words, size):
        b.box((W - 4, y, z), (8, w, h), mat, c=1.2)
        for s in (-1, 1):                                   # two doors with a seam, hinges and a catch
            b.box((W - 8.3, y + s * w / 4, z), (0.9, w / 2 - 0.8, h - 3), mat, c=0.35)
            for dz in (-0.32, 0.32):
                b.cyl((W - 8.6, y + s * (w / 2 - 0.6), z + dz * h - 2), (W - 8.6, y + s * (w / 2 - 0.6), z + dz * h + 2), 0.6, "galv", 8)
        b.box((W - 9, y, z - 2), (1, 3, 4), "galv", c=0.3)
        for i, line in enumerate(words):
            b.text(line, (W - 8.85, y, z + h * 0.3 - i * (size + 1.6)), -1, size, "white", along_x=True)
    cabinet(-712, -583, 40, 34, "orange", ["LIFEJACKETS"], 5.2)
    cabinet(-794, -583, 34, 34, "green", ["BREATHING", "APPARATUS"], 4.4)
    for y in (-794, -712):
        for dz in (-20,):
            b.box((W - 3, y, -583 + dz), (6, 26, 1.6), "dark")
    b.box((W - 1.2, -753, -587), (1.2, 32, 26), "green", c=0.3)
    b.box((W - 1.9, -753, -587), (0.3, 30, 24), "white", c=0.05)
    b.box((W - 2.1, -753, -587), (0.3, 28.6, 22.6), "green", c=0.05)
    for i, (words, size) in enumerate((("MUSTER", 6.4), ("STATION", 6.4), ("B", 6.4))):
        b.text(words, (W - 2.35, -753, -580 - i * 7.4), -1, size * 0.9, "white", along_x=True)
    b.done("safety")


def gas_detector():
    """A gas detector head on its bracket (front +X), with the junction box over it."""
    b = Builder()
    b.box((0.4, 0, 2), (0.8, 7, 20), "galv")
    b.box((3, 0, 6), (4.6, 7, 7), "yellow", c=0.8)
    b.tube([(3.5, 0, 2.5), (3.5, 0, -1)], 0.9, "galv", 10)
    b.cyl((3.5, 0, -6), (3.5, 0, -1), 2.2, "dark", 16)
    b.cyl((3.5, 0, -8), (3.5, 0, -6), 1.7, "galv", 16)
    b.tube([(3, 0, 9.5), (3, 0, 40)], 0.7, "galv", 8)
    b.done("gas_detector")


def door_leaf():
    """The BackHall's watertight door, folded back flat on the west wall and hooked there: ribs, dogs, wheel, hinges."""
    b = Builder(ORIGIN["door_leaf"])
    X, y0, y1, z0, z1 = -573, -1189, -1137, -653, -567
    ym, zm = (y0 + y1) / 2, (z0 + z1) / 2
    b.box((X + 1.5, ym, zm), (2.4, y1 - y0, z1 - z0), "red", c=0.7)
    for y in (y0 + 2.5, y1 - 2.5):
        b.box((X + 3.2, y, zm), (2.2, 3, z1 - z0 - 2), "red", c=0.5)
    for z in (z0 + 2.5, z0 + 29, z1 - 29, z1 - 2.5):
        b.box((X + 3.2, ym, z), (2.2, y1 - y0 - 4, 3), "red", c=0.5)
    for z in (z0 + 12, zm, z1 - 12):
        for y in (y0 + 6, y1 - 6):
            b.cyl((X + 2.6, y, z), (X + 5, y, z), 1.5, "galv", 10)
            b.beam((X + 4.6, y, z), (X + 4.6, y + (6 if y > ym else -6) * 0.8, z + 1), 1.8, 1.1, "galv", (1, 0, 0))
    handwheel(b, (X + 6.2, ym, zm), (1, 0, 0), 7.5, "yellow")
    b.cyl((X + 2, ym, zm), (X + 6, ym, zm), 1.6, "galv", 12)
    b.text("KEEP SHUT", (X + 2.8, ym, z1 - 15), 1, 6, "white", along_x=True)
    b.done("door_leaf")


def splice():
    """The bolted plate where a wall post meets a girder (front +X), rusting at its bolts."""
    b = Builder()
    b.box((0.45, 0, 0), (0.9, 15, 15), "dark", c=0.25)
    for y in (-5.2, 0, 5.2):
        for z in (-5.2, 5.2):
            b.cyl((0.85, y, z), (0.98, y, z), 1.7, "rust", 12)
            b.bolt((0.9, y, z), (1, 0, 0), 0.95, 0.9)
    b.done("splice")


def louvre():
    """A framed intake louvre (front +X, origin on the wall behind its middle): angled blades over a dark duct."""
    b, w, h = Builder(), 76, 56
    b.box((2.2, 0, 0), (0.6, w - 4, h - 4), "dark", c=0.1)
    for s in (-1, 1):
        b.box((3.4, s * (w / 2 - 2), 0), (6.4, 4, h), "grey", c=0.5)
        b.box((3.4, 0, s * (h / 2 - 2)), (6.4, w - 8, 4), "grey", c=0.5)
        for i in range(5):
            b.bolt((6.6, s * (w / 2 - 2), (i - 2) * 11.5), (1, 0, 0), 0.7, 0.5)
    b.box((4, 0, 0), (3, 1.6, h - 8), "grey")
    n, t = 9, math.radians(38)
    rot = Matrix(((math.cos(t), 0, math.sin(t)), (0, 1, 0), (-math.sin(t), 0, math.cos(t))))
    for i in range(n):
        b.box((4.1, 0, (i - (n - 1) / 2) * (h - 10) / n), (4.6, w - 8, 0.6), "galv", rot, 0.15)
    b.done("louvre")


def patch(w, h, mat):
    """A repair: a doubler plate bolted over the wall, its bolts rusting (front +X)."""
    b = Builder()
    b.box((2.7, 0, 0), (1.4, w, h), mat, c=0.4)
    for n, along in ((max(2, round(w / 13)), 0), (max(2, round(h / 13)), 1)):
        for i in range(n + 1):
            for s in (-1, 1):
                k = -1 + 2 * i / n
                y, z = (k * (w / 2 - 2.5), s * (h / 2 - 2.5)) if not along else (s * (w / 2 - 2.5), k * (h / 2 - 2.5))
                if along and i in (0, n):
                    continue
                b.cyl((3.3, y, z), (3.48, y, z), 1.3, "rust", 10)
                b.bolt((3.4, y, z), (1, 0, 0), 0.75, 0.6)
    b.done("patch")


def hatch():
    """A dogged access hatch in the wall (front +X)."""
    b, w, h = Builder(), 38, 48
    b.box((2.6, 0, 0), (2.4, w, h), "dark", c=0.6)
    b.box((4.4, 0, 0), (1.8, w - 7, h - 7), "grey", c=0.7)
    for y in (-1, 1):
        for z in (-15, 0, 15):
            b.cyl((3.6, y * (w / 2 - 2), z), (5.6, y * (w / 2 - 2), z), 1.2, "galv", 10)
            b.beam((5.4, y * (w / 2 - 2), z), (5.4, y * (w / 2 - 7), z + 1), 1.8, 1, "galv", (1, 0, 0))
    for z in (-3, 3):
        b.tube([(5.2, 0, z), (6.8, 0, z)], 0.5, "yellow", 8)
    b.tube([(6.8, 0, -4), (6.8, 0, 4)], 0.6, "yellow", 8)
    b.done("hatch")


def hpu():
    """What makes the plain vessel a hydraulic power unit: a skid, accumulators, a gauge board, a level glass, its cap and plate."""
    b, cx, cy, F = Builder(ORIGIN["hpu"]), 13, -1157, -656

    def at(deg, r, z):
        t = math.radians(deg)
        return Vector((cx + r * math.cos(t), cy + r * math.sin(t), z))
    for s in (-1, 1):
        b.box((cx, cy + s * 30.5, F + 2.2), (64, 3, 4.4), "dark")
        b.box((cx + s * 30.5, cy, F + 2.2), (3, 58, 4.4), "dark")
    for deg in (118, 142):                              # accumulators, strapped to the shell
        p = at(deg, 36.5, 0)
        b.cyl((p.x, p.y, F + 9), (p.x, p.y, F + 50), 4.4, "red", 20)
        b.tube([(p.x, p.y, F + 50), (p.x, p.y, F + 52.4)], 3.2, "red", 20)
        b.cyl((p.x, p.y, F + 52), (p.x, p.y, F + 56), 1.5, "galv", 12)
        b.cyl((p.x, p.y, F + 4), (p.x, p.y, F + 9), 1.8, "galv", 12)
        for z in (18, 40):
            b.cyl((p.x, p.y, F + z), (p.x, p.y, F + z + 2), 4.8, "galv", 20)
            b.beam(p + Vector((0, 0, F + z + 1)), at(deg, 30, F + z + 1), 3, 1.6, "dark")
    a, c = at(118, 36.5, F + 56), at(142, 36.5, F + 56)
    b.tube(rounded([a, a + Vector((0, 0, 5)), c + Vector((0, 0, 5)), c], 3), 0.8, "galv", 8)
    # The gauge board on the side players pass.
    d = (at(166, 1, 0) - at(0, 0, 0)).normalized()
    rot = Matrix((d, Vector((-d.y, d.x, 0)), Vector((0, 0, 1)))).transposed()
    b.box(at(166, 33, F + 50), (4, 17, 21), "grey", rot, 0.8)
    side = Vector((-d.y, d.x, 0))
    for dy, dz, r in ((-4.2, 5, 3), (4.2, 5, 3), (-4.2, -4, 2.2)):
        gauge(b, at(166, 35, F + 50 + dz) + side * dy, d, r)
    for i, m in enumerate(("green", "red")):
        q = at(166, 35, F + 46) + side * (2.6 + i * 3.6)
        b.cyl(q, q + d * 1.1, 1.2, m, 12)
    b.tube([at(166, 33, F + 39.5), at(166, 33, F + 6)], 0.8, "dark", 8)
    # The level glass, and the plate with the unit's name.
    for z in (12, 38):
        b.beam(at(197, 30, F + z), at(197, 34, F + z), 2.4, 2.4, "galv")
    b.tube([at(197, 33.6, F + 11), at(197, 33.6, F + 39)], 1.1, "white", 12)
    b.tube([at(197, 33.6, F + 13), at(197, 33.6, F + 29)], 1.2, "red", 12)
    b.box((cx, cy + 31.2, F + 44), (17, 1.6, 7), "white", c=0.2)
    b.text("HPU-1", (cx, cy + 32.05, F + 44), 1, 5, "dark")
    # On its head: the filler cap, a breather and two lifting eyes.
    b.cyl((3, -1149, F + 76), (3, -1149, F + 81), 4.2, "dark", 20)
    b.cyl((3, -1149, F + 81), (3, -1149, F + 82.4), 4.8, "yellow", 20)
    b.cyl((12, -1141, F + 75), (12, -1141, F + 80), 1.4, "galv", 10)
    b.cyl((12, -1141, F + 80), (12, -1141, F + 84), 2.6, "dark", 14)
    # A drain with its cock.
    b.cyl(at(78, 29, F + 9), at(78, 36, F + 9), 1.4, "galv", 12)
    handwheel(b, at(78, 36.5, F + 9), at(78, 1, 0) - at(0, 0, 0), 2.6)
    b.done("hpu")


def cargo():
    """The laydown area by the lift: webbing and a consignment plate on the crate, slings on the low one, a drip tray under the drum."""
    b, F = Builder(ORIGIN["cargo"]), -656
    x, y, h = 23, -960, 22.5
    for dy in (-11, 11):
        b.box((x, y + dy, F + 44.6), (2 * h + 0.6, 2.4, 0.5), "orange", c=0.1)
        for s in (-1, 1):
            b.box((x + s * h, y + dy, F + 22.3), (0.5, 2.4, 44.4), "orange", c=0.1)
        b.box((x - h - 0.7, y + dy, F + 27), (1.4, 3.2, 6), "galv", c=0.3)
        b.box((x - h - 1.4, y + dy, F + 29), (0.8, 2.6, 5), "dark", c=0.2)
    b.box((x - h - 0.2, y, F + 30), (0.4, 16, 9), "white", c=0.1)
    b.text("RIG 7", (x - h - 0.45, y, F + 32), -1, 3.6, "dark", along_x=True)
    b.text("DECK STORES", (x - h - 0.45, y, F + 27.6), -1, 2, "dark", along_x=True)
    # Wire slings coiled on the low crate, with their ring and shackle.
    X, Y, Z = 20, -908, F + 22.3
    for i, (r, z, e) in enumerate(((13, 0.8, 0), (11.8, 0.9, 1), (12.6, 2.2, 0.6), (10.6, 2.1, -0.8), (11.9, 3.5, 0.3))):
        ring = [(X + e + r * math.cos(t * math.pi / 16), Y + e * 0.6 + r * 0.92 * math.sin(t * math.pi / 16), Z + z) for t in range(33)]
        b.tube(ring, 0.75, "galv" if i % 2 else "dark", 8, False)
    ring = [(X - 9 + 3.4 * math.cos(t * math.pi / 10), Y + 6 + 3.4 * math.sin(t * math.pi / 10), Z + 4.8) for t in range(21)]
    b.tube(ring, 0.8, "yellow", 8, False)
    # The drip tray.
    cx, cy, w = 25.5, -1024, 41
    b.box((cx, cy, F + 0.6), (w, w, 1), "dark", c=0.2)
    for s in (-1, 1):
        b.box((cx, cy + s * w / 2, F + 1.9), (w + 1, 1, 3.6), "yellow", c=0.3)
        b.box((cx + s * w / 2, cy, F + 1.9), (1, w - 1, 3.6), "yellow", c=0.3)
    b.done("cargo")


def laydown():
    """The area's name, painted on the floor (read towards +Y)."""
    b = Builder()
    b.text("LAYDOWN AREA", (0, 0, 0.3), 1, 11, "yellow", True)
    b.done("laydown")


# Beside the flights along the north wall: (x0, x1, the band's top at x0 and its slope, the treads' height at x0 and slope).
WALL_FLIGHTS = [(-480, -304, -298.9, 0.43, -356, 0.4375), (-480, -296, -501.9, 0.53, -560, 0.5417)]


def stairwall():
    """The painted band up the stairs as one slope, over the lining's steps, with a handrail and two conduits on the wall."""
    b, Y = Builder(ORIGIN["stairwall"]), -584

    def strip(x0, x1, lo, hi, depth, mat):
        """A sheared plate from the wall out to depth: lo and hi give its edges' heights at x."""
        y = Y - depth
        front = [(x0, y, lo(x0)), (x1, y, lo(x1)), (x1, y, hi(x1)), (x0, y, hi(x0))]
        back = [(px, Y, pz) for px, _, pz in front]
        b.add(front, [(0, -1, 0)] * 4, [[0, 1, 2, 3]], mat)
        for i, j, n in ((3, 2, (0, 0, 1)), (0, 1, (0, 0, -1)), (0, 3, (-1, 0, 0)), (1, 2, (1, 0, 0))):
            b.add([front[i], front[j], back[j], back[i]], [n] * 4, [[0, 1, 2, 3]], mat)
    for x0, x1, top0, k, tread0, m in WALL_FLIGHTS:
        def top(x, d=0):
            return top0 + k * (x - x0) + d

        def tread(x, d=0):
            return tread0 + m * (x - x0) + d
        strip(x0, x1, lambda x: tread(x, 5), lambda x: top(x, -9), 5, "dark")
        strip(x0, x1, lambda x: top(x, -9), lambda x: top(x, -3), 5, "red")
        strip(x0, x1, lambda x: top(x, -3), lambda x: top(x, 0.5), 6.5, "grey")
        # The handrail, turned back to the wall at both ends.
        ry, rail = Y - 9.5, [(x, tread(x, 34)) for x in (x0 + 8, x1 - 8)]
        (ax, az), (cx, cz) = rail
        b.tube(rounded([(ax, Y - 4, az), (ax, ry, az), (cx, ry, cz), (cx, Y - 4, cz)], 3), 1.3, "yellow", 12)
        for i in range(4):
            x = ax + (cx - ax) * (i + 0.5) / 4
            z = tread(x, 34)
            b.tube(rounded([(x, ry, z - 1), (x, ry, z - 4), (x, Y - 5, z - 4)], 2), 0.6, "yellow", 8)
            b.cyl((x, Y - 5.8, z - 4), (x, Y - 4.8, z - 4), 2, "yellow", 14)
        for off, r in ((15, 1.1), (19, 0.8)):
            b.tube([(x0 + 4, Y - 2.6, top(x0 + 4, off)), (x1 - 4, Y - 2.6, top(x1 - 4, off))], r, "galv", 10)
        for i in range(5):
            x = x0 + 12 + (x1 - x0 - 24) * i / 4
            b.box((x, Y - 1.8, top(x, 17)), (2.4, 3.6, 8), "dark", c=0.3)
    b.done("stairwall")


# The feet of the stairwell's top rails (outside.mjs): stock ones stay white under any tint.
TOP_FEET = [(-286, y) for y in (-830, -828, -764, -700, -692, -684, -676)] + [(x, -678) for x in (-480, -416, -352, -288)] \
    + [(x, -830) for x in (-260, -254, -244)] + [(-482, y) for y in (-722, -694, -690, -678)]


def top_feet():
    b, z = Builder(ORIGIN["top_feet"]), -144
    for x, y in TOP_FEET:
        b.box((x, y, z + 1.3), (8, 8, 2.7), "yellow", c=0.5)
        b.cyl((x, y, z + 2.4), (x, y, z + 7.5), 2.2, "yellow", 14)
        for i in (-1, 1):
            for j in (-1, 1):
                b.bolt((x + i * 3, y + j * 3, z + 2.6), (0, 0, 1), 0.5, 0.4)
    b.done("top_feet")


def guard(b, points, floor, every=60):
    """A tube guardrail along points (its top rail) over a level floor: knee rail, kick plate, posts on foot plates."""
    b.tube(rounded(points, 6), 1.7, "yellow", 12)
    b.tube(rounded([(x, y, z - 18) for x, y, z in points], 5), 1.0, "yellow", 8)
    done = []
    for p, q in zip(points, points[1:]):
        p, q = Vector(p), Vector(q)
        d, length = (q - p).normalized(), (q - p).length
        b.beam((p.x, p.y, floor + 3), (q.x, q.y, floor + 3), 0.6, 5, "yellow", c=0.1)
        n = max(1, math.ceil(length / every))
        for i in range(n + 1):
            s = p + d * min(max(length * i / n, 6), length - 6)
            if any((s - t).length < 14 for t in done):
                continue
            done.append(s)
            b.tube([(s.x, s.y, floor), (s.x, s.y, s.z)], 1.25, "yellow", 10)
            b.box((s.x, s.y, floor + 0.5), (6, 6, 1), "yellow")
            for e in (-1, 1):
                b.bolt((s.x + e * 2, s.y + e * 2, floor + 1), (0, 0, 1), 0.55, 0.5)


def pool_rails():
    """Round the ledge over the water: the west and south sides in one run, and the east side north of the stair's head."""
    b = Builder(ORIGIN["pool_rails"])
    guard(b, [(198, -420, -730), (198, -746, -730), (756, -746, -730)], -772)
    guard(b, [(760, -676, -730), (760, -420, -730)], -772)
    # The corner's post carries the walkway over it.
    b.cyl((198, -746, -772), (198, -746, -672), 2.6, "grey", 16)
    for z, s in ((-772, 1), (-672, -1)):
        b.box((198, -746, z + s * 0.6), (10, 10, 1.2), "grey")
    b.done("pool_rails")


def pool_deckrail():
    """The upper landing's rail, and the three hangers that hold the landing from over it."""
    b = Builder(ORIGIN["pool_deckrail"])
    guard(b, [(-110, -466, -470), (174, -466, -470), (174, -878, -470)], -512)
    for x, y, top in ((174, -466, -161), (174, -574, -161), (34, -466, -289)):
        b.cyl((x, y, -512), (x, y, top), 2.0, "grey", 14)
        for z, s in ((-512, 1), (top, -1)):
            b.box((x, y, z + s * 0.7), (9, 9, 1.4), "grey")
        for z in (-400, -320):
            b.cyl((x, y, z - 3), (x, y, z + 3), 2.7, "dark", 14)
    b.done("pool_deckrail")


def pool_jib():
    """The hook over the pool as a jib: an I-beam out from the south, tied up to the roof, with a wire hoist at its end."""
    b = Builder(ORIGIN["pool_jib"])
    y0, y1, X = -736, -584, 477
    for z, h in ((-319.2, 2.4), (-336.8, 2.4)):
        b.box((X, (y0 + y1) / 2, z), (22, y1 - y0, h), "yellow", c=0.4)
    b.box((X, (y0 + y1) / 2, -328), (2, y1 - y0, 16), "yellow", c=0.2)
    for y in (-730, -690, -650, -610, -590):
        for e in (-1, 1):
            b.box((X + e * 5.6, y, -328), (9, 1.2, 15.4), "yellow", c=0.2)
    for y, top in ((-606, -640), (-700, -716)):                   # tie rods to the roof
        for e in (-1, 1):
            b.cyl((X + e * 8, y, -318), (X + e * 8, top, -161), 0.9, "grey", 10)
            b.box((X + e * 8, y, -316.6), (4, 6, 2.6), "grey")
        b.box((X, top, -161.8), (26, 10, 1.6), "grey")
    # The cradle the riser's pump pipe rests in, where it meets the beam; not higher than the pipe, which can be walked.
    b.box((X, -737.5, -334), (44, 3, 40), "grey", c=0.4)
    for e in (-1, 1):
        for z in (-349, -319):
            b.bolt((X + e * 18, -735.8, z), (0, 1, 0), 1.4, 1)
    for e in (-1, 1):
        b.text("SWL 5 T", (X + e * 1.3, -670, -328), e, 9, "dark", along_x=True)
    # The hoist: a drum between end plates, its motor, gearbox and the trolley's wheels on the lower flange.
    for y in (-612, -574):
        b.box((X, y, -351), (20, 2, 24), "dark")
        for e in (-1, 1):
            b.cyl((X + e * 9, y - 2, -334), (X + e * 9, y + 2, -334), 2.4, "galv", 14)
    b.cyl((X, -611, -353), (X, -575, -353), 7, "galv", 24)
    for i in range(11):
        b.cyl((X, -608 + i * 3, -353), (X, -606.6 + i * 3, -353), 7.6, "dark", 20)
    b.cyl((X, -628, -353), (X, -613, -353), 7.5, "teal", 20)
    b.box((X, -568, -351), (15, 11, 20), "teal", c=1)
    # Two falls of wire, the block and its hook.
    for e in (-1, 1):
        b.cyl((X + e * 4, -585, -356), (X + e * 4, -585, -534), 0.45, "dark", 6)
    b.box((X, -585, -542), (13, 9, 20), "yellow", c=1.6)
    for e in (-1, 1):
        b.cyl((X, -585 + e * 4.6, -539), (X, -585 + e * 5.4, -539), 5, "dark", 18)
        b.box((X, -585 + e * 4.8, -549), (13.2, 0.4, 3), "dark", c=0.1)
    b.cyl((X, -585, -556), (X, -585, -551), 1.8, "galv", 12)
    hook = [(X, -585 + 4.6 * math.sin(t), -561.5 + 4.6 * math.cos(t)) for t in [math.radians(a) for a in range(0, 281, 20)]]
    b.tube([(X, -585, -555)] + hook, 1.15, "galv", 10)
    b.done("pool_jib")


def pool_tensioner():
    """On the block at the pool's north edge, over the riser: four hydraulic cylinders that keep it in tension."""
    b = Builder(ORIGIN["pool_tensioner"])
    wall = -470
    for x in (412, 436, 460, 484):
        b.cyl((x, wall - 7, -738), (x, wall - 7, -640), 5.4, "teal", 20)
        b.cyl((x, wall - 7, -640), (x, wall - 7, -590), 2.6, "galv", 16)
        for z in (-738, -641):
            b.cyl((x, wall - 7, z - 2), (x, wall - 7, z + 2), 6.4, "dark", 20)
        b.box((x, wall - 6, -586), (8, 10, 9), "dark", c=0.8)
        b.box((x, wall - 6, -744), (9, 11, 8), "dark", c=0.8)
        for z in (-712, -664):
            b.box((x, wall - 3, z), (13, 6, 4), "dark")
        b.tube(rounded([(x + 5, wall - 8, -648), (x + 9, wall - 9, -640), (x + 9, wall - 3, -618), (x + 9, wall - 2, -606)], 6), 0.8, "dark", 8)
    b.tube([(404, wall - 2.4, -606), (500, wall - 2.4, -606)], 1.6, "teal", 12)
    b.box((448, wall - 0.8, -572.5), (92, 1.2, 13), "white", c=0.2)
    b.text("RISER TENSIONER", (448, wall - 1.5, -572.5), -1, 8, "dark")
    b.done("pool_tensioner")


def pool_main():
    """The sea-water main: out of the west wall, along the north one, round the corner's column and down the east one."""
    b, Z, Y, X = Builder(ORIGIN["pool_main"]), -416, -290, 879
    lagged(b, [(66, Y, Z), (846, Y, Z), (846, -322, Z), (X, -322, Z), (X, -874, Z)], 7, 13, "teal", 96)
    b.cyl((66, Y, Z), (69, Y, Z), 11, "dark", 24)
    b.cyl((X, -877, Z), (X, -873, Z), 11, "dark", 24)
    for x in (110, 236, 350, 530, 610, 790):
        hanger(b, (x, Y, Z), 7, (x, -274.5, Z), (1, 0, 0))
    for y in (-380, -500, -640, -750, -840):
        hanger(b, (X, y, Z), 7, (893.5, y, Z))
    for x in (290, 560):
        flange(b, (x, Y, Z), (1, 0, 0), 10)
    for y in (-450, -700):
        flange(b, (X, y, Z), (0, 1, 0), 10)
    gate_valve(b, (700, Y, Z), (1, 0, 0), (0, -1, 0), 7, 22)
    gate_valve(b, (X, -560, Z), (0, 1, 0), (-1, 0, 0), 7, 22)
    # The suction drop through the deck to the pool, with its own valve.
    b.tube(rounded([(640, Y, Z), (640, Y, -436), (640, -282, -444), (640, -282, -655)], 5), 4.2, "teal", 16)
    flange(b, (640, Y, Z - 10), (0, 0, 1), 7)
    gate_valve(b, (640, -282, -596), (0, 0, 1), (0, -1, 0), 4.2, 13)
    b.cyl((640, -282, -655.8), (640, -282, -653.6), 8, "dark", 20)
    b.box((640, -276, -520), (12, 4, 3), "dark")
    gauge(b, (672, Y - 7, Z), (0, -1, 0))
    for x in (180, 460):                                         # its plates, read from the room
        b.box((x, Y - 7.4, Z), (26, 0.6, 9), "white", c=0.15)
        b.text("SW-201", (x, Y - 7.8, Z), -1, 6, "dark")
    tag(b, "SW-201", (X - 7.4, -790, Z), 6)
    # Instrument air, a thin line over it.
    b.tube(rounded([(66, -279, -396), (858, -279, -396), (858, -310, -396), (889, -310, -396), (889, -874, -396)], 6), 1.6, "galv", 10)
    b.done("pool_main")


def hall_main():
    """BackHall: the diesel main and two thinner lines along the south wall, under its ceiling, down through the floor at the east end."""
    b, W = Builder(ORIGIN["hall_main"]), -1342
    for y, z, r, mat, x1 in ((-1332, -534, 6, "orange", 624), (-1317, -531, 3, "galv", 608), (-1333, -552, 3, "dark", 604)):
        b.tube(rounded([(-590, y, z), (x1, y, z), (x1, y, -655)], 11, 7), r, mat, 18)
        b.cyl((x1, y, -655.8), (x1, y, -653.8), r + 3.5, "dark", 20)
        for x in (-420, -180, 90, 330, 520):
            flange(b, (x + r, y, z), (1, 0, 0), r + 2.8, "dark" if mat != "orange" else "orange")
    for x in (-540, -340, -240, -90, 30, 160, 260, 440, 560):          # a bracket under all three, its strut and wall plate
        b.box((x, -1327, -541.5), (3, 30, 2.4), "dark")
        b.box((x, -1333, -556.2), (3, 18, 2), "dark")
        b.box((x, W + 0.8, -548), (8, 1.6, 26), "dark")
        b.beam((x, W + 1.5, -570), (x, -1322, -543), 1.8, 1.6, "dark", (1, 0, 0))
        for z in (-538, -558):
            b.bolt((x + 2.8, W + 1.6, z), (0, 1, 0), 0.7, 0.6)
    gate_valve(b, (-10, -1332, -534), (1, 0, 0), (0, 1, 0), 6, 21)
    gate_valve(b, (624, -1332, -600), (0, 0, 1), (0, 1, 0), 6, 21)
    gauge(b, (22, -1325.5, -534), (0, 1, 0))
    for x in (-460, -130, 210, 480):
        b.box((x, -1325.6, -534), (24, 0.6, 7.5), "white", c=0.15)
        b.text("DO-301", (x, -1325.2, -534), 1, 5, "dark")
    b.done("hall_main")


def hall_rail():
    """BackHall: the tube rail up the stair to the walkway and along its open side."""
    b, y = Builder(ORIGIN["hall_rail"]), -1150
    nose = lambda x: min(-656 + (x - 446) * 0.5625, -512)
    top = [(446, y, -622), (704, y, -478), (892, y, -478)]
    b.tube(rounded(top, 6), 1.7, "yellow", 12)
    b.tube(rounded([(x, y, z - 17) for x, y, z in top], 5), 1.0, "yellow", 8)
    b.beam((710, y, -509), (892, y, -509), 0.6, 5, "yellow", c=0.1)
    for x in (447, 512, 576, 640, 702, 765, 828, 890):
        z = -622 + (min(x, 704) - 446) * 144 / 258
        b.tube([(x, y, nose(x) - (1 if x < 704 and x > 450 else 0)), (x, y, z)], 1.25, "yellow", 10)
        if x > 700 or x < 450:
            b.box((x, y, nose(x) + 0.5), (6, 4, 1), "yellow")
    b.done("hall_rail")


def plate(b, words, x, y, z, sgn, w):
    b.box((x, y, z), (w, 0.6, 7), "white", c=0.15)
    b.text(words, (x, y + sgn * 0.4, z), sgn, 4.6, "dark")


def long_low():
    """LongHall, lower level: the cable tray along the south wall, and the lube oil line with its return along the north one."""
    b, y, z = Builder(ORIGIN["long_low"]), -239, -290
    x0, x1 = 690, 1262
    for s in (-1, 1):
        b.box(((x0 + x1) / 2, y + s * 8, z), (x1 - x0, 0.8, 5), "galv")
        b.box(((x0 + x1) / 2, y + s * 7.2, z + 2.3), (x1 - x0, 2, 0.6), "galv")
    n = 48
    for i in range(n + 1):
        b.box((x0 + 4 + (x1 - x0 - 8) * i / n, y, z - 1.6), (2, 15.6, 0.8), "galv")
    rng = [0.7, -0.5, 0.3, -0.8, 0.5, -0.2, 0.6]
    for i, (r, mat) in enumerate(((1.3, "dark"), (1.0, "dark"), (1.4, "dark"), (0.8, "red"), (1.0, "dark"))):
        cy, h = y - 5.6 + i * 2.7, z - 1.2 + r
        run = [(x0 + 24 + (x1 - x0 - 48) * k / 24, cy + rng[(i + k) % 7] * 0.5, h) for k in range(25)]
        a, c = x0 + 4 + i * 2.6, x1 - 4 - i * 2.6                     # both ends turn through the wall's cable transit
        b.tube(rounded([(a, -254, h), (a, cy, h)] + run + [(c, cy, h), (c, -254, h)], 5, 5), r, mat, 8)
    for x in (x0 + 9, x1 - 9):
        b.box((x, -252.4, z), (24, 3.6, 12), "dark")
    for x in (720, 800, 868, 944, 1024, 1104, 1184, 1240):           # cantilever brackets
        b.box((x, y - 1.5, z - 3.4), (3, 19, 2), "dark")
        b.box((x, -253, z - 6), (7, 2, 20), "dark")
        b.beam((x, -252, z - 14), (x, y + 2, z - 4.2), 1.8, 1.4, "dark", (1, 0, 0))
        for dz in (-13, 1.5):
            b.bolt((x + 2.4, -252, z + dz), (0, 1, 0), 0.7, 0.6)
    wall = -128
    for py, pz, r, mat in ((-139, -283, 4, "olive"), (-138, -293, 2.2, "galv")):
        b.tube(rounded([(896, wall, pz), (896, py, pz), (1390, py, pz)], 8, 7), r, mat, 18)
        b.cyl((896, wall - 2, pz), (896, wall - 5, pz), r + 2.6, "dark", 20)
        b.cyl((1386, py, pz), (1390, py, pz), r + 2.6, "dark", 20)
        for x in (1010, 1150, 1290):
            flange(b, (x + r, py, pz), (1, 0, 0), r + 2.2, mat if mat == "olive" else "dark")
    for x in (930, 1000, 1080, 1170, 1250, 1350):
        for h in (-288, -296.2):
            b.box((x, -137, h), (2.6, 18, 1.6), "dark")
        b.box((x, wall - 1, -290), (7, 2, 22), "dark")
        for dz in (-9, 9):
            b.bolt((x, wall - 2, -290 + dz), (0, -1, 0), 0.7, 0.6)
    gate_valve(b, (1110, -139, -283), (1, 0, 0), (0, -1, 0), 4, 15)
    gauge(b, (1132, -143, -283), (0, -1, 0), 2.8)
    for x in (960, 1210):
        plate(b, "LO-411", x, -143.4, -283, -1, 22)
    b.done("long_low")


def long_up():
    """LongHall, upper level: the two lube oil headers under the ceiling along the south wall, and the rail in the opening to CT spawn."""
    b = Builder(ORIGIN["long_up"])
    for y, z, r, mat in ((-240, -178, 5, "olive"), (-230, -176, 2.6, "galv")):
        b.cyl((-398, y, z), (874, y, z), r, mat, 20)
        for x, e in ((-398, 1), (874, -1)):
            b.cyl((x, y, z), (x + e * 4, y, z), r + 2.6, "dark", 20)
        for x in (-250, -40, 170, 380, 590, 750):
            flange(b, (x + r, y, z), (1, 0, 0), r + 2.2, mat if mat == "olive" else "dark")
    for x in (-340, -210, -90, 60, 130, 270, 340, 480, 550, 660, 720, 820):
        b.box((x, -237, -184.2), (3, 28, 2), "dark")
        for y in (-249.5, -224.5):                                    # hung from the ceiling
            b.tube([(x, y, -185.4), (x, y, -160)], 0.45, "galv", 6)
    gate_valve(b, (450, -240, -178), (1, 0, 0), (0, 1, 0), 5, 18)
    for x in (-140, 210, 690):
        plate(b, "LO-410", x, -226.8, -176, 1, 24)
    guard(b, [(130, -126, -234), (382, -126, -234)], -272)
    b.done("long_up")


def climbing(b, points, every=60, kick=True):
    """A tube guardrail up flights and round landings: points are (x, y, rail z, floor z). As guard(), but its floor climbs too."""
    b.tube(rounded([p[:3] for p in points], 6), 1.7, "yellow", 12)
    b.tube(rounded([(x, y, z - 18) for x, y, z, _ in points], 5), 1.0, "yellow", 8)
    done = []
    for p, q in zip(points, points[1:]):
        n = max(1, math.ceil(math.dist(p[:2], q[:2]) / every))
        if kick:
            b.beam((p[0], p[1], p[3] + 3), (q[0], q[1], q[3] + 3), 0.6, 5, "yellow", c=0.1)
        for i in range(n + 1):
            x, y, z, f = (u + (v - u) * i / n for u, v in zip(p, q))
            if any(math.dist((x, y, f), t) < 14 for t in done):          # a flight may pass over another
                continue
            done.append((x, y, f))
            b.tube([(x, y, f - 2), (x, y, z)], 1.25, "yellow", 10)
            b.box((x, y, f + 0.5), (6, 6, 1), "yellow")
            for e in (-1, 1):
                b.bolt((x + e * 2, y + e * 2, f + 1), (0, 0, 1), 0.55, 0.5)


def ramp_rails():
    """The Ramp: one rail from the lower walkway up all three flights to the main deck, the outer one, and the decks' columns."""
    b = Builder(ORIGIN["ramp_rails"])
    climbing(b, [(-238, -572, -478, -512), (-238, -16, -478, -512), (-238, 226, -374, -408), (-290, 226, -374, -408), (-290, 217, -374, -405),
                 (-290, -18, -238, -272), (-238, -18, -238, -272), (-238, 222, -109, -144), (-238, 302, -106, -144), (-130, 302, -106, -144)])
    climbing(b, [(-382, -110, -238, -272), (-382, -18, -238, -272), (-382, 218, -374, -406), (-382, 318, -374, -408), (-130, 318, -374, -408)])
    for y, top in ((-18, -288), (-162, -304), (-306, -304), (-450, -304)):
        b.cyl((-238, y, -512), (-238, y, top), 2.6, "grey", 16)
        for z, e in ((-512, 1), (top, -1)):
            b.box((-238, y, z + e * 0.7), (10, 10, 1.4), "grey")
    b.done("ramp_rails")


def ramp_pipes():
    """The fuel gas line with its drain, on the Ramp's wall over the lower walkway: both turn into the wall before the first flight."""
    b, wall, y0, y1 = Builder(ORIGIN["ramp_pipes"]), -130, -560, -40
    for x, z, r, mat in ((-139, -338, 4, "yellow"), (-137, -350, 2.2, "galv")):
        b.tube(rounded([(wall, y0, z), (x, y0, z), (x, y1, z), (wall, y1, z)], 8, 7), r, mat, 18)
        for y in (y0, y1):
            b.cyl((wall - 1, y, z), (wall - 4, y, z), r + 2.6, "dark", 20)
        for y in (-420, -250, -110):
            flange(b, (x, y, z), (0, 1, 0), r + 2.2, mat if mat == "yellow" else "dark")
    for y in (-520, -390, -280, -140, -70):
        for h in (-343, -353.2):
            b.box((-138, y, h), (18, 2.6, 1.6), "dark")
        b.box((wall - 1, y, -347), (2, 7, 22), "dark")
        for dz in (-9, 9):
            b.bolt((wall - 2, y, -347 + dz), (-1, 0, 0), 0.7, 0.6)
    gate_valve(b, (-139, -210, -338), (0, 1, 0), (-1, 0, 0), 4, 15)
    for y in (-460, -330):
        tag(b, "FG-510", (-143.6, y, -338), 4.6)
    b.done("ramp_pipes")


def side_rail():
    """SideHall: the guardrail round the stairwell, its low end at the head of the stair, and the handrail down the north wall."""
    b = Builder(ORIGIN["side_rail"])
    guard(b, [(67, 126, 34.3), (306, 126, 34.3), (306, 205, 34.3)], -8)
    b.tube(rounded([(80, 126, 34.3), (65, 126, 34.3), (34, 126, -7)], 5), 1.7, "yellow", 12)
    b.box((33.5, 126, -7.4), (7, 6, 1.2), "yellow")
    y, fall = 200.5, 136 / 280
    b.tube(rounded([(-52, 206, 27), (-52, y, 27), (-24, y, 27), (256, y, -109), (296, y, -109), (296, 206, -109)], 4, 6), 1.4, "yellow", 12)
    for x in (-38, 20, 78, 136, 194, 250, 284):
        z = 27 - max(0, min(280, x + 24)) * fall
        b.tube(rounded([(x, y, z - 1), (x, y, z - 4.5), (x, 206, z - 4.5)], 2, 4), 0.6, "yellow", 8)
        b.cyl((x, 206.4, z - 4.5), (x, 205.2, z - 4.5), 2, "yellow", 14)
    b.done("side_rail")


def side_duct():
    """SideHall: the ventilation duct along the corridor's north wall with its outlets, and the instrument air lines there and in the hall."""
    b, x0, x1 = Builder(ORIGIN["side_duct"]), -110, 622
    y, z, r = 371.5, -42, 8
    b.cyl((x0, y, z), (x1, y, z), r, "galv", 28)
    for x in (x0 + 1, x1 - 1):
        b.cyl((x - 1.2, y, z), (x + 1.2, y, z), r + 2.5, "galv", 28)
    for x in range(-60, 600, 72):                                         # the joints of its lengths, a strap at every other one
        b.cyl((x - 0.7, y, z), (x + 0.7, y, z), r + 0.8, "galv", 28)
        if (x + 60) // 72 % 2:
            b.box((x + 6, (y + 382) / 2 + 2, z + r + 1), (2.4, 382 - y + 6, 1.4), "dark")
            b.tube([(x + 6, y - r - 0.6, z + r + 1), (x + 6, y - r - 0.6, z), (x + 6, y, z - r - 0.6), (x + 6, 380, z - r - 0.6)], 0.7, "dark", 8)
    for x in (20, 236, 452):                                              # outlets, turned down to the walkway
        b.box((x, y - r - 0.5, z - 2), (30, 4, 9), "galv")
        for i in range(4):
            b.box((x, y - r - 2.8, z - 5 + i * 2.2), (27, 1.2, 0.5), "dark")
    for yy, zz, a, e, s in ((230.5, -40, x0, 545, 1), (200.5, 94, -80, x1, -1)):    # the air line and its drain: the corridor's south wall, the hall's north one
        wall = 224 if s > 0 else 208
        b.cyl((a, yy, zz), (e, yy, zz), 2.2, "sky", 18)
        b.cyl((a, yy, zz - 6), (e, yy, zz - 6), 1.1, "galv", 12)
        for x in (a, e):
            b.cyl((x - 1, yy, zz), (x + 1, yy, zz), 4.4, "dark", 18)
        for x in range(int(a) + 50, int(e) - 20, 96):
            b.box((x, (yy + wall) / 2, zz - 2.8), (2.4, abs(yy - wall) + 4, 1.2), "dark")
            b.box((x, wall + s * 1.2, zz - 3), (5, 2, 14), "dark")
        for x in (a + 170, a + 440):
            flange(b, (x, yy, zz), (1, 0, 0), 4, "sky")
        for x in (a + 90, a + 370, a + 560):
            plate(b, "IA-610", x, yy + s * 2.6, zz, s, 20)
    b.done("side_duct")


def ct_rails():
    """CT spawn: the guardrail on the deck's edge over the ramp, round the ladder hole, and up the ramp's open side between the columns."""
    b = Builder(ORIGIN["ct_rails"])
    guard(b, [(382, 4, -341.7), (382, 378, -341.7)], -384)
    b.tube(rounded([(382, 20, -341.7), (382, 2, -341.7), (382, -26, -383)], 5), 1.7, "yellow", 12)
    b.box((382, -26.5, -383.4), (6, 7, 1.2), "yellow")
    guard(b, [(-108, 322, -341.7), (-43, 322, -341.7)], -384)
    for x0, x1 in ((95, 197), (235, 333), (371, 589)):
        def at(x):
            f = -656 + min(1, max(0, (x - 96) / 272)) * 144
            return (x, 354, f + 42.3, f)
        climbing(b, [at(x0), at(x1)])
    b.done("ct_rails")


def ct_pipes():
    """CT spawn: the drinking water main (PW-320) and its return along the hold's south wall, over the door to the Basement."""
    b, x0, x1 = Builder(ORIGIN["ct_pipes"]), -76, 330
    for y, z, r, mat in ((-242, -462, 4.5, "blue"), (-245, -475, 2.4, "galv")):
        b.tube(rounded([(x0, -254, z), (x0, y, z), (x1, y, z), (x1, -254, z)], 9, 7), r, mat, 20)
        for x in (x0, x1):
            b.cyl((x, -254, z), (x, -251, z), r + 2.6, "dark", 20)
        for x in (-30, 150, 300):
            flange(b, (x, y, z), (1, 0, 0), r + 2.2, mat if mat == "blue" else "dark")
    for x in (-56, 40, 110, 200, 262):
        for z in (-467.4, -478.2):
            b.box((x, -246, z), (2.6, 16, 1.6), "dark")
        b.box((x, -253, -472), (7, 2, 22), "dark")
    gate_valve(b, (230, -242, -462), (1, 0, 0), (0, 1, 0), 4.5, 17)
    for x in (5, 175):
        plate(b, "PW-320", x, -236.8, -462, 1, 22)
    b.done("ct_pipes")


part = PARAMS["part"]
if part.startswith("stairs"):
    stairs(part[6:])
else:
    {"rails": rails, "mast": mast, "mast_base": mast_base, "hoist": hoist, "column": column, "column_base": column_base,
     "lift_deck": lift_deck, "lift_sign": lift_sign, "process": process, "westpipes": westpipes, "cabletray": cabletray, "safety": safety,
     "gas_detector": gas_detector, "door_leaf": door_leaf, "splice": splice, "louvre": louvre, "hatch": hatch,
     "patch_a": lambda: patch(66, 54, "grey"), "patch_b": lambda: patch(44, 62, "bulkhead"), "hpu": hpu, "cargo": cargo,
     "pool_rails": pool_rails, "pool_deckrail": pool_deckrail, "pool_jib": pool_jib, "pool_tensioner": pool_tensioner, "pool_main": pool_main, "hall_main": hall_main, "hall_rail": hall_rail, "long_low": long_low, "long_up": long_up, "ramp_rails": ramp_rails, "ramp_pipes": ramp_pipes, "side_rail": side_rail, "side_duct": side_duct, "ct_rails": ct_rails, "ct_pipes": ct_pipes,
     "laydown": laydown, "stairwall": stairwall, "top_feet": top_feet}[part]()
