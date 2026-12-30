from kit import *; import kit; kit.GLOWP=.32
# canyon
m=Mt('rock'); z=m.axis(2); wob=m.noise(.35,6); h=m.mth('ADD',z,m.mth('MULTIPLY',wob,3.)); fr=m.mth('FRACT',m.mth('MULTIPLY',h,.42)); c=m.ramp(fr,(0,'#8c3a22'),(.2,'#c4643a'),(.38,'#e39a62'),(.5,'#a8472b'),(.72,'#d47d4c'),(.9,'#7a3020')); up=m.ramp(m.axis(2,m.g.outputs['Normal']),(.72,0.),(.93,1.)); c=m.mix(up,c,m.mix(m.ramp(m.noise(.9,7),(.4,0.),(.6,1.)),'#d99a64','#b9713f')); c=m.mix(m.ramp(m.noise(3,8,.7),(.35,.5),(.6,0.)),c,'#5a2418'); R1=m.done(c,.95,m.bump(m.noise(2.2,9,.72,(1,1,2.6)),.9,.18))
def f(X,Y):
    d1=-(Y+17.5+3.4*(fbm(X,Y*0+2,7,5)-.5)*2); d2=-(X+31+2*(fbm(X*0+4,Y,6,9)-.5)*2); m1=2.6-np.hypot((X+9)/1.5,Y+13.2); m2=1.9-np.hypot(X+21.5,(Y+8.5)/1.4); d=np.maximum(np.maximum(d1,d2),np.maximum(m1*1.25,m2*1.2)); d=d+(fbm(X,Y,2.6,8)-.5)*3.0
    t=np.clip(d/5.5,0,1); k=6; st=np.floor(t*k)/k+np.clip((t*k%1-.62)/.38,0,1)/k; fl=np.clip(fbm(X,Y,5,14)-.45,0,1)*2.2
    return -15+st*13.5+fl*(1-t)+(fbm(X,Y,1.1,4)-.5)*.5
land(R1,-42,-34,16,14,.17,f)
wm=Mt('w'); riv=lambda X,Y:-14.55+0*X
WA=wm.done(wm.mix(wm.ramp(wm.noise(1.3,8,.7,(.45,1,1)),(.52,0.),(.62,1.)),'#1f7f7c','#dcefe2'),.1,wm.bump(wm.noise(2,6),.5,.1)); land(WA,-42,-34,16,14,1.,riv)
gn=flat('gn','#5f7a3c',.9)
for q in range(130):
    x,y=R.uniform(-34,2),R.uniform(-16,2); zz=float(f(np.array([[x]]),np.array([[y]]))[0,0])
    if zz>-14.2: rock(gn,(x,y,zz+.1),(.3+R.random()*.3,.3+R.random()*.25,.35),q)
# trestle
T1=wood('t1','#7d5636','#2f1d13'); T2=wood('t2','#5f4230','#251811'); ir=paint('iron','#3b3a3c',wear=.9,metal=.6); ra=flat('rail','#a7a19a',.25,.9)
ZR=-.95
for y in(-1.25,1.25): beam(T1,(-24,y,ZR-.28),(24,y,ZR-.28),.32,.4)
for i in range(-46,47): box(T2,(i*.5+R.uniform(-.03,.03),R.uniform(-.06,.06),ZR),(.24,4.0,.17),.03,(0,0,R.uniform(-.03,.03)))
for y in(-.85,.85): beam(ra,(-24,y,ZR+.17),(24,y,ZR+.17),.09,.16)
for x in range(-23,24,3):
    for k in(-1,1):
        beam(T1,(x,k*1.2,ZR-.45),(x,k*3.3,-15),.3); beam(T1,(x,k*.35,ZR-.45),(x,k*.7,-15),.26)
    for j,q in enumerate((-4,-7.6,-11.2)):
        w=1.25+(-q-1.4)*.15; beam(T2,(x,-w-.3,q),(x,w+.3,q),.2)
        for k in(-1,1): beam(T2,(x,k*w,q),(x+3,k*(w+.0),q),.17); 
        for k in(-1,1): beam(T2,(x+.12,k*w,q),(x+.12,-k*(w-.52),q+3.5),.11,.2)
    for k in(-1,1): beam(T2,(x,k*1.7,-4),(x+3,k*1.25,-1.5),.12,.2)
