from kit import *; import kit; kit.GLOWP=.3
crack=lambda X:1.1*np.sin(X*.42+.6)+.45*np.sin(X*1.3)+.2*np.sin(X*3.1)+.35
def f(X,Y):
    y0=crack(X)+.9; hw=.8+.3*np.sin(X*.55+1)+.32*(fbm(X,Y,1.1,3)-.5); d=np.abs(Y-y0)-hw; b=np.abs(Y-(y0-.5*X+9))-.22; top=(fbm(X,Y,5,1)-.5)*.55+(fbm(X,Y,.8,6)-.5)*.10; ridge=np.clip((-Y-4.6+.6*np.sin(X*.7))/3.5,0,1)**1.3*5.2*(.55+fbm(X,Y,3,11)); ridge+=np.clip((-X-7.4+.5*np.sin(Y))/3,0,1)**1.3*4*(.5+fbm(X,Y,2.5,12)); wall=np.clip(-d/.22,0,1); return top+ridge-wall*(7+3*fbm(X,Y,.7,5))
m=Mt('ice'); nz=m.axis(2,m.g.outputs['Normal']); z=m.axis(2); sn=m.ramp(nz,(.5,0.),(.8,1.)); deep=m.ramp(m.mth('ADD',m.mth('MULTIPLY',z,.12),1.),(.1,'#04384e'),(.6,'#0f87a6'),(.97,'#7fd6e2')); c=m.mix(sn,m.mix(m.ramp(m.noise(1.5,8,.7,(.6,.6,3)),(.4,0.),(.62,1.)),deep,'#bdeef0'),m.mix(m.ramp(m.noise(.6,7),(.4,0.),(.62,1.)),'#e8f0f5','#b5cfe0')); em=m.ramp(m.mth('ADD',m.mth('MULTIPLY',z,.14),1.),(.2,'#02212e'),(.75,'#0b7f9c'),(.95,'#000000')); I=m.done(c,m.mix(sn,(.18,)*3+(1,),(.75,)*3+(1,)),m.bump(m.noise(3,9,.7),.35,.08,m.bump(m.noise(.9,6,.6,(1,5,1)),.4,.12)),emit=em,pw=.55)
land(I,-17,-15,16,15,.085,f)
al=paint('alu','#c9cdd0',rust='#8d9499',wear=.02,rough=.3,metal=.55,chip='#f2f2f2',streak=False); red=paint('stripe','#c23b2c',wear=.45,rough=.35,streak=False); dk=flat('dk','#22252b',.5,.3); inn=flat('in','#4a4f52',.8); win=glow('win','#ffb45c',2.2); dw=flat('dw','#0d141b',.1); org=flat('org','#e8672a',.7); seat=flat('seat','#35607a',.9); st=flat('st','#8c9196',.3,.8)
def fus(cx,cy,cz,L,r,yaw,taper=0,lit=1,pitch=0):
    e=bpy.data.objects.new('e',None); col.objects.link(e); e.location=(cx,-cy,cz); e.rotation_euler=(0,pitch,-yaw); K=[]
    n=int(L/.36); prof=[]
    for i in range(n+1): t=i/n; q=r*(1-taper*t**1.6); prof+=[(q,-L/2+L*t)]
    o=lathe(al,(0,0,0),prof,64,(0,math.pi/2,0)); s=o.modifiers.new('s','SOLIDIFY'); s.thickness=.09; s.offset=-1; K.append(o)
    for i in range(0,n+1,3): t=i/n; q=r*(1-taper*t**1.6); K.append(lathe(st,(-L/2+L*t,0,0),[(q-.13,-.03),(q+.014,-.03),(q+.014,.03),(q-.13,.03)],64,(0,math.pi/2,0),close=True))
    N=int((L-.7)/.62)
    for i in range(N):
        x=-L/2+.55+i*.62; t=(x+L/2)/L; q=r*(1-taper*t**1.6)
        for a in(.42,): K.append(box(dk,(x,q*math.cos(a),q*math.sin(a)),(.32,.07,.4),.09,(a,0,0),4)); K.append(box(win if lit and (i*7)%3 else dw,(x,(q+.02)*math.cos(a),(q+.02)*math.sin(a)),(.23,.06,.3),.07,(a,0,0),4))
    for a,h,mt in((.05,.16,red),(-.12,.06,red)):
        for i in range(n): t=(i+.5)/n; q=r*(1-taper*t**1.6); K.append(box(mt,(-L/2+L*t,(q+.003)*math.cos(a),(q+.003)*math.sin(a)),(L/n+.02,.03,h),.0,(a,0,0)))
    K.append(box(inn,(0,0,-r*.45),(L*.97,r*1.6,.08),.02))
    for o in K: o.parent=e
    return e
