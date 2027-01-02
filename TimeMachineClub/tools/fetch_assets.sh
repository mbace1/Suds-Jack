#!/bin/bash
# Downloads the CC0 / free-licence media used by the proof episode into studio/public/ (nothing here is committed).
# Licences: see ../CREDITS.md. Run from kids-channel/:  bash tools/fetch_assets.sh
set -e
P="$(cd "$(dirname "$0")/.." && pwd)/studio/public"; mkdir -p "$P"/{art,media,tex,draco,layers}
# 1. Met Open Access (CC0): Tomb of Ipuy painting 547713, Wild Feline 544547, Coffin of Khnumnakht 544326
for id in 547713 544547 544326; do
  u=$(curl -s -m 30 "https://collectionapi.metmuseum.org/public/collection/v1/objects/$id" | python3 -c "import json,sys;d=json.load(sys.stdin);assert d['isPublicDomain'];print(d['primaryImage'])")
  curl -s -m 120 -o "$P/art/$id.jpg" "$u"
done
# 2. Cleveland Museum of Art Open Access (CC0): canopic jar with falcon's head, 1921.1018 (Draco GLB)
curl -s -m 120 -o "$P/media/canopic.glb" https://3d.clevelandart.org/1921.1018/mobile/1921.1018.glb
# 3. Poly Haven (CC0): HDRI studio_small_09 (2k) and large_sandstone_blocks_01 (1k PBR)
curl -s -m 120 -o "$P/studio.hdr" https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/studio_small_09_2k.hdr
for m in diff nor_gl rough; do
  curl -s -m 60 -o "$P/tex/large_sandstone_blocks_01-${m/_gl/}.jpg" "https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/large_sandstone_blocks_01/large_sandstone_blocks_01_${m}_1k.jpg"
done
# 4. Pexels free video (Pexels licence, commercial use OK, no attribution required): "Drone Footage of a Pyramid", 8134952
curl -s -m 200 -o /tmp/pexels_8134952.mp4 https://videos.pexels.com/video-files/8134952/8134952-uhd_2560_1440_24fps.mp4
ffmpeg -v error -y -ss 4 -t 8.5 -i /tmp/pexels_8134952.mp4 -vf "crop=810:1440:900:0,scale=1080:1920:flags=lanczos,fps=60" -an -c:v libx264 -crf 20 -pix_fmt yuv420p "$P/media/pyramid_establishing.mp4"
# 5. Draco decoder shipped with three.js
cp "$P/../node_modules/three/examples/jsm/libs/draco/gltf/"* "$P/draco/"
echo "now cut the coffin layer: python tools/cutout.py studio/public/art/544326.jpg studio/public/layers/coffin_cut.png"
