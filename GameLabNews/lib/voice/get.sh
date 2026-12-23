#!/bin/bash
# bash lib/voice/get.sh <model dir>   fetches the guide voice (about 3.3 GB) and the listener that checks it (about 0.5 GB). Both MIT.
# Hosts it needs: huggingface.co, us.aws.cdn.hf.co, cas-bridge.xethub.hf.co, cdn-lfs-us-1.hf.co. Then: pip install onnxruntime tokenizers librosa soundfile faster-whisper
set -e; mkdir -p "$1/onnx" "$1/wh"; cd "$1"; HF=https://huggingface.co; V=$HF/ResembleAI/chatterbox-turbo-ONNX/resolve/main; W=$HF/Systran/faster-whisper-small.en/resolve/main
for f in conditional_decoder embed_tokens language_model speech_encoder; do for x in onnx onnx_data; do curl -fL -C - --retry 5 -o onnx/$f.$x $V/onnx/$f.$x; done; done
curl -fL -o tokenizer.json $V/tokenizer.json; for f in config.json model.bin tokenizer.json vocabulary.txt; do curl -fL -C - --retry 5 -o wh/$f $W/$f; done
