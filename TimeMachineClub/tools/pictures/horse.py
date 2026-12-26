"""run it in studio/public/ep6assets: hh3L.jpg, the bronze horse from Leitai, cut out of its museum photograph → horse.png"""
from PIL import Image, ImageFilter
import numpy as np
from scipy import ndimage as nd
im=Image.open('hh3L.jpg').convert('RGB'); W,H=im.size; a=np.asarray(im).astype('f4')/255; L=nd.gaussian_filter(a.mean(2),1.2); yy,xx=np.mgrid[0:H,0:W]
m=(L>.16)&(yy<H*.905)&(xx>W*.19)&(xx<W*.77)
m=nd.binary_opening(m,iterations=2); m=nd.binary_closing(m,iterations=7); lb,n=nd.label(m); s=nd.sum(m,lb,range(1,n+1)); m=lb==(1+int(np.argmax(s))); m=nd.binary_fill_holes(m) if False else m
ys,xs=np.where(m); print(W,H,xs.min(),xs.max(),ys.min(),ys.max(),[int(v) for v in sorted(s)[-3:]])
al=Image.fromarray((m*255).astype('uint8')).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.3)); o=im.convert('RGBA'); o.putalpha(al); b=np.asarray(o).astype('f4'); b[...,:3]=255*np.clip((b[...,:3]/255)**.72*1.12,0,1); o=Image.fromarray(b.astype('uint8'),'RGBA').crop((xs.min()-5,ys.min()-5,xs.max()+5,ys.max()+5)); o.save('horse.png'); print(o.size)
bg=Image.new('RGBA',o.size,(233,201,141,255)); bg.alpha_composite(o); bg.convert('RGB').save('horse_look.png')
from PIL import ImageDraw
al=o.getchannel('A'); k=Image.new('L',o.size,255); d=ImageDraw.Draw(k)
d.rectangle((0,800,o.size[0],o.size[1]),fill=0); d.polygon([(296,872),(310,858),(420,866),(486,834),(480,790),(560,770),(604,770),(652,812),(668,850),(666,892),(520,900),(300,890)],fill=255)
d.polygon([(972,626),(1095,590),(1095,910),(985,910),(985,750),(1058,748),(1064,737),(1022,664),(988,640)],fill=0); d.polygon([(500,75),(558,75),(547,120),(540,162),(500,162)],fill=0); d.polygon([(518,218),(536,218),(543,264),(518,264)],fill=0)
from PIL import ImageChops
o.putalpha(ImageChops.multiply(al,k.filter(ImageFilter.GaussianBlur(1.2)))); o.save('horse.png'); bg=Image.new('RGBA',o.size,(233,201,141,255)); bg.alpha_composite(o); bg.convert('RGB').resize((547,455)).save('horse_look.png')
