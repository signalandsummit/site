import sys
Q=QQ=sys.argv[1] if len(sys.argv)>1 else 'lo'
src=open('/home/claude/render/diver.py').read()
i=src.index("for o in bpy.context.scene.objects:\n    if o.get('part')=='weights'")   # build diver only, stop before its lights and camera
sys.argv=['x','lo']; exec(src[:i])
Q=QQ
import random; random.seed(4)
import numpy as np
S=bpy.context.scene
W,H=1600,1000; sc={'lo':.5,'hi':1}[Q]
S.render.resolution_x=int(W*sc);S.render.resolution_y=int(H*sc);S.cycles.samples={'lo':40,'hi':220}[Q]
S.view_settings.view_transform='Standard'; S.view_settings.look='None'
# neutral white light only, so the page can tint it
nt=S.world.node_tree
for n in nt.nodes:
    if n.type=='VALTORGB':
        for e in n.color_ramp.elements: v=.3*e.color[0]+.59*e.color[1]+.11*e.color[2]; e.color=(v,v,v,1)
nt.nodes['Background'].inputs[1].default_value=.42
bpy.context.view_layer.update()
new=[o for o in S.objects if o.parent is None and o.name!='root' and o.type in('MESH','CURVE','FONT','ARMATURE')]
D=Matrix.Translation(V((1.02,1.75,.98)))@Matrix.Rotation(math.radians(-62),4,'Z')@Matrix.Rotation(math.radians(66),4,'X')@Matrix.Rotation(math.radians(-12),4,'Y')@Matrix.Scale(.86,4)@Matrix.Translation(V((0,0,-1.05)))
for o in new: o.matrix_world=D@o.matrix_world
PART[0]='reef'
C={'red':(.519,.004,.016),'orange':(.93,.105,.006),'yellow':(.95,.60,.012),'green':(.02,.36,.045),'blue':(.012,.055,.55),'violet':(.13,.006,.36)}
def mm_(n,c,r=.6,b=None): return mat(n,c,r,0,bump=b)
MC={k:mm_('c_'+k,v,.62,(300,.5)) for k,v in C.items()}
def noise(x,y,s,seed=0):
    from mathutils import noise as N
    return N.fractal(V((x*s+seed,y*s-seed*.7,seed*.31)),1,2.1,5)
# sand
n=260; xs=np.linspace(-7,8,n); ys=np.linspace(-1.6,13,n)
vs=[]
for y in ys:
    for x in xs:
        rip=.011*math.sin((y*1.0+.25*noise(x,y,.8,2)+x*.18)*2*math.pi/.17)*(1/(1+max(0,y)*.25))
        vs.append((x,y,.10*noise(x,y,.35,5)+rip+.02*max(0,y-2)))
fs=[(j*n+i,j*n+i+1,(j+1)*n+i+1,(j+1)*n+i) for j in range(n-1) for i in range(n-1)]
sand=mat('sand',(.56,.47,.34),.9,bump=(900,.8)); g_=meshob('sand',vs,fs,sand)
def rough(m,sc,dist,dark):
    nt_=m.node_tree; b=nt_.nodes['Principled BSDF']; bp=[n for n in nt_.nodes if n.type=='BUMP'][0]; nz=[n for n in nt_.nodes if n.type=='TEX_NOISE'][0]
    bp.inputs['Distance'].default_value=dist; bp.inputs['Strength'].default_value=1; nz.inputs['Scale'].default_value=sc; nz.inputs['Detail'].default_value=8; nz.inputs['Roughness'].default_value=.65
    n2=nt_.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=sc*.18; n2.inputs['Detail'].default_value=6; r=nt_.nodes.new('ShaderNodeValToRGB'); c=b.inputs['Base Color'].default_value
    r.color_ramp.elements[0].position=.32; r.color_ramp.elements[1].position=.68; r.color_ramp.elements[0].color=(c[0]*dark,c[1]*dark,c[2]*dark,1); r.color_ramp.elements[1].color=(c[0]*1.15,c[1]*1.15,c[2]*1.15,1)
    tc=nt_.nodes.new('ShaderNodeTexCoord'); nt_.links.new(tc.outputs['Object'],n2.inputs['Vector']); nt_.links.new(n2.outputs['Fac'],r.inputs[0]); nt_.links.new(r.outputs[0],b.inputs['Base Color'])
rough(sand,60,.004,.82)
bv=BVHTree.FromObject(g_,bpy.context.evaluated_depsgraph_get())
def gz(x,y): 
    h=bv.ray_cast(V((x,y,5)),V((0,0,-1)),10); return h[0].z if h[0] else 0
