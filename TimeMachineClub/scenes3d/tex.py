# birch bark: colour and height, with Toko's traced face and one line of the 1250 letter cut into it
import numpy as np, json
from PIL import Image, ImageDraw, ImageFilter, ImageFont
W,H=1620,2880; r=np.random.default_rng(4)
def noise(sx,sy,s,o=4):
    a=np.zeros((H,W),'f4'); g=1.
    for k in range(o):
        h,w=max(2,int(H/sy*2**k)),max(2,int(W/sx*2**k)); m=Image.fromarray(np.random.default_rng(s+k).random((h,w)).astype('f4')).resize((W,H),Image.BICUBIC); a+=np.asarray(m)*g; g*=.55
    a-=a.min(); return a/a.max()
warm=noise(900,500,1); grain=noise(420,22,2,5); fine=noise(60,5,3,3)
col=np.stack([ .90+.08*(warm-.5)+.13*(grain-.5), .83+.12*(warm-.5)+.15*(grain-.5), .72+.17*(warm-.5)+.16*(grain-.5)],-1)
h=.045*grain+.04*fine
# lenticels: the dark dashes of a birch, all lying the same way
im=Image.new('L',(W,H),0); d=ImageDraw.Draw(im)
for i in range(230):
    x,y=r.uniform(0,W),r.uniform(0,H); L=r.gamma(2.2,26); t=r.uniform(2,6); d.ellipse([x-L,y-t/2,x+L,y+t/2],fill=int(r.uniform(120,255)))
le=np.asarray(im.filter(ImageFilter.GaussianBlur(1.6)))/255.; 
col*=(1-.62*le)[...,None]; h+=.10*le
# the cut
F=json.load(open('face.json')); SS=2; m=Image.new('L',(W*SS,H*SS),0); d=ImageDraw.Draw(m)
w=940; sc=w/(596-103.); 
X=[v for k in F for v in F[k][0::2]]; Y=[v for k in F for v in F[k][1::2]]; x0,x1,y0,y1=min(X),max(X),min(Y),max(Y); sc=w/(x1-x0); ox=(W-w)/2-x0*sc; oy=1010-y0*sc
for k in F: p=[((F[k][i]*sc+ox)*SS,(F[k][i+1]*sc+oy)*SS) for i in range(0,len(F[k]),2)]; d.polygon(p,fill=255)
m=m.resize((W,H),Image.LANCZOS); fm=np.asarray(m)/255.
# юмолануоли, in the letters of the letter, drawn as single knife strokes
G={'ю':([[0,0],[0,1]],[[0,.5],[.35,.5]],'o'),'м':([[0,1],[.05,0],[.38,.7],[.7,0],[.76,1]],),'о':('O',),'л':([[0,1],[.32,0],[.64,1]],),'а':([[.5,0],[.5,1]],[[.5,.25],[.05,.62],[.5,.8]]),'н':([[0,0],[0,1]],[[.55,0],[.55,1]],[[0,.35],[.55,.65]]),'у':([[0,0],[.3,.5]],[[.6,0],[.18,1.15]]),'и':([[0,0],[0,1]],[[.55,0],[.55,1]],[[0,.5],[.55,.5]])}
t=Image.new('L',(W,H),0); d=ImageDraw.Draw(t); z=100; adv={'ю':1.0,'м':.98,'о':.78,'л':.84,'а':.72,'н':.76,'у':.78,'и':.76}; s='юмолануоли'; tot=sum(adv[c] for c in s)*z; x=(W-tot)/2; y=2010
for c in s:
    yy=y+r.uniform(-5,5)
    for g in G[c]:
        if g in('o','O'): bx=x+(.38*z if g=='o' else 0); d.ellipse([bx,yy+.08*z,bx+.56*z,yy+.94*z],outline=255,width=11)
        else: d.line([(x+a*z+r.uniform(-2,2),yy+b*z) for a,b in g],fill=255,width=11,joint='curve')
    x+=adv[c]*z
tm=np.asarray(t.filter(ImageFilter.GaussianBlur(1.2)))/255.
cut=np.maximum(fm,tm); soft=np.asarray(Image.fromarray((cut*255).astype('u1')).filter(ImageFilter.GaussianBlur(5)))/255.; rim=np.clip(np.asarray(Image.fromarray((cut*255).astype('u1')).filter(ImageFilter.GaussianBlur(9)))/255.-cut,0,1)
inner=np.stack([.46+.12*(fine-.5),.235+.08*(fine-.5),.10+.05*(fine-.5)],-1)
col=col*(1-cut[...,None])+inner*cut[...,None]; col=np.clip(col*(1+.10*rim[...,None]),0,1)
hh=h*.30+.35-.35*soft+.05*rim*2+.03*cut*fine
Image.fromarray((np.clip(col,0,1)*255).astype('u1')).save('bark_c.png'); Image.fromarray((np.clip(hh,0,1)*65535).astype('u2')).save('bark_h.png')
