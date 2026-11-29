import * as THREE from 'three';
import type { Gfx, Pass, RT } from './Gfx';
import { COLOR, HASH } from './glsl';

export interface GradeOptions {
  /** 0 = identity (linear → sRGB only), 1 = full look. Used to blend looks in and out. */
  amount?: number;
  exposure?: number; // stops
  tone?: 'shoulder' | 'aces' | 'none';
  /** linear value where the shoulder tone curve starts compressing (0.5..0.98) */
  knee?: number;
  bloom?: number;
  bloomThreshold?: number;
  bloomKnee?: number;
  halation?: number;
  contrast?: number;
  saturation?: number;
  temperature?: number; // -1 cool .. +1 warm
  lift?: [number, number, number];
  gamma?: [number, number, number];
  gain?: [number, number, number];
  vignette?: number;
  grain?: number;
  aberration?: number;
  time?: number;
}

const LEVELS = 5;

/**
 * Post stack (independent implementation):
 *  - soft-knee prefilter at half resolution
 *  - dual-filter downsample / upsample pyramid (LEVELS levels) for bloom
 *  - halation: the widest pyramid level, red-shifted and gated by highlights
 *  - grade: exposure, white balance, chromatic aberration, tone curve,
 *    contrast (log pivot), saturation, lift/gamma/gain, vignette, luma-shaped grain
 */
export class PostFX {
  private down: RT[] = [];
  private up: RT[] = [];
  private prefilter: Pass;
  private downPass: Pass;
  private upPass: Pass;
  private grade: Pass;

