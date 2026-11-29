/* Cinematic kit: camera 1.0.0 (V2, optional). Shot builders that return E.CameraTrack definitions (plain data you
 * can edit), plus lens maths. A shot is a motivated move, not a style: pick by what the shot must reveal.
 *   var track = new E.CameraTrack(C.push({ look: [0, 1.5, 0], from: [0, 1.6, 9], dist: [9, 3.5] }));
 *   track.sample(s.p[0], pose); E.applyPose(cam, pose, gfx.aspect);                                   */
(window.CinematicKitDefs = window.CinematicKitDefs || {}).camera = function (E) {
  'use strict';
  var THREE = E.THREE, D = Math.PI / 180;
  var EYE = 1.6, WALK = 0.7;
  /** straight move between two positions looking at a point (ease into the end; hold = rest at ends) */
  function dolly(o) { return { pos: [{ t: 0, v: o.from }, { t: 1, v: o.to, ease: o.ease || 'inOutCubic' }], look: [{ t: 0, v: o.look }, { t: 1, v: o.lookTo || o.look, ease: o.ease || 'inOutCubic' }], fov: [{ t: 0, v: o.fov || 40 }, { t: 1, v: o.fovTo || o.fov || 40 }] }; }
  /** push in / pull out along the line to `look`, distance in log space (constant perceived speed) */
  function push(o) { return { pos: [{ t: 0, v: o.from }], look: [{ t: 0, v: o.look }], dist: [{ t: 0, v: o.dist[0] }, { t: 1, v: o.dist[1], ease: o.ease || 'outCubic' }], fov: [{ t: 0, v: o.fov || 40 }] }; }
  /** arc around a target (spline through `steps` keys), azimuth/elevation in degrees */
  function orbit(o) {
    var n = o.steps || 6, pos = [], el0 = o.el0 == null ? 12 : o.el0, el1 = o.el1 == null ? el0 : o.el1, t = o.target;
    for (var i = 0; i <= n; i++) { var k = i / n, az = (o.az0 + (o.az1 - o.az0) * k) * D, el = (el0 + (el1 - el0) * k) * D; pos.push({ t: k, v: [t[0] + Math.sin(az) * Math.cos(el) * o.radius, t[1] + Math.sin(el) * o.radius, t[2] + Math.cos(az) * Math.cos(el) * o.radius] }); }
    return { pos: { keys: pos, spline: true }, look: [{ t: 0, v: t }], fov: [{ t: 0, v: o.fov || 40 }] };
  }
  /** vertical rise or descent at a fixed ground position */
  function crane(o) { return { pos: [{ t: 0, v: [o.x, o.y0, o.z] }, { t: 1, v: [o.x, o.y1, o.z], ease: o.ease || 'inOutCubic' }], look: [{ t: 0, v: [o.target[0], o.lookY0 == null ? o.target[1] : o.lookY0, o.target[2]] }, { t: 1, v: [o.target[0], o.lookY1 == null ? o.target[1] : o.lookY1, o.target[2]], ease: o.ease || 'inOutCubic' }], fov: [{ t: 0, v: o.fov || 40 }] }; }
  /** straight down at a target (engine handles the degenerate up vector), optional roll */
  function topDown(o) { var t = o.target; return { pos: [{ t: 0, v: [t[0], t[1] + o.height, t[2]] }, { t: 1, v: [t[0], t[1] + (o.heightTo || o.height), t[2]], ease: o.ease || 'inOutCubic' }], look: [{ t: 0, v: t }], roll: [{ t: 0, v: o.roll0 || 0 }, { t: 1, v: o.roll1 || 0 }], fov: [{ t: 0, v: o.fov || 45 }] }; }
  /** dolly zoom: subject keeps its size while the background stretches (distance and fov move together) */
  function dollyZoom(o) {
    var n = o.steps || 8, dir = new THREE.Vector3().fromArray(o.from).sub(new THREE.Vector3().fromArray(o.target)).normalize(), fov = [], dist = [];
    var h = o.subjectHeight, fill = o.fill || 0.6;
    for (var i = 0; i <= n; i++) { var k = i / n, d = Math.exp(Math.log(o.d0) + (Math.log(o.d1) - Math.log(o.d0)) * k); dist.push({ t: k, v: d, ease: 'linear' }); fov.push({ t: k, v: 2 * Math.atan(h / (2 * d * fill)) / D, ease: 'linear' }); }
    return { pos: [{ t: 0, v: [o.target[0] + dir.x, o.target[1] + dir.y, o.target[2] + dir.z] }], look: [{ t: 0, v: o.target }], dist: { keys: dist }, fov: { keys: fov } };
  }
  /** distance that frames a bounding sphere of radius r with vertical fov (deg) and margin */
  function frameDistance(r, fovDeg, aspect, margin) { var vf = fovDeg * D, hf = 2 * Math.atan(Math.tan(vf / 2) * (aspect || 16 / 9)), f = Math.min(vf, hf); return r * (margin || 1.15) / Math.sin(f / 2); }
  /** 35 mm-equivalent focal length <-> vertical fov (deg) for a 24 mm-tall frame */
  function mm(fovDeg) { return 12 / Math.tan(fovDeg * D / 2); }
  function fov(focalMm) { return 2 * Math.atan(12 / focalMm) / D; }
  /** concatenate shots in time: [[track, duration], ...] -> one TrackDef over the summed duration (keys rescaled to 0..1) */
  function sequence(parts) {
    var total = parts.reduce(function (a, p) { return a + p[1]; }, 0), out = {}, t0 = 0;
    parts.forEach(function (p) {
      var def = p[0], span = p[1] / total;
      ['pos', 'look', 'fov', 'roll', 'dist'].forEach(function (ch) {
        if (!def[ch]) return; var keys = Array.isArray(def[ch]) ? def[ch] : def[ch].keys;
        out[ch] = out[ch] || [];
        keys.forEach(function (k) { out[ch].push({ t: t0 + k.t * span, v: k.v, ease: k.ease }); });
      });
      t0 += span;
    });
    return out;
  }
  return { version: '1.0.0', EYE: EYE, WALK: WALK, dolly: dolly, push: push, orbit: orbit, crane: crane, topDown: topDown, dollyZoom: dollyZoom, frameDistance: frameDistance, mm: mm, fov: fov, sequence: sequence };
};
