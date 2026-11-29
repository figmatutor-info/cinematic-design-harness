/**
 * Reusable sound pack: synchronized cues for every library transition plus common UI one-shots.
 * All procedural. Merge into a presentation's AudioDesign with `mergeDesigns(soundPack(), myDesign)`.
 * Each transition cue is rendered for its default duration and time-stretched (playbackRate) to the
 * actual transition duration; on back navigation it plays quieter.
 */
import type { AudioDesign, TransitionSound } from './AudioDirector';
import type { BankEntry } from './Bank';
import { buf, filteredNoise, finish, noiseGen, partial, sweep, reverbIR } from './dsp';
import { retune } from '../core/music';

const bank: Record<string, BankEntry> = {};
const hit = (out: Float32Array, at: number, f: number, g: number, d: number) => partial(out, f, g, d, { at, attack: 0.001 });

bank['ui.click'] = { prio: 1, make: () => { const [o] = buf(0.12); const r = noiseGen(3); filteredNoise(o, r, { dur: 0.005, mode: 'hp', freq: () => 2600, env: (u) => 1 - u }); hit(o, 0, 3300, 0.3, 0.012); hit(o, 0.065, 2900, 0.15, 0.01); return finish([o], 0.4); } };
bank['ui.key'] = { prio: 1, make: () => { const [o] = buf(0.08); const r = noiseGen(5); filteredNoise(o, r, { dur: 0.012, mode: 'bp', freq: () => 3200, q: 0.9, env: (u) => Math.exp(-u * 5) }); hit(o, 0, 2000, 0.25, 0.025); return finish([o], 0.45); } };
bank['ui.tick'] = { prio: 1, make: () => { const [o] = buf(0.25); hit(o, 0, 2640, 0.4, 0.08); hit(o, 0, 3960, 0.15, 0.05); return finish([o], 0.35); } };
bank['ui.whoosh'] = { prio: 2, make: () => { const [l, r] = buf(0.9, 2); const e = (u: number) => Math.sin(Math.PI * u) ** 2; filteredNoise(l, noiseGen(7), { dur: 0.9, freq: (u) => 300 + 2500 * Math.sin(Math.PI * u), q: 0.7, env: e }); filteredNoise(r, noiseGen(8), { dur: 0.9, freq: (u) => 320 + 2300 * Math.sin(Math.PI * u), q: 0.7, env: e }); return finish([l, r], 0.4); } };
bank['ui.pop'] = { prio: 2, make: () => { const [o] = buf(0.4); sweep(o, { dur: 0.15, freq: (u) => 880 - 340 * Math.sqrt(u), env: (u) => (1 - u) ** 2 }); hit(o, 0.01, 660, 0.3, 0.3); return finish([o], 0.45); } };
bank['ui.chime'] = { prio: 3, make: () => { const [l, r] = buf(3, 2); for (const [o, d] of [[l, 0], [r, 0.5]] as const) [2, 2.5, 3, 4].forEach((k, i) => hit(o, i * 0.015, 220 * k + d, 0.3 / (1 + i * 0.4), 2.2)); return finish([l, r], 0.4); } };
bank['ir.default'] = { prio: 0.3, make: () => reverbIR({ seconds: 2.6, seed: 31, decay: 3.6, brightness: 0.6 }) };

