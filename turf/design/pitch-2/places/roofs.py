from kit import *; import kit; kit.GLOWP=.34
def block(n,c,d,lit=.42,warm=('#ffb45e','#ffe0a8','#7fd8e0'),pw=2.2,sz=(1.05,1.3)):
    m=Mt(n); a=m.mth('DIVIDE',m.mth('ADD',m.axis(0),m.mth('MULTIPLY',m.axis(1),-1.)),sz[0]); a=m.mth('ADD',a,100.); z=m.mth('ADD',m.mth('DIVIDE',m.axis(2),sz[1]),100.); fa,fz=m.mth('FRACT',a),m.mth('FRACT',z)
    ins=lambda f,l,h:m.mth('MULTIPLY',m.mth('GREATER_THAN',f,l),m.mth('LESS_THAN',f,h)); side=m.mth('LESS_THAN',m.mth('ABSOLUTE',m.axis(2,m.g.outputs['Normal'])),.5); w=m.mth('MULTIPLY',m.mth('MULTIPLY',ins(fa,.2,.8),ins(fz,.28,.78)),side); fr=m.mth('MULTIPLY',m.mth('MULTIPLY',ins(fa,.15,.85),ins(fz,.22,.83)),side); bar=m.mth('MULTIPLY',w,m.mth('GREATER_THAN',m.mth('ABSOLUTE',m.mth('SUBTRACT',fa,.5)),.02))
    cv=m.n('ShaderNodeCombineXYZ'); m.put(cv.inputs[0],m.mth('FLOOR',a)); m.put(cv.inputs[1],m.mth('FLOOR',z)); m.put(cv.inputs[2],m.mth('GREATER_THAN',m.axis(0,m.g.outputs['Normal']),.5)); wn=m.n('ShaderNodeTexWhiteNoise'); m.put(wn.inputs[0],cv.outputs[0]); on=m.mth('LESS_THAN',wn.outputs[0],lit); cc=m.ramp(m.mth('DIVIDE',wn.outputs[0],lit),(0,warm[0]),(.55,warm[1]),(.9,warm[2]))
    wall=m.mix(m.ramp(m.noise(1.2,8,.7,(1.6,1.6,.35)),(.4,.75),(.62,0.)),c,d); wall=m.mix(m.ramp(m.noise(.9,8,.7),(.6,0.),(.66,.6)),wall,'#77706a'); v=m.mix(fr,wall,'#2a2c33'); v=m.mix(bar,v,'#10151d'); e=m.mix(m.mth('MULTIPLY',bar,on),(0,0,0,1),m.mix(m.ramp(m.noise(3),(.4,.5),(.6,0.)),cc,(.1,.05,.03,1))); return m.done(v,m.mix(bar,(.85,)*3+(1,),(.1,)*3+(1,)),m.bump(fr,-.6,.05,m.bump(m.noise(14,6),.2,.02)),emit=e,pw=pw)
def roofm(n,c,d):
    m=Mt(n); w=m.ramp(m.noise(.55,6),(.5,0.),(.58,1.)); fx=m.mth('ABSOLUTE',m.mth('SUBTRACT',m.mth('FRACT',m.mth('ADD',m.axis(0),100.5)),.5)); fy=m.mth('ABSOLUTE',m.mth('SUBTRACT',m.mth('FRACT',m.mth('ADD',m.axis(1),100.5)),.5)); j=m.mth('MAXIMUM',m.mth('LESS_THAN',fx,.022),m.mth('LESS_THAN',fy,.022)); v=m.mix(m.ramp(m.noise(1.6,9,.7),(.38,0.),(.62,1.)),c,d); v=m.mix(m.mth('MULTIPLY',j,.7),v,'#14151b'); v=m.mix(m.mth('MULTIPLY',w,.5),v,'#12151d'); return m.done(v,m.mix(w,(.8,)*3+(1,),(.04,)*3+(1,)),m.bump(m.mth('MULTIPLY',m.noise(9,7),m.mth('SUBTRACT',1.,w)),.3,.03))
