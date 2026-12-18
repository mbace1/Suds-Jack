"""Who Has the Key? — the quiet titles (v2, 18 Dec). Owner: "Sounds and overlay text is a bit too AI."
No bouncing words, no highlight colour, nothing over the subject. Each caption is a still card: a book serif, set
low and to the left on a soft shade, the one word that matters in bold, the source in small caps under a short rule.
    uv run --with pillow --with fonttools --with brotli python blender/who-has-the-key/titles.py <out dir>
Writes cap1..5.png (1080x1920, transparent), shade.png and bug.png; the film script fades them over the picture."""
import sys, os, json, re
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont
OUT = sys.argv[1]; HERE = os.path.dirname(os.path.abspath(__file__)); FONTS = os.path.join(HERE, '..', '..', 'am', '代码工程', 'lib', 'fonts')
def ttf(name):
    p = os.path.join(OUT, name + '.ttf')
    if not os.path.exists(p): f = TTFont(os.path.join(FONTS, name + '.woff')); f.flavor = None; f.save(p)
    return p
W, H, X, BOTTOM = 1080, 1920, 84, 1590
REG = ImageFont.truetype(ttf('LibreBaskerville-400'), 55); BOLD = ImageFont.truetype(ttf('LibreBaskerville-700'), 55)
SMALL = ImageFont.truetype(ttf('RobotoCondensed-var'), 27)
copy = json.load(open(os.path.join(HERE, 'copy.json'))); ui = copy['ui']
LINES = [["On 8 December, Finland", "hosted an international", "[shelter] coalition."], ["It has [50,500] shelters", "of its own.", "Room for 4.8 million."],
         ["A survey asked property", "managers who is", "[responsible]."], ["Most said:", "[nobody] is named."], ["Room for everyone.", "Who has the [key]?"]]
def spaced(d, xy, s, font, fill, gap=2.2):
    x, y = xy
    for ch in s: d.text((x, y), ch, font=font, fill=fill); x += d.textlength(ch, font=font) + gap
for i, lines in enumerate(LINES):
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im); lead = 76; y = BOTTOM - 62 - lead * len(lines)
    d.rectangle([X, y - 30, X + 96, y - 27], fill=(255, 255, 255, 235))
    for ln in lines:
        x = X
        for part in re.split(r'(\[[^\]]+\])', ln):
            if not part: continue
            f = BOLD if part[0] == '[' else REG; t = part.strip('[]')
            d.text((x + 2, y + 3), t, font=f, fill=(0, 0, 0, 150)); d.text((x, y), t, font=f, fill=(255, 255, 255, 255)); x += d.textlength(t, font=f)
        assert x < W - 60, (ln, x); y += lead
    tag = ui[f'tag{i + 1}']['en']; sz = 27; f = SMALL
    while sum(d.textlength(ch, font=f) + 2.2 for ch in tag) > W - 2 * X and sz > 18: sz -= 1; f = ImageFont.truetype(ttf('RobotoCondensed-var'), sz)
    spaced(d, (X, BOTTOM - 40), tag, f, (255, 255, 255, 185))
    im.save(os.path.join(OUT, f'cap{i + 1}.png'))
sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); p = sh.load()
for yy in range(1080, H):
    a = int(170 * min(1, (yy - 1080) / 420) ** 1.4)
    for xx in range(W): p[xx, yy] = (0, 0, 0, a)
sh.save(os.path.join(OUT, 'shade.png'))
b = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(b); d.ellipse([X, 92, X + 12, 104], fill=(240, 2, 127, 255)); spaced(d, (X + 24, 82), 'RADIO FREE HELSINKI', SMALL, (255, 255, 255, 215), 2.6); b.save(os.path.join(OUT, 'bug.png'))
