#!/usr/bin/env python3
"""Writes art-request/: the people, the pose guides and the words to paste.

  python3 turf/tools/clips/request.py

One place for who is who, so a description, its guide and its check cannot disagree.
"""
import json, os
from PIL import Image
import dummy as D
HERE = os.path.dirname(os.path.abspath(__file__)); TURF = os.path.join(HERE, '../..'); OUT = TURF + '/art-request'; ROSTER = TURF + '/art-src/sprites/cast/roster'
ALL = [(c, r) for c in ('walk', 'strike', 'fall') for r in ('front', 'back')]
who = lambda name, sheet, batch, arm, weapon, look, note='', want=ALL: dict(name=name, sheet=sheet, batch=batch, arm=arm, weapon=weapon, look=look, note=note, want=want)
FIGHT = [x for x in ALL if x[0] != 'walk']
PEOPLE = {
  'reed': who('Reed', 'redhood-blue', 1, 'knife', 'a knife with a black handle', 'a young person with a shaved head and small scars on the scalp, a worn dark blue denim jacket open over a dark red hood and a grey shirt, a gold pendant, dark track trousers with two pale stripes down the side, and pale worn trainers'),
  'knuckle': who('Knuckle', 'spike-vest', 2, 'club', 'a short steel rod with a round steel ball on its end', 'a thin, worn person with short spiky brown hair, a hoop earring, a dirty torn white vest, tattooed bare arms, dark jeans with ripped knees, a chain at the belt, a pale rag hanging from the back pocket, and brown boots', 'The view from behind in the first picture does not show the rod. Draw it in every figure.'),
  'grunt_smoke': who('Smoke', 'beanie-bottle', 2, 'club', 'a green glass bottle held by the neck', 'a tired person with a dark red knitted hat, brown dreadlocks, a cigarette in the mouth, a worn olive army jacket with a round patch on the sleeve and a red stain on the back, sand-coloured cargo trousers with a patched knee, and brown boots'),
  'grunt_milo': who('Milo', 'hood-can', 2, 'club', 'a green spray can, swung like a bottle', 'a young person in a pale grey hoodie with the hood up over a dark blue cap, dark brown track trousers with two pale stripes down the side, and grey trainers', 'The view from behind in the first picture does not show the can. Draw it in every figure.'),
  'grunt_duffy': who('Duffy', 'cap-sweater', 2, 'club', 'a rusty length of pipe', 'a heavy, broad person with a brown flat cap, a full brown beard, a thick olive roll-neck sweater with a dark band across the chest and a torn pale shirt-tail under it, dark grey trousers and brown boots'),
  'grunt_spike': who('Spike', 'mohawk-green', 2, 'knife', 'a knife', 'a punk with a tall bright green mohawk and shaved sides, a black jacket with a pale skull on the back, a purple shirt, dull purple trousers with olive patches, a chain at the belt, and black boots'),
  'grunt_chain': who('Chain', 'fade-red', 2, 'knife', 'a knife', 'a person with a short brown strip of hair and shaved sides, a moustache, a black padded waistcoat over a red hoodie with the hood down and red sleeves, a gold pendant, dark blue jeans and brown boots'),
  'grunt_runt': who('Runt', 'hoodie', 5, 'knife', 'a knife', 'a small, slight person in a black hoodie with the hood up, blond hair falling out of it, olive cargo trousers with a chain, and dark brown boots', want=[('walk', 'front'), ('walk', 'back')]),
  'cleaver': who('Cleaver', 'cook-mask', 5, 'knife', 'a broad kitchen cleaver', 'an older cook with swept-back grey hair, a white face mask, a black double-breasted cook jacket with rolled sleeves, a long dark apron tied with pale strings at the back, dark trousers and black shoes', 'In the first picture the hands are behind the back. In every figure the cleaver is in the hand.', [('walk', 'front'), ('walk', 'back')]),
  'grunt_barfly': who('Barfly', 'longcoat', 5, 'club', 'a green glass bottle held by the neck', 'a worn, middle-aged person with thinning brown hair, a bald patch and stubble, a long torn olive-brown overcoat, a dark shirt, blue jeans with ripped knees, and brown boots', want=[('walk', 'front'), ('walk', 'back')]),
  'sledge': who('Sledge', 'sledge', 5, 'hammer', 'a long sledgehammer with a wooden handle and a steel head, held in both hands', 'a huge, broad person with a bald head, a black padded jacket with the hood down, a gold pendant, dark trousers and brown boots', want=[('walk', 'front'), ('walk', 'back')]),
  'gunner': who('Gunner', 'gunner', 3, 'gun', 'a black pistol', 'a heavy person with a shaved head and stubble, a white vest, tattooed bare arms, blue track trousers with two white stripes down the side, and dark boots', want=[('walk', 'front'), ('walk', 'back')]),
  'deuce': who('Deuce', 'beanie-nine', 3, 'gun', 'a black pistol', 'a young person with a dark blue knitted hat with a white 9 on it, dark hair under it, a blue track jacket with white stripes on the sleeves over a mustard shirt, dark cargo trousers and white trainers', 'The 9 on the hat is the only number anywhere in the picture.'),
  'otter': who('Otter', 'dread-brown', 3, 'knife', 'a knife', 'a person with dark braided hair to the shoulders and a short beard, a rust-orange jacket with a pale fleece collar and a dark letter S on the back, sand-coloured cargo trousers and brown boots', 'The S on the back is the only letter anywhere in the picture.'),
  'denny': who('Denny', 'flatcap-gold', 3, 'gun', 'a black pistol', 'a middle-aged person with a brown flat cap and a thick moustache, a blue track suit with white stripes on the sleeves and legs, a mustard shirt, a gold chain, and white trainers', 'The view from behind in the first picture shows a knife. That is a mistake: draw the pistol.'),
  'rook': who('Rook', 'bar-black', 3, 'club', 'a short wooden bat', 'a pale young person with messy black hair and one shaved side, a worn black leather jacket with a hood, a black shirt, grey-green ripped cargo trousers and brown boots', 'The view from behind in the first picture does not show the bat. Draw it in every figure.'),
  'grunt_curt': who('Curt', 'crop-navy', 4, 'knife', 'a knife', 'a person with a shaved head, a worn navy denim jacket over a black hoodie with the hood down, a pale cord at the neck, dark cargo trousers and dark boots'),
  'grunt_sable': who('Sable', 'track-red', 4, 'gun', 'a small black pistol', 'a young person in a pale grey hoodie with the hood up and dark hair falling out of it, a black padded waistcoat, red track trousers with two white stripes down the side, and white trainers', 'The first picture shows empty hands. Draw the pistol in every figure.'),
  'grunt_alfie': who('Alfie', 'hardhat-yellow', 4, 'knife', 'a knife', 'a person with a yellow bucket hat, long untidy blond hair and stubble, a dark green jacket over a black shirt, dark track trousers with two pale stripes down the side, and grey trainers', 'Leave the front of the hat and the shirt plain: no letters.'),
  'grunt_ragged': who('Ragged', 'rasta-bandaged', 4, 'club', 'a brown glass bottle held by the neck', 'a ragged person with a knitted hat in red, yellow and green bands, long dark dreadlocks and a beard, a torn long blue denim coat, dirty white bandages around both hands, torn sand-coloured trousers and brown boots', 'The first picture shows empty hands. Draw the bottle in every figure.'),
  'grunt_tanner': who('Tanner', 'hood-brown', 4, 'gun', 'a black pistol', 'a person in a rust-brown canvas jacket with the hood up over a purple headband, a dark beard, a grey shirt, dark blue trousers and brown boots'),
  'grunt_hollow': who('Hollow', 'hood-grey', 5, 'knife', 'a knife', 'a young person in a pale grey hoodie with the hood up and brown hair falling out of it, a black padded waistcoat, pale grey track trousers and pale trainers'),
  'grunt_beard': who('Beard', 'beanie-beard', 5, 'knife', 'a knife', 'a person with a black knitted hat, brown hair to the neck and a full beard, a worn olive army jacket over a black shirt, black track trousers with two pale stripes down the side, and grey trainers'),
  'grunt_track': who('Track', 'flatcap-blue', 4, 'gun', 'a black pistol', 'a person with stubble, a blue track suit with white stripes on the sleeves and legs, a white shirt with a red bar, and grey trainers', 'The two views in the first picture wear different hats. Use the plain dark blue knitted cap of the front view in every figure.'),
  'conductor': who('The Conductor', 'conductor', 6, 'hammer', 'a long double-faced railway hammer with a wooden handle, worn steel head and muted red collar, held in both hands', 'a very big, heavy, older person with a wide jaw, a thick grey moustache and tired eyes, a dark navy train cap with a hard black peak and a plain brass plate, a long worn navy uniform overcoat to the knees with two rows of brass buttons and a frayed hem, an oxblood red scarf, black leather gloves, a steel ticket punch hanging on a chain at the belt, dark grey trousers and heavy black boots', 'The hammer is held in both hands; match the approved steel head and red collar. The coat moves with the body. No letters or numbers on the cap, the coat or anywhere else.'),
}
NEW = {'conductor': 'sledge'}   # not on a casting sheet yet: their first picture IS the sheet, drawn in the style of this person
BATCH = {6: ('The Conductor, our boss', 'They run the last train and are the last fight of the night. Today they are another fighter drawn bigger. **Do the first picture alone and wait for a yes from the owner**: the other six are copied from it.')}
DONE = (1, 2, 3, 4, 5) # everybody on the casting sheets: drawn, in the game
TITLE = {'walk': 'walking', 'strike': 'attacking', 'fall': 'hit and falling'}
SIDE = {'front': dict(F='lower right', B='upper left', n='The character faces the viewer and to the right: a three-quarter view with the face visible, turned to the LOWER RIGHT of the picture', of='the view on the LEFT of the first picture'),
        'back': dict(F='upper right', B='lower left', n='The character is seen from behind and heads away from the viewer: the back and the back of the head are visible, turned to the UPPER RIGHT of the picture', of='the view on the RIGHT of the first picture')}
