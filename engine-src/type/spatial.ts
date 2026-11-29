import type { GlyphFn, TextBlock } from './TextBlock';

/**
 * Spatial-typography helpers built on TextBlock's per-glyph animation.
 * Every helper returns a GlyphFn, so they compose:  block.animate(all(onPath(..), waveIn(..)))
 * For true 3D placement use `block.in3D(unitsPerVirtual)` and add the returned Group to a perspective scene.
 */

/** run several glyph functions in order */
export const all = (...fns: GlyphFn[]): GlyphFn => (g, m, b) => { for (const f of fns) f(g, m, b); };

/** lay glyphs along a 2D path `pathAt(s) → [x, y, angle]` (s in view units of arc length, block-local) */
export function onPath(pathAt: (s: number) => [number, number, number], { offset = 0, amount = 1 } = {}): GlyphFn {
  return (g, m) => {
    const s = g.cx + offset;
    const [x, y, a] = pathAt(s);
    m.dx += (x - g.cx) * amount;
    m.dy += (y - g.cy) * amount;
    m.rot += a * amount;
  };
}

/** a travelling wave through the glyphs */
export const wave = (t: number, amp = 12, freq = 0.02, speed = 3): GlyphFn => (g, m) => { m.dy += Math.sin(g.cx * freq - t * speed) * amp; };

/** scale glyphs by proximity to a point (lens / magnifier) */
export const lens = (x: number, y: number, radius = 200, gain = 0.8): GlyphFn => (g, m, b) => {
  const d = Math.hypot(g.cx + b.x - x, g.cy + b.y - y);
  const k = Math.max(0, 1 - d / radius);
  m.scale *= 1 + gain * k * k;
};

/** explode glyphs outward from the block centre by t (0..1); deterministic per glyph */
export const disperse = (t: number, dist = 600, spin = 2): GlyphFn => (g, m, b) => {
  const cx = b.box.x + b.box.w / 2, cy = b.box.y + b.box.h / 2;
  const a = Math.atan2(g.cy - cy, g.cx - cx) + (((g.n * 9301 + 49297) % 233280) / 233280 - 0.5) * 0.8;
  const r = t * t * dist;
  m.dx += Math.cos(a) * r; m.dy += Math.sin(a) * r;
  m.rot += t * spin * ((g.n % 2) * 2 - 1);
  m.alpha *= 1 - t;
};

/** per-glyph colour ramp (left → right) */
export const ramp = (a: [number, number, number], c: [number, number, number], block: TextBlock): GlyphFn => (g, m) => {
  const u = block.width > 0 ? (g.cx - block.box.x) / block.width : 0;
  m.r = a[0] + (c[0] - a[0]) * u; m.g = a[1] + (c[1] - a[1]) * u; m.b = a[2] + (c[2] - a[2]) * u;
};

/** variable-width "breathing" (horizontal scale wave) keeping the word centred */
export const breathe = (t: number, amount = 0.35, freq = 1.1): GlyphFn => (g, m) => { m.sx *= 1 + amount * Math.sin(t * 3 + g.n * freq); };
