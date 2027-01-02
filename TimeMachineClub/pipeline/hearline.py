"""hearline.py ep12 [ep13 ..]: every line, heard alone (voice) and in the mix; how much of the text a small whisper gets right"""
import os,sys,json,subprocess,difflib,re,numpy as np; from faster_whisper import WhisperModel
m=WhisperModel(os.environ['WHISPER'],device='cpu',compute_type='int8',cpu_threads=3); c=lambda t: re.sub(r'[^a-zåäö ]','',t.lower()).strip()
def rd(f): return np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','1','-ar','16000','-']),np.float32)
for e in sys.argv[1:]:
    J=json.load(open(f'specs/{e}_fi.json')); tl=json.load(open(f'studio/public/{e}_fi/timeline.json')); V=rd(f'work/{e}_fi/voice.wav'); M=rd(f'studio/public/{e}_fi/mix.wav')
    for s in tl['sentences']:
        T=s['text']; 
        for a,b in J.get('say',{}).items(): T=T.replace(a,b)
        o=[]
        for Y in (V,M):
            y=Y[int(max(0,s['s']-.15)*16000):int((s['e']+.2)*16000)]; q,_=m.transcribe(y,language='fi',beam_size=1); t=' '.join(x.text.strip() for x in q); o.append((round(difflib.SequenceMatcher(None,c(t),c(T)).ratio(),2),t))
        print(e,s['i'],o[0][0],o[1][0],'|',o[0][1] if o[0][0]<.93 else '','|',o[1][1] if o[1][0]<.93 else '',flush=True)
