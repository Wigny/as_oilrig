# gear.py: builds the outfit in two levels: H_* (dense, for baking) and L_* (game mesh). Inches, facing +X.
import bpy,sys,bmesh,math
import numpy as np
from mathutils import Vector,Matrix,noise
from mathutils.bvhtree import BVHTree
out=sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
def load(f,ns):
    with bpy.data.libraries.load(out+'\\'+f) as (s,d): d.objects=list(ns)
    for o in d.objects: sc.collection.objects.link(o)
    return d.objects
f0,f1,f2,eL,eR=load('fit.blend',['fit0','fit1','fit2','GEO-body_male_realistic.eye.L','GEO-body_male_realistic.eye.R'])
shirt,=load('shirt.blend',['shirt']); trs,=load('trousers.blend',['trousers'])
G=[g.name for g in f1.vertex_groups]
def domi(o): return [G[max(v.groups,key=lambda g:g.weight).group] if v.groups else '' for v in o.data.vertices]
D0,D1=domi(f0),domi(f1)
def bvh(o,keep=None,D=None):
    vs=[v.co.copy() for v in o.data.vertices]
    fs=[tuple(p.vertices) for p in o.data.polygons if keep is None or all(keep(D[i],vs[i]) for i in p.vertices)]
    return BVHTree.FromPolygons(vs,fs)
sideb={}
def sbv(o,sg,key):
    if (key,sg) not in sideb: sideb[(key,sg)]=bvh(o,lambda n,c:c.y*sg>-.15,['']*len(o.data.vertices))
    return sideb[(key,sg)]
torso=bvh(f1,lambda n,c: not n.startswith(('arm','hand','finger','head')),D1)
bodyb=bvh(f1); shb=bvh(shirt); trb=bvh(trs)
def far(b,p,d,mx=30):
    # outermost hit along the ray
    h=b.ray_cast(p+d*mx,-d,mx); return (h[0]-p).length if h[0] is not None else None
def newobj(n,vs,fs,smooth=True):
    me=bpy.data.meshes.new(n); me.from_pydata([tuple(v) for v in vs],[],fs); me.validate(); o=bpy.data.objects.new(n,me); sc.collection.objects.link(o)
    for p in me.polygons: p.use_smooth=smooth
    return o
def apply(o,*ms):
    for t,kw in ms:
        m=o.modifiers.new(t,t)
        for a,b in kw.items(): setattr(m,a,b)
    dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg),preserve_all_data_layers=True,depsgraph=dg); o.modifiers.clear(); o.data=me
    for p in me.polygons: p.use_smooth=True
    return o
parts=[]   # (obj, level, material, rigid bone or None)
def add(o,lv,mat,rigid=None): o['lv']=lv;o['mat']=mat;o['rigid']=rigid or ''; parts.append(o); return o
AX=-1.3
# --- radius table of the torso, smoothed so the armour is a shell, not skin
NT,NZ=96,60; Z0,Z1=40,64.5
R=np.zeros((NZ,NT))
for i in range(NZ):
    z=Z0+(Z1-Z0)*i/(NZ-1)
    for j in range(NT):
        a=2*math.pi*j/NT; r=far(torso,Vector((AX,0,z)),Vector((math.cos(a),math.sin(a),0))); R[i,j]=r if r else np.nan
for i in range(NZ):
    b=np.isnan(R[i])
    if b.any() and not b.all(): R[i,b]=np.interp(np.nonzero(b)[0],np.nonzero(~b)[0],R[i,~b])
    elif b.all(): R[i]=R[i-1]
def rmax(z,lim=7.6): return lim
R=np.minimum(R,8.2)
SG=[g.name for g in shirt.vertex_groups]
DS=[SG[max(v.groups,key=lambda g:g.weight).group] if v.groups else '' for v in shirt.data.vertices]
shT=bvh(shirt,lambda n,c:n.startswith(('spine','pelvis')),DS)
Raw=R.copy()
for i in range(NZ):
    for j in range(NT):
        a=2*math.pi*j/NT; r=far(shT,Vector((AX,0,Z0+(Z1-Z0)*i/(NZ-1))),Vector((math.cos(a),math.sin(a),0)))
        if r: Raw[i,j]=max(Raw[i,j],min(r,8.4))
