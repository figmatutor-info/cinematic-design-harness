import type { TransitionDef } from '../types';
import { COLOR, HASH } from '../gfx/glsl';

/**
 * FLAPS — the frame becomes a split-flap board. Each tile starts on a diagonal sweep with a little
 * random jitter and flips 2–3 times (passing through scrambled faces) before settling on the new
 * frame. Each flip is a hinged half-tile falling under gravity with a tiny bounce: the top half
 * folds down (foreshortened by cos θ), its back carries the next face's lower half; the lower half
 * is shaded while covered. Board chrome (gaps, hinge line) fades in and out so both ends are exact.
 */
const FS = HASH + COLOR + /* glsl */ `
uniform sampler2D tA, tB; uniform float p, uAsp; uniform vec2 uGrid;
float tileStart(vec2 id){ vec2 c = (id + 0.5) / uGrid; return 0.04 + 0.52 * ((c.x * 0.75 + (1.0 - c.y) * 0.45) / 1.2) + 0.08 * h21(id + 3.7); }
int tileFlips(vec2 id){ return h21(id + 17.3) > 0.6 ? 3 : 2; }
const float FLIP = 0.075;
// face k of a tile: 0 = old frame, last = new frame, between = a scrambled tile of either
vec3 face(int k, int n, vec2 id, vec2 f){
  vec2 src = id;
  sampler2D dummy;
  if (k == 0) return texture(tA, (id + f) / uGrid).rgb;
  if (k >= n) return texture(tB, (id + f) / uGrid).rgb;
  vec2 o = floor(h22(id * 7.1 + float(k) * 13.0) * uGrid);
  return (k % 2 == 1) ? texture(tB, (o + f) / uGrid).rgb : texture(tA, (o + f) / uGrid).rgb;
}
void main(){
  if (p <= 0.0) { fragColor = texture(tA, vUv); return; }
  if (p >= 1.0) { fragColor = texture(tB, vUv); return; }
  vec2 g = vUv * uGrid, id = floor(g), f = fract(g);
  int n = tileFlips(id);
  float t0 = tileStart(id);
  float lt = (p - t0) / FLIP;            // flips elapsed (fractional)
  int k = int(clamp(floor(lt), 0.0, float(n)));
  float u = lt - floor(lt);               // progress of the current flip
  vec3 col;
  float shade = 1.0;
  if (lt <= 0.0) col = face(0, n, id, f);
  else if (k >= n) col = face(n, n, id, f);
  else {
    float th = 3.14159265 * min(1.0, u * u * 1.15);   // gravity: accelerating fall
    float c = cos(th);
    bool top = f.y >= 0.5;
    if (top) {
      // upper half: the falling flap (front = current top) until it passes vertical; behind it the next top
      float hgt = 0.5 * c;                   // projected height above the hinge
      if (c > 0.0 && f.y - 0.5 <= hgt) {
        float sy = 0.5 + (f.y - 0.5) / max(c, 1e-3);
        float px = (f.x - 0.5) * (1.0 + 0.12 * sin(th) * (f.y - 0.5) * 2.0) + 0.5;  // a touch of perspective
        col = face(k, n, id, vec2(px, sy)); shade = 0.75 + 0.25 * c;
      } else { col = face(k + 1, n, id, f); shade = 0.85 + 0.15 * (1.0 - max(c, 0.0)); }
    } else {
      // lower half: current bottom until the flap lands on it; the flap's back carries the next bottom
      float hgt = -0.5 * c;                  // projected depth below the hinge once past vertical
      if (c < 0.0 && 0.5 - f.y <= hgt) {
        float sy = 0.5 - (0.5 - f.y) / max(-c, 1e-3);
        col = face(k + 1, n, id, vec2(f.x, sy)); shade = 0.7 + 0.3 * (-c);
      } else { col = face(k, n, id, f); shade = 1.0 - 0.35 * sin(th) * step(0.0, c); }
    }
  }
  // board chrome: tile gaps and the hinge line, fading in/out at the ends
  float chrome = smoothstep(0.0, 0.06, p) * (1.0 - smoothstep(0.9, 1.0, p));
  vec2 px = uGrid / uRes;
  float gap = 1.0 - (smoothstep(px.x * 1.5, 0.0, f.x) + smoothstep(1.0 - px.x * 1.5, 1.0, f.x) + smoothstep(px.y * 1.5, 0.0, f.y) + smoothstep(1.0 - px.y * 1.5, 1.0, f.y));
  float hinge = smoothstep(px.y * 1.2, 0.0, abs(f.y - 0.5));
  float k2 = mix(1.0, clamp(gap, 0.0, 1.0) * (1.0 - 0.6 * hinge) * shade, chrome);
  fragColor = vec4(col * k2, 1.0);
}`;

export const flaps = (duration = 2.6, rows = 9): TransitionDef => ({
  duration,
  linked: true,
  create(ctx) {
    const pass = ctx.gfx.pass(FS.replace('  sampler2D dummy;\n', ''), { tA: null, tB: null, p: 0, uAsp: 1, uGrid: { value: null } });
    pass.uniforms.uGrid.value = new (ctx.THREE.Vector2)();
    return {
      render({ from, to, out, p }) {
        if (p <= 0) return ctx.gfx.copy(from, out);
        if (p >= 1) return ctx.gfx.copy(to, out);
        const u = pass.uniforms, a = ctx.gfx.aspect;
        const r = a >= 1 ? rows : Math.round(rows / a);
        const c = Math.max(3, Math.round(r * a * 0.78));
        u.uGrid.value.set(c, r);
        u.tA.value = from.texture;
        u.tB.value = to.texture;
        u.p.value = p;
        u.uAsp.value = a;
        pass.render(out);
      },
    };
  },
});
