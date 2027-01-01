#!/usr/bin/env python3
"""90s NEW YORK: the four pictures behind the New York fights.

  CITY_TMP=/tmp/x python nygraf.py                       the painted names on the cars
  CITY_TMP=/tmp/x RES=2560x1600 python nyc.py roofs      also: sewer, traincar
  CITY_TMP=/tmp/x RES=800x800 python nyc.py gate         the low bridge
  CITY_TMP=/tmp/x WRAP=12 RES=2496x1488 python nyc.py trainbg   the street the train passes, looping every 12 tiles

Same camera as the board (45 of yaw, 30 of elevation), so tile x,y on floor z
in here IS that tile in the game. data/encounters.json holds the floors; move a
wall here and check them. pack.py puts the pictures where the game reads them."""
import sys; import nykit as K; from nypal import *
def roofs():
    RA=tar(); blk_=flat('blk_','#15131a',.9); 
    def house(x0,y0,x1,y1,z,wm,cm,open_=()):
        box(wm,((x0+x1)/2,(y0+y1)/2,z-10.2),(x1-x0,y1-y0,20),.02); box(RA,((x0+x1)/2,(y0+y1)/2,z-.1),(x1-x0,y1-y0,.2),0)
        for k,(a,b,c,d) in enumerate(((x0,y0,x1,y0),(x0,y1,x1,y1),(x0,y0,x0,y1),(x1,y0,x1,y1))):
            if k in open_: box(cm,((a+c)/2,(b+d)/2,z-.08),(abs(c-a)+.2,abs(d-b)+.2,.17),.03); continue
            box(wm,((a+c)/2,(b+d)/2,z+.14),(abs(c-a)+.22,abs(d-b)+.22,.5),.02); box(cm,((a+c)/2,(b+d)/2,z+.44),(abs(c-a)+.36,abs(d-b)+.36,.1),.03)
    house(-3.2,-3.2,5.5,7.5,0,B1,con,(1,3)); house(6.5,-3.0,11.5,7.5,-1,B3,con,(1,2,3)); cornice(grn,-3.1,5.4,7.55,-.4); cornice(con,6.6,11.4,7.55,-1.4)
    escape(dk,1.2,7.65,-13,-1.9,2.8); escape(dk,8.8,7.65,-13,-2.9,2.6); escape(dk,11.6,3.4,-13,-2.9,2.6,ax=1,d=.8)
    tank(-1.75,3.9,0,wd,dk,shg,1.0); tank(8.9,-1.75,-1,wd,dk,shg,.95)
    # the way across: two scaffold boards, tiles 6,2 and 6,5
    for y in(2,5):
        for q in(-.3,-.1,.1,.3): beam(wd,(5.3,y+q,.04),(6.75,y+q*.98,-.9),.17,.05)
        for q in(-.42,.42): beam(ye,(5.35,y+q,.06),(6.7,y+q,-.84),.05)
    # back wall of the first roof: stair house, door, tag; pigeon loft; ducts
    box(con,(1.2,-2.1,1.05),(2.6,1.7,2.1),.04); box(shg,(1.2,-2.05,2.16),(2.9,2.0,.13),.04); box(paint('dr','#a8392f',wear=.5),(.7,-1.23,.85),(.85,.08,1.7),.03); box(hl,(.7,-1.1,1.86),(.3,.16,.1),.03); light((.7,-.5,1.7),110,'#ffb868',.12); decal(HERE+'/g2.png',(1.85,-1.235,.8),1.3,.45)
    for x,y,z in((3.4,-2.2,0),(4.2,-2.4,0),(6.95,-2.3,-1)): cyl(st,(x,y,z+.45),.2,.9); lathe(st,(x,y,z+.95),[(.34,0),(.3,.1),(.02,.28)],20)
    for x,y,z in((-2.2,.9,0),(10.8,-1.7,-1)): box(st,(x,y,z+.45),(1.1,1.1,.85),.05); cyl(dk,(x,y,z+.9),.4,.06); [box(st,(x,y,z+.95),(.75,.03,.02),0,(0,0,a)) for a in(0,1.05,2.1)]
    tube(st,[(-1.2,1.0,.2),(-1.0,1.0,.2),(-1.0,-1.0,.2),(-.2,-1.2,.2)],.12)
    # tiles, drawn faintly so a square is always a square
    for x0,x1,z in((-.5,5.5,0),(6.5,11.5,-1)):
        for i in range(int(x1-x0)+1): box(blk_,(x0+i,3.5,z+.004),(.022,8,.004),0)
        for i in range(9): box(blk_,((x0+x1)/2,-.5+i,z+.004),(x1-x0,.022,.004),0)
    # the great sign: a neon slice over the first roof
    SX=-3.35; bx=lambda u,v:(SX+.28,-u,v+0); box(dk,(SX,-.3,3.4),(.22,5.6,3.9),.05); [beam(st,(SX-.1,y,0),(SX-.1,y,5.2),.12) for y in(-2.7,-.8,.8,2.1)]
    U=lambda u,v:bx(u*.86+2.3,(v-1.9)*.86+1.65)
    tube(am,[U(-3.4,5.75),U(-2.2,6.05),U(-.9,5.7),U(-2.2,2.45),U(-3.4,5.75)],.055); tube(rd,[U(-3.2,5.35),U(-2.2,5.6),U(-1.1,5.3)],.04); [tube(rd,[U(u+.22*math.cos(t),v+.22*math.sin(t)) for t in np.linspace(0,6.283,18)],.04) for u,v in((-2.6,4.75),(-1.75,4.9),(-2.15,3.9))]
    word(pk,'HOT',(SX+.28,-1.6,4.15),1.25,ax=1,neon=.038); word(cy,'SLICE',(SX+.28,-1.55,2.8),1.0,ax=1,neon=.034); tube(cy,[(SX+.28,-2.95,1.6),(SX+.28,-2.95,5.2),(SX+.28,2.35,5.2),(SX+.28,2.35,1.6),(SX+.28,-2.95,1.6)],.05)
    light((-1.9,.6,3.2),300,'#ff5a8a',.8); light((-1.7,-1.4,2.2),170,'#38c8f0',.6)
    def sign(x,y,z,t,m1,m2): h=len(t)*.6+.5; box(dk,(x,y,z),(1.0,.18,h),.05); word(m2,t,(x,y+.12,z),.62,neon=.028,vert=True); tube(m1,[(x-.42,y+.12,z-h/2+.1),(x+.42,y+.12,z-h/2+.1),(x+.42,y+.12,z+h/2-.1),(x-.42,y+.12,z+h/2-.1),(x-.42,y+.12,z-h/2+.1)],.03); light((x,y+1,z),110,'#ff5a90' if m1 is pk else '#38cfe0',.3)
    sign(-2.0,8.1,-3.2,'HOTEL',cy,pk); sign(4.6,8.1,-3.8,'ARCADE',pk,cy); sign(7.2,8.1,-4.0,'GYM',pk,am)
    beam(dk,(5.2,-2.9,0),(5.2,-2.9,2.6),.08); tube(dk,[(5.2+(10.9-5.2)*t,-2.9+0*t,2.5+(1.2-2.5)*t-.7*math.sin(math.pi*t)) for t in np.linspace(0,1,24)],.02); beam(dk,(10.9,-2.9,-1),(10.9,-2.9,1.3),.08)
    rr=random.Random(5); BB=[B2,B4,B3,B1]
    for i in range(-9,6):
        for j in range(-9,6):
            x,y=i*4.6-1.5,j*4.6-1
            if x>-7 and y>-7: continue
            h=rr.uniform(-9,-3.4) if (x+y)>-24 else rr.uniform(-7,1.5); wx,wy=rr.uniform(2.8,3.8),rr.uniform(2.8,3.8); box(BB[(i+j*3)%4],(x,y,h-12),(wx,wy,24),.01); box(con,(x,y,h+.1),(wx+.2,wy+.2,.3),.03); box(shg,(x,y,h+.22),(wx-.3,wy-.3,.1),0)
            if rr.random()<.6: tank(x,y,h+.2,wd,dk,shg,.75)
            else: box(con,(x+.5,y,h+.7),(1.1,1.1,1.1),.03)
            if rr.random()<.3: light((x+wx/2+1,y+wy/2+1,h-3),500,['#ff4f8f','#3fb0ff','#ffab4f'][rr.randrange(3)],.5)
    gd=Mt('street'); land(gd.done('#15131a',.12,emit=gd.mix(gd.ramp(gd.noise(1.1,6),(.5,0.),(.7,1.)),(0,0,0,1),'#ff8a4a'),pw=.35),-50,-50,20,20,5,lambda X,Y:X*0-15)
    sun(200,26,2.0,'#ff8a9a',4); sun(70,45,1.7,'#7088f0',8); light((2,3.5,5),260,'#ff9a80',.6); light((9,3.8,4),260,'#ff8ab0',.6)
    c,w,b=board(13,9); shoot('roofs',c,w,'#4a3f94',.55,haze=(88,140,'#7a4486',.6),exp=1.7,ink=.5,sat=1.1,vig=0)
