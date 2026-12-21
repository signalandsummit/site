import bpy, math, json, sys, os
from mathutils import Vector as V, Matrix, Quaternion
PART=[None]   # current part name
def reset(w,h,samples):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'
    s.cycles.samples=samples; s.cycles.use_denoising=True; s.cycles.use_adaptive_sampling=True
    s.cycles.max_bounces=6; s.cycles.caustics_reflective=False; s.cycles.caustics_refractive=False
    s.render.film_transparent=True; s.render.resolution_x=w; s.render.resolution_y=h
    s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'
    s.view_settings.view_transform='AgX'
    try: s.view_settings.look='AgX - Medium High Contrast'
    except Exception as e: print(e)
    w_=bpy.data.worlds.new('w'); s.world=w_; w_.use_nodes=True
    nt=w_.node_tree; bg=nt.nodes['Background']
    # studio gradient environment: soft top light, dark floor, bright strips for metal
    tc=nt.nodes.new('ShaderNodeTexCoord'); sep=nt.nodes.new('ShaderNodeSeparateXYZ')
    r=nt.nodes.new('ShaderNodeValToRGB'); nt.links.new(tc.outputs['Generated'],sep.inputs[0]); 
    mr=nt.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value=-1; mr.inputs[2].default_value=1
    nt.links.new(sep.outputs[2],mr.inputs[0]); nt.links.new(mr.outputs[0],r.inputs[0]); nt.links.new(r.outputs[0],bg.inputs[0])
    e=r.color_ramp.elements; e[0].color=(.012,.02,.028,1); e[1].color=(.55,.66,.75,1)
    a=r.color_ramp.elements.new(.48); a.color=(.03,.05,.07,1); a=r.color_ramp.elements.new(.62); a.color=(.16,.22,.28,1)
    bg.inputs[1].default_value=1.0
def mat(name,col,rough=.5,metal=0,coat=0,bump=None,trans=0,sheen=0,brushed=False,spec=.5):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.08
    b.inputs['Transmission Weight'].default_value=trans; b.inputs['Sheen Weight'].default_value=sheen
    b.inputs['Specular IOR Level'].default_value=spec
    if bump:
        sc,st=bump; n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=sc; n.inputs['Detail'].default_value=3
        tc=nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['Object'],n.inputs['Vector'])
        bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=st; bp.inputs['Distance'].default_value=.0004
        nt.links.new(n.outputs['Fac'],bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal'])
    if brushed: # fine rings along object Z
        tc=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(4,4,1800)
        n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1; n.inputs['Detail'].default_value=2
        nt.links.new(tc.outputs['Object'],mp.inputs[0]); nt.links.new(mp.outputs[0],n.inputs['Vector'])
        mr=nt.nodes.new('ShaderNodeMapRange'); mr.inputs[3].default_value=rough-.05; mr.inputs[4].default_value=rough+.07
        nt.links.new(n.outputs['Fac'],mr.inputs[0]); nt.links.new(mr.outputs[0],b.inputs['Roughness'])
        bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.06; bp.inputs['Distance'].default_value=.0003
        nt.links.new(n.outputs['Fac'],bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal'])
    return m
def add(ob,m=None,smooth=True,parent=None):
    if ob.name not in bpy.context.scene.collection.objects: bpy.context.scene.collection.objects.link(ob)
    if m is not None: ob.data.materials.clear(); ob.data.materials.append(m)
    if smooth and ob.type=='MESH':
        for p in ob.data.polygons: p.use_smooth=True
    ob['part']=PART[0] or ''
    if parent: ob.parent=parent
    return ob
def meshob(name,vs,fs,m,smooth=True):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in vs],[],fs); me.validate(); me.update()
    return add(bpy.data.objects.new(name,me),m,smooth)
def bevel(ob,w,seg=3,ang=35):
    b=ob.modifiers.new('bev','BEVEL'); b.width=w; b.segments=seg; b.limit_method='ANGLE'; b.angle_limit=math.radians(ang)
    w_=ob.modifiers.new('wn','WEIGHTED_NORMAL'); w_.keep_sharp=False; return ob
def frame(axis,up=None):
    z=V(axis).normalized(); u=V(up) if up else (V((0,0,1)) if abs(z.z)<.9 else V((0,1,0)))
    x=u.cross(z).normalized(); y=z.cross(x); return Matrix((x,y,z)).transposed().to_4x4()
def place(ob,loc,axis=(0,0,1),up=None):
    ob.matrix_world=Matrix.Translation(V(loc))@frame(axis,up); return ob
