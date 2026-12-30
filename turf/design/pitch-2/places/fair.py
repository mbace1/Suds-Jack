from kit import *; import kit; kit.GLOWP=.32
m=Mt('gnd'); b=m.noise(.45,6); wet=m.ramp(b,(.47,0.),(.56,1.)); v=m.n('ShaderNodeTexVoronoi',feature='DISTANCE_TO_EDGE'); m.put(v.inputs['Vector'],m.g.outputs['Position']); v.inputs['Scale'].default_value=3.2; j=m.ramp(v.outputs[0],(.0,1.),(.05,0.)); c=m.mix(j,m.mix(m.ramp(m.noise(2,7),(.35,0.),(.65,1.)),'#4a4350','#6d6068'),'#17131c'); G=m.done(m.mix(m.mth('MULTIPLY',wet,.55),c,'#17141f'),m.mix(wet,(.75,)*3+(1,),(.04,)*3+(1,)),m.bump(m.mth('MULTIPLY',j,m.mth('SUBTRACT',1.,wet)),-.5,.04)); land(G,-22,-22,22,22,1,lambda X,Y:X*0-.55)
cream=paint('cream','#efe0bd',wear=-.25,streak=False,rough=.3); red=paint('red','#c8322f',wear=-.25,streak=False,rough=.28); teal=paint('teal','#1f8a8a',wear=-.25,streak=False,rough=.28); gold=paint('gold','#d9a23a',rust='#6b4218',wear=-.2,streak=False,rough=.25,metal=.7); pink=paint('pink','#e07a9a',wear=-.25,streak=False,rough=.28); vio=paint('vio','#6a4fa8',wear=-.25,streak=False,rough=.28); dk=flat('dk','#241d2b',.5,.4); st=flat('st','#8b8894',.3,.8)
W1=glow('b1','#ffd489',9); W2=glow('b2','#ff5a86',8); W3=glow('b3','#5fe6e0',7); 
# the turning floor
PR=6.3; lathe(dk,(0,0,-.35),[(PR+.1,-.25),(PR+.1,.2),(PR-.3,.22)],96); lathe(gold,(0,0,-.02),[(PR-.05,-.12),(PR+.14,-.1),(PR+.16,.0),(PR+.02,.05),(PR-.08,.03)],120)
N=24
def wedge(mat,r0,r1,a0,a1,z,h=.06):
    n=8; A=[a0+(a1-a0)*i/n for i in range(n+1)]; V=[(r*math.cos(a),r*math.sin(a),q) for q in(z-h,z) for r in(r0,r1) for a in A]; k=n+1; F=[]
    for i in range(n): F+=[(2*k+i,3*k+i,3*k+i+1,2*k+i+1),(k+i,k+i+1,3*k+i+1,3*k+i)]
    me=bpy.data.meshes.new('w'); me.from_pydata(V,[],F); me.update(); o=kit._add(me,mat); return o
for i in range(N):
    a=i/N*2*math.pi; g=.012; wedge(cream if i%2 else red,3.9,PR-.06,a+g*.6,a+2*math.pi/N-g*.6,.0)
