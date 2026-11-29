import type { TransitionDef } from '../types';
import { MipCopy } from '../gfx/helpers';
import { COLOR, NOISE } from '../gfx/glsl';

/**
 * SLAM — the incoming frame drops onto the outgoing one like a press plate. It falls from above the
 * camera (oversized, out of focus, casting a shadow that sharpens as it nears), accelerates, and hits
 * at p = .5: the frame jolts, a pressure ripple runs outward through the new image, a dust ring kicks
 * up at the edges, and the edges carry a dark "ink squeeze" that dries away. Every impact term is an
 * envelope that reaches exactly zero at p = 1.
 */
const FS = NOISE + COLOR + /* glsl */ `
uniform sampler2D tA, tB; uniform float p, uAsp;
float boxSD(vec2 q, vec2 b){ vec2 d = abs(q) - b; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
void main(){
  if (p <= 0.0) { fragColor = texture(tA, vUv); return; }
  if (p >= 1.0) { fragColor = texture(tB, vUv); return; }
  vec2 c = vUv - 0.5;
  vec2 asp = vec2(uAsp, 1.0);
  float fall = clamp(p / 0.5, 0.0, 1.0);
  float hit = clamp((p - 0.5) / 0.5, 0.0, 1.0);
  float env = p > 0.5 ? exp(-5.5 * hit) * (1.0 - hit) : 0.0;          // impact envelope → 0 at p = 1
  // camera jolt
  vec2 shake = env * 0.012 * vec2(sin(hit * 61.0), sin(hit * 47.0));   // starts at zero offset
  float kick = smoothstep(0.0, 0.06, hit);                            // impact terms ramp in over ~1 frame at 60 fps
  vec2 uvA = vUv + shake * 0.6;
  vec3 col;
  if (p < 0.5) {
    float s = mix(2.6, 1.0, fall * fall * fall);            // plate scale (accelerating)
    vec2 qb = c / s;                                          // where we are on the plate
    float inside = step(abs(qb.x), 0.5) * step(abs(qb.y), 0.5);
    float lod = (s - 1.0) * 3.5;
    vec3 a = toLinear(texture(tA, uvA).rgb);
    // shadow of the plate on the old frame: grows sharper and darker as it nears
    float blur = 0.02 + 0.25 * (s - 1.0);
    float sh = 1.0 - smoothstep(-blur, blur, boxSD(c * asp, vec2(0.5 * uAsp, 0.5) * mix(1.0, 1.25, s - 1.0)));
    a *= 1.0 - sh * 0.75 * smoothstep(0.0, 0.6, fall);
    vec3 b = toLinear(textureLod(tB, qb + 0.5, lod).rgb) * mix(0.35, 1.0, fall);
    float alpha = inside * smoothstep(0.0, 0.25, fall);
    col = mix(a, b, alpha);
  } else {
    // pressure ripple through the new image
    float r = length(c * asp);
    float front = hit * 1.6;
    float ring = exp(-pow((r - front) * 14.0, 2.0)) * env * kick;
    vec2 dir = normalize(c * asp + 1e-5);
    vec2 uv = vUv + shake + dir / asp * ring * 0.02;
    vec3 b = toLinear(texture(tB, uv).rgb);
    // ink squeeze: darker rim that dries from the centre outward
    float edge = 1.0 - smoothstep(0.0, 0.12, -boxSD(c, vec2(0.5)) );
    b *= 1.0 - edge * env * 0.5 * kick;
    b *= 1.0 + env * 0.25 * exp(-r * 3.0) * kick;                    // brief exposure kick at impact
    // dust ring kicked out past the edges, fading
    float dr = hit * 0.35;
    float dust = smoothstep(0.08, 0.0, abs(boxSD(c, vec2(0.5)) + 0.04 - dr * 0.4)) * smoothstep(0.55, 0.85, fbm2(c * 24.0 + hit * 3.0));
    b = mix(b, vec3(0.85, 0.82, 0.78), dust * env * 0.8);
    col = b;
  }
  fragColor = vec4(toSRGB(col), 1.0);
}`;

export const slam = (duration = 1.9): TransitionDef => ({
  duration,
  linked: true,
  create(ctx) {
    const mb = new MipCopy(ctx.gfx);
    const pass = ctx.gfx.pass(FS, { tA: null, tB: null, p: 0, uAsp: 1 });
    return {
      render({ from, to, out, p }) {
        if (p <= 0) return ctx.gfx.copy(from, out);
        if (p >= 1) return ctx.gfx.copy(to, out);
        const u = pass.uniforms;
        u.tA.value = from.texture;
        u.tB.value = mb.update(to);
        u.p.value = p;
        u.uAsp.value = ctx.gfx.aspect;
        pass.render(out);
      },
    };
  },
});
