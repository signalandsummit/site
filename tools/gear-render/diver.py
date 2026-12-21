from parts import *
from body import *
Q=sys.argv[1] if len(sys.argv)>1 else 'lo'
W,Ht=(1200,1820); sc={'lo':.5,'hi':1}[Q]; reset(int(W*sc),int(Ht*sc),{'lo':40,'hi':200}[Q])
M=mats()
suit=mat('suit',(.030,.038,.046),.62,0,bump=(1500,.25),sheen=.25)
panel=mat('panel',(.02,.10,.17),.6,0,bump=(1500,.25),sheen=.25)
skin=mat('skin',(.55,.33,.23),.5); fabric=mat('fabric',(.022,.085,.20),.7,bump=(2500,.5),sheen=.3)
web=mat('web',(.012,.013,.015),.7,bump=(3000,.6)); lead=mat('lead',(.20,.21,.22),.5,.6)
finm=mat('fin',(.0,.20,.26),.38,coat=.15); orange=mat('orange',(.85,.18,.01),.35); lens=mat('lens',(.03,.10,.14),.06,0,coat=1)
P,G=load_body(); 
# smooth hood: head verts pushed out; ears flattened by voxel remesh
rigm=None
rig,J,Wt=armature(P)
def pose():
    X=(1,0,0);Y=(0,1,0);Z=(0,0,1)
    for s,k in(('L',1),('R',-1)):
        # arms in toward the body, elbows bent, forearms forward
        rot(rig,'upperarm01.'+s,Y,k*(28 if s=='L' else 26)); rot(rig,'upperarm01.'+s,X,-33 if s=='L' else -30)
        rot(rig,'lowerarm01.'+s,X,-24 if s=='L' else -26); rot(rig,'wrist.'+s,X,6); rot(rig,'lowerarm01.'+s,Z,-k*(34 if s=='L' else 26))
        rot(rig,'upperleg01.'+s,Y,k*3)
    rot(rig,'upperleg01.L',X,-14); rot(rig,'lowerleg01.L',X,76); rot(rig,'foot.L',X,52)
    rot(rig,'upperleg01.R',X,-46); rot(rig,'lowerleg01.R',X,88); rot(rig,'foot.R',X,50)
pose()
for s_ in 'LR':
    for f in range(2,6):
        for j in range(1,4):
            b=rig.pose.bones.get('finger%d-%d.%s'%(f,j,s_))
            if b: b.rotation_mode='XYZ'; b.rotation_euler=(math.radians(16+3*f),0,0)
JP=lambda b,t=False:(rig.matrix_world@(rig.pose.bones[b].tail if t else rig.pose.bones[b].head)).copy()
PART[0]='suit'
tights=sub('tights',P,G['helper-tights'],Wt,rig,suit); d=tights.modifiers.new('sd','SUBSURF'); d.levels=d.render_levels=2
d=tights.modifiers.new('d','DISPLACE'); d.strength=.004; d.mid_level=0
def bake(o,name,m,keep=None,fmat=None):
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); e=o.evaluated_get(dg); me=e.to_mesh(); mw=o.matrix_world
    vs=[mw@v.co for v in me.vertices]; fs=[tuple(p.vertices) for p in me.polygons]; e.to_mesh_clear()
    if keep: fs=[f for f in fs if keep(sum((vs[i] for i in f),V((0,0,0)))/len(f))]
    u=sorted({i for f in fs for i in f}); mp={i:k for k,i in enumerate(u)}
    return meshob(name,[vs[i] for i in u],[[mp[i] for i in f] for f in fs],m)
def drop(o): bpy.data.objects.remove(o)
eye=J['l-eye'] if 'l-eye' in J else (P[[i for f in G['joint-l-eye'] for i in f][0]])
zneck=J['neck01____head'].z
whole=sub('w',P,G['body'],Wt,rig,suit)
hm=whole.modifiers.new('r','REMESH'); hm.mode='VOXEL'; hm.voxel_size=.005; hm.use_smooth_shade=True
hm=whole.modifiers.new('s','SMOOTH'); hm.iterations=16; hm.factor=.5
hm=whole.modifiers.new('d','DISPLACE'); hm.strength=.0085; hm.mid_level=0
def isface(c): # oval opening in the hood
    return c.y<-.045 and ((c.x/.062)**2+((c.z-(eye.z-.028))/.082)**2)<1
