export const TAU = Math.PI * 2;
export const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const invLerp = (a: number, b: number, x: number) => clamp((x - a) / (b - a));
export const remap = (a: number, b: number, c: number, d: number, x: number) => lerp(c, d, invLerp(a, b, x));
export const smooth = (t: number) => ((t = clamp(t)), t * t * (3 - 2 * t));
export const smoother = (t: number) => ((t = clamp(t)), t * t * t * (t * (t * 6 - 15) + 10));
/** frame-rate independent exponential approach factor */
export const damp = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
export const hexToRgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.replace('#', ''), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
export const srgbToLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
export const mixHex = (a: string, b: string, t: number) => {
  const x = hexToRgb(a), y = hexToRgb(b);
  const c = x.map((v, i) => Math.round(lerp(v, y[i], clamp(t)) * 255));
  return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
};