# the train
red=paint('red','#b8452e',wear=.8); blue=paint('blue','#2f6d86',wear=.6); yel=paint('yel','#d9a032',wear=.6); gr=paint('gr','#5d6b58',wear=.7); dk=paint('dk','#2d2b2e',wear=.7,metal=.4); pl=wood('pl','#a5793f','#4f3420',(.7,7,7)); tarp=flat('tarp','#6f7d55',.9); steel=flat('steel','#99989a',.35,.8); hz=flat('hz','#efc23a',.5)
def truck(x):
    box(dk,(x,0,ZR+.55),(1.9,1.9,.22),.05)
    for y in(-.98,.98): box(dk,(x,y,ZR+.5),(1.9,.16,.34),.06); [cyl(steel,(x+q,y*1.06,ZR+.5),.13,.12,(math.pi/2,0,0),16) for q in(-.55,.55)]
    for q in(-.55,.55): [cyl(dk,(x+q,y,ZR+.5),.42,.13,(math.pi/2,0,0),28) for y in(-.85,.85)]
def frame(a,b):
    box(dk,((a+b)/2,0,-.12),(b-a,3.1,.24),.04); box(dk,((a+b)/2,0,-.34),(b-a-.6,.6,.35),.04); truck(a+1.2); truck(b-1.2)
    for y in(-1.56,1.56): box(gr,((a+b)/2,y,-.14),(b-a,.07,.32),.02); [box(steel,(a+.4+i*.62,y*1.02,-.14),(.07,.06,.26),.01) for i in range(int((b-a-.6)/.62))]
    for x in(a,b): cyl(dk,(x,0,-.25),.12,.9,(0,math.pi/2,0),16); box(dk,(x,0,-.25),(.36,.34,.3),.08); tube(dk,[(x-.4,.4,-.25),(x-.2,.42,-.5),(x+.2,.42,-.5),(x+.4,.4,-.25)],.035)
frame(-9.4,-3.2); frame(-2.3,4.0); frame(4.9,11.2)
# box car
box(red,(-6.3,0,1.35),(6.1,3.0,2.7),.05)
for i in range(16):
    for y in(-1.53,1.53): box(red,(-9.15+i*.38,y,1.35),(.1,.09,2.6),.03)
for i in range(7): box(red,(-3.22,-1.3+i*.43,1.35),(.09,.1,2.6),.03)
box(yel,(-6.2,1.6,1.3),(1.7,.09,2.35),.03); [box(dk,(-6.2,1.66,z),(1.6,.05,.07),.01) for z in(.4,1.3,2.2)]; box(dk,(-6.2,1.62,2.55),(3.6,.12,.1),.02); box(steel,(-5.55,1.7,1.3),(.07,.07,.7),.02)
rf=paint('roof','#8d8a80',wear=.9,rough=.5); box(rf,(-6.3,0,2.76),(6.25,3.15,.12),.04); [box(rf,(-9.2+i*.725,0,2.85),(.07,3.12,.08),.02) for i in range(9)]; [box(pl,(-6.3,y,2.9),(6.2,.19,.05),.012) for y in(-.22,0,.22)]
for z_ in np.arange(.2,2.7,.32): beam(steel,(-3.14,.95,z_),(-3.14,1.35,z_),.035)
# flat car: planks and a load
for i in range(21): box(pl,(-2.15+i*.3,0,.03),(.285,3.05,.07),.015,(0,0,R.uniform(-.006,.006)))
def crate(x,y,z,s,r=0):
    c=wood('cr%f%f'%(x,y),'#b98a4c','#6b4726',(5,5,.8)); box(c,(x,y,z+s/2),(s*.94,)*3,.02,(0,0,r)); h=s/2
    for q in(-1,1):
        for p in(-1,1): box(c,(x+q*h*.92*math.cos(r)-p*h*.92*math.sin(r)*1,y+q*h*.92*math.sin(r)+p*h*.92*math.cos(r),z+h),(.11,.11,s),.015,(0,0,r))
    for q in(.07,s-.07): [box(c,(x-math.sin(r)*p*h*.95,y+math.cos(r)*p*h*.95,z+q),(s,.09,.12),.015,(0,0,r)) for p in(-1,1)]; [box(c,(x+math.cos(r)*p*h*.95,y+math.sin(r)*p*h*.95,z+q),(.09,s,.12),.015,(0,0,r)) for p in(-1,1)]