hood=bake(whole,'hood',suit,lambda c:c.z>zneck-.03 and abs(c.x)<.13 and not isface(c)); drop(whole)

import bmesh
bm=bmesh.new(); bm.from_mesh(hood.data)
for q_ in bm.verts:
    if q_.is_boundary and q_.co.z>zneck+.01:
        k_=math.sqrt((q_.co.x/.062)**2+((q_.co.z-(eye.z-.028))/.082)**2)
        q_.co.x/=k_; q_.co.z=(eye.z-.028)+(q_.co.z-(eye.z-.028))/k_
bm.to_mesh(hood.data); bm.free()
hm=hood.modifiers.new('s','SMOOTH'); hm.iterations=7; hm=hood.modifiers.new('so','SOLIDIFY'); hm.thickness=.004; hm.offset=-1
PART[0]='suit'; face=sub('face',P,[f for f in G['body'] if all(P[i].z>zneck+.03 and P[i].y<-.03 and abs(P[i].x)<.075 for i in f)],Wt,rig,skin); hm=face.modifiers.new('sd','SUBSURF'); hm.levels=hm.render_levels=2
wr={k_:(J['wrist.L____head' if k_>0 else 'wrist.R____head'],(J['wrist.L____head' if k_>0 else 'wrist.R____head']-J['lowerarm01.L____head' if k_>0 else 'lowerarm01.R____head']).normalized()) for k_ in(1,-1)}
ishand=lambda p:abs(p.x)>.33 and (p-wr[1 if p.x>0 else -1][0]).dot(wr[1 if p.x>0 else -1][1])>-.045
hands=sub('hands',P,[f for f in G['body'] if all(ishand(P[i]) for i in f)],Wt,rig,M['rubber']); d=hands.modifiers.new('sd','SUBSURF'); d.levels=d.render_levels=2
d=hands.modifiers.new('d','DISPLACE'); d.strength=.003; d.mid_level=0
exec(open('gear.py').read())
root=bpy.data.objects.new('root',None); bpy.context.scene.collection.objects.link(root)
bpy.context.view_layer.update()
TL=Matrix.Translation(V((0,0,1)))@Matrix.Rotation(math.radians(9),4,'X')@Matrix.Translation(V((0,0,-1)))
for o in list(bpy.context.scene.objects):
    if o.parent is None and o.name!='root' and o.type in('MESH','CURVE','FONT','ARMATURE'): 
        o.matrix_world=TL@o.matrix_world
for o in bpy.context.scene.objects:
    if o.get('part')=='weights': o.visible_glossy=False
az=math.radians(-33);el=math.radians(5)
cd=V((math.cos(az)*math.cos(el),math.sin(az)*math.cos(el),math.sin(el))); r=V((0,0,1)).cross(cd).normalized(); u=cd.cross(r)
c=V((0,.13,.88))-V((.545,.839,0))*.045
light(c+r*-1.6+u*1.8+cd*2.2,c,1.4,95,(1,.97,.93)); light(c+r*2.2+u*.6+cd*1.2,c,1.0,40,(.8,.9,1),2.4)
light(c+r*-2.0+u*.4-cd*1.4,c,.8,110,(.5,.76,1),2.4); light(c+r*1.6+u*1.4-cd*2,c,1.0,130,(.55,.8,1),2.0); light(c+cd*4-u*.6,c,2,30)
camera(c+cd*7,c,36*7/2.16 if 0 else 36*7/2.17); bpy.context.scene.camera.data.sensor_fit='VERTICAL'; bpy.context.scene.camera.data.sensor_height=36
if len(sys.argv)>2:
    b=[float(x) for x in sys.argv[2].split(',')]; R=bpy.context.scene.render; R.use_border=True; R.use_crop_to_border=True; R.border_min_x,R.border_max_x,R.border_min_y,R.border_max_y=b; R.resolution_percentage=200
    render('/home/claude/render/crop.png'); sys.exit()
render('/home/claude/render/div_%s.png'%Q)
if Q=='hi': render_ids('/home/claude/render/div_ids.png',['mask','snorkel','suit','bcd','tank','regulator','weights','gauges','fins'])
