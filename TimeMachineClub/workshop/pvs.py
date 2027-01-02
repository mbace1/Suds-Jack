"""pvs.py out.jpg W cols dir...: small sheet of previews, see-through ones on a mid brown"""
import sys,glob; from PIL import Image
out,W,cols=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); R=[]
for d in sys.argv[4:]:
    f=sorted(x for x in glob.glob(d+'/[0-9]*.*') if x[-3:] in('jpg','ebp')); R+=[f[i:i+cols] for i in range(0,len(f),cols)]
H=W*16//9; o=Image.new('RGB',(W*cols,H*len(R)),(128,112,88))
for j,r in enumerate(R):
    for i,x in enumerate(r): m=Image.open(x).convert('RGBA').resize((W,H)); o.paste(m,(i*W,j*H),m)
o.save(out,quality=88); print(o.size)
