/**
 * Offline DSP primitives. Everything renders into Float32Array buffers that are later
 * wrapped as AudioBuffers. No sample files anywhere.
 */
export const SR = 48000;
export const TAU = Math.PI * 2;

export interface Rendered {
  ch: Float32Array[];
  sr: number;
}

export const buf = (sec: number, channels = 1, sr = SR) => Array.from({ length: channels }, () => new Float32Array(Math.ceil(sec * sr)));

/** xorshift32 PRNG for audio (deterministic per seed) */
export function noiseGen(seed = 1) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return (s / 4294967296) * 2 - 1;
  };
}

/** Topology-preserving (trapezoidal) state-variable filter. */
export class SVF {
  private ic1 = 0;
  private ic2 = 0;
  private g = 0;
  private k = 1;
  lp = 0; bp = 0; hp = 0;
  constructor(freq = 1000, q = 0.707, private sr = SR) {
    this.set(freq, q);
  }
  set(freq: number, q = 0.707) {
    this.g = Math.tan((Math.PI * Math.min(freq, this.sr * 0.45)) / this.sr);
    this.k = 1 / q;
  }
  run(x: number) {
    const g = this.g, k = this.k;
    const a1 = 1 / (1 + g * (g + k)), a2 = g * a1, a3 = g * a2;
    const v3 = x - this.ic2;
    const v1 = a1 * this.ic1 + a2 * v3;
    const v2 = this.ic2 + a2 * this.ic1 + a3 * v3;
    this.ic1 = 2 * v1 - this.ic1;
    this.ic2 = 2 * v2 - this.ic2;
    this.lp = v2; this.bp = v1; this.hp = x - k * v1 - v2;
    return v2;
  }
}

/** Exponentially decaying sine partial (modal synthesis). decay = seconds to -60 dB. */
export function partial(out: Float32Array, freq: number, amp: number, decay: number, { at = 0, attack = 0.002, phase = 0, sr = SR } = {}) {
  if (freq <= 0 || freq > sr * 0.45) return;
  const start = Math.floor(at * sr);
  const len = Math.min(out.length - start, Math.ceil(decay * 1.2 * sr));
  const k = Math.exp(-6.91 / (decay * sr));
  const w = (TAU * freq) / sr;
  const atk = Math.max(1, attack * sr);
  let env = amp;
  for (let i = 0; i < len; i++) {
    const a = i < atk ? i / atk : 1;
    out[start + i] += Math.sin(phase + w * i) * env * a;
    env *= k;
  }
}

/** Filtered noise with time-varying cutoff and an envelope, both functions of normalised time. */
export function filteredNoise(
  out: Float32Array,
  rnd: () => number,
  { at = 0, dur = 0.1, mode = 'bp' as 'lp' | 'bp' | 'hp', freq = (_u: number) => 1000, q = 0.8, env = (_u: number) => 1, gain = 1, sr = SR },
) {
  const f = new SVF(freq(0), q, sr);
  const s = Math.floor(at * sr), n = Math.floor(dur * sr);
  for (let i = 0; i < n && s + i < out.length; i++) {
    const u = i / n;
    if ((i & 31) === 0) f.set(freq(u), q);
    f.run(rnd());
    out[s + i] += f[mode] * env(u) * gain;
  }
}

/** Sine sweep with frequency and amplitude functions of normalised time. */
export function sweep(out: Float32Array, { at = 0, dur = 0.2, freq = (_u: number) => 440, env = (_u: number) => 1, gain = 1, sr = SR }) {
  const s = Math.floor(at * sr), n = Math.floor(dur * sr);
  let ph = 0;
  for (let i = 0; i < n && s + i < out.length; i++) {
    const u = i / n;
    out[s + i] += Math.sin(ph) * env(u) * gain;
    ph += (TAU * freq(u)) / sr;
  }
}

/** DC block, end fade, peak normalise to `peak`. */
export function finish(chs: Float32Array[], peak = 0.5, { fade = 0.005, sr = SR, dcBlock = true } = {}): Rendered {
  let max = 0;
  for (const c of chs) {
    if (dcBlock) {
      let x1 = 0, y1 = 0;
      const R = 1 - (TAU * 15) / sr;
      for (let i = 0; i < c.length; i++) { const y = c[i] - x1 + R * y1; x1 = c[i]; y1 = y; c[i] = y; }
    }
    const nf = Math.floor(fade * sr);
    for (let i = 0; i < nf && i < c.length; i++) c[c.length - 1 - i] *= i / nf;
    for (let i = 0; i < c.length; i++) max = Math.max(max, Math.abs(c[i]));
  }
  const g = max > 0 ? peak / max : 0;
  for (const c of chs) for (let i = 0; i < c.length; i++) c[i] *= g;
  return { ch: chs, sr };
}

