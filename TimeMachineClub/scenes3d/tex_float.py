# pine bark: thin plates lying on each other, deep cracks between them, and Toko's traced face cut down to the pale wood side
import numpy as np, json
from PIL import Image, ImageDraw, ImageFilter
W,H=1160,2160
def noise(sx,sy,s,o=4,f=.55):
    a=np.zeros((H,W),'f4'); g=1.; t=0
    for k in range(o):
        h,w=max(3,int(H/sy*2**k)),max(3,int(W/sx*2**k)); a+=np.asarray(Image.fromarray(np.random.default_rng(s+k).random((h,w)).astype('f4')).resize((W,H),Image.BICUBIC))*g; t+=g; g*=f
    a/=t; return np.clip((a-.5)*1.5+.5,0,1)
def ss(x,a,b): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
n=noise(330,640,3,4,.5); L=9; q=n*L; fl=np.floor(q); fr=q-fl; terr=(fl+ss(fr,.0,.16))/L                       # plates
c=np.minimum(np.abs(noise(210,1300,21,3,.45)-.5),np.abs(noise(330,1000,35,3,.45)-.62)); crack=(1-ss(c,.002,.017))*ss(noise(300,500,81,2),.30,.55)         # cracks
fine=noise(26,90,51,3); lvl=np.random.default_rng(8).random(L+2)[fl.astype(int)]
h=.62*terr+.05*fine-.42*crack
col=np.stack([.40+.20*lvl+.16*(fine-.5),.185+.10*lvl+.10*(fine-.5),.095+.05*lvl+.06*(fine-.5)],-1); g=ss(noise(500,700,71,3),.55,.8)[...,None]*.45; col=col*(1-g)+np.array([.40,.34,.29])*g; col*=(1-.72*crack-.30*(1-ss(fr,0,.10))*(1-crack))[...,None]
F=json.load(open('face.json')); X=[v for k in F for v in F[k][0::2]]; Y=[v for k in F for v in F[k][1::2]]; w=870; s=w/(max(X)-min(X)); ox=(W-w)/2-min(X)*s; oy=870-min(Y)*s; m=Image.new('L',(W*2,H*2),0); d=ImageDraw.Draw(m)
for k in F: d.polygon([((F[k][i]*s+ox)*2,(F[k][i+1]*s+oy)*2) for i in range(0,len(F[k]),2)],fill=255)
m=m.resize((W,H),Image.LANCZOS); fm=np.asarray(m)/255.; hole=np.hypot(np.arange(W)[None]-W/2,np.arange(H)[:,None]-235)<62
soft=np.asarray(m.filter(ImageFilter.GaussianBlur(4)))/255.; tool=noise(40,300,91,3)
near=np.asarray(m.filter(ImageFilter.GaussianBlur(16)))/255.; h=h+.42*crack*np.clip(near*4,0,1)
h=h*(1-soft)+(-.34+.10*tool)*soft; inner=np.stack([.80+.12*(tool-.5),.50+.14*(tool-.5),.25+.10*(tool-.5)],-1); col=col*(1-fm[...,None])+inner*fm[...,None]
edge=np.clip(np.asarray(m.filter(ImageFilter.GaussianBlur(8)))/255.-fm,0,1); col*=(1-.45*edge)[...,None]
# the outline: long, rounder at the top, worn at the edges
yy,xx=np.mgrid[0:H,0:W]; u=(xx-W/2)/(W/2); v=(yy-H/2)/(H/2); nar=1-.30*np.clip(-v-.15,0,1)**1.6-.10*np.clip(v-.3,0,1); wob=.05*(noise(300,300,61,3)-.5)+.03*(noise(70,70,65,2)-.5); r=(np.abs(u/nar)**3.6+np.abs(v)**5.0)**(1/3.9)+wob*2; shape=(r<.955)&~hole
h-=.55*ss(r,.80,.97)
Image.fromarray((np.clip(col,0,1)*255).astype('u1')).save('float_c.png'); Image.fromarray((np.clip(h*.6+.5,0,1)*65535).astype('u2')).save('float_h.png'); Image.fromarray((shape*255).astype('u1')).save('float_m.png')
