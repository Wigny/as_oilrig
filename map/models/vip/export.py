# export.py: writes the VIP's meshes (DMX, model 22), materials and vmdl for CS2.
# blender -b --factory-startup --python export.py -- <workdir with vip_low.blend, skel.json> <agent vmdl to take the interface from> <addon dir>
# The interface (bones, twist constraints, hitboxes, attachments, body group names, graphs) has to equal the game's own agents,
# or its animations, hit registration and weapon handling would not fit; meshes, textures and materials are ours.
import bpy, sys, json, uuid, re, os
import numpy as np
W, REF, ADDON = sys.argv[sys.argv.index('--') + 1:][:3]
MDL, MAT = 'models/oilrig/vip', 'materials/oilrig/vip'
os.makedirs(f'{ADDON}/{MDL}', exist_ok=True); os.makedirs(f'{ADDON}/{MAT}', exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
with bpy.data.libraries.load(W + r'\vip_low.blend') as (s, d): d.objects = list(s.objects)
OB = {o.name.split('.')[0]: o for o in d.objects}
for o in OB.values(): bpy.context.scene.collection.objects.link(o)
K = json.load(open(W + r'\skel.json')); ORDER, B = K['order'], K['bones']; IX = {n: i for i, n in enumerate(ORDER)}; LOW = {n.lower(): n for n in ORDER}
POS = {n: np.array(B[n]['pos'], float) for n in ORDER}; ROT = {n: np.array(B[n]['R'], float).reshape(3, 3) for n in ORDER}
def quat(m):
    t = np.trace(m)
    if t > 0: s = np.sqrt(t + 1) * 2; q = [(m[2, 1] - m[1, 2]) / s, (m[0, 2] - m[2, 0]) / s, (m[1, 0] - m[0, 1]) / s, s / 4]
    else:
        i = int(np.argmax(np.diag(m))); j, k = (i + 1) % 3, (i + 2) % 3; s = np.sqrt(1 + m[i, i] - m[j, j] - m[k, k]) * 2; q = [0, 0, 0, (m[k, j] - m[j, k]) / s]; q[i] = s / 4; q[j] = (m[j, i] + m[i, j]) / s; q[k] = (m[k, i] + m[i, k]) / s
    q = np.array(q); return q / np.linalg.norm(q)
def local(n):
    p = B[n]['parent']
    if not p: return POS[n], quat(ROT[n])
    return ROT[p].T @ (POS[n] - POS[p]), quat(ROT[p].T @ ROT[n])
# check the convention against the origins stored with each bone
err = max(np.abs(local(n)[0] - np.array(B[n]['origin'], float)).max() for n in ORDER); print('EXPORT bone origin error', err); assert err < .01

LIMB = [(f'{p}_{q}_{s}', nxt + '_' + s) for s in 'LR' for p, q, nxt in (('arm', 'upper', 'arm_lower'), ('arm', 'lower', 'hand'), ('leg', 'upper', 'leg_lower'))]
def twist(w, p):
    # skin near a limb's start or end follows the roll bones, or wrists and shoulders pinch like a sweet wrapper
    for b, e in LIMB:
        x = w.pop(b, 0)
        if x <= 0: continue
        ax = POS[e] - POS[b]; t = float(np.clip((p - POS[b]) @ ax / (ax @ ax), 0, 1)) * 3
        if 'lower' in b: k = [b, b + '_TWIST', b + '_TWIST1']; c = np.clip(t, 0, 2)
        else: k = [b + '_TWIST', b + '_TWIST1', b]; c = np.clip(t - 1, 0, 2)
        i = min(int(c), 1); f = c - i
        for n, y in ((k[i], x * (1 - f)), (k[i + 1], x * f)):
            if y > 0: w[n] = w.get(n, 0) + y
    x = w.get('head_0', 0); y = w.get('neck_0', 0)
    if x > .05 and y > .05: z = min(x, y); w['head_0'] -= z * .5; w['neck_0'] -= z * .5; w['head_0_TWIST'] = z
    t = sorted(w.items(), key=lambda q: -q[1])[:4]; s = sum(q for _, q in t); return [(IX[n], q / s) for n, q in t]

def uid(): return str(uuid.uuid4())
def num(v): return '%.6g' % v
class Doc:
    def __init__(s): s.o = []
    def el(s, cls, name, attrs, i=None):
        i = i or uid(); L = [f'"{cls}"', '{', f'\t"id" "elementid" "{i}"', f'\t"name" "string" "{name}"']
        for k, t, v in attrs:
            if t.endswith('_array'):
                sub = t == 'element_array'; L.append(f'\t"{k}" "{t}" ['); L.append(',\n'.join(('\t\t"element" "%s"' if sub else '\t\t"%s"') % x for x in v)); L.append('\t]')
            else: L.append(f'\t"{k}" "{t}" "{v}"')
        L.append('}'); s.o.append('\n'.join(L)); return i
    def text(s): return '<!-- dmx encoding keyvalues2 4 format model 22 -->\n' + '\n\n'.join(s.o) + '\n'
def tf(D, name, p=(0, 0, 0), q=(0, 0, 0, 1)): return D.el('DmeTransform', name, [('position', 'vector3', ' '.join(map(num, p))), ('orientation', 'quaternion', ' '.join(map(num, q)))])

def mesh(name, obs):
    V, N, T, BI, BW, F = [], [], [], [], [], {}; n0 = 0
    for o in obs:
        me = o.data; G = [g.name for g in o.vertex_groups]; uv = me.uv_layers.active.data; base = []
        for v in me.vertices:
            w = {}
            for g in v.groups:
                if g.weight > .001: w[LOW[G[g.group].lower()]] = w.get(LOW[G[g.group].lower()], 0) + g.weight
            assert w, (o.name, v.index); t = twist(w, np.array(v.co)); t += [(0, 0.0)] * (4 - len(t)); base.append(t)
        seen = {}
        cn = me.corner_normals
        for p in me.polygons:
            f = []
            for li in p.loop_indices:
                vi = me.loops[li].vertex_index; u = uv[li].uv; nn = cn[li].vector; key = (vi, round(u[0], 6), round(u[1], 6), round(nn[0], 3), round(nn[1], 3), round(nn[2], 3))
                if key not in seen:
                    seen[key] = len(V); V.append(tuple(me.vertices[vi].co)); N.append(tuple(nn)); T.append((u[0], 1 - u[1])); BI += [x for x, _ in base[vi]]; BW += [x for _, x in base[vi]]
                f.append(seen[key])
            F.setdefault(o['set'], []).append(f)
    D = Doc(); root, model, skel, dag, me_, vd, base, ax = (uid() for _ in range(8)); J = {n: uid() for n in ORDER}; kids = {n: [m for m in ORDER if B[m]['parent'] == n] for n in ORDER}; tops = [n for n in ORDER if not B[n]['parent']]
    D.el('DmElement', 'root', [('skeleton', 'element', model), ('model', 'element', model)], root)
    D.el('DmeModel', name, [('transform', 'element', tf(D, '')), ('shape', 'element', ''), ('visible', 'bool', 1), ('children', 'element_array', [J[n] for n in tops] + [dag]), ('jointList', 'element_array', [J[n] for n in ORDER]), ('baseStates', 'element_array', [base]), ('axisSystem', 'element', ax)], model)
    tr = []
    for n in ORDER:
        p, q = local(n); t = tf(D, n, p, q); tr.append(tf(D, n, p, q)); D.el('DmeJoint', n, [('transform', 'element', t), ('shape', 'element', ''), ('visible', 'bool', 1), ('children', 'element_array', [J[m] for m in kids[n]])], J[n])
    D.el('DmeTransformList', 'bind', [('transforms', 'element_array', tr)], base)
    D.el('DmeAxisSystem', '', [('upAxis', 'int', 3), ('forwardParity', 'int', 1), ('coordSys', 'int', 0)], ax)
    fs = []
    for st, fl in F.items():
        m = D.el('DmeMaterial', st, [('mtlName', 'string', f'{MAT}/vip_{st}.vmat')]); fs.append(D.el('DmeFaceSet', st, [('faces', 'int_array', [x for f in fl for x in f + [-1]]), ('material', 'element', m)]))
    ids = list(range(len(V))); vs = lambda a: [' '.join(map(num, x)) for x in a]
    D.el('DmeVertexData', 'bind', [('vertexFormat', 'string_array', ['position$0', 'texcoord$0', 'normal$0', 'blendindices$0', 'blendweights$0']), ('jointCount', 'int', 4), ('flipVCoordinates', 'bool', 0),
         ('position$0', 'vector3_array', vs(V)), ('position$0Indices', 'int_array', ids), ('texcoord$0', 'vector2_array', vs(T)), ('texcoord$0Indices', 'int_array', ids), ('normal$0', 'vector3_array', vs(N)), ('normal$0Indices', 'int_array', ids), ('blendindices$0', 'int_array', BI), ('blendweights$0', 'float_array', [num(x) for x in BW])], vd)
    D.el('DmeMesh', name, [('bindState', 'element', ''), ('currentState', 'element', vd), ('baseStates', 'element_array', [vd]), ('deltaStates', 'element_array', []), ('faceSets', 'element_array', fs), ('visible', 'bool', 1)], me_)
    D.el('DmeDag', name, [('transform', 'element', tf(D, '')), ('shape', 'element', me_), ('visible', 'bool', 1), ('children', 'element_array', [])], dag)
    open(f'{ADDON}/{MDL}/{name}.dmx', 'w', encoding='utf8', newline='\n').write(D.text().replace('[\n\n\t]', '[\n\t]')); print('EXPORT', name, 'verts', len(V), 'tris', sum(len(f) for f in F.values()))
hands = lambda n: n in ('L_glove', 'L_cuffL', 'L_cuffR')
mesh('vip_body', [o for n, o in OB.items() if n.startswith('L_') and not hands(n)])
mesh('vip_gloves', [o for n, o in OB.items() if hands(n)])
mesh('vip_arms_gloves', [o for n, o in OB.items() if n.startswith(('F_glove', 'F_cuff'))])
mesh('vip_arms_sleeves', [OB['F_shirt']])

# --- vmdl: the interface of the reference agent with our meshes in it
t = open(REF, encoding='utf8').read().replace('\r\n', '\n')
def block(cls, start=0):
    i = t.index(f'_class = "{cls}"', start); a = t.rindex('{', 0, i); d = 0
    for j in range(a, len(t)):
        d += {'{': 1, '}': -1}.get(t[j], 0)
        if d == 0: return a, j + 1
def drop(cls):
    global t
    a, b = block(cls); b += t[b] == ','; t = t[:a].rstrip('\t ') + t[b:].lstrip('\n')
drop('AnimationList')
while 'AnimConstraintDotToMorph' in t: drop('AnimConstraintDotToMorph')
a, b = block('RenderMeshList'); names = [('thirdperson_body', 'vip_body'), ('thirdperson_default_gloves', 'vip_gloves'), ('firstperson_default_gloves_arms', 'vip_arms_gloves'), ('firstperson_sleeves', 'vip_arms_sleeves')]
t = t[:a] + '{\n\t\t\t\t_class = "RenderMeshList"\n\t\t\t\tchildren = \n\t\t\t\t[\n' + ''.join(f'\t\t\t\t\t{{\n\t\t\t\t\t\t_class = "RenderMeshFile"\n\t\t\t\t\t\tname = "{n}"\n\t\t\t\t\t\tfilename = "{MDL}/{f}.dmx"\n\t\t\t\t\t}},\n' for n, f in names) + '\t\t\t\t]\n\t\t\t}' + t[b:]
i = t.index('name = "defusekit_visible"'); t = t[:i] + re.sub(r'meshes = \s*\[[^\]]*\]', 'meshes = [  ]', t[i:], count=1)
assert 'ctm_sas' not in t, re.findall(r'.*ctm_sas.*', t)[:3]
open(f'{ADDON}/{MDL}/vip.vmdl', 'w', encoding='utf8', newline='\n').write(t)

# --- materials
def vmat(n, flags, tex, extra=()):
    L = ['"Layer0"', '{', '\t"shader"\t"csgo_character.vfx"'] + [f'\t"{f}"\t"1"' for f in flags] + ['\t"g_bFogEnabled"\t"1"', '\t"g_flModelTintAmount"\t"1"', '\t"g_vColorTint"\t"[1.000000 1.000000 1.000000 0.000000]"'] + [f'\t"{k}"\t"{v}"' for k, v in extra] + [f'\t"{k}"\t"{v}"' for k, v in tex] + ['}', '']
    open(f'{ADDON}/{MAT}/vip_{n}.vmat', 'w', encoding='utf8', newline='\n').write('\n'.join(L))
T = lambda n, k: f'{MAT}/vip_{n}_{k}.png'
for n in ('body', 'arms'):
    vmat(n, ('F_CLOTH_SHADING', 'F_SUPPORTS_DECALS'), [('TextureColor', T(n, 'color')), ('TextureNormal', T(n, 'normal')), ('TextureRoughness', T(n, 'rough')), ('TextureAmbientOcclusion', T(n, 'ao')), ('TextureCloth', T(n, 'cloth')), ('TextureMetalness', '[0.000000 0.000000 0.000000 0.000000]'), ('TextureRimMask', '[1.000000 1.000000 1.000000 0.000000]')], [('g_flSheenScale', '0.6'), ('g_flSheenTintColor', '[1.000000 1.000000 1.000000 0.000000]'), ('g_flAmbientOcclusionMasking', '0.9')])
vmat('head', ('F_SUBSURFACE_SCATTERING', 'F_SUPPORTS_DECALS'), [('TextureColor', T('head', 'color')), ('TextureNormal', T('head', 'normal')), ('TextureRoughness', T('head', 'rough')), ('TextureAmbientOcclusion', T('head', 'ao')), ('TextureSssMask', T('head', 'sss')), ('TextureDiffuseFalloff', 'materials/default/default_skin_diffusewarp.tga'), ('TextureMetalness', '[0.000000 0.000000 0.000000 0.000000]')], [('g_flCurvatureScale', '1.6'), ('g_flAmbientOcclusionMasking', '0.5')])
vmat('eye', (), [('TextureColor', T('eye', 'color')), ('TextureNormal', 'materials/default/default_normal.tga'), ('TextureRoughness', '[0.180000 0.180000 0.180000 0.000000]'), ('TextureAmbientOcclusion', '[1.000000 1.000000 1.000000 0.000000]'), ('TextureMetalness', '[0.000000 0.000000 0.000000 0.000000]')])
print('EXPORT done')
