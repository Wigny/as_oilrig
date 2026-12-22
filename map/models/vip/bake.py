# bake.py: the sculpted face's game mesh, UVs, dense-to-game bake and the painted textures of the VIP.
# blender -b --factory-startup --python bake.py -- <workdir with gear_H/gear_L/fit.blend> <texture dir> [size]
import bpy, sys, math, time, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import headkit, sculpt, facepaint
MH = os.path.join(os.environ['OILRIG_WORK'], 'makehuman')        # base.obj and skins02_cc0.zip unpacked in x\ (both CC0)
import numpy as np
from mathutils import Vector
from mathutils.kdtree import KDTree
a = sys.argv[sys.argv.index('--') + 1:]
W, OUT, S = a[0], a[1], int(a[2]) if len(a) > 2 else 2048
DO = a[3].split(',') if len(a) > 3 else ['body', 'head', 'arms']        # sets to bake here; the run with 'head' also writes vip_low.blend
T0 = time.time()
def log(*x): print('BAKE', round(time.time() - T0, 1), *x, flush=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
def load(f, want=None):
    with bpy.data.libraries.load(W + '\\' + f) as (s, d): d.objects = [n for n in s.objects if want is None or n in want]
    for o in d.objects: sc.collection.objects.link(o)
    return list(d.objects)
HI = {o.name: o for o in load('gear_H.blend') if o.name.startswith('H_')}
LO = {o.name.split('.')[0]: o for o in load('gear_L.blend')}
for o in list(sc.collection.objects):
    if o not in HI.values() and o not in LO.values(): bpy.data.objects.remove(o)
def sm(x, lo, hi):
    x = np.clip((x - lo) / (hi - lo), 0, 1); return x * x * (3 - 2 * x)
def act(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
def apply(o, *ms):
    for t, kw in ms:
        m = o.modifiers.new(t, t)
        for k, v in kw.items(): setattr(m, k, v)
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    o.modifiers.clear(); o.data = me
    for p in me.polygons: p.use_smooth = True
    return o
def co(o): v = np.empty(len(o.data.vertices) * 3, 'f'); o.data.vertices.foreach_get('co', v); return v.reshape(-1, 3)

# --- hair: a cropped cap grown out of the scalp; it sinks under the skin at the hairline
AZ = [0, 25, 45, 60, 69, 75, 80, 86, 107, 116, 130, 150, 180]
ZL = [75.35, 75.45, 75.6, 75.0, 73.5, 71.9, 71.9, 73.4, 73.3, 71.6, 70.0, 69.3, 69.1]
def hairline(P):
    az = np.degrees(np.arctan2(np.abs(P[:, 1]), P[:, 0] + 1.8)); h = (P[:, 2] - np.interp(az, AZ, ZL)) * .85
    ear = (P[:, 0] > -3.1) & (P[:, 0] < -1.05) & (P[:, 2] > 70.3) & (P[:, 2] < 73.2) & (np.abs(P[:, 1]) > 3.0)
    d = np.sqrt(((P[:, 0] + 2.0) / 1.25) ** 2 + ((P[:, 2] - 71.8) / 1.75) ** 2) - 1; off = np.abs(P[:, 1]) - 3.62      # skin on and just round the ear
    return np.where((np.abs(P[:, 1]) > 2.6), np.minimum(h, np.maximum(d * 1.3 - .25, -1) + .0 * off), h)
EYES = [co(LO[q]).mean(0) for q in ('L_eyeL', 'L_eyeR')]
# --- the sculpted face, and a game head cut from it (denser in the face); weights come from the old game head
old = LO['L_head']
def relax(o):
    # the dense head has sliver triangles that bake as scratches: flip them away and even out plain skin
    import bmesh as b_
    bm = b_.new(); bm.from_mesh(o.data); b_.ops.triangulate(bm, faces=bm.faces); b_.ops.beautify_fill(bm, faces=bm.faces, edges=bm.edges, use_restrict_tag=False, method='ANGLE'); b_.ops.dissolve_degenerate(bm, dist=.004, edges=bm.edges); b_.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
    p = co(o).astype(float); e = np.empty(len(o.data.edges) * 2, int); o.data.edges.foreach_get('vertices', e); e = e.reshape(-1, 2); aY = np.abs(p[:, 1]); k = np.ones(len(p))
    for c in EYES: k *= sm(np.linalg.norm(p - c, axis=1), .75, 1.1)
    k *= 1 - (p[:, 0] > 1.2) * np.clip(np.exp(-((aY / 1.7) ** 4 + ((p[:, 2] - 69.9) / .75) ** 4)) + np.exp(-((aY / 1.1) ** 4 + ((p[:, 2] - 71.1) / .55) ** 4)), 0, 1); k *= 1 - np.exp(-(((p[:, 0] + 2) / 1.6) ** 4 + ((p[:, 2] - 71.8) / 2.6) ** 4)) * (aY > 2.9)
    dg = np.bincount(e.ravel(), minlength=len(p)).clip(1)
    for it in range(12):
        a_ = np.stack([np.bincount(e[:, 0], p[e[:, 1], i], len(p)) + np.bincount(e[:, 1], p[e[:, 0], i], len(p)) for i in range(3)], 1) / dg[:, None]; p += (a_ - p) * (k * (.5 if it % 2 == 0 else -.52))[:, None]
    o.data.vertices.foreach_set('co', p.astype('f').ravel()); o.data.update()
    for q in o.data.polygons: q.use_smooth = True
relax(HI['H_head']); HP0 = co(HI['H_head']); sculpt.head(HI['H_head'], EYES); HP1 = co(HI['H_head'])
o = HI['H_head'].copy(); o.data = HI['H_head'].data.copy(); sc.collection.objects.link(o); o.vertex_groups.clear(); d = o.vertex_groups.new(name='dense'); w = 1 - .62 * sm(HP1[:, 0], -.6, 1.6) * sm(HP1[:, 2], 67.4, 68.6) * sm(-HP1[:, 2], -74.6, -73.9)
w = np.where(np.abs(HP1[:, 1]) > 3.55, np.minimum(w, .30), w) if HP1[:, 2].max() else w
for e_ in EYES: w = w * (1 - .80 * np.exp(-(np.linalg.norm(HP1 - e_, axis=1) / .85) ** 4))
for i, x in enumerate(w): d.add([i], float(x), 'REPLACE')
n = sum(len(p.vertices) - 2 for p in o.data.polygons); apply(o, ('DECIMATE', dict(ratio=12000 / n, vertex_group='dense', vertex_group_factor=2.0, use_symmetry=True, symmetry_axis='Y')))
kd0 = KDTree(len(old.data.vertices)); [kd0.insert(v.co, v.index) for v in old.data.vertices]; kd0.balance(); G0 = [g_.name for g_ in old.vertex_groups]; o.vertex_groups.clear(); vg = {}
for v in o.data.vertices:
    wt = {}
    for _, i, dd in kd0.find_n(v.co, 4):
        for g_ in old.data.vertices[i].groups: wt[G0[g_.group]] = wt.get(G0[g_.group], 0) + g_.weight / (dd + .05)
    top = sorted(wt.items(), key=lambda x: -x[1])[:4]; tot = sum(x for _, x in top)
    for nm, x in top:
        if nm not in vg: vg[nm] = o.vertex_groups.new(name=nm)
        vg[nm].add([v.index], x / tot, 'REPLACE')
o['mat'] = old['mat']; bpy.data.objects.remove(old); o.name = 'L_head'; LO['L_head'] = o
log('head', len(o.data.vertices), 'verts')
# --- weights: the face follows the head alone, as the eyeballs do, or they slide out of the lids when the neck bends
def reweigh(o, fn):
    G = [g.name for g in o.vertex_groups]; new = [fn(v.co, {G[g.group]: g.weight for g in v.groups}) for v in o.data.vertices]; o.vertex_groups.clear(); vg = {}
    for i, w in enumerate(new):
        s = sum(w.values()) or 1
        for n, x in w.items():
            if n not in vg: vg[n] = o.vertex_groups.new(name=n)
            vg[n].add([i], x / s, 'REPLACE')
def face(c, w):
    k = float(sm(c.z + .30 * (c.x + 1.5), 67.2, 69.6)); w = {n: x * (1 - k) for n, x in w.items()}; w['head_0'] = w.get('head_0', 0) + k; return w
reweigh(LO['L_head'], face)
reweigh(LO['L_collar'], lambda c, w: {'neck_0': .25 + .35 * float(sm(c.z, 63, 66)), 'spine_3': .5})
def strap(c, w):
    k = .45 * float(sm(c.z, 60.5, 64.5)); s = 'clavicle_' + ('L' if c.y > 0 else 'R'); w = {n: x * (1 - k) for n, x in w.items()}; w[s] = k; return w
for n in ('L_strap1', 'L_strap-1'): reweigh(LO[n], strap)

# --- first-person arms: denser gloves, cuffs and sleeves
import bmesh
def fp(src, name, keep, tris):
    o = src.copy(); o.data = src.data.copy(); o.name = name; sc.collection.objects.link(o)
    if keep is not None:
        p = co(o); bad = np.nonzero(~keep(p))[0]; bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.verts[i] for i in bad], context='VERTS'); bm.to_mesh(o.data); bm.free()
    n = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if n > tris: apply(o, ('DECIMATE', dict(ratio=tris / n)))
    o['mat'] = src['mat']; return o
