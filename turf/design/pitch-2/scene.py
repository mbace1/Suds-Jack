import sys,os,math,random
sys.argv=['x']+sys.argv[1:]; sys.path.insert(0,''+os.path.dirname(os.path.abspath(__file__))+'/../../tools/city')
import build as B; from build import *
C,R=10,8; TH=.95; SS=int(os.environ.get('SS',6)); SMP=int(os.environ.get('SMP',48)); OUTD=os.path.dirname(os.path.abspath(__file__))
l=layout(C,R); l['h']+=20; l['oy']+=20
def make():
    bpy.ops.wm.read_factory_settings(use_empty=True); rnd=random.Random(7); rng=np.random.default_rng(4)
    u0=v0=-.5-RB; u1,v1=C-.5+RF,R-.5+RF; q=96; H,W=int((v1-v0)*q),int((u1-u0)*q); vv,uu=np.mgrid[0:H,0:W]/q; uu=uu+u0; vv=vv+v0
    z=(np.abs(uu-3.5)<1.0)&(((vv*1.6)%1)<.5)&(vv>3)&(vv<6); paint=nd.gaussian_filter(z.astype(float),1.2)
    wet=fog((H,W),2.0*q,rng); wet=(wet-wet.min())/np.ptp(wet); wet=np.clip(.66+(wet-np.quantile(wet,.8))*2.4,0,1)
    grime=np.clip(.5-(uu-u0),0,.5)*.6+np.clip(fog((H,W),.8*q,rng)-.62,0,.25)
    img=masks(np.dstack([paint,wet,np.clip(grime,0,1)])); ext=(u0,v0,u1,v1)
    def quad(k,x0,y0,x1,y1,zz,mat):
        me=bpy.data.meshes.new(k); me.from_pydata([(x0,-y1,zz),(x1,-y1,zz),(x1,-y0,zz),(x0,-y0,zz)],[],[(0,1,2,3)]); me.materials.append(mat); bpy.context.collection.objects.link(bpy.data.objects.new(k,me))
    pave,cob=ground('paving',img,ext),ground('cobble',img,ext)
    quad('road',u0-9,2.5,u1,6.5,0,cob); quad('front',u0,6.5,u1,v1,0,pave); quad('terrace',u0,v0,u1,1.5,TH,pave); quad('foot',u0,1.5,u1,2.5,0,pave)
    K=dict(stone=plain('stone','#625d58',.85),steel=plain('steel','#2c2f33',.45,.6),trim=plain('trim','#3b3733',.7),sash=plain('sash','#a39a88',.6),cloth=plain('cloth','#8a4a30',.95),shutter=plain('shutter','#4d5a5c',.5,.4),
      door=[plain('da','#2f5a48',.55),plain('db','#6a2f27',.55)],dark=glass('dark'),lit=[glass('la','#ffae58',2.4),glass('lb','#ff9a48',1.8),glass('lc','#ffc684',2)],bulb=glass('bulb','#ffcf8a',6),
      skin=dict(ochre=plaster('ochre','#a8895f','#6b563f'),grey=plaster('grey','#7f8a86','#454c4c'),shops=plaster('shops','#9c5f49','#58362c'),brick=brick('brick','#7c4636','#5b342b','#3a302c')))
    S=Shop()
    facade(S,lambda s,o,z:(u0+s,-v0-o,z+TH),u1-u0,'shops',rnd,K)                         # behind the terrace
    facade(S,lambda s,o,z:(u0+o,-3.15+s,z+(TH if 3.15-s<1.5 else 0) if 0 else z),3.15-v0,'grey',rnd,K)
    # far end of the side street, dim
    S.box(K['skin']['grey'],(u0-9,-2.6,0),(u0-.4,-2.3,4.2)); S.box(K['skin']['brick'],(u0-9.3,-7,0),(u0-9,-2,4.5))
    # terrace wall and the stairs
    S.box(K['stone'],(u0,-1.5-.06,0),(6.5,-1.5,TH+.05)); S.box(K['stone'],(8.5,-1.56,0),(u1,-1.5,TH+.05)); wall=brick('tw','#6b5a50','#524640','#2a2422',.4,.18); S.box(wall,(u0,-1.55,0),(6.5,-1.5,TH-.08)); S.box(wall,(8.5,-1.55,0),(u1,-1.5,TH-.08))
    for i in range(5): S.box(K['stone'],(6.5,-1.5-.2*(i+1),0),(8.5,-1.5-.2*i,TH*(1-(i+1)/6)))
    for x in (6.45,8.55):
        S.box(K['steel'],(x-.02,-1.54,TH),(x+.02,-1.5,TH+.75)); 
    # bar: a low house with a flat roof
    bx,by0,by1,bh=1.45,5.9,v1,2.15; bar=plaster('bar','#355b57','#1f3534'); S.box(bar,(u0,-by1,0),(bx,-by0,bh)); S.box(K['stone'],(u0-.05,-by1-.08,bh),(bx+.08,-by0+.05,bh+.1))
    roof=plain('roof','#5a565a',.9); S.box(roof,(u0+.1,-by1+.08,bh+.1),(bx-.06,-by0-.08,bh+.12))
    S.box(K['lit'][0],(bx,-by0-.95,.55),(bx+.03,-by0-.2,1.55)); S.box(K['door'][1],(bx,-by1+.12,0),(bx+.04,-by1+.7,1.6)); 
    for k in range(3): S.box(K['lit'][k%3],(u0+.25+k*.8,-by1-.03,.55),(u0+.9+k*.8,-by1,1.5)); S.box(K['sash'],(u0+.55+k*.8,-by1-.05,.55),(u0+.59+k*.8,-by1-.03,1.5))
    neon=glass('neon','#ff3b4e',9); S.box(neon,(bx+.05,-by0-1.0,1.72),(bx+.1,-by0-.15,1.78)); S.box(neon,(bx+.05,-by0-1.0,1.95),(bx+.1,-by0-.15,2.0)); S.box(neon,(u0+.2,-by1-.1,1.75),(bx-.2,-by1-.05,1.82))
    S.box(K['steel'],(u0+.4,-7.3,bh+.1),(u0+.9,-6.9,bh+.55))
    for k in (3.95,5.05): S.box(K['steel'],(u0-9,-k-.04,-.02),(u1,-k+.04,.014))
    D=(DEPTH-6)/UZ; base=brick('base','#4c3a33','#3a2e2b','#221d1d',.3,.12)
    for lo,hi in (((u1,-v1-.1,-.16),(u1+.1,-1.5,.035)),((u0,-v1-.1,-.16),(u1,-v1,.035))): S.box(K['stone'],lo,hi)
    S.box(base,(u0,-v1-.04,-D),(u1+.04,-v0,-.02)); S.box(base,(u1-.3,-1.5,-.02),(u1+.04,-v0,TH-.02)); S.out()
    for o in bpy.context.collection.objects: o['world']=1
    lamp((2.6,.1,TH+2.6),240,.16); lamp((8.9,.1,TH+2.6),240,.16); lamp((bx+.7,-by0-.6,1.7),45,.2,(1,.18,.22)); lamp((5,-7.6,2.9),150,.2); lamp((u0-3,-4.5,3),160,.3)
    sun=bpy.data.lights.new('m','SUN'); sun.energy=1.7; sun.color=(.6,.78,1); sun.angle=.2; o=bpy.data.objects.new('m',sun); o.rotation_euler=(math.radians(38),math.radians(20),math.radians(20)); bpy.context.collection.objects.link(o)
    w=bpy.data.worlds.new('w'); sc=bpy.context.scene; sc.world=w; w.use_nodes=True; bg=w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value=(.3,.42,.62,1); bg.inputs[1].default_value=.6
    s2=math.sqrt(.5); dx=(l['w']/2-l['ox'])/U; dy=(l['h']/2-l['oy'])/U*2; e=math.radians(30); cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=max(l['w'],l['h'])/U; cam.clip_end=200; co=bpy.data.objects.new('c',cam)
    co.location=(s2*(dx+dy)+math.cos(e)*s2*60,s2*(dx-dy)-math.cos(e)*s2*60,math.sin(e)*60); co.rotation_euler=(math.radians(60),0,math.radians(45)); bpy.context.collection.objects.link(co)
    sc.camera=co; sc.render.engine='CYCLES'; sc.cycles.samples=SMP; sc.cycles.use_denoising=True; sc.cycles.max_bounces=4; sc.cycles.adaptive_threshold=.04; sc.render.film_transparent=True; vl=sc.view_layers[0]; vl.use_pass_normal=True; vl.use_pass_z=True
    # the tram, parented to one empty
    T=Shop(); green=plain('tg','#2f7a4d',.35,.1,.15); cream=plain('tc','#e3d3a0',.4,0,.12); dk=K['steel']; win=glass('tw2','#ffd48a',2.6); y0,y1=3.78,5.22; L=5.4
    T.box(dk,(-L+.3,-y1+.12,.06),(-.3,-y0-.12,.3)); T.box(green,(-L,-y1,.28),(0,-y0,1.12)); T.box(cream,(-L,-y1,1.12),(0,-y0,1.22)); T.box(green,(-L,-y1+.03,1.22),(-.03,-y0-.03,2.0)); T.box(cream,(-L,-y1,2.0),(0,-y0,2.3)); T.box(plain('tr','#7c8078',.6),(-L+.12,-y1+.14,2.3),(-.12,-y0-.14,2.42)); T.box(dk,(-L+1.2,-y1+.3,2.42),(-2.2,-y0-.3,2.6))
    for k in range(6): T.box(win,(-L+.2+k*.86,-y1-.01,1.27),(-L+.92+k*.86,-y1+.05,1.94))
    T.box(win,(-.06,-y1+.14,1.27),(.0,-y0-.14,1.94)); T.box(dk,(-.02,-(y0+y1)/2-.02,1.27),(.02,-(y0+y1)/2+.02,1.94)); T.box(glass('hl','#fff3c8',30),(-.02,-4.68,.62),(.05,-4.32,.92)); T.box(cream,(-.02,-y1+.1,.42),(.03,-y0-.1,.5)); T.box(dk,(-.05,-y1+.05,.1),(.14,-y0-.05,.3)); T.box(win,(-.02,-4.9,2.04),(.03,-4.1,2.24))
    for k in range(2): T.box(dk,(-L+1.9+k*2.4,-y1-.012,.34),(-L+1.94+k*2.4,-y1+.05,1.95))
    T.out(); tr=[o for o in bpy.context.collection.objects if o.type=='MESH' and not o.get('world')]
    d=bpy.data.lights.new('beam','SPOT'); d.energy=900; d.spot_size=1.0; d.color=(1,.93,.72); d.shadow_soft_size=.1; b=bpy.data.objects.new('beam',d); b.location=(.1,-4.5,.8); b.rotation_euler=(math.radians(84),0,math.radians(-90)); bpy.context.collection.objects.link(b); tr.append(b)
    return sc,tr
