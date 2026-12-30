"""The 90s New York sets (nyc.py): materials, shapes and the grade. World: one tile is
one unit, x down-right on the screen, y down-left, z up. Needs bpy, numpy, scipy, OpenEXR."""
import bpy,math,os,random,sys,json
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from mathutils import Vector
W,H=[int(v) for v in os.environ.get('RES','768x512').split('x')]; SMP=int(os.environ.get('SMP','14')); HERE=os.environ.get('CITY_TMP','/tmp')
R=random.Random(3); bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; col=bpy.context.collection
def lin(h): return tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 if int(h[i:i+2],16)>10 else int(h[i:i+2],16)/3294 for i in(1,3,5))+(1,)
WRAP=float(os.environ.get('WRAP','0'))
class Mt:
    def __init__(s,n):
        s.m=bpy.data.materials.new(n); s.m.use_nodes=True; s.t=s.m.node_tree; s.b=s.t.nodes['Principled BSDF']; s.o=s.n('ShaderNodeTexCoord').outputs['Object']; s.g=s.n('ShaderNodeNewGeometry')
        if WRAP:
            q=s.n('ShaderNodeSeparateXYZ'); s.t.links.new(s.g.outputs['Position'],q.inputs[0]); pp=s.n('ShaderNodeMath',operation='PINGPONG'); s.t.links.new(q.outputs[0],pp.inputs[0]); pp.inputs[1].default_value=WRAP/2; c=s.n('ShaderNodeCombineXYZ')
            for i,o in enumerate((pp.outputs[0],q.outputs[1],q.outputs[2])): s.t.links.new(o,c.inputs[i])
            class G: pass
            g=G(); g.outputs={'Position':c.outputs[0],'Normal':s.g.outputs['Normal']}; s.g=g
    def n(s,k,**kw):
        q=s.t.nodes.new(k)
        for a,v in kw.items(): setattr(q,a,v)
        return q
    def put(s,k,v):
        if hasattr(v,'is_output'): s.t.links.new(v,k)
        else: k.default_value=lin(v) if isinstance(v,str) else v
    def noise(s,sc_,d=6,r=.6,st=None,at=None):
        q=s.n('ShaderNodeTexNoise'); c=at or s.g.outputs['Position']
        if st: m=s.n('ShaderNodeMapping'); m.inputs['Scale'].default_value=st; s.put(m.inputs[0],c); c=m.outputs[0]
        s.put(q.inputs['Vector'],c); q.inputs['Scale'].default_value=sc_; q.inputs['Detail'].default_value=d; q.inputs['Roughness'].default_value=r; return q.outputs[0]
    def ramp(s,v,*st):
        q=s.n('ShaderNodeValToRGB'); s.put(q.inputs[0],v); e=q.color_ramp.elements
        while len(e)<len(st): e.new(.5)
        for el,(p,c) in zip(e,st): el.position=p; el.color=lin(c) if isinstance(c,str) else (c,c,c,1)
        return q.outputs[0]
    def mix(s,f,a,b,how='MIX'): q=s.n('ShaderNodeMix',data_type='RGBA',blend_type=how); s.put(q.inputs[0],f); s.put(q.inputs[6],a); s.put(q.inputs[7],b); return q.outputs[2]
    def mth(s,op,a,b=0.): q=s.n('ShaderNodeMath',operation=op); s.put(q.inputs[0],a); s.put(q.inputs[1],b); return q.outputs[0]
    def axis(s,i,src=None): q=s.n('ShaderNodeSeparateXYZ'); s.put(q.inputs[0],src or s.g.outputs['Position']); return q.outputs[i]
    def edge(s,r=.05):
        b=s.n('ShaderNodeBevel',samples=4); b.inputs[0].default_value=r; d=s.n('ShaderNodeVectorMath',operation='DOT_PRODUCT'); s.put(d.inputs[0],b.outputs[0]); s.put(d.inputs[1],s.g.outputs['Normal']); return s.ramp(d.outputs['Value'],(.80,1.),(.97,0.))
    def bump(s,h,k,d=.05,base=None):
        q=s.n('ShaderNodeBump'); s.put(q.inputs['Height'],h); q.inputs['Strength'].default_value=k; q.inputs['Distance'].default_value=d
        if base: s.put(q.inputs['Normal'],base)
        return q.outputs[0]
    def done(s,c,rough=.7,nor=None,metal=0.,emit=None,pw=0.):
        i=s.b.inputs; s.put(i['Base Color'],c); s.put(i['Roughness'],rough); s.put(i['Metallic'],metal)
        if nor: s.put(i['Normal'],nor)
        if emit is not None: s.put(i['Emission Color'],emit); s.put(i['Emission Strength'],pw)
        return s.m
