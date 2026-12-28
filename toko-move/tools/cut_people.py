"""The faces beside the words (v6.9): cut from the location order's own paintings, js/play.js personPic.
  python3 -I tools/cut_people.py <toko-move>"""
import os, sys
from PIL import Image
G = sys.argv[1]; A = os.path.join(G, 'art/location-request'); out = os.path.join(G, 'scenes/people'); os.makedirs(out, exist_ok=True)
# whose face: the picture, and the square round the head (left, top, side)
FACES = {'docker': ('PEOPLE.png', 72, 72, 150), 'student': ('PEOPLE.png', 290, 78, 150), 'new-parent': ('PEOPLE.png', 495, 42, 170), 'nurse': ('PEOPLE.png', 730, 50, 150),
         'musician': ('PEOPLE.png', 962, 58, 160), 'office': ('PEOPLE.png', 1142, 42, 150), 'grandfather': ('PEOPLE.png', 1362, 68, 150), 'artist': ('PEOPLE.png', 1576, 52, 160),
         'twins': ('PEOPLE.png', 1800, 40, 290), 'pensioner': ('places/katajanokka.png', 583, 441, 135),
         'shopkeeper': ('heads/shopkeeper.png', 180, 40, 640), 'teenager': ('heads/teenager.png', 180, 30, 640)}
for who, (src, x, y, k) in FACES.items():
    Image.open(os.path.join(A, src)).convert('RGB').crop((x, y, x + k, y + k)).resize((144, 144), Image.LANCZOS).save(os.path.join(out, who + '.webp'), quality=86, method=6)
