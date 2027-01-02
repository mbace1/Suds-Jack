"""post_otzi.py in.png out.jpg: the embers get their heat back (the film curve bleaches them): orange, yellow in the middle, with a dark crust"""
import sys; from PIL import Image, ImageDraw, ImageFilter; import numpy as np
im=Image.open(sys.argv[1]).convert('RGB'); W,H=im.size; k=W/1620; m=Image.new('L',(W,H),0); cx,cy,rx,ry=.2966*W,.3640*H,180*k,122*k; ImageDraw.Draw(m).ellipse((cx-rx,cy-ry,cx+rx,cy+ry),fill=255); M=np.asarray(m.filter(ImageFilter.GaussianBlur(5*k)))/255
a=np.asarray(im).astype('f4')/255; L=a.mean(2); rng=np.random.default_rng(4); z=lambda s:np.asarray(Image.fromarray((rng.random((max(2,int(H/s)),max(2,int(W/s))))*255).astype('uint8')).resize((W,H),Image.BICUBIC)).astype('f4')/255
n=.6*z(17*k)+.4*z(7*k); hot=np.clip((L-.50)/.35,0,1)*np.clip(1.55-1.25*n,.15,1.1); e=np.stack([np.clip(.28+1.05*hot,0,1),np.clip(.03+.72*hot**1.7,0,1),np.clip(.015+.30*hot**3.2,0,1)],-1); q=(np.clip((L-.46)*9,0,1)*M)[...,None]; o=a*(1-q)+e*q
# their light on the inside of the box
g=np.exp(-(((np.arange(W)[None,:]-cx)/(rx*1.5))**2+((np.arange(H)[:,None]-cy)/(ry*2.0))**2)*1.6)[...,None]; o=o*(1-g*.55)+np.clip(o*np.array([1.06,.80,.55]),0,1)*(g*.55); Image.fromarray((np.clip(o,0,1)*255).astype('uint8')).save(sys.argv[2],quality=91)
