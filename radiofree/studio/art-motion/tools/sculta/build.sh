#!/usr/bin/env bash
# Re-export every tools/sculta/*.sculta to tools/sculta/models/*.glb with the sculta CLI.
# Sculta is GPL-3.0: it is installed into a scratch folder at build time and never committed here.
#   tools/sculta/build.sh [scratch dir]
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd); W=${1:-$(mktemp -d)}
(cd "$W" && { [ -f package.json ] || npm init -y >/dev/null; } && npm install --ignore-scripts --silent sculta-3d)
mkdir -p "$HERE/models"
for f in "$HERE"/*.sculta; do n=$(basename "$f" .sculta); "$W/node_modules/.bin/sculta" eval --strict --scene --out "$HERE/models/$n.glb" "$f" | tail -1; done