e=fus(-3.6,-1.55,1.0,6.2,1.42,.08,0,1,.03); 
nose=lathe(al,(-6.72,-1.3,1.12),[(1.42,0),(1.38,.5),(1.2,1.1),(.85,1.6),(.4,1.95),(.001,2.05)],56,(0,-math.pi/2,.08)); box(dw,(-8.05,-.82,1.75),(.55,.7,.3),.08,(0,.5,.5)); 
# torn rim and spilled seats
for i in range(26): a=i/26*6.283; rr=1.42; beam(al if i%3 else dk,(-.5,-1.8+rr*math.cos(a),.93+rr*math.sin(a)),(-.5+R.uniform(.15,.75),-1.8+rr*(1+R.uniform(-.12,.16))*math.cos(a),.93+rr*(1+R.uniform(-.1,.15))*math.sin(a)),R.uniform(.12,.3),.03,.005)
for i in range(6): a=R.uniform(0,6.28); tube([dk,org,st][i%3],[(-.6,-1.8+math.cos(a),.9+math.sin(a)),(-.1,-1.8+.9*math.cos(a),.75+.9*math.sin(a)),(.4,-1.8+.8*math.cos(a+.2),.3+.7*math.sin(a))],.022)
def st_(x,y,z,r,l=0): 
    e=bpy.data.objects.new('e',None); col.objects.link(e); e.location=(x,-y,z); e.rotation_euler=(l,0,-r)
    for o in(box(seat,(0,0,.38),(.52,.5,.16),.06,seg=3),box(seat,(-.24,0,.78),(.15,.5,.75),.07,(0,-.12,0),3),box(org,(-.24,0,1.12),(.17,.36,.16),.05,(0,-.12,0)),box(st,(0,-.2,.16),(.4,.05,.3),.01),box(st,(0,.2,.16),(.4,.05,.3),.01)): o.parent=e
st_(.9,-2.6,.1,.5); st_(1.7,-3.1,.1,-.9,1.4); st_(-.1,2.9,0,2.2)
# tail half across the crack
fus(6.3,-2.3,1.15,4.6,1.4,-.28,.62,1,-.1); beam(red,(7.3,-2.6,1.8),(9.0,-3.1,4.7),1.7,.16,.05); beam(red,(8.0,-2.8,2.0),(9.1,-3.05,3.6),1.1,.15,.05); beam(al,(7.9,-2.7,1.6),(8.9,-.2,1.9),1.0,.12,.04)
for i in range(18): a=i/18*6.283; beam(al,(4.1,-1.68+1.4*math.cos(a),.92+1.4*math.sin(a)),(4.1-R.uniform(.1,.6),-1.65+1.45*math.cos(a),.92+1.45*math.sin(a)),R.uniform(.12,.28),.03,.005)
# a wing as a bridge over the crack
W1=[(-2.9,.1,.42),(-1.6,5.9,.5)]; 
me=bpy.data.meshes.new('wing'); V=[]; 
for (y,x0,x1,t,z) in((-.4,-4.6,-1.7,.30,.62),(2.4,-3.7,-1.3,.22,.5),(5.8,-2.6,-1.0,.12,.42)):
    for s in range(12): q=s/11; th=t*(math.sin(math.pi*q**.6)); V+= [(x0+(x1-x0)*q,-y,z+th)]
    for s in range(12): q=1-s/11; V+=[(x0+(x1-x0)*q,-y,z-.08*math.sin(math.pi*q))]