for i in range(12): a=i/12*2*math.pi; wedge(teal if i%2 else cream,1.65,3.84,a+.012,a+math.pi/6-.012,.0)
lathe(gold,(0,0,0),[(3.8,-.02),(3.83,.015),(3.91,.015),(3.94,-.02)],96); 
for i in range(72): a=i/72*2*math.pi; ball(W1 if i%2 else W2,((PR+.2)*math.cos(a),(PR+.2)*math.sin(a),-.12),.07,8)
# hub: teapot
lathe(red,(0,0,0),[(1.6,0),(1.62,.14),(1.45,.22),(1.2,.3)],72); lathe(cream,(0,0,0),[(.75,.28),(1.12,.5),(1.42,.95),(1.5,1.4),(1.36,1.9),(1.0,2.28),(.7,2.42),(.72,2.5)],72); lathe(red,(0,0,0),[(1.505,1.12),(1.53,1.18),(1.53,1.5),(1.49,1.56)],72); lathe(gold,(0,0,0),[(.74,2.44),(.84,2.5),(.8,2.58),(.55,2.8),(.25,2.95),(.12,3.0)],60); ball(gold,(0,0,3.13),.2)
tube(cream,[(1.3,.0,.95),(1.7,.0,1.05),(2.0,.0,1.45),(2.15,.0,1.95),(2.4,.0,2.25)],.2); tube(gold,[(2.36,0,2.2),(2.46,0,2.32)],.23); tube(gold,[(-1.2+.0,0,2.0)]+[(-1.45-.75*math.sin(t),0,1.4+.62*math.cos(t)) for t in np.linspace(.1,3.0,16)]+[(-1.2,0,.75)],.11)
for i in range(16): a=i/16*6.283; ball(W1,(1.55*math.cos(a),1.55*math.sin(a),1.34),.06,8)
# cups
def cup(x,y,a,t):
    lathe(cream,(x,y,.0),[(.001,.02),(1.15,.02),(1.28,.1),(1.3,.15),(1.12,.13),(.9,.1),(.4,.1)],64); lathe(gold,(x,y,0),[(1.27,.1),(1.32,.13),(1.3,.17),(1.25,.15)],64)
    lathe(t,(x,y,0),[(.42,.1),(.5,.16),(.72,.3),(.93,.62),(1.0,1.0),(1.03,1.12),(.97,1.12),(.92,.95),(.84,.66),(.62,.42),(.001,.4)],64); lathe(cream,(x,y,0),[(1.0,1.0),(1.05,1.08),(1.06,1.14),(1.0,1.17),(.95,1.13)],64); lathe(cream,(x,y,0),[(.945,.62),(.985,.66),(1.0,.82),(.985,.84)],64)
    for i in range(8): b=i/8*6.283+a; ball(gold,(x+.985*math.cos(b),y+.985*math.sin(b),.74),.075,8)
    cyl(gold,(x,y,.62),.06,.5); lathe(gold,(x,y,.88),[(.3,-.03),(.34,0),(.3,.03),(.27,0)],36,close=True); lathe(dk,(x,y,0),[(.62,.42),(.8,.62),(.6,.62),(.001,.6)],48)
    c,s=math.cos(a),math.sin(a); tube(t,[(x+c*q,y+s*q,z) for q,z in((.95,.95),(1.2,.98),(1.38,.85),(1.4,.65),(1.25,.48),(.88,.45))],.07)
cup(-3.6,3.0,2.5,teal); cup(4.5,-2.0,.2,pink); cup(-1.6,-4.6,-1.2,vio); cup(3.5,3.6,.9,red) ; cup(-4.75,-1.4,3.4,pink)
# canopy posts at the back only, strings of lamps
def string(a,b,sag,n,ms):
    P_=[(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t-sag*math.sin(math.pi*t)) for t in np.linspace(0,1,n)]; tube(dk,P_,.018)
    for i,p in enumerate(P_[1:-1]): ball(ms[i%len(ms)],(p[0],p[1],p[2]-.1),.085,8)
posts=[(-7.6,4.6),(-7.8,-1.8),(-4.4,-7.4),(1.8,-7.8),(7.4,-5.2)]
for x,y in posts:
    cyl(cream,(x,y,1.7),.13,4.5); [lathe(red,(x,y,-.3+i*.72),[(.135,0),(.14,.0),(.14,.33),(.135,.33)],20) for i in range(6)]; ball(gold,(x,y,4.1),.22); lathe(gold,(x,y,-.5),[(.4,0),(.38,.15),(.2,.3)],24); light((x*.93,y*.93,3.6),70,'#ffb45e',.2)