def paint(n,c,rust='#4a2a1c',wear=.5,rough=.45,metal=.0,chip='#8f8a82',streak=True):
    m=Mt(n); a=m.noise(1.6,9,.7,(1,1,.35) if streak else None); r=m.ramp(a,(.56-wear*.08,0.),(.66,1.)); v=m.mix(m.ramp(m.noise(.7,4),(.35,.35),(.7,0.)),c,tuple(x*.45 for x in lin(c)[:3])+(1,)); v=m.mix(r,v,rust); e=m.mth('MULTIPLY',m.edge(.05),m.ramp(m.noise(6,5),(.42,0.),(.55,1.))); v=m.mix(e,v,chip)
    return m.done(v,m.mix(r,(rough,)*3+(1,),(.9,)*3+(1,)),m.bump(m.noise(22,5),.18,.02,m.bump(r,-.35,.02)),metal)
def wood(n,c,d,st=(6,.7,6)):
    m=Mt(n); a=m.noise(2.2,8,.7,st); v=m.ramp(a,(.32,d),(.62,c)); v=m.mix(m.mth('MULTIPLY',m.edge(.04),.55),v,'#c9ab80'); return m.done(v,.85,m.bump(a,.6,.03))
def glow(n,c,p): m=Mt(n); return m.done('#000000',.5,emit=c,pw=p)
def flat(n,c,r=.6,me=0.): m=Mt(n); return m.done(m.mix(m.ramp(m.noise(3),(.35,.35),(.7,0.)),c,tuple(x*.55 for x in lin(c)[:3])+(1,)),r,m.bump(m.noise(30),.12,.02),me)
def _add(me,mat,bev=0,seg=2,smooth=False,rot=None,loc=None):
    o=bpy.data.objects.new('o',me); me.materials.append(mat); col.objects.link(o)
    if loc: o.location=(loc[0],-loc[1],loc[2])
    if rot: o.rotation_euler=(rot[0],rot[1],-rot[2])
    if bev: b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=seg; b.limit_method='ANGLE'
    if smooth or bev:
        for p in me.polygons: p.use_smooth=True
        if bev: w=o.modifiers.new('w','WEIGHTED_NORMAL')
    return o
def box(mat,c,s,bev=.03,rot=(0,0,0),seg=2):
    a,b,d=[v/2 for v in s]; V=[(x,y,z) for z in(-d,d) for x,y in((-a,-b),(a,-b),(a,b),(-a,b))]; me=bpy.data.meshes.new('b'); me.from_pydata(V,[],[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]); return _add(me,mat,min(bev,min(s)*.45),seg,rot=rot,loc=c)
def lathe(mat,c,prof,n=48,rot=(0,0,0),bev=0,close=False):
    V=[(r*math.cos(2*math.pi*i/n),r*math.sin(2*math.pi*i/n),z) for r,z in prof for i in range(n)]; k=len(prof); F=[(j*n+i,j*n+(i+1)%n,((j+1)%k)*n+(i+1)%n,((j+1)%k)*n+i) for j in range(k if close else k-1) for i in range(n)]
    me=bpy.data.meshes.new('l'); me.from_pydata(V,[],F); me.validate(); o=_add(me,mat,rot=rot,loc=c,smooth=True); e=o.modifiers.new('e','EDGE_SPLIT'); e.split_angle=math.radians(38); return o