def sewer():
    BK=brick('bk','#7a5548','#5a3d38',win=False); BG=brick('bg','#5d6a58','#44504a',win=False)
    fl=Mt('fl'); fx=[fl.mth('ABSOLUTE',fl.mth('SUBTRACT',fl.mth('FRACT',fl.mth('ADD',fl.axis(i),100.5)),.5)) for i in(0,1)]; j=fl.mth('MAXIMUM',*[fl.mth('LESS_THAN',q,.022) for q in fx]); w=fl.ramp(fl.noise(.6,6),(.46,0.),(.55,1.)); v=fl.mix(fl.ramp(fl.noise(1.5,9,.7),(.38,0.),(.62,1.)),'#8a8272','#5d594f'); v=fl.mix(fl.ramp(fl.noise(.8,8,.7),(.56,0.),(.64,.7)),v,'#4a6a38'); v=fl.mix(fl.mth('MULTIPLY',j,.75),v,'#171817'); FL=fl.done(v,fl.mix(w,(.75,)*3+(1,),(.05,)*3+(1,)),fl.bump(fl.mth('SUBTRACT',fl.noise(7,7),fl.mth('MULTIPLY',j,.8)),.35,.04))
    wm=Mt('wat'); a=wm.noise(1.1,8,.65,(.3,1.6,1)); b=wm.noise(2.6,8,.7,(.22,1.8,1)); foam=wm.ramp(b,(.56,0.),(.66,1.)); WA=wm.done(wm.mix(foam,'#0e4a34','#c9f5a8'),.06,wm.bump(a,.6,.12),emit=wm.mix(wm.ramp(a,(.35,0.),(.7,1.)),'#04301f','#2fd06a'),pw=.75)
    D=-.45
    blk=flat('blk','#050608',.9)

    # rows 0-2 and 6-8 are walkways, 3-5 the channel; planks at columns 3 and 9; column 12 is the drop
    box(FL,(2,-.2,-1.6),(36,5.4,3.2),.02); box(FL,(2,11.5,-1.6),(36,12.0,3.2),.02); box(WA,(3.75,4,D-.5),(15.55,3.0,1.0),0)
    for y in(2.5,5.5): box(con,(2,y,.0),(36,.16,.07),.02)
    box(blk,(14,4,-5),(4.95,3,.2),0); box(con,(11.52,4,-3),(.08,3,4.2),0)
    wf=Mt('wf'); q=wf.noise(2.4,8,.7,(2.2,2.2,.3)); WF=wf.done(wf.mix(wf.ramp(q,(.42,0.),(.6,1.)),'#1f7a4e','#e4ffd0'),.15,wf.bump(q,.6,.08),emit=wf.mix(wf.ramp(q,(.4,0.),(.65,1.)),'#06341f','#7dff9a'),pw=.9); box(WF,(11.6,4,-2.8),(.1,3,3.9),0)
    for y in(2.5,5.5): box(ye,(12,y,.05),(1.0,.12,.05),0)
    Y0=-2.9
    box(BK,(2,Y0-.7,2.6),(38,1.4,6.2),.02)
    for x in(-4,1.2,6.4,11.6,16.8): box(BG,(x,Y0+.1,2.4),(.7,.5,5.4),.04); box(con,(x,Y0+.15,4.6),(1.0,.7,.3),.05); box(con,(x,Y0+.15,.15),(.95,.65,.3),.05)
    def ring(m,c,r,t,n=26):
        for i in range(n): a=i/n*2*math.pi; box(m,(c[0]+(r+t/2)*math.cos(a),c[1],c[2]+(r+t/2)*math.sin(a)),(t,.5,2*math.pi*(r+t/2)/n*.94),.03,(0,-a,0))
    fan=glow('fan','#ff7a3a',3.2); FX,FY=3.8,Y0
    cyl(fan,(FX,FY+.04,2),1.3,.04,(math.pi/2,0,0),40); ring(con,(FX,FY+.1,2),1.35,.28); [beam(dk,(FX+q*.6,FY+.14,2-1.35*math.sqrt(1-(q*.45)**2)),(FX+q*.6,FY+.14,2+1.35*math.sqrt(1-(q*.45)**2)),.07) for q in(-2,-1,0,1,2)]
    for i in range(5): a=i/5*6.283+.3; box(dk,(FX+.75*math.cos(a),FY+.18,2+.75*math.sin(a)),(1.15,.05,.5),.05,(.35,-a,0))
    light((FX,FY+1.1,2),240,'#ff8a4a',.6)
    box(BK,(-3.4,-.6,2.6),(1.4,6.0,6.2),.02); box(BK,(-3.4,10.4,2.6),(1.4,9.6,6.2),.02); box(BK,(-3.4,4,5.2),(1.4,4,1.2),.02); box(blk,(-4.0,4,1.2),(.4,4.4,6),0)
    for i in range(15): a=i/14*math.pi; box(con,(-2.68,4+1.75*math.cos(a),2.3+1.75*math.sin(a)),(.5,.42,.36),.04,(a,0,0))
    for y in(2.25,5.75): box(con,(-2.68,y,1.1),(.5,.45,2.4),.04)
    [beam(dk,(-2.75,4+y,-.9),(-2.75,4+y,2.3+math.sqrt(max(0,1.6**2-y*y))),.07) for y in(-1.2,-.6,0,.6,1.2)]; light((-1.6,4,1.0),150,'#4dff9a',.5)
    PI=paint('pi','#4f7a6a',wear=.8,rough=.4); tube(PI,[(-2.6,Y0+.5,4.4),(14.8,Y0+.5,4.4),(14.8,Y0+.5,0)],.3); [lathe(PI,(q,Y0+.5,4.4),[(.3,-.12),(.42,-.12),(.42,.12),(.3,.12)],28,(0,math.pi/2,0)) for q in(-1,3.8,9,13)]
    tube(paint('p2','#a8442e',wear=.7),[(-2.6,Y0+.35,3.6),(.4,Y0+.35,3.6),(.4,Y0+.35,0)],.17); VR=paint('vr','#d0402e',wear=.3); tube(VR,[(.4+.38*math.cos(t),Y0+.8,1.4+.38*math.sin(t)) for t in np.linspace(0,6.283,30)],.05); [beam(VR,(.4-.36*math.cos(t),Y0+.8,1.4-.36*math.sin(t)),(.4+.36*math.cos(t),Y0+.8,1.4+.36*math.sin(t)),.05) for t in(.3,1.87)]
    for i in range(3): box(wd,(2.7+i*.31,4,.01),(.29,3.3,.08),.02)
    for i in range(7): box(dk,(8.6+i*.135,4,0),(.05,3.2,.08),0)
    for x in(8.52,9.48): box(ye,(x,4,.0),(.07,3.2,.1),.01)
    for y in(-.25,.25): tube(st,[(9.0+y,Y0+.1,0),(9.0+y,Y0+.1,6)],.04)
    [beam(st,(8.75,Y0+.1,.3+i*.32),(9.25,Y0+.1,.3+i*.32),.04) for i in range(17)]
    decal(HERE+'/g3.png',(-1.4+.1,Y0+.02,2.3),2.3,.8) if 0 else None; decal(HERE+'/g3.png',(7.9-.6+.6,Y0+.02,1.9),2.0,.75) if 0 else None; decal(HERE+'/g3.png',(13.9,Y0+.02,1.9),3.6,1.3); decal(HERE+'/g4.png',(7.75,Y0+.02,1.5),2.0,.75)
    sf=flat('sf','#7a3a5a',.9); box(sf,(-1.7,8.9,.35),(1.0,2.4,.5),.14,seg=4); box(sf,(-2.15,8.9,.8),(.3,2.4,.9),.13,seg=4); [box(sf,(-1.7,8.9+q,.6),(1.0,.3,.6),.12,seg=4) for q in(-1.2,1.2)]
    tv=glow('tv','#7fd8ff',5); box(wd,(1.2,11.6,.3),(1.2,.9,.6),.03); box(blk,(1.2,11.6,.98),(.95,.8,.75),.07); box(tv,(.7,11.6,.98),(.05,.7,.5),.05); light((.0,11.2,1.0),90,'#7fd8ff',.2)
    for x,y,c in((-1.6,-1.7,'#2f6f9a'),(-1.0,-2.0,'#c8472e'),(13.8,-1.8,'#5f7a3a'),(14.4,9.6,'#c8472e')): m_=paint('d'+c+str(x),c,wear=.6); cyl(m_,(x,y,.5),.34,1.0); [lathe(dk,(x,y,q),[(.34,-.03),(.37,0),(.34,.03)],28) for q in(.33,.68)]
    for x in(-1.6,1.2,6.4,11.6): box(dk,(x,Y0+.42,3.2),(.3,.3,.16),.03); ball(wh,(x,Y0+.5,3.02),.13,10); light((x,Y0+1.2,2.9),90,'#ffbf70',.15)
    light((5,6.5,5.5),460,'#a8c8ff',.7); light((-1,8,4.5),220,'#ff70b0',.8); light((11,8.5,4.5),260,'#5ad0ff',.8)
    for x in(0,3,6,9,11): light((x,4,-.2),45,'#4dff8a',.4)
    c,w,b=board(13,9); sun(120,55,.7,'#5a78b8',30); shoot('sewer',c,w,'#080a10',.4,haze=(100,118,'#2a3a48',.5),exp=1.75,ink=.5,sat=1.08,vig=0)