for a,b in zip(posts,posts[1:]): string((*a,3.95),(*b,3.95),1.0,20,[W1,W2,W1,W3])
# big wheel behind, only its foot in the picture
cx,cy,cz,wr=-7.6,-8.9,5.2,6.6; ax=np.array([math.sqrt(.5),math.sqrt(.5)*1.0])
pt=lambda a,r,o=0:(cx+ax[0]*r*math.cos(a)*1-ax[1]*o*-1*0+o*.7,cy-ax[1]*r*math.cos(a)+o*.7,cz+r*math.sin(a))
for o in(-.5,.5):
    tube(st,[pt(a,wr,o) for a in np.linspace(0,6.2832,97)],.09); tube(st,[pt(a,wr*.72,o) for a in np.linspace(0,6.2832,97)],.05)
    for i in range(16): a=i/16*6.283; beam(st,pt(a,.3,o),pt(a,wr,o),.07); 
    for i in range(96): ball([W2,W1,W3,W1][i//6%4],pt(i/96*6.283,wr+.12,o),.09,6)
cb=[red,teal,cream,vio,pink]
for i in range(16):
    a=i/16*6.283; x,y,z=pt(a,wr); lathe(cb[i%5],(x,y,z-.9),[(.35,-.55),(.6,-.4),(.66,.1),(.62,.12)],24); lathe(cb[(i+1)%5],(x,y,z-.9),[(.8,.72),(.5,.95),(.001,1.12)],24); [beam(gold,(x+q*.5,y+q*.5*(-1),z-.8),(x+q*.5,y+q*.5*(-1),z-.15),.04) for q in(-1,1)]
for q in(-1,1): beam(red,(cx+.5,cy+.5,cz),(cx+q*3.2+1,cy-q*3.2+1,-.5),.3)
# booths, striped
def booth(x,y,r,w,t):
    e=bpy.data.objects.new('e',None); col.objects.link(e); e.location=(x,-y,-.55); e.rotation_euler=(0,0,-r); K=[]
    K.append(box(t,(0,0,.55),(w,1.6,1.1),.05)); K.append(box(cream,(0,.85,1.14),(w+.2,.35,.1),.03)); K.append(box(dk,(0,-.7,1.7),(w,.15,2.2),.03)); K.append(box(glow('in','#ffb765',1.6),(0,-.6,1.85),(w-.3,.05,1.1),.02))
    [K.append(box(gold,(q*w/2.05,.7,1.75),(.09,.09,1.3),.02)) for q in(-1,1)]; n=int(w/.42)
    for i in range(n): q=-w/2-.1+(i+.5)*(w+.2)/n; K.append(box(cream if i%2 else t,(q,.25,2.62),((w+.2)/n-.01,2.5,.07),.02,(.33,0,0))); K.append(box(cream if i%2 else t,(q,1.42,2.08),((w+.2)/n-.01,.05,.34),.02)); K.append(ball(W1,(q,1.5,1.9),.06,8))
    for i in range(int(w/.5)): K.append(ball([pink,teal,W3,vio,red][i%5],(-w/2+.4+i*.5,-.35,2.0+.2*(i%2)),.2,12)); K.append(ball([vio,red,pink][i%3],(-w/2+.4+i*.5,-.2,1.32),.17,12))
    for o in K: o.parent=e
    light((x+math.sin(-r)*-1.2,y+math.cos(r)*1.2,1.4),90,'#ffb060',.3)
booth(4.6,-8.9,0,3.6,teal); booth(-1.4,-9.3,0,3.4,red); booth(-9.4,1.5,-math.pi/2,3.6,vio); booth(9.6,-6.9,0,3,pink); booth(-9.2,6.6,-math.pi/2,3.2,red)
# loose things
for i in range(70): a=R.uniform(0,6.28); q=R.uniform(6.8,10); box([cream,red,teal,pink][i%4],(q*math.cos(a),q*math.sin(a),-.53),(.2,.14,.015),.0,(0,0,R.uniform(0,6)))
for x,y in((6.9,3.6),(3.0,7.4)): 
    for k in(-1,1): beam(dk,(x+k*.45,y-k*.4,-.5),(x+k*.45,y-k*.4,.45),.07)
    beam(red,(x-.5,y+.45,.32),(x+.5,y-.45,.32),.08,.28); beam(cream,(x-.17,y+.15,.32),(x+.17,y-.15,.32),.085,.285)
light((0,0,4.5),420,'#ffb876',.6); light((5,5,4.5),160,'#ff6f9a',.6); light((-5,5,4),160,'#4fd6e0',.6); light((4,-5,3.5),160,'#ffc27a',.5); light((-6,-6,5),380,'#ff78a8',.8)
man('knuckle',-.9,3.2,.02,'contact',0,0); man('grunt_spike',1.0,3.2,.5,'recoil',0,0,-.8); man('vex',3.3,.9,.02,'windup',1,0) ; man('reed',.9,5.4,.02,'ready',0,1); man('grunt_smoke',4.45,-1.95,.62,'impact',0,1); man('grunt_milo',2.4,-3.7,.02,'stagger',0,1); man('grunt_beard',-3.6,-3.2,.02,'ready',0,0); man('grunt_track',-1.7,5.2,.02,'impact',1,1)
sun(60,50,.5,'#5a6fd0',30)
shoot('fair',(-.1,-.7,.8),18.2,'#3b3f86',.42,haze=(95,108,'#3a2a5c',.55),exp=1.35,ink=.5,sat=1.08)
