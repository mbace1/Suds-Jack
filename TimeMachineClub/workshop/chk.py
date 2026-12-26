import glob,sys
from PIL import Image
for d in sys.argv[1:]:
    for f in sorted(glob.glob(d+'/*.*')):
        if f.endswith(('.jpg','.webp','.png')):
            try: Image.open(f).load()
            except Exception as e: print('bad',f,e)
