import sys
from PIL import Image, ImageFilter, ImageChops, ImageDraw, ImageFont
"""python post.py <folder with bark-full.png, type-full.png, light-full.png>   the glow round the lamp, and the year"""
import os; S=sys.argv[1]+'/'; P=os.path.dirname(os.path.abspath(__file__))+'/'
from fontTools.ttLib import TTFont
f=TTFont(P+'../../lib/poppins-latin-600-normal.woff2'); f.flavor=None; f.save(S+'pop.ttf'); F=ImageFont.truetype(S+'pop.ttf',54)
for v,y,col in [('bark','1250','#4a2a14'),('type','1543','#ffffff'),('light','1845','#ffffff')]:
    im=Image.open(S+f'{v}-full.png').convert('RGB')
    if v=='light':
        b=im.point(lambda p:max(0,p-150)*2); 
        for r,k in((26,.5),(90,.55)): im=ImageChops.screen(im,ImageChops.multiply(b.filter(ImageFilter.GaussianBlur(r)).point(lambda p,k=k:int(p*k)),Image.new('RGB',im.size,(255,196,110))))
    d=ImageDraw.Draw(im); d.text((540,1690),y,font=F,fill=col,anchor='mm'); im.save(P+f'look-d-{y}.jpg',quality=92)