rockm=mat('rock',(.30,.27,.23),.92,bump=(140,1.0)); rock2=mat('rock2',(.22,.23,.20),.92,bump=(140,1.0)); rough(rockm,7,.05,.45); rough(rock2,7,.05,.45)
def rock(x,y,sx,sy,sz,seed,m=rockm,sink=.35):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=6,radius=1); o=bpy.context.object
    for v_ in o.data.vertices:
        p=v_.co.copy(); from mathutils import noise as N
        f=1+.42*N.fractal(p*1.1+V((seed,seed*2,0)),1,2.0,5)+.10*N.cell(p*2.2+V((seed,0,0)))
        v_.co=V((p.x*sx,p.y*sy,p.z*sz))*f
    o.location=(x,y,gz(x,y)+sz*(1-sink)-.0); o.name='rock'; o['part']='reef'; o.data.materials.append(m)
    for p in o.data.polygons:p.use_smooth=True
    return o
R1=rock(-.62,1.05,.46,.34,.27,1); R2=rock(.42,.95,.30,.24,.17,7,rock2); R3=rock(-2.1,3.1,1.0,.8,.75,3,rock2); R4=rock(3.4,4.8,1.5,1.0,.9,11); R5=rock(.5,6.8,1.8,1.0,.8,17,rock2); rock(-4.6,6.4,1.7,1.2,1.4,23)
bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get()
def top(o,x,y,dx=0,dy=0):
    im=o.matrix_world.inverted(); b=BVHTree.FromObject(o,dg); h=b.ray_cast(im@V((x,y,4)),(im.to_3x3()@V((0,0,-1))).normalized(),10)
    return (o.matrix_world@h[0],h[1]) if h[0] else (V((x,y,gz(x,y))),V((0,0,1)))
# branching coral
def coral(base,m,h,seed,spread=.55,r0=.013,lev=5,flat=.35):
    rnd=random.Random(seed); 
    def br(p,d,l,r,k):
        q=p+d*l; mid=(p+q)/2+V((rnd.uniform(-1,1),rnd.uniform(-1,1)*flat,rnd.uniform(-.4,.4)))*l*.10
        cu=tube([p,mid,q],r,m); b=cu.data.splines[0].bezier_points; b[0].radius=1.12;b[1].radius=1;b[2].radius=.86; cu.data.bevel_resolution=3; cu.data.resolution_u=5
        if k==0: 
            o=lathe([(r*.86,0),(r*.80,r*.5),(r*.45,r*.95),(.0001,r*1.05)],m,q,d,14,0); return
        for s in((-1,1) if rnd.random()<.8 else (-1,0,1)):
            a=s*spread*rnd.uniform(.6,1.1); ax=V((0,1,0))
            nd=(Matrix.Rotation(a,3,ax)@d); nd=(nd+V((0,rnd.uniform(-1,1)*flat,.16))).normalized(); br(q,nd,l*rnd.uniform(.70,.88),r*.80,k-1)
    for s in(-1,0,1): br(base+V((s*.012,0,-.02)),V((s*.42,rnd.uniform(-.2,.2)*flat,1)).normalized(),h*.27,r0,lev-1)
p,_=top(R1,-.86,.98); coral(p,MC['red'],.40,3,r0=.012)
p,_=top(R2,.58,.95); coral(p,MC['violet'],.24,8,r0=.010,lev=4,flat=.7)
p,_=top(R3,-1.95,2.8); coral(p,MC['orange'],.8,5,r0=.026)
# orange tube sponges
def spg_tube(p,h,r,m,tilt):
    d=(V((0,0,1))+V(tilt)).normalized(); o=lathe([(r*.62,-.03),(r*.80,h*.15),(r*.95,h*.55),(r,h*.9),(r*.98,h),(r*.86,h*1.015),(r*.70,h*.99),(r*.64,h*.8),(r*.5,h*.35),(.0001,h*.3)],m,p,d,40,0)
    t=bpy.data.textures.new('t','CLOUDS'); t.noise_scale=.03; k=o.modifiers.new('d','DISPLACE'); k.texture=t; k.strength=.010; return o
for x,y,h,r,t in((-.40,1.00,.21,.036,(-.10,-.05,0)),(-.32,.96,.15,.031,(.16,-.12,0)),(-.45,.90,.12,.028,(-.25,-.22,0)),(-.35,1.08,.25,.036,(.07,.1,0))):
    p,_=top(R1,x,y); spg_tube(p,h,r,MC['orange'],t)
