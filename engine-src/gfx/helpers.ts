import * as THREE from 'three';
import type { Gfx, Pass, RT } from './Gfx';
import { COLOR, HASH } from './glsl';

/** A mip-mapped (optionally linearised) copy of a frame, for minified / blurred sampling. */
export class MipCopy {
  readonly rt: RT;
  private pass: Pass;
  constructor(private gfx: Gfx, { scale = 1, linear = false } = {}) {
    this.rt = gfx.target({ mips: true, scale });
    this.rt.texture.anisotropy = 8;
    this.pass = gfx.pass(COLOR + `uniform sampler2D tSrc; uniform float uLin; void main(){ vec3 c = texture(tSrc, vUv).rgb; fragColor = vec4(uLin > 0.5 ? toLinear(clamp(c, 0.0, 1.0)) : c, 1.0); }`, { tSrc: null, uLin: linear ? 1 : 0 });
  }
  update(src: RT) {
    this.pass.uniforms.tSrc.value = src.texture;
    this.pass.render(this.rt);
    return this.rt.texture;
  }
}

/** Separable gaussian blur of one channel (alpha or red) — soft shadows and masks. */
export class SoftMask {
  readonly a: RT;
  readonly b: RT;
  private pass: Pass;
  constructor(private gfx: Gfx, scale = 0.25) {
    this.a = gfx.target({ scale });
    this.b = gfx.target({ scale });
    this.pass = gfx.pass(`uniform sampler2D tSrc; uniform vec2 uDir; uniform float uAlpha;
      void main(){ float s = 0.0, w = 0.0; for (int i = -8; i <= 8; i++) { float k = exp(-float(i*i) / 24.0); vec4 t = texture(tSrc, vUv + uDir * float(i)); s += k * (uAlpha > 0.5 ? t.a : t.r); w += k; } fragColor = vec4(s / w, 0.0, 0.0, 1.0); }`,
      { tSrc: null, uDir: new THREE.Vector2(), uAlpha: 1 });
  }
  /** blur `src` (alpha channel by default) with radius ~ `r` in uv units */
  update(src: THREE.Texture, r = 0.01, fromAlpha = true) {
    const u = this.pass.uniforms;
    u.tSrc.value = src; u.uAlpha.value = fromAlpha ? 1 : 0;
    (u.uDir.value as THREE.Vector2).set(r / 8 / this.gfx.aspect, 0);
    this.pass.render(this.a);
    u.tSrc.value = this.a.texture; u.uAlpha.value = 0;
    (u.uDir.value as THREE.Vector2).set(0, r / 8);
    this.pass.render(this.b);
    return this.b.texture;
  }
}

/** Shared per-gfx cache so transitions/scenes can reuse heavy helpers. */
const caches = new WeakMap<Gfx, Map<string, unknown>>();
export function shared<T>(gfx: Gfx, key: string, make: () => T): T {
  let m = caches.get(gfx);
  if (!m) caches.set(gfx, (m = new Map()));
  if (!m.has(key)) {
    const prev = gfx.owner;
    gfx.owner = null; // shared helpers are never parked with a single owner
    try { m.set(key, make()); } finally { gfx.owner = prev; }
  }
  return m.get(key) as T;
}

export { HASH };
