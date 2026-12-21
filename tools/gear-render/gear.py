from mathutils.bvhtree import BVHTree
rig.data.pose_position='REST'
bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get()
bvT=BVHTree.FromObject(tights,dg); bvH=BVHTree.FromObject(hood,dg)
def girth(bv,z,h,off,n=120,cy=0.0,a0=0,a1=360,xmax=.24,tilt=0):
    pts=[]
    for i in range(n+(0 if a1-a0>=360 else 1)):
        a=math.radians(a0+(a1-a0)*i/n); d=V((math.sin(a),-math.cos(a),0))
        o=V((0,cy,z+tilt*(-math.cos(a)))); hit=bv.ray_cast(o+d*xmax,-d,xmax)
        p=hit[0] if hit[0] is not None else (pts[-1][0]-pts[-1][1]*off if pts else o+d*.1)
        pts.append((p+d*off,d))
    # smooth radially
    c=len(pts); P2=[]
    for i in range(c):
        q=V((0,0,0));k=0
        for j in range(-3,4):
            t=i+j
            if a1-a0>=360: t%=c
            elif t<0 or t>=c: continue
            q+=pts[t][0];k+=1
        P2.append((q/k,pts[i][1]))
    return P2
def strap(pts,h,t,m,closed=True,bev=.0012):
    vs=[];fs=[];n=len(pts)
    for p,d in pts:
        for dz,dd in((-h/2,0),(h/2,0),(h/2,t),(-h/2,t)): vs.append(p+d*dd+V((0,0,dz)))
    for i in range(n if closed else n-1):
        a=i*4;b=((i+1)%n)*4
        for k in range(4): fs.append((a+k,b+k,b+(k+1)%4,a+(k+1)%4))
    if not closed: fs+=[(0,1,2,3),tuple((n-1)*4+k for k in(3,2,1,0))]
    return bevel(meshob('strap',vs,fs,m),bev,2,40)
# ---------- BCD vest, cut from the torso surface ----------
PART[0]='bcd'
def vest(c):
    if not(1.045<c.z<1.47) : return False
    ax=abs(c.x)
    if c.z>1.27 and ax>.150-.10*max(0,c.z-1.38): return False      # arm holes
    if c.z<=1.27 and ax>.21: return False
    if c.z>1.27 and (c.x/.145)**2+0>1: return False
    if c.y<-.01:
        gap=.040+max(0,c.z-1.20)*.16
        if ax<gap: return False
    else:
        if c.z>1.40 and ax<.055: return False
    return True
b0=bake(tights,'vest',fabric,vest)
rig.data.pose_position='POSE'; bpy.context.view_layer.update()
mod=b0.modifiers.new('s','SMOOTH'); mod.iterations=10; mod.factor=.5
mod=b0.modifiers.new('so','SOLIDIFY'); mod.thickness=.026; mod.offset=1; mod.use_even_offset=False
mod=b0.modifiers.new('s2','SMOOTH'); mod.iterations=8; mod.factor=.5
# padded waist lobes / pockets
for s in(-1,1):
    before=snapshot(); B((150,46,120),(0,0,0),fabric,20); B((118,8,70),(0,-24,-8),web,4); B((120,10,10),(0,-27,24),M['grey'],3)
    xf(before,Matrix.Translation(V((s*.172,-.045,1.115)))@Matrix.Rotation(math.radians(s*62),4,'Z')@Matrix.Rotation(math.radians(4),4,'X'))
strap(girth(bvT,1.085,.05,.020),.045,.004,web)                    # cummerbund / waist strap
B((62,12,46),(0,-166,1085),M['gloss'],4)
P4=girth(bvT,1.30,.025,.026,a0=-42,a1=42); strap(P4,.024,.004,web,False)
i=len(P4)//2; B((40,12,28),tuple(P4[i][0]*1000+V((0,-6,0))),M['gloss'],3)
for s in(-1,1):   # shoulder straps with buckle + D ring
    pts=[]
    for z,y in((1.20,-1),(1.27,-1),(1.34,-1),(1.40,-1)):
        x=s*(.098+.02*(1.40-z)); h=bvT.ray_cast(V((x,-.4,z)),V((0,1,0)),1); pts.append(h[0]+V((0,-.030,0)))
    top=bvT.ray_cast(V((s*.10,-.02,1.8)),V((0,0,-1)),1)[0]; pts+= [top+V((0,-.03,.030)),top+V((0,.03,.030))]
    h=bvT.ray_cast(V((s*.095,.4,1.38)),V((0,-1,0)),1); pts.append(h[0]+V((0,.030,0)))
    cr=crcurve(pts,8); vs=[];fs=[]
    for k,p in enumerate(cr):
        t=(cr[min(k+1,len(cr)-1)]-cr[max(k-1,0)]).normalized(); w=V((1,0,0)); n_=w.cross(t)*(1); n_.normalize()
        if n_.y>0 and k<len(cr)*.6: n_=-n_
        for a_,b_ in((-1,0),(1,0),(1,1),(-1,1)): vs.append(p+w*a_*.024+n_*b_*.006)
    for k in range(len(cr)-1):
        for j in range(4): fs.append((k*4+j,k*4+(j+1)%4,k*4+4+(j+1)%4,k*4+4+j))
    bevel(meshob('ss',vs,fs,web),.001,2)
    p=pts[2]; before=snapshot(); B((56,10,26),(0,0,0),M['gloss'],3); xf(before,Matrix.Translation(p+V((0,-.008,0)))@Matrix.Rotation(math.radians(-8),4,'X'))
    p=pts[1]; tube([p+V((math.cos(t)*.017,-.012,math.sin(t)*.017-.01)) for t in [2*math.pi*k/8 for k in range(8)]],.0024,M['chrome'],cyclic=True)
