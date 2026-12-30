import os
T=os.environ.get('CITY_TMP','/tmp')+'/'
from PIL import Image,ImageDraw,ImageFont,ImageFilter,ImageChops
import glob,random,numpy as np
f=[p for p in glob.glob('/usr/share/fonts/**/*Sans*Bold.ttf',recursive=True)][0]
def tag(w,cs,out,seed,W=1400,H=420):
    R=random.Random(seed); F=ImageFont.truetype(f,300); M=[]; x=70
    base=Image.new('L',(W,H)); masks=[]
    for i,c in enumerate(w):
        g=Image.new('L',(520,520)); ImageDraw.Draw(g).text((260,260),c,font=F,fill=255,anchor='mm'); g=g.resize((int(520*1.15),520)).rotate(R.uniform(-13,13)); g=g.filter(ImageFilter.MaxFilter(25)).filter(ImageFilter.GaussianBlur(9)).point(lambda v:255 if v>120 else 0); m=Image.new('L',(W,H)); step=(W-240)/len(w); m.paste(g,(int(120+step*(i+.5)-299),H//2-260+R.randint(-18,18)),g); masks.append(m)
    al=masks[0]
    for m in masks[1:]: al=ImageChops.lighter(al,m)
    d=lambda m,n:m.filter(ImageFilter.MaxFilter(n)); im=Image.new('RGBA',(W,H),(0,0,0,0)); L=lambda c,m:im.paste(Image.new('RGBA',(W,H),c),(0,0),m)
    cl=Image.new('L',(W,H)); q=ImageDraw.Draw(cl); [q.ellipse((a-r,b-r*.7,a+r,b+r*.7),fill=255) for a,b,r in((R.randint(80,W-80),R.randint(110,H-110),R.randint(60,105)) for _ in range(26))]; L(cs[3],cl)
    L(cs[4],d(ImageChops.offset(d(al,31),16,14),3)); L((250,246,235,255),d(al,35)); L((16,12,24,255),d(al,23))
    yy=np.linspace(0,1,H)[:,None,None]; a,b,c=[np.array(k[:3],float) for k in cs[:3]]; t=np.where(yy<.5,a+(b-a)*yy*2,b+(c-b)*(yy*2-1)); G=Image.fromarray(np.broadcast_to(t,(H,W,3)).astype('u1')).convert('RGBA')
    for m in masks: L((16,12,24,255),d(m,13)); im.paste(G,(0,0),m); hi=ImageChops.subtract(m,ImageChops.offset(m,9,11)); im.paste(Image.new('RGBA',(W,H),(255,255,255,235)),(0,0),ImageChops.multiply(hi,Image.fromarray((np.broadcast_to(np.linspace(1,0,H)[:,None],(H,W))*255).astype('u1'))))
    q=ImageDraw.Draw(im)
    for _ in range(14): a=R.randint(120,W-120); b=R.randint(300,350); q.line((a,b,a,b+R.randint(25,70)),fill=cs[R.randint(0,2)],width=7)
    for _ in range(6):
        a,b,r=R.randint(90,W-90),R.randint(40,H-60),R.randint(16,30); q.polygon([(a,b-r),(a+r*.25,b-r*.25),(a+r,b),(a+r*.25,b+r*.25),(a,b+r),(a-r*.25,b+r*.25),(a-r,b),(a-r*.25,b-r*.25)],fill=(255,255,255,255))
    im.save(T+out)
h=lambda s:tuple(int(s[i:i+2],16) for i in(1,3,5))+(255,)
tag('TOKO',[h(c) for c in('#ffe14a','#ff7a2f','#f0207f','#3a2a8c','#21c9c4')],'g1.png',1); tag('VEX',[h(c) for c in('#8ff7ff','#2f9dff','#5b2fe0','#e83a8f','#ffd23f')],'g2.png',2); tag('TURF',[h(c) for c in('#d6ff5a','#36c95a','#0f8a8a','#e8452e','#7a2fd0')],'g3.png',3); tag('REED',[h(c) for c in('#ffc0e6','#ff4fa8','#a020c0','#1f9a8a','#ffe14a')],'g4.png',4)
