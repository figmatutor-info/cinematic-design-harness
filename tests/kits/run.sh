#!/bin/bash
cd "$(dirname "$0")/../..";  D=tests/kits; L=$D/run.log; echo "start $(date +%T)" > $L
node tools/qa/selftest.mjs $D/kits.html $D/selftest.json 960x540 >> $L 2>&1; echo "selftest exit=$? $(date +%T)" >> $L
rm -rf $D/frames; node tools/qa/golden.mjs $D/kits.html $D/frames 1280x720 >> $L 2>&1; echo "frames done $(date +%T)" >> $L
python3 tools/qa/contact.py $D/frames $D/sheet.jpg 2 1600 >> $L 2>&1
node tools/qa/audio_render.mjs $D/kits.html $D/audio.wav >> $L 2>&1; echo "audio done $(date +%T)" >> $L