# corrugated inflator hose over the left shoulder + inflator
top=bvT.ray_cast(V((.115,.0,1.8)),V((0,0,-1)),1)[0]
path=crcurve([V((.085,.115,1.40)),V((.118,.06,1.475)),top+V((.012,-.02,.062)),V((.134,-.140,1.40)),V((.128,-.198,1.31)),V((.120,-.212,1.235))],20)
tube(path[::6]+[path[-1]],.0125,M['rubber'])
L_=0
for a_,b_ in zip(path,path[1:]):
    L_+=(b_-a_).length
    if L_>.0085: L_=0; lathe([(.0125,-.0025),(.0165,-.0008),(.0165,.0008),(.0125,.0025)],M['rubber'],b_,b_-a_,28,0)
e=path[-1]; before=snapshot()
B((30,34,74),(0,0,-30),M['rubber'],8); L([(8.5,0),(8.5,5),(7,7),(.01,7.4)],M['red'],(0,-17,-46),(0,-1,0)); L([(8.5,0),(8.5,4),(7,6),(.01,6.4)],M['grey'],(0,-17,-20),(0,-1,0)); 
L([(9,0),(9,9),(8,11)],M['chrome'],(15,0,-22),(1,0,0))
xf(before,Matrix.Translation(e)@Matrix.Rotation(math.radians(-6),4,'X'))
infl=e+V((.028,0,-.022))
# ---------- tank ----------
yT=.262; zO=1.545
ToT=Matrix.Translation(V((0,yT,zO)))@Matrix.Rotation(math.radians(-90),4,'Z')
PART[0]='tank'; before=snapshot(); valve(M); cylinder(M,640); 
L([(92.5,-706+0),(96,-704),(96,-650),(94,-646),(92.3,-645)],M['rubber'],bev=.6); xf(before,ToT)
PART[0]='bcd'
for z in(1.33,1.13): 
    lathe([(.0925,-.024),(.0965,-.0235),(.0965,.0235),(.0925,.024)],web,(0,yT,z),(0,0,1),128,0)
    before=snapshot(); B((14,64,40),(0,0,0),M['gloss'],4); B((6,40,46),(6,4,0),web,2); xf(before,Matrix.Translation(V((.098,yT+.012,z))))
box((.20,.035,.36),(0,.150,1.24),web,.014)
# ---------- regulator ----------
PART[0]='regulator'; before=snapshot(); port=first_stage(M); port(-78,-8,21.5,'plug')
q1,e1=port(-60,26,23,''); q2,e2=port(-95,26,23,'plug'); q3,e3=port(75,26,23,''); q4,e4=port(100,-10,21.5,''); xf(before,ToT)
R3=ToT.to_3x3(); w=lambda p:(ToT@(V(p)*K))*1000
def mouth(cover,acc,knob,T):
    b=snapshot(); second_stage(M,cover,acc,knob); xf(b,T); return lambda p:(T@(V(p)*K))*1000,(lambda d:T.to_3x3()@V(d))
