#!/bin/bash
# go.sh <script> <shot> <out> <pct> <samples> [first last step]
cd "$(dirname "$0")"; exec uv run -q --with bpy --with numpy --with scikit-image --with pillow python -u "$@"
