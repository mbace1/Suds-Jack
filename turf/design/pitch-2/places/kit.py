import bpy,math,os,random,sys,json
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from mathutils import Vector
W,H=[int(v) for v in os.environ.get('RES','768x512').split('x')]; SMP=int(os.environ.get('SMP','14')); HERE=os.path.dirname(os.path.abspath(__file__)); BOD='/home/user/Suds-Jack/turf/art-src/sprites/bodies/'
R=random.Random(3); bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; col=bpy.context.collection
def lin(h): return tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 if int(h[i:i+2],16)>10 else int(h[i:i+2],16)/3294 for i in(1,3,5))+(1,)
class Mt:
    def __init__(s,n): s.m=bpy.data.materials.new(n); s.m.use_nodes=True; s.t=s.m.node_tree; s.b=s.t.nodes['Principled BSDF']; s.o=s.n('ShaderNodeTexCoord').outputs['Object']; s.g=s.n('ShaderNodeNewGeometry')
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
P=['idle','run1','run2','run3','run4','ready','windup','contact','follow','recover','impact','recoil','stagger','buckle','down']; CR=(math.radians(60),0,math.radians(45)); D=Vector((math.cos(math.radians(30))*math.sqrt(.5),-math.cos(math.radians(30))*math.sqrt(.5),.5))
def man(w,x,y,z,pose='idle',up=0,flip=0,spin=0,k=1.22,push=.45):
    f=f'{HERE}/s_{w}_{pose}_{up}_{flip}.png'
    if not os.path.exists(f):
        i=P.index(pose); im=Image.open(BOD+w+'.webp').convert('RGBA').crop((i*512,up*416,i*512+512,up*416+416)); im=im.transpose(Image.FLIP_LEFT_RIGHT) if flip else im; im.save(f)
    s=k/8/(32/math.sqrt(2)); me=bpy.data.meshes.new('m'); c=170 if spin else 0; me.from_pydata([(a*s,(b-c)*s,0) for a,b in((-256,-80),(256,-80),(256,336),(-256,336))],[],[(0,1,2,3)]); uv=me.uv_layers.new(); uv.data.foreach_set('uv',[0,0,1,0,1,1,0,1])
    m=Mt('p'); t=m.n('ShaderNodeTexImage',image=bpy.data.images.load(f),extension='CLIP'); e=m.n('ShaderNodeEmission'); m.put(e.inputs[0],t.outputs[0]); e.inputs[1].default_value=GLOWP; d=m.n('ShaderNodeBsdfDiffuse'); m.put(d.inputs[0],m.mix(1.,t.outputs[0],(1.25,1.25,1.25,1),'MULTIPLY')); nv=m.n('ShaderNodeCombineXYZ'); nv.inputs[0].default_value,nv.inputs[1].default_value,nv.inputs[2].default_value=.45,-.45,.77; m.put(d.inputs['Normal'],nv.outputs[0]); a=m.n('ShaderNodeAddShader'); m.put(a.inputs[0],e.outputs[0]); m.put(a.inputs[1],d.outputs[0]); tr=m.n('ShaderNodeBsdfTransparent'); mx=m.n('ShaderNodeMixShader'); m.put(mx.inputs[0],m.ramp(t.outputs[1],(.45,0.),(.55,1.))); m.put(mx.inputs[1],tr.outputs[0]); m.put(mx.inputs[2],a.outputs[0]); m.put(m.t.nodes['Material Output'].inputs[0],mx.outputs[0])
    me.materials.append(m.m); o=bpy.data.objects.new('man',me); col.objects.link(o); o.rotation_euler=CR
    if spin: o.rotation_mode='QUATERNION'; from mathutils import Euler,Quaternion; o.rotation_quaternion=Euler(CR).to_quaternion()@Quaternion((0,0,1),spin)
    o.location=Vector((x,-y,z+(.9 if spin else 0)))+D*push; return o