def cyl(mat,c,r,h,rot=(0,0,0),n=28,r2=None): r2=r if r2 is None else r2; return lathe(mat,c,[(.001,-h/2),(r*.94,-h/2),(r,-h/2+r*.06),(r2,h/2-r2*.06),(r2*.94,h/2),(.001,h/2)],n,rot)
def ball(mat,c,r,n=16): return lathe(mat,c,[(max(.001,r*math.sin(math.pi*i/n)),-r*math.cos(math.pi*i/n)) for i in range(n+1)],n*2)
def tube(mat,pts,r=.03,smooth=True):
    cu=bpy.data.curves.new('c','CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=3; sp=cu.splines.new('POLY'); sp.points.add(len(pts)-1)
    for p,q in zip(sp.points,pts): p.co=(q[0],-q[1],q[2],1)
    cu.materials.append(mat); o=bpy.data.objects.new('t',cu); col.objects.link(o); return o
def beam(mat,a,b,w=.2,h=None,bev=.02):
    A,B=Vector((a[0],-a[1],a[2])),Vector((b[0],-b[1],b[2])); o=box(mat,(0,0,0),(w,h or w,(B-A).length),bev); o.location=(A+B)/2; o.rotation_mode='QUATERNION'; o.rotation_quaternion=(B-A).to_track_quat('Z','Y'); return o
def land(mat,x0,y0,x1,y1,step,fn):
    xs=np.arange(x0,x1+step/2,step); ys=np.arange(y0,y1+step/2,step); X,Y=np.meshgrid(xs,ys); Z=fn(X,Y); n=len(xs); V=np.column_stack([X.ravel(),-Y.ravel(),Z.ravel()]); i=np.arange(X.size).reshape(X.shape); F=np.column_stack([i[:-1,:-1].ravel(),i[1:,:-1].ravel(),i[1:,1:].ravel(),i[:-1,1:].ravel()]); me=bpy.data.meshes.new('g'); me.from_pydata(V.tolist(),[],F.tolist()); return _add(me,mat,smooth=True)
def fbm(X,Y,s,seed,o=5,rg=.5):
    rng=np.random.default_rng(seed); out=0; a=1; t=0
    for k in range(o):
        f=2**k/s; g=rng.random((64,64)); out=out+a*nd.map_coordinates(g,[(Y*f+13*k)%64,(X*f+7*k)%64],order=1 if k>2 else 3,mode='grid-wrap'); t+=a; a*=rg
    return out/t
def rock(mat,c,s,seed):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4,radius=1,location=(c[0],-c[1],c[2])); o=bpy.context.object; me=o.data; v=np.array([p.co[:] for p in me.vertices]); rng=np.random.default_rng(seed); d=np.ones(len(v))
    for _ in range(9): n=rng.normal(size=3); n/=np.linalg.norm(n); t=rng.uniform(.55,.85); k=v@n; v=v-np.clip(k-t,0,None)[:,None]*n
    v*=np.array(s); me.vertices.foreach_set('co',v.ravel()); me.update(); me.materials.append(mat); o.rotation_euler=(0,0,rng.uniform(0,6)); return o
CR=(math.radians(60),0,math.radians(45)); D=Vector((math.cos(math.radians(30))*math.sqrt(.5),-math.cos(math.radians(30))*math.sqrt(.5),.5))
def light(p,w,c,s=.25): d=bpy.data.lights.new('l','POINT'); d.energy=w; d.color=lin(c)[:3]; d.shadow_soft_size=s; o=bpy.data.objects.new('l',d); o.location=(p[0],-p[1],p[2]); o.visible_camera=False; col.objects.link(o); return o
def sun(az,el,w,c,soft=2): d=bpy.data.lights.new('s','SUN'); d.energy=w; d.color=lin(c)[:3]; d.angle=math.radians(soft); o=bpy.data.objects.new('s',d); a,e=math.radians(az),math.radians(el); v=Vector((math.cos(a)*math.cos(e),-math.sin(a)*math.cos(e),math.sin(e))); o.rotation_mode='QUATERNION'; o.rotation_quaternion=v.to_track_quat('Z','Y'); col.objects.link(o)
def shoot(name,c,width,sky,skyp,haze=None,ink=.55,exp=1.1,sat=1.05,alpha=False,vig=.28):
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; b=w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground'); b.inputs[0].default_value=lin(sky); b.inputs[1].default_value=skyp
    cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=width; cam.sensor_fit='HORIZONTAL'; cam.clip_end=300; o=bpy.data.objects.new('c',cam); T=Vector((c[0],-c[1],c[2])); o.location=T+D*90; o.rotation_euler=CR; col.objects.link(o); sc.camera=o
    r=sc.render; r.engine='CYCLES'; y=sc.cycles; y.samples=SMP; y.use_denoising=True; y.max_bounces=5; y.adaptive_threshold=.03; y.sample_clamp_indirect=4; r.resolution_x,r.resolution_y=W,H; r.film_transparent=alpha; v=sc.view_layers[0]; v.use_pass_normal=True; v.use_pass_z=True; im=r.image_settings
    try: im.media_type='MULTI_LAYER_IMAGE'
    except Exception: pass
    im.file_format='OPEN_EXR_MULTILAYER'; f=f'{HERE}/{name}.exr'; r.filepath=f; bpy.ops.render.render(write_still=True)
    json.dump(dict(c=c,w=width,W=W,H=H),open(f'{HERE}/{name}.json','w')); grade(name,haze,ink,exp,sat,alpha,vig)
