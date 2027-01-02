#!/bin/bash
# Supertonic 3 (Supertone, OpenRAIL): ONNX weights and preset voices
cd "$(dirname "$0")/m"; B=https://huggingface.co/Supertone/supertonic-3/resolve/3cadd1ee6394adea1bd021217a0e650ede09a323
for f in LICENSE config.json onnx/tts.json onnx/unicode_indexer.json onnx/duration_predictor.onnx onnx/text_encoder.onnx onnx/vector_estimator.onnx onnx/vocoder.onnx voice_styles/{F1,F2,F3,F4,F5,M1,M2,M3,M4,M5}.json; do curl -sfL --create-dirs -C - -m 900 -o $f $B/$f; echo "$f $(stat -c %s $f)"; done; echo done
cd ..; pip download supertonic==1.3.1 --no-deps -d pkg -q && mkdir -p src && python3 -m zipfile -e pkg/supertonic-1.3.1-py3-none-any.whl src
