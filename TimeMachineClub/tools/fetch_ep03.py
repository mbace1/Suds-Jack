"""python tools/fetch_ep03.py   the pictures of episode 3, from Wikimedia Commons into studio/public/ep3assets.
One at a time, at a size Wikimedia keeps ready, with a pause between them. When Wikimedia says "wait", it waits. Please keep it that way: a faster script gets
this whole address blocked for everybody who uses it. Never ask for the full-size originals (width 0): that is what gets a ten-minute ban.
type.jpg and light.jpg are our own: pitch/2026-12-23/scene.py, then ffmpeg to jpg. koski.mp4: see episodes/ep03/CREDITS.md."""
import hashlib, os, subprocess, sys, time, urllib.error, urllib.parse, urllib.request
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'studio', 'public', 'ep3assets'); os.makedirs(OUT, exist_ok=True)
UA = 'history-film-photo-research/1.0 (film research; low volume)'
# name here :: width (0 = the original file) :: name on Commons
FILES = [l.split('::') for l in '''haava.jpg::1920::Akseli Gallen-Kallela - Haavakuume (1889).jpg
old.jpg::1920::Elias Lönnrot (musketti.M012-HK10000-14).jpg
beggar.jpg::1920::Robert Wilhelm Ekman - Beggar Family on the Road - A I 39 - Finnish National Gallery.jpg
print.jpg::1920::Photograph of a print of Elias Lönnrot. (14724979991).jpg
savo.jpg::1920::Robert Wilhelm Ekman - Pentti Lyytinen Recites Poems in a Cottage in Savo.jpg
poets.jpg::1920::Akseli Gallen-Kallela - Lönnrot and the Oral Poets.jpg
toipilas.jpg::1920::Helene Schjerfbeck - The Convalescent.jpg
helsinki.jpg::1920::Commission scientifique du Nord - B. Lauvergne - Vue de Helsinki.jpg
veins.png::330::Gray574.png
arteries.png::330::Gray528.png'''.splitlines()]
for out, w, n in FILES:
    p = os.path.join(OUT, out)
    if os.path.exists(p): continue
    n = n.replace(' ', '_'); h = hashlib.md5(n.encode()).hexdigest(); q = urllib.parse.quote(n)
    u = f'https://upload.wikimedia.org/wikipedia/commons/{h[0]}/{h[:2]}/{q}' if w == '0' else f'https://thumb.wikimedia.org/wikipedia/commons/thumb/{h[0]}/{h[:2]}/{q}/{w}px-{q}'
    for _ in range(4):
        try: open(p, 'wb').write(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': UA}), timeout=60).read()); print(out); break
        except urllib.error.HTTPError as e:
            if e.code != 429: raise
            s = int(e.headers.get('retry-after') or 60) + 5; print(out, 'told to wait', s, 's'); time.sleep(s)
    time.sleep(10)
