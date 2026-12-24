"""run it in studio/public/ep8assets: bonesk.jpg, the bone skate of the Hunt Museum, cut out and lifted a little → bone.png"""
from PIL import Image, ImageFilter
import numpy as np
from scipy import ndimage as nd
im=Image.open('bonesk.jpg').convert('RGB'); a=np.asarray(im).astype('f4')/255; L=a.mean(2); sat=a.max(2)-a.min(2)
m=(L<.60)|((sat>.24)&(L<.78)); m=nd.binary_closing(m,iterations=4); lb,n=nd.label(m); s=nd.sum(m,lb,range(1,n+1)); m=lb==(1+int(np.argmax(s))); m=nd.binary_fill_holes(m); m=nd.binary_opening(m,iterations=3)
yy,xx=np.mgrid[0:m.shape[0],0:m.shape[1]]; m&=~((yy>253+1355)&((yy>253+1395)|(L>.62)&(sat<.30))); lb,n=nd.label(m); s=nd.sum(m,lb,range(1,n+1)); m=lb==(1+int(np.argmax(s))); ys,xs=np.where(m); print(xs.min(),xs.max(),ys.min(),ys.max())
al=Image.fromarray((m*255).astype('uint8')).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(1.6)); x0,x1,y0,y1=xs.min()-6,xs.max()+6,ys.min()-6,ys.max()+6
o=im.convert('RGBA'); o.putalpha(al); o=o.crop((x0,y0,x1,y1)); print(o.size)
b=np.asarray(o).astype('f4'); b[...,:3]=255*np.clip((b[...,:3]/255)**.62*np.array([1.06,1.0,.90]),0,1); o=Image.fromarray(b.astype('uint8'),'RGBA')      # lifted: the photo is dark against white
o.save('bone.png'); bg=Image.new('RGBA',(700,o.size[1]+20),(60,120,160,255)); bg.alpha_composite(o,(200,10)); bg.convert('RGB').save('bone_look.png')
