import cv2,numpy as np,json,re
from PIL import Image
OUT='/home/claude/site/src/assets/gear/'; import os; os.makedirs(OUT,exist_ok=True)
def run(name,out,parts,alt=''):
    im=Image.open(name+'_hi.png'); im.save(OUT+out+'.webp',quality=86,alpha_quality=90,method=6)
    ids=cv2.imread(name+'_ids.png',cv2.IMREAD_UNCHANGED); g=ids[...,0].astype(int)
    al=ids[...,3]>127; res=[]
    for i,p in enumerate(parts):
        m=((abs(g-(i+1)*20)<=3)&al).astype(np.uint8)*255
        m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((4,4),np.uint8)); m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8))
        cs,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); d=''
        for c in sorted(cs,key=cv2.contourArea,reverse=True):
            if cv2.contourArea(c)<250: continue
            c=cv2.approxPolyDP(c,1.6,True)[:,0]; d+='M'+'L'.join('%d %d'%tuple(q) for q in c)+'Z'
        ys,xs=np.nonzero(m); print(p,xs.min(),xs.max(),ys.min(),ys.max(),len(d)); res.append((p,d))
    print(out,im.size,os.path.getsize(OUT+out+'.webp')); return res
json.dump({'kit':run('div','diver',['mask','snorkel','suit','bcd','tank','regulator','weights','gauges','fins']),'reg':run('reg','regulator',['valve','first','second','octopus','spg','hphose','inflator'])},open('paths.json','w'))
