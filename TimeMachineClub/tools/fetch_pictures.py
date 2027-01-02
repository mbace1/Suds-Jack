"""python tools/fetch_pictures.py ep06   the old pictures of an episode, from Wikimedia Commons into studio/public/ep6assets.
The list is episodes/ep06/pictures.txt: name here :: width :: name on Commons. Three of the lists need one more step, a cut-out: tools/pictures/ (see CREDITS.md).
One at a time, at a size Wikimedia keeps ready (330, 500, 960, 1280, 1920), with a pause between them. When Wikimedia says "wait", it waits. Please keep it that way:
a faster script gets this whole address blocked for everybody who uses it. Never ask for the full-size originals."""
import hashlib, os, sys, time, urllib.error, urllib.parse, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__)); EP = sys.argv[1]; OUT = os.path.join(HERE, '..', 'studio', 'public', f'ep{int(EP[2:])}assets'); os.makedirs(OUT, exist_ok=True)
UA = 'history-film-photo-research/1.0 (film research; low volume)'
for line in open(os.path.join(HERE, '..', 'episodes', EP, 'pictures.txt')).read().splitlines():
    if '::' not in line: continue
    out, w, n = line.split('::'); p = os.path.join(OUT, out)
    if os.path.exists(p): continue
    n = n.replace(' ', '_'); h = hashlib.md5(n.encode()).hexdigest(); q = urllib.parse.quote(n); u = f'https://thumb.wikimedia.org/wikipedia/commons/thumb/{h[0]}/{h[:2]}/{q}/{w}px-{q}'
    for _ in range(5):
        try: open(p, 'wb').write(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': UA}), timeout=60).read()); print(out); break
        except urllib.error.HTTPError as e:
            if e.code != 429: raise
            s = max(20, int(e.headers.get('retry-after') or 60)) + 5; print(out, 'told to wait', s, 's'); time.sleep(s)
    time.sleep(10)