WEIGHT = 'The body is at its lowest here, the knees taking the weight.'
POSES = {
  'walk': ['The ORANGE leg is planted in front, toward the {F}. The BLUE leg trails behind with its heel lifted. The hand with the weapon swings back. ' + WEIGHT,
           'The ORANGE leg stands straight under the body. The BLUE knee is lifted and passes forward beside it. The body is at its tallest here.',
           'The BLUE leg is planted in front, toward the {F}. The ORANGE leg trails behind with its heel lifted. The hand with the weapon swings forward. ' + WEIGHT,
           'The BLUE leg stands straight under the body. The ORANGE knee is lifted and passes forward beside it. The body is at its tallest here.'],
  'knife': ['Winding up. The weight is on the back leg and the {w} is drawn back beside the ribs. Coiled and holding still.',
            'The hit, the strongest drawing of the four. A long, low lunge toward the {F}, the arm completely straight, the {w} reaching further than anything else.',
            'Just after the hit. Still low in the lunge; the arm has carried on down and the {w} points at the ground ahead.',
            'Coming back up. The knees are soft and the {w} is in front of the chest again, ready.'],
  'club': ['Winding up. The weight is on the back leg and the {w} is raised high behind the head. Coiled and holding still.',
           'The hit, the strongest drawing of the four. A long, low lunge toward the {F}, the arm straight, the {w} swung out in front at chest height.',
           'Just after the hit. Still low in the lunge; the {w} has carried on down and points at the ground ahead.',
           'Coming back up. The knees are soft and the {w} is in front of the chest again, ready.'],
  'hammer': ['Winding up. The weight is on the back leg and both hands hold the {w} high behind the head. Coiled and holding still.',
             'The hit, the strongest drawing of the four. A long, low lunge toward the {F}, both hands on the handle, the {w} swung out in front.',
             'Just after the hit. Still low in the lunge; the {w} has carried on down to the ground ahead, heavy.',
             'Coming back up. The knees are soft and the {w} is lifted in front of the chest again, both hands on it.'],
  'gun': ['Bringing the {w} up to the chest with both hands. The feet are set.',
          'The shot, the strongest drawing of the four. The kick throws both hands up, the {w} pointing up and toward the {F}, the shoulders knocked back. No flash and no smoke: the game adds those.',
          'Settling after the shot. Both arms are straight, the {w} level, aimed toward the {F}.',
          'Lowering the {w} to the hip. The shoulders relax.'],
  'fall': ['Struck from the front. The head and chest snap back toward the {B} and the knees give a little.',
           'Thrown backwards. The body leans far back toward the {B}, the arms fly out, the front foot leaves the ground.',
           'Dropping to the ground, seated. The hips are almost on the ground, the knees bent, the head hanging forward.',
           'Lying flat on the back and still, eyes closed. The head is toward the {B} and the feet are toward the {F}. The body is clearly WIDER than it is tall. The ground is not drawn.'],
}
plain = {'a long double-faced railway hammer with a wooden handle, worn steel head and muted red collar, held in both hands': 'hammer', 'a knife with a black handle': 'knife', 'a short steel rod with a round steel ball on its end': 'rod', 'a green spray can, swung like a bottle': 'can', 'a rusty length of pipe': 'pipe', 'a broad kitchen cleaver': 'cleaver', 'a short wooden bat': 'bat', 'a small black pistol': 'pistol', 'a black pistol': 'pistol', 'a knife': 'knife'}
short = lambda w: plain.get(w) or ('bottle' if 'bottle' in w else 'sledgehammer')

