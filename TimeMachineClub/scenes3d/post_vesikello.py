"""post_vesikello.py in.png out.jpg: the painted stars behind the clock get their yellow (the light turns them cream)"""
import sys; from PIL import Image, ImageDraw, ImageFilter; import numpy as np
im=Image.open(sys.argv[1]).convert('RGB'); W,H=im.size; k=W/1080; m=Image.new('L',(W,H),0); d=ImageDraw.Draw(m); P=lambda L:[(x*k,y*k) for x,y in L]
d.polygon(P([(0,0),(1080,0),(1080,292),(540,280),(0,292)]),fill=255); d.polygon(P([(0,415),(14,415),(212,1120),(0,1120)]),fill=255); d.polygon(P([(1080,415),(1068,415),(872,1120),(1080,1120)]),fill=255)
a=np.asarray(im).astype('f4')/255; M=np.asarray(m.filter(ImageFilter.GaussianBlur(2*k)))/255; q=np.clip((a[...,0]-a[...,2]*.55-.10)*5,0,1)*M; t=a*np.array([1.0,.78,.30]); o=a*(1-q[...,None])+t*q[...,None]; Image.fromarray((np.clip(o,0,1)*255).astype('uint8')).save(sys.argv[2],quality=92)
