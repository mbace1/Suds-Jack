import sys, glob; from PIL import Image, ImageDraw      # row.py <out> <dir>...   one row per shot
R=[]
for d in sys.argv[2:]:
    F=sorted(glob.glob(d+'/[0-9]*.jpg'))[:16]
    if F: R.append((d.split('/')[-1],[Image.open(f).convert('RGB') for f in F]))
h=250; W=Image.new('RGB',(2000,h*len(R)))
for j,(n,im) in enumerate(R):
    w=min(141,2000//len(im))
    for i,a in enumerate(im): W.paste(a.resize((141,250)).crop((0,0,w,250)),(i*w,j*h))
    ImageDraw.Draw(W).text((4,j*h+3),n,fill=(255,255,0))
W.save(sys.argv[1],quality=88); print(W.size)
