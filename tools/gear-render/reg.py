from parts import *
Q=sys.argv[1] if len(sys.argv)>1 else 'lo'
W,Ht=(1500,1290); sc={'lo':.5,'hi':1}[Q]; reset(int(W*sc),int(Ht*sc),{'lo':40,'hi':220}[Q])
M=mats()
az=math.radians(-58);el=math.radians(13)
cd=V((math.cos(az)*math.cos(el),math.sin(az)*math.cos(el),math.sin(el))); r=V((0,0,1)).cross(cd).normalized(); u=cd.cross(r)
S=lambda a,b,d=0:r*a+u*b+cd*d
F=lambda yaw,pitch=0,roll=0:(Matrix((r,u,cd)).transposed().to_4x4()@Matrix.Rotation(math.radians(yaw),4,'Y')@Matrix.Rotation(math.radians(pitch),4,'X')@Matrix.Rotation(math.radians(roll),4,'Z'))
def inst(fn,pos,rot):
    b=snapshot(); fn(); T=Matrix.Translation(pos*K)@rot; xf(b,T); return lambda p:(T@(V(p)*K))/K, lambda d:(rot.to_3x3()@V(d))
PART[0]='valve'; valve(M)
PART[0]='tankbody'; cylinder(M)
PART[0]='first'; port=first_stage(M)
port(-100,26,23,'plug'); port(-78,-8,21.5,'plug'); 
p1,d1=port(140,26,23,''); p2,d2=port(8,26,23,''); p3,d3=port(-56,26,23,''); p4,d4=port(-30,-10,21.5,'')
PART[0]='second'; t,dr=inst(lambda:second_stage(M,M['gloss'],M['rubber'],M['rubber']),S(214,122,10),F(-24,22))
hose(p1,d1,t((-66,5,-14)),dr((-1,0,0)),6,M['hose'],M,.8)
PART[0]='octopus'; t,dr=inst(lambda:second_stage(M,M['yellow'],M['yellow'],M['yellow']),S(238,0,88),F(-24,22))
hose(p2,d2,t((-66,5,-14)),dr((-1,0,0)),6,M['yhose'],M,.4,boot=False)
PART[0]='spg'; t,dr=inst(lambda:spg(M),S(178,-132,40),F(-10,-4))
PART[0]='hphose'; hose(p4,d4,t((0,47,-9)),dr((0,1,0)),4.3,M['hose'],M,.5)
PART[0]='inflator'
def infl():
    L([(8,0),(10.5,1),(10.5,16),(9,18),(9,24),(11.5,25),(11.5,34),(10,36)],M['chrome'],(0,0,0),(0,-1,0),.5,(14,.9,2,15))
    B((27,64,27),(0,-62,0),M['rubber'],7); B((27,20,38),(0,-84,5),M['rubber'],6)
    L([(8,0),(8,5),(7,6.4),(.01,6.8)],M['grey'],(0,-50,13)); L([(8,0),(8,5),(7,6.4),(.01,6.8)],M['red'],(0,-82,23))
t,dr=inst(infl,S(2,-106,72),F(18,0,0))
hose(p3,d3,t((0,0,0)),dr((0,1,0)),6,M['hose'],M,.5)
c=S(92,-19)*K
light(c+(r*-.7+u*.9+cd*.8),c,.5,16,(1,.97,.93)); light(c+(r*.95+u*.35+cd*.5),c,.35,7,(.8,.9,1),1.0)
light(c+(r*-.9+u*.2-cd*.5),c,.3,14,(.55,.78,1),1.2); light(c+(r*.7+u*.7-cd*.8),c,.5,16,(.6,.8,1)); light(c+cd*1.2-u*.5,c,.9,3)
camera(c+cd*2.2,c,36*2.2/.475)
if Q=='lo' or 1: render('/home/claude/render/reg_%s.png'%Q)
if Q=='hi': render_ids('/home/claude/render/reg_ids.png',['valve','first','second','octopus','spg','hphose','inflator'])
