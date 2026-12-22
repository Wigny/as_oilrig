import bpy,sys,json,math
import numpy as np
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
out=sys.argv[-1]
S=46.2
sk=json.load(open(out+r'\skel.json')); B=sk['bones']
sc=bpy.context.scene
body=bpy.data.objects['GEO-body_male_realistic']
for o in list(bpy.data.objects):
    if o.type!='MESH': bpy.data.objects.remove(o)
def bake(o):
    o.data=o.data.copy(); o.data.transform(o.matrix_world); o.matrix_world=Matrix()
for o in list(sc.collection.objects): bake(o)
bpy.context.view_layer.update()
bv=BVHTree.FromPolygons([v.co for v in body.data.vertices],[p.vertices for p in body.data.polygons])
# hand pixel picks -> joint centres
d=Vector((1,-.25,.25)).normalized(); at=Vector((.39,-.08,.80)); q=(-d).to_track_quat('-Z','Y'); R=q@Vector((1,0,0)); U=q@Vector((0,1,0))
def pick(px,py):
    p=at+R*((px-500)*.00026)+U*((500-py)*.00026)+d*2
    h=bv.ray_cast(p,-d); a=h[0]; h2=bv.ray_cast(a-d*.002,-d); b=h2[0]
    if (a-b).length>.07: b=a-d*.024
    return (a+b)/2
src={}
def L(n,p): src[n]=Vector(p)
L('pelvis',(0,.012,.935));L('spine_0',(0,.012,.957));L('spine_1',(0,.005,1.05));L('spine_2',(0,.005,1.15));L('spine_3',(0,.02,1.275));L('neck_0',(0,.022,1.412));L('head_0',(0,-.052,1.531))
L('clavicle_L',(.027,-.02,1.363));L('arm_upper_L',(.175,.022,1.335));L('arm_lower_L',(.292,.022,1.112));L('hand_L',pick(540,185))
L('leg_upper_L',(.092,.005,.862));L('leg_lower_L',(.143,.012,.462));L('ankle_L',(.186,.052,.095));L('ball_L',(.215,-.055,.028))
P={'index':[(470,250),(330,500),(270,610),(228,690),(205,755)],'middle':[(510,250),(400,500),(365,650),(325,750),(305,845)],'ring':[(545,250),(485,510),(470,660),(435,765),(415,850)],'pinky':[(580,250),(565,510),(592,645),(597,735),(597,810)]}
tips={}
for f,ps in P.items():
    for n,p in zip(['meta','0','1','2'],ps): L(f'finger_{f}_{n}_L',pick(*p))
    tips[f'finger_{f}_2_L']=pick(*ps[4])
for n,p in zip('012',[(440,245),(285,318),(205,405)]): L(f'finger_thumb_{n}_L',pick(*p))
tips['finger_thumb_2_L']=pick(135,465)
for n in list(src):
    if n.endswith('_L'): v=src[n]; src[n[:-1]+'R']=Vector((-v.x,v.y,v.z))
for n in list(tips): v=tips[n]; tips[n[:-1]+'R']=Vector((-v.x,v.y,v.z))
child={'pelvis':'spine_0','spine_0':'spine_1','spine_1':'spine_2','spine_2':'spine_3','spine_3':'neck_0','neck_0':'head_0'}
for s in 'LR':
    child.update({f'clavicle_{s}':f'arm_upper_{s}',f'arm_upper_{s}':f'arm_lower_{s}',f'arm_lower_{s}':f'hand_{s}',f'hand_{s}':f'finger_middle_0_{s}',f'leg_upper_{s}':f'leg_lower_{s}',f'leg_lower_{s}':f'ankle_{s}',f'ankle_{s}':f'ball_{s}'})
    for f in ['index','middle','ring','pinky']:
        for a,b in [('meta','0'),('0','1'),('1','2')]: child[f'finger_{f}_{a}_{s}']=f'finger_{f}_{b}_{s}'
    child[f'finger_thumb_0_{s}']=f'finger_thumb_1_{s}'; child[f'finger_thumb_1_{s}']=f'finger_thumb_2_{s}'
def tail(n):
    if n in child: return src[child[n]]
    if n in tips: return tips[n]
    if n=='head_0': return src[n]+Vector((0,0,.17))
    if n.startswith('ball'): return src[n]+Vector((0.012,-.07,-.008))
# heat weights on base cage
arm=bpy.data.objects.new('src',bpy.data.armatures.new('src')); sc.collection.objects.link(arm)
bpy.context.view_layer.objects.active=arm; arm.select_set(True); bpy.ops.object.mode_set(mode='EDIT')
for n in src:
    e=arm.data.edit_bones.new(n); e.head=src[n]; e.tail=tail(n)
bpy.ops.object.mode_set(mode='OBJECT')
mods=[(m.name) for m in body.modifiers]
cage=body.copy(); cage.data=body.data.copy(); cage.modifiers.clear(); sc.collection.objects.link(cage)
bpy.ops.object.select_all(action='DESELECT'); cage.select_set(True); arm.select_set(True); bpy.context.view_layer.objects.active=arm
bpy.ops.object.parent_set(type='ARMATURE_AUTO')
W=np.zeros((len(cage.data.vertices),len(src))); names=list(src)
gi={g.index:names.index(g.name) for g in cage.vertex_groups}
for v in cage.data.vertices:
    for g in v.groups: W[v.index,gi[g.group]]=g.weight