GLOWP=.3
def light(p,w,c,s=.25): d=bpy.data.lights.new('l','POINT'); d.energy=w; d.color=lin(c)[:3]; d.shadow_soft_size=s; o=bpy.data.objects.new('l',d); o.location=(p[0],-p[1],p[2]); o.visible_camera=False; col.objects.link(o); return o
def sun(az,el,w,c,soft=2): d=bpy.data.lights.new('s','SUN'); d.energy=w; d.color=lin(c)[:3]; d.angle=math.radians(soft); o=bpy.data.objects.new('s',d); a,e=math.radians(az),math.radians(el); v=Vector((math.cos(a)*math.cos(e),-math.sin(a)*math.cos(e),math.sin(e))); o.rotation_mode='QUATERNION'; o.rotation_quaternion=v.to_track_quat('Z','Y'); col.objects.link(o)
def shoot(name,c,width,sky,skyp,haze=None,ink=.55,exp=1.1,sat=1.05):
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; b=w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground'); b.inputs[0].default_value=lin(sky); b.inputs[1].default_value=skyp
    cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=width; cam.clip_end=300; o=bpy.data.objects.new('c',cam); T=Vector((c[0],-c[1],c[2])); o.location=T+D*90; o.rotation_euler=CR; col.objects.link(o); sc.camera=o
    r=sc.render; r.engine='CYCLES'; y=sc.cycles; y.samples=SMP; y.use_denoising=True; y.max_bounces=5; y.adaptive_threshold=.03; y.sample_clamp_indirect=4; r.resolution_x,r.resolution_y=W,H; r.film_transparent=False; v=sc.view_layers[0]; v.use_pass_normal=True; v.use_pass_z=True; im=r.image_settings
    try: im.media_type='MULTI_LAYER_IMAGE'
    except Exception: pass
    im.file_format='OPEN_EXR_MULTILAYER'; f=f'{HERE}/{name}.exr'; r.filepath=f; bpy.ops.render.render(write_still=True)
    json.dump(dict(c=c,w=width,W=W,H=H),open(f'{HERE}/{name}.json','w')); grade(name,haze,ink,exp,sat)
def grade(name,haze,ink,exp,sat):
    import OpenEXR
    ch={k:v for p in OpenEXR.File(f'{HERE}/{name}.exr',separate_channels=True).parts for k,v in p.channels.items()}; get=lambda *e:next(v.pixels for k,v in ch.items() if k.lower().endswith(tuple(x.lower() for x in e))).astype('f4')
    x=np.dstack([get('Combined.'+k) for k in 'RGB'])*exp; N=np.dstack([get('Normal.'+k) for k in 'XYZ']); z=get('Depth.Z','Depth.V','Z.Z')
    if haze: z0,z1,c,mx=haze; h=np.clip((z-z0)/(z1-z0),0,1)[...,None]*mx; x=x*(1-h)+np.array(lin(c)[:3])*h
    br=np.clip(x-1.1,0,6); x=x+sum(nd.gaussian_filter(br,(s*W/1536,s*W/1536,0))*k for s,k in((6,.35),(22,.3),(60,.2)))
    x=np.clip(x,0,None); x=x*(2.51*x+.03)/(x*(2.43*x+.59)+.14); x=np.clip(x,0,1)**(1/2.2); g=x.mean(2,keepdims=True); x=g+(x-g)*sat
    k=1 if W<1200 else 2; d=lambda q,a:np.abs(np.roll(q,k,a)-np.roll(q,-k,a)); tn=sum(d(N[...,i],a) for i in range(3) for a in(0,1)); fr=d(z,0)+d(z,1); q=np.clip((tn-1.1)/1.2,0,1)*.45+np.clip((fr-.55)/.6,0,1)*.75; q=nd.gaussian_filter(np.clip(q,0,1),.5)[...,None]*ink; x=x*(1-q)+np.array([.05,.04,.06])*q
    yy,xx=np.mgrid[-1:1:H*1j,-1:1:W*1j]; x=x*(1-.28*np.clip(np.hypot(xx,yy)-.55,0,1))[...,None]; Image.fromarray((np.clip(x,0,1)*255+.5).astype('u1')).save(f'{HERE}/{name}.png')
