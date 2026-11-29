import type { BeatState } from '../types';

/**
 * Edge-triggered, forward-only cues. A cue fires when its condition becomes true while
 * time moves forward in real playback — never while seeking, rewinding, paused or warming up.
 */
export class Cues {
  private prev = new Map<string, boolean>();
  muted = false;
  reset() {
    this.prev.clear();
  }
  at(key: string, cond: boolean, s: BeatState, fire: () => void) {
    const was = this.prev.get(key) ?? false;
    if (cond && !was && !this.muted && s.dt > 0 && s.dir > 0 && !s.seeking) fire();
    this.prev.set(key, cond);
  }
}

/** Typewriter: the first n characters of `text` typed at `cps` starting at t0. */
export const typed = (text: string, t: number, t0: number, cps = 18) => text.slice(0, Math.max(0, Math.floor((t - t0) * cps)));

/** Backspace: `text` erased at `cps` starting at t0. */
export const erased = (text: string, t: number, t0: number, cps = 26) =>
  text.slice(0, Math.max(0, text.length - Math.floor(Math.max(0, t - t0) * cps)));

/**
 * A script of timed segments, evaluated at local time t.
 * Each segment returns a value; the last segment whose start <= t wins.
 */
export function script<T>(t: number, segs: [number, (t: number) => T][]): T {
  let cur = segs[0];
  for (const s of segs) if (t >= s[0]) cur = s;
  return cur[1](t);
}