# yellow brain coral + star
def brain(p,r,m):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=160,ring_count=80,radius=1); o=bpy.context.object; from mathutils import noise as N
    for v_ in o.data.vertices:
        q=v_.co.copy(); w=N.fractal(q*1.6,1,2,3); f=1+.045*abs(math.sin(9*(N.noise(q*2.1)+.35*w)*2))**.6
        v_.co=V((q.x*r*f,q.y*r*f,q.z*r*.78*f))
    o.location=p; o['part']='reef'; o.data.materials.append(m); 
    for f in o.data.polygons:f.use_smooth=True
p,_=top(R2,.33,.86); brain(p+V((0,0,.015)),.095,MC['yellow'])
brain(V((-1.12,.62,gz(-1.12,.62)+.02)),.085,MC['green'])
def star(p,R,m,rot0,nrm=(0,0,1)):
    vs=[];fs=[];N_=100;K_=9
    for j in range(K_+1):
        t=j/K_
        for i in range(N_):
            a=2*math.pi*i/N_; c=abs(((a*5/(2*math.pi))%1)-.5)*2; rr=R*(.30+.70*c**2.3); w=t
            vs.append((rr*w*math.cos(a+rot0),rr*w*math.sin(a+rot0),R*.20*(1-w**1.7)*(1-.35*w)+.002))
    for j in range(K_):
        for i in range(N_): k=(i+1)%N_; fs.append((j*N_+i,(j+1)*N_+i,(j+1)*N_+k,j*N_+k))
    o=meshob('star',vs,fs,m); place(o,p,nrm); return o
star(V((.02,.34,gz(.02,.34)+.004)),.105,MC['red'],.4)
# seagrass
grass=mm_('grass',(.035,.27,.05),.55)
for cx_,cy_,k in((-1.45,1.15,46),(1.05,.75,34),(1.35,1.5,40),(-.05,1.6,26)):
    for _ in range(k):
        x=cx_+random.gauss(0,.12);y=cy_+random.gauss(0,.10);z=gz(x,y);h=random.uniform(.12,.30);b=random.uniform(-.10,.02);a=random.uniform(0,3.1)
        vs=[];fs=[]
        for s in range(8):
            t=s/7; c_=V((x+b*t*t+.015*math.sin(t*4+a),y+.03*t*t*math.cos(a),z-.01+h*t)); w=.0045*(1-t**3*.8); dx=V((math.cos(a),math.sin(a),0))*w; vs+= [c_-dx,c_+dx]
        for s in range(7): fs.append((2*s,2*s+1,2*s+3,2*s+2))
        meshob('g',vs,fs,grass)
# colour slate standing in the sand
before=snapshot()
white=mat('white',(.86,.86,.86),.55); B((470,14,250),(0,0,125),white,9)
for k,(n_,c_) in enumerate(C.items()): B((64,4,150),(-182+k*72.8,-8,142),mat('sl_'+n_,c_,.6),2)
for k,v_ in enumerate((.02,.10,.32,.62)): B((102,4,34),(-164.5+k*109.7,-8,36),mat('sg%d'%k,(v_,)*3,.6),2)
xf(before,Matrix.Translation(V((.66,.36,gz(.66,.36)+.004)))@Matrix.Rotation(math.radians(9),4,'Z')@Matrix.Rotation(math.radians(-11),4,'X'))
# light: soft sun from above
light((-1.5,-1.5,6),(0,1.6,0),1.6,430); light((3,6,7),(0,3,0),4,210); light((0,-3.2,1.8),(0,1,.4),2.6,14)
for l in bpy.data.lights: l.color=(1,1,1)
camera((.05,-1.35,.62),(.10,1.6,.50),27)
if Q=='lo' or 1: render('/home/claude/light/reef_%s.png'%Q)
# distance pass: grey = distance / 10 m
md=bpy.data.materials.new('dist'); md.use_nodes=True; t=md.node_tree; t.nodes.clear(); cdn=t.nodes.new('ShaderNodeCameraData'); mu=t.nodes.new('ShaderNodeMath'); mu.operation='DIVIDE'; mu.inputs[1].default_value=10; e=t.nodes.new('ShaderNodeEmission'); o_=t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(cdn.outputs['View Distance'],mu.inputs[0]); t.links.new(mu.outputs[0],e.inputs[0]); t.links.new(e.outputs[0],o_.inputs[0])
S.view_layers[0].material_override=md; S.cycles.samples=16; S.cycles.use_denoising=False; S.view_settings.view_transform='Raw'; nt.nodes['Background'].inputs[1].default_value=0
render('/home/claude/light/dist_%s.png'%Q)