for _ in range(10):
    R=(R+np.roll(R,1,1)+np.roll(R,-1,1))/3; P=np.pad(R,((1,1),(0,0)),'edge'); R=(P[:-2]+P[1:-1]+P[2:])/3
Raw=np.maximum(Raw,np.maximum(np.roll(Raw,1,1),np.roll(Raw,-1,1)))
R=np.maximum(R,Raw-.12)
for _ in range(2):
    R=(R+np.roll(R,1,1)+np.roll(R,-1,1))/3; P=np.pad(R,((1,1),(0,0)),'edge'); R=(P[:-2]+P[1:-1]+P[2:])/3
def rad(a,z):
    i=min(max((z-Z0)/(Z1-Z0)*(NZ-1),0),NZ-1.001); j=(a/(2*math.pi)*NT)%NT; i0,j0=int(i),int(j); u,v=i-i0,j-j0; j1=(j0+1)%NT
    return (R[i0,j0]*(1-v)+R[i0,j1]*v)*(1-u)+(R[i0+1,j0]*(1-v)+R[i0+1,j1]*v)*u
def surf(a,z,o): r=rad(a,z)+o; return Vector((AX+r*math.cos(a),r*math.sin(a),z))
def nrm(a,z,o=0):
    e=.04; t=surf(a+e,z,o)-surf(a-e,z,o); w=surf(a,min(z+.5,64),o)-surf(a,z-.5,o); return t.cross(w).normalized()
OFF=.95
def ss(x): x=min(max(x,0),1); return x*x*(3-2*x)
def ztop(a):
    a=(a+math.pi)%(2*math.pi)-math.pi; d=abs(math.degrees(a))
    front=60.9-1.1*ss(1-d/26); side=53.6; back=61.8
    if d<90: return front+(side-front)*ss((d-47)/20)
    return side+(back-side)*ss((d-112)/20)
def zbot(a): return 42.9
def vest(lv):
    na,nz=(192,72) if lv=='H' else (44,9); vs=[];fs=[]
    for i in range(nz+1):
        for j in range(na):
            a=2*math.pi*j/na; z=zbot(a)+(ztop(a)-zbot(a))*i/nz; vs.append(surf(a,z,OFF))
    for i in range(nz):
        for j in range(na): fs.append((i*na+j,i*na+(j+1)%na,(i+1)*na+(j+1)%na,(i+1)*na+j))
    o=newobj(lv+'_vest',vs,fs)
    if lv=='H': apply(o,('SOLIDIFY',dict(thickness=.65,offset=-1)),('BEVEL',dict(width=.16,segments=3,limit_method='ANGLE',angle_limit=.9)))
    else: apply(o,('SOLIDIFY',dict(thickness=.65,offset=-1,use_rim=True)))
    if lv=='H':
        for v in o.data.vertices: v.co+=v.normal*(.05*noise.noise(v.co*.35)+.02*noise.noise(v.co*1.3))
    return add(o,lv,'vest')
def ribbon(n,lv,pts,nor,w,t,mat,seg=None,rigid=None):
    # flat strap along pts, normals nor
    vs=[];fs=[];N=len(pts)
    for i,(p,q) in enumerate(zip(pts,nor)):
        tg=(pts[min(i+1,N-1)]-pts[max(i-1,0)]).normalized(); s=tg.cross(q).normalized()
        for a,b in ((-.5,0),(-.5,1),(.5,1),(.5,0)): vs.append(p+s*(w*a)+q*(t*b))
    for i in range(N-1):
        for e in range(4): fs.append((i*4+e,i*4+(e+1)%4,i*4+4+(e+1)%4,i*4+4+e))
    fs+= [(3,2,1,0),(N*4-4,N*4-3,N*4-2,N*4-1)]
    o=newobj(n,vs,fs); 
    bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free()
    if lv=='H': apply(o,('BEVEL',dict(width=min(t*.35,.08),segments=2,limit_method='ANGLE',angle_limit=.9)))
    return add(o,lv,mat,rigid)