def sleeve(p):
    # upper body cut off at the shoulder, and the sleeve ends inside the glove's cuff
    r = np.abs(p[:, 1]) > 9.5
    for s, n in ((1, 'H_cuffL'), (-1, 'H_cuffR')):
        side = p[:, 1] * s > 9.5; c = co(HI[n]).mean(0); d = c - p[side].mean(0); d /= np.linalg.norm(d); r &= ~(side & ((p - c) @ d > .3))
    return r
import bmesh as _b
o = LO['L_shirt']; c = {s: co(HI[n]).mean(0) for s, n in ((1, 'H_cuffL'), (-1, 'H_cuffR'))}; p = co(o); bad = np.zeros(len(p), bool)      # the game sleeve ends inside the cuff too
for s in c: side = p[:, 1] * s > 9.5; d = c[s] - co(HI['H_shirt'])[co(HI['H_shirt'])[:, 1] * s > 9.5].mean(0); d /= np.linalg.norm(d); bad |= side & ((p - c[s]) @ d > .3)
bm = _b.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); _b.ops.delete(bm, geom=[bm.verts[i] for i in np.nonzero(bad)[0]], context='VERTS'); bm.to_mesh(o.data); bm.free()
FP = {'F_glove': fp(HI['H_glove'], 'F_glove', None, 8200), 'F_shirt': fp(HI['H_shirt'], 'F_shirt', sleeve, 5200),
      'F_cuffL': fp(HI['H_cuffL'], 'F_cuffL', None, 1100), 'F_cuffR': fp(HI['H_cuffR'], 'F_cuffR', None, 1100)}
