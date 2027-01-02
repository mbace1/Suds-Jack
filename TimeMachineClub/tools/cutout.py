"""cutout.py in.jpg out.png : background removal for parallax layers.
Uses rembg with the isnet-general-use model (rembg MIT, IS-Net weights Apache-2.0). Do NOT switch to briaai/RMBG-2.0: CC BY-NC."""
import sys
from rembg import remove, new_session
from PIL import Image
im = Image.open(sys.argv[1]).convert("RGB"); im.thumbnail((1700, 3400))
remove(im, session=new_session("isnet-general-use")).save(sys.argv[2])