def lathe(prof,m,loc=(0,0,0),axis=(0,0,1),n=96,bev=.0008,flute=None,up=None,name='lathe'):
    """prof list of (r,z). flute=(count,depth,zmin,zmax) ribs"""
    vs=[];fs=[]
    if flute: n=flute[0]*12
    for r,z in prof:
        for i in range(n):
            a=2*math.pi*i/n; rr=r
            if flute and flute[2]<=z<=flute[3]:
                c=.5+.5*math.cos(flute[0]*a); rr=r-flute[1]*(1-c**.35)
            vs.append((rr*math.cos(a),rr*math.sin(a),z))
    for j in range(len(prof)-1):
        for i in range(n):
            k=(i+1)%n; fs.append((j*n+i,j*n+k,(j+1)*n+k,(j+1)*n+i))
    if prof[0][0]>1e-6: fs.append(tuple(reversed(range(n))))
    if prof[-1][0]>1e-6: fs.append(tuple((len(prof)-1)*n+i for i in range(n)))
    ob=meshob(name,vs,fs,m); place(ob,loc,axis,up)
    if bev: bevel(ob,bev,2 if flute else 3)
    return ob
def cyl(r,p0,p1,m,bev=.0008,n=64):
    p0=V(p0);p1=V(p1); return lathe([(r,0),(r,(p1-p0).length)],m,p0,p1-p0,n,bev,name='cyl')
def hexn(r,p0,p1,m,bev=.0006):
    p0=V(p0);p1=V(p1); o=lathe([(r,0),(r,(p1-p0).length)],m,p0,p1-p0,6,bev,name='hex')
    for p in o.data.polygons:p.use_smooth=False
    return o
def box(size,loc,m,bev=.003,axis=(0,0,1),up=None,seg=4):
    x,y,z=[s/2 for s in size]
    vs=[(a,b,c) for a in(-x,x) for b in(-y,y) for c in(-z,z)]
    fs=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
    o=meshob('box',vs,fs,m); place(o,loc,axis,up); 
    if bev: bevel(o,bev,seg)
    return o
def tube(pts,r,m,name='tube',res=24,cyclic=False,flat=None):
    cu=bpy.data.curves.new(name,'CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=8; cu.resolution_u=res; cu.use_fill_caps=True
    sp=cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts)-1); sp.use_cyclic_u=cyclic
    for bp,p in zip(sp.bezier_points,pts): bp.co=V(p); bp.handle_left_type=bp.handle_right_type='AUTO'
    return add(bpy.data.objects.new(name,cu),m,False)
def crcurve(pts,n):
    out=[];P=[V(p) for p in pts];P=[2*P[0]-P[1]]+P+[2*P[-1]-P[-2]]
    for i in range(1,len(P)-2):
        for k in range(n):
            t=k/n;a,b,c,d=P[i-1:i+3]
            out.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    out.append(P[-2]); return out
def light(loc,target,size,power,col=(1,1,1),sy=None):
    l=bpy.data.lights.new('a','AREA'); l.energy=power; l.color=col; l.size=size
    if sy: l.shape='RECTANGLE'; l.size_y=sy
    o=bpy.data.objects.new('a',l); bpy.context.scene.collection.objects.link(o); o.matrix_world=Matrix.Translation(V(loc))@frame(V(loc)-V(target)); return o
def camera(loc,target,lens=85,ortho=None,shift=(0,0)):
    c=bpy.data.cameras.new('c'); c.lens=lens; c.shift_x,c.shift_y=shift; c.clip_start=.01
    if ortho: c.type='ORTHO'; c.ortho_scale=ortho
    o=bpy.data.objects.new('c',c); bpy.context.scene.collection.objects.link(o); d=V(loc)-V(target)
    z=d.normalized(); x=V((0,0,1)).cross(z).normalized(); y=z.cross(x)
    o.matrix_world=Matrix.Translation(V(loc))@Matrix((x,y,z)).transposed().to_4x4(); bpy.context.scene.camera=o; return o
def render(path):
    s=bpy.context.scene; s.render.filepath=path; bpy.ops.render.render(write_still=True)
def render_ids(path,parts):
    """flat id pass: part i -> gray (i+1)*20"""
    s=bpy.context.scene; ms=[]
    for i in range(len(parts)+1):
        m=bpy.data.materials.new('id%d'%i); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear()
        e=nt.nodes.new('ShaderNodeEmission'); g=(i)*20/255; e.inputs[0].default_value=(g,g,g,1); o=nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0],o.inputs[0]); ms.append(m)
    for o in s.objects:
        if o.type in('MESH','CURVE'):
            p=o.get('part',''); m=ms[parts.index(p)+1 if p in parts else 0]
            for i in range(max(1,len(o.data.materials))):
                if len(o.data.materials): o.data.materials[i]=m
                else:o.data.materials.append(m)
    s.cycles.samples=1; s.cycles.use_denoising=False; s.cycles.filter_width=.01; s.view_settings.view_transform='Raw'
    try:s.view_settings.look='None'
    except:pass
    s.world.node_tree.nodes['Background'].inputs[1].default_value=0
    render(path)