A=block('A','#6f7f7a','#33403f'); B=block('B','#8a6f73','#40323a',.5); RA=roofm('ra','#6d7472','#474d50'); RB=roofm('rb','#7a6b66','#4a4144'); con=paint('con','#83877f',rust='#4c4a44',wear=.6,rough=.85,streak=False); con2=paint('con2','#8a7772',rust='#4a3d3c',wear=.6,rough=.85,streak=False)
st=flat('st','#8d9298',.35,.7); dk=flat('dk','#23262c',.5,.5); ac=paint('ac','#c9c7bb',wear=.5,streak=True); gr=paint('gr','#3f7a63',wear=.7); red=paint('red','#a8392f',wear=.6); bam=wood('bam','#c79a4c','#7d5a26',(1,1,4)); blu=paint('blu','#2f74a6',wear=.35)
def house(x0,y0,x1,y1,z,wm,rm,cm,open_=()):
    box(wm,((x0+x1)/2,(y0+y1)/2,z-10.2),(x1-x0,y1-y0,20.0),.02); box(rm,((x0+x1)/2,(y0+y1)/2,z-.1),(x1-x0,y1-y0,.2),.0)
    for k,(a,b,c,d) in enumerate(((x0,y0,x1,y0),(x0,y1,x1,y1),(x0,y0,x0,y1),(x1,y0,x1,y1))):
        if k in open_: box(cm,((a+c)/2,(b+d)/2,z-.08),(abs(c-a)+.24 or .24,abs(d-b)+.24 or .24,.22),.03); continue
        box(cm,((a+c)/2,(b+d)/2,z+.16),(abs(c-a)+.22,abs(d-b)+.22,.55),.03); box(cm,((a+c)/2,(b+d)/2,z+.46),(abs(c-a)+.32,abs(d-b)+.32,.08),.02)
    for i in range(1,5): box(cm,((x0+x1)/2,(y0+y1)/2,z-i*3.9),(x1-x0+.2,y1-y0+.2,.14),.02)
house(-9,-5.5,-.9,4.4,0,A,RA,con,(3,)); house(1.7,-4.4,10,6.9,-1.25,B,RB,con2,(2,))
def unit(x,y,z,f=0,s=1):
    box(ac,(x,y,z+.33*s),(.9*s,.42*s,.62*s),.04,(0,0,f)); c,q=math.cos(f),math.sin(f); fx,fy=x-q*.22*s,y+c*.22*s; lathe(dk,(fx,fy,z+.33*s),[(.001,0),(.24*s,0),(.26*s,.02),(.24*s,.03)],28,(math.pi/2,0,f)); [box(st,(fx-q*.02,fy+c*.02,z+.33*s),(.44*s,.012,.02),.0,(0,a,f)) for a in(0,1.05,2.1)]
for x in(-7.6,-6.4): unit(x,-4.9,.0)
unit(8.9,-3.6,-1.25); unit(7.7,-3.6,-1.25); unit(9.2,2.2,-1.25,math.pi/2)
for i,(y,z) in enumerate(((3.4,-1.6),(1.1,-2.9),(-1.2,-1.6),(-3.3,-2.9))): unit(-.65,y,z,-math.pi/2,.85)
for i,(x,z) in enumerate(((-7.7,-2.4),(-5.4,-3.7),(-2.6,-2.4),(-3.9,-6.2),(-6.8,-7.6))): unit(x,4.65,z,0,.85)
for i,(x,z) in enumerate(((3,-3.6),(5.2,-5),(7.6,-3.7),(4.1,-7.6))): unit(x,7.15,z,0,.85)
for x,y,z,b in((-8.6,4.52,0,0),(-1.1,4.52,0,0),(-.78,-.1,0,1),(2.0,7.02,-1.25,0),(9.4,7.02,-1.25,0)): tube(st if b else gr,[(x,y,z-.3),(x,y,z-16)],.07); 
# tanks
def tank(x,y,z,m):
    for a,b in((-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)): beam(dk,(x+a,y+b,z),(x+a,y+b,z+.85),.09)
    for a,b,c,d in((-.5,-.5,.5,-.5),(.5,-.5,.5,.5),(.5,.5,-.5,.5)): beam(dk,(x+a,y+b,z+.1),(x+c,y+d,z+.8),.04)
    box(dk,(x,y,z+.87),(1.3,1.3,.08),.02); lathe(m,(x,y,z+.9),[(.72,0),(.76,.05)]+[(.76+.02*(i%2),.12+i*.12) for i in range(12)]+[(.76,1.6),(.7,1.72),(.3,1.95),(.001,1.98)],44); cyl(dk,(x,y,z+2.9),.18,.08); tube(st,[(x+.8,y,z+1.2),(x+1.0,y,z+1.2),(x+1.0,y,z+.08),(x+2.2,y,z+.08)],.045)