def grade(name,haze,ink,exp,sat,alpha,vig):
    import OpenEXR
    ch={k:v for p in OpenEXR.File(f'{HERE}/{name}.exr',separate_channels=True).parts for k,v in p.channels.items()}; get=lambda *e:next(v.pixels for k,v in ch.items() if k.lower().endswith(tuple(x.lower() for x in e))).astype('f4')
    x=np.dstack([get('Combined.'+k) for k in 'RGB'])*exp; N=np.dstack([get('Normal.'+k) for k in 'XYZ']); z=get('Depth.Z','Depth.V','Z.Z')
    if haze: z0,z1,c,mx=haze; h=np.clip((z-z0)/(z1-z0),0,1)[...,None]*mx; x=x*(1-h)+np.array(lin(c)[:3])*h
    br=np.clip(x-1.1,0,6); x=x+sum(nd.gaussian_filter(br,(s*W/1536,s*W/1536,0))*k for s,k in((6,.35),(22,.3),(60,.2)))
    x=np.clip(x,0,None); x=x*(2.51*x+.03)/(x*(2.43*x+.59)+.14); x=np.clip(x,0,1)**(1/2.2); g=x.mean(2,keepdims=True); x=g+(x-g)*sat
    k=1 if W<1200 else 2; d=lambda q,a:np.abs(np.roll(q,k,a)-np.roll(q,-k,a)); tn=sum(d(N[...,i],a) for i in range(3) for a in(0,1)); fr=d(z,0)+d(z,1); q=np.clip((tn-1.1)/1.2,0,1)*.45+np.clip((fr-.55)/.6,0,1)*.75; q=nd.gaussian_filter(np.clip(q,0,1),.5)[...,None]*ink; x=x*(1-q)+np.array([.05,.04,.06])*q
    yy,xx=np.mgrid[-1:1:H*1j,-1:1:W*1j]; x=x*(1-vig*np.clip(np.hypot(xx,yy)-.55,0,1))[...,None]; 
    if alpha: A=np.clip(get('Combined.A'),0,1)[...,None]; x=np.where(A>.02,x/np.maximum(A,.02)**.45,0); x=np.dstack([x,A])
    Image.fromarray((np.clip(x,0,1)*255+.5).astype('u1')).save(f'{HERE}/{name}.png')