F=[(j*24+i,j*24+(i+1)%24,(j+1)*24+(i+1)%24,(j+1)*24+i) for j in range(2) for i in range(24)]+[tuple(range(48,72)),tuple(range(23,-1,-1))]; me.from_pydata(V,[],F); _o=kit._add(me,al,.02); 
beam(red,(-3.0,3.3,.74),(-1.35,3.3,.62),.5,.03,.0); [beam(dk,(-3.9+.42*y*.5,y,.86-.07*y*.4),(-1.62+.1*y,y,.62),.02,.02,0) for y in(.7,1.7,2.7,4.2,5)]
cyl(dk,(-3.55,1.75,.62),.5,1.5,(0,math.pi/2,0)); lathe(al,(-3.5,1.75,.62),[(.52,-.7),(.62,-.45),(.6,.3),(.42,.8)],40,(0,math.pi/2,0)); [beam(st,(-4.35,1.75,.62),(-4.4,1.75+1.05*math.cos(a),.62+1.05*math.sin(a)),.2,.05,.02) for a in(.4,2.5,4.6)]; cyl(red,(-4.4,1.75,.62),.18,.35,(0,-math.pi/2,0),r2=.05)
# camp: tent, crates, drums, lamps
tent=Mt('tent'); TM=tent.done('#e0702c',.8,tent.bump(tent.noise(3,5),.4,.05),emit='#ff7a24',pw=.55)
lathe(TM,(4.4,4.7,0),[(1.35,-.1),(1.33,.35),(1.12,.85),(.7,1.2),(.001,1.35)],7); [tube(dk,[(4.4+1.36*math.cos(a)*math.cos(t),4.7+1.36*math.sin(a)*math.cos(t),1.37*math.sin(t)) for t in np.linspace(0,1.57,14)],.025) for a in np.arange(7)*2*math.pi/7]; box(glow('td','#ffd08a',3),(5.2,5.75,.45),(.6,.06,.75),.1,(-.25,0,-.6),4)
bl=paint('bl','#2f6f9a',wear=.4,streak=False)
for x,y,mm in((6.3,3.9,bl),(6.95,3.6,org),(6.75,4.35,bl)): cyl(mm,(x,y,.48),.3,.95); [lathe(mm,(x,y,q),[(.30,-.03),(.33,0),(.30,.03)],28) for q in(.3,.65)]
for x,y,z_,r_ in((-6.3,3.9,.3,.2),(-5.6,4.4,.3,-.3),(-6.0,4.0,.85,.5)): box(org if z_>.5 else bl,(x,y,z_),(.85,.6,.5),.06,(0,0,r_),3); [box(dk,(x,y,z_+q),(.87,.62,.04),.01,(0,0,r_)) for q in(-.12,.12)]
for i,(x,y,s) in enumerate(((-9,3,(1.3,1,.9)),(9.6,1.8,(1.5,1.2,1.4)),(2.2,-5.2,(1.2,.9,1.1)),(8.8,6,(1,.8,.6)),(-7.8,6.4,(.9,.8,.6)),(.6,5.6,(.45,.4,.3)),(2.6,1.0,(.3,.3,.22)),(-4.6,-5,(1,1,1.3)))): rock(I,(x,y,.1),s,i+4)
fl=glow('flare','#ff3a2a',40); beam(fl,(.6,3.9,.02),(.85,3.75,.3),.06,.06,.01); light((.8,3.7,.6),120,'#ff4030',.15); light((4.4,4.7,.7),40,'#ff9a50'); light((-3,-1.6,1.4),120,'#ffb060'); light((.3,-1.8,1.2),60,'#ffb060'); light((5.6,-1.9,1.2),60,'#ffb060')
for i,x in enumerate((-6,-3,0,3,6)): light((x,float(crack(np.array(x)))+.9,-2.2),90,'#28d8ff',.4)
man('knuckle',-.8,-.35,.08,'follow',0,0) if 0 else None
man('sledge',-1.9,3.55,.66,'contact',0,1) if 0 else None
man('knuckle',-2.45,1.0,.74,'contact',0,1); man('grunt_spike',-2.0,3.2,1.0,'recoil',0,1,.8); man('vex',-1.0,5.3,.1,'windup',0,0); man('reed',2.9,3.7,.08,'ready',1,1); man('grunt_smoke',1.9,-1.6,.08,'impact',0,1); man('grunt_milo',3.2,-.55,.08,'stagger',0,1); man('grunt_beard',-5.6,5.6,.08,'idle',1,0); man('grunt_track',6.4,1.0,.1,'ready',1,1)
sun(-165,24,5.6,'#ffcfa6',1.5); sun(40,55,.8,'#5f86d8',40)
shoot('ice',(-.2,.9,.5),17.5,'#7fa6de',.62,haze=(94,103,'#8fb4e0',.35),exp=1.22,ink=.5,sat=1.0)
