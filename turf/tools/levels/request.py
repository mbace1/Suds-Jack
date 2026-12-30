#!/usr/bin/env python3
"""The level concept order: art-request/levels/README.md and its floor plans.

  python3 turf/tools/levels/request.py

A plan is the board as the game will build it, in the board's own camera (a tile
is twice as wide as it is tall), so a concept drawn over it can become a level."""
import os
from PIL import Image, ImageDraw, ImageFont
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'art-request', 'levels')
W, H = 1536, 1024
COL = {'floor': '#8f8a80', 'high': '#c9b48a', 'low': '#5f6f86', 'gap': '#17151c', 'danger': '#c8402f', 'moves': '#e0a02a', 'wall': '#4a4652', 'water': '#3f8fa8', 'exit': '#5fae62'}
NAME = {'floor': 'floor', 'high': 'higher floor', 'low': 'lower floor', 'gap': 'a drop', 'danger': 'hurts', 'moves': 'this moves', 'wall': 'solid', 'water': 'wet', 'exit': 'the way out'}
UP = {'high': 1, 'low': -.5, 'wall': 1.1, 'moves': .7}
# id, title, cols, rows, zones (kind, x0, y0, x1, y1), arrows (x0, y0, x1, y1), first?, why the game wants it, words
L = [
 ('laundromat', 'The all-night laundromat', 12, 9,
  [('wall', 0, 0, 11, 0), ('wall', 0, 1, 0, 6), ('wall', 4, 4, 7, 4), ('water', 5, 5, 10, 7), ('danger', 10, 1, 11, 2), ('moves', 2, 6, 3, 6), ('exit', 0, 8, 1, 8)], [(3, 6, 8, 6)], 'Things that combine (v69): suds make people slide, and water carries the current from a torn cable.',
  "A 24-hour laundromat in New York in 1991, cut open like a doll's house: the two far walls stand, the two near walls are gone. Rows of steel washing machines along the back walls, doors glowing, one burst open and pouring white suds and water across the checkered floor. A broken neon sign hangs by its cable at the far right, sparking blue where the cable touches the wet floor. A row of dryers makes an island in the middle. A wire laundry cart rolls along the front with one rival folded inside it. The wet street and a parked car show outside."),
 ('ice-market', 'The fish market before dawn', 13, 9,
  [('low', 0, 3, 12, 5), ('wall', 2, 1, 4, 1), ('wall', 8, 7, 10, 7), ('danger', 12, 3, 12, 5), ('moves', 5, 6, 6, 7), ('wall', 7, 1, 9, 1), ('exit', 0, 0, 0, 1)], [(1, 4, 10, 4), (6, 6, 11, 6)], 'A shove on ice does not stop. A forklift crosses on a timetable.',
  "A covered fish market on the New York waterfront at five in the morning, 1991. A wide sunken lane of crushed ice and melt water runs across the whole hall from left to right and ends at an open loading door with a drop to the black river. Wooden stalls with fish on ice stand along both sides under bare bulbs and striped awnings. A yellow forklift with a tower of crates is crossing the front, headlamp on. One rival is sliding helplessly along the ice towards the open door. Steam, hanging scales, hooks, wet concrete, cold blue light from the river and warm light from the bulbs."),
 ('car-ferry', 'The late ferry, in a storm', 14, 8,
  [('high', 0, 0, 2, 7), ('moves', 5, 1, 6, 2), ('moves', 9, 4, 10, 5), ('moves', 5, 5, 6, 6), ('water', 11, 0, 12, 7), ('gap', 13, 0, 13, 7), ('wall', 7, 0, 8, 0)], [(6, 1, 10, 1), (10, 5, 13, 5)], 'The whole floor leans, one way and then the other, and the parked cars slide.',
  "The open car deck of an old New York harbour ferry at night in a storm, 1991. The whole deck is leaning towards the lower right, and three parked cars from the eighties have broken loose and slide across the wet steel with their lights on. The far end is a raised platform with a stair and lit cabin windows. The lower right end is only a chain and then black waves breaking over the edge. Ropes, life rings, painted lanes on the deck, a swinging lamp. The lit towers of the city stand small and far away in the rain behind."),
 ('high-steel', 'Forty floors up, half built', 12, 10,
  [('gap', 3, 2, 5, 4), ('gap', 7, 5, 9, 7), ('high', 0, 0, 2, 1), ('moves', 4, 8, 7, 8), ('wall', 10, 1, 11, 1), ('gap', 11, 4, 11, 9), ('danger', 6, 1, 7, 1)], [(4, 8, 10, 8)], 'Holes everywhere, narrow ways between them, and a hook that swings the length of the board.',
  "The top floor of a half-built skyscraper in New York at night, 1991. A floor of planks and steel deck with two great open holes in it, through which the lit street shows forty floors down. Bare red girders bridge the holes, wide enough for one person. A steel beam hanging from a crane swings low across the front, and two rivals duck. At the back corner, a raised stack of pallets and a site hut with a lit window. Right, the edge with only a rope and a torn orange net. Welding sparks, buckets, a cement mixer, work lamps on stands, and the city glowing below."),
 ('roller-rink', 'Closing time at the roller rink', 13, 9,
  [('wall', 0, 0, 12, 0), ('low', 2, 2, 10, 7), ('wall', 6, 4, 7, 5), ('moves', 3, 3, 4, 3), ('high', 0, 1, 1, 8), ('danger', 11, 7, 12, 8), ('exit', 12, 1, 12, 2)], [(4, 3, 9, 3), (9, 7, 4, 7)], 'Everybody on the rink keeps going until something stops them.',
  "A roller disco in Queens at closing time, 1991, cut open so we look down into it from a high corner. A polished oval rink fills the room, sunk one step below a carpeted walkway. A round DJ booth stands in the middle. A mirror ball throws spots of light over everything. A fight has spilled onto the rink: two rivals on roller skates fly past out of control, and a third has gone over the rail into the snack bar in the front corner, where a popcorn machine has caught fire. Purple and orange neon tubes on the back wall in plain shapes, lockers, a wall of rental skates."),
 ('dead-platform', 'The platform nobody uses', 15, 8,
  [('danger', 0, 3, 14, 4), ('wall', 4, 1, 4, 1), ('wall', 9, 1, 9, 1), ('wall', 4, 6, 4, 6), ('wall', 9, 6, 9, 6), ('moves', 12, 3, 14, 4), ('exit', 0, 0, 0, 1)], [(12, 3, 2, 3)], 'A train through the middle of the board, announced a round before it comes.',
  "An abandoned subway station under New York, 1991, seen from above with the roof cut away. Two platforms face each other across one sunken track that runs the whole width of the picture. The headlights of a train that will not stop fill the tunnel at the right and light the track. Thick tiled pillars, cracked cream and green tiles, a dead newsstand, a mattress and candles where somebody lives, painted walls with bold shapes and no readable words. Two rivals are on the track and scrambling to climb out."),
 ('the-house', 'The house', 12, 8,
  [('wall', 0, 0, 11, 0), ('wall', 0, 1, 0, 7), ('high', 1, 1, 5, 3), ('low', 7, 1, 11, 3), ('floor', 1, 5, 5, 7), ('exit', 11, 5, 11, 6)], [], 'Home between nights (v65, built, but it is only a list of faces today). The rooms come in v70.',
  "The house our crew comes home to: a narrow old brick building in New York in 1991, cut open like a doll's house so all four rooms can be seen at once from the same high corner. A kitchen with a long table and a kettle. A sick room with two beds and somebody resting with a bandaged arm. A workshop with weapons on a pegboard. A front room with sagging sofas, a small television and a wall of framed photographs, some with a candle under them. The front door stands open to the night street. No fight. Warm lamps, tired, funny, lived in."),
 ('the-street-map', 'The street, between fights', 14, 8,
  [('wall', 0, 0, 3, 1), ('wall', 6, 0, 9, 1), ('wall', 11, 0, 13, 1), ('wall', 2, 6, 5, 7), ('wall', 9, 6, 12, 7), ('exit', 0, 3, 0, 4), ('exit', 13, 3, 13, 4)], [(1, 4, 6, 4), (6, 4, 12, 4), (6, 4, 7, 2)], 'A night that forks (v68): you choose which door to go to next.',
  "One New York street corner at night in 1991, small and complete like a model on a table, seen from the same high corner. Six places where the night could go next, each with its own light: a doctor's basement with a green lamp, a pawn shop with a barred window, a back room with a card game behind a curtain, stairs down to the subway, a fire escape up to the roofs, and a diner where somebody waits alone in a booth. Our three people stand together in the middle of the crossing under one street lamp, deciding. Steam from a manhole, wet asphalt, one yellow taxi. No fight."),
]
TAIL = ("The camera looks down from a high corner, exactly as in the FIRST attached picture: straight lines on the ground run along the two diagonals, twice as wide as they are tall, with no vanishing point. The floor lies where the SECOND attached picture shows it: grey is floor, and the other colours are explained in its key. Follow its layout, and leave out its colours, lines, arrows and words.\n\n"
 "Crafted, dimensional 3D with crisp dark edges and a pixel-art finish, matching the FIRST attached picture in drawing style, detail and light: early nineties New York on a worn video tape, deep shadow, two or three strong coloured lights, everything used and real. The floor is quiet and darker than the people. Nine people at most, small, about one tenth of the picture's height, brighter than the ground. Landscape, 1536 x 1024. The action is in the middle; nothing important in the outer eighth. No readable words, no logos, no user interface, no grid lines, no rings or arrows, no blood, nobody from any film, cartoon or game.")
