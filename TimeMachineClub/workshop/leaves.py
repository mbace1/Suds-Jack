"""leaves.py: the calendar's leaves, printed in Libre Caslon (Impallari Type, OFL), after a type cut in the 1700s"""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import random
FONT = 'tex/libre-caslon-text.ttf'
def leaf(name, big, small, red=False, top=None):
    im = Image.new('L', (900, 1100), 255); d = ImageDraw.Draw(im); f = lambda s: ImageFont.truetype(FONT, s)
    def mid(t, y, s): F = f(s); b = d.textbbox((0, 0), t, font=F); d.text((450 - (b[0] + b[2]) / 2, y - (b[1] + b[3]) / 2), t, font=F, fill=0)
    mid(str(big), 500, 640); mid(small, 950, 140)
    if top: mid(top, 150, 150)
    d.line((90, 1052, 810, 1052), fill=0, width=5); im = im.filter(ImageFilter.GaussianBlur(1.6)).point(lambda v: 0 if v < 118 else 255 if v > 150 else (v - 118) * 8); im.save('tex/%s.png' % name)
for n in list(range(17, 29)) + [29, 30]: leaf('h%d' % n, n, 'helmikuuta')
leaf('m1', 1, 'maaliskuuta')
for n in (10, 11, 21): leaf('p%d' % n, n, 'maaliskuuta')
for t in ('RUOTSI', 'TANSKA', 'VENÄJÄ', '1700', '1704', '1712', '1753'):
    im = Image.new('L', (900, 230), 255); d = ImageDraw.Draw(im); F = ImageFont.truetype(FONT, 190); b = d.textbbox((0, 0), t, font=F); d.text((450 - (b[0] + b[2]) / 2, 115 - (b[1] + b[3]) / 2), t, font=F, fill=0); im.filter(ImageFilter.GaussianBlur(1.4)).save('tex/t_%s.png' % t.replace('Ä', 'A'))
S = Image.new('L', (900 * 5, 1100), 255)
for i, n in enumerate(('h28', 'h29', 'h30', 'm1', 'p21')): S.paste(Image.open('tex/%s.png' % n), (900 * i, 0))
S.resize((1125, 275)).save('_leaf.png')