def render(sc,name,ss,exr=False):
    sc.render.resolution_x,sc.render.resolution_y=l['w']*ss,l['h']*ss; im=sc.render.image_settings
    if exr:
        try: im.media_type='MULTI_LAYER_IMAGE'
        except Exception: pass
        im.file_format='OPEN_EXR_MULTILAYER'
    sc.render.filepath=f'{OUTD}/{name}.exr'; bpy.ops.render.render(write_still=True)
def grade(name,ss,grid):
    import OpenEXR
    ch={k:v for p in OpenEXR.File(f'{OUTD}/{name}.exr',separate_channels=True).parts for k,v in p.channels.items()}; get=lambda *e:next(v.pixels for k,v in ch.items() if k.lower().endswith(tuple(x.lower() for x in e))).astype('f4')
    rgb=np.dstack([get('Combined.'+k) for k in 'RGB']); a=np.clip(get('Combined.A'),0,1); N=np.dstack([get('Normal.'+k) for k in 'XYZ']); z=np.where(a>.5,get('Depth.Z','Depth.V','Z.Z'),80)
    x=np.clip(rgb*1.25/np.maximum(a,.001)[...,None],0,None); x=x*(2.51*x+.03)/(x*(2.43*x+.59)+.14); x=np.clip(x,0,1)**(1/2.2)
    k=max(1,round(ss/5)); d=lambda q,ax:np.abs(np.roll(q,k,ax)-np.roll(q,-k,ax)); turn=sum(d(N[...,i],ax) for i in range(3) for ax in(0,1)); far=d(z,0)+d(z,1)
    ink=np.clip((turn-.7)/.9,0,1)*.62+np.clip((far-.32)/.3,0,1)*.6; ink=nd.gaussian_filter(np.clip(ink,0,.85),.6); x=x*(1-ink[...,None])+np.array([.05,.045,.07])*ink[...,None]
    if grid:
        H,W=a.shape; yy,xx=np.mgrid[0:H,0:W].astype('f4')/ss
        for h in (0,TH):
            p,q=(xx-l['ox'])/16,(yy+h*UZ-l['oy'])/8; u,v=(p+q)/2+.5,(q-p)/2+.5; on=(u>-.02)&(v>-.02)&(u<C+.02)&(v<R+.02)&(N[...,2]>.9)&((v<2.02) if h else (v>2.0))
            zexp=60-0; e=np.minimum(np.abs(u-np.round(u)),np.abs(v-np.round(v))); x=x*(1-.42*(np.clip((.022-e)/.008,0,1)*on)[...,None])
    Image.fromarray((np.dstack([np.clip(x,0,1),a])*255+.5).astype('u1'),'RGBA').save(f'{OUTD}/{name}.png')
if __name__=='__main__':
    sc,tr=make(); mode=sys.argv[1]
    if mode=='street':
        for o in tr: o.hide_render=True
        render(sc,'street',SS,True); grade('street',SS,True)
    else:
        for o in bpy.context.collection.objects:
            if o.get('world'): o.is_holdout=True
        loc={o:o.location.x for o in tr}; ks=[int(i) for i in sys.argv[2].split(',')]
        for k in ks:
            for o in tr: o.location.x=loc[o]-1.6+k*.5
            render(sc,f'tram{k:02d}',SS,True); grade(f'tram{k:02d}',SS,False); os.remove(f'{OUTD}/tram{k:02d}.exr')
    print(mode,l)