  constructor(private gfx: Gfx) {
    const prevOwner = gfx.owner;
    gfx.owner = null;
    for (let i = 0; i < LEVELS; i++) {
      const s = 1 / (2 << i);
      this.down.push(gfx.target({ scale: s }));
      this.up.push(gfx.target({ scale: s }));
    }
    gfx.owner = prevOwner;

    this.prefilter = gfx.pass(
      /* glsl */ `uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uThreshold, uKnee;
      vec3 tap(vec2 o){ return min(texture(tSrc, vUv + o * uTexel).rgb, vec3(64.0)); }
      void main(){
        // 4 bilinear taps = 16-texel box; then a quadratic soft knee on the brightest channel
        vec3 c = (tap(vec2(-1,-1)) + tap(vec2(1,-1)) + tap(vec2(-1,1)) + tap(vec2(1,1))) * 0.25;
        float br = max(c.r, max(c.g, c.b));
        float k = uThreshold * uKnee + 1e-4;
        float soft = clamp(br - uThreshold + k, 0.0, 2.0 * k);
        soft = soft * soft / (4.0 * k);
        float w = max(soft, br - uThreshold) / max(br, 1e-4);
        c *= w;
        c /= 1.0 + 0.15 * dot(c, vec3(0.2126, 0.7152, 0.0722)); // tame isolated sparks
        fragColor = vec4(c, 1.0);
      }`,
      { tSrc: null, uTexel: new THREE.Vector2(), uThreshold: 1, uKnee: 0.5 },
    );
    this.downPass = gfx.pass(
      /* glsl */ `uniform sampler2D tSrc; uniform vec2 uTexel;
      void main(){
        vec3 c = texture(tSrc, vUv).rgb * 4.0;
        c += texture(tSrc, vUv + uTexel * vec2(-1.0, -1.0)).rgb;
        c += texture(tSrc, vUv + uTexel * vec2( 1.0, -1.0)).rgb;
        c += texture(tSrc, vUv + uTexel * vec2(-1.0,  1.0)).rgb;
        c += texture(tSrc, vUv + uTexel * vec2( 1.0,  1.0)).rgb;
        fragColor = vec4(c / 8.0, 1.0);
      }`,
      { tSrc: null, uTexel: new THREE.Vector2() },
    );
    this.upPass = gfx.pass(
      /* glsl */ `uniform sampler2D tSrc, tBase; uniform vec2 uTexel; uniform float uSpread;
      void main(){
        vec2 o = uTexel * uSpread;
        vec3 c = vec3(0.0);
        c += texture(tSrc, vUv + vec2(-2.0, 0.0) * o).rgb;
        c += texture(tSrc, vUv + vec2( 2.0, 0.0) * o).rgb;
        c += texture(tSrc, vUv + vec2( 0.0,-2.0) * o).rgb;
        c += texture(tSrc, vUv + vec2( 0.0, 2.0) * o).rgb;
        c += texture(tSrc, vUv + vec2(-1.0,-1.0) * o).rgb * 2.0;
        c += texture(tSrc, vUv + vec2( 1.0,-1.0) * o).rgb * 2.0;
        c += texture(tSrc, vUv + vec2(-1.0, 1.0) * o).rgb * 2.0;
        c += texture(tSrc, vUv + vec2( 1.0, 1.0) * o).rgb * 2.0;
        fragColor = vec4(c / 12.0 + texture(tBase, vUv).rgb, 1.0);
      }`,
      { tSrc: null, tBase: null, uTexel: new THREE.Vector2(), uSpread: 1 },
    );
    this.grade = gfx.pass(
      HASH + COLOR + /* glsl */ `
      uniform sampler2D tSrc, tBloom, tWide;
      uniform float uAmount, uExposure, uTone, uKnee, uBloom, uHalation, uContrast, uSaturation, uTemp, uVignette, uGrain, uAberr;
      uniform vec3 uLift, uGamma, uGain;
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
      // identity below the knee, smooth exponential shoulder above it, hue-preserving,
      // with a gentle path to white for very bright values
      vec3 shoulder(vec3 c, float k){
        float m = max(c.r, max(c.g, c.b));
        if (m <= k) return c;
        float r = 1.0 - k;
        float nm = k + r * (1.0 - exp(-(m - k) / r));
        vec3 o = c * (nm / m);
        float w = 1.0 - exp(-max(m - 1.0, 0.0) * 0.6);
        return mix(o, vec3(nm), w * 0.85);
      }
      void main(){
        vec2 d = vUv - 0.5;
        vec3 src;
        if (uAberr > 0.0) {
          vec2 k = d * dot(d, d) * uAberr * uAmount;
          src = vec3(texture(tSrc, vUv - k).r, texture(tSrc, vUv).g, texture(tSrc, vUv + k).b);
        } else src = texture(tSrc, vUv).rgb;
        src = max(src, 0.0);
        vec3 ident = src;

        vec3 c = src;
        vec3 bl = texture(tBloom, vUv).rgb;
        vec3 wide = texture(tWide, vUv).rgb;
        c += bl * uBloom;
        // halation: wide glow from highlights, shifted to red as film's red layer would scatter it
        c += wide * vec3(1.0, 0.32, 0.12) * uHalation;
        c *= exp2(uExposure);
        c *= vec3(1.0 + 0.10 * uTemp, 1.0, 1.0 - 0.12 * uTemp);
        // contrast around 18% grey in log space
        c = 0.18 * pow(max(c, 1e-6) / 0.18, vec3(uContrast));
        if (uTone > 1.5) c = aces(c);
        else if (uTone > 0.5) c = shoulder(c, uKnee);
        else c = min(c, 1.0);
        float L = luminance(c);
        c = max(mix(vec3(L), c, uSaturation), 0.0);
        vec3 g = toSRGB(c);
        g = pow(max(g * uGain + uLift * (1.0 - g), 0.0), 1.0 / uGamma);
        g *= 1.0 - uVignette * smoothstep(0.35, 1.15, length(d * vec2(uRes.x / uRes.y, 1.0)));
        if (uGrain > 0.0) {
          float n = h31(vec3(gl_FragCoord.xy, floor(uTime * 24.0))) + h31(vec3(gl_FragCoord.yx + 91.0, floor(uTime * 24.0))) - 1.0;
          float lg = luminance(g);
          g += n * uGrain * (0.25 + 4.0 * lg * (1.0 - lg)) * 0.5;
        }
        vec3 outc = mix(toSRGB(min(ident, 1.0)), g, uAmount);
        fragColor = vec4(clamp(outc, 0.0, 1.0), 1.0);
      }`,
      {
        tSrc: null, tBloom: null, tWide: null,
        uAmount: 1, uExposure: 0, uTone: 1, uKnee: 0.9, uBloom: 0, uHalation: 0, uContrast: 1, uSaturation: 1,
        uTemp: 0, uVignette: 0, uGrain: 0, uAberr: 0,
        uLift: new THREE.Vector3(), uGamma: new THREE.Vector3(1, 1, 1), uGain: new THREE.Vector3(1, 1, 1),
      },
    );
  }