/**
 * Seamlessly looping additive pad. Every partial frequency is rounded to a whole number of
 * cycles over the loop length, so the buffer loops without a click. Slow per-partial
 * amplitude drift (also periodic) gives the pad its movement. Generator: yields to stay responsive.
 */
export function* loopPad(
  { base, partials, seconds = 8, seed = 1, stereo = true, detune = 0.004, drift = 0.35, sr = SR }:
  { base: number; partials: [number, number][]; seconds?: number; seed?: number; stereo?: boolean; detune?: number; drift?: number; sr?: number },
): Generator<void, Rendered> {
  const n = Math.floor(seconds * sr);
  const chs = buf(seconds, stereo ? 2 : 1, sr).map((c) => c.subarray(0, n) as Float32Array);
  const rnd = noiseGen(seed);
  for (let c = 0; c < chs.length; c++) {
    const out = chs[c];
    for (const [ratio, amp] of partials) {
      for (const d of [-1, 1]) {
        const f = base * ratio * (1 + d * detune * (0.5 + 0.5 * Math.abs(rnd())));
        const cycles = Math.max(1, Math.round(f * seconds));
        const w = (TAU * cycles) / n;
        const ph = rnd() * Math.PI;
        const lfoCycles = 1 + Math.floor(Math.abs(rnd()) * 3);
        const lph = rnd() * Math.PI;
        for (let i = 0; i < n; i++) {
          const lfo = 1 - drift + drift * Math.sin((TAU * lfoCycles * i) / n + lph);
          out[i] += Math.sin(ph + w * i) * amp * lfo * 0.5;
        }
        yield;
      }
    }
  }
  return finish(chs, 0.35, { fade: 0, dcBlock: false });
}

/** Looping coloured noise (seamless via crossfaded wrap). tilt: 0 = white … 1 = deep brown. */
export function* loopNoise({ seconds = 6, seed = 3, lp = 2000, hp = 30, stereo = true, sr = SR } = {}): Generator<void, Rendered> {
  const n = Math.floor(seconds * sr), xf = Math.floor(0.5 * sr);
  const chs: Float32Array[] = [];
  for (let c = 0; c < (stereo ? 2 : 1); c++) {
    const rnd = noiseGen(seed + c * 17);
    const tmp = new Float32Array(n + xf);
    const f1 = new SVF(lp, 0.6, sr), f2 = new SVF(hp, 0.6, sr);
    for (let i = 0; i < tmp.length; i++) { f1.run(rnd()); f2.run(f1.lp); tmp[i] = f2.hp; if ((i & 65535) === 0) yield; }
    const out = new Float32Array(n);
    for (let i = 0; i < n; i++) out[i] = tmp[i];
    for (let i = 0; i < xf; i++) { const a = i / xf; out[i] = tmp[i] * a + tmp[n + i] * (1 - a); }
    chs.push(out);
  }
  return finish(chs, 0.35, { fade: 0, dcBlock: false });
}

/** Procedural stereo reverb impulse response: decorrelated, filtered, exponentially decaying noise. */
export function* reverbIR({ seconds = 3, seed = 9, predelay = 0.015, brightness = 0.6, decay = 3.5, early = 10, sr = SR } = {}): Generator<void, Rendered> {
  const n = Math.floor(seconds * sr);
  const chs = [new Float32Array(n), new Float32Array(n)];
  for (let c = 0; c < 2; c++) {
    const rnd = noiseGen(seed + c * 101);
    const lpf = new SVF(8000 * brightness + 800, 0.5, sr);
    const pd = Math.floor(predelay * sr);
    for (let i = pd; i < n; i++) {
      const u = (i - pd) / (n - pd);
      // darken as the tail decays
      if ((i & 255) === 0) lpf.set((8000 * brightness + 800) * Math.exp(-u * 2.2) + 300, 0.5);
      lpf.run(rnd());
      chs[c][i] = lpf.lp * Math.exp(-decay * u * 2) * Math.min(1, (i - pd) / (0.01 * sr));
      if ((i & 32767) === 0) yield;
    }
    for (let k = 0; k < early; k++) {
      const p = pd + Math.floor((0.003 + 0.06 * Math.abs(rnd())) * sr);
      if (p < n) chs[c][p] += (rnd() > 0 ? 1 : -1) * 0.6 * Math.exp(-k * 0.15);
    }
  }
  return finish(chs, 0.5, { fade: 0.05, dcBlock: true });
}

/** Linear-interpolation resample to another sample rate (ConvolverNode requires the context's rate). */
export function resampleTo(r: Rendered, sr: number): Rendered {
  if (r.sr === sr) return r;
  const k = r.sr / sr;
  const ch = r.ch.map((c) => {
    const n = Math.floor(c.length / k), out = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = i * k, j = Math.floor(x), f = x - j; out[i] = c[j] * (1 - f) + (c[j + 1] ?? 0) * f; }
    return out;
  });
  return { ch, sr };
}
