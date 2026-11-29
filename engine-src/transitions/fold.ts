import * as THREE from 'three';
import type { TransitionDef } from '../types';
import { SheetStage, sheetMaterial } from './sheet';
import { clamp, invLerp, smooth, smoother } from '../core/math';

/**
 * FOLD — the outgoing frame becomes a sheet of paper: it lifts off, folds in half (vertical crease),
 * folds again (horizontal crease), and the folded packet flies to the incoming scene's `anchor()`
 * (or tumbles away off-frame). Real 3D: per-vertex crease rotations, finite-difference normals,
 * lighting that blends in from zero, and a soft drop shadow on the incoming frame.
 *
 * Timeline (p): lift 0–.12 · fold 1 .08–.40 · fold 2 .34–.64 · flight .60–1.
 */
const VS = /* glsl */ `
uniform float uLift, uF1, uF2, uFly; uniform vec3 uTarget; uniform float uTargetScale, uSpin, uTilt;
float crease(vec2 q){ return uF1 * exp(-abs(q.x) * 40.0) + uF2 * exp(-abs(q.y) * 40.0); }
vec3 F(vec2 q){
  vec3 p = vec3(q, 0.0);
  // fold 1: the right half swings over the left about x = 0 (toward the viewer)
  if (p.x > 0.0) { float a = uF1 * 3.14159265; p = vec3(p.x * cos(a), p.y, p.x * sin(a) + 0.003 * uF1); }
  // fold 2: the upper half swings down over the lower half about y = 0
  if (p.y > 0.0) { float a = uF2 * 3.14159265; p = vec3(p.x, p.y * cos(a), p.z + p.y * sin(a) + 0.003 * uF2); }
  // lift: the whole sheet rises toward the viewer and shrinks slightly (paper leaving the table)
  p.z += uLift * 0.18;
  p.xy *= 1.0 - uLift * 0.1;
  // flight: the packet (centred at (-a/2, -1/2) after both folds) travels to its target
  vec3 c = vec3(-uAspect * 0.5 * uF1, -0.5 * uF2, 0.0) * (1.0 - uLift * 0.1);
  vec3 r = p - c;
  float s = mix(1.0, uTargetScale, uFly);
  float sp = uSpin * uFly, tl = uTilt * sin(uFly * 3.14159265);
  r.xy = mat2(cos(sp), sin(sp), -sin(sp), cos(sp)) * r.xy;
  r.yz = mat2(cos(tl), sin(tl), -sin(tl), cos(tl)) * r.yz;
  return mix(c, uTarget, uFly) + r * s + vec3(0.0, 0.0, uLift * 0.18 * 0.0);
}`;

export const fold = (duration = 3.0): TransitionDef => ({
  duration,
  linked: true,
  create(ctx) {
    const stage = new SheetStage(ctx.gfx);
    const mat = sheetMaterial(VS, {
      uLift: { value: 0 }, uF1: { value: 0 }, uF2: { value: 0 }, uFly: { value: 0 },
      uTarget: { value: new THREE.Vector3() }, uTargetScale: { value: 0.3 }, uSpin: { value: 0 }, uTilt: { value: 0 },
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2, 96, 54), mat);
    mesh.frustumCulled = false;
    stage.scene.add(mesh);
    return {
      render({ from, to, out, p, toScene, toState }) {
        if (p <= 0) return ctx.gfx.copy(from, out);
        if (p >= 1) return ctx.gfx.copy(to, out);
        const a = ctx.gfx.aspect, u = mat.uniforms;
        u.uAspect.value = a;
        u.tA.value = stage.mipA.update(from);
        u.uLift.value = smooth(invLerp(0, 0.12, p)) * (1 - smooth(invLerp(0.6, 0.75, p)));
        u.uF1.value = smoother(invLerp(0.08, 0.4, p));
        u.uF2.value = smoother(invLerp(0.34, 0.64, p));
        const fly = invLerp(0.6, 1, p);
        u.uFly.value = fly * fly * (3 - 2 * fly);
        u.uLit.value = smooth(invLerp(0, 0.1, p));
        // destination: the incoming scene's anchor (view units) or off-frame up-right
        const an = toScene.anchor?.(toState);
        const v = ctx.view;
        if (an) {
          (u.uTarget.value as THREE.Vector3).set(((an.x - v.x0) / v.w * 2 - 1) * a, 1 - ((an.y - v.y0) / v.h) * 2, 0);
          u.uTargetScale.value = (an.size / v.w) * 2; // packet is a quarter sheet: width a ⇒ scale to size
          u.uSpin.value = an.angle ?? 0;
          u.uTilt.value = 0.5;
          u.uAlpha.value = 1 - smooth(invLerp(0.9, 1, p));
        } else {
          (u.uTarget.value as THREE.Vector3).set(a * 1.9, 1.7, -1.5);
          u.uTargetScale.value = 0.35;
          u.uSpin.value = -1.4;
          u.uTilt.value = 0.9;
          u.uAlpha.value = 1;
        }
        const shadow = 0.5 * smooth(invLerp(0, 0.12, p)) * (1 - smooth(invLerp(0.75, 1, p)));
        stage.render(to, out, { shadow, offset: [0.01 + 0.03 * clamp(fly), -0.02 - 0.04 * clamp(fly)], blur: 0.02 + 0.06 * fly });
      },
    };
  },
});