mz=eye.z-.073; hb=bvH.ray_cast(V((0,-.5,mz)),V((0,1,0)),1)
fy=min(P[i].y for f in G['body'] for i in f if abs(P[i].x)<.02 and abs(P[i].z-mz)<.02)
T=Matrix.Translation(V((0,fy-.052,mz-.012)))@Matrix.Rotation(math.radians(90),4,'X')@Matrix.Rotation(math.radians(4),4,'X')
t,dr=mouth(M['gloss'],M['rubber'],M['rubber'],T)
hose(w(q1),R3@e1,t((-66,5,-14)),dr((-1,0,0)),6,M['hose'],M,.8,mids=[(-190,-80,1500),(-165,50,1515)])
T=Matrix.Translation(V((-.055,-.200,1.345)))@Matrix.Rotation(math.radians(90),4,'X')@Matrix.Rotation(math.radians(-10),4,'Z')
t,dr=mouth(M['yellow'],M['yellow'],M['yellow'],T)
hose(t((-66,5,-14)),dr((-1,0,0)),(-90,120,1430),(0,.3,1),6,M['yhose'],M,.6,mids=[(-215,-40,1420)],boot=False)
PART[0]='bcd'; hose(w(q3),R3@e3,tuple(infl*1000+V((12,0,0))),(.35,0,1),5.2,M['hose'],M,.45,mids=[(158,20,1500)],boot=False)
# ---------- SPG ----------
PART[0]='gauges'
G_=V((.182,-.185,1.125)); T=Matrix.Translation(G_)@Matrix.Rotation(math.radians(50),4,'Z')@Matrix.Rotation(math.radians(80),4,'X')@Matrix.Rotation(math.radians(0),4,'Z')
before=snapshot(); spg(M); xf(before,T@Matrix.Scale(1.12,4))
gp=(T@Matrix.Scale(1.12,4)@V((0,.047,-.009)))*1000; gd=T.to_3x3()@V((0,1,0))
hose(w(q4),R3@e4,tuple(gp),tuple(gd),4.4,M['hose'],M,.5,mids=[(205,150,1330),(235,20,1215)],boot=False)
# ---------- weight belt ----------
PART[0]='weights'
wb=girth(bvT,.985,.05,.008); strap(wb,.050,.004,orange)
for a in(62,88,114,-62,-88,-114):
    p,d=wb[int((a%360)/3)]; before=snapshot(); B((60,24,72),(0,0,0),lead,9); B((40,4,8),(0,-12,17),web,1); B((40,4,8),(0,-12,-17),web,1)
    xf(before,Matrix.Translation(p+d*.010)@Matrix.Rotation(math.atan2(d.x,-d.y),4,'Z'))
p,d=wb[0]; B((66,12,60),tuple((p+d*.006)*1000),M['chrome'],3); B((50,8,40),tuple((p+d*.014)*1000),M['satin'],3)
# ---------- mask ----------
PART[0]='mask'
ez=eye.z-.004; fyb=min(P[i].y for f in G['body'] for i in f if abs(P[i].x)<.012 and abs(P[i].z-(eye.z+.022))<.012)
def mout(g): # rounded mask outline with nose arch
    w_,h_=(80+g,37+g); return roundpoly([(-w_,h_-4),(w_,h_-4),(w_*.90,-h_-6),(24-g*.3,-h_-6),(13-g*.5,-h_+17-g*.3),(-13+g*.5,-h_+17-g*.3),(-24+g*.3,-h_-6),(-w_*.90,-h_-6)],[30,30,26,12,9,9,12,26],10)
before=snapshot()
ring2d(mout(3),mout(-5),13,M['gloss'],2.2,0)
o=mout(-4.5); meshob('lens',[(x*K,y*K,9*K) for x,y in o],[tuple(range(len(o)))],lens,False)
# skirt
n=len(o); A=mout(1);B_=[(x*.93,y*1.10) for x,y in mout(1)]; vs=[(x*K,y*K,1*K) for x,y in A]+[(x*.97*K,y*1.05*K,(-14-10*(abs(x)/80)**2)*K) for x,y in B_]+[(x*K,y*1.08*K,(-26-38*(abs(x)/80)**2)*K) for x,y in B_]
fs=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(2) for i in range(n)]; sk=meshob('skirt',vs,fs,M['rubber']); sm=sk.modifiers.new('so','SOLIDIFY'); sm.thickness=.003
loft([((0,-6,14),(1,0,0),(0,0,1),7,6),((0,-14,15),(1,0,0),(0,0,1),11,11),((0,-28,17),(1,0,0),(0,0,1),17,15),((0,-40,14),(1,0,0),(0,0,1),18,15),((0,-47,8),(1,0,0),(0,0,1),14,10)],M['rubber'],sq=2.2)
for s in(-1,1): B((9,26,20),(s*85,6,-1),M['gloss'],3)
MT=Matrix.Translation(V((0,fyb-.026,ez)))@Matrix.Rotation(math.radians(90),4,'X'); xf(before,MT)
hs=girth(bvH,ez+.006,.02,.0012,a0=62,a1=298,cy=-.03,tilt=-.012,xmax=.2); strap(hs,.024,.003,M['rubber'],False)
for s,i in((1,0),(-1,-1)):
    p,d=hs[i]; q=MT@V((s*.086,.006,-.004)); tube([p+d*.0015,(p+q)/2+V((s*.004,0,0)),q],.0042,M['rubber'])
