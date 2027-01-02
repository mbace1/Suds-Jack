"""guide.py specs/<id>.json [voice] : a guide voice for review cuts only, one wav per line into work/<id>/s<i>.mp3 (never published).
Supertonic 3 (say.py) instead of Piper since 24 Dec: livelier melody, clean Finnish. "say": how a number is read aloud; "pace": speed per line."""
import sys, json, subprocess, os; import soundfile as sf; H=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[H+'/voice', H+'/../st']; from say import speak, SR      # voice/get.sh fetches the model and `pip download supertonic --no-deps` gives src/
J=json.load(open(sys.argv[1])); V=sys.argv[2] if len(sys.argv)>2 else 'F1'; W='work/'+J['id']; os.makedirs(W,exist_ok=True)
for i,s in enumerate(J['sentences']):
    for a,b in J.get('say',{}).items(): s=s.replace(a,b)
    sf.write(f'{W}/g{i}.wav',speak(s.replace('”','"'),V,J.get('pace',[1.05]*99)[i],14,J.get('seed',list(range(99)))[i]),SR)
    subprocess.run(['ffmpeg','-v','error','-y','-i',f'{W}/g{i}.wav','-b:a','192k',f'{W}/s{i}.mp3'],check=True)
