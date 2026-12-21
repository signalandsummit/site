from lib import *
K=.001
def mats():
    M={}
    M['chrome']=mat('chrome',(.78,.80,.82),.13,1)
    M['satin']=mat('satin',(.62,.64,.66),.30,1)
    M['dark']=mat('dark',(.10,.11,.12),.35,1)
    M['alu']=mat('alu',(.66,.68,.70),.34,1,brushed=True)
    M['rubber']=mat('rubber',(.018,.019,.021),.48,0,bump=(900,.15))
    M['gloss']=mat('gloss',(.012,.013,.015),.22,0,coat=.5)
    M['void']=mat('void',(.002,.002,.002),.9)
    M['hose']=mat('hose',(.016,.017,.019),.42)
    M['yellow']=mat('yellow',(.90,.56,.005),.30,0,coat=.4)
    M['yhose']=mat('yhose',(.88,.55,.01),.42)
    M['grey']=mat('grey',(.22,.24,.26),.4)
    M['dial']=mat('dial',(.90,.90,.86),.5)
    M['ink']=mat('ink',(.01,.01,.01),.5); M['red']=mat('red',(.75,.03,.02),.4)
    M['glass']=mat('glass',(1,1,1),.02,0,trans=1)
    return M
v=lambda *a:V(a)*K
def L(prof,m,loc=(0,0,0),axis=(0,0,1),bev=.6,flute=None,n=96,up=None):
    return lathe([(r*K,z*K) for r,z in prof],m,V(loc)*K,axis,n,bev*K,(flute[0],flute[1]*K,flute[2]*K,flute[3]*K) if flute else None,up)
def C(r,a,b,m,bev=.6,n=64): return cyl(r*K,V(a)*K,V(b)*K,m,bev*K,n)
def H(r,a,b,m,bev=.7): return hexn(r*K,V(a)*K,V(b)*K,m,bev*K)
def B(s,loc,m,bev=2,axis=(0,0,1),up=None): return box([i*K for i in s],V(loc)*K,m,bev*K,axis,up)
def snapshot(): return set(o.name for o in bpy.context.scene.objects)
def xf(before,M):
    bpy.context.view_layer.update()
    for o in bpy.context.scene.objects:
        if o.name not in before: o.matrix_world=M@o.matrix_world
def ring2d(outer,inner,h,m,bev,z0):
    """extruded closed ring; outer/inner same count lists (x,y)"""
    n=len(outer); vs=[(x*K,y*K,z*K) for z in(z0,z0+h) for loop in(outer,inner) for x,y in loop]; fs=[]
    o0,i0,o1,i1=0,n,2*n,3*n
    for a in range(n):
        b=(a+1)%n; fs+=[(o0+a,o0+b,o1+b,o1+a),(i0+b,i0+a,i1+a,i1+b),(o1+a,o1+b,i1+b,i1+a),(o0+b,o0+a,i0+a,i0+b)]
    return bevel(meshob('ring',vs,fs,m),bev*K,3,40)
def roundpoly(pts,rad,n=8):
    out=[]
    for i,(p,r) in enumerate(zip(pts,rad)):
        p=V((*p,0));a=V((*pts[i-1],0));b=V((*pts[(i+1)%len(pts)],0)); p0=p+(a-p).normalized()*r;p1=p+(b-p).normalized()*r
        for k in range(n):
            t=k/(n-1); q=(1-t)**2*p0+2*t*(1-t)*p+t*t*p1; out.append((q.x,q.y))
    return out
def loft(secs,m,n=40,sq=2.6,name='loft'):
    """secs: (center, axisU, axisV, ru, rv) superellipse sections (mm)"""
    vs=[];fs=[]
    for c,u,w,ru,rv in secs:
        c=V(c);u=V(u).normalized();w=V(w).normalized()
        for i in range(n):
            a=2*math.pi*i/n;ca,sa=math.cos(a),math.sin(a)
            vs.append((c+u*ru*math.copysign(abs(ca)**(2/sq),ca)+w*rv*math.copysign(abs(sa)**(2/sq),sa))*K)
    for j in range(len(secs)-1):
        for i in range(n):
            k=(i+1)%n; fs.append((j*n+i,j*n+k,(j+1)*n+k,(j+1)*n+i))
    fs.append(tuple(reversed(range(n)))); fs.append(tuple((len(secs)-1)*n+i for i in range(n)))
    return bevel(meshob(name,vs,fs,m),.8*K,3,50)