# ---------- snorkel ----------
PART[0]='snorkel'
sx=max(p.x for p,d in hs)
pts=[V((.052,fy-.030,mz-.068)),V((.078,fy-.012,mz-.078)),V((sx+.012,fy+.040,mz-.060)),V((sx+.020,fy+.070,mz+.01)),V((sx+.018,fy+.088,ez+.02)),V((sx+.012,fy+.105,ez+.12)),V((sx-.004,fy+.125,ez+.235))]
sp_=crcurve(pts,16); lo_=int(len(sp_)*.42)
tube(sp_[lo_::8],.0118,orange); tube(sp_[:lo_+4:6],.0112,M['rubber'])
L_=0
for a_,b_ in zip(sp_[4:lo_],sp_[5:lo_]):
    L_+=(b_-a_).length
    if L_>.0065: L_=0; lathe([(.011,-.002),(.0135,-.0006),(.0135,.0006),(.011,.002)],M['rubber'],b_,b_-a_,24,0)
d=(sp_[-1]-sp_[-3]).normalized(); lathe([(.0125,0),(.0150,.002),(.0150,.030),(.0138,.034),(.0105,.034),(.0105,.028),(.001,.028)],M['rubber'],sp_[-1]-d*.022,d,48,.0006)
p=sp_[0]; box((.036,.012,.022),p+V((-.012,-.004,.006)),M['rubber'],.005)
box((.020,.018,.022),V((sx+.006,sp_[60].y,ez+.006)),M['gloss'],.004)
# ---------- boots + fins ----------
for s,sg in(('L',1),('R',-1)):
    pb=rig.pose.bones['foot.'+s]; MM=rig.matrix_world@pb.matrix@pb.bone.matrix_local.inverted()
    fp=[P[i] for f in G['body'] for i in f if P[i].z<.05 and P[i].x*sg>0]; toe=min(fp,key=lambda p:p.y).copy(); heel=max(fp,key=lambda p:p.y).copy()
    toe.z=heel.z=.0; f0=(toe-heel).normalized(); mid=(toe+heel)/2; X_=f0.cross(V((0,0,1))).normalized(); lenF=(toe-heel).length
    T=MM@Matrix.Translation(heel)@Matrix((X_,f0,X_.cross(f0))).transposed().to_4x4()   # local: Y forward, Z up (instep)
    PART[0]='suit'; bo=sub('boot',P,[f for f in G['helper-tights'] if all(P[i].z<.20 and P[i].x*sg>0 for i in f)],Wt,rig,M['rubber']); dd=bo.modifiers.new('sd','SUBSURF'); dd.levels=dd.render_levels=2; dd=bo.modifiers.new('d','DISPLACE'); dd.strength=.0085; dd.mid_level=0; dd=bo.modifiers.new('sol','SOLIDIFY'); dd.thickness=.004
    PART[0]='fins'; before=snapshot(); L1=lenF*1000
    u_=(1,0,0);v_=(0,0,1)
    loft([((0,L1*.36,24),u_,v_,51,33),((0,L1*.45,27),u_,v_,55,38),((0,L1*.65,25),u_,v_,58,34),((0,L1*.88,18),u_,v_,60,25),((0,L1*1.06,9),u_,v_,62,13),((0,L1*1.18,3),u_,v_,66,7)],M['rubber'],sq=2.8)
    S=[]
    for k in range(0,15):
        t=k/14; y=L1*1.02+t*400; wd=64+46*t**.8; z=4-34*t**1.7; S.append(((0,y,z),u_,(0,.12*t,1),wd,3.6-1.8*t))
    loft(S,finm,sq=9,n=56)
    for q in(-1,1):
        rail=[V((q*(56+.0),L1*.62,16))]+[V((q*(62+46*t**.8),L1*1.02+t*396,4-34*t**1.7)) for t in(.02,.25,.5,.75,.985)]
        cu=tube([p*K for p in rail],.0068,M['rubber']); 
        for i_,bp in enumerate(cu.data.splines[0].bezier_points): bp.radius=1.25-.13*i_
        tube([V((q*(24+16*t**.8),L1*1.06+t*330,4-34*t**1.7+3))*K for t in(.05,.35,.7,1)],.0034,finm)
        B((8,20,16),(q*57,L1*.50,30),M['gloss'],3)
    tube([V((x,y,z))*K for x,y,z in((57,L1*.48,32),(50,L1*.16,40),(26,-L1*.05,44),(0,-L1*.075,45),(-26,-L1*.05,44),(-50,L1*.16,40),(-57,L1*.48,32))],.0048,M['rubber'])
    xf(before,T)