def trainbg():
    L=12
    road=Mt('road'); v=road.mix(road.ramp(road.noise(1.2,8,.7),(.35,0.),(.65,1.)),'#3b3842','#28262f'); wt=road.ramp(road.noise(.5,6),(.48,0.),(.56,1.)); yy=road.axis(1); ln=road.mth('MULTIPLY',road.mth('LESS_THAN',road.mth('ABSOLUTE',road.mth('ADD',yy,8.4)),.07),road.mth('LESS_THAN',road.mth('FRACT',road.mth('DIVIDE',road.axis(0),2.)),.55)); v=road.mix(road.mth('MULTIPLY',ln,.85),v,'#e6d9a8'); RD=road.done(v,road.mix(wt,(.7,)*3+(1,),(.05,)*3+(1,)),road.bump(road.noise(14,6),.25,.02))
    SHOP=glow('shop','#ffc27a',1.5); Z=-4.6; land(RD,-36,-40,48,26,6,lambda X,Y:X*0+Z); T2=wood('t2','#6d5040','#2a1c18')
    for k in range(-2,4):
        X=k*L
        # el structure
        for i in range(24): box(T2,(X+i*.5,0,-1.0),(.24,4.2,.17),.02)
        for j,x in enumerate((X+1.5,X+7.5)):
            for y in(-2.1,2.1):
                for q in(-.16,.16): box(grn,(x+q,y,-3.0),(.09,.42,3.2),.01)
                box(grn,(x,y,-3.0),(.3,.08,3.2),.01); box(con,(x,y,Z+.2),(.8,.8,.4),.05); [ball(st,(x+.21,y+w_,-1.9-.35*i),.035,6) for i in range(8) for w_ in(-.13,.13)]; beam(grn,(x,y,-2.7),(x+1.3,y,-1.5),.14); beam(grn,(x,y,-2.7),(x-1.3,y,-1.5),.14)
            box(grn,(x,0,-1.45),(.4,4.6,.5),.02)
        for i in range(12):
            beam(grn,(X+i,2.1,-1.72),(X+i+.5,2.1,-1.2),.07); beam(grn,(X+i+.5,2.1,-1.2),(X+i+1,2.1,-1.72),.07)
        for i in range(6): beam(grn,(X+2*i,2.7,-1),(X+2*i,2.7,.0),.07); 
        # lamps on the el
        beam(dk,(X+10.5,2.75,-1),(X+10.5,2.75,1.3),.09); beam(dk,(X+10.5,2.75,1.3),(X+10.5,2.1,1.5),.07); box(wh,(X+10.5,2.1,1.44),(.22,.4,.08),.02); light((X+10.5,2.1,1.2),130,'#ffc27a',.15)
        # far buildings, shop fronts at the street, heights differ
        for x0,x1,h,b,yb in((0,3.9,1.6,B1,-5.2),(4.0,7.9,3.4,B3,-5.5),(8.0,11.9,.5,B2,-5.0)):
            box(b,(X+(x0+x1)/2,yb-3,(h+Z)/2),(x1-x0,6,h-Z),.01); box(shg,(X+(x0+x1)/2,yb-3,h+.03),(x1-x0-.3,5.7,.08),0); cornice(con if b!=B3 else grn,X+x0+.1,X+x1-.1,yb,h+.12); [box(con,(X+q,yb-3,h+.18),(.18,6,.4),.02) for q in(x0+.09,x1-.09)]; box(dk,(X+(x0+x1)/2,yb+.05,Z+.95),(x1-x0-.3,.12,1.7),.02); box(SHOP,(X+(x0+x1)/2,yb+.13,Z+.8),(x1-x0-.8,.03,1.0),.01)
        escape(dk,X+5.9,-5.5,-3,2.4,2.4); escape(dk,X+1.9,-5.2,-3.2,.4,2.2)
        word(rd,'PIZZA',(X+1.95,-5.0,Z+2.15),.8,neon=.03); word(cy,'ARCADE',(X+5.95,-5.3,Z+2.2),.75,neon=.03); word(gn,'DINER',(X+9.95,-4.8,Z+2.15),.8,neon=.03)
        box(dk,(X+8.0,-4.5,.9),(.16,.85,3.4),.04); word(pk,'HOTEL',(X+8.1,-4.5,.9),.62,ax=1,neon=.026,vert=True); light((X+8.8,-4.3,.9),90,'#ff4f8f',.3); light((X+5.9,-4,-2.2),110,'#3fd0ff',.3); light((X+1.9,-4,-2.2),110,'#ff6a50',.3)
        tank(X+2.0,-7.6,1.6,wd,dk,shg,.95); tank(X+10.3,-7.2,.5,wd,dk,shg,.8); box(con,(X+6,-8,4.1),(1.6,1.6,1.4),.03); [box(st,(X+9+i*.9,-6,.75),(.6,.6,.5),.03) for i in range(1)]
        for i,(x0,w_,h,b,y) in enumerate(((0,5.0,6.2,B4,-14),(5.2,3.4,9,B2,-15),(8.8,3.0,5,B3,-13.5),(2,6,13,B4,-22),(8,3.8,11,B2,-23))): box(b,(X+x0+w_/2,y-2,h/2-3),(w_,4,h+6),.01); box(con,(X+x0+w_/2,y-2,h+.1),(w_+.15,4.15,.3),.02); 
        # street in front
        taxi(X+3.0,7.0,Z,ye,dk,gl,hl,tl); taxi(X+9.2,6.9,Z,paint('cr%d'%k,'#2f5f8a',wear=.1,rough=.25,streak=False),dk,gl,hl,tl,cab=0); taxi(X+6.4,9.9,Z,ye,dk,gl,hl,tl,dr=-1)
        box(con,(X+6,4.0,Z+.06),(12,1.9,.12),0); [box(dk,(X+q,4.3,Z+.4),(.5,.5,.7),.04) for q in(5.2,)]; box(con,(X+6,-3.9,Z+.06),(12,2.6,.12),0)
        light((X+4.9,7,Z+.7),60,'#ffe0a0',.1); light((X+4,-3.6,-1.5),60,'#ffb060',.4)
    for y in(-.85,.85): beam(st,(-30,y,-.82),(48,y,-.82),.09,.14)
    for y in(-2.1,2.1): box(grn,(9,y,-1.18),(84,.12,.12),0); box(grn,(9,y,-1.74),(84,.12,.1),0)
    for z_ in(-.45,.0): tube(grn,[(-30,2.7,z_),(48,2.7,z_)],.03)
    s_=box(dk,(9,0,.6),(84,2.9,2.2),0); s_.visible_camera=False; s_.visible_glossy=False
    sun(200,28,2.2,'#ff8a9a',4); sun(60,50,2.2,'#6f86f0',25)
    c,w,b=board(19,5,extra=12,dy=2); shoot('trainbg',c,w,'#4a3f8c',.55,haze=(98,135,'#7a4a86',.6),exp=1.5,ink=.5,sat=1.1,vig=0)