def hose(p,dp,q,dq,r,m,M,tens=.5,boot=True,bm=None,mids=None,fit=True):
    """hose from p leaving along dp to q arriving from direction dq (dq points out of q)"""
    p=V(p);q=V(q);dp=V(dp).normalized();dq=V(dq).normalized()
    if fit:
        for a,d in((p,dp),(q,dq)):
            H(r*1.45,a,a+d*8,M['chrome']); C(r*1.12,a+d*8,a+d*15,M['chrome'])
            L([(r*1.22,0),(r*1.32,1.5),(r*1.32,10),(r*1.18,14),(r*1.05,17)],M['chrome'],a+d*13,d)
            if boot: L([(r*1.5,0),(r*1.55,2),(r*1.42,9),(r*1.12,20)],bm or M['rubber'],a+d*22,d)
        p0=p+dp*42;q0=q+dq*42
    else: p0,q0=p,q
    cu=bpy.data.curves.new('hose','CURVE'); cu.dimensions='3D'; cu.bevel_depth=r*K; cu.bevel_resolution=8; cu.resolution_u=48; cu.use_fill_caps=True
    sp=cu.splines.new('BEZIER'); pts=([p+dp*20] if fit else [])+[p0]+[V(x) for x in (mids or [])]+[q0]+([q+dq*20] if fit else []); sp.bezier_points.add(len(pts)-1); d=(q0-p0).length*tens
    for b,c in zip(sp.bezier_points,pts): b.co=c*K; b.handle_left_type=b.handle_right_type='AUTO'
    n0=1 if fit else 0; a=sp.bezier_points[n0]; a.handle_right_type=a.handle_left_type='FREE'; a.handle_right=(p0+dp*d)*K; a.handle_left=(p0-dp*7)*K
    a=sp.bezier_points[-1-n0]; a.handle_right_type=a.handle_left_type='FREE'; a.handle_left=(q0+dq*d)*K; a.handle_right=(q0-dq*7)*K
    return add(bpy.data.objects.new('hose',cu),m,False)
def second_stage(M,cover,accent,knob):
    """local: front=+Z, up=+Y, hose side=-X. mm. hose attaches at (-66,5,-14) dir -X"""
    b=M['rubber'];g=M['gloss']
    L([(22,-34),(29,-32),(35,-22),(37.5,-10),(38,0)],b,bev=1.5)
    L([(40,-3),(41,-1),(41,5),(39,9),(35,11),(33.5,10.5),(33,7),(33,-2)],cover,bev=.8)          # retaining ring
    L([(33,-1),(33,3.5),(18,5.5),(18,-1)],M['void'],bev=0)                                       # recessed vent floor
    for i in range(16):                                                                           # radial ribs over vents
        a=2*math.pi*(i+.5)/16; c,s=math.cos(a),math.sin(a)
        B((17,5.2,7),(25.5*c,25.5*s,7.2),cover,1.4,(0,0,1),(-s,c,0)) if False else rib(a,cover)
    L([(20.5,2),(20.5,9.5),(19.5,11.5),(17,12.2),(16,11.2)],cover,bev=.7)
    L([(16,8),(16,12.2),(14.5,14),(10,15.3),(5,15.9),(.01,16)],accent,bev=0)                     # purge button
    C(12.5,(-46,5,-14),(46,5,-14),b,1.5)
    for x in(-40,): L([(14.5,0),(14.5,8)],b,(x,5,-14),(-1,0,0),1.2)
    H(11,(-52,5,-14),(-46,5,-14),M['chrome']); C(8.5,(-60,5,-14),(-52,5,-14),M['chrome']); H(10,(-66,5,-14),(-58,5,-14),M['chrome'])
    L([(13.4,0),(14.2,1.5),(14.2,15),(12.5,18),(.01,18.4)],knob,(44,5,-14),(1,0,0),.5,(9,1.8,1,16))  # adjustment knob
    # exhaust tee
    S=[]
    for t in range(-8,9):
        x=t*6.3; k=abs(t)/8; S.append(((x,-34-13*k**1.8,-15-3*k),(-.45*k*(1 if t>0 else -1),1,0),(0,0,1),17-4.5*k+(1.2 if abs(t)==8 else 0),17+1*k))
    loft(S,b)
    B((52,18,30),(0,-25,-16),b,7)
    # mouthpiece
    loft([((0,8,-28),(1,0,0),(0,1,0),20,12),((0,12,-42),(1,0,0),(0,1,0),18,10.5),((0,15,-54),(1,0,0),(0,1,0),18,10),((0,16,-58),(1,0,0),(0,1,0),26,14),((0,17,-63),(1,0,0),(0,1,0),27,15)],b)
    for s in(-1,1): B((9,7,14),(s*17,18,-70),b,2.5)
