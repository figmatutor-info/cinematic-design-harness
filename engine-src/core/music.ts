/** Pitch and scale helpers (V2). Equal temperament unless noted; A4 = 440 Hz. */
const PC: Record<string, number> = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
export const SCALES: Record<string, number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], phrygian: [0, 1, 3, 5, 7, 8, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11], mixolydian: [0, 2, 4, 5, 7, 9, 10], majorPentatonic: [0, 2, 4, 7, 9], minorPentatonic: [0, 3, 5, 7, 10],
  wholeTone: [0, 2, 4, 6, 8, 10], chromatic: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
};
/** just-intonation ratios for the major-scale degrees (1-based) */
export const JUST = [1, 9 / 8, 5 / 4, 4 / 3, 3 / 2, 5 / 3, 15 / 8];
export const semitones = (n: number) => Math.pow(2, n / 12);
/** 'A4', 'C#3', 'Eb2' or a MIDI number -> Hz */
export function noteHz(n: string | number): number {
  if (typeof n === 'number') return 440 * semitones(n - 69);
  const m = /^([A-G][#b]?)(-?\d)$/.exec(n.trim());
  if (!m) throw new Error('noteHz: bad note ' + n);
  return 440 * semitones(PC[m[1]] + (+m[2] + 1) * 12 - 69);
}
/** root of a key name ('A', 'F#') in a given octave (default 2: A -> 110 Hz) */
export const rootHz = (key: string | number, octave = 2) => (typeof key === 'number' ? key : noteHz(key + octave));
/** ratio of scale degree n (0-based, wraps by octave) relative to the root */
export function degree(scale: string | number[], n: number): number {
  const s = typeof scale === 'string' ? SCALES[scale] : scale;
  const o = Math.floor(n / s.length), i = ((n % s.length) + s.length) % s.length;
  return semitones(s[i] + 12 * o);
}
/** ratio that retunes material built on A (110 Hz) to `key` (nearest octave, within a tritone) */
export function retune(key: string | number): number {
  let r = rootHz(key, 2) / 110;
  while (r > Math.SQRT2) r /= 2;
  while (r < 1 / Math.SQRT2) r *= 2;
  return r;
}