def words(p, clip, row):
    s = SIDE[row]; w = short(p['weapon']); poses = [t.format(w=w, F=s['F'], B=s['B']) for t in POSES[p['arm'] if clip == 'strike' else clip]]
    hold = f"The {w} stays in the hand in all four figures" + (', even lying down.' if clip == 'fall' else '.')
    return f"""Make one square picture, 1024 x 1024 pixels.

The FIRST attached picture is the character, seen from the front on the left and from behind on the right. The SECOND attached picture is a pose guide: one dummy, drawn four times.

Redraw the second picture with the character in the dummy's place, all four times. Every figure keeps the dummy's position in the picture, its size, its pose and the direction it faces. The dummy's right arm and leg are orange and its left arm and leg are blue only so you can tell them apart. Do not copy the dummy's colours, its round head or its thin body.

THE CHARACTER, the same person in all four: {p['look']}. Use {s['of']}. The character holds {p['weapon']}. {hold}{' ' + p['note'] if p['note'] else ''}

DIRECTION, the same in all four: {s['n']}. Never a flat side view and never turned to the left.

THE FOUR POSES. Left and right mean the sides of the picture.
- Top left: {poses[0]}
- Top right: {poses[1]}
- Bottom left: {poses[2]}
- Bottom right: {poses[3]}

STYLE: hard-edged pixel art exactly like the first picture, with pixels of the same size. One dark outline around the whole figure. Flat areas of colour, three or four tones for each material, light from the upper left, muted street colours. The same proportions as the first picture: a large head, broad clothes. The four figures are the same person at the same size.

BACKGROUND: completely flat magenta, #FF00FF, everywhere around the figures. Leave clear space between the four figures and at the edges.

LEAVE OUT: words, numbers, arrows, lines, frames, a grid, a floor, a shadow under the feet, dust, blood, motion trails, flashes and glow.
"""