def rib(a,m):
    c,s=math.cos(a),math.sin(a); o=box((17*K,4.3*K,6*K),(0,0,0),m,1.3*K)
    o.matrix_world=Matrix.Translation(V((25.8*c,25.8*s,7))*K)@Matrix.Rotation(a,4,'Z'); return o
def text(s,size,loc,m,rotz=0,align='CENTER'):
    c=bpy.data.curves.new('t','FONT'); c.body=s; c.size=size*K; c.align_x=align; c.align_y='CENTER'; c.extrude=.1*K
    o=add(bpy.data.objects.new('t',c),m,False); o.matrix_world=Matrix.Translation(V(loc)*K)@Matrix.Rotation(rotz,4,'Z'); return o
def spg(M,numbers=True):
    """front=+Z; stem along +Y; hose attaches (0,44,-9) dir +Y"""
    L([(24,-22),(30,-20),(33,-14),(33.5,0),(33,5),(30,7),(27.5,6.5),(27.3,3),(27.3,-1)],M['rubber'],bev=1.2)
    L([(27.2,0),(27.2,2),(.01,2)],M['dial'],bev=0)
    a0=math.radians(225);sw=math.radians(270); mx=4000
    for i in range(0,41):
        a=a0-sw*i/40; big=i%10==0; ln=5 if big else (3.4 if i%5==0 else 2.2); r=25.6-ln/2
        o=box((ln*K,(.9 if big else .45)*K,.3*K),(0,0,0),M['ink'],0); o.matrix_world=Matrix.Translation(V((r*math.cos(a),r*math.sin(a),2.15))*K)@Matrix.Rotation(a,4,'Z')
        if i<=5:
            o=box((1.8*K,3.2*K,.25*K),(0,0,0),M['red'],0); o.matrix_world=Matrix.Translation(V((19.4*math.cos(a),19.4*math.sin(a),2.1))*K)@Matrix.Rotation(a,4,'Z')
        if big and numbers: text(str(i//10*1000) if i else '0',4.6,(15.2*math.cos(a),15.6*math.sin(a),2.2),M['ink'])
    if numbers: text('PSI',4.4,(0,-13.5,2.2),M['ink'])
    a=a0-sw*.76; o=box((21*K,1.3*K,.5*K),(0,0,0),M['red'],0); o.matrix_world=Matrix.Translation(V((8*math.cos(a),8*math.sin(a),3.4))*K)@Matrix.Rotation(a,4,'Z')
    L([(3,2.5),(3,4.2),(.01,4.6)],M['ink'],bev=0)
    B((20,18,18),(0,33,-9),M['rubber'],5); C(7,(0,38,-9),(0,47,-9),M['chrome'])
def valve(M):
    """outlet centre at origin facing +X, handwheel -Y at z=-36, neck seat at z=-66"""
    ch=M['chrome']
    L([(21,-66),(22,-65),(22,-59),(20,-57.5),(15,-56),(13.5,-53),(13.5,-24),(15.5,-19),(15.5,12),(13.5,17),(8,19.5),(.01,20)],ch,bev=.5)
    L([(14,0),(14,3),(12.5,4)],ch,(13,0,0),(1,0,0)); L([(15,-3),(15,14),(14,15)],ch,(0,0,0),(1,0,0))
    L([(10,0),(10,6),(9,7)],ch,(-20,0,0),(1,0,0))
    L([(11.5,0),(11.5,14),(10,16)],ch,(0,-8,-36),(0,-1,0)); H(12,(0,-23,-36),(0,-31,-36),ch); C(5,(0,-31,-36),(0,-40,-36),ch)
    L([(15,0),(18.5,2),(19.5,6),(19.5,33),(18,38),(14,40.5),(.01,41)],M['rubber'],(0,-36,-36),(0,-1,0),.5,(10,2.6,3,36))
    L([(9,0),(9,.8),(.01,1)],M['grey'],(0,-76.6,-36),(0,-1,0))
    L([(9,0),(9,8)],ch,(10,0,-38),(1,0,0)); H(8,(17,0,-38),(23,0,-38),M['satin'])
def cylinder(M,length=600,z=-66,boot=False):
    R=92; p=[(27,z),(28.5,z-1.5),(29,z-10),(31,z-16),(37,z-22)]
    for i in range(1,17):
        a=math.pi/2*i/16; p.append((37+(R-37)*math.sin(a)**1.0,z-22-62*(1-math.cos(a))))
    p+=[(R,z-length+14),(R-3,z-length+4),(R-12,z-length),(.01,z-length)]
    return L(p,M['alu'],bev=0,n=160)
def first_stage(M):
    """yoke clamps around valve; body axis Z at x=58"""
    ch=M['chrome'];X=58
    out=roundpoly([(27,-25),(27,25),(-24,25),(-46,13),(-46,-13),(-24,-25)],[5,5,9,7,7,9]); inn=roundpoly([(20,-17.5),(20,17.5),(-21,17.5),(-37,9),(-37,-9),(-21,-17.5)],[3,3,7,4,4,7])
    ring2d(out,inn,17,M['satin'],1.6,-8.5)
    C(6,(-62,0,0),(-22,0,0),ch,.5)
    for i in range(9): L([(6.0,0),(6.7,.8),(6.0,1.6)],ch,(-37+i*1.9,0,0),(1,0,0),0)
    L([(9,0),(9,4),(10,5)],ch,(-52,0,0),(1,0,0))
    L([(13,0),(17,2),(18,6),(20.5,30),(19,37),(14,40),(.01,40.6)],M['rubber'],(-50,0,0),(-1,0,0),.5,(10,2.8,3,35))
    L([(9.5,0),(9.5,1),(.01,1.2)],M['grey'],(-90.4,0,0),(-1,0,0))
    H(15,(26,0,0),(33,0,0),ch); L([(17,0),(18.5,1.2),(18.5,5),(17,6.2)],M['rubber'],(31.5,0,0),(1,0,0))
    C(13,(33,0,0),(48,0,0),ch)
    # body + rotating turret
    L([(17,-38),(20,-36.5),(20.8,-34),(20.8,-27),(20,-26.4),(20,-25.4),(21,-25),(21,13),(20,13.8),(20,14.8),(22.5,15.6),(22.5,37),(21,39.5),(17,41),(.01,41.2)],ch,(X,0,0),bev=.35)
    L([(9,0),(9,1.6),(8,2.2),(.01,2.2)],M['satin'],(X,0,40.5)); H(5,(X,0,42),(X,0,43.4),M['void'],.2)
    def port(az,z,r0,kind):
        d=V((math.cos(math.radians(az)),math.sin(math.radians(az)),0)); c=V((X,0,z))
        L([(9,0),(9,r0-1),(8.4,r0)],ch,c,d)
        if kind=='plug': L([(7.4,0),(7.4,2.6),(6.4,3.6),(.01,3.7)],M['satin'],c+d*r0,d); H(3.3,c+d*(r0+3),c+d*(r0+3.9),M['void'],.1)
        return c+d*(r0),d
    return port
