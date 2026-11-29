#!/bin/bash
# Regenerate the V1 golden baseline (only needed if the baseline folders are lost): tests/golden/{demo,ag}-v1
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$ROOT"
for n in demo ag; do node tools/qa/golden.mjs tests/$n-v1.html tests/golden/$n-v1 640x360; done
