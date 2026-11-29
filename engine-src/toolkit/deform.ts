/**
 * Object deformation as composable GLSL vertex functions. Each takes a local-space position
 * and returns the deformed position; `deformedNormal` recomputes normals by finite differences,
 * so any combination stays correctly lit.
 *
 *   litMaterial({ deform: `p = twist(p, uTwist); p = bend(p, uBend); p = wave(p, uTime, 0.2, 3.0);` })
 */
export const DEFORMERS = /* glsl */ `
vec3 twist(vec3 p, float k){ float a = p.y * k; float c = cos(a), s = sin(a); return vec3(c * p.x - s * p.z, p.y, s * p.x + c * p.z); }
vec3 bend(vec3 p, float k){
  if (abs(k) < 1e-4) return p;
  float r = 1.0 / k; float a = p.x * k; float c = cos(a), s = sin(a);
  return vec3(s * (r - p.y), r - c * (r - p.y), p.z);
}
vec3 taper(vec3 p, float k){ float s = 1.0 + p.y * k; return vec3(p.x * s, p.y, p.z * s); }
vec3 wave(vec3 p, float t, float amp, float freq){ return p + vec3(0.0, 0.0, sin(p.x * freq + t) * cos(p.y * freq * 0.7 + t * 0.8) * amp); }
vec3 inflate(vec3 p, vec3 n, float k){ return p + n * k; }
/** fold a sheet along x = 0: points with x > 0 rotate about the crease by angle a (0..PI) */
vec3 foldX(vec3 p, float a){ if (p.x <= 0.0) return p; float c = cos(a), s = sin(a); return vec3(p.x * c, p.y, p.x * s + p.z); }
vec3 foldY(vec3 p, float a){ if (p.y <= 0.0) return p; float c = cos(a), s = sin(a); return vec3(p.x, p.y * c, p.y * s + p.z); }
`;

/** Wraps a user deformation body into `vec3 deformP(vec3 p)` and a finite-difference normal. */
export const deformChunk = (body: string) => /* glsl */ `
vec3 deformP(vec3 p){ ${body} return p; }
vec3 deformedNormal(vec3 p, vec3 n){
  vec3 t = normalize(abs(n.y) < 0.99 ? cross(n, vec3(0.0, 1.0, 0.0)) : cross(n, vec3(1.0, 0.0, 0.0)));
  vec3 b = cross(n, t);
  float e = 0.01;
  vec3 p0 = deformP(p), p1 = deformP(p + t * e), p2 = deformP(p + b * e);
  return normalize(cross(p1 - p0, p2 - p0));
}
`;