def plan(id, title, cols, rows, zones, arrows):
    t = min((W - 120) / ((cols + rows) / 2), (H - 260) / ((cols + rows) / 4)); im = Image.new('RGB', (W, H), '#2a2831'); d = ImageDraw.Draw(im); f = ImageFont.load_default(26)
    ox, oy = W / 2 - (cols - rows) * t / 4, (H - 90 - (cols + rows) * t / 4) / 2 + 40
    P = lambda x, y, z=0: (ox + (x - y) * t / 2, oy + (x + y) * t / 4 - z * t * .45)
    kind = {(x, y): 'floor' for x in range(cols) for y in range(rows)}
    for k, a, b, c, e in zones:
        for x in range(a, c + 1):
            for y in range(b, e + 1): kind[x, y] = k
    dark = lambda h, m: tuple(int(int(h[i:i + 2], 16) * m) for i in (1, 3, 5))
    for (x, y), k in sorted(kind.items(), key=lambda q: sum(q[0])):
        z = UP.get(k, 0); c = COL[k]; a, b, c2, e = P(x, y, z), P(x + 1, y, z), P(x + 1, y + 1, z), P(x, y + 1, z)
        if k != 'gap':
            d.polygon([e, c2, P(x + 1, y + 1, -.6), P(x, y + 1, -.6)], fill=dark(c, .55)); d.polygon([b, c2, P(x + 1, y + 1, -.6), P(x + 1, y, -.6)], fill=dark(c, .4))
        d.polygon([a, b, c2, e], fill=c, outline=dark(c, .7))
    for a, b, c, e in arrows:
        p, q = P(a + .5, b + .5, .8), P(c + .5, e + .5, .8); dx, dy = q[0] - p[0], q[1] - p[1]; n = (dx * dx + dy * dy) ** .5; ux, uy = dx / n, dy / n
        for w, col in ((20, '#17151c'), (10, '#ffffff')):
            d.line([p, (q[0] - ux * 26, q[1] - uy * 26)], fill=col, width=w); g = 26 + (w > 10) * 8; d.polygon([(q[0] + ux * (w > 10) * 8, q[1] + uy * (w > 10) * 8), (q[0] - ux * 40 - uy * g, q[1] - uy * 40 + ux * g), (q[0] - ux * 40 + uy * g, q[1] - uy * 40 - ux * g)], fill=col)
    x = 40
    for k in [k for k in NAME if k in kind.values()]:
        d.rectangle([x, H - 58, x + 28, H - 30], fill=COL[k], outline='#fff'); d.text((x + 38, H - 60), NAME[k], font=f, fill='#eee'); x += 38 + d.textlength(NAME[k], font=f) + 28
    assert x < W + 28, (id, x); im.quantize(48).save(f'{OUT}/plans/{id}.png', optimize=True)
def main():
    os.makedirs(f'{OUT}/plans', exist_ok=True); t = [open(f'{OUT}/INTRO.md').read().rstrip(), '', '## The pictures', '']
    for i, (id, title, c, r, z, a, why, words) in enumerate(L, 1):
        plan(id, title, c, r, z, a); ref = 'the-sewer' if id in ('laundromat', 'ice-market', 'roller-rink', 'dead-platform', 'the-house') else 'the-roofs'
        t += [f'### {i}. {title} (`{id}`)', '', f'*What the game wants it for:* {why}', '', f'Attach: [the game now]({ref}.jpg), then [the floor plan](plans/{id}.png)', '', f'<img src="{ref}.jpg" width="300"> <img src="plans/{id}.png" width="300">', '', '```text', words, '', TAIL, '```', '']
    open(f'{OUT}/README.md', 'w').write('\n'.join(t))
if __name__ == '__main__': main()