for o in list(LO.values()) + list(FP.values()):
    act(o); apply(o, ('TRIANGULATE', dict(quad_method='BEAUTY')))
log('meshes', {k: len(o.data.polygons) for k, o in list(FP.items())})

# --- cloth lies under what presses on it: the shirt sinks beneath straps and collar, the neck beneath the collar
from mathutils.bvhtree import BVHTree
def under(o, tops, gap, box):
    for tp in tops:
        bv = BVHTree.FromPolygons([tuple(v.co) for v in tp.data.vertices], [tuple(q.vertices) for q in tp.data.polygons]); lo_, hi_ = co(tp).min(0) - .8, co(tp).max(0) + .8; mv = 0
        N_ = [v.normal.copy() for v in o.data.vertices]
        for v, n_ in zip(o.data.vertices, N_):
            c = v.co
            if not (all(lo_[i] < c[i] < hi_[i] for i in range(3)) and box(c)): continue
            h = bv.ray_cast(c - n_ * 1.1, n_, 1.1 + gap)
            if h[0] is not None: v.co = c - n_ * (1.1 + gap - h[3]); mv += 1
        o.data.update(); log('under', o.name, tp.name, mv)
def trim(o, z):
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, z), plane_no=(0, 0, 1), clear_inner=True); bm.to_mesh(o.data); bm.free()
p = co(LO['L_collar']); r_ = np.hypot(p[:, 0] - p[:, 0].mean(), p[:, 1]); z_ = np.sort(p[:, 2]); q = p[p[:, 2] > np.median(p[:, 2]) + .8]; A_ = np.c_[q[:, 0], np.ones(len(q))]; sl, z0 = np.linalg.lstsq(A_, q[:, 2], rcond=None)[0]; ax_ = Vector((-sl, 0, 1)).normalized()      # the collar's top edge leans forward
for n in ('L_collar', 'H_collar'):
    o = (LO if n[0] == 'L' else HI)[n]; h_ = co(o) @ np.array(ax_); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=ax_ * float(h_.max() - 1.75), plane_no=ax_, clear_inner=True); bm.to_mesh(o.data); bm.free()
apply(LO['L_collar'], ('TRIANGULATE', dict(quad_method='BEAUTY')))
o = LO['L_shirt']; bm = bmesh.new(); bm.from_mesh(o.data)
ed = [e for e in bm.edges if all(v.co.z > 57 and abs(v.co.y) < 7.5 for v in e.verts) and e.calc_length() > .9]; bmesh.ops.subdivide_edges(bm, edges=ed, cuts=1, use_grid_fill=True); bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); log('shirt', len(o.data.polygons))
for o in (LO['L_shirt'], HI['H_shirt']):
    for _ in range(2): under(o, [LO['L_collar']], .16, lambda p: p.z > 61); under(o, [LO['L_strap1'], LO['L_strap-1']], .24, lambda p: abs(p.y) < 8)
for n in ('L_cuffL', 'L_cuffR'):
    for _ in range(2): under(LO['L_shirt'], [LO[n]], .25, lambda p: True)
def hidden(o, tops):
    # drop faces that lie wholly under a strap or the collar
    B_ = [BVHTree.FromPolygons([tuple(v.co) for v in t.data.vertices], [tuple(q.vertices) for q in t.data.polygons]) for t in tops]; bm = bmesh.new(); bm.from_mesh(o.data); bm.normal_update(); cov = {v for v in bm.verts if v.co.z > 57 and abs(v.co.y) < 8 and any(b.ray_cast(v.co, v.normal, 1.3)[0] is not None for b in B_)}
    f = [f for f in bm.faces if all(v in cov for v in f.verts) and any(b.ray_cast(f.calc_center_median(), f.normal, 1.3)[0] is not None for b in B_)]; bmesh.ops.delete(bm, geom=f, context='FACES'); bm.to_mesh(o.data); bm.free(); log('hidden', len(f))
hidden(LO['L_shirt'], [LO['L_collar']])
o = LO['L_shirt']; top_ = float((co(LO['L_collar']) @ np.array(ax_)).max()); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co @ ax_ > top_ - .55 and abs(v.co.y) < 4.9], context='VERTS'); bm.to_mesh(o.data); bm.free()
o = LO['L_head']; bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=ax_ * float((co(LO['L_collar']) @ np.array(ax_)).max() - .50), plane_no=ax_, clear_inner=True); bm.to_mesh(o.data); bm.free(); apply(o, ('TRIANGULATE', dict(quad_method='BEAUTY')))
under(LO['L_head'], [LO['L_collar']], .12, lambda p: p.z < 66.2)

# --- UVs
SETS = {'body': [o for n, o in LO.items() if n != 'L_head' and 'eye' not in n], 'head': [LO['L_head']], 'arms': list(FP.values())}
for key, obs in SETS.items():
    for o in obs:
        while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
        o.data.uv_layers.new(name='UVMap')
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(80 if key == 'head' else 62), island_margin=.0025, area_weight=.6)
    bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(rotate=True, margin=.0025)
    bpy.ops.object.mode_set(mode='OBJECT')
