/* Cinematic kit: geometry 1.0.0 (V2, optional). Shapes that read as made objects rather than placeholder boxes
 * (rounded, bevelled, normalised UVs) and layout samplers for placing many things. Returns THREE geometries/data.
 *   var geo = G.panel(1.2, 0.8, { radius: 0.06, depth: 0.02, bevel: 0.006 });   // front-face UVs span 0..1
 *   var pts = G.poisson(10, 6, 0.6, 7);                                         // [[x, y], ...]          */
(window.CinematicKitDefs = window.CinematicKitDefs || {}).geometry = function (E) {
  'use strict';
  var THREE = E.THREE;
  function roundedRectShape(w, h, r) {
    r = Math.min(r, w / 2, h / 2); var s = new THREE.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
  }
  /** rounded, bevelled slab centred on the origin, facing +z; UVs remapped to 0..1 over w × h */
  function panel(w, h, o) {
    o = o || {}; var depth = o.depth == null ? 0.02 : o.depth, bevel = o.bevel == null ? Math.min(0.006, depth / 3) : o.bevel;
    var g = new THREE.ExtrudeGeometry(roundedRectShape(w, h, o.radius == null ? Math.min(w, h) * 0.06 : o.radius), {
      depth: Math.max(1e-4, depth - bevel * 2), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: o.bevelSegments || 2, curveSegments: o.segments || 6 });
    g.translate(0, 0, -(depth - bevel * 2) / 2);
    var p = g.attributes.position, uv = g.attributes.uv;
    for (var i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + w / 2) / w, (p.getY(i) + h / 2) / h);
    uv.needsUpdate = true; g.computeVertexNormals(); return g;
  }
  function roundedBox(w, h, d, r, seg) { return panel(w, h, { depth: d, radius: r, bevel: Math.min(r, d / 2.2), bevelSegments: seg || 3 }); }
  /** Poisson-disk samples in [0,w]x[0,h] (Bridson), deterministic by seed */
  function poisson(w, h, minDist, seed, max) {
    var rnd = E.rng(seed || 1), cell = minDist / Math.SQRT2, gw = Math.ceil(w / cell), gh = Math.ceil(h / cell), grid = new Array(gw * gh).fill(-1);
    var pts = [], active = [], add = function (x, y) { pts.push([x, y]); active.push(pts.length - 1); grid[Math.floor(y / cell) * gw + Math.floor(x / cell)] = pts.length - 1; };
    add(rnd() * w, rnd() * h);
    while (active.length && pts.length < (max || 1e5)) {
      var ai = Math.floor(rnd() * active.length), base = pts[active[ai]], found = false;
      for (var k = 0; k < 24; k++) {
        var a = rnd() * Math.PI * 2, rr = minDist * (1 + rnd()), x = base[0] + Math.cos(a) * rr, y = base[1] + Math.sin(a) * rr;
        if (x < 0 || y < 0 || x >= w || y >= h) continue;
        var cx = Math.floor(x / cell), cy = Math.floor(y / cell), ok = true;
        for (var yy = Math.max(0, cy - 2); yy <= Math.min(gh - 1, cy + 2) && ok; yy++) for (var xx = Math.max(0, cx - 2); xx <= Math.min(gw - 1, cx + 2); xx++) {
          var j = grid[yy * gw + xx]; if (j >= 0) { var dx = pts[j][0] - x, dy = pts[j][1] - y; if (dx * dx + dy * dy < minDist * minDist) { ok = false; break; } }
        }
        if (ok) { add(x, y); found = true; break; }
      }
      if (!found) active.splice(ai, 1);
    }
    return pts;
  }
  function ring(n, r, o) { o = o || {}; var a0 = o.start || 0, arc = o.arc == null ? Math.PI * 2 : o.arc, out = []; for (var i = 0; i < n; i++) { var a = a0 + arc * (arc >= Math.PI * 2 - 1e-6 ? i / n : i / Math.max(1, n - 1)); out.push([Math.cos(a) * r, Math.sin(a) * r, a]); } return out; }
  function grid(nx, ny, sx, sy, o) { o = o || {}; var out = []; for (var j = 0; j < ny; j++) for (var i = 0; i < nx; i++) out.push([(i - (o.center === false ? 0 : (nx - 1) / 2)) * sx, (j - (o.center === false ? 0 : (ny - 1) / 2)) * sy, i, j]); return out; }
  /** sunflower (phyllotaxis) distribution: even density disc of n points */
  function phyllotaxis(n, scale) { var out = [], ga = Math.PI * (3 - Math.sqrt(5)); for (var i = 0; i < n; i++) { var r = scale * Math.sqrt(i + 0.5), a = i * ga; out.push([Math.cos(a) * r, Math.sin(a) * r]); } return out; }
  function edges(geo, deg) { return new THREE.EdgesGeometry(geo, deg == null ? 20 : deg); }
  /** displace vertices along normals by seeded noise (organic variation of a clean primitive) */
  function jitter(geo, amount, seed) {
    var g = geo.index ? geo.toNonIndexed() : geo.clone(); g.computeVertexNormals(); var p = g.attributes.position, n = g.attributes.normal, s = seed || 1;
    for (var i = 0; i < p.count; i++) { var k = E.noise1(p.getX(i) * 3.1 + p.getY(i) * 5.7 + p.getZ(i) * 4.3 + s * 11.0) * amount; p.setXYZ(i, p.getX(i) + n.getX(i) * k, p.getY(i) + n.getY(i) * k, p.getZ(i) + n.getZ(i) * k); }
    g.computeVertexNormals(); return g;
  }
  /** bounds of an Object3D or geometry: { box, size, center, sphere } (camera framing, guard obstacles) */
  function bounds(x) {
    var box = new THREE.Box3();
    if (x.isBufferGeometry) { x.computeBoundingBox(); box.copy(x.boundingBox); } else box.setFromObject(x);
    return { box: box, size: box.getSize(new THREE.Vector3()), center: box.getCenter(new THREE.Vector3()), sphere: box.getBoundingSphere(new THREE.Sphere()) };
  }
  return { version: '1.0.0', roundedRectShape: roundedRectShape, panel: panel, roundedBox: roundedBox, poisson: poisson, ring: ring, grid: grid, phyllotaxis: phyllotaxis, edges: edges, jitter: jitter, bounds: bounds };
};
