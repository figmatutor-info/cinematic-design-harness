import * as THREE from 'three';
import type { Gfx, Pass, RT } from '../gfx/Gfx';
import { NOISE } from '../gfx/glsl';
import { DEPTH } from './shading';

/**
 * Camera motion blur from the depth buffer: each pixel is reprojected with the previous frame's
 * view-projection; colour is integrated along the screen-space velocity.
 *
 *   const mb = new MotionBlur(gfx);
 *   // after the scene is drawn into `rt` (created with { depthTexture: true }):
 *   mb.render(rt, out, cam, strength * (1/60) / dt);   // keeps the look frame-rate independent
 */
export class MotionBlur {
  private pass: Pass;
  private prev = new THREE.Matrix4();
  private invVP = new THREE.Matrix4();
  private has = false;
  constructor(private gfx: Gfx, { samples = 12 } = {}) {
    this.pass = gfx.pass(NOISE + /* glsl */ `
      uniform sampler2D tColor, tDepth; uniform mat4 uInvVP, uPrevVP; uniform float uStrength;
      void main(){
        float d = texture(tDepth, vUv).r;
        vec4 ndc = vec4(vUv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
        vec4 w = uInvVP * ndc; w /= w.w;
        vec4 pc = uPrevVP * w; vec2 prevUv = pc.xy / pc.w * 0.5 + 0.5;
        vec2 vel = (vUv - prevUv) * uStrength;
        float L = length(vel * uRes);
        vel *= min(1.0, uRes.y * 0.06 / max(L, 1e-4));
        if (L < 0.5) { fragColor = texture(tColor, vUv); return; }
        vec3 acc = vec3(0.0); float j = ign(gl_FragCoord.xy);
        for (int i = 0; i < ${samples}; i++) { float t = (float(i) + j) / float(${samples}) - 0.5; acc += texture(tColor, vUv - vel * t).rgb; }
        fragColor = vec4(acc / float(${samples}), 1.0);
      }`, { tColor: null, tDepth: null, uInvVP: new THREE.Matrix4(), uPrevVP: new THREE.Matrix4(), uStrength: 1 });
  }
  /** call once per frame (also when not rendering) so the previous matrix stays valid */
  render(src: RT, dst: RT, cam: THREE.Camera, strength = 1) {
    const vp = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    this.invVP.copy(vp).invert();
    const u = this.pass.uniforms;
    u.tColor.value = src.texture;
    u.tDepth.value = src.depthTexture;
    (u.uInvVP.value as THREE.Matrix4).copy(this.invVP);
    (u.uPrevVP.value as THREE.Matrix4).copy(this.has ? this.prev : vp);
    u.uStrength.value = strength;
    this.pass.render(dst);
    this.prev.copy(vp);
    this.has = true;
  }
  reset() {
    this.has = false;
  }
}

/**
 * Depth-aware compositing of two layers that each have a depth texture (e.g. a raymarched world
 * and a separately rendered raster layer), plus optional depth fog and depth-of-field-style softening.
 */
export class DepthComposite {
  private pass: Pass;
  constructor(gfx: Gfx) {
    this.pass = gfx.pass(DEPTH + /* glsl */ `
      uniform sampler2D tA, tAD, tB, tBD; uniform vec2 uNearFar; uniform vec3 uFogColor; uniform float uFog, uSoft;
      void main(){
        float da = texture(tAD, vUv).r, db = texture(tBD, vUv).r;
        vec4 a = texture(tA, vUv), b = texture(tB, vUv);
        float la = linearDepth(da, uNearFar.x, uNearFar.y), lb = linearDepth(db, uNearFar.x, uNearFar.y);
        // soft intersection: blend over a small depth band instead of a hard edge
        float k = uSoft > 0.0 ? smoothstep(-uSoft, uSoft, la - lb) * b.a : (lb < la ? b.a : 0.0);
        vec3 c = mix(a.rgb, b.rgb, k);
        float z = mix(la, lb, k);
        if (uFog > 0.0) c = mix(c, uFogColor, 1.0 - exp(-uFog * z));
        fragColor = vec4(c, 1.0);
      }`, { tA: null, tAD: null, tB: null, tBD: null, uNearFar: new THREE.Vector2(0.1, 1000), uFogColor: new THREE.Color(), uFog: 0, uSoft: 0 });
  }
  render(a: RT, b: RT, out: RT, cam: THREE.PerspectiveCamera, { fog = 0, fogColor = new THREE.Color(0, 0, 0), soft = 0 } = {}) {
    const u = this.pass.uniforms;
    u.tA.value = a.texture; u.tAD.value = a.depthTexture; u.tB.value = b.texture; u.tBD.value = b.depthTexture;
    (u.uNearFar.value as THREE.Vector2).set(cam.near, cam.far);
    (u.uFogColor.value as THREE.Color).copy(fogColor);
    u.uFog.value = fog; u.uSoft.value = soft;
    this.pass.render(out);
  }
}
