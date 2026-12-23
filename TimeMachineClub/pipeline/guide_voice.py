"""python pipeline/guide_voice.py episodes/specs/<id>.json <model.onnx>   (needs piper-tts): a guide voice for review cuts only, one wav per line into work/<id>/s<i>.mp3 (never published)"""
import sys, json, subprocess, os, wave
from piper_tts import PiperVoice, SynthesisConfig
import pathlib; pathlib.Path('work').mkdir(exist_ok=True)
J=json.load(open(sys.argv[1])); v=PiperVoice.load(sys.argv[2]); W='work/'+J['id']; os.makedirs(W,exist_ok=True)
for i,s in enumerate(J['sentences']):
    with wave.open(f'{W}/g{i}.wav','wb') as w: v.synthesize_wav(s,w,syn_config=SynthesisConfig(length_scale=1.0,noise_scale=.6,noise_w_scale=.5))
    subprocess.run(['ffmpeg','-v','error','-y','-i',f'{W}/g{i}.wav','-b:a','192k',f'{W}/s{i}.mp3'],check=True)
