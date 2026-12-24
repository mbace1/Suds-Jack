"""pick.py <id> [takes]: several takes of every line, a small whisper listens, the clearest is kept. writes "seed" into specs/<id>.json"""
import os,sys,json,re,difflib,numpy as np,librosa; sys.path[:0]=[os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','st')]; from say import speak,SR; from faster_whisper import WhisperModel
m=WhisperModel(os.environ['WHISPER'],device='cpu',compute_type='int8',cpu_threads=2); f=f'specs/{sys.argv[1]}.json'; J=json.load(open(f)); N=int(sys.argv[2]) if len(sys.argv)>2 else 5; c=lambda t: re.sub(r'[^a-zåäö0-9 ]','',t.lower()).strip(); seeds=[]
for i,s in enumerate(J['sentences']):
    t=s
    for a,b in J.get('say',{}).items(): t=t.replace(a,b)
    best=(-1,0,'')
    for k in range(N):
        w=librosa.resample(speak(t.replace('”','"'),'F1',J.get('pace',[1.05]*99)[i],14,i+100*k),orig_sr=SR,target_sr=16000); q,_=m.transcribe(w,language='fi',beam_size=4); h=' '.join(x.text.strip() for x in q); r=max(difflib.SequenceMatcher(None,c(h),c(x)).ratio() for x in (s,t)); D=re.findall(r'\d+',s); r-=.2*sum(d not in h for d in D) if any(ch.isdigit() for ch in h) else 0
        if r>best[0]+.004: best=(r,i+100*k,h)
        if best[0]>.985: break
    seeds.append(best[1]); print(i,round(best[0],2),best[1],best[2],flush=True)
J['seed']=seeds; json.dump(J,open(f,'w'),ensure_ascii=False,indent=1); print('picked')
