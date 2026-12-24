"""texprep.py: the real things, made ready to be props. Onfim's drawing and letters, and the almanac page for February 1712."""
from PIL import Image, ImageDraw, ImageFilter, ImageOps; import numpy as np, os, sys
IM = sys.argv[1]
a = Image.open(IM + '/onfim.jpg').convert('L').crop((137, 72, 336, 300)); d = ImageDraw.Draw(a); d.rectangle((0, 160, 21, 228), fill=255); d.rectangle((0, 0, 22, 62), fill=255); d.polygon([(193, 170), (199, 165), (199, 228), (186, 228)], fill=255); a.save('tex/giant.png')
b = Image.open(IM + '/onfim200.jpg').convert('L')
def ink(im, k, blur, lo, hi):
    im = ImageOps.expand(im, 6, 255); im = im.resize((im.width * k, im.height * k), Image.LANCZOS).filter(ImageFilter.GaussianBlur(blur)); v = np.asarray(im).astype(float) / 255; v = np.clip((v - lo) / (hi - lo), 0, 1); return Image.fromarray((v * 255).astype('uint8'))
ink(b.crop((331, 32, 482, 92)), 8, 5, .50, .80).save('tex/letters.png'); ink(b.crop((332, 119, 428, 142)), 8, 5, .50, .80).save('tex/name.png')
q = Image.open(IM + '/feb1712.jpg').convert('L').crop((484, 22, 938, 612)); p = ink(q, 5, 3.2, .38, .74); hd = ink(q.crop((0, 0, 454, 62)), 5, 3.6, .52, .90); p.paste(hd.crop((30, 30, 30 + 2270, 330)), (30, 30)); c = Image.new('L', (p.width, p.height + 5 * 215), 255); c.paste(p, (0, 0)); c.save('tex/page.png'); print(c.size)
