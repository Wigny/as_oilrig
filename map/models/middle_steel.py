"""Middle's steelwork: the lift's lattice masts and hoist, open stairs, one winding guardrail, the column.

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
    "galv": (STEEL + "galvanised.vmat", 96),
    "tread": ("materials/models/props/de_train/hr_train_s2/train_steel/train_steel_treadplate_01.vmat", 64),
}
ORIGIN = {"rails": (-384, -758, -400), "hoist": (-268, -1020, 0)}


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

    def text(self, words, centre, sgn, size, mat, flat=False):
        """Letters size high, painted on: facing sgn along Y, or flat on a deck and read from the south."""
        cu = bpy.data.curves.new("t", "FONT")
        cu.body, cu.align_x, cu.align_y = words, "CENTER", "CENTER"
        cu.font = bpy.data.fonts.load("C:/Windows/Fonts/impact.ttf", check_existing=True)       # as on the map's signs
        cu.size = size * 1.26
        ob = bpy.data.objects.new("t", cu)
        me = ob.to_mesh()
        x, y, z = centre
        pts = [(x + v.co.x, y + v.co.y, z) if flat else (x - sgn * v.co.x, y, z + v.co.y) for v in me.vertices]
        self.add(pts, [(0, 0, 1) if flat else (0, sgn, 0)] * len(pts), [list(p.vertices) for p in me.polygons], mat)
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


part = PARAMS["part"]
if part.startswith("stairs"):
    stairs(part[6:])
else:
    {"rails": rails, "mast": mast, "mast_base": mast_base, "hoist": hoist, "column": column, "column_base": column_base,
     "lift_deck": lift_deck, "lift_sign": lift_sign}[part]()