def traincar():
    ss=paint('ss','#b9bfc6',rust='#6a5a58',wear=.35,rough=.3,metal=.6,chip='#e8ecf0'); rf=paint('rf','#7d8288',rust='#4a4244',wear=.7,rough=.6); redb=paint('redb','#8f2a2a',wear=.4,rough=.35); win=glow('win','#ffdf9a',2.6); blk=flat('blk','#17181f',.3); yw=paint('yw','#e0a322',wear=.7,rough=.5); org=flat('org','#e8672a',.7); pl=wood('pl','#8a6a48','#3f2c20',(.7,7,7)); hz=flat('hz','#1b1b20',.6)
    def truck(x):
        box(dk,(x,0,-.42),(2.0,1.9,.22),.05)
        for y in(-1,1): box(dk,(x,y,-.45),(2.0,.16,.36),.06); [cyl(st,(x+q,y*1.08,-.45),.13,.1,(math.pi/2,0,0),16) for q in(-.6,.6)]; [cyl(dk,(x+q,y*.85,-.45),.4,.13,(math.pi/2,0,0),24) for q in(-.6,.6)]
    def car(a,b,body,g,num,line):
        m=(a+b)/2; l=b-a; H=1.75
        box(dk,(m,0,-.1),(l,2.9,.24),.04); truck(a+1.4); truck(b-1.4); box(body,(m,0,.8),(l,3.0,1.6),.08)
        n=16; pr=[(1.5*math.cos(t),1.6+.2*abs(math.sin(t))**.7) for t in np.linspace(0,math.pi,n)]; V=[(x-m,-p[0],p[1]) for x in(a,b) for p in pr]; F=[(i,i+1,n+i+1,n+i) for i in range(n-1)]+[tuple(range(n))[::-1],tuple(range(n,2*n))]; me=bpy.data.meshes.new('r'); me.from_pydata([(v[0],v[1],v[2]) for v in V],[],F); me.validate(); K._add(me,rf,smooth=False,loc=(m,0,0)); 
        for i in range(int(l/.6)): 
            x=a+.35+i*.6; tube(rf,[(x,p[0]*1.005,p[1]+.01) for p in pr[1:-1]],.022)
        for x in(a+1.7,b-1.7): box(rf,(x,0,1.8),(1.5,1.1,.05),.02); [box(blk,(x-.55+i*.155,0,1.83),(.06,.9,.012),0) for i in range(8)]
        for y in(-1,1):
            for i in range(7): box(body,(m,y*1.505,.12+i*.09),(l-.1,.03,.045),.01)
            box(line,(m,y*1.51,1.5),(l-.05,.03,.12),0)
        k=0; x=a+.55; dr=[a+l*.25,a+l*.75]
        for d_ in dr:
            for q in(-.36,.36): box(body,(d_+q,1.53,.78),(.68,.06,1.36),.02); box(blk,(d_+q,1.565,1.0),(.44,.03,.6),.05); box(win,(d_+q,1.575,1.0),(.36,.03,.52),.04)
            box(blk,(d_,1.56,.78),(.03,.05,1.36),0)
        while x<b-.4:
            if all(abs(x-d_)>1.05 for d_ in dr): box(blk,(x,1.51,1.05),(.78,.05,.6),.06); box(win,(x,1.53,1.05),(.68,.04,.5),.05); box(blk,(x,1.55,1.15),(.7,.03,.03),0)
            x+=.86
        for q,yy in((1,b),(-1,a)):
            box(blk,(yy+q*.0,0,.76),(.1,.8,1.4),.03); box(win,(yy+q*.03,0,1.05),(.08,.5,.5),.03); [box(win,(yy+q*.02,y,1.1),(.07,.55,.48),.04) for y in(-.95,.95)]
        c=glow('c'+num,line_c[num],5); cyl(c,(b+.03,.95,1.5),.2,.05,(0,math.pi/2,0)); [ball(hl if num=='7' else tl,(b+.04,y,.35),.09,8) for y in(-1.1,1.1)]
        for gi,(gx,gw,gz,gh) in g: decal(HERE+'/g%d.png'%gi,(gx,1.6,gz),gw,gh)
        for y in(-.5,.5): tube(dk,[(b,y,-.1),(b+.35,y,-.3),(b+.7,y,-.1)],.03)
    line_c={'7':'#b04ad8','D':'#ff7a20'}
    car(-.5,6.5,ss,[(1,(2.0,3.4,.62,1.1)),(2,(5.0,2.5,.6,1.0))],'D',flat('l1','#2f5fb0',.4)); car(11.5,18.5,redb,[(3,(14.0,3.6,.64,1.15)),(4,(17.0,2.6,.6,1.0))],'7',flat('l2','#d8cfc0',.4)); car(-9.2,-1.2,redb,[(4,(-5,3.4,.64,1.1))],'7',flat('l3','#d8cfc0',.4)); car(19.2,27.2,ss,[(2,(23,3.2,.64,1.1))],'D',flat('l4','#2f5fb0',.4))
    # the work wagon between them, tiles 7 to 11, a ladder at each end
    box(yw,(9,0,-.12),(4.9,3.0,.22),.04); truck(8); truck(10.4)
    for i in range(16): box(pl,(6.72+i*.305,0,.0),(.29,2.95,.06),.012)
    for i in range(10): box(hz if i%2 else yw,(6.8+i*.49,1.52,-.12),(.47,.04,.2),0)
    for x,q in((6.52,1),(11.48,-1)):
        for y in(-.24,.24): beam(yw,(x+q*.06,y,0),(x+q*.06,y,1.95),.06)
        [beam(yw,(x+q*.06,-.24,.25+i*.28),(x+q*.06,.24,.25+i*.28),.05) for i in range(6)]
    for i in range(19):
        if i in(7,8,9,10,11): continue
        for y in(-.5,.5): box(blk,(i,y,1.815),(.9,.018,.012),0)
        if i not in(0,12): box(blk,(i-.5,0,1.815),(.018,2.4,.012),0)
    light((9,0,2.6),60,'#ffd9a0',.3)
    for x in(0,3,6,12,15,18): light((x,2.3,1.6),18,'#ffd9a0',.3)
    sun(200,28,2.4,'#ff8a9a',3); sun(75,55,2.0,'#7f98ff',15); light((3,3.5,6),380,'#ff6fb0',.7); light((15,4,6),380,'#46c8ff',.7)
    c,w,b=board(19,5,dy=2); shoot('traincar',c,w,'#5a4f9c',.6,exp=1.45,ink=.5,sat=1.1,alpha=True,vig=0)
