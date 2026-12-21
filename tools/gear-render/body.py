from lib import *
D='/home/claude/mh/src/makehuman/data/'
def load_body():
    vs=[];groups={};g=None
    for l in open(D+'3dobjs/base.obj'):
        t=l.split()
        if not t: continue
        if t[0]=='v': vs.append([float(x) for x in t[1:4]])
        elif t[0]=='g': g=t[1]
        elif t[0]=='f': groups.setdefault(g,[]).append([int(x.split('/')[0])-1 for x in t[1:]])
    def tgt(p,w):
        for l in open(D+'targets/macrodetails/'+p):
            if l[0]=='#' or not l.strip(): continue
            a=l.split(); i=int(a[0]); 
            for k in range(3): vs[i][k]+=w*float(a[k+1])
    tgt('caucasian-male-young.target',1); tgt('universal-male-young-averagemuscle-averageweight.target',.7); tgt('universal-male-young-maxmuscle-averageweight.target',.3)
    tgt('proportions/male-young-averagemuscle-averageweight-idealproportions.target',.6)
    P=[V((x,-z,y))*.1 for x,y,z in vs]
    lo=min(P[i].z for f in groups['body'] for i in f)
    P=[p-V((0,0,lo)) for p in P]
    return P,groups
def armature(P):
    s=json.load(open(D+'rigs/default.mhskel')); W=json.load(open(D+'rigs/default_weights.mhw'))['weights']
    J={k:sum((P[i] for i in v),V((0,0,0)))/len(v) for k,v in s['joints'].items()}
    ar=bpy.data.armatures.new('rig'); ob=bpy.data.objects.new('rig',ar); bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.objects.active=ob; bpy.ops.object.mode_set(mode='EDIT')
    for n,b in s['bones'].items():
        e=ar.edit_bones.new(n); e.head=J[b['head']]; e.tail=J[b['tail']]
        if (e.tail-e.head).length<1e-4: e.tail=e.head+V((0,0,.01))
    for n,b in s['bones'].items():
        if b['parent']: ar.edit_bones[n].parent=ar.edit_bones[b['parent']]
    bpy.ops.object.mode_set(mode='OBJECT')
    return ob,J,W
def sub(name,P,faces,W,rig,m,keep=None):
    used=sorted({i for f in faces for i in f}); mp={i:k for k,i in enumerate(used)}
    ob=meshob(name,[P[i] for i in used],[[mp[i] for i in f] for f in faces],m)
    for n,ws in W.items():
        l=[(mp[i],w) for i,w in ws if i in mp]
        if l:
            vg=ob.vertex_groups.new(name=n)
            for i,w in l: vg.add([i],w,'REPLACE')
    a=ob.modifiers.new('arm','ARMATURE'); a.object=rig; a.use_deform_preserve_volume=True
    return ob
def rot(rig,bone,axis,deg):
    """rotate pose bone about a world axis through its head, children follow"""
    bpy.context.view_layer.update()
    pb=rig.pose.bones[bone]; h=pb.head.copy()
    pb.matrix=Matrix.Translation(h)@Matrix.Rotation(math.radians(deg),4,V(axis))@Matrix.Translation(-h)@pb.matrix
    bpy.context.view_layer.update()