def headuv(o):
    # one island: a single cut up the back of the neck and over the crown, unwrapped with the least stretch
    import heapq
    bpy.ops.object.select_all(action='DESELECT'); act(o); me = o.data; p = co(o); nb = {}
    for e in me.edges: i, j = e.vertices; c = float(np.linalg.norm(p[i] - p[j])) * (1 + 6 * abs(p[i][1] + p[j][1])) + (50 if max(p[i][0], p[j][0]) > 1.2 else 0); nb.setdefault(i, []).append((j, c, e.index)); nb.setdefault(j, []).append((i, c, e.index))
    ec = np.zeros(len(me.edges), int); ei = {tuple(sorted(e.vertices)): e.index for e in me.edges}
    for q in me.polygons:
        for k in q.edge_keys: ec[ei[tuple(sorted(k))]] += 1
    rim = {i for e in me.edges if ec[e.index] == 1 for i in e.vertices if p[i][2] < 68.2}
    st = min(rim, key=lambda i: p[i][0] + 3 * abs(p[i][1])); en = int(np.argmin(np.linalg.norm(p - np.array([.6, 0, 77.0]), axis=1))); D_ = {st: 0}; pr_ = {}; hq = [(0, st)]
    while hq:
        dd, i = heapq.heappop(hq)
        if i == en: break
        if dd > D_[i]: continue
        for j, c, e in nb[i]:
            if dd + c < D_.get(j, 1e9): D_[j] = dd + c; pr_[j] = (i, e); heapq.heappush(hq, (dd + c, j))
    for e in me.edges: e.use_seam = False
    i = en; k = 0
    while i != st: i, e = pr_[i]; me.edges[e].use_seam = True; k += 1
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.unwrap(method='MINIMUM_STRETCH', fill_holes=True, iterations=60, margin=.004); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, margin=.004); bpy.ops.object.mode_set(mode='OBJECT'); log('head seam', k, 'edges')
headuv(LO['L_head'])
log('uv')

# --- bake
sc.render.engine = 'CYCLES'; cy = sc.cycles
try:
    pr = bpy.context.preferences.addons['cycles'].preferences
    for kind in ('OPTIX', 'HIP', 'CUDA', 'ONEAPI') if len(a) < 5 or a[4] != 'cpu' else ():
        try: pr.compute_device_type = kind
        except TypeError: continue
        pr.get_devices(); ds = [d for d in pr.devices if d.type == kind]
        if ds:
            for d in pr.devices: d.use = d.type == kind
            cy.device = 'GPU'; log('device', kind, ds[0].name); break
except Exception as e: log('cpu', e)
cy.use_denoising = False
def himatch(n):
    b = n[2:]; g = [k for k in HI if k[2:] == b]
    g += [k for k in HI if k.startswith('H_' + b + '_')]
    if b == 'vest': g += [k for k in HI if k.startswith(('H_mol', 'H_side'))]
    if b == 'band': g = [k for k in HI if k.startswith('H_band')]
    if b.endswith('f') and b[:-1] + 'b' in [k[2:] for k in HI]: g.append('H_' + b[:-1] + 'b')
    if b.startswith('foot'): g += [k for k in HI if k.startswith('H_lace' + b[-1])]
    return [HI[k] for k in g]
MAT = bpy.data.materials.new('bake'); MAT.use_nodes = True; nt = MAT.node_tree; nt.nodes.clear()
img = nt.nodes.new('ShaderNodeTexImage'); em = nt.nodes.new('ShaderNodeEmission'); geo = nt.nodes.new('ShaderNodeNewGeometry'); out = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(geo.outputs['Position'], em.inputs[0]); nt.links.new(em.outputs[0], out.inputs[0]); nt.nodes.active = img
IDM = MAT.copy(); IDM.name = 'ids'
GREY = bpy.data.materials.new('grey')
for o in HI.values(): o.data.materials.clear(); o.data.materials.append(GREY)
def newimg(n): i = bpy.data.images.new(n, S, S, alpha=True, float_buffer=True); i.colorspace_settings.name = 'Non-Color'; i.pixels.foreach_set(np.zeros(S * S * 4, 'f')); return i
def px(i): p = np.empty(S * S * 4, 'f'); i.pixels.foreach_get(p); return p.reshape(S, S, 4)
sc.render.bake.margin = 6; sc.render.bake.use_clear = False; sc.render.bake.max_ray_distance = 0
MATS = ['shirt', 'vest', 'pouch', 'web2', 'metal', 'trousers', 'glove', 'boot', 'sole', 'bandage', 'holster', 'head', 'hair', 'collar', 'cuff']
DATA = {}
def bounds(o): p = co(o); return p.min(0), p.max(0)
BB = {k: bounds(o) for k, o in HI.items()}
def show(names):
    # only the dense meshes a pass can see are loaded for it; loading all of them every time took most of the bake
    for k, o in HI.items(): o.hide_render = k not in names
