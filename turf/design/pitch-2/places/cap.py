import json,math
from PIL import Image,ImageDraw,ImageFont
import glob
F=lambda n:next(iter(sorted(glob.glob('/usr/share/fonts/**/%s'%n,recursive=True))))
B,G=F('*Sans-Bold.ttf'),F('*Sans*Regular.ttf') if glob.glob('/usr/share/fonts/**/*Sans*Regular.ttf',recursive=True) else F('DejaVuSans.ttf')
Y=(255,210,63);I=(18,14,24);S=2
D={'roofs':('Rooftops, Hong Kong','Knock them across the gap, or off the edge.',[[(.55,.6,.9),(2.2,.6,2.4),(3.7,.5,-.4)],[(4,.9,-.4),(4.2,5.5,2.6),(4.4,9,-5)]],[(-3.6,.6,0),(4,.5,-1.25)]),
'train':('Runaway freight train, Utah','Three heights, a moving train and a long way down.',[[(-2.9,.1,2.9),(-1.6,.3,3.2),(-.6,.8,.9)],[(-.3,1.3,.8),(-.2,4.5,1.8),(-.1,6.4,-5)]],[(-6.6,0,2.9),(-.4,.9,0)]),
'ice':('Crashed plane, Antarctica','Heavy landings widen the crack.',[[(-1.9,3.4,1.2),(-1.4,4.4,2.4),(-1.05,5.0,.9)],[(-.7,5.0,.9),(-.2,2.6,3.4),(-1.5,.1,-.7)]],[(-2.45,1,.7),(-1,5.3,0)]),
'fair':('Teacup ride, Coney Island','The floor turns every round. So does your plan.',[[(1.2,3,1),(2.4,2.2,2.6),(3.1,1.3,.8)],[(3.5,.6,.8),(4.0,-.6,2.6),(4.45,-1.7,1.5)]],[(-.9,3.2,0),(3.3,.9,0)])}
for n,(t,s,R,N) in D.items():
    j=json.load(open(n+'.json')); im=Image.open(n+'.png').convert('RGB'); W,H=im.size; k=W/j['w']; c=j['c']; im=im.resize((W*S,H*S),3); d=ImageDraw.Draw(im); u=W*S/1344
    uv=lambda p:((p[0]-p[1])*.70711,-(p[0]+p[1])*.35355+p[2]*.86603); a0=uv(c); P=lambda p:(W*S/2+(uv(p)[0]-a0[0])*k*S,H*S/2-(uv(p)[1]-a0[1])*k*S)
    for a,m,b in R:
        a,m,b=P(a),P(m),P(b); q=lambda v:tuple((1-v)**2*a[i]+2*v*(1-v)*m[i]+v*v*b[i] for i in(0,1)); p=[q(i/200) for i in range(201)]
        L=[0]; [L.append(L[-1]+math.dist(p[i],p[i+1])) for i in range(200)]; e=L[-1]-11*u; seg=[]; z=0
        while z<e: seg.append([p[i] for i in range(201) if z<=L[i]<=min(z+15*u,e)]); z+=25*u
        for w,col in((11,I),(6,Y)):
            for g in seg:
                if len(g)>1: d.line(g,fill=col,width=int(w*u),joint='curve')
        an=math.atan2(b[1]-p[185][1],b[0]-p[185][0]); tr=lambda r:[(b[0]+r*math.cos(an+o),b[1]+r*math.sin(an+o)) for o in(0,2.4,-2.4)]
        d.polygon(tr(25*u),fill=I); d.polygon(tr(17*u),fill=Y)
    for i,p in enumerate(N):
        x,y=P(p); y-=P((0,0,0))[1]-P((0,0,1.85))[1]; r=17*u; d.ellipse((x-r-3*u,y-r-3*u,x+r+3*u,y+r+3*u),fill=I); d.ellipse((x-r,y-r,x+r,y+r),fill=Y); d.text((x,y),str(i+1),font=ImageFont.truetype(B,int(23*u)),fill=I,anchor='mm')
    im=im.resize((W,H),1); h=int(W*.062); o=Image.new('RGB',(W,H+h),(12,12,18)); o.paste(im); d=ImageDraw.Draw(o); f=ImageFont.truetype(B,int(W*.0225)); d.text((W*.02,H+h/2),t,font=f,fill=Y,anchor='lm'); d.text((W*.02+d.textlength(t,font=f)+W*.02,H+h/2),s,font=ImageFont.truetype(G,int(W*.0175)),fill=(233,230,223),anchor='lm'); o.save(f'turf-place-{n}.jpg',quality=93)
