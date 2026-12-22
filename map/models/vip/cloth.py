import bpy,sys,bmesh,math,time
import numpy as np
from mathutils import Vector,Matrix
out=sys.argv[-1]; which=sys.argv[-2]
sc=bpy.context.scene
for o in list(sc.collection.objects):
    o.hide_render=False
    if o.type=='CAMERA': bpy.data.objects.remove(o)
f1=bpy.data.objects['fit1']; IN=.0254
names=[g.name for g in f1.vertex_groups]
def dom(o):
    r=[]
    for v in o.data.vertices: r.append(names[max(v.groups,key=lambda g:g.weight).group] if v.groups else '')
    return r
D=dom(f1)
def piece(nm,keep,inflate,level=1):
    o=f1.copy(); o.data=f1.data.copy(); o.name=nm; sc.collection.objects.link(o)
    bm=bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); bm.normal_update()
    dele=[v for v in bm.verts if not keep(D[v.index],v.co)]
    disp=[(v,v.normal.copy()) for v in bm.verts]
    for v,n in disp: v.co+=n*inflate(D[v.index],v.co)
    bmesh.ops.delete(bm,geom=dele,context='VERTS')
    # largest island only
    seen=set();best=[]
    for v in bm.verts:
        if v in seen: continue
        st=[v];isl=[];seen.add(v)
        while st:
            a=st.pop();isl.append(a)
            for e in a.link_edges:
                b=e.other_vert(a)
                if b not in seen: seen.add(b);st.append(b)
        if len(isl)>len(best): best=isl
    bs=set(best); bmesh.ops.delete(bm,geom=[v for v in bm.verts if v not in bs],context='VERTS')
    bm.to_mesh(o.data); bm.free(); return o
arm=lambda n:n.startswith(('arm_','clavicle'))
if which=='shirt':
    o=piece('shirt',lambda n,c:(arm(n) or n.startswith('spine') or (n=='pelvis' and c.z>40) or (n=='neck_0' and c.z<65.6)) and c.z>40 or n.startswith('arm_lower'),
      lambda n,c: .5 if n.startswith('arm') else .3)
    def pin(c,b): 
        if c.z<41.5: return 1
        if b and c.z>62: return 1
        if b: return 1     # cuffs
        return 0
    shrink=-.025
else:
    o=piece('trousers',lambda n,c:(n.startswith('leg') or n=='pelvis' or n.startswith('spine_0')) and 7<c.z<43.5,
      lambda n,c: .35 if c.z>38 else .8 if c.z>12 else .5)
    pin=lambda c,b: 1 if (c.z>42 or c.z<8.5) else 0
    shrink=-.03
col=f1; 
for x in (o,col):
    x.data.transform(Matrix.Scale(IN,4))
bm=bmesh.new(); bm.from_mesh(o.data); bnd={v.index for v in bm.verts if v.is_boundary}; bm.free()
g=o.vertex_groups.new(name='pin')
for v in o.data.vertices:
    p=pin(v.co/IN,v.index in bnd)
    if p: g.add([v.index],p,'REPLACE')
sb=o.modifiers.new('s','SUBSURF'); sb.levels=1; sb.subdivision_type='SIMPLE'
bpy.context.view_layer.objects.active=o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.modifier_apply(modifier='s')
# rest shape: longer along the limbs only
o.shape_key_add(name='Basis'); rk=o.shape_key_add(name='rest')
sh={'L':Vector((-3.34,7.18,61.66))*IN,'R':Vector((-3.34,-7.18,61.66))*IN}; hd={'L':Vector((-1.24,20.96,44.11))*IN,'R':Vector((-1.24,-20.96,44.11))*IN}
for v in o.data.vertices:
    c=v.co.copy(); r=c.copy()
    if which=='shirt':
        s_='L' if c.y>0 else 'R'; ax=(hd[s_]-sh[s_]); ln=ax.length; ax=ax/ln
        a=max(0,(c-sh[s_]).dot(ax)); wa=sum(g.weight for g in v.groups if g.group<len(names) and names[g.group].startswith('arm'))
        r+=ax*(a*.13*wa); r.z-=max(0,60*IN-c.z)*.05*(1-wa)
    else: r.z=43*IN-(43*IN-c.z)*1.10
    rk.data[v.index].co=r
col.modifiers.new('col','COLLISION'); col.collision.thickness_outer=.003; col.collision.cloth_friction=8
m=o.modifiers.new('cloth','CLOTH'); s=m.settings
s.quality=6; s.mass=.25; s.tension_stiffness=18; s.compression_stiffness=14; s.shear_stiffness=4; s.bending_stiffness=1.6; s.rest_shape_key=o.data.shape_keys.key_blocks['rest']; s.air_damping=2
s.vertex_group_mass='pin'; s.pin_stiffness=1; s.shrink_min=shrink; s.shrink_max=shrink
cs=m.collision_settings; cs.collision_quality=2; cs.distance_min=.003; cs.use_self_collision=True; cs.self_distance_min=.0025
N=28; m.point_cache.frame_end=N
t=time.time()
for f in range(1,N+1): sc.frame_set(f)
print(which,'verts',len(o.data.vertices),'sim s',round(time.time()-t))
dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg),preserve_all_data_layers=True,depsgraph=dg)
o.modifiers.clear(); o.data=me; me.transform(Matrix.Scale(1/IN,4))
for x in list(sc.collection.objects):
    if x is not o: bpy.data.objects.remove(x)
co=np.array([v.co for v in me.vertices]); print('box',co.min(0),co.max(0))
bpy.data.libraries.write(out+rf'\{which}.blend',{o})
