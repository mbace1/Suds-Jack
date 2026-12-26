"""run it in studio/public/ep6assets. psm.jpg, the 1886 engraving, given two printed colours: outside cut away, jar bronze, toads green, dragons gold"""
from PIL import Image, ImageFilter, ImageDraw
import numpy as np
im=Image.open('psm.jpg').convert('L'); W,H=im.size; g=np.asarray(im).astype('f4')/255
ink=Image.fromarray(((g<.62)*255).astype('uint8')).filter(ImageFilter.MaxFilter(11))
f=ink.convert('RGB'); 
for p in [(2,2),(W-3,2),(2,H-3),(W-3,H-3),(2,H//2),(W-3,H//2)]:
    if f.getpixel(p)==(0,0,0): ImageDraw.floodfill(f,p,(255,0,0))
out=(np.asarray(f)[...,0]==255)&(np.asarray(f)[...,1]==0); m=Image.fromarray((~out*255).astype('uint8')).filter(ImageFilter.MinFilter(11)).filter(ImageFilter.GaussianBlur(1.2)); a=np.asarray(m)/255
col=np.zeros((H,W,3),'f4'); yy,xx=np.mgrid[0:H,0:W]; u=(xx/W-.5)*2; jar=np.array([.80,.52,.24]); shade=1.12-.45*np.abs(u+.25)**1.6; col[:]=jar*shade[...,None]
def poly(P,c,soft=2.0):      # hand-tinted, the way they did it: a shape of colour under the black
    k=Image.new('L',(W,H),0); ImageDraw.Draw(k).polygon([tuple(p) for p in P],fill=255); k=np.asarray(k.filter(ImageFilter.GaussianBlur(soft)))[...,None]/255; col[:]=col*(1-k)+np.array(c)*k
G,D=(.45,.68,.42),(.99,.80,.30)
poly([(68,1040),(85,985),(115,950),(116,920),(150,905),(180,918),(190,945),(176,965),(182,1030),(197,1060),(150,1088),(90,1078)],G)
poly([(724,1066),(735,1000),(745,960),(730,935),(738,903),(770,903),(797,930),(820,975),(844,1030),(840,1062),(790,1088),(730,1082)],G)
poly([(198,1045),(213,985),(245,945),(272,923),(302,922),(320,950),(310,967),(302,985),(312,1050),(324,1084),(370,1094),(372,1110),(330,1114),(250,1117),(203,1072)],G)
poly([(550,1108),(560,1092),(596,1082),(603,1040),(606,985),(594,955),(610,918),(640,918),(670,933),(692,965),(714,1010),(718,1050),(702,1088),(655,1108)],G)
poly([(262,876),(300,828),(330,803),(352,768),(394,768),(402,800),(368,852),(347,897),(318,906),(302,880)],D)
poly([(508,768),(548,768),(562,800),(602,830),(620,858),(602,872),(592,896),(558,893),(538,850),(513,805)],D)
poly([(156,838),(193,795),(208,752),(257,757),(247,802),(217,852),(207,870),(176,865)],D)
poly([(648,742),(692,737),(707,775),(737,795),(758,828),(732,838),(727,860),(693,852),(670,800)],D)
lum=np.clip((g-.12)/.8,0,1)[...,None]; rgb=np.clip(col*lum+np.array([.10,.05,.04])*(1-lum),0,1)
Image.fromarray((np.dstack([rgb,a])*255).astype('uint8'),'RGBA').save('jar.png'); 
bg=Image.new('RGBA',(W,H),(140,28,24,255)); bg.alpha_composite(Image.open('jar.png')); bg.convert('RGB').save('jar_look.png')
k=Image.new('L',(W,H),0); ImageDraw.Draw(k).polygon([(546,1112),(560,1090),(594,1080),(601,1040),(604,985),(590,953),(606,912),(642,912),(676,930),(698,965),(718,1010),(722,1050),(708,1092),(660,1114)],fill=255)
J=Image.open('jar.png'); F=np.asarray(J).copy(); F[...,3]=np.minimum(F[...,3],np.asarray(k.filter(ImageFilter.GaussianBlur(1.2)))); Image.fromarray(F).crop((540,905,725,1118)).save('frog.png')
