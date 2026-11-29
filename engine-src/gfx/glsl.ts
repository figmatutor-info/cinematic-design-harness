/** Shared GLSL ES 3.00 snippets. Composed by string concatenation. */

export const HEADER_FS = /* glsl */ `precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 vUv;
out vec4 fragColor;
uniform vec2 uRes;
uniform float uTime;
`;

export const FULLSCREEN_VS = /* glsl */ `precision highp float;
in vec3 position;
out vec2 vUv;
void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

/** Integer-based hashes: identical results on every GPU (no sin()). */
export const HASH = /* glsl */ `
uint pcg(uint v){ uint s = v * 747796405u + 2891336453u; uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
float h1(float x){ return float(pcg(floatBitsToUint(x))) / 4294967295.0; }
float h21(vec2 p){ uvec2 q = uvec2(ivec2(floor(p)) + 32768); return float(pcg(q.x + pcg(q.y))) / 4294967295.0; }
vec2 h22(vec2 p){ uvec2 q = uvec2(ivec2(floor(p)) + 32768); uint a = pcg(q.x + pcg(q.y)); return vec2(float(a), float(pcg(a))) / 4294967295.0; }
float h31(vec3 p){ uvec3 q = uvec3(ivec3(floor(p)) + 32768); return float(pcg(q.x + pcg(q.y + pcg(q.z)))) / 4294967295.0; }
/** interleaved gradient noise for per-pixel jitter / dither */
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
`;

export const NOISE = HASH + /* glsl */ `
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);
  return mix(mix(h21(i), h21(i+vec2(1,0)), u.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), u.x), u.y); }
float fbm2(vec2 p){ float a = 0.5, s = 0.0; mat2 r = mat2(0.8, -0.6, 0.6, 0.8); for(int i=0;i<5;i++){ s += a*vnoise(p); p = r*p*2.02 + 17.1; a *= 0.5; } return s; }
`;

export const COLOR = /* glsl */ `
vec3 toLinear(vec3 c){ return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
vec3 toSRGB(vec3 c){ c = max(c, 0.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0/2.4)) - 0.055, step(0.0031308, c)); }
float luminance(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
`;

/** V2: derivative-based anti-aliasing for procedural detail (fragment shaders only) */
export const AA = /* glsl */ `
float aaStep(float edge, float x){ float w = max(fwidth(x), 1e-5) * 0.75; return smoothstep(edge - w, edge + w, x); }
float aaFade(float coord){ return 1.0 - smoothstep(0.25, 0.75, fwidth(coord)); }
float aaLine(float coord, float width){ float w = max(fwidth(coord), 1e-5); float f = abs(fract(coord - 0.5) - 0.5);
  float l = 1.0 - smoothstep(width * 0.5 - w, width * 0.5 + w, f); return mix(width, l, aaFade(coord)); }
float aaGrid(vec2 c, float width){ return max(aaLine(c.x, width), aaLine(c.y, width)); }
`;
