import * as THREE from 'three';
import { motion } from '../core/qa';
import { clamp } from '../core/math';
import { hermite } from '../core/spline';
import { noise1 } from '../core/random';

export interface CamKey {
  t: number;
  pos: [number, number, number];
  look: [number, number, number];
  fov: number;
  roll?: number;
  /** come to rest at this key (zero velocity) */
  hold?: boolean;
}

export interface CamPose {
  pos: THREE.Vector3;
  look: THREE.Vector3;
  fov: number;
  roll: number;
  /** V2: camera up vector (default world +Y) */
  up?: THREE.Vector3;
}

const CH = 8; // px py pz lx ly lz fov roll

/**
 * Keyframed camera rail. Each channel is a cubic Hermite spline with
 * non-uniform Catmull–Rom tangents; `hold` keys and the ends get zero tangents.
 */
export class Rail {
  private vals: number[][];
  private tans: number[][];
  constructor(readonly keys: CamKey[]) {
    this.vals = keys.map((k) => [...k.pos, ...k.look, k.fov, k.roll ?? 0]);
    this.tans = keys.map((k, i) => {
      const out = new Array(CH).fill(0);
      if (k.hold || i === 0 || i === keys.length - 1) return out;
      const a = keys[i - 1], b = keys[i + 1];
      for (let c = 0; c < CH; c++) out[c] = (this.vals[i + 1][c] - this.vals[i - 1][c]) / (b.t - a.t);
      return out;
    });
  }
  get duration() {
    return this.keys[this.keys.length - 1].t;
  }
  sample(t: number, out: CamPose = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 40, roll: 0 }): CamPose {
    const k = this.keys;
    t = clamp(t, k[0].t, k[k.length - 1].t);
    let i = 0;
    while (i < k.length - 2 && t > k[i + 1].t) i++;
    const h = k[i + 1].t - k[i].t;
    const u = h > 0 ? (t - k[i].t) / h : 0;
    const v: number[] = [];
    for (let c = 0; c < CH; c++) v.push(hermite(this.vals[i][c], this.vals[i + 1][c], this.tans[i][c] * h, this.tans[i + 1][c] * h, u));
    out.pos.set(v[0], v[1], v[2]);
    out.look.set(v[3], v[4], v[5]);
    out.fov = v[6];
    out.roll = v[7];
    return out;
  }
}

/** Layered procedural motion added on top of a rail pose. */
export function handheld(pose: CamPose, t: number, amp: number, seed = 0) {
  amp *= motion.scale; // V2: 0 under reduced motion
  const n = (f: number, o: number) => noise1(t * f + o + seed) * 0.6 + noise1(t * f * 2.31 + o * 1.7 + seed) * 0.4;
  pose.pos.x += n(0.35, 1) * amp;
  pose.pos.y += n(0.29, 11) * amp * 0.7;
  pose.look.x += n(0.23, 21) * amp * 1.6;
  pose.look.y += n(0.31, 31) * amp * 1.2;
  pose.roll += n(0.17, 41) * amp * 0.01;
  return pose;
}

/** Apply a pose to a perspective camera (look-at with roll). */
const _dir = new THREE.Vector3();
const WORLD_UP = new THREE.Vector3(0, 1, 0);
export function applyPose(cam: THREE.PerspectiveCamera, pose: CamPose, aspect: number) {
  cam.position.copy(pose.pos);
  // V2: optional pose.up; stable fallback when looking straight along the up vector (top-down shots)
  const up = pose.up ?? WORLD_UP;
  _dir.subVectors(pose.look, pose.pos);
  const len = _dir.length();
  if (len > 1e-9 && Math.abs(_dir.dot(up)) / len > 0.99995) { if (Math.abs(up.z) > 0.9) cam.up.set(0, 1, 0); else cam.up.set(0, 0, -1); }
  else cam.up.copy(up);
  cam.lookAt(pose.look);
  cam.rotateZ(pose.roll);
  cam.fov = pose.fov;
  cam.aspect = aspect;
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld(true);
}
