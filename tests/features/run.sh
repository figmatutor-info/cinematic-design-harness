#!/bin/bash
cd "$(dirname "$0")/../..";  D=tests/features; L=$D/run.log; echo "start $(date +%T)" > $L
node tools/qa/selftest.mjs $D/features.html $D/selftest.json 960x540 >> $L 2>&1; echo "selftest exit=$? $(date +%T)" >> $L
rm -rf $D/frames; node tools/qa/golden.mjs $D/features.html $D/frames 960x540 >> $L 2>&1; echo "frames done $(date +%T)" >> $L
node tools/qa/audio_render.mjs $D/features.html $D/audio.wav >> $L 2>&1; echo "audio done $(date +%T)" >> $L