/** transition cue generators, rendered at their default length (seconds) */
const T: Record<string, { sec: number; tonal?: boolean; make: (m?: number) => Float32Array[] | Generator<void, Float32Array[]> }> = {
  fold: { sec: 3.0, make: () => { // paper: lift rustle, two creases, a flick away
    const [l, r] = buf(3.2, 2); const n = noiseGen(41);
    for (const o of [l, r]) filteredNoise(o, n, { dur: 0.4, mode: 'bp', freq: (u) => 2500 + 1500 * u, q: 0.6, env: (u) => Math.sin(Math.PI * u) * 0.4 });
    for (const at of [0.25 * 3, 0.5 * 3]) for (const o of [l, r]) { filteredNoise(o, n, { at, dur: 0.22, mode: 'bp', freq: (u) => 1800 - 900 * u, q: 1.1, env: (u) => Math.exp(-u * 4) }); hit(o, at + 0.18, 220, 0.25, 0.08); }
    for (const o of [l, r]) filteredNoise(o, n, { at: 0.62 * 3, dur: 0.9, mode: 'bp', freq: (u) => 600 + 3000 * u, q: 0.7, env: (u) => Math.sin(Math.PI * u) ** 2 * 0.6 });
    return [l, r]; } },
  wash: { sec: 2.6, make: function* () { // water: swell, surge, drain gurgle
    const [l, r] = buf(2.8, 2);
    for (const [o, s] of [[l, 1], [r, 2]] as const) { const n = noiseGen(50 + s);
      filteredNoise(o, n, { dur: 2.6, mode: 'lp', freq: (u) => 300 + 2600 * Math.sin(Math.PI * Math.min(1, u * 1.3)) ** 2, q: 0.8, env: (u) => Math.sin(Math.PI * Math.min(1, u * 1.1)) ** 1.5 }); yield;
      filteredNoise(o, n, { at: 1.2, dur: 1.4, mode: 'bp', freq: (u) => 900 + 400 * Math.sin(u * 40), q: 3, env: (u) => Math.sin(Math.PI * u) * 0.35 }); yield; }
    return [l, r]; } },
  flaps: { sec: 2.6, make: () => { // a cascade of mechanical clacks
    const [l, r] = buf(2.8, 2); const n = noiseGen(61);
    for (let i = 0; i < 110; i++) { const at = 0.1 + 1.9 * Math.pow(i / 110, 0.85) + Math.abs(n()) * 0.05; const o = i % 2 ? l : r; const g = 0.25 + 0.35 * Math.abs(n());
      filteredNoise(o, n, { at, dur: 0.008, mode: 'hp', freq: () => 3000, env: (u) => 1 - u, gain: g }); hit(o, at, 1400 + 600 * Math.abs(n()), 0.15 * g, 0.02); }
    return [l, r]; } },
  slam: { sec: 1.9, make: () => { // descending air, impact, sub thump, rattle
    const [l, r] = buf(2.2, 2); const n = noiseGen(71);
    for (const o of [l, r]) { filteredNoise(o, n, { dur: 0.95, mode: 'bp', freq: (u) => 300 + 2200 * u * u, q: 0.7, env: (u) => u * u * 0.7 });
      filteredNoise(o, n, { at: 0.95, dur: 0.08, mode: 'lp', freq: () => 2500, env: (u) => 1 - u, gain: 1.2 });
      sweep(o, { at: 0.95, dur: 0.6, freq: (u) => 70 - 35 * u, env: (u) => (1 - u) ** 2, gain: 1.1 });
      filteredNoise(o, n, { at: 1.0, dur: 0.7, mode: 'bp', freq: () => 1700, q: 2, env: (u) => Math.exp(-u * 6) * 0.3 }); }
    return [l, r]; } },
  daybreak: { sec: 3.2, tonal: true, make: function* (m = 1) { // rising shimmer chord, bloom, settling
    const [l, r] = buf(3.6, 2);
    for (const [o, d] of [[l, 0], [r, 0.7]] as const) { [1, 1.5, 2, 2.5, 3, 4].forEach((k, i) => sweep(o, { dur: 3.2, freq: (u) => (110 + d) * m * k * (1 + 0.04 * u), env: (u) => Math.sin(Math.PI * Math.min(1, u * 1.15)) ** 2 * (0.5 / (1 + i * 0.5)) })); yield;
      filteredNoise(o, noiseGen(81 + d * 10), { dur: 3.2, mode: 'hp', freq: (u) => 3000 + 5000 * u, q: 0.5, env: (u) => Math.sin(Math.PI * u) * 0.15 }); yield; }
    return [l, r]; } },
  line: { sec: 2.4, make: () => { // power-down whine into a hum, then a soft power-up zap
    const [l, r] = buf(2.6, 2);
    for (const o of [l, r]) { sweep(o, { dur: 1.0, freq: (u) => 900 * (1 - u) + 120, env: (u) => (1 - u) * 0.5 });
      sweep(o, { at: 0.95, dur: 0.5, freq: () => 100, env: (u) => Math.sin(Math.PI * u) * 0.35 }); sweep(o, { at: 0.95, dur: 0.5, freq: () => 200, env: (u) => Math.sin(Math.PI * u) * 0.15 });
      sweep(o, { at: 1.4, dur: 0.8, freq: (u) => 140 + 1200 * u * u, env: (u) => Math.sin(Math.PI * u) * 0.4 });
      filteredNoise(o, noiseGen(91), { at: 1.4, dur: 0.6, mode: 'hp', freq: () => 4000, env: (u) => (1 - u) * 0.2 }); }
    return [l, r]; } },
  tear: { sec: 2.8, make: () => { // a long paper rip with fibrous crackle, then air as the halves swing away
    const [l, r] = buf(3.0, 2); const n = noiseGen(101);
    for (const o of [l, r]) { for (let i = 0; i < 160; i++) { const at = 0.1 + 1.25 * (i / 160) + Math.abs(n()) * 0.01; filteredNoise(o, n, { at, dur: 0.012, mode: 'bp', freq: () => 2000 + 3000 * Math.abs(n()), q: 1.5, env: (u) => 1 - u, gain: 0.5 + 0.5 * Math.abs(n()) }); }
      filteredNoise(o, n, { at: 0.1, dur: 1.3, mode: 'bp', freq: () => 2500, q: 0.6, env: (u) => Math.sin(Math.PI * u) * 0.4 });
      filteredNoise(o, n, { at: 1.2, dur: 1.4, mode: 'bp', freq: (u) => 400 + 1800 * u, q: 0.7, env: (u) => Math.sin(Math.PI * u) ** 2 * 0.5 }); }
    return [l, r]; } },
  portal: { sec: 4.6, tonal: true, make: function* (m = 1) { // swell + sub + chord landing
    const [l, r] = buf(5, 2);
    for (const [o, s] of [[l, 1], [r, 2]] as const) { filteredNoise(o, noiseGen(110 + s), { dur: 4.6, freq: (u) => 180 + 2000 * Math.sin(Math.PI * Math.min(1, u * 1.25)) ** 2, q: 0.6, env: (u) => Math.sin(Math.PI * Math.min(1, u * 1.15)) ** 2 * 0.8 }); yield;
      sweep(o, { dur: 4.6, freq: (u) => 38 + 17 * u, env: (u) => Math.min(1, u * 2) * (1 - u) ** 0.8, gain: 0.8 }); [3, 4, 5, 6].forEach((k, i) => hit(o, 2.0 + i * 0.01, 110 * m * k * (s === 1 ? 1 : 1.003), 0.3 / (1 + i * 0.4), 3)); yield; }
    return [l, r]; } },
  fade: { sec: 0.8, make: () => { const [l, r] = buf(1, 2); for (const o of [l, r]) filteredNoise(o, noiseGen(121), { dur: 0.8, freq: () => 900, q: 0.5, env: (u) => Math.sin(Math.PI * u) * 0.25 }); return [l, r]; } },
};

