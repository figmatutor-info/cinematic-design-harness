# 05 · 2D ↔ 3D and the camera

## Six ways 2D and 3D meet (choose by meaning)
1. **Lift** — a flat frame becomes a surface in a world (pixel-matched portal; same SharedDrawing key and function).
2. **Flatten** — a 3D view resolves into a plan/diagram (top-down camera, `C.topDown`, then a 2D layer takes over).
3. **Screen in world** — 2D UI lives on a 3D surface (`E.screenMaterial` with a SharedDrawing texture).
4. **Annotation** — 2D marks follow 3D points (`E.framing.projectQuad`), drawn in an ungraded layer on top.
5. **Editorial after 3D** — the 3D world gives way to a typographic page (daybreak/line), the grade continues.
6. **One data module** — both views are drawn from the same data/drawing function, never look-alikes.
Grade continuity: 2D layers are not graded by `post.run`; match their palette to the graded 3D by eye on the contact sheet.

## Camera (V2)
- `new E.CameraTrack({ pos, look, fov, roll, dist, up })`: each channel has its own key times and easing (`ease` is
  the easing *into* a key; `{ keys, spline: true }` for a smooth path); `dist` is interpolated in log space (dolly with
  constant perceived speed); `sample(t, pose, ride)` adds a data-riding offset.
- Shots from `E.kits.camera`: `dolly`, `push`, `orbit`, `crane`, `topDown`, `dollyZoom`, `sequence`, `frameDistance`, `mm`/`fov`.
- `E.applyPose` accepts `pose.up` and handles straight-down/up views (V1 degenerated).
- `new E.CameraGuard({ bounds, minY, obstacles: [Box3|Sphere], margin })`; `guard.apply(pose)` after sampling. Every
  correction is a QA event (`deck.test.qa()`): a guard that fires often means the path is wrong, fix the keys.
- Handheld only as breath (≤ 1–2 cm); it is 0 under reduced motion (`E.motion.scale`).
- Classic guides still apply: eye height 1.4–1.7 m, walking speed 0.3–1 m/s, move only to reveal, ease out longer than in.