def shoulder(lv,s):
    n=28 if lv=='H' else 9; pts=[];nr=[]
    for i in range(n+1):
        th=math.radians(-6+192*i/n); c=Vector((-2.6,s*4.5,57.2)); d=Vector((math.cos(th),0,math.sin(th)))
        r=far(torso,c,d,14) or 5
        pts.append(c+d*(r+.62)); nr.append(d)
    for _ in range(3 if lv=='H' else 1): pts=[pts[0]]+[(pts[i-1]+pts[i]*2+pts[i+1])/4 for i in range(1,len(pts)-1)]+[pts[-1]]
    return ribbon(f'{lv}_strap{s}',lv,pts,nr,2.7,.55,'vest')
def rbox(n,lv,c,axes,dim,mat,rigid=None,bev=.22,puff=0,taper=1):
    x,y,z=axes; vs=[]
    for a in(0,1):
        for b in(-.5,.5):
            for e in(-.5,.5):
                k_=1 if a==0 else taper; vs.append(c+x*(a*dim[0])+y*(b*dim[1]*k_)+z*(e*dim[2]*k_))
    fs=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
    o=newobj(n,vs,fs); bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free()
    if lv=='H':
        apply(o,('BEVEL',dict(width=bev,segments=4)),('SUBSURF',dict(levels=2,render_levels=2,subdivision_type='SIMPLE')))
        for v in o.data.vertices: v.co+=v.normal*(puff*.12+.04*noise.noise(v.co*.9))
    else: apply(o,('BEVEL',dict(width=bev,segments=1)))
    return add(o,lv,mat,rigid)
def frame(a,z,o): x=nrm(a,z,o); zz=Vector((0,0,1)); y=zz.cross(x).normalized(); return x,y,x.cross(y).normalized()
def pouch(n,lv,deg,z,dim,mat='pouch',flap=True,off=OFF):
    a=math.radians(deg); f=frame(a,z,off); p=surf(a,z,off)-f[0]*.12
    rbox(f'{lv}_{n}',lv,p,f,dim,mat,'NEAR',puff=1)
    if flap: 
        fd=(dim[0]+.16,dim[1]+.18,dim[2]*.36); rbox(f'{lv}_{n}f',lv,p+f[2]*(dim[2]*.5-fd[2]*.42),f,fd,mat,'NEAR',bev=.14)
        if lv=='H': rbox(f'H_{n}b',lv,p+f[0]*(fd[0])+f[2]*(dim[2]*.5-fd[2]*.78),f,(.12,.55,.4),'metal','NEAR',bev=.08)
def band(n,lv,z,h,off,t,mat,rfun=None,seg=None,a0=0,a1=360):
    N=seg or (160 if lv=='H' else 28); full=(a1-a0)>=359.9; pts=[];nr=[]
    vs=[];fs=[]
    for j in range(N+(0 if full else 1)):
        a=math.radians(a0+(a1-a0)*j/N)
        for dz,do in ((-h/2,0),(-h/2,t),(h/2,t),(h/2,0)):
            vs.append(surf(a,z+dz,off+do) if rfun is None else rfun(a,z+dz,off+do))
    M=len(vs)//4
    for j in range(M if full else M-1):
        for e in range(4): fs.append((j*4+e,j*4+(e+1)%4,((j+1)%M)*4+(e+1)%4,((j+1)%M)*4+e))
    o=newobj(f'{lv}_{n}',vs,fs); bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free()
    if lv=='H': apply(o,('BEVEL',dict(width=min(t,h)*.3,segments=2,limit_method='ANGLE',angle_limit=.9)))
    return add(o,lv,mat)
def tube(b,o0,o1,off,lo,hi,cap=99):
    # radial sampler round a limb axis (o0->o1)
    ax=(o1-o0); L=ax.length; ax/=L; u=ax.cross(Vector((1,0,0))).normalized(); w=ax.cross(u)
    def f(a,t,o):
        c=o0+ax*t; d=u*math.cos(a)+w*math.sin(a); r=max((far(b,c+ax*q,(u*math.cos(a+e)+w*math.sin(a+e)),7) or 0) for q in(-.45,0,.45) for e in(-.22,0,.22)) or 2.5; r=min(r,cap); return c+d*(r+o)
    return f,L