def gate():
    beam(grn,(0,2.6,-1),(0,2.6,4.4),.24); beam(grn,(0,-2.6,3.0),(0,-2.6,4.4),.24)
    for z_ in(3.75,4.4): beam(grn,(0,-2.7,z_),(0,2.7,z_),.16)
    for i in range(7): beam(grn,(0,-2.6+i*.743,3.75 if i%2 else 4.4),(0,-2.6+(i+1)*.743,4.4 if i%2 else 3.75),.07)
    box(ye,(.12,0,3.85),(.05,2.6,.42),.02); word(dk,'LOW',(.17,0,3.85),.42,ax=1); [box(rd,(.14,y,3.6),(.1,.16,.16),.03) for y in(-1.9,1.9)]; light((.6,0,3.4),60,'#ff5040')
    sun(200,28,2.4,'#ff8a9a',3); sun(75,55,2.0,'#7f98ff',15); light((2,3.5,6),240,'#ff6fb0',.7)
    shoot('gate',(0,0,1.7),200/22.627417,'#5a4f9c',.6,exp=1.35,ink=.5,alpha=True,vig=0)
# Forty floors up, half built (v67). The holes and the east edge are `gaps` in
# data/encounters.json; the two girders across them are tiles 4,2-4 and 7-9,6.
HOLES={(x,y) for y in(2,3,4) for x in(3,5)}|{(x,y) for x in(7,8,9) for y in(5,7)}|{(11,y) for y in range(4,10)}; GIRD={(4,y) for y in(2,3,4)}|{(x,6) for x in(7,8,9)}
def ibeam(m,a,b,w=.3,h=.5):
    beam(m,(a[0],a[1],a[2]+h/2),(b[0],b[1],b[2]+h/2),w,.07,.01); beam(m,(a[0],a[1],a[2]-h/2),(b[0],b[1],b[2]-h/2),w,.07,.01); beam(m,a,b,.08,h,.005)