def around(o, r=10.5): a_, b_ = bounds(o); return {k for k, (c, d) in BB.items() if (c < b_ + r).all() and (d > a_ - r).all()}      # r: a little over the AO distance
for o in list(LO.values()) + list(FP.values()): o.hide_render = True
for key, obs in SETS.items():
    if key not in DO: continue
    ims = {k: newimg(key + k) for k in ('pos', 'id', 'nrm', 'onrm', 'ao')}
    for o in obs:
        o.hide_render = False; o.data.materials.clear(); o.data.materials.append(MAT)
        b = o.name[2:]; mid = MATS.index('collar' if b == 'collar' else 'cuff' if b.startswith('cuff') else o['mat'])
        show(()); act(o); cy.samples = 1; sc.render.bake.use_selected_to_active = False
        img.image = ims['pos']; nt.links.new(geo.outputs['Position'], em.inputs[0]); bpy.ops.object.bake(type='EMIT')
        for l in list(em.inputs[0].links): nt.links.remove(l)
        em.inputs[0].default_value = ((mid + 1) / 32, 1, 0, 1); img.image = ims['id']; bpy.ops.object.bake(type='EMIT')
        src = himatch(o.name if o.name in LO else 'L_' + b)
        show([h.name for h in src])
        for h in src: h.select_set(True)
        bpy.context.view_layer.objects.active = o; sc.render.bake.use_selected_to_active = True
        sc.render.bake.cage_extrusion = {'shirt': .7, 'trousers': .7, 'boot': .5, 'bandage': .5}.get(o['mat'], .35)
        hid = [HI['H_collar'], HI['H_strap1'], HI['H_strap-1']] if b == 'shirt' else [HI['H_shirt'], HI['H_head'], HI['H_strap1'], HI['H_strap-1']] if b == 'collar' else [HI['H_shirt'], HI['H_head'], HI['H_collar']] if b.startswith('strap') else [HI['H_shirt'], HI['H_glove']] if b.startswith('cuff') else []
        cy.samples = 4; img.image = ims['nrm']; sc.render.bake.normal_space = 'TANGENT'; bpy.ops.object.bake(type='NORMAL')
        img.image = ims['onrm']; sc.render.bake.normal_space = 'OBJECT'; bpy.ops.object.bake(type='NORMAL')
        show(around(o) - {h.name for h in hid} | {h.name for h in src}); cy.samples = 40; img.image = ims['ao']; bpy.ops.object.bake(type='AO')
        o.hide_render = True; log('part', o.name)
    DATA[key] = {k: px(i) for k, i in ims.items()}; log('baked', key)

# --- painting
rng = np.random.default_rng(7); TAB = rng.random(1 << 16).astype('f')
def vnoise(P):
    i = np.floor(P).astype(np.int64); f = (P - i).astype('f'); f = f * f * (3 - 2 * f); r = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                h = ((i[:, 0] + dx) * 73856093 ^ (i[:, 1] + dy) * 19349663 ^ (i[:, 2] + dz) * 83492791); h = (h ^ (h >> 13)) & 0xFFFF
                r = r + TAB[h] * (f[:, 0] if dx else 1 - f[:, 0]) * (f[:, 1] if dy else 1 - f[:, 1]) * (f[:, 2] if dz else 1 - f[:, 2])
    return r * 2 - 1
def fbm(P, fr, oc=3):
    r = 0; am = 1; t = 0
    for k in range(oc): r = r + am * vnoise(P * fr * 2 ** k + 17.3 * k); t += am; am *= .5
    return r / t
def rgb(*c): return np.array(c, 'f') / 255
def mix(a_, b_, t): t = np.asarray(t, 'f')[:, None]; return a_ * (1 - t) + b_ * t
def seg(u, v, p, q):
    p, q = np.array(p), np.array(q); d = q - p; t = np.clip(((u - p[0]) * d[0] + (v - p[1]) * d[1]) / (d @ d), 0, 1)
    return np.hypot(u - p[0] - d[0] * t, v - p[1] - d[1] * t)
def save(n, p, srgb):
    i = bpy.data.images.new(n, p.shape[1], p.shape[0]); i.colorspace_settings.name = 'sRGB' if srgb else 'Non-Color'
    if p.ndim == 2: p = np.repeat(p[..., None], 3, 2)
    i.pixels.foreach_set(np.dstack([np.clip(p, 0, 1), np.ones(p.shape[:2])]).astype('f').ravel()); i.filepath_raw = OUT + f'\\{n}.png'; i.file_format = 'PNG'; i.save()
def spread(m, *arr, n=10):
    # grow the painted texels outward so mip levels stay clean
    m = m.copy()
    for _ in range(n):
        for ax, s in ((0, 1), (0, -1), (1, 1), (1, -1)):
            r = np.roll(m, s, ax) & ~m
            if r.any():
                for x in arr: x[r] = np.roll(x, s, ax)[r]
                m |= r
def median(im, st):
    # 5x5 median, st texels apart: takes out the hairline scratches that sliver triangles of the dense head leave
    out = im.copy()
    for a_ in range(0, S, 256):
        rows = np.arange(a_, min(a_ + 256, S)); q = np.stack([im[np.clip(rows + i * st, 0, S - 1)][:, np.clip(np.arange(S) + j * st, 0, S - 1)] for i in range(-2, 3) for j in range(-2, 3)]); out[rows] = np.median(q, 0)
    return out
