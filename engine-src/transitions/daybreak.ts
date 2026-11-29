import type { TransitionDef } from '../types';
import { MipCopy } from '../gfx/helpers';
import { COLOR, HASH } from '../gfx/glsl';

/**
 * DAYBREAK — a light rises from below the frame. The old image over-exposes: its highlights bloom,
 * god rays stream from the light, colour warms toward white. Hidden in the brightest moment the
 * frames swap, and the new image condenses out of the glare, defocused, then pulls into focus as
 * the exposure settles. Linear-light exposure with a soft shoulder, mip-chain bloom/defocus, radial
 * light shafts; exact identity at both ends.
 */
const FS = HASH + COLOR + /* glsl */ `
uniform sampler2D tA, tB; uniform float p, uAsp;
vec3 shoulder(vec3 c){ float m = max(c.r, max(c.g, c.b)); if (m <= 0.8) return c; float nm = 0.8 + 0.2 * (1.0 - exp(-(m - 0.8) / 0.2)); return mix(c * (nm / m), vec3(nm), clamp((m - 1.0) * 0.4, 0.0, 0.9)); }
void main(){
  if (p <= 0.0) { fragColor = texture(tA, vUv); return; }
  if (p >= 1.0) { fragColor = texture(tB, vUv); return; }
  float up = smoothstep(0.0, 0.5, p), down = smoothstep(0.5, 1.0, p);
  float glare = up * (1.0 - down);                               // 0 → 1 → 0
  vec2 sun = vec2(0.5, mix(-0.25, 0.42, smoothstep(0.0, 0.7, p)));
  // the swap is a cross-fade buried in the brightest part of the glare
  float wB = smoothstep(0.42, 0.58, p);
  float lodA = glare * 2.0, lodB = mix(5.5, 0.0, smoothstep(0.5, 0.95, p));
  vec3 c = toLinear(mix(textureLod(tA, vUv, lodA).rgb, textureLod(tB, vUv, lodB).rgb, wB));
  vec3 bloom = toLinear(mix(textureLod(tA, vUv, 5.0).rgb, textureLod(tB, vUv, 5.0).rgb, wB));
  // light shafts: march toward the light through the blurred image
  vec2 d = (sun - vUv) / 16.0;
  vec3 rays = vec3(0.0); vec2 q = vUv + d * ign(gl_FragCoord.xy);
  for (int i = 0; i < 16; i++) { vec3 s = toLinear(mix(textureLod(tA, q, 4.0).rgb, textureLod(tB, q, 4.0).rgb, wB)); rays += s * s * (1.0 - float(i) / 16.0); q += d; }
  rays /= 16.0;
  float dist = length((vUv - sun) * vec2(uAsp, 1.0));
  vec3 warm = vec3(1.0, 0.86, 0.66);
  float exposure = exp2(glare * 3.2);
  c = c * exposure + bloom * glare * 1.6 + rays * glare * 4.0 * warm + warm * glare * glare * 2.2 * exp(-dist * 2.2);
  c = mix(c, shoulder(c), smoothstep(0.0, 0.08, glare));
  c = mix(c, c * warm, glare * 0.4);
  c = mix(c, warm * 1.05, smoothstep(0.75, 1.0, glare) * 0.92);   // near-white at the peak
  fragColor = vec4(toSRGB(c), 1.0);
}`;

export const daybreak = (duration = 3.2): TransitionDef => ({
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
