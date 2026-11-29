import { clamp, TAU } from './math';
import type { Ease } from '../types';

const c = clamp;
export const ease = {
  linear: ((t) => c(t)) as Ease,
  inQuad: ((t) => ((t = c(t)), t * t)) as Ease,
  outQuad: ((t) => ((t = c(t)), t * (2 - t))) as Ease,
  inOutQuad: ((t) => ((t = c(t)), t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t))) as Ease,
  inCubic: ((t) => ((t = c(t)), t * t * t)) as Ease,
  outCubic: ((t) => ((t = 1 - c(t)), 1 - t * t * t)) as Ease,
  inOutCubic: ((t) => ((t = c(t)), t < 0.5 ? 4 * t * t * t : 1 - 4 * (1 - t) ** 3)) as Ease,
  outQuart: ((t) => 1 - (1 - c(t)) ** 4) as Ease,
  inOutQuart: ((t) => ((t = c(t)), t < 0.5 ? 8 * t ** 4 : 1 - 8 * (1 - t) ** 4)) as Ease,
  outQuint: ((t) => 1 - (1 - c(t)) ** 5) as Ease,
  outExpo: ((t) => ((t = c(t)), t >= 1 ? 1 : 1 - Math.pow(2, -10 * t))) as Ease,
  inOutExpo: ((t) => {
    t = c(t);
    if (t <= 0 || t >= 1) return t;
    return t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : 1 - Math.pow(2, 10 - 20 * t) / 2;
  }) as Ease,
  /** sine-based ease that starts and stops gently — good for camera moves */
  inOutSine: ((t) => 0.5 - 0.5 * Math.cos(Math.PI * c(t))) as Ease,
  outBack: (t: number, s = 1.7) => ((t = c(t) - 1), 1 + (s + 1) * t * t * t + s * t * t),
  /** damped spring settling at 1; t in seconds-normalised units */
  spring: (t: number, freq = 1.4, decay = 6) => ((t = Math.max(0, t)), 1 - Math.exp(-decay * t) * Math.cos(TAU * freq * t)),
};

/** Staggered sub-progress for item i of n: each item gets a window of width (1-spread). */
export const stagger = (p: number, i: number, n: number, spread = 0.5) => {
  const start = n > 1 ? (i / (n - 1)) * spread : 0;
  return clamp((p - start) / (1 - spread));
};
