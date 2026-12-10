"""Not Yet Listed, the Helsinki cut (RFH · Helsinki 9) — the cue sheet, VERSION B: SPEAK-AND-SPELL MUNICIPAL.
Its own kit: MUNICIPAL (pipeline/sound/municipal.py). Owner, 10 Dec: "Try new sounds." The whole score is a
synthesised voice and office machines.
  bed    a formant choir on "ooh" holding one suspended chord, all the way through
  type   a teletype types every caption word as it appears; a carriage return and its bell when a caption is complete
  s1     each pin is a rubber date stamp
  s2     the price tag: an adding machine prints the total; the hall: the photocopier's lamp travelling
  s3     the public-address chime just before the cut; under the shot an announcement nobody can make out (formant
         babble, no words) and a dial tone — which is cut off dead on "not heard"
  s4     the windows: a desk lamp's switch
  s5     the card is date-stamped; on "yard shop" a toy shop's jingle, far too cheerful; then the station's sting
    uv run --with numpy --with soundfile python clay/listed-hel/score_b.py <events.json> <out.wav> [<report.json> <stems>]
"""
import sys, json
from pathlib import Path
import numpy as np
sys.path[:0] = [str(Path(__file__).resolve().parents[2] / 'pipeline' / 'sound')]
from mix import Session
from stems import sting
from rfsound import SR, lamp_click, scanner
from municipal import Municipal as K, choir_pad, type_word, carriage, date_stamp, pa_chime, pa_voice, dial_tone, line_drop, adding, toy_jingle
from sfx import _fade

EV = json.load(open(sys.argv[1])); OUT = sys.argv[2]
REP = sys.argv[3] if len(sys.argv) > 3 else None; STEMS = sys.argv[4] if len(sys.argv) > 4 else None
T = {k: v for k, v in EV.items() if isinstance(v, (int, float))}; END = T['end']
pop = lambda w: next(x['t'] for x in EV['words'] if x['pop'] and x['w'].lower().startswith(w))
s = Session(END + 0.5, K)

# the bed: the choir, one chord, never resolving
s.note(_fade(choir_pad(END + 0.3, seed=4), 1.2, 0.8), 0.0, 0.2, 0.0, 0.45, stem='choir', name='the choir: ooh, one suspended chord')

# the teletype: every word as it appears; the carriage and its bell at the end of each caption
for i, w in enumerate(EV['words']):
    n = max(1, len([c for c in w['w'] if c.isalnum()]))
    s.fx(type_word(n, i), w['t'] - 0.02, 0.17 if not w['pop'] else 0.24, -0.3, wet=0.1, name=f'typed: {w["w"]}')
last = {}
for w in EV['words']: last[w['caption']] = max(last.get(w['caption'], 0), w['t'])
for cid, t in last.items(): s.fx(carriage(), t + 0.55, 0.15, -0.25, wet=0.15, name=f'carriage return ({cid})')

# s1: Finland — the teletype rattles off the count (a long run of keys while the 145 land), a carriage bell when it stops,
# and one stamp where Helsinki is ringed
s.fx(type_word(64, 145, rate=30.0), T['rain'], 0.2, 0.3, wet=0.1, name='the count, rattled off: 145')
s.fx(carriage(), T['count'], 0.2, 0.3, wet=0.15, name='the count stops: the carriage and its bell')
s.fx(date_stamp(7, 0.9), T['ring'], 0.38, 0.1, wet=0.15, name='Helsinki, ringed: a stamp')

# s2: the pins are date-stamped onto the map
for i in range(5): s.fx(date_stamp(i, 1.0), T[f'pin{i + 1}'], 0.42, -0.3 + 0.15 * i, wet=0.15, name=f'pin {i + 1}: a rubber date stamp')

# s3: the total; the copier
s.fx(adding(0.6), T['tag'], 0.36, 0.25, wet=0.12, name='the price tag: an adding machine prints the total')
s.fx(scanner(1.4, 5), T['hall'], 0.3, 0.1, wet=0.15, name="the hall: a photocopier's lamp travelling")

# s4: the PA chime, the announcement nobody can make out, the dial tone that is cut off
s.fx(pa_chime(), T['s4'] - 1.25, 0.34, 0.35, wet=0.5, name='the public-address chime')
s.fx(pa_voice(T['s5'] - T['s4'] - 0.5, 2), T['s4'] + 0.25, 0.2, 0.35, wet=0.55, name='the announcement, two rooms away (no words)')
cut = pop('not'); dt = dial_tone(cut - T['tray'])
s.fx(dt, T['tray'], 0.1, -0.35, wet=0.05, name='a dial tone')
s.fx(line_drop(), cut, 0.4, -0.35, wet=0.1, name='not heard: the line goes dead')

# s5: the windows
s.fx(lamp_click(), T['windows'], 0.4, 0.2, wet=0.2, name="the windows: a desk lamp's switch")

# s5 (the board): the card; the jingle
s.fx(date_stamp(9, 0.9), T['card'], 0.4, 0.1, wet=0.15, name='the card: date-stamped')
s.fx(toy_jingle(), pop('yard'), 0.3, 0.15, wet=0.3, name="a yard shop: the toy shop's jingle")
sting(s, END - 0.6)
cues = [(k, T[k]) for k in EV['cueNames']]
s.render(OUT, ring_from=END - 0.45, tau=0.35, end=END, cues=cues, exempt={}, quiet=[], stems_dir=STEMS, report=REP)