crate(3.2,-.8,.07,1.15,.06); crate(3.25,.55,.07,.95,-.1); crate(3.2,-.75,1.22,.8,.3); crate(-1.7,-1.0,.07,.8,.1)
for i,(y,zz) in enumerate(((1.12,.3),(.72,.3),(.92,.65))): pass
for q in(-1.4,1.4): [cyl(steel,(x,q,.45),.045,.85) for x in(-2.0,.0,2.1)]
tube(hz,[(x,1.4,.78-.13*math.sin(math.pi*((x+2)%2.05)/2.05)) for x in np.arange(-2,2.1,.1)],.028)
# tank car
TK=paint('tank','#d8cdb4',wear=.75,rough=.35); a,b,r=5.2,10.9,1.38
lathe(TK,((a+b)/2,0,1.45),[(.001,-(b-a)/2-.35),(r*.45,-(b-a)/2-.3),(r*.8,-(b-a)/2-.16),(r*.97,-(b-a)/2+.05)]+[(r,-(b-a)/2+.2),(r,(b-a)/2-.2)]+[(r*.97,(b-a)/2-.05),(r*.8,(b-a)/2+.16),(r*.45,(b-a)/2+.3),(.001,(b-a)/2+.35)],56,(0,math.pi/2,0))
for x in np.arange(a+.5,b,.95): lathe(dk if int(x*10)%2 else TK,(x,0,1.45),[(r+.0,-.05),(r+.035,-.05),(r+.035,.05),(r,.05)],56,(0,math.pi/2,0))
lathe(red,((a+b)/2-1.5,0,1.45),[(r+.006,-.35),(r+.012,-.35),(r+.012,.35),(r+.006,.35)],56,(0,math.pi/2,0)); cyl(dk,(8,0,3.0),.42,.5); cyl(steel,(8,0,3.28),.46,.08); box(dk,(8,0,2.86),(5.2,.8,.05),.01)
for x in(5.6,8,10.4): beam(dk,(x,-.6,2.86),(x,-1.1,2.45),.05); beam(dk,(x,.6,2.86),(x,1.1,2.45),.05)
for y in(-.42,.42): tube(steel,[(5.4,y,2.9),(5.4,y,3.5),(7.4,y,3.5),(7.4,y,2.9)],.025)
# signal gantry coming up
for y in(-2.6,2.6): beam(ir,(12.6,y,-1),(12.6,y,5.2),.2); beam(T1,(12.6,y,-1.3),(12.6,y*.5,-1.3),.3)
for zz in(4.7,5.2): beam(ir,(12.6,-2.7,zz),(12.6,2.7,zz),.14)
for i in range(7): beam(ir,(12.6,-2.6+i*.74,4.7),(12.6,-2.6+(i+1)*.74,5.2),.06)
# people: a pass across the coupling
man('knuckle',-6.6,0,2.92,'contact',0,0); man('vex',-.4,.9,.08,'windup',1,0); man('reed',1.7,-.55,.08,'ready',0,1); man('grunt_spike',-3.1,.0,2.6,'recoil',0,0,-.7); man('grunt_smoke',1.7,.95,.08,'impact',1,1); man('grunt_milo',7.0,0,2.9,'stagger',1,1); man('grunt_beard',9.4,0,2.9,'impact',1,1); man('grunt_chain',-8.3,-.5,2.85,'down',0,0)
sun(152,17,6.2,'#ffb066',1.2); sun(-60,50,.7,'#7f9fe0',30)
shoot('train',(.4,.2,1.45),18.6,'#8fa6da',.85,haze=(100,150,'#f0b48c',.5),exp=1.2,sat=1.12)