sk={}
import json
B=json.load(open(out+r'\skel.json'))['bones']; J=lambda n:Vector(B[n]['pos'])
def loft(n,lv,f,ts,off,t,mat,seg,rigid=None,smooth=2):
    N=seg; rows=[[f(2*math.pi*j/N,s,off) for j in range(N)] for s in ts]
    for _ in range(smooth): rows=[[ (r[j-1]+r[j]*2+r[(j+1)%N])/4 for j in range(N)] for r in rows]
    vs=[p for r in rows for p in r]; fs=[(i*N+j,i*N+(j+1)%N,(i+1)*N+(j+1)%N,(i+1)*N+j) for i in range(len(rows)-1) for j in range(N)]
    o=newobj(f'{lv}_{n}',vs,fs); bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    c=sum(vs,Vector())/len(vs); fc=bm.faces[:] ; s=sum((x.calc_center_median()-c).dot(x.normal) for x in fc)
    if s<0: bmesh.ops.reverse_faces(bm,faces=bm.faces)
    bm.to_mesh(o.data); bm.free()
    if t: apply(o,('SOLIDIFY',dict(thickness=t,offset=1)))
    if lv=='H' and t: apply(o,('BEVEL',dict(width=t*.35,segments=2,limit_method='ANGLE',angle_limit=.9)))
    return add(o,lv,mat,rigid)
def cut(o,keep,D,nm,inflate=0,shrink=None,off=0):
    q=o.copy(); q.data=o.data.copy(); q.name=nm; sc.collection.objects.link(q); bm=bmesh.new(); bm.from_mesh(q.data); bm.verts.ensure_lookup_table(); bm.normal_update()
    dl=[v for v in bm.verts if not keep(D[v.index] if D else '',v.co)]; mv=[(v,v.normal.copy()) for v in bm.verts]
    for v,n in mv: v.co+=n*inflate
    bmesh.ops.delete(bm,geom=dl,context='VERTS')
    if shrink:
        for v in bm.verts:
            h=shrink.find_nearest(v.co); v.co=h[0]+h[1]*off
    bm.to_mesh(q.data); bm.free()
    for p in q.data.polygons: p.use_smooth=True
    return q
def decim(o,tris):
    n=sum(len(p.vertices)-2 for p in o.data.polygons)
    if n>tris: apply(o,('DECIMATE',dict(ratio=tris/n,use_symmetry=True,symmetry_axis='Y')))
    return o