tank(-7.9,-2.2,0,blu); tank(-7.9,-.1,0,gr); tank(8.6,-1.6,-1.25,red)
# stair house with a lamp
box(con2,(5.6,-3.3,.05),(2.3,1.9,2.6),.04); box(con2,(5.6,-3.25,1.4),(2.6,2.3,.14),.04); box(red,(5.3,-2.32,-.2),(.85,.08,1.9),.03); box(dk,(6.35,-2.32,.35),(.55,.06,.5),.03); L=glow('lamp','#ffd08a',14); box(L,(5.3,-2.2,.98),(.3,.16,.12),.03); light((5.3,-1.8,.8),110,'#ffb868',.12)
tube(dk,[(4.7,-3.3,1.4),(4.7,-3.3,3.6)],.03); [beam(st,(4.7-.45+.04*i,-3.3,2.5+.22*i),(4.7+.45-.04*i,-3.3,2.5+.22*i),.025) for i in range(5)]
# the great sign: a neon fish over a bowl
def neon(m,p,r=.055): tube(m,p,r)
pk=glow('pk','#ff2f7a',14); cy=glow('cy','#25e6e0',11); am=glow('am','#ffa53a',12); wh=glow('wh','#ffe9c8',9)
SX=-8.75; bx=lambda u,v:(SX+.28,-u,v)     # u along the wall, v up
box(dk,(SX,-.4,3.6),(.22,7.4,4.4),.05); [beam(st,(SX-.1,y,0),(SX-.1,y,5.8),.12) for y in(-3.7,-1.6,.8,3.0)]; [beam(st,(SX-.1,y,.1),(SX-1.9,y,-.1),.08) for y in(-3.7,.8)]
fish=[(2.9*math.cos(t)*(.92)+.7,3.75+1.05*math.sin(t)*(1 if math.cos(t)>-.6 else .75)) for t in np.linspace(-2.75,2.75,50)]; neon(cy,[bx(*p) for p in fish]+[bx(-2.9,4.95),bx(-2.55,3.75),bx(-2.9,2.6)]+[bx(*fish[0])]); neon(wh,[bx(2.4+.2*math.cos(t),4.0+.2*math.sin(t)) for t in np.linspace(0,6.283,20)]); neon(pk,[bx(1.45+.35*math.cos(t),3.75+.85*math.sin(t)) for t in np.linspace(-1.4,1.4,16)])
for k in range(3): neon(am,[bx(.55-k*.85+.25*math.cos(t),3.75+.5*math.sin(t)) for t in np.linspace(-1.4,1.4,12)])
for k in range(4): neon(pk,[bx(-3.0+k*1.9+.32*math.sin(t*2),1.75+t*.12) for t in np.linspace(0,3.5,10)],.045)
neon(am,[bx(-3.55,1.55),bx(-3.55,5.65),bx(4.35-.7+.1,5.65),bx(3.75,1.55),bx(-3.55,1.55)],.05)
light((-7.3,-1,3.6),420,'#28d8e0',.8); light((-7.2,1.6,2.2),190,'#ff3f86',.6)
# hanging signs out over the gap and the street
def sign(x,y,z,h,m1,m2,ax=0):
    s=(.95,.16) if not ax else (.16,.95); box(dk,(x,y,z),(s[0],s[1],h),.05); o=.11
    q=(lambda u,v:(x+u,y+o,z+v)) if not ax else (lambda u,v:(x+o,y-u,z+v)); neon(m1,[q(-.4,-h/2+.1),q(.4,-h/2+.1),q(.4,h/2-.1),q(-.4,h/2-.1),q(-.4,-h/2+.1)],.035); n=int(h/.85)
    for i in range(n):
        v=-h/2+.55+i*(h-.5)/n; k=(i+int(x*3))%3; neon(m2,[q(.22*math.cos(t),v+.22*math.sin(t)) for t in np.linspace(0,6.283,16)] if k==0 else [q(-.24,v+.2),q(.24,v+.2),q(-.2,v-.2),q(.24,v-.2)] if k==1 else [q(-.24,v-.1),q(0,v+.24),q(.24,v-.1),q(-.24,v-.1)],.035)
    light((x+(.0 if not ax else .9),y+(.9 if not ax else 0),z),110,'#ff5a90' if m1 is pk else '#38dfe0' if m1 is cy else '#ffb050',.3)
