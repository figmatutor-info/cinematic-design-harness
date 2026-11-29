import type { TransitionDef } from '../types';
import { MipCopy } from '../gfx/helpers';
import { COLOR } from '../gfx/glsl';

/**
 * LINE — the old frame collapses vertically into one glowing horizontal line, like a picture tube
 * switching off: as it squeezes, each column is averaged (mip chain along y) and its energy is
 * conserved, so the line glows with the old image's column colours. The line holds, its colours
 * slide to the new image's columns, and it opens back up into the new frame with a small overshoot.
 * A phosphor afterglow of the line fades over the opened image.
 */
const FS = COLOR + /* glsl */ `
uniform sampler2D tA, tB; uniform float p, uAsp;
float sqz(float t){ return t * t * (3.0 - 2.0 * t); }
void main(){
  if (p <= 0.0) { fragColor = texture(tA, vUv); return; }
  if (p >= 1.0) { fragColor = texture(tB, vUv); return; }
  float close = sqz(clamp(p / 0.42, 0.0, 1.0));
  float open = clamp((p - 0.58) / 0.42, 0.0, 1.0);
  float oe = open * open * (3.0 - 2.0 * open);
  float openS = 1.0 - pow(1.0 - oe, 2.0) + 0.06 * sin(open * 3.14159265) * (1.0 - open); // gentle start, overshoot settle
  bool useB = p > 0.5;
  float sy = useB ? max(openS, 0.0035) : max(1.0 - close, 0.0035);   // vertical scale of the picture
  float sx = useB ? mix(0.96, 1.0, openS) : mix(1.0, 0.96, close);
  vec2 c = vUv - 0.5;
  vec2 src = vec2(c.x / sx, c.y / sy) + 0.5;
  float inside = step(abs(c.x), 0.5 * sx) * step(abs(c.y), 0.5 * sy);
  // column averaging grows as the picture flattens (mip along y via a tall gradient)
  float lod = clamp(log2(1.0 / sy), 0.0, 11.0);
  vec2 gx = vec2(1.0 / uRes.x, 0.0), gy = vec2(0.0, exp2(lod) / uRes.y);
  vec3 a = toLinear(textureGrad(tA, src, gx, gy).rgb), b = toLinear(textureGrad(tB, src, gx, gy).rgb);
  // while held as a line the colours slide from the old columns to the new ones
  float swap = smoothstep(0.42, 0.58, p);
  vec3 img = mix(a, b, swap);   // the swap completes while the picture is a line
  float energy = min(1.0 / sy, 18.0);                  // brightness conserved as it squeezes
  float glow = clamp((energy - 1.0) / 17.0, 0.0, 1.0);
  vec3 col = img * inside * mix(1.0, energy * 0.35 + 0.65, glow);
  // halo around the line
  float px = abs(c.y) * uRes.y;
  float lineH = sy * uRes.y * 0.5;
  float halo = exp(-max(px - lineH, 0.0) / (6.0 + 30.0 * glow)) * glow;
  vec3 colAvg = toLinear(mix(textureLod(tA, vec2(src.x, 0.5), 11.0).rgb, textureLod(tB, vec2(src.x, 0.5), 11.0).rgb, swap));
  col += colAvg * halo * 1.6 * step(abs(c.x), 0.5 * sx);
  // phosphor afterglow of the line while the new image opens
  float after = useB ? exp(-open * 5.0) * (1.0 - open) : 0.0;
  col += colAvg * exp(-px / 3.0) * after * 2.0;
  col = col / (1.0 + col * 0.15 * glow);               // soft shoulder only while glowing
  fragColor = vec4(toSRGB(col), 1.0);
}`;

export const line = (duration = 2.4): TransitionDef => ({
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
