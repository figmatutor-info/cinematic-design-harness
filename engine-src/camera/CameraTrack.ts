import * as THREE from 'three';
import { ease as EASES } from '../core/easing';
import { monotone } from '../core/spline';
import { qa } from '../core/qa';
import type { CamPose } from './Rail';

type V3 = [number, number, number];
type EaseName = keyof typeof EASES;
export interface TrackKey<T> { t: number; v: T; /** easing INTO this key (default inOutCubic) */ ease?: EaseName | ((u: number) => number) }
export interface ChannelDef<T> { keys: TrackKey<T>[]; /** monotone cubic through all keys instead of per-segment easing */ spline?: boolean }
export interface TrackDef {
  pos: ChannelDef<V3> | TrackKey<V3>[];
  look: ChannelDef<V3> | TrackKey<V3>[];
  fov?: ChannelDef<number> | TrackKey<number>[];
  roll?: ChannelDef<number> | TrackKey<number>[];
  /** optional distance from look to camera, interpolated in log space (a dolly that feels constant) */
  dist?: ChannelDef<number> | TrackKey<number>[];
  up?: V3;
}
const norm = <T>(c: ChannelDef<T> | TrackKey<T>[] | undefined): ChannelDef<T> | null => (!c ? null : Array.isArray(c) ? { keys: c } : c);

class Channel {
  private xs: number[];
  private comps: number[][];
  private splines: ((x: number) => number)[] | null;
  constructor(private def: ChannelDef<number | V3>, private log = false) {
    const k = [...def.keys].sort((a, b) => a.t - b.t);
    this.def = { ...def, keys: k };
    this.xs = k.map((q) => q.t);
    const dim = Array.isArray(k[0].v) ? 3 : 1;
    this.comps = [...Array(dim)].map((_, d) => k.map((q) => { const v = Array.isArray(q.v) ? q.v[d] : (q.v as number); return log ? Math.log(Math.max(1e-6, v)) : v; }));
    this.splines = def.spline && k.length > 2 ? this.comps.map((ys) => monotone(this.xs, ys) as (x: number) => number) : null;
  }
  get end() { return this.xs[this.xs.length - 1]; }
  sample(t: number, out: number[]) {
    const xs = this.xs, n = xs.length;
    for (let d = 0; d < this.comps.length; d++) {
      const ys = this.comps[d];
      let v: number;
      if (n === 1 || t <= xs[0]) v = ys[0];
      else if (t >= xs[n - 1]) v = ys[n - 1];
      else if (this.splines) v = this.splines[d](t);
      else {
        let i = 0; while (i < n - 2 && t > xs[i + 1]) i++;
        const u = (t - xs[i]) / Math.max(1e-9, xs[i + 1] - xs[i]);
        const e = this.def.keys[i + 1].ease ?? 'inOutCubic';
        const f = typeof e === 'function' ? e : EASES[e];
        v = ys[i] + (ys[i + 1] - ys[i]) * f(u);
      }
      out[d] = this.log ? Math.exp(v) : v;
    }
    return out;
  }
}

/**
 * Camera track (V2): independent channels with their own key times (position, look, fov, roll, log-space
 * distance). Seekable: sample(t) is a pure function of t. Use with E.applyPose like a Rail pose.
 */
export class CameraTrack {
  private ch: Record<string, Channel | null>;
  private up: THREE.Vector3 | null;
  private tmp = [0, 0, 0];
  constructor(def: TrackDef) {
    const p = norm(def.pos), l = norm(def.look);
    if (!p || !l) throw new Error('CameraTrack needs pos and look keys');
    this.ch = {
      pos: new Channel(p as ChannelDef<number | V3>), look: new Channel(l as ChannelDef<number | V3>),
      fov: norm(def.fov) ? new Channel(norm(def.fov)! as ChannelDef<number | V3>) : null,
      roll: norm(def.roll) ? new Channel(norm(def.roll)! as ChannelDef<number | V3>) : null,
      dist: norm(def.dist) ? new Channel(norm(def.dist)! as ChannelDef<number | V3>, true) : null,
    };
    this.up = def.up ? new THREE.Vector3(...def.up) : null;
  }
  get duration() { return Math.max(...Object.values(this.ch).filter(Boolean).map((c) => c!.end)); }
  /** `ride` offsets position and (60%) look: "the camera rides the data" */
  sample(t: number, out: CamPose = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 40, roll: 0 }, ride?: THREE.Vector3 | V3): CamPose {
    const a = this.tmp;
    this.ch.pos!.sample(t, a); out.pos.set(a[0], a[1], a[2]);
    this.ch.look!.sample(t, a); out.look.set(a[0], a[1], a[2]);
    if (this.ch.fov) out.fov = this.ch.fov.sample(t, a)[0];
    out.roll = this.ch.roll ? this.ch.roll.sample(t, a)[0] : 0;
    if (this.ch.dist) {
      const d = this.ch.dist.sample(t, a)[0];
      const dir = out.pos.clone().sub(out.look); const len = dir.length() || 1;
      out.pos.copy(out.look).addScaledVector(dir, d / len);
    }
    if (ride) {
      const r = Array.isArray(ride) ? new THREE.Vector3(...ride) : ride;
      out.pos.add(r); out.look.addScaledVector(r, 0.6);
    }
    if (this.up) out.up = this.up;
    return out;
  }
}

export interface GuardOptions {
  name?: string;
  /** the camera stays inside these bounds (minus margin) */
  bounds?: THREE.Box3 | null;
  /** floor height */
  minY?: number;
  /** the camera is pushed out of these volumes (plus margin) */
  obstacles?: (THREE.Box3 | THREE.Sphere)[];
  margin?: number;
}

/** Camera guard (V2): keeps a pose inside the set and out of solid volumes; reports corrections to QA. */
export class CameraGuard {
  hits = 0;
  constructor(public o: GuardOptions = {}) {}
  apply(pose: CamPose): boolean {
    const p = pose.pos, m = this.o.margin ?? 0.1, before = p.clone();
    const b = this.o.bounds;
    if (b) { p.x = Math.min(b.max.x - m, Math.max(b.min.x + m, p.x)); p.y = Math.min(b.max.y - m, Math.max(b.min.y + m, p.y)); p.z = Math.min(b.max.z - m, Math.max(b.min.z + m, p.z)); }
    if (this.o.minY !== undefined && p.y < this.o.minY + m) p.y = this.o.minY + m;
    for (const ob of this.o.obstacles ?? []) {
      if (ob instanceof THREE.Sphere) {
        const d = p.distanceTo(ob.center), r = ob.radius + m;
        if (d < r) p.sub(ob.center).setLength(r).add(ob.center);
      } else {
        const bb = ob.clone().expandByScalar(m);
        if (bb.containsPoint(p)) {
          const opts: [number, () => void][] = [
            [p.x - bb.min.x, () => (p.x = bb.min.x)], [bb.max.x - p.x, () => (p.x = bb.max.x)],
            [p.y - bb.min.y, () => (p.y = bb.min.y)], [bb.max.y - p.y, () => (p.y = bb.max.y)],
            [p.z - bb.min.z, () => (p.z = bb.min.z)], [bb.max.z - p.z, () => (p.z = bb.max.z)],
          ];
          opts.sort((x, y) => x[0] - y[0])[0][1]();
        }
      }
    }
    const moved = before.distanceToSquared(p) > 1e-10;
    if (moved) { this.hits++; qa.record('camera.guard', { name: this.o.name ?? '', from: before.toArray(), to: p.toArray() }); }
    return moved;
  }
}