sign(-7.0,5.5,-2.6,3.4,pk,am); sign(-3.4,5.6,-4.3,3.8,cy,wh); sign(3.2,8.1,-4.6,3.4,am,pk); sign(7.2,8.1,-3.6,3.0,cy,pk)
# bamboo, washing, plants, clutter
for x in(2.2,4.6): beam(bam,(x,6.0,-1.25),(x,6.0,1.05),.07); 
beam(bam,(2.0,6.0,1.0),(4.8,6.0,1.0),.06); W_=[flat('w%d'%i,c,.9) for i,c in enumerate(('#e9e3d2','#c8473f','#4a80a8','#dcb14c'))]
for i,(x,w_,h) in enumerate(((2.55,.55,.85),(3.2,.6,1.05),(3.85,.5,.75),(4.3,.32,.6))): box(W_[i],(x,6.0,.97-h/2),(w_,.035,h),.012,(R.uniform(-.1,.1),0,0))
pot=flat('pot','#a5563a',.8); lf=flat('lf','#4f8a45',.7)
for x,y,z in((-1.6,-4.9,0),(-2.2,-4.95,0),(-2.9,-4.9,0),(9.3,5.9,-1.25),(9.3,5.1,-1.25)):
    lathe(pot,(x,y,z),[(.17,0),(.24,.36),(.27,.36),(.27,.42),(.2,.4)],20); [beam(lf,(x,y,z+.4),(x+R.uniform(-.35,.35),y+R.uniform(-.35,.35),z+R.uniform(.7,1.1)),.09,.02,.005) for _ in range(12)]
for x,y,z,s in((-4.6,-4.7,0,.6),(-5.2,-4.8,0,.5),(6.0,6.2,-1.25,.6),(6.7,6.1,-1.25,.5),(6.3,6.15,-.65,.45)): box(bam,(x,y,z+s/2),(s,s,s),.02,(0,0,R.uniform(-.3,.3)))
tube(st,[(-5.8,-5.2,.12),(-5.8,3.4,.12),(-5.0,3.4,.12)],.06); tube(gr,[(9.6,4,-1.12),(7.2,4.6,-1.12),(7.2,6.6,-1.12)],.05)
for (a,b,s) in(((-1.0,-4.8,2.2),(4.7,-3.3,3.4),.7),((-8.7,3.0,4.8),(2.2,6.0,1.05),1.3),((-8.7,-3.7,5.6),(4.7,-3.3,3.3),1.6)): tube(dk,[(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t-s*math.sin(math.pi*t)) for t in np.linspace(0,1,24)],.02)
beam(bam,(-1.0,-4.8,0),(-1.0,-4.8,2.3),.08)
# the city below and behind
cit=[block('c%d'%i,c,d,l,pw=1.7) for i,(c,d,l) in enumerate((('#4f6068','#232c36',.5),('#6a565f','#2c222c',.55),('#58635a','#262e2c',.45),('#6d6250','#2c2822',.5)))]; rr=random.Random(12)
for i in range(-7,2):
    for j in range(-8,3):
        x,y=i*4.6-6,j*4.6-4
        if x>-13.5 and y>-9.5: continue
        h=rr.uniform(-9,-3.2) if (x+y)>-30 else rr.uniform(-8,-1); wx,wy=rr.uniform(2.6,3.6),rr.uniform(2.6,3.6); box(cit[(i+j*3)%4],(x,y,h-12),(wx,wy,24),.03); box(con,(x,y,h+.1),(wx+.15,wy+.15,.3),.03)
        for _ in range(3): box(ac if _ else blu,(x+rr.uniform(-1,1),y+rr.uniform(-1,1),h+.5),(.6,.5,.6+rr.random()*.5),.04)
        if rr.random()<.5: m1=[pk,cy,am][rr.randrange(3)]; box(m1,(x+wx/2+.25,y+rr.uniform(-1,1),h-2.2),(.4,.08,2.2),.03)
        if rr.random()<.3: light((x+wx/2+1,y+wy/2+1,h-3),500,['#ff4f8f','#3fe0e0','#ffab4f'][rr.randrange(3)],.5)
gd=Mt('street'); land(gd.done('#15131a',.12,emit=gd.mix(gd.ramp(gd.noise(1.1,6),(.5,0.),(.7,1.)),(0,0,0,1),'#ff8a4a'),pw=.35),-50,-50,20,20,5,lambda X,Y:X*0-19)
man('knuckle',-3.6,.6,.02,'contact',0,0); man('grunt_spike',.55,.6,.2,'recoil',0,0,-.9); man('vex',4.0,.5,-1.23,'windup',0,1); man('reed',7.0,.9,-1.23,'ready',0,1); man('grunt_smoke',2.9,-2.4,-1.23,'impact',1,1); man('grunt_milo',7.4,3.6,-1.23,'idle',1,1); man('grunt_beard',-5.0,-2.6,.02,'idle',0,0); man('grunt_track',-3.9,3.0,.02,'ready',1,0)
sun(70,45,1.5,'#7fa0e8',8); light((-3.5,2.5,5),240,'#ffb070',.6); light((6.0,3.8,4),240,'#ffa878',.6)
shoot('roofs',(-.7,.1,.75),20,'#3f5a94',.5,haze=(104,150,'#54407a',.6),exp=1.45,ink=.5,sat=1.1)