def sheet_words(p, like):
    return f"""Make one square picture, 1024 x 1024 pixels.

The attached picture shows the STYLE only: how a person in this game is drawn, how big the pixels are, and how the two views stand. Do not draw that person. Draw a NEW person in the same style.

THE NEW PERSON: {p['look']}. They hold {p['weapon']}. They are the boss of the game: bigger and wider than anybody else, and calm. The shape must be known from its outline alone: the cap, the long coat, the hammer. No letters or numbers on the cap, the coat or anywhere else.

THE PICTURE: the same person twice, standing still, at the same size, side by side.
- Left: seen from the front, turned to the LOWER RIGHT of the picture, the face visible.
- Right: seen from behind, turned to the UPPER RIGHT of the picture, the back of the head and the coat visible.
In both, the feet are apart and the hammer is held low across the body in both hands. The whole hammer can be seen.

STYLE: hard-edged pixel art exactly like the attached picture, with pixels of the same size. One dark outline around the whole figure. Flat areas of colour, three or four tones for each material, light from the upper left, muted street colours. The same proportions: a large head, broad clothes.

BACKGROUND: completely flat magenta, #FF00FF, everywhere. Leave clear space between the two figures and at the edges.

LEAVE OUT: words, numbers, arrows, lines, frames, a floor, a shadow under the feet, a train, other people, motion trails, flashes and glow. Do not copy a character from any film, game, comic or cartoon.
"""

