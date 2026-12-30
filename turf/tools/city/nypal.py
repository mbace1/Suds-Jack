from nykit import *
st=flat('st','#8d9298',.35,.7); dk=flat('dk','#1f2128',.5,.5); con=paint('con','#837d78',rust='#4c4644',wear=.6,rough=.85,streak=False); wd=wood('wd','#8a6040','#3a2418',(5,5,.6)); shg=flat('shg','#4a4650',.9)
pk=glow('pk','#ff2f7a',6.5); cy=glow('cy','#25d6f0',4.5); am=glow('am','#ffa53a',5); wh=glow('wh','#ffe9c8',5); rd=glow('rd','#ff3a2e',7); gn=glow('gn','#5dff7a',3.5)
B1=brick('B1','#9c4a38','#7c382e'); B2=brick('B2','#7a4a4a','#5a3338',lit=.5); B3=brick('B3','#a8765a','#8a5a46',lit=.45); B4=brick('B4','#5c5068','#463c54',lit=.5)
grn=paint('grn','#3f6a58',wear=.7); ye=paint('ye','#eeb020',wear=.15,rough=.25,streak=False); gl=flat('gl','#141a24',.08); hl=glow('hl','#fff0c0',14); tl=glow('tl','#ff2a20',9)
def tar(n='tar'):
    m=Mt(n); w=m.ramp(m.noise(.55,6),(.5,0.),(.58,1.)); v=m.mix(m.ramp(m.noise(1.4,9,.7),(.38,0.),(.62,1.)),'#5d565f','#3b3742'); fx=m.mth('ABSOLUTE',m.mth('SUBTRACT',m.mth('FRACT',m.mth('ADD',m.axis(1),100.5)),.5)); v=m.mix(m.mth('MULTIPLY',m.mth('LESS_THAN',fx,.02),.6),v,'#17151b'); v=m.mix(m.mth('MULTIPLY',w,.5),v,'#11131b'); return m.done(v,m.mix(w,(.8,)*3+(1,),(.05,)*3+(1,)),m.bump(m.mth('MULTIPLY',m.noise(9,7),m.mth('SUBTRACT',1.,w)),.3,.03))
def cornice(m,x0,x1,y,z,n=.5):
    box(m,((x0+x1)/2,y+.18,z),(x1-x0+.3,.5,.16),.04); box(m,((x0+x1)/2,y+.1,z-.3),(x1-x0+.1,.26,.12),.03); [box(m,(x0+.2+i*n,y+.16,z-.17),(.14,.34,.22),.03) for i in range(int((x1-x0-.2)/n)+1)]
