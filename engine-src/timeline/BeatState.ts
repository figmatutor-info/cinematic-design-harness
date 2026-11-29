import { clamp } from '../core/math';
import { ease as E } from '../core/easing';
import type { BeatDef, BeatState, Ease } from '../types';

/** Catch-up speed for beats already behind the current one, and rewind speed for beats ahead. */
export const CATCH_UP = 3;
export const REWIND = 2.4;

export function createBeatState(beats: BeatDef[]): BeatState {
  const n = beats.length;
  const s: BeatState = {
    t: 0, dt: 0, beat: 0, n,
    p: new Array(n).fill(0),
    sinceArr: new Array(n).fill(0),
    enter: 1, exit: 0, dir: 1, q: 1, seeking: false,
    at: (i) => s.p[i] * beats[i].dur,
    win: (i, t0, t1, ease: Ease = E.inOutCubic) => ease(clamp((s.p[i] * beats[i].dur - t0) / Math.max(1e-4, t1 - t0))),
    since: (i) => s.sinceArr[i],
  };
  return s;
}

/**
 * Advance a beat state by dt. Beats up to the current one move forward (earlier ones catch up),
 * beats after it rewind — so navigating backwards visibly un-plays them.
 */
export function stepBeats(s: BeatState, beats: BeatDef[], dt: number) {
  s.dt = dt;
  s.t += dt;
  s.seeking = false;
  for (let i = 0; i < s.n; i++) {
    const b = beats[i];
    if (i <= s.beat) {
      s.sinceArr[i] += dt;
      if (s.sinceArr[i] >= (b.delay ?? 0)) s.p[i] = Math.min(1, s.p[i] + (dt / b.dur) * (i < s.beat ? CATCH_UP : 1));
    } else {
      s.sinceArr[i] = 0;
      s.p[i] = Math.max(0, s.p[i] - (dt / b.dur) * REWIND);
    }
  }
}

/** Closed-form seek: beat `beat`, `time` seconds after it was triggered (earlier beats complete). */
export function seekBeats(s: BeatState, beats: BeatDef[], beat: number, time: number) {
  let t = 0;
  for (let i = 0; i < s.n; i++) {
    const b = beats[i];
    if (i < beat) {
      const full = (b.delay ?? 0) + b.dur + (b.hold ?? 0);
      s.p[i] = 1;
      s.sinceArr[i] = 1e3;
      t += full;
    } else if (i === beat) {
      s.sinceArr[i] = time;
      s.p[i] = clamp((time - (b.delay ?? 0)) / b.dur);
      t += time;
    } else {
      s.p[i] = 0;
      s.sinceArr[i] = 0;
    }
  }
  s.beat = beat;
  s.t = t;
  s.dt = 0;
  s.seeking = true;
}

/** Duration until autoplay should advance from `beat`. */
export const beatSpan = (b: BeatDef) => (b.delay ?? 0) + b.dur + (b.hold ?? 3);
