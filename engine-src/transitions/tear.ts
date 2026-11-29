import * as THREE from 'three';
import type { TransitionDef } from '../types';
import { SheetStage, sheetMaterial } from './sheet';
import { invLerp, smooth } from '../core/math';

/**
 * TEAR — the outgoing frame is torn in two along a jagged, frayed seam that runs from the top edge
 * to the bottom; the torn edges curl up, then both halves swing away like doors and drop out of frame.
 * Each half is the same sheet rendered with a seam discard (white fibrous core along the tear),
 * real 3D curl/swing, finite-difference normals, and a soft shadow on the incoming frame.
 *
 * Timeline (p): tear front travels top → bottom .04–.48 · halves swing and drop .40–1.
 */
const VS = /* glsl */ `
uniform float uSide, uFront, uOpen;
float seamX0(float y){ return uAspect * (0.035 * sin(y * 3.1 + 1.0) + 0.02 * sin(y * 7.3 + 2.0)); }
float crease(vec2 q){ return 0.0; }
vec3 F(vec2 q){
  vec3 p = vec3(q, 0.0);
  float torn = smoothstep(uFront - 0.25, uFront + 0.05, q.y);      // how far this height has torn
  float d = abs(q.x - seamX0(q.y));                                  // distance to the seam
  // torn edges curl toward the viewer and spread apart
  p.z += torn * exp(-d * 9.0) * 0.12;
  p.x += uSide * torn * 0.035 * exp(-d * 3.0);
  // swing open about the outer edge (x = side * aspect), recede, and drop
  float pivot = uSide * uAspect;
  float ang = -uSide * uOpen * 1.25;
  vec2 r = vec2(p.x - pivot, p.z);
  p.x = pivot + r.x * cos(ang) - r.y * sin(ang);
  p.z = r.x * sin(ang) + r.y * cos(ang) - uOpen * 0.4;
  p.x += uSide * uOpen * uOpen * uAspect * 1.6;
  p.y -= uOpen * uOpen * 1.2;
  return p;
}`;

export const tear = (duration = 2.8): TransitionDef => ({
  duration,
  linked: true,
  create(ctx) {
    const stage = new SheetStage(ctx.gfx);
    const halves = [-1, 1].map((side) => {
      const mat = sheetMaterial(VS, { uFront: { value: 2 }, uOpen: { value: 0 } });
      mat.uniforms.uSide.value = side;
      mat.uniforms.uSeamOn.value = 1;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2, 96, 64), mat);
      m.frustumCulled = false;
      stage.scene.add(m);
      return mat;
    });
    return {
      render({ from, to, out, p }) {
        if (p <= 0) return ctx.gfx.copy(from, out);
        if (p >= 1) return ctx.gfx.copy(to, out);
        const tex = stage.mipA.update(from);
        const front = 1.36 - 2.6 * smooth(invLerp(0.04, 0.48, p)); // y of the tear tip (starts clear of the sheet)
        const open = smooth(invLerp(0.42, 1, p));
        for (const u of halves.map((h) => h.uniforms)) {
          u.uAspect.value = ctx.gfx.aspect;
          u.tA.value = tex;
          u.uFront.value = front;
          u.uTearFront.value = front;
          u.uOpen.value = open;
          u.uLit.value = smooth(invLerp(0, 0.12, p));
        }
        const shadow = 0.5 * smooth(invLerp(0.05, 0.3, p)) * (1 - smooth(invLerp(0.7, 1, p)));
        stage.render(to, out, { shadow, offset: [0, -0.015 - 0.04 * open], blur: 0.015 + 0.05 * open });
      },
    };
  },
});