for lv in 'HL':
    vest(lv)
    for s in(1,-1): shoulder(lv,s)
    # front magazine pouches, admin pouch, side and back pouches
    for i,d in enumerate((-27,0,27)): pouch(f'mag{i}',lv,d,48.6,(1.35,2.7,5.2))
    pouch('admin',lv,24,56.6,(.8,3.4,3.0)); pouch('radio',lv,133,55,(1.5,2.3,5.4),flap=False); pouch('med',lv,180,49,(1.9,6.0,4.6)); pouch('util',lv,-84,48,(1.4,3.6,4.2)); pouch('util2',lv,84,48,(1.4,3.6,4.2))
    if lv=='H':
        for z in (52.6,54.4,56.2,58.0): band(f'mol{z}','H',z,.9,OFF,.09,'web',a0=-34,a1=34)
        for z in (46.4,53.2,55,56.8,58.6): band(f'molb{z}','H',z,.9,OFF,.09,'web',a0=140,a1=220)
        for s in(1,-1): band(f'side{s}','H',50.6,2.2,OFF,.12,'web',a0=90*s-32,a1=90*s+32)
    # belt
    waist=lambda a,z,o:Vector((AX+(max(far(trb,Vector((AX,0,min(z,43))),Vector((math.cos(a),math.sin(a),0))) or 6,rad(a,z)))*math.cos(a)+o*math.cos(a),(max(far(trb,Vector((AX,0,min(z,43))),Vector((math.cos(a),math.sin(a),0))) or 6,rad(a,z)))*math.sin(a)+o*math.sin(a),z))
    band('belt',lv,41.9,1.9,.42,.26,'web2',rfun=waist)
    p=waist(0,41.9,.62); rbox(f'{lv}_buckle',lv,p,(Vector((1,0,0)),Vector((0,1,0)),Vector((0,0,1))),(.3,2.4,1.9),'metal',bev=.12)
    # collar
    o0=J('neck_0')+Vector((.4,0,-2.6)); ax_=(J('head_0')+Vector((-.3,0,0))-o0).normalized(); y_=Vector((0,1,0)); x_=y_.cross(ax_).normalized()
    def ring0(t,N=72):
        c=o0+ax_*t
        for _ in range(4):
            P=[c+(x_*math.cos(2*math.pi*j/N)+y_*math.sin(2*math.pi*j/N))*min(far(bodyb,c,x_*math.cos(2*math.pi*j/N)+y_*math.sin(2*math.pi*j/N),5) or 3,3.6) for j in range(N)]
            c=sum(P,Vector())/N
        r=[(p-c).length for p in P]
        for _ in range(6): r=[(r[j-1]+2*r[j]+r[(j+1)%N])/4 for j in range(N)]
        return c,r
    c_,r_=ring0(3.0)
    def neck(a,t,o):
        j=(a/(2*math.pi)*72)%72; i=int(j)%72; r=r_[i]*(1-j%1)+r_[(i+1)%72]*(j%1)
        return c_+ax_*(t-3.0)+(x_*math.cos(a)+y_*math.sin(a))*(r+o+.2*max(0,2.6-t))
    loft('collar',lv,neck,[-.8,.2,1.2,2.2,3.0,3.6] if lv=='H' else [-.8,1.4,3.6],.3,.2,'shirt',64 if lv=='H' else 20)
    for s,sg in(('L',1),('R',-1)):
        # glove gauntlet over the sleeve
        f,L=tube(shb,J('arm_lower_'+s),J('hand_'+s),0,0,1)
        loft('cuff'+s,lv,f,np.linspace(L-3.0,L+1.1,10 if lv=='H' else 5),.12,.14,'glove',64 if lv=='H' else 14,smooth=4)
    # bandage on the left thigh
    f,L=tube(sbv(trs,1,'t'),J('leg_upper_L'),J('leg_lower_L'),0,0,1)
    if lv=='H':
        for i,t in enumerate((7.2,8.3,9.5,10.6)):
            g_=lambda a,q,o,t=t,i=i: f(a,q+.35*math.sin(a+i*1.9),o+.05*(i%2)); loft(f'band{i}','H',g_,[t,t+.7,t+1.4],.06,.12,'bandage',72,smooth=5)
    else: loft('band','L',f,[7.0,9.4,11.9],.4,.12,'bandage',20,smooth=3)
    # drop holster on the right thigh
    hp=J('leg_upper_R')+Vector((-.2,-4.6,-7.4)); h=far(trb,Vector((hp.x,J('leg_upper_R').y,hp.z)),Vector((0,-1,0)),9) or 4; hp.y=J('leg_upper_R').y-h
    ax=(Vector((0,-1,0)),Vector((1,0,0)),Vector((0,0,1)))
    rbox(f'{lv}_hplate',lv,hp+Vector((0,.25,.2)),ax,(.45,4.0,6.6),'holster','leg_upper_R',bev=.18); rbox(f'{lv}_hol',lv,hp+Vector((.2,-.15,-.6)),ax,(1.25,2.7,6.0),'holster','leg_upper_R',bev=.3)
    f,L=tube(sbv(trs,-1,'t'),J('leg_upper_R'),J('leg_lower_R'),0,0,1)
    for i,t in enumerate((6.2,9.6)): loft(f'hstrap{i}',lv,f,[t,t+.95],.06,.12,'web2',64 if lv=='H' else 14,smooth=4)
    # boots
    for s,sg in(('L',1),('R',-1)):
        q=cut(f1,lambda n,c:c.z<9.2 and c.y*sg>0 and n.startswith(('leg_lower','ankle','ball')),D1,f'{lv}_foot{s}',inflate=.62)
        bm=bmesh.new(); bm.from_mesh(q.data); bmesh.ops.holes_fill(bm,edges=[e for e in bm.edges if e.is_boundary]); bm.to_mesh(q.data); bm.free()
        q.vertex_groups.clear(); apply(q,('REMESH',dict(mode='VOXEL',voxel_size=.3)),('SMOOTH',dict(factor=.6,iterations=10)))
        for v in q.data.vertices: v.co.z=max(v.co.z,.75)
        if lv=='L':
            decim(q,900)
        elif lv=='H': apply(q,('SUBSURF',dict(levels=1,render_levels=1)))
        add(q,lv,'boot')
        rim,_=tube(BVHTree.FromPolygons([v.co for v in q.data.vertices],[p.vertices for p in q.data.polygons]),Vector((J('leg_lower_'+s).x*.25+J('ankle_'+s).x*.75,J('ankle_'+s).y,10)),Vector((J('ankle_'+s).x,J('ankle_'+s).y,4)),0,0,1,4)
        loft('rim'+s,lv,rim,[1.2,1.6,2.0] if lv=='H' else [1.15,2.05],.02,.24,'boot',64 if lv=='H' else 16,smooth=3)
        pts=[(v.co.x,v.co.y) for v in q.data.vertices if v.co.z<2.2]; c=np.mean(pts,0); N=96 if lv=='H' else 22; ring=[]
        A=np.array(pts)-c
        ang=np.arctan2(A[:,1],A[:,0]); ra=np.hypot(A[:,0],A[:,1])
        r=[max(ra[np.abs((ang-2*math.pi*j/N+math.pi)%(2*math.pi)-math.pi)<max(.16,math.pi/N)],default=2) for j in range(N)]
        for _ in range(2): r=[(r[j-1]+2*r[j]+r[(j+1)%N])/4 for j in range(N)]
        vs=[];fs=[]
        for z,o_ in ((0,.02),(.25,.14),(.95,.14),(1.05,.02)):
            for j in range(N): a=2*math.pi*j/N; vs.append(Vector((c[0]+(r[j]+o_)*math.cos(a),c[1]+(r[j]+o_)*math.sin(a),z+(.12 if c[0]+r[j]*math.cos(a)>5.5 and z==0 else 0))))
        for i in range(3):
            for j in range(N): fs.append((i*N+j,i*N+(j+1)%N,(i+1)*N+(j+1)%N,(i+1)*N+j))
        fs+=[tuple(reversed(range(N))),tuple(range(3*N,4*N))]
        add(newobj(f'{lv}_sole{s}',vs,fs),lv,'sole')
        if lv=='H':
            for i in range(8):   # laces
                z=3.0+i*.62; x0=J('ankle_'+s); f_,_=tube(bodyb,x0+Vector((0,0,9)),x0+Vector((0,0,-4)),0,0,1)
                cx=x0+Vector((0,0,0)); b=BVHTree.FromPolygons([v.co for v in q.data.vertices],[p.vertices for p in q.data.polygons]) if i==0 else b
                pts=[]; nr=[]
                for t in np.linspace(-1.1,1.1,12):
                    o_=Vector((x0.x+12,x0.y+t+sg*.7,z)); h=b.ray_cast(o_,Vector((-1,0,0))); 
                    if h[0] is None: continue
                    pts.append(h[0]+h[1]*.02); nr.append(h[1])
                len(pts)>3 and ribbon(f'H_lace{s}{i}','H',pts,nr,.24,.12,'web2')