  /** src: linear HDR scene target → dst: display-referred sRGB target */
  run(src: RT, dst: RT | null, o: GradeOptions = {}) {
    const amount = o.amount ?? 1;
    const bloom = (o.bloom ?? 0) * amount;
    const halation = (o.halation ?? 0) * amount;
    if (bloom > 0 || halation > 0) {
      const pf = this.prefilter.uniforms;
      pf.tSrc.value = src.texture;
      (pf.uTexel.value as THREE.Vector2).set(1 / src.width, 1 / src.height);
      pf.uThreshold.value = o.bloomThreshold ?? 1;
      pf.uKnee.value = o.bloomKnee ?? 0.5;
      this.prefilter.render(this.down[0]);
      for (let i = 1; i < LEVELS; i++) {
        const u = this.downPass.uniforms, s = this.down[i - 1];
        u.tSrc.value = s.texture;
        (u.uTexel.value as THREE.Vector2).set(1 / s.width, 1 / s.height);
        this.downPass.render(this.down[i]);
      }
      // up: up[L-1] = down[L-1]; up[i] = blur(up[i+1]) + down[i]
      this.gfx.copy(this.down[LEVELS - 1], this.up[LEVELS - 1]);
      for (let i = LEVELS - 2; i >= 0; i--) {
        const u = this.upPass.uniforms, s = this.up[i + 1];
        u.tSrc.value = s.texture;
        u.tBase.value = this.down[i].texture;
        (u.uTexel.value as THREE.Vector2).set(1 / s.width, 1 / s.height);
        u.uSpread.value = 1;
        this.upPass.render(this.up[i]);
      }
    }
    const g = this.grade.uniforms;
    g.tSrc.value = src.texture;
    g.tBloom.value = this.up[0].texture;
    g.tWide.value = this.up[2].texture;
    g.uAmount.value = amount;
    g.uExposure.value = (o.exposure ?? 0) * amount;
    g.uTone.value = o.tone === 'aces' ? 2 : o.tone === 'none' ? 0 : 1;
    g.uKnee.value = o.knee ?? 0.9;
    g.uBloom.value = bloom / LEVELS;
    g.uHalation.value = halation / LEVELS;
    g.uContrast.value = 1 + ((o.contrast ?? 1) - 1) * amount;
    g.uSaturation.value = 1 + ((o.saturation ?? 1) - 1) * amount;
    g.uTemp.value = (o.temperature ?? 0) * amount;
    const lift = o.lift ?? [0, 0, 0], gamma = o.gamma ?? [1, 1, 1], gain = o.gain ?? [1, 1, 1];
    (g.uLift.value as THREE.Vector3).set(lift[0] * amount, lift[1] * amount, lift[2] * amount);
    (g.uGamma.value as THREE.Vector3).set(1 + (gamma[0] - 1) * amount, 1 + (gamma[1] - 1) * amount, 1 + (gamma[2] - 1) * amount);
    (g.uGain.value as THREE.Vector3).set(1 + (gain[0] - 1) * amount, 1 + (gain[1] - 1) * amount, 1 + (gain[2] - 1) * amount);
    g.uVignette.value = (o.vignette ?? 0) * amount;
    g.uGrain.value = (o.grain ?? 0) * amount;
    g.uAberr.value = o.aberration ?? 0;
    g.uTime.value = o.time ?? 0;
    this.grade.render(dst);
  }
}
