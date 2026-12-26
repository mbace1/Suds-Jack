import sys,glob      # big.py out.jpg cols top bottom dirs...: all pictures of a shot in rows, cropped to a band
from PIL import Image,ImageDraw
out,cols,a,b=sys.argv[1],int(sys.argv[2]),float(sys.argv[3]),float(sys.argv[4]); rows=[]
for d in sys.argv[5:]:
    f=sorted([q for q in glob.glob(d+'/[0-9]*.*') if q[-4:] in ('.jpg','webp')]); rows+=[(d.split('/')[-1],f[i:i+cols]) for i in range(0,len(f),cols)]
W=2000//cols; im=Image.open(rows[0][1][0]); H=int(W*im.height/im.width*(b-a)); o=Image.new('RGB',(W*cols,H*len(rows)))
for j,(n,f) in enumerate(rows):
    for i,x in enumerate(f):
        m=Image.open(x); m=(lambda g: (g.paste(m,(0,0),m),g)[1])(Image.new('RGB',m.size,(150,130,100))) if m.mode=='RGBA' else m.convert('RGB'); m=m.crop((0,int(m.height*a),m.width,int(m.height*b))).resize((W,H)); o.paste(m,(i*W,j*H)); ImageDraw.Draw(o).text((i*W+3,j*H+3),n+' '+x.split('/')[-1][:3],fill=(255,255,0))
o.save(out,quality=85); print(o.size)
