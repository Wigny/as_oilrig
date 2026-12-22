# look.py <workdir> <texdir> <out.png> <L|F> view...   textured preview (Cycles), view = x,y,z,dx,dy,dz,scale
import bpy, sys, numpy as np
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]; W, T, OUT, WHICH = a[:4]
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
with bpy.data.libraries.load(W + r'\vip_low.blend') as (s, d): d.objects = [n for n in s.objects if n.startswith(WHICH + '_')]
def mat(k):
    m = bpy.data.materials.new(k); m.use_nodes = True; nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    def tex(n, srgb): i = nt.nodes.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(f'{T}\\vip_{k}_{n}.png'); i.image.colorspace_settings.name = 'sRGB' if srgb else 'Non-Color'; return i
    nt.links.new(tex('color', True).outputs[0], b.inputs['Base Color'])
    if k == 'eye': b.inputs['Roughness'].default_value = .15; return m
    nt.links.new(tex('rough', False).outputs[0], b.inputs['Roughness']); sp = nt.nodes.new('ShaderNodeSeparateColor'); cb = nt.nodes.new('ShaderNodeCombineColor'); inv = nt.nodes.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1
    nt.links.new(tex('normal', False).outputs[0], sp.inputs[0]); nt.links.new(sp.outputs[0], cb.inputs[0]); nt.links.new(sp.outputs[1], inv.inputs[1]); nt.links.new(inv.outputs[0], cb.inputs[1]); nt.links.new(sp.outputs[2], cb.inputs[2]); nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(cb.outputs[0], nm.inputs['Color']); nt.links.new(nm.outputs[0], b.inputs['Normal'])
    return m
M = {}
for o in d.objects:
    sc.collection.objects.link(o); k = o['set']; M.setdefault(k, None) or M.__setitem__(k, M[k] or mat(k)); o.data.materials.clear(); o.data.materials.append(M[k])
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.34, .38, .46, 1); bg.inputs[1].default_value = .9
for e, c, r in ((3.2, (1, .86, .72), (.75, .15, .9)), (1.2, (.6, .7, 1), (1.0, 0, -2.2))):
    l = bpy.data.lights.new('s', 'SUN'); l.energy = e; l.color = c; l.angle = .1; o = bpy.data.objects.new('s', l); o.rotation_euler = r; sc.collection.objects.link(o)
sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.samples = 48
pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'HIP'; pr.get_devices(); cy.device = 'GPU'
for x in pr.devices: x.use = x.type == 'HIP'
sc.view_settings.view_transform = 'AgX' if False else 'Standard'
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'; cam.data.clip_end = 1000; S = 800; sc.render.resolution_x = sc.render.resolution_y = S; ims = []
for v in a[4:]:
    n = [float(x) for x in v.split(',')]; dr = Vector(n[3:6]).normalized(); cam.data.ortho_scale = n[6]; cam.location = Vector(n[:3]) + dr * 200; cam.rotation_euler = (-dr).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = OUT + '.tmp.png'; bpy.ops.render.render(write_still=True)
    i = bpy.data.images.load(OUT + '.tmp.png'); p = np.empty(S * S * 4, 'f'); i.pixels.foreach_get(p); ims.append(p.reshape(S, S, 4)); bpy.data.images.remove(i)
al = np.concatenate(ims, 1); im = bpy.data.images.new('o', al.shape[1], S); im.pixels.foreach_set(al.ravel()); im.filepath_raw = OUT; im.file_format = 'PNG'; im.save()