# cloth and skin, high
bm=bmesh.new(); bm.from_mesh(trs.data); bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.z<7.4],context='VERTS'); bm.to_mesh(trs.data); bm.free()
for o,m in((shirt,'shirt'),(trs,'trousers')): o.name='H_'+m; add(o,'H',m); apply(o,('SMOOTH',dict(factor=.5,iterations=2)),('SUBSURF',dict(levels=1,render_levels=1)))
hand=lambda n,c:n.startswith(('hand','finger')) or (n.startswith('arm_lower') and c.z<46.5 and abs(c.y)>19.4)
add(cut(f1,hand,D1,'H_glove',inflate=.09),'H','glove'); apply(parts[-1],('SUBSURF',dict(levels=1,render_levels=1)))
hd=lambda n,c:c.z>63.2 and abs(c.y)<6.5 and n in('head_0','neck_0','spine_3','clavicle_L','clavicle_R')
D2=domi(f2); add(cut(f2,hd,D2,'H_head'),'H','head')
# cloth and skin, low
sl=cut(f0,lambda n,c:(n.startswith(('arm','clavicle','spine','neck')) and (c.z>42.5) and (abs(c.y)>3.6 or c.z>57) and c.z<66),D0,'L_shirt',shrink=shb,off=.02); add(decim(sl,3400),'L','shirt')
tl=cut(f0,lambda n,c:n.startswith(('leg','pelvis')) and 6.6<c.z<44,D0,'L_trousers',shrink=trb,off=.02); apply(tl,('SMOOTH',dict(factor=.5,iterations=3))); add(decim(tl,3400),'L','trousers')
add(decim(cut(f0,hand,D0,'L_glove',inflate=.09),2900),'L','glove')
add(decim(cut(f0,hd,D0,'L_head'),4200),'L','head')
for s,e in(('L',eL),('R',eR)): e.name='L_eye'+s; decim(e,220); add(e,'L','eye','head_0')
# weights: nearest body skin (averaged), rigid parts one blend
from mathutils.kdtree import KDTree
V=f1.data.vertices; kd=KDTree(len(V)); [kd.insert(v.co,v.index) for v in V]; kd.balance()
WV=[{G[g.group]:g.weight for g in v.groups if g.weight>.003} for v in V]
def wat(p,k=6,filt=None):
    w={}
    for co,i,d in kd.find_n(p,k):
        for n,x in WV[i].items(): w[n]=w.get(n,0)+x/(d+.05)
    if filt: w={n:x for n,x in w.items() if filt(n)} or {'spine_2':1}
    t=sorted(w.items(),key=lambda x:-x[1])[:4]; s=sum(x for _,x in t); return {n:x/s for n,x in t}
