import * as THREE from 'three';
import { InstancedField } from './instancing';
import { litMaterial } from './materials';

export interface ContactShadowOptions { color?: THREE.ColorRepresentation; opacity?: number; softness?: number }

/**
 * Contact shadows (V2): soft elliptical darkening decals under objects, one draw call.
 * Cheap grounding for any set; strength fades and size grows with the object's height above the floor.
 *   const cs = new E.ContactShadows(200); scene.add(cs.mesh);
 *   cs.set(i, x, floorY, z, radiusX, radiusZ, height, strength); cs.count(n);
 */
export class ContactShadows {
  readonly field: InstancedField;
  readonly mesh: THREE.Mesh;
  readonly material: THREE.RawShaderMaterial;
  constructor(readonly max: number, o: ContactShadowOptions = {}) {
    const g = new THREE.PlaneGeometry(1, 1);
    g.rotateX(-Math.PI / 2);
    const c = new THREE.Color(o.color ?? '#000000');
    this.material = litMaterial({
      instanced: true, instanceScale3: true, unlit: true, transparent: true, blend: 'multiply', depthWrite: false, fog: false,
      uniforms: { uShadowCol: { value: new THREE.Vector3(c.r, c.g, c.b) }, uShadowA: { value: o.opacity ?? 0.6 }, uSoft: { value: o.softness ?? 0.6 } },
      surface: 'float r = length(vUv - 0.5) * 2.0; float a = 1.0 - smoothstep(1.0 - uSoft, 1.0, r); a *= a; albedo = uShadowCol; alpha = a * uShadowA * vData.x;',
    });
    this.material.polygonOffset = true;
    this.material.polygonOffsetFactor = -2;
    this.material.polygonOffsetUnits = -2;
    this.field = new InstancedField(g, max, this.material, { scale3: true });
    this.mesh = this.field.mesh;
    this.mesh.renderOrder = -1;
    this.count(0);
  }
  /** place shadow i; height lifts the object off the floor (shadow grows and fades) */
  set(i: number, x: number, floorY: number, z: number, rx: number, rz = rx, height = 0, strength = 1) {
    const h = Math.max(0, height), grow = 1 + h * 0.9, fade = strength / (1 + h * h * 3);
    this.field.each((_, q) => { q.pos.set(x, floorY + 0.001, z); q.scale = 1; q.scale3.set(rx * 2 * grow, 1, rz * 2 * grow); q.data.set(fade, 0, 0, 0); }, i, i + 1);
    return this;
  }
  count(n: number) { this.field.geometry.instanceCount = Math.max(0, Math.min(this.max, n)); return this; }
}