const trEntry = (t: (typeof T)[string], m = 1): BankEntry => ({
  prio: 2,
  make: function* () {
    const r = t.make(m);
    const ch = (r as Generator).next ? yield* (r as Generator<void, Float32Array[]>) : (r as Float32Array[]);
    return finish(ch, 0.5);
  },
});
for (const [name, t] of Object.entries(T)) {
  bank['tr.' + name] = {
    prio: 2,
    make: function* () {
      const r = t.make();
      const ch = (r as Generator).next ? yield* (r as Generator<void, Float32Array[]>) : (r as Float32Array[]);
      return finish(ch, 0.5);
    },
  };
}

const cue = (name: string, key = 'tr.' + name, keepPitch = false): TransitionSound => (kit, { dur, reverse }) =>
  kit.play(key, kit.now(), { bus: 'transition', send: 0.4, gain: reverse ? 0.45 : 0.85, rate: keepPitch ? 1 : Math.min(2, Math.max(0.5, T[name].sec / Math.max(0.2, dur))) });

export interface SoundPackOptions {
  /** V2: key of the score ('A', 'C#', or a root in Hz); tonal transition cues are retuned to it. Default A = V1. */
  key?: string | number;
  /** V2: 'keep' plays tonal cues at their own pitch instead of time-stretching them (stretching shifts pitch) */
  tonal?: 'stretch' | 'keep';
}

export function soundPack(opts: SoundPackOptions = {}): AudioDesign {
  const m = opts.key !== undefined ? retune(opts.key) : 1;
  const keep = opts.tonal === 'keep';
  const extra: Record<string, BankEntry> = {};
  const transitions: Record<string, TransitionSound> = {};
  for (const [name, t] of Object.entries(T)) {
    if (t.tonal && Math.abs(m - 1) > 1e-6) { const k = `tr.${name}@${m.toFixed(5)}`; extra[k] = trEntry(t, m); transitions[name] = cue(name, k, keep); }
    else transitions[name] = cue(name, 'tr.' + name, keep && !!t.tonal);
  }
  transitions['portal-in'] = transitions['portal'];
  transitions['portal-out'] = transitions['portal'];
  return {
    bank: { ...bank, ...extra },
    reverbKey: 'ir.default',
    hits: {
      click: { variants: ['ui.click'], gain: 0.8, bus: 'ui', send: 0.05 },
      key: { variants: ['ui.key'], gain: 0.7, jitter: 0.06, gap: 0.03, bus: 'ui' },
      tick: { variants: ['ui.tick'], gain: 0.6, bus: 'ui', send: 0.2 },
      whoosh: { variants: ['ui.whoosh'], gain: 0.6, send: 0.3 },
      pop: { variants: ['ui.pop'], gain: 0.7, send: 0.3 },
      chime: { variants: ['ui.chime'], gain: 0.6, send: 0.6 },
    },
    beds: {},
    transitions,
  };
}

/** later designs override earlier ones key by key */
export function mergeDesigns(...ds: AudioDesign[]): AudioDesign {
  return ds.reduce((a, b) => ({
    bank: { ...a.bank, ...b.bank },
    hits: { ...a.hits, ...b.hits },
    beds: { ...a.beds, ...b.beds },
    transitions: { ...a.transitions, ...b.transitions },
    reverbKey: b.reverbKey ?? a.reverbKey,
    allowHit: b.allowHit ?? a.allowHit,
  }));
}