tors=lambda n:n.startswith(('spine','pelvis'))
for o in parts:
    if o['lv']!='L': continue
    o.vertex_groups.clear(); m=o['mat']; rg=o['rigid']; side='L' if (sum((v.co for v in o.data.vertices),Vector())/len(o.data.vertices)).y>0 else 'R'
    vg={}
    def put(i,w):
        for n,x in w.items():
            if n not in vg: vg[n]=o.vertex_groups.new(name=n)
            vg[n].add([i],x,'REPLACE')
    if rg=='NEAR' or o.name=='L_buckle': cw=wat(sum((v.co for v in o.data.vertices),Vector())/len(o.data.vertices),24,tors)
    for v in o.data.vertices:
        if rg=='NEAR' or o.name=='L_buckle': put(v.index,cw)
        elif rg: put(v.index,{rg:1})
        elif m=='vest': put(v.index,wat(v.co,20,tors))
        elif m=='glove' and 'cuff' in o.name: put(v.index,wat(v.co,12,lambda n:n.startswith(('arm_lower','hand'))))
        elif m in('boot','sole'): put(v.index,wat(v.co,12,lambda n:n in('leg_lower_'+side,'ankle_'+side,'ball_'+side)))
        else: put(v.index,wat(v.co))
tot=0
for lv in 'HL':
    for o in parts:
        if o['lv']==lv:
            n=sum(len(p.vertices)-2 for p in o.data.polygons)
            if lv=='L': tot+=n; print(o.name,n)
print('LOW TRIS',tot)
col={'shirt':(.55,.56,.58,1),'vest':(.05,.05,.055,1),'pouch':(.07,.07,.075,1),'web':(.1,.1,.1,1),'web2':(.06,.055,.05,1),'metal':(.3,.3,.3,1),'trousers':(.16,.17,.10,1),'glove':(.045,.045,.05,1),'boot':(.07,.055,.045,1),'sole':(.03,.03,.03,1),'bandage':(.7,.66,.58,1),'holster':(.06,.06,.06,1),'head':(.6,.42,.33,1),'eye':(.9,.9,.9,1)}
for o in parts: o.color=col[o['mat']]; o.vertex_groups.active_index=0
for o in list(sc.collection.objects):
    if o not in parts: bpy.data.objects.remove(o)
bpy.ops.wm.save_as_mainfile(filepath=out+r'\gear.blend')
for lv in 'HL': bpy.data.libraries.write(out+rf'\gear_{lv}.blend',{o for o in parts if o['lv']==lv or (lv=='H' and o['mat']=='eye')})