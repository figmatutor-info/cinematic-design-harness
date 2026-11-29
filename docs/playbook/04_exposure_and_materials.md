# 04 · Exposure, materials, detail

## Exposure guide (linear HDR before tone mapping, exposure 0 stops, `tone: 'shoulder'`)
| Element | Guide | Why |
|---|---|---|
| Diffuse albedo | 0.03–0.6; bright whites ≤ 0.7 | pure white surfaces clip under any key |
| Readable printed/screen surface | output ≤ 0.8–1.0 (`E.screenMaterial({ exposure: 0.9 })`) | content above the shoulder loses legibility |
| Thin edge glows / lines | 1.5–3, < 1% of the frame | bloom feeds on area |
| Visible light sources | 2–8, < 2% of the frame | |
| Key light colour (litMaterial `light.color`) | ~1.6–2.6 per channel for a lit diffuse result of 0.2–0.8 | V1 failure: 15 where 2.6 was right |
| Ambient floor (sky/ground) | 0.015–0.03 minimum | pure black reads as a broken frame |

Final-frame warnings (`tools/qa/metrics.py`): neutral clip > 1% of the frame, flat clipped area > 1%, centre 60% more
than 55% black. Paper-white editorial and night scenes trigger *info* flags (white, too_bright, crush) by design.

## Materials (V2 presets on `litMaterial`, share the scene `light`/`fog` objects)
- `E.surfaceMaterial({ roughness, metalness, reflect })` — plastic, lacquer, stone; Fresnel reflection of a procedural
  environment derived from the light (sky, ground, key softbox), no HDR files.
- `E.metalMaterial`, `E.plasticMaterial`, `E.paperMaterial({ fibre })`, `E.screenMaterial({ map, exposure, glare })`.
- `E.glassMaterial({ tint, roughness, ior, edge, edgeWidth, edgeGain, body, bend, refraction })`.
  With `refraction: new E.ScreenRefraction(gfx)` the glass samples what is behind it (roughness blurs = frosted):
  ```js
  gfx.draw(opaqueScene, cam, rt, { color }); refr.capture(rt); gfx.draw(glassScene, cam, rt, { clear: false });
  ```
  Limits: screen-space (no refraction of things off-screen), one glass layer refracts (overlapping panes see the
  opaque scene, not each other). Border light uses UVs 0..1 per face: use `E.kits.geometry.panel` for clean borders.
- `E.ContactShadows(max, { opacity, softness })` — soft elliptical decals; `set(i, x, floorY, z, rx, rz, height, strength)`.
  Use under everything that touches a floor; shadows grow and fade with height.

## Procedural detail without moiré
In `surface` code use `aaStep`, `aaLine(coord, width)`, `aaGrid(vec2, width)`, `aaFade(coord)` (always available in
litMaterial; `E.AA` for custom passes). They resolve to the average value when the pattern gets smaller than a pixel.

## Readable sizes (at 1280×720 output)
Text cap height ≥ 14 px, icons ≥ 24 px, meaningful marks on 3D surfaces at least the same after projection.
