import * as THREE from 'three';
import type { Gfx, Pass, RT } from '../gfx/Gfx';
import { MipCopy, SoftMask } from '../gfx/helpers';
import { COLOR, NOISE } from '../gfx/glsl';

/**
 * Stage for transitions that treat the outgoing frame as a physical sheet (fold, tear).
 * A perspective camera at distance D with fov = 2·atan(1/D) maps the plane z = 0, x ∈ [-aspect, aspect],
 * y ∈ [-1, 1] exactly onto the screen, so an undeformed sheet is pixel-identical to the frame.
 */
export class SheetStage {
  readonly D = 3;
  readonly cam: THREE.PerspectiveCamera;
  readonly scene = new THREE.Scene();
  readonly layer: RT;
  readonly mipA: MipCopy;
  private mask: SoftMask;
  private comp: Pass;

  constructor(private gfx: Gfx) {
    this.cam = new THREE.PerspectiveCamera((2 * Math.atan(1 / this.D) * 180) / Math.PI, 1, 0.05, 40);
    this.cam.position.set(0, 0, this.D);
    this.layer = gfx.target({ depth: true, samples: 4 });
    this.mipA = new MipCopy(gfx);
    this.mask = new SoftMask(gfx, 0.25);
    this.comp = gfx.pass(`uniform sampler2D tBase, tLayer, tMask; uniform vec2 uOff; uniform float uShadow;
      void main(){
        vec3 b = texture(tBase, vUv).rgb;
        float sh = texture(tMask, vUv - uOff).r * uShadow;
        b *= 1.0 - sh;
        vec4 l = texture(tLayer, vUv);
        fragColor = vec4(b * (1.0 - l.a) + l.rgb, 1.0);
      }`, { tBase: null, tLayer: null, tMask: null, uOff: new THREE.Vector2(), uShadow: 0 });
  }

  get aspect() {
    return this.gfx.aspect;
  }

  /** draw the sheet scene over `base` into `out`, with a soft drop shadow */
  render(base: RT, out: RT, { shadow = 0.45, offset = [0.012, -0.02] as [number, number], blur = 0.03 } = {}) {
    this.cam.aspect = this.gfx.aspect;
    this.cam.updateProjectionMatrix();
    this.cam.updateMatrixWorld(true);
    this.gfx.draw(this.scene, this.cam, this.layer, { color: 0x000000, alpha: 0 });
    const m = shadow > 0 ? this.mask.update(this.layer.texture, blur, true) : null;
    const u = this.comp.uniforms;
    u.tBase.value = base.texture;
    u.tLayer.value = this.layer.texture;
    u.tMask.value = m ?? this.layer.texture;
    (u.uOff.value as THREE.Vector2).set(offset[0], offset[1]);
    u.uShadow.value = m ? shadow : 0;
    this.comp.render(out);
  }
}

/** Fragment shader for paper-like sheets: printed front, paper back, soft lighting blended in by uLit. */
export const SHEET_FS = /* glsl */ `precision highp float;
precision highp int;
in vec3 vN; in vec3 vW; in vec2 vUv; in vec2 vLocal; in float vCrease;
out vec4 fragColor;
uniform sampler2D tA; uniform float uLit, uAlpha, uSide, uSeamOn, uTearFront, uAspect;
uniform vec3 uLight; uniform vec3 uBack;
${NOISE}
${COLOR}
float seamX(float y){ return uAspect * (0.035 * sin(y * 3.1 + 1.0) + 0.02 * sin(y * 7.3 + 2.0)) + (vnoise(vec2(y * 24.0, 3.0)) - 0.5) * 0.035 + (vnoise(vec2(y * 90.0, 7.0)) - 0.5) * 0.012; }
void main(){
  bool front = gl_FrontFacing;
  vec3 n = normalize(vN) * (front ? 1.0 : -1.0);
  vec3 ink = texture(tA, vUv).rgb;
  vec3 base = front ? toLinear(ink) : uBack;
  float edgeWhite = 0.0;
  if (uSeamOn > 0.5) {
    // a torn sheet: keep only this half; a frayed white core shows along the torn edge
    float d = (vLocal.x - seamX(vLocal.y)) * uSide;
    float torn = smoothstep(uTearFront - 0.02, uTearFront + 0.02, vLocal.y); // 1 where already torn
    float fray = 0.006 + 0.012 * vnoise(vec2(vLocal.y * 140.0, uSide * 5.0)) * torn;
    if (d < -fray * 0.35) discard;
    edgeWhite = (1.0 - smoothstep(0.0, fray * 1.6, d)) * torn;
    if (d < 0.0 && vnoise(vec2(vLocal.y * 400.0, d * 900.0)) < 0.45) discard; // fibres
  }
  vec3 L = normalize(uLight);
  float dif = 0.62 + 0.38 * max(dot(n, L), 0.0);
  float spec = pow(max(dot(n, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0), 40.0) * 0.12;
  vec3 lit = base * dif + spec - vCrease * 0.12;
  vec3 c = mix(base, lit, uLit);
  c = mix(c, vec3(0.94, 0.93, 0.91), edgeWhite);
  vec3 outc = toSRGB(c);
  fragColor = vec4(outc * uAlpha, uAlpha);
}`;

/** Vertex shader prefix for sheet transitions: provide `vec3 F(vec2 q)` (local → world) after this. */
export const SHEET_VS_HEAD = /* glsl */ `precision highp float;
in vec3 position; in vec2 uv;
uniform mat4 viewMatrix, projectionMatrix;
uniform float uAspect;
out vec3 vN; out vec3 vW; out vec2 vUv; out vec2 vLocal; out float vCrease;
`;

export const SHEET_VS_MAIN = /* glsl */ `
void main(){
  vec2 q = position.xy * vec2(uAspect, 1.0);   // plane geometry is 2×2; scale x to the aspect
  vec3 p = F(q);
  float e = 0.004;
  vec3 px = F(q + vec2(e, 0.0)) - p, py = F(q + vec2(0.0, e)) - p;
  vN = normalize(cross(px, py));
  vW = p; vUv = uv; vLocal = q; vCrease = crease(q);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;

export function sheetMaterial(vsBody: string, uniforms: Record<string, THREE.IUniform>) {
  return new THREE.RawShaderMaterial({
    vertexShader: SHEET_VS_HEAD + vsBody + SHEET_VS_MAIN,
    fragmentShader: SHEET_FS,
    glslVersion: THREE.GLSL3,
    side: THREE.DoubleSide,
    transparent: true,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: {
      tA: { value: null }, uLit: { value: 0 }, uAlpha: { value: 1 }, uSide: { value: 1 }, uSeamOn: { value: 0 }, uTearFront: { value: 2 },
      uAspect: { value: 1 }, uLight: { value: new THREE.Vector3(-0.4, 0.6, 0.7) }, uBack: { value: new THREE.Vector3(0.82, 0.81, 0.79) },
      ...uniforms,
    },
  });
}
