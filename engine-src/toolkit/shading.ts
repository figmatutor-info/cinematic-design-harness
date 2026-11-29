/**
 * Reusable GLSL ES 3.00 chunks for scene materials and fullscreen passes.
 * Compose by string concatenation; none of them declare `main`.
 */

/** Hemisphere ambient + one directional key + wrap diffuse + Blinn-Phong + rim. Linear HDR. */
export const LIGHTING = /* glsl */ `
struct Light { vec3 dir; vec3 color; vec3 sky; vec3 ground; float rim; float spec; float gloss; float wrap; };
vec3 shadeLit(vec3 albedo, vec3 n, vec3 v, Light L, float shadow){
  float ndl = dot(n, L.dir);
  float dif = max((ndl + L.wrap) / (1.0 + L.wrap), 0.0) * shadow;
  vec3 amb = mix(L.ground, L.sky, n.y * 0.5 + 0.5);
  vec3 h = normalize(L.dir + v);
  float sp = pow(max(dot(n, h), 0.0), L.gloss) * L.spec * shadow * step(0.0, ndl);
  float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0) * L.rim;
  return albedo * (L.color * dif + amb) + L.color * sp + (L.sky + L.color * 0.3) * rim;
}
`;

/** Exponential distance fog with an optional height falloff and sun-tinted inscatter. */
export const FOG = /* glsl */ `
vec3 applyFog(vec3 col, vec3 camPos, vec3 worldPos, vec3 fogColor, float density, float heightFalloff, vec3 sunDir, vec3 sunColor){
  vec3 d = worldPos - camPos;
  float t = length(d);
  vec3 rd = d / max(t, 1e-5);
  float f;
  if (heightFalloff > 0.0) {
    float a = density * exp(-camPos.y * heightFalloff);
    float k = abs(rd.y) < 1e-4 ? t : (1.0 - exp(-t * rd.y * heightFalloff)) / (rd.y * heightFalloff);
    f = 1.0 - exp(-a * k);
  } else f = 1.0 - exp(-density * t);
  vec3 c = fogColor + sunColor * pow(max(dot(rd, sunDir), 0.0), 8.0) * 0.5;
  return mix(col, c, clamp(f, 0.0, 1.0));
}
`;

/** Analytic gradient sky with sun disc and glow. */
export const SKY = /* glsl */ `
vec3 gradientSky(vec3 rd, vec3 zenith, vec3 horizon, vec3 ground, vec3 sunDir, vec3 sunColor){
  float y = rd.y;
  vec3 c = y > 0.0 ? mix(horizon, zenith, pow(y, 0.55)) : mix(horizon, ground, pow(-y, 0.4));
  float s = max(dot(rd, sunDir), 0.0);
  return c + sunColor * (0.25 * pow(s, 6.0) + 0.9 * pow(s, 80.0) + 20.0 * smoothstep(0.9995, 0.9998, s));
}
`;

/** Signed distance functions and operators for raymarched passes. */
export const SDF = /* glsl */ `
float sdSphere(vec3 p, float r){ return length(p) - r; }
float sdBox(vec3 p, vec3 b){ vec3 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0); }
float sdRoundBox(vec3 p, vec3 b, float r){ return sdBox(p, b - r) - r; }
float sdTorus(vec3 p, vec2 t){ vec2 q = vec2(length(p.xz) - t.x, p.y); return length(q) - t.y; }
float sdCapsule(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h) - r; }
float sdPlane(vec3 p, vec3 n, float h){ return dot(p, n) + h; }
float opSmoothUnion(float a, float b, float k){ float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
float opSmoothSub(float a, float b, float k){ return -opSmoothUnion(-a, b, k); }
mat2 rot2(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
`;

/** Camera ray from a fullscreen pass: forward/right/up basis already scaled by tan(fov/2) (see camera/framing.rayBasis). */
export const CAMERA_RAY = /* glsl */ `
uniform vec3 uCamPos, uCamF, uCamX, uCamY;
uniform mat4 uViewProj;
vec3 cameraRay(vec2 uv){ vec2 n = uv * 2.0 - 1.0; return normalize(uCamF + uCamX * n.x + uCamY * n.y); }
/** depth buffer value for a world point (write to gl_FragDepth to composite with raster objects) */
float worldDepth(vec3 p){ vec4 c = uViewProj * vec4(p, 1.0); return clamp(c.z / c.w * 0.5 + 0.5, 0.0, 1.0); }
`;

/** Linearise a [0,1] depth-buffer value for a perspective camera. */
export const DEPTH = /* glsl */ `
float linearDepth(float d, float near, float far){ float z = d * 2.0 - 1.0; return (2.0 * near * far) / (far + near - z * (far - near)); }
`;
