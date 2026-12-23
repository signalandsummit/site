import os
from PIL import Image
O='/home/claude/site/src/assets/light/'; os.makedirs(O,exist_ok=True)
a=Image.open('reef_hi.png').convert('RGBA'); b=Image.new('RGBA',a.size,(120,140,150,255)); b.alpha_composite(a); b.convert('RGB').save(O+'reef.webp',quality=88,method=6)
d=Image.open('dist_hi.png').convert('RGBA'); w=Image.new('RGBA',d.size,(255,)*4); w.alpha_composite(d); w.convert('L').convert('RGB').save(O+'reef-distance.webp',quality=90,method=6)
for f in os.listdir(O): print(f,os.path.getsize(O+f))
