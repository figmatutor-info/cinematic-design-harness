import * as THREE from 'three';
import type { Quad } from '../types';
import type { Gfx, Pass, RT } from './Gfx';

/**
 * Projective map from the unit square (texture uv) to a clip-space quad.
 * Corner order of `q`: TL, TR, BR, BL. uv (0,1)→TL, (1,1)→TR, (1,0)→BR, (0,0)→BL.
 * Returns the INVERSE (clip → homogeneous uv) as a row-major Matrix3, or null if degenerate.
 */
export function squareToQuadInverse(q: Quad, out = new THREE.Matrix3()): THREE.Matrix3 | null {
  const [TL, TR, BR, BL] = q;
  // points in square order: (0,0) (1,0) (1,1) (0,1)
  const x0 = BL[0], y0 = BL[1], x1 = BR[0], y1 = BR[1], x2 = TR[0], y2 = TR[1], x3 = TL[0], y3 = TL[1];
  const sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
  let a, b, c, d, e, f, g, h;
  if (Math.abs(sx) < 1e-12 && Math.abs(sy) < 1e-12) {
    a = x1 - x0; b = x2 - x1; c = x0;
    d = y1 - y0; e = y2 - y1; f = y0;
    g = 0; h = 0;
  } else {
    const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2;
    const den = dx1 * dy2 - dx2 * dy1;
    if (Math.abs(den) < 1e-14) return null;
    g = (sx * dy2 - dx2 * sy) / den;
    h = (dx1 * sy - sx * dy1) / den;
    a = x1 - x0 + g * x1; b = x3 - x0 + h * x3; c = x0;
    d = y1 - y0 + g * y1; e = y3 - y0 + h * y3; f = y0;
  }
  out.set(a, b, c, d, e, f, g, h, 1);
  if (Math.abs(out.determinant()) < 1e-14) return null;
  out.invert();
  // keep w positive inside the quad
  const cx = (x0 + x1 + x2 + x3) / 4, cy = (y0 + y1 + y2 + y3) / 4, m = out.elements; // column-major
  if (m[2] * cx + m[5] * cy + m[8] < 0) out.multiplyScalar(-1);
  return out;
}

export interface PortalDraw {
  corners: Quad;
  alpha: number;
  shade?: number;
}

/**
 * Draws `top` warped onto four clip-space corners over `base`.
 * Analytic edge coverage from screen-space derivatives; mip-mapped sampling when minified.
 */
export class QuadCompositor {
  private pass: Pass;
  private mips: RT;
  private H = new THREE.Matrix3();

  constructor(private gfx: Gfx) {
    this.mips = gfx.target({ mips: true });
    this.pass = gfx.pass(
      /* glsl */ `uniform sampler2D tBase, tTop; uniform mat3 uInv; uniform float uAlpha, uShade;
      void main(){
        vec4 base = texture(tBase, vUv);
        vec3 q = uInv * vec3(vUv * 2.0 - 1.0, 1.0);
        if (q.z <= 1e-7) { fragColor = base; return; }
        vec2 uv = q.xy / q.z;
        vec2 gx = dFdx(uv), gy = dFdy(uv);
        vec2 fw = vec2(length(vec2(gx.x, gy.x)), length(vec2(gx.y, gy.y))) + 1e-9;
        vec4 e = clamp(vec4(uv / fw, (1.0 - uv) / fw) + 0.5, 0.0, 1.0);
        float cov = e.x * e.y * e.z * e.w * uAlpha;
        if (cov <= 0.0) { fragColor = base; return; }
        vec4 top = textureGrad(tTop, clamp(uv, 0.0, 1.0), gx, gy);
        top.rgb *= uShade;
        fragColor = vec4(mix(base.rgb, top.rgb, cov), 1.0);
      }`,
      { tBase: null, tTop: null, uInv: this.H, uAlpha: 1, uShade: 1 },
    );
  }

  draw(base: RT, top: RT, frame: PortalDraw | null, out: RT) {
    if (!frame || frame.alpha <= 0 || !squareToQuadInverse(frame.corners, this.H)) {
      this.gfx.copy(base, out);
      return;
    }
    this.gfx.copy(top, this.mips); // mipmaps regenerate automatically
    const u = this.pass.uniforms;
    u.tBase.value = base.texture;
    u.tTop.value = this.mips.texture;
    u.uAlpha.value = Math.min(1, frame.alpha);
    u.uShade.value = frame.shade ?? 1;
    this.pass.render(out);
  }
}
