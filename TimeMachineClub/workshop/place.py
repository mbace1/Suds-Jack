"""place.py out.jpg  pic.jpg cx cy z  frame.webp u v s ...  : where Toko sits in an old picture, before anything is edited (same sums as Pic and its toko in kit.tsx)"""
import sys
from PIL import Image
a=sys.argv[2:]; o=Image.new('RGB',(405*(len(a)//8),720))
for n in range(len(a)//8):
    p,cx,cy,z,f,u,v,s=a[n*8:n*8+8]; cx,cy,z,u,v,s=map(float,(cx,cy,z,u,v,s)); P=Image.open(p).convert('RGB'); H=720*z; W=H*P.width/P.height; x=min(0,max(405-W,202.5-cx*W)); y=min(0,max(720-H,360-cy*H)); q=s*H/720
    c=Image.new('RGB',(405,720)); c.paste(P.resize((round(W),round(H))),(round(x),round(y))); T=Image.open(f).convert('RGBA').resize((round(405*q),round(720*q))); c.paste(T,(round(x+u*W-202.5*q),round(y+v*H-540*q)),T); o.paste(c,(n*405,0))
o.save(sys.argv[1],quality=90)