def main():
    for d in ('people', 'guides', 'delivered'): os.makedirs(f'{OUT}/{d}', exist_ok=True)
    for arm in D.STRIKE:
        for clip, row in ALL:
            if any(p['arm'] == arm and (clip, row) in p['want'] for p in PEOPLE.values()):
                D.sheet(clip, 'rear' if row == 'back' else 'front', arm).quantize(64, dither=0).save(f'{OUT}/guides/{arm}-{clip}-{row}.png', optimize=True)
    for id, p in PEOPLE.items():
        drawn = os.path.exists(f'{ROSTER}/{p["sheet"]}.png')
        W = Image.new('RGB', (1152, 912), D.KEY)
        for x, sub in ((288, ''), (864, 'rear/')) if drawn else ():
            i = Image.open(f'{ROSTER}/{sub}{p["sheet"]}.png').convert('RGBA'); k = min(3, 576 / i.width); i = i.resize((round(i.width * k), round(i.height * k)), 0); W.paste(i, (x - i.width // 2, 888 - i.height + (12 if sub else 0)), i)
        # A finished person's picture is left alone: another Pillow picks slightly different colours.
        if drawn and (p['batch'] not in DONE or not os.path.exists(f'{OUT}/people/{id}.png')): W.quantize(200, dither=0).save(f'{OUT}/people/{id}.png', optimize=True)
        t = [f"# {p['name']}", '', f"{'Done: these are in the game' if p['batch'] in DONE else 'On order'}. {len(p['want']) + (id in NEW)} pictures. [Back to the request](../README.md)", '',
             f"Start a new chat for {p['name']}. For each picture{' after the first' if id in NEW else ' below'}, attach **both** images, paste the words, and save the result under the name shown.", '', *([f'<img src="{id}.png" width="380">', ''] if drawn else [])]
        if id in NEW:
            t += [f"## First: who {p['name']} is", '', f'1. Attach **one** image, [`people/{NEW[id]}.png`]({NEW[id]}.png), for the style only.', f'2. Save the result as `turf/art-request/delivered/{id}/sheet.png`.', '3. **Stop there.** Ask the owner on the pull request whether this is the right person.', f'4. After the yes, run `python3 turf/tools/clips/intake.py {id}`. It makes `people/{id}.png`, the first picture for everything below.', '', f'<img src="{NEW[id]}.png" width="300">', '', '```text', sheet_words(p, NEW[id]).rstrip(), '```', '']
        for clip, row in p['want']:
            g = f"{p['arm']}-{clip}-{row}.png"
            t += [f"## {p['name']} {TITLE[clip]}, seen from {'the front' if row == 'front' else 'behind'}", '', f"1. Attach [`people/{id}.png`]({id}.png) first, then [`guides/{g}`](../guides/{g}).", f"2. Save the result as `turf/art-request/delivered/{id}/{clip}-{row}.png`.", '', f'<img src="../guides/{g}" width="300">', '', '```text', words(p, clip, row).rstrip(), '```', '']
        open(f'{OUT}/people/{id}.md', 'w').write('\n'.join(t))
    t = [] if BATCH else ['**Nothing is on order.** Every person on the list is drawn and in the game.', '']
    for b, (head, why) in BATCH.items():
        ps = {i: p for i, p in PEOPLE.items() if p['batch'] == b}
        t += [f"### Batch {b}: {head} ({sum(len(p['want']) + (i in NEW) for i, p in ps.items())} pictures)", '', why, '', '| Person | Holds | Pictures |', '|---|---|---|']
        t += [f"| [{p['name']}](people/{i}.md) | {short(p['weapon'])} | {', '.join(f'{c} {r}' for c, r in p['want']) if len(p['want']) < 6 else 'the person first, then all six' if i in NEW else 'all six'} |" for i, p in ps.items()] + ['']
    f = OUT + '/README.md'; s = open(f).read(); a, b = '<!-- list -->', '<!-- /list -->'
    open(f, 'w').write(s[:s.index(a) + len(a)] + '\n' + '\n'.join(t) + s[s.index(b):])
    print(len(PEOPLE), 'people,', sum(len(p['want']) for p in PEOPLE.values()), 'pictures')

if __name__ == '__main__': main()
