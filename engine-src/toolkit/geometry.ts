import * as THREE from 'three';

/**
 * Procedural geometry builders. All return plain THREE.BufferGeometry (position, normal, uv),
 * usable with litMaterial or any RawShaderMaterial.
 */

/** Tube along a 3D curve. `radius` may vary along the curve (u in 0..1). */
export function tube(points: THREE.Vector3[], { radius = 0.05 as number | ((u: number) => number), radial = 12, segments = 0, closed = false } = {}) {
  const curve = new THREE.CatmullRomCurve3(points, closed, 'centripetal');
  const n = segments || Math.max(16, points.length * 8);
  const frames = curve.computeFrenetFrames(n, closed);
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const p = curve.getPointAt(u);
    const r = typeof radius === 'function' ? radius(u) : radius;
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      const nx = frames.normals[i].clone().multiplyScalar(Math.cos(a)).add(frames.binormals[i].clone().multiplyScalar(Math.sin(a)));
      pos.push(p.x + nx.x * r, p.y + nx.y * r, p.z + nx.z * r);
      nor.push(nx.x, nx.y, nx.z);
      uv.push(u, j / radial);
    }
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < radial; j++) {
      const a = i * (radial + 1) + j, b = a + radial + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  return build(pos, nor, uv, idx);
}

/** Flat ribbon along a curve, facing `up` (good for paths, roads, data lines in 3D). */
export function ribbon(points: THREE.Vector3[], { width = 0.1 as number | ((u: number) => number), up = new THREE.Vector3(0, 1, 0), segments = 0 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const n = segments || Math.max(16, points.length * 8);
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const p = curve.getPointAt(u), t = curve.getTangentAt(u);
    const side = new THREE.Vector3().crossVectors(t, up).normalize();
    const nn = new THREE.Vector3().crossVectors(side, t).normalize();
    const w = (typeof width === 'function' ? width(u) : width) / 2;
    for (const s of [-1, 1]) {
      pos.push(p.x + side.x * w * s, p.y + side.y * w * s, p.z + side.z * w * s);
      nor.push(nn.x, nn.y, nn.z);
      uv.push(u, s * 0.5 + 0.5);
    }
  }
  for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  return build(pos, nor, uv, idx);
}

/** Extrude a closed 2D outline (x, y) along +z by `depth`, with optional bevel-free caps. */
export function extrude(outline: [number, number][], depth = 0.2) {
  const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 4 });
  g.computeVertexNormals();
  return g;
}

/** Height-field grid of w × d metres with `res` cells, height from fn(x, z). */
export function heightfield(w: number, d: number, res: number, fn: (x: number, z: number) => number) {
  const g = new THREE.PlaneGeometry(w, d, res, res);
  g.rotateX(-Math.PI / 2);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) p.setY(i, fn(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  return g;
}

/** Subdivided flat sheet (w × h) in the XY plane — paper, screens, cloth; deform it in the shader. */
export const sheet = (w = 1, h = 1, sx = 32, sy = 32) => new THREE.PlaneGeometry(w, h, sx, sy);

/** Lathe a 2D profile (r, y) around Y — vases, towers, rings. */
export const lathe = (profile: [number, number][], segments = 48) => new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), segments);

/** Merge geometries (same attributes) into one — fewer draw calls for static props. */
export function merge(geos: THREE.BufferGeometry[]) {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  let base = 0;
  for (const g0 of geos) {
    const g = g0.index ? g0 : g0.toNonIndexed();
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), t = g.getAttribute('uv');
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      nor.push(n ? n.getX(i) : 0, n ? n.getY(i) : 1, n ? n.getZ(i) : 0);
      uv.push(t ? t.getX(i) : 0, t ? t.getY(i) : 0);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + base);
    else for (let i = 0; i < p.count; i++) idx.push(i + base);
    base += p.count;
  }
  return build(pos, nor, uv, idx);
}

function build(pos: number[], nor: number[], uv: number[], idx: number[]) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}
