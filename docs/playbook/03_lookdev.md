# 03 · Look development (gate before the full build)

V1 built everything and fixed exposure and materials afterwards (three of four refinement passes went to basics). V2
fixes the look first, on the real engine.

1. **Blocking:** grey materials, final camera and composition for each scene's hero moment.
2. **Hero frame:** light, exposure, materials and type for that one moment, built in the real scene code.
3. **Render with the engine:** `python3 tools/harness.py lookdev <project> --frames scene:beat:time,... --size 1920x1080`
   writes PNGs to `lookdev/`. Text descriptions or AI images are not lookdev.
4. **Measure:** `python3 tools/qa/metrics.py <project>/lookdev` (exposure warnings) and review with the rubric.
5. **Approve:** show the PNGs to the user; record `harness.py stage <project> lookdev approved --note "..."`.
6. Only then extend the look to all beats.

Craft passes after the build, in this order, each with an exit criterion:

| Pass | Exit criterion |
|---|---|
| Light & exposure | no unexplained `clip`/`flat_clip` warnings; readable surfaces ≤ 1.0 linear |
| Materials | each material reads as itself at the camera distance it is seen from |
| Detail | no moiré/flicker on static frames; props read as made objects in silhouette |
| Motion | mid-beat and boundary frames clean (no blackouts, pops, camera inside geometry) |
| Sound | offline render: no generator errors, no clipping, no unintended silence |
