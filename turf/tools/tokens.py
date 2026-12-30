"""One ?v= per module, moved when its bytes moved. Run from turf/ before a commit:
    python3 tools/tokens.py [ref]
Compares with `ref` (default HEAD). A module whose bytes changed gets the next
number in every place that names it, which changes those files too, so it goes
round until nothing moves. main.js's number lives in index.html."""
import re,subprocess,sys,glob,os
ref=sys.argv[1] if len(sys.argv)>1 else 'HEAD'
def old(f):
    r=subprocess.run(['git','show',f'{ref}:./{f}'],capture_output=True,text=True); return r.stdout if r.returncode==0 else None
strip=lambda t: re.sub(r'\?v=\d+','',t)
mods=[os.path.basename(f) for f in glob.glob('js/*.js')]
files=glob.glob('js/*.js')+['index.html']
was={}   # module -> number at ref
for f in files:
    for m,v in re.findall(r"([\w-]+\.js)\?v=(\d+)",old(f) or ''): 
        if m in mods: was[m]=max(was.get(m,0),int(v))
text={f:open(f).read() for f in files}
changed={m for m in mods if old('js/'+m) is None or strip(old('js/'+m))!=strip(text['js/'+m])}
while True:
    more={m for m in mods if m not in changed and any(re.search(r'(?:\./|js/)'+re.escape(c)+r'\?v=',text['js/'+m]) for c in changed)}
    if not more: break
    changed|=more
new={m:(was.get(m,0)+1 if m in changed else was.get(m)) for m in mods}
for f in files:
    t=re.sub(r"((?:\./|js/)([\w-]+\.js))\?v=\d+",lambda m: f"{m[1]}?v={new[m[2]]}" if m[2] in new and new[m[2]] else m[0],text[f])
    if t!=text[f]: open(f,'w').write(t)
print('moved:',', '.join(f'{m} {new[m]}' for m in sorted(changed)))
