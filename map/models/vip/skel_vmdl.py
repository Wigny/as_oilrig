import re,json,sys,math
t=open(sys.argv[1],encoding='utf8').read()
t=t[t.index('_class = "Skeleton"'):]
t=t[:t.index('"PhysicsShapeList"')]
stack=[];bones={};order=[];cur=None
for line in t.splitlines():
    s=line.strip(); ind=len(line)-len(line.lstrip('\t'))
    m=re.match(r'name = "(.*)"',s)
    if m:
        while stack and stack[-1][0]>=ind: stack.pop()
        cur=m.group(1); bones[cur]={'parent':stack[-1][1] if stack else None}; order.append(cur); stack.append((ind,cur)); continue
    m=re.match(r'(origin|angles) = .(.*).$',s)
    if m and cur: bones[cur][m.group(1)]=[float(x) for x in m.group(2).split(',')]
def mat(a):
    p,y,r=[math.radians(v) for v in a]
    sp,cp,sy,cy,sr,cr=math.sin(p),math.cos(p),math.sin(y),math.cos(y),math.sin(r),math.cos(r)
    return [[cp*cy,sr*sp*cy-cr*sy,cr*sp*cy+sr*sy],[cp*sy,sr*sp*sy+cr*cy,cr*sp*sy-sr*cy],[-sp,sr*cp,cr*cp]]
def mm(a,b): return [[sum(a[i][k]*b[k][j] for k in range(3)) for j in range(3)] for i in range(3)]
for n in order:
    b=bones[n]; R=mat(b['angles']); o=b['origin']
    if b['parent']:
        P=bones[b['parent']]; b['R']=mm(P['R'],R); b['pos']=[P['pos'][i]+sum(P['R'][i][q]*o[q] for q in range(3)) for i in range(3)]
    else: b['R']=R; b['pos']=o
json.dump({'order':order,'bones':bones},open(sys.argv[2],'w'))
for n in order:
    if not n.endswith('_R') : print(n,'<',bones[n]['parent'],[round(v,2) for v in bones[n]['pos']],[round(bones[n]['R'][i][0],2) for i in range(3)])