def steel():
    rs=paint('rs','#70281f',rust='#3c1714',wear=.55,rough=.5); pl=wood('pl','#57505a','#2c2830',(.8,8,8)); pl2=wood('pl2','#6f5844','#3a2a22',(8,.8,8)); hz=flat('hz','#15131a',.9); yw=paint('yw','#d9a020',wear=.5,rough=.4); hut=wood('hut','#7c6450','#3c2c24',(8,8,.7)); gls=glow('gls','#ffc46a',3.2); dr=paint('dr','#a8392f',wear=.5); tarp=flat('tarp','#3d5148',.8); rope=flat('rope','#c9a25a',.8); net=flat('net','#d8502a',.8); wk=glow('wk','#ffe2b0',11); mx=paint('mx','#9a8f82',wear=.7); gy=flat('gy','#6a6c72',.8)
    B=[brick('D%d'%i,c,d,lit=.42,pw=1.5) for i,(c,d) in enumerate((('#4a4458','#3a3448'),('#5a4650','#46363f'),('#3f4660','#31384e'),('#574a4a','#443838')))]
    rr=random.Random(9); deck=[(x,y) for x in range(-3,12) for y in range(-3,10) if not(x<0 and y<0 and x+y<-4) and (x,y) not in HOLES|GIRD]
    for x,y in deck:
        for q in range(4): box(pl,(x,y-.375+q*.25,-.06-rr.random()*.012),(1.0,.238,.1),.008)
    for x,y in deck:
        for dx,dy in((1,0),(0,1),(-1,0),(0,-1)):
            if (x+dx,y+dy) not in deck: ibeam(rs,(x+dx*.5-abs(dy)*.5,y+dy*.5-abs(dx)*.5,-.4),(x+dx*.5+abs(dy)*.5,y+dy*.5+abs(dx)*.5,-.4),.2,.5)
    ibeam(rs,(4,1.4,-.3),(4,4.6,-.3),.62,.5); ibeam(rs,(6.4,6,-.3),(9.6,6,-.3),.62,.5)
    for i in range(11): [ball(rs,(4+q,1.6+i*.28,-.03),.03,5) for q in(-.22,.22)]; [ball(rs,(6.6+i*.28,6+q,-.03),.03,5) for q in(-.22,.22)]
    # the frame: pillars up behind, pillars down in front, three floors of it below
    for x,y,t in((-3.3,-3.3,8),(-3.3,3.2,7),(-3.3,9.6,4.5),(3.2,-3.3,8),(11.3,-3.3,5),(7.6,-3.3,7),(11.6,3.4,-.6),(11.6,9.7,.5),(4,9.7,-.6),(-3.3,9.7,.5),(8,9.7,-.6)):
        for q in(-.17,.17): beam(rs,(x+q,y,-26),(x+q,y,t),.07,.42,.01)
        beam(rs,(x,y,-26),(x,y,t),.3,.09,.01)
    for z in(-5,-10,-15):
        for c in(-3.3,3.4,9.7): ibeam(rs,(-3.3,c,z),(11.6,c,z),.26,.55)
        for c in(-3.3,4,11.6): ibeam(rs,(c,-3.3,z),(c,9.7,z),.26,.55)
        beam(rs,(-3.3,9.7,z-4.6),(4,9.7,z-.4),.16,.16); beam(rs,(11.6,9.7,z-4.6),(11.6,3.4,z-.4),.16,.16)
    for z in(3.3,6.6): ibeam(rs,(-3.3,-3.3,z),(7.6 if z>5 else 11.3,-3.3,z),.24,.5); ibeam(rs,(-3.3,-3.3,z),(-3.3,3.2 if z>5 else 9.6,z),.24,.5)
    # tiles 0-2 by 0-1 stand on pallets
    box(hz,(1,.5,.2),(2.9,1.9,.34),.02); [box(pl2,(-.38+i*.25,.5,.41),(.235,2.0,.07),.01) for i in range(12)]; [box(pl2,(1,y,.2),(3.0,.05,.16),.01) for y in(-.48,1.49)]; [box(pl2,(2.49,y,.18),(.06,.2,.34),.01) for y in(-.3,.5,1.3)]
    # the hut and what the day shift left
    box(hut,(2.1,-2.05,1.25),(3.2,1.5,2.5),.03); box(shg,(2.1,-2.0,2.58),(3.6,1.95,.14),.03); box(dk,(1.5,-1.28,1.45),(1.3,.06,.85),.02); box(gls,(1.5,-1.24,1.45),(1.14,.06,.7),.01); [box(dk,(1.5+q,-1.2,1.45),(.05,.03,.7),0) for q in(-.25,.25)]; box(dr,(3.05,-1.27,.95),(.7,.08,1.7),.03); box(wk,(3.05,-1.12,2.05),(.26,.14,.09),.02); light((3.05,-.7,1.9),55,'#ffc070',.1); light((1.4,-.6,1.5),45,'#ffb45a',.3)
    for i in range(6): [box(pl2,(-1.9,-.6+q*.3,.08+i*.2),(1.5,.2,.06),.01) for q in(-2,-1,0,1,2)]; [box(pl2,(-1.9+q,-.6,.17+i*.2),(.12,1.4,.1),.01) for q in(-.6,0,.6)]
    box(tarp,(-1.9,-.6,1.62),(1.2,1.1,.75),.2,seg=4)
    for i in range(5):
        for j in range(5-i): cyl(st,(-1.9,1.4+j*.24+i*.12,.16+i*.2),.11,2.2,(0,math.pi/2,0),12)
    for a in(-2.5,-1.3): box(pl2,(a,1.9,.04),(.14,1.5,.08),.01)
    lathe(mx,(-1.9,4.3,.85),[(.2,-.5),(.5,-.35),(.56,.05),(.34,.5),(.3,.52)],24,(.0,.7,0)); box(ye,(-1.9,4.3,.2),(.9,.8,.1),.03); [beam(ye,(-1.9+q,4.3,.2),(-1.9+q*.9,4.3,.9),.07) for q in(-.5,.5)]; cyl(dk,(-1.5,4.75,.2),.2,.1,(math.pi/2,0,0),16)
    for i in range(3): [box(gy,(-1.9+j*.5,5.9+(i%2)*.1,.1+i*.17),(.48,.7,.16),.06,seg=3) for j in(-.5,.5)]
    for x,y in((-1.5,7.2),(-1.0,7.5),(5.3,-1.5),(9.6,-2.4)): lathe(st,(x,y,.2),[(.001,-.2),(.15,-.2),(.2,.18),(.18,.18),(.14,-.15),(.001,-.15)],18)
    for x,y in((6.3,-2.3),(6.9,-2.5),(6.7,-1.9)): cyl(grn if x<6.5 else dk,(x,y,.42),.28,.84)
    box(con,(9.7,-2.2,.55),(1.9,1.3,1.1),.04); [box(dk,(9.7,-1.53,.35+i*.12),(.9,.03,.05),0) for i in range(5)]
    def lamp(x,y,a):
        for t in(0,2.1,4.2): beam(yw,(x,y,.9),(x+.42*math.cos(t),y+.42*math.sin(t),0),.045)
        beam(yw,(x,y,.8),(x,y,2.0),.06); beam(yw,(x-.34*math.sin(a),y+.34*math.cos(a),2.0),(x+.34*math.sin(a),y-.34*math.cos(a),2.0),.05)
        for q in(-.25,.25): px,py=x-q*math.sin(a),y+q*math.cos(a); box(dk,(px,py,2.2),(.3,.3,.34),.03,(0,0,-a)); box(wk,(px+.17*math.cos(a),py+.17*math.sin(a),2.2),(.05,.24,.27),.01,(0,0,-a))
        light((x+.9*math.cos(a),y+.9*math.sin(a),2.3),240,'#ffb868',.25)
    lamp(-1.4,3.3,.25); lamp(7.9,-1.6,1.45); lamp(-1.3,8.6,-.2)
    # rope and torn net on the side that is not finished
    P=[(10.55,y) for y in(4.0,5.8,7.6,9.5)]
    for x,y in P: beam(yw,(x,y,-.1),(x,y,.95),.08)
    for (a,b),(c,d) in zip(P,P[1:]): tube(rope,[(a+(c-a)*t,b+(d-b)*t,.86-.22*math.sin(math.pi*t)) for t in np.linspace(0,1,12)],.025)
    for i in range(7): tube(net,[(10.62,4.1+i*.2,.75-.02*i),(10.7,4.15+i*.2,.1-.5*rr.random())],.014); tube(net,[(10.63,4.1,.7-i*.13),(10.66,5.3-.1*i,.6-i*.15)],.014)
    # the crane, yellow, going up out of the picture on the left
    def truss(a,b,w=.55,n=9):
        a,b=Vector(a),Vector(b); u=[Vector((0,w/2,w/2)),Vector((0,-w/2,w/2)),Vector((0,w/2,-w/2)),Vector((0,-w/2,-w/2))]
        for v in u: beam(yw,tuple(a+v),tuple(b+v),.1)
        for i in range(n):
            p,q=a.lerp(b,i/n),a.lerp(b,(i+1)/n)
            for i0,i1 in((0,1),(1,3),(3,2),(2,0)): beam(yw,tuple(p+u[i0]),tuple(q+u[i1]),.055)
    truss((-5.2,10.5,-3),(-5.2,3.5,9),.9,11)
    # the city, a long way down
    for i in range(-11,9):
        for j in range(-11,9):
            x,y=i*4.3+1,j*4.3+.6
            if -7<x<14.5 and -7<y<12.5: continue
            d=x+y; h=rr.uniform(-15,-8) if d>4 else rr.uniform(-13,-2) if d>-22 else rr.uniform(-9,3); w1,w2=rr.uniform(2.7,3.5),rr.uniform(2.7,3.5); box(B[(i+j*3)%4],(x,y,h-16),(w1,w2,32),.01); box(con,(x,y,h+.08),(w1+.15,w2+.15,.24),.02)
            if rr.random()<.5: box(con,(x+.4,y,h+.6),(1.1,1.1,1.0),.03)
            elif rr.random()<.5: tank(x,y,h+.1,wd,dk,shg,.6)
    gd=Mt('street'); land(gd.done(gd.mix(gd.ramp(gd.noise(.5,6),(.4,0.),(.65,1.)),'#14131a','#2b2730'),.18,emit=gd.mix(gd.ramp(gd.noise(.35,4),(.5,0.),(.72,1.)),(0,0,0,1),'#ff9a4a'),pw=.3),-60,-60,34,34,5,lambda X,Y:X*0-24)
    for x,y,r in((-3,-5,0),(2,-4,0),(-6,1,1.57),(-10,-9,0),(-8,-6,1.57)): taxi(x,y,-23.9,ye,dk,gl,hl,tl,r)
    for x,y in((-4,-3),(1,-6),(-9,-5),(-6,4),(-12,-11)): light((x,y,-21),500,'#ffa850',.4)
    # a square is always a square
    for x in range(12):
        for y in range(10):
            z=.45 if x<3 and y<2 else 0
            if (x,y) in HOLES: continue
            for dx,dy in((1,0),(0,1)):
                if (x+dx,y+dy) in HOLES or x+dx>11 or y+dy>9 or (x,y) in GIRD and (x+dx,y+dy) not in GIRD: continue
                box(hz,(x+dx*.5,y+dy*.5,z+.004),(.022 if dx else 1,.022 if dy else 1,.004),0)
    sun(200,30,1.1,'#8fa0ff',5); sun(70,45,1.5,'#6a80e8',8); light((6,2.5,6),260,'#ffb070',1.); light((5,8.5,5),230,'#ffb070',1.)
    c,w,b=board(13,9); shoot('steel',c,w,'#33407e',.5,haze=(90,150,'#2c3568',.6),exp=1.75,ink=.5,sat=1.1,vig=0)
def swing():
    """What comes through on row 8: seen on its own, tile 0 of it at the picture's middle."""
    og=paint('og','#e8622a',rust='#8a3018',wear=.35,rough=.4); yw=paint('yw','#d9a020',wear=.5,rough=.4)
    ibeam(og,(-1.9,0,.75),(1.9,0,.75),.42,.62)
    for q in(-1.5,1.5): box(dk,(q,0,1.1),(.2,.3,.14),.03); tube(dk,[(q,0,1.1),(q*.5,0,2.0),(0,0,2.9)],.055)
    box(yw,(0,0,3.3),(.5,.4,.8),.1); [box(dk,(0,.21,3.1+i*.22),(.5,.02,.09),0) for i in range(3)]
    for q in(-.14,.14): beam(dk,(q,0,3.6),(q,0,16),.05)
    sun(200,35,2.2,'#ffc890',4); sun(75,50,1.8,'#7f98ff',12); light((1,3,3),160,'#ffb868',.6)
    shoot('swing',(0,0,2.6),200/22.627417,'#3a4488',.6,exp=1.5,ink=.5,alpha=True,vig=0)
globals()[sys.argv[1]]()