def brick(n,c,d,win=True,lit=.4,sz=(1.,1.35),pw=2.,warm=('#ffb45e','#ffe0a8','#8fd6ff'),mortar='#1f1b20'):
    m=Mt(n); a=m.mth('ADD',m.mth('ADD',m.axis(0),m.mth('MULTIPLY',m.axis(1),-1.)),100.); z=m.axis(2); cv=m.n('ShaderNodeCombineXYZ'); m.put(cv.inputs[0],a); m.put(cv.inputs[1],m.mth('ADD',z,100.)); b=m.n('ShaderNodeTexBrick'); m.put(b.inputs['Vector'],cv.outputs[0]); b.inputs['Scale'].default_value=1; b.inputs['Brick Width'].default_value=.25; b.inputs['Row Height'].default_value=.09; b.inputs['Mortar Size'].default_value=.008; m.put(b.inputs['Color1'],c); m.put(b.inputs['Color2'],d); m.put(b.inputs['Mortar'],mortar)
    v=m.mix(m.ramp(m.noise(.8,8,.7,(1.5,1.5,.4)),(.45,0.),(.68,.65)),b.outputs[0],'#1c181d'); v=m.mix(m.ramp(m.noise(.5,8,.7),(.6,0.),(.66,.35)),v,'#a59a90'); em=(0,0,0,1); ro=(.85,)*3+(1,); h=m.mth('MULTIPLY',b.outputs[1],-1.)
    if win:
        u=m.mth('DIVIDE',a,sz[0]); w_=m.mth('ADD',m.mth('DIVIDE',z,sz[1]),100.); fa,fz=m.mth('FRACT',u),m.mth('FRACT',w_); side=m.mth('LESS_THAN',m.mth('ABSOLUTE',m.axis(2,m.g.outputs['Normal'])),.5)
        R_=lambda l,h_,b_,t:m.mth('MULTIPLY',side,m.mth('MULTIPLY',m.mth('MULTIPLY',m.mth('GREATER_THAN',fa,l),m.mth('LESS_THAN',fa,h_)),m.mth('MULTIPLY',m.mth('GREATER_THAN',fz,b_),m.mth('LESS_THAN',fz,t))))
        g=R_(.28,.72,.28,.76); f=R_(.22,.78,.18,.86); g=m.mth('MULTIPLY',g,m.mth('GREATER_THAN',m.mth('ABSOLUTE',m.mth('SUBTRACT',fz,.53)),.018)); c2=m.n('ShaderNodeCombineXYZ'); m.put(c2.inputs[0],m.mth('FLOOR',u)); m.put(c2.inputs[1],m.mth('FLOOR',w_)); m.put(c2.inputs[2],m.mth('GREATER_THAN',m.axis(0,m.g.outputs['Normal']),.5)); wn=m.n('ShaderNodeTexWhiteNoise'); m.put(wn.inputs[0],c2.outputs[0]); on=m.mth('LESS_THAN',wn.outputs[0],lit); cc=m.ramp(m.mth('DIVIDE',wn.outputs[0],lit),(0,warm[0]),(.55,warm[1]),(.9,warm[2])); cc=m.mix(m.ramp(fz,(.3,.7),(.75,0.)),cc,(.08,.03,.03,1))
        v=m.mix(f,v,'#8b8078'); v=m.mix(g,v,'#0f141d'); em=m.mix(m.mth('MULTIPLY',g,on),(0,0,0,1),cc); ro=m.mix(g,ro,(.12,)*3+(1,)); h=m.mth('ADD',h,m.mth('MULTIPLY',m.mth('SUBTRACT',f,m.mth('MULTIPLY',g,2.)),3.))
    return m.done(v,ro if win else .85,m.bump(h,.5,.02),emit=em,pw=pw)
def word(mat,t,c,size,ax=0,neon=.0,depth=.03,vert=False,mat2=None):
    for i,(ch,off) in enumerate([(t,0)] if not vert else [(q,-size*.92*(k-(len(t)-1)/2)) for k,q in enumerate(t)]):
        cu=bpy.data.curves.new('t','FONT'); cu.body=ch; cu.size=size; cu.align_x='CENTER'; cu.align_y='CENTER'
        if neon: cu.fill_mode='NONE'; cu.bevel_depth=neon; cu.offset=0
        else: cu.extrude=depth
        cu.materials.append(mat); o=bpy.data.objects.new('t',cu); col.objects.link(o); o.location=(c[0],-c[1],c[2]+off); o.rotation_euler=(math.pi/2,0,0 if ax==0 else math.pi/2)
def tank(x,y,z,wd,dk,top,s=1.):
    for a in(-.6,.6):
        for b in(-.6,.6): beam(dk,(x+a*s,y+b*s,z),(x+a*s,y+b*s,z+1.15*s),.1*s)
    for a,b,c,d in((-.6,-.6,.6,-.6),(.6,-.6,.6,.6),(.6,.6,-.6,.6),(-.6,.6,-.6,-.6)): beam(dk,(x+a*s,y+b*s,z+.1),(x+c*s,y+d*s,z+1.05*s),.05*s); beam(dk,(x+a*s,y+b*s,z+1.12*s),(x+c*s,y+d*s,z+1.12*s),.1*s)
    for i in range(22): t=i/22*2*math.pi; box(wd,(x+.92*s*math.cos(t),y+.92*s*math.sin(t),z+2.05*s),(.06*s,.27*s,1.75*s),.015,(0,0,t))
    cyl(dk,(x,y,z+2.05*s),.9*s,1.7*s,n=32)
    for q in(1.35,1.75,2.2,2.7): lathe(dk,(x,y,z+q*s),[(.95*s,-.025),(.975*s,-.025),(.975*s,.025),(.95*s,.025)],44)
    lathe(top,(x,y,z+2.92*s),[(1.06*s,0),(1.05*s,.05),(.06*s,.72*s),(.001,.74*s)],22); ball(dk,(x,y,z+3.68*s),.07*s,8); tube(dk,[(x+.2*s,y+.95*s,z+1.2*s),(x+.2*s,y+.95*s,z)],.05*s)
