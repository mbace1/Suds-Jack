"""Puts nyc.py's pictures in the game. CITY_TMP=dir python pack.py"""
import os
from PIL import Image
T=os.environ['CITY_TMP']; O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../art-src/backgrounds/city/')
for src,out,q in [('roofs','roofs',84),('sewer','sewer',84),('traincar','train',86),('trainbg','train-back',80),('gate','train-gate',88),('steel','high-steel',84),('swing','high-steel-beam',88)]:
    p=f'{T}/{src}.png'
    if os.path.exists(p):
        im=Image.open(p).convert('RGBA'); im.save(O+out+'.webp',quality=q,method=6); print(out,im.size,os.path.getsize(O+out+'.webp')//1024,'KB')