def paint(key):
    D = DATA[key]; m = D['id'][..., 1] > .5
    if key == 'head':
        for k_ in ('nrm', 'ao'): D[k_][..., :3] = median(D[k_][..., :3], max(1, S // 1024))
    mid = np.round(D['id'][..., 0] * 32).astype(int) - 1
    P = D['pos'][m][:, :3]; I = mid[m]; N = D['onrm'][m][:, :3] * 2 - 1; ln = np.linalg.norm(N, axis=1); N[ln < .3] = (0, 0, 1); N /= np.linalg.norm(N, axis=1)[:, None]
    ao = D['ao'][m][:, 0]; miss = (D['nrm'][m][:, :3].sum(1) < .2); tn = D['nrm'][m][:, :3] * 2 - 1; tn[miss | (tn[:, 2] < .05)] = (0, 0, 1); ao[miss] = 1
    log(key, 'texels', len(P), 'missed', round(float(miss.mean()), 4))
    gx, gy = np.gradient(D['pos'][..., :3], axis=1), np.gradient(D['pos'][..., :3], axis=0)
    inch = np.median(np.linalg.norm(gx[m], axis=1)); log('texels per inch', round(1 / inch, 1))
    # convex edges, from the baked normals
    full = np.zeros((S, S, 2), 'f'); full[m] = tn[:, :2]
    def box(q, r=2):
        for ax in (0, 1): q = sum(np.roll(q, k, ax) for k in range(-r, r + 1)) / (2 * r + 1)
        return q
    cv = np.gradient(box(full[..., 0], 1), axis=1) + np.gradient(box(full[..., 1], 1), axis=0); edge = np.clip(box(cv, 1)[m] * 9, 0, 1); dent = np.clip(-box(cv, 1)[m] * 7, 0, 1)
    n = len(P); C = np.zeros((n, 3), 'f'); Rg = np.full(n, .8, 'f'); Me = np.zeros(n, 'f'); H = np.zeros(n, 'f'); Cl = np.zeros(n, 'f'); Ss = np.zeros(n, 'f')
    X, Y, Z = P.T; aY = np.abs(Y); big = fbm(P, .22); med = fbm(P + 9, .9); fine = fbm(P + 31, 5, 2)
    ang = np.abs(N); ax = np.argmax(ang, 1); pa = np.where(ax == 0, Y, X); pb = np.where(ax == 2, Y, Z)        # flat-projected cloth directions
    def weave(f, d): return d * (np.sin(pa * f * 2 * math.pi) * np.sin(pb * f * 2 * math.pi))
    def on(*names): return np.isin(I, [MATS.index(x) for x in names])
    k = on('shirt', 'collar')
    if k.any():
        c = np.tile(rgb(150, 152, 156), (n, 1)); c *= (1 + .07 * big + .05 * med + .03 * fine)[:, None]
        grime = sm(fbm(P + 50, .5) + .9 * sm(aY, 17, 21) + .35 * sm(-Z, -47, -43), .25, 1.2); c = mix(c, rgb(104, 97, 88), .55 * grime)
        sweat = sm(1.4 - np.hypot((aY - 7.2) / 2.2, (Z - 55.5) / 2.6), .3, 1.1); c = mix(c, c * .74, sweat)
        C[k] = c[k]; Rg[k] = (.9 - .08 * sweat)[k]; Cl[k] = 1; H[k] = weave(5.5, .012)[k]
        arm = np.abs(aY - 8.7 - .22 * (Z - 60)); g = np.exp(-(arm / .07) ** 2) * (Z > 50); H[k] -= .05 * g[k]; C[k] *= (1 - .3 * g[k])[:, None]
        q = on('collar'); H[q] += .02 * np.sin(np.arctan2(Y[q], X[q] + 1.5) * 95)
    k = on('trousers')
    if k.any():
        c = np.tile(rgb(82, 82, 60), (n, 1)); c *= (1 + .10 * big + .08 * med + .04 * fine)[:, None]
        dust = sm(fbm(P + 70, .45) * .6 + 1.1 * sm(-Z, -13, -7) + .8 * np.exp(-((Z - 20.5) / 2.6) ** 2) * sm(X, 0, 3), .35, 1.4); c = mix(c, rgb(118, 109, 90), .5 * dust)
        oil = sm(fbm(P + 90, .7, 4), .38, .62); c = mix(c, rgb(40, 38, 32), .45 * oil)
        rip = np.maximum(np.exp(-((pa * 2.6 % 1 - .5) / .09) ** 2), np.exp(-((pb * 2.6 % 1 - .5) / .09) ** 2))
        x0 = -1.0 - .062 * (40 - Z); s_ = np.exp(-((X - x0) / .06) ** 2) * (ang[:, 1] > .5); st = np.exp(-((np.abs(X - x0) - .2) / .035) ** 2) * (ang[:, 1] > .5) * (np.sin(Z * 40) > -.2)
        C[k] = (c * (1 - .35 * s_ + .16 * st + .03 * rip)[:, None])[k]; Rg[k] = (.9 - .16 * oil)[k]; Cl[k] = 1; H[k] = (weave(7, .008) + .012 * rip - .05 * s_ + .02 * st)[k]
    for nm, base, wr in (('vest', (47, 48, 51), (92, 91, 88)), ('pouch', (52, 53, 55), (98, 96, 92)), ('web2', (45, 43, 39), (92, 87, 78)), ('cuff', (46, 46, 49), (92, 90, 86)), ('holster', (44, 44, 46), (96, 94, 90))):
        k = on(nm)
        if not k.any(): continue
        c = np.tile(rgb(*base), (n, 1)); c *= (1 + .10 * big + .10 * med + .10 * fine)[:, None]
        w = np.clip(edge * (.55 + .8 * med), 0, 1); dust = sm(fbm(P + 40, .6, 4), .05, .75) * (.35 + .65 * np.clip(N[:, 2], 0, 1)); c = mix(mix(c, rgb(*wr), .42 * w), rgb(108, 101, 90), .20 * dust)
        C[k] = c[k]; Rg[k] = (.80 - .1 * w + .08 * dust)[k]; Cl[k] = .5; H[k] = weave(6.5, .016)[k]
    if key == 'body':       # webbing rows and side panels are part of the vest's mesh: they show in the bake, tint them too
        k = on('vest') & (np.abs(fine) >= 0); row = np.zeros(n, bool)
        for z in (52.6, 54.4, 56.2, 58.0): row |= (np.abs(Z - z) < .45) & (X > 3) & (aY < 4.7)
        for z in (46.4, 53.2, 55, 56.8, 58.6): row |= (np.abs(Z - z) < .45) & (X < -5) & (aY < 5.3)
        row |= (np.abs(Z - 50.6) < 1.1) & (np.degrees(np.arctan2(aY, X + 1.3)) > 58) & (np.degrees(np.arctan2(aY, X + 1.3)) < 122)
        k &= row; C[k] = C[k] * 1.28 + .012; H[k] = .02 * np.sin(Z[k] * 2 * math.pi * 7); tack = k & (np.abs((np.where(ang[:, 1] > .7, X, Y) / 1.5) % 1 - .5) < .05); C[tack] *= 1.35; H[tack] += .03
    k = on('metal')
    if k.any(): C[k] = mix(np.tile(rgb(58, 58, 60), (n, 1)), rgb(120, 118, 114), .6 * edge)[k]; Rg[k] = (.5 - .12 * edge)[k]
    k = on('glove')
    if k.any():
        c = np.tile(rgb(46, 46, 49), (n, 1)); c *= (1 + .12 * med + .12 * fine)[:, None]; w = np.clip(edge * .9 + .35 * sm(fbm(P + 5, 1.6), .1, .6), 0, 1)
        c = mix(c, rgb(96, 90, 82), .32 * w); cr = np.abs(fbm(P + 3, 7, 2)); C[k] = c[k]; Rg[k] = (.66 - .14 * w + .06 * fine)[k]; H[k] = (-.016 * np.exp(-(cr / .07) ** 2) + .006 * fbm(P, 22, 1))[k]
        # knit back of the hand, leather palm and fingertips
        kn = k & (Z > 41.2) & (N[:, 1] * np.sign(Y) > .15); H[kn] += weave(8, .014)[kn]; C[kn] *= 1.12; Rg[kn] = .86; Cl[kn] = .6
    k = on('boot')
    if k.any():
        c = np.tile(rgb(66, 54, 45), (n, 1)); c *= (1 + .12 * big + .12 * med + .06 * fine)[:, None]; sc_ = np.clip(edge * .7 + sm(fbm(P + 11, 1.1, 4), .15, .6) * (.4 + .6 * sm(X, 1, 5)), 0, 1)
        dust = sm(-Z, -3.6, -1) * (.55 + .5 * med); c = mix(mix(c, rgb(112, 94, 78), .38 * sc_), rgb(112, 103, 88), .5 * np.clip(dust, 0, 1)); cr = np.abs(fbm(P + 3, 3.5, 3))
        C[k] = c[k]; Rg[k] = (.56 + .16 * sc_ + .2 * np.clip(dust, 0, 1))[k]; H[k] = (-.022 * np.exp(-(cr / .06) ** 2) * sm(Z, 1.6, 3) + .006 * fine)[k]
        cap = np.abs(X - 2.9 - .06 * (aY - 5.2) ** 2); g = np.exp(-(cap / .05) ** 2); H[k] -= .04 * g[k]; C[k] *= (1 - .35 * g[k])[:, None]
    k = on('sole')
    if k.any(): C[k] = (np.tile(rgb(40, 38, 36), (n, 1)) * (1 + .15 * med)[:, None] + .10 * sm(-Z, -.9, 0)[:, None] * rgb(110, 100, 84))[k]; Rg[k] = .86; H[k] = .05 * np.sin(np.arctan2(Y, X)[k] * 60)
    k = on('bandage')
    if k.any():
        c = np.tile(rgb(184, 175, 157), (n, 1)); c *= (1 + .06 * big + .05 * med + .05 * fine)[:, None]; d = np.sqrt((X - 3.4) ** 2 + ((Y - 5.6) / 1.1) ** 2 + ((Z - 29.4) / .9) ** 2) + .8 * fbm(P + 60, .9, 4)
        c = mix(c, rgb(120, 40, 30), .85 * sm(-d, -2.4, -1.2)); c = mix(c, rgb(70, 18, 15), .8 * sm(-d, -1.4, -.5)); c = mix(c, rgb(120, 108, 88), .4 * sm(fbm(P + 20, .8), .1, .7) + .4 * edge * 0)
        C[k] = c[k]; Rg[k] = .92; Cl[k] = 1; H[k] = weave(4.5, .022)[k]
    k = on('head')
    if k.any():
        kd1 = KDTree(len(HP1)); [kd1.insert(v, i) for i, v in enumerate(HP1.tolist())]; kd1.balance(); Pk = P[k]; ix = np.array([kd1.find(v)[1] for v in Pk.tolist()]); P0 = Pk - (HP1 - HP0)[ix]
        C[k], Rg[k], H[k], Ss[k] = facepaint.paint(Pk, P0, ao[k], dent[k], EYES, hairline, fbm, MH, log)
    # soft darkening in the folds, as painted cloth has
    C *= (.52 + .48 * np.clip(ao, 0, 1) ** .8)[:, None] if key != 'head' else 1
    C *= (1 - .22 * dent * ~on('head'))[:, None]
    hf = np.zeros((S, S), 'f'); hf[m] = H; spread(m, hf, n=3); dx = np.gradient(hf, axis=1)[m] / inch; dy = np.gradient(hf, axis=0)[m] / inch
    sx, sy = tn[:, 0] / tn[:, 2].clip(.2) - dx.clip(-1.2, 1.2), tn[:, 1] / tn[:, 2].clip(.2) - dy.clip(-1.2, 1.2); L = np.sqrt(sx ** 2 + sy ** 2 + 1)
    im = {k: np.zeros((S, S, 3), 'f') for k in ('color', 'normal')} | {k: np.zeros((S, S), 'f') for k in ('ao', 'rough', 'cloth', 'sss')}
    im['normal'][:] = (.5, .5, 1); im['ao'][:] = 1; im['color'][m] = C; im['normal'][m] = np.stack([sx / L * .5 + .5, sy / L * .5 + .5, .5 / L + .5], 1); im['ao'][m] = .15 + .85 * ao; im['rough'][m] = np.clip(Rg, .2, 1); im['cloth'][m] = Cl; im['sss'][m] = np.clip(Ss, 0, 1)
    spread(m, *im.values())
    im['normal'][..., 1] = 1 - im['normal'][..., 1]          # Source 2 wants green down
    for k, v in im.items():
        if k == 'sss' and key != 'head' or k == 'cloth' and key == 'head': continue
        save(f'vip_{key}_{k}', v, k == 'color')
for key in DO: paint(key); log('painted', key)
if 'head' not in DO: log('done'); sys.exit(0)
# the eye: iris, pupil and a shaded white
E = 256; u, v = np.meshgrid((np.arange(E) + .5) / E - .5, (np.arange(E) + .5) / E - .5); u, v = u * 1.15, v * 1.15; r = np.hypot(u, v - .035) * .86; th = np.arctan2(v - .035, u)
w = np.ones((E, E, 3), 'f') * rgb(128, 116, 108); w = w * (1 - .35 * sm(r, .25, .55))[..., None] + rgb(150, 80, 70) * (.18 * sm(r, .28, .5))[..., None]
fib = .5 + .5 * np.sin(th * 40 + 3 * np.sin(th * 7)); iris = rgb(66, 62, 54) * (.65 + .5 * fib)[..., None] * (1 - .3 * sm(r, .15, .24))[..., None] + rgb(110, 84, 50) * (.35 * sm(-r, -.17, -.1))[..., None]
q = sm(-r, -.258, -.235)[..., None]; w = w * (1 - q) + iris * q; w *= (1 - .97 * sm(-r, -.115, -.10))[..., None]; w *= (1 - .7 * sm(v, .02, .22))[..., None]
save('vip_eye_color', w, True)
for n in ('L_eyeL', 'L_eyeR'):
    o = LO[n]; o.data.transform(__import__('mathutils').Matrix.Translation((-.01, 0, 0))); c = co(o).mean(0); p = co(o)
    while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
    l = o.data.uv_layers.new(name='UVMap')
    for i, lp in enumerate(o.data.loops): q = p[lp.vertex_index] - c; l.data[i].uv = (.5 + q[1] / 1.15, .5 + q[2] / 1.15)

# --- first-person weights from the fitted body
f1 = load('fit.blend', ['fit1'])[0]; G = [g.name for g in f1.vertex_groups]; kd = KDTree(len(f1.data.vertices)); [kd.insert(v.co, v.index) for v in f1.data.vertices]; kd.balance()
for o in FP.values():
    o.vertex_groups.clear(); vg = {}
    for v in o.data.vertices:
        wt = {}
        for _, i, d in kd.find_n(v.co, 12 if 'cuff' in o.name else 5):
            for g in f1.data.vertices[i].groups:
                nm = G[g.group]
                if 'cuff' in o.name and not nm.startswith(('arm_lower', 'hand')) or 'shirt' in o.name and nm.startswith('finger'): continue
                wt[nm] = wt.get(nm, 0) + g.weight / (d + .05)
        if sum(wt.values()) < 1e-6: wt = {'arm_lower_' + ('L' if v.co.y > 0 else 'R'): 1}
        t = sorted(wt.items(), key=lambda x: -x[1])[:4]; s = sum(x for _, x in t)
        for nm, x in t:
            if nm not in vg: vg[nm] = o.vertex_groups.new(name=nm)
            vg[nm].add([v.index], x / s, 'REPLACE')
for key, obs in SETS.items():
    for o in obs: o['set'] = key
for n in ('L_eyeL', 'L_eyeR'): LO[n]['set'] = 'eye'
keep = set(LO.values()) | set(FP.values())
for o in keep: o.hide_render = False
bpy.data.libraries.write(W + r'\vip_low.blend', keep); log('done')
