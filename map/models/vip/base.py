# base.py: takes the CC0 male (Blender Studio human base meshes) and scales it to CS2's inches
import bpy,sys,math,os
from mathutils import Vector,Matrix
out=sys.argv[-1]
f=os.environ['OILRIG_WORK']+r'\human_base_meshes\x\human-base-meshes-bundle-v1.4.1\human_base_meshes_bundle.blend'
names=['GEO-body_male_realistic','GEO-body_male_realistic.eye.L','GEO-body_male_realistic.eye.R']
bpy.ops.wm.read_factory_settings(use_empty=True)
with bpy.data.libraries.load(f) as (a,b): b.objects=[n for n in names]
sc=bpy.context.scene
obs=[]
for o in b.objects:
    sc.collection.objects.link(o); obs.append(o)
bpy.context.view_layer.update()
body=obs[0]; off=Vector((body.matrix_world.translation.x,0,0))
print('attrs',[a.name for a in body.data.attributes],'groups',[g.name for g in body.vertex_groups],'mods',[(m.name,m.type,m.levels) for m in body.modifiers])
for o in obs:
    mw=o.matrix_world.copy(); o.parent=None
    if o is not body:
        o.data=o.data.copy()
    o.matrix_world=Matrix.Translation(-off)@mw
bpy.context.view_layer.update()
body.modifiers[0].levels=2; body.modifiers[0].render_levels=2
bpy.ops.wm.save_as_mainfile(filepath=out+r'\base.blend')
sc.render.engine='BLENDER_WORKBENCH'; sc.display.shading.light='STUDIO'; sc.display.shading.show_cavity=True
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera=cam; cam.data.type='ORTHO'
def shot(n,at,d,s,w=1000,h=1000):
    cam.data.ortho_scale=s; cam.location=Vector(at)+Vector(d)*5; cam.rotation_euler=(-Vector(d)).to_track_quat('-Z','Y').to_euler()
    sc.render.resolution_x=w; sc.render.resolution_y=h; sc.render.filepath=out+'\\'+n+'.png'; bpy.ops.render.render(write_still=True)
shot('b_front',(0,0,.85),(0,-1,0),1.8); shot('b_side',(0,0,.85),(1,0,0),1.8)
vs=[v.co for v in body.data.vertices]
hand=[body.matrix_world@v for v in vs if (body.matrix_world@v).x>.33]
print('hand box',[ (round(min(c[i] for c in hand),3),round(max(c[i] for c in hand),3)) for i in range(3)])
shot('b_hand1',(.39,0,.80),(1,0,0),.3); shot('b_hand2',(.39,0,.80),(0,-1,0),.3)
shot('b_face',(0,0,1.57),(0,-1,0),.36)