print('unweighted',int((W.sum(1)<1e-4).sum()),'of',len(W))
# target transforms
toCS=Matrix(((0,-1,0),(1,0,0),(0,0,1)))
def tpos(n): return Vector(B[n]['pos'])
rot={}
T={}
par={n:B[n]['parent'] for n in names}
def key(n):
    k=0
    while par.get(n): n=par[n]; k+=1
    return k
for n in sorted(names,key=key):
    p=par[n]
    base=rot[p] if p in rot else toCS
    sd=(tail(n)-src[n])
    if n in child: td=tpos(child[n])-tpos(n)
    elif n=='head_0': td=toCS@sd*S
    elif n.startswith('ball'): td=Vector((3,.6*(1 if n[-1]=='L' else -1),0))
    else: # fingertips: bone x axis (R side points the other way)
        x=Vector([B[n]['R'][i][0] for i in range(3)]); td=x*(1 if n[-1]=='L' else -1)*sd.length*S
    if n=='head_0': r=toCS.copy()
    elif n.startswith('ankle') : r=(toCS@sd).rotation_difference(td).to_matrix()@toCS
    elif n in('pelvis','spine_0','spine_1','spine_2','spine_3','neck_0'): r=toCS.copy() if n!='neck_0' else (toCS@sd).rotation_difference(td).to_matrix()@toCS
    else: r=(base@sd).rotation_difference(td).to_matrix()@base
    rot[n]=r
    ax=td.normalized(); k=td.length/(sd.length*S)
    if n in('pelvis','spine_0','head_0') or n.startswith('ball') : k=1
    if n.startswith('clavicle'): k=1
    M=Matrix.Identity(3)
    for i in range(3):
        for j in range(3): M[i][j]+= (k-1)*ax[i]*ax[j]
    A=M@r*S
    T[n]=(np.array(A),np.array(tpos(n)),np.array(src[n]))
    if not n.endswith('_R'): print(n,'len ratio %.2f'%(td.length/(sd.length*S)),'turn %.0f'%math.degrees((base@sd).angle(td)))
def deform(X,W):
    W=W/np.maximum(W.sum(1,keepdims=True),1e-9); Y=np.zeros_like(X)
    for i,n in enumerate(names):
        A,t,s=T[n]; m=W[:,i]>1e-5
        Y[m]+=W[m,i:i+1]*((X[m]-s)@A.T+t)
    return Y
# eyes rigid with head
def getco(me): a=np.empty(len(me.vertices)*3); me.vertices.foreach_get('co',a); return a.reshape(-1,3)
def setco(me,a): me.vertices.foreach_set('co',a.ravel()); me.update()
for o in sc.collection.objects:
    if '.eye.' in o.name: 
        A,t,s=T['head_0']; setco(o.data,(getco(o.data)-s)@A.T+t); print(o.name,getco(o.data).mean(0))
# dense: multires levels evaluated with weights
for g in list(body.vertex_groups): body.vertex_groups.remove(g)
for n in names: body.vertex_groups.new(name=n)
for i in range(len(W)):
    for j in np.nonzero(W[i]>1e-4)[0]: body.vertex_groups[int(j)].add([i],float(W[i,j]),'REPLACE')
res={}
for lv,nm in [(0,'fit0'),(1,'fit1'),(2,'fit2')]:
    body.modifiers[0].levels=lv; body.modifiers[0].show_viewport=lv>0
    dg=bpy.context.evaluated_depsgraph_get(); dg.update()
    me=bpy.data.meshes.new_from_object(body.evaluated_get(dg),preserve_all_data_layers=True,depsgraph=dg)
    o=bpy.data.objects.new(nm,me); sc.collection.objects.link(o)
    for g in body.vertex_groups: 
        if g.name not in o.vertex_groups: o.vertex_groups.new(name=g.name)
    w=np.zeros((len(me.vertices),len(names)))
    for v in me.vertices:
        for g in v.groups: w[v.index,g.group]=g.weight
    setco(me,deform(getco(me),w)); print(nm,len(me.vertices),getco(me).min(0),getco(me).max(0))
for o in [body,cage,arm]: bpy.data.objects.remove(o)
bpy.ops.wm.save_as_mainfile(filepath=out+r'\fit.blend')
sc.render.engine='BLENDER_WORKBENCH'; sc.display.shading.light='STUDIO'; sc.display.shading.show_cavity=True
for o in sc.collection.objects:
    if o.name in('fit0','fit1'): o.hide_render=True
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera=cam; cam.data.type='ORTHO'; cam.data.clip_end=1000
sc.render.resolution_x=sc.render.resolution_y=900
for n,at,d,s in [('f_front',(0,0,40),(1,0,0),84),('f_side',(0,0,40),(0,1,0),84),('f_hand',(0,22,41),(.2,1,.2),13),('f_face',(0,0,72),(1,.35,0),16)]:
    d=Vector(d).normalized(); cam.data.ortho_scale=s; cam.location=Vector(at)+d*200; cam.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler(); sc.render.filepath=out+'\\'+n+'.png'; bpy.ops.render.render(write_still=True)