def escape(mat,x,y,z0,z1,w=2.2,st=1.35,ax=0,d=.85):
    q=(lambda u,v,z:(x+u,y+v,z)) if not ax else (lambda u,v,z:(x+v,y-u,z)); z=z1; k=0
    while z>z0:
        for i in range(8): beam(mat,q(-w/2,.05+i*d/8,z),q(w/2,.05+i*d/8,z),.05,.03,0)
        for h in(.28,.55): tube(mat,[q(-w/2,0,z+h),q(-w/2,d,z+h),q(w/2,d,z+h),q(w/2,0,z+h)],.02)
        for i in range(12): beam(mat,q(-w/2+i*w/11,d,z),q(-w/2+i*w/11,d,z+.55),.022,.022,0)
        a,b=(-w*.36,w*.3) if k%2 else (w*.36,-w*.3)
        for o in(.25,.6): beam(mat,q(a,o,z),q(b,o,z-st),.05,.05,0)
        for i in range(1,8): beam(mat,q(a+(b-a)*i/8,.25,z-st*i/8),q(a+(b-a)*i/8,.6,z-st*i/8),.06,.025,0)
        z-=st; k+=1
def taxi(x,y,z,Y_,dk,gl,hl,tl,r=0,cab=1,dr=1):
    e=bpy.data.objects.new('e',None); col.objects.link(e); e.location=(x,-y,z); e.rotation_euler=(0,0,-r); n0=set(bpy.data.objects)
    box(Y_,(0,0,.42),(3.0,1.25,.42),.12,seg=4); box(Y_,(-.1,0,.83),(1.55,1.1,.5),.16,seg=4); box(gl,(-.1,0,.84),(1.62,.92,.32),.08); box(gl,(-.1,0,.84),(1.2,1.13,.3),.05); box(dk,(0,0,.24),(3.05,1.28,.08),.03)
    for a in(-.95,.95):
        for b in(-.6,.6): cyl(dk,(a,b,.24),.25,.16,(math.pi/2,0,0),20)
    for b in(-.45,.45): box(hl,(1.5*dr,b,.45),(.04,.24,.13),.01); box(tl,(-1.5*dr,b,.47),(.04,.26,.1),.01)
    if cab: box(hl,(-.1,0,1.14),(.22,.6,.14),.03); [box(dk,(-1+i*.18,.632,.48),(.09,.01,.08),0) for i in range(12)]
    for o in set(bpy.data.objects)-n0: o.parent=e
def decal(png,c,w,h,ax=0,rough=.5):
    me=bpy.data.meshes.new('d'); V=[(-w/2,0,-h/2),(w/2,0,-h/2),(w/2,0,h/2),(-w/2,0,h/2)] if not ax else [(0,-w/2,-h/2),(0,w/2,-h/2),(0,w/2,h/2),(0,-w/2,h/2)]; me.from_pydata(V,[],[(0,1,2,3)]); uv=me.uv_layers.new(); uv.data.foreach_set('uv',[0,0,1,0,1,1,0,1]); m=Mt('d'); t=m.n('ShaderNodeTexImage',image=bpy.data.images.load(png)); m.put(m.b.inputs['Alpha'],t.outputs[1]); return _add(me,m.done(t.outputs[0],rough),loc=c)

def board(cols,rows,extra=0,fw=640,fh=400,dy=0):
    """Where the game's layout (js/render.js computeLayout) puts tile 0,0, and the camera that agrees."""
    rim=.92; w=math.ceil((cols+rows)*16+rim*32+28); h=math.ceil((cols+rows)*8+rim*16+98+26+14); ox=round((rows+rim)*16+14); oy=round(98+16+.62*16)
    px,py=w/2-ox,h/2-oy; x=(px/16+py/8)/2; y=(py/8-px/16)/2
    return (x+extra/2,y-dy,0),(fw+extra*16)/22.627417,dict(cols=cols,rows=rows,w=w,h=h,ox=ox,oy=oy,fw=fw,fh=fh,x=w/2-fw/2,y=h/2-fh/2)
