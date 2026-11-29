import * as THREE from 'three';
import type { Gfx, RT } from '../gfx/Gfx';
import type { View } from './View';
import { hexToRgb } from '../core/math';

/** A 2D layer in virtual view space, rendered with the view's orthographic camera. */
export class Layer2D {
  readonly scene = new THREE.Scene();
  constructor(private gfx: Gfx, private view: View) {
    this.scene.matrixWorldAutoUpdate = true;
  }
  add<T extends { mesh: THREE.Object3D } | THREE.Object3D>(...items: T[]): T {
    for (const it of items) this.scene.add((it as { mesh: THREE.Object3D }).mesh ?? (it as THREE.Object3D));
    return items[0];
  }
  render(target: RT | null) {
    this.gfx.renderer.setRenderTarget(target);
    this.gfx.renderer.render(this.scene, this.view.cam);
  }
}

const QUAD_VS = /* glsl */ `precision highp float;
in vec3 position;
uniform mat4 projectionMatrix;
uniform vec4 uRect; uniform float uRot;
out vec2 vUv; out vec2 vLocal;
void main(){
  vUv = position.xy + 0.5;
  vec2 half_ = uRect.zw * 0.5;
  vec2 q = position.xy * uRect.zw;
  float s = sin(uRot), c = cos(uRot);
  q = vec2(q.x * c - q.y * s, q.x * s + q.y * c);
  vLocal = position.xy * uRect.zw;
  gl_Position = projectionMatrix * vec4(uRect.xy + half_ + q, 0.0, 1.0);
}`;

const QUAD_FS = /* glsl */ `precision highp float;
in vec2 vUv; in vec2 vLocal;
out vec4 fragColor;
uniform vec3 uColor; uniform float uAlpha, uTex, uRadius, uPx;
uniform sampler2D tMap; uniform vec4 uRect;
void main(){
  vec4 c = uTex > 0.5 ? texture(tMap, vec2(vUv.x, 1.0 - vUv.y)) : vec4(uColor, 1.0);
  float a = 1.0;
  if (uRadius > 0.0) {
    vec2 q = abs(vLocal) - uRect.zw * 0.5 + uRadius;
    float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRadius;
    a = clamp(0.5 - d / uPx, 0.0, 1.0);
  }
  float A = c.a * a * uAlpha;
  fragColor = vec4(c.rgb * A, A);
}`;

/** Solid or textured rectangle in view space (premultiplied output). */
export class Quad {
  readonly mesh: THREE.Mesh;
  readonly mat: THREE.RawShaderMaterial;
  constructor({ x = 0, y = 0, w = 10, h = 10, color = '#ffffff', map = null as THREE.Texture | null, order = 0, radius = 0 } = {}) {
    this.mat = new THREE.RawShaderMaterial({
      vertexShader: QUAD_VS,
      fragmentShader: QUAD_FS,
      glslVersion: THREE.GLSL3,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.OneFactor,
      blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
      uniforms: {
        uRect: { value: new THREE.Vector4(x, y, w, h) },
        uRot: { value: 0 },
        uColor: { value: new THREE.Vector3(...hexToRgb(color)) },
        uAlpha: { value: 1 },
        uTex: { value: map ? 1 : 0 },
        tMap: { value: map },
        uRadius: { value: radius },
        uPx: { value: 1 },
      },
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = order;
  }
  set(x: number, y: number, w: number, h: number, rot = 0) {
    (this.mat.uniforms.uRect.value as THREE.Vector4).set(x, y, w, h);
    this.mat.uniforms.uRot.value = rot;
    return this;
  }
  alpha(a: number) {
    this.mat.uniforms.uAlpha.value = a;
    this.mesh.visible = a > 0.001;
    return this;
  }
  color(hex: string) {
    (this.mat.uniforms.uColor.value as THREE.Vector3).set(...hexToRgb(hex));
    return this;
  }
  map(t: THREE.Texture | null) {
    this.mat.uniforms.tMap.value = t;
    this.mat.uniforms.uTex.value = t ? 1 : 0;
    return this;
  }
}
