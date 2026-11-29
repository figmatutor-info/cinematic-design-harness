import type { TransitionDef } from '../types';
import { MipCopy } from '../gfx/helpers';
import { COLOR, NOISE } from '../gfx/glsl';

/**
 * WASH — a sheet of water sweeps diagonally across the frame. Ahead of the lip the old frame is dry;
 * under the water everything refracts, blurs with depth and takes on an absorption tint, and the new
 * frame appears beneath. Then the water drains away in the same direction, leaving a wet sheen and
 * beads that dry off. Height field → finite-difference normal → refraction offset, Fresnel sky,
 * specular, foam at the lip. Exact identity at p = 0 and p = 1.
 *
 * Timeline (p): lip crosses .00–.62 · new frame under water from ~.25 · drain .42–.95 · drying → 1.
 */
const FS = NOISE + COLOR + /* glsl */ `
uniform sampler2D tA, tB; uniform float p, uAsp;
const vec2 DIR = vec2(0.5547, 0.8321); // up and to the right
float span(){ return dot(vec2(uAsp, 1.0), DIR); }
float lipPos(){ float k = clamp(p / 0.62, 0.0, 1.0); return mix(-0.35, span() + 0.35, k * (0.6 + 0.4 * k)); }
float drainPos(){ float k = smoothstep(0.42, 0.95, p); return mix(-0.45, span() + 0.3, k); }
// water thickness at q (0 outside the water body)
float H(vec2 q){
  float s = dot(q, DIR);
  float lip = lipPos() + 0.06 * (fbm2(vec2(dot(q, vec2(-DIR.y, DIR.x)) * 3.0, p * 3.0)) - 0.5);
  float dr = drainPos() + 0.08 * (fbm2(vec2(dot(q, vec2(-DIR.y, DIR.x)) * 2.2 + 7.0, p * 2.0)) - 0.5);
  float body = smoothstep(0.0, 0.08, lip - s) * smoothstep(0.0, 0.12, s - dr);
  vec2 flow = DIR * p * 1.6;
  float rip = fbm2(q * 5.0 - flow * 3.0) * 0.6 + vnoise(q * 17.0 - flow * 7.0) * 0.4;
  float swell = exp(-pow((lip - s) / 0.09, 2.0)) * 0.6;   // the lip is thicker
  return body * (0.35 + 0.65 * rip) * 0.06 + swell * 0.05 * body;
}
void main(){
  vec2 q = vUv * vec2(uAsp, 1.0);
  if (p <= 0.0) { fragColor = texture(tA, vUv); return; }
  if (p >= 1.0) { fragColor = texture(tB, vUv); return; }
  float s = dot(q, DIR);
  float h = H(q);
  float e = 0.004;
  vec2 g = vec2(H(q + vec2(e, 0.0)) - h, H(q + vec2(0.0, e)) - h) / e;
  vec3 n = normalize(vec3(-g * 1.6, 1.0));
  float underB = smoothstep(0.0, 0.25, lipPos() - s - 0.18);   // new frame appears a little behind the lip
  float drained = smoothstep(0.0, 0.1, drainPos() - s);         // water has left this point
  float wet = h > 1e-4 ? 1.0 : 0.0;
  // refraction: offset by the surface slope, blur by thickness
  vec2 off = -g * 0.09;
  vec2 uv = clamp(vUv + off / vec2(uAsp, 1.0), 0.0, 1.0);
  float lod = clamp(h * 60.0, 0.0, 4.0);
  vec3 a = toLinear(textureLod(tA, uv, lod).rgb), b = toLinear(textureLod(tB, uv, lod).rgb);
  vec3 under = mix(a, b, max(underB, drained));
  vec3 col;
  if (wet > 0.5) {
    vec3 absorb = exp(-h * 7.0 * vec3(1.6, 0.55, 0.45));
    vec3 sky = mix(vec3(0.55, 0.65, 0.72), vec3(0.95, 0.97, 1.0), n.y * 0.5 + 0.5);
    float fr = 0.04 + 0.96 * pow(1.0 - n.z, 4.0);
    float spec = pow(max(dot(n, normalize(vec3(-0.4, 0.5, 1.0))), 0.0), 160.0) * 1.1;
    col = under * absorb + vec3(0.02, 0.06, 0.07) * (1.0 - absorb.g);
    col = mix(col, sky, clamp(fr, 0.0, 0.35)) + spec;
    // foam riding the lip
    float lipD = lipPos() - s;
    float foam = smoothstep(0.035, 0.0, abs(lipD - 0.015)) * smoothstep(0.45, 0.75, vnoise(q * vec2(40.0, 40.0) + p * 9.0) * 0.7 + vnoise(q * 110.0) * 0.5);
    col = mix(col, vec3(0.95), foam * (1.0 - drained));
  } else {
    // dry ahead of the lip, or drying behind the drain: darkened sheen + beads
    float dry = drained > 0.0 ? smoothstep(0.0, 0.35, drainPos() - s + (p - 0.95) * 4.0) : 1.0;
    vec3 base = drained > 0.0 ? toLinear(texture(tB, vUv).rgb) : toLinear(texture(tA, vUv).rgb);
    float wetSheen = drained > 0.0 ? (1.0 - dry) * (1.0 - smoothstep(0.93, 1.0, p)) : 0.0;
    vec2 cell = floor(q * 60.0), f = fract(q * 60.0) - 0.5;
    float bead = step(0.8, h21(cell)) * smoothstep(0.25, 0.1, length(f)) * wetSheen;
    col = base * (1.0 - 0.18 * wetSheen) + bead * 0.25;
  }
  fragColor = vec4(toSRGB(col), 1.0);
}`;

export const wash = (duration = 2.6): TransitionDef => ({
  duration,
  linked: true,
  create(ctx) {
    const ma = new MipCopy(ctx.gfx), mb = new MipCopy(ctx.gfx);
    const pass = ctx.gfx.pass(FS, { tA: null, tB: null, p: 0, uAsp: 1 });
    return {
      render({ from, to, out, p }) {
        if (p <= 0) return ctx.gfx.copy(from, out);
        if (p >= 1) return ctx.gfx.copy(to, out);
        const u = pass.uniforms;
        u.tA.value = ma.update(from);
        u.tB.value = mb.update(to);
        u.p.value = p;
        u.uAsp.value = ctx.gfx.aspect;
        pass.render(out);
      },
    };
  },
});
