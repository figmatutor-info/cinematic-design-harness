/**
 * Data-visualisation primitives: scales, nice ticks, series morphing, and Canvas2D renderers that
 * draw in view units (use inside SharedDrawing.draw or any 2D canvas with a view transform).
 */
import { clamp, lerp } from '../core/math';
import { monotone } from '../core/spline';

export interface Scale {
  (v: number): number;
  invert(px: number): number;
  domain: [number, number];
  range: [number, number];
  ticks(n?: number): number[];
}

export function linearScale(domain: [number, number], range: [number, number]): Scale {
  const f = ((v: number) => range[0] + ((v - domain[0]) / (domain[1] - domain[0])) * (range[1] - range[0])) as Scale;
  f.invert = (px) => domain[0] + ((px - range[0]) / (range[1] - range[0])) * (domain[1] - domain[0]);
  f.domain = domain;
  f.range = range;
  f.ticks = (n = 5) => niceTicks(domain[0], domain[1], n);
  return f;
}

export function logScale(domain: [number, number], range: [number, number]): Scale {
  const l0 = Math.log10(domain[0]), l1 = Math.log10(domain[1]);
  const f = ((v: number) => range[0] + ((Math.log10(Math.max(v, 1e-12)) - l0) / (l1 - l0)) * (range[1] - range[0])) as Scale;
  f.invert = (px) => Math.pow(10, l0 + ((px - range[0]) / (range[1] - range[0])) * (l1 - l0));
  f.domain = domain;
  f.range = range;
  f.ticks = () => { const t: number[] = []; for (let e = Math.floor(l0); e <= Math.ceil(l1); e++) t.push(Math.pow(10, e)); return t.filter((v) => v >= domain[0] && v <= domain[1]); };
  return f;
}

/** band scale for categorical bars: returns the band start; `.bandwidth` is the band width */
export function bandScale(n: number, range: [number, number], padding = 0.2) {
  const step = (range[1] - range[0]) / n;
  const f = (i: number) => range[0] + i * step + (step * padding) / 2;
  return Object.assign(f, { bandwidth: step * (1 - padding), step });
}

/** "nice" tick values (1, 2, 5 × 10^k) */
export function niceTicks(a: number, b: number, n = 5) {
  const span = b - a, raw = span / Math.max(1, n);
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => span / s <= n + 0.5) ?? 10 * mag;
  const out: number[] = [];
  for (let v = Math.ceil(a / step) * step; v <= b + step * 1e-9; v += step) out.push(+v.toFixed(10));
  return out;
}

/** resample a series to n points with monotone interpolation (for morphing between series) */
export function resample(xs: number[], ys: number[], n: number, x0 = xs[0], x1 = xs[xs.length - 1]) {
  const f = monotone(xs, ys);
  return Array.from({ length: n }, (_, i) => { const x = lerp(x0, x1, i / (n - 1)); return [x, f(x)] as [number, number]; });
}

/** morph two equal-length point lists */
export const morph = (a: [number, number][], b: [number, number][], t: number) => a.map((p, i) => [lerp(p[0], b[i][0], t), lerp(p[1], b[i][1], t)] as [number, number]);

export interface LineStyle { color?: string; width?: number; dash?: number[]; alpha?: number; }

/** draw a polyline revealed up to `progress` (0..1 of its length) */
export function drawLine(g: CanvasRenderingContext2D, pts: [number, number][], { color = '#222', width = 2, dash, alpha = 1 }: LineStyle = {}, progress = 1) {
  if (pts.length < 2 || progress <= 0) return;
  let total = 0;
  const seg = pts.slice(1).map((p, i) => { const l = Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]); total += l; return l; });
  let left = total * clamp(progress);
  g.save();
  g.globalAlpha *= alpha;
  g.strokeStyle = color; g.lineWidth = width; g.lineJoin = 'round'; g.lineCap = 'round';
  if (dash) g.setLineDash(dash);
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length && left > 0; i++) {
    const l = seg[i - 1];
    if (left >= l) g.lineTo(pts[i][0], pts[i][1]);
    else { const t = left / l; g.lineTo(lerp(pts[i - 1][0], pts[i][0], t), lerp(pts[i - 1][1], pts[i][1], t)); }
    left -= l;
  }
  g.stroke();
  g.restore();
}

/** filled area under a polyline down to baseline y */
export function drawArea(g: CanvasRenderingContext2D, pts: [number, number][], baseline: number, color = 'rgba(0,0,0,.1)') {
  g.save(); g.fillStyle = color; g.beginPath(); g.moveTo(pts[0][0], baseline);
  for (const p of pts) g.lineTo(p[0], p[1]);
  g.lineTo(pts[pts.length - 1][0], baseline); g.closePath(); g.fill(); g.restore();
}

export interface AxisStyle { color?: string; font?: string; size?: number; tick?: number; grid?: number; gridColor?: string; format?: (v: number) => string; }

/** axis with ticks/labels/gridlines. side 'left' draws a y axis at x = pos; 'bottom' draws an x axis at y = pos */
export function drawAxis(g: CanvasRenderingContext2D, scale: Scale, side: 'left' | 'bottom', pos: number, o: AxisStyle = {}, ticks = scale.ticks()) {
  const { color = '#777', font = '16px sans-serif', tick = 6, grid = 0, gridColor = 'rgba(0,0,0,.08)', format = (v: number) => String(v) } = o;
  g.save(); g.fillStyle = color; g.strokeStyle = color; g.font = font; g.lineWidth = 1;
  for (const v of ticks) {
    const p = scale(v);
    if (side === 'left') {
      if (grid) { g.strokeStyle = gridColor; g.beginPath(); g.moveTo(pos, p); g.lineTo(pos + grid, p); g.stroke(); g.strokeStyle = color; }
      g.beginPath(); g.moveTo(pos - tick, p); g.lineTo(pos, p); g.stroke();
      g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(format(v), pos - tick - 6, p);
    } else {
      if (grid) { g.strokeStyle = gridColor; g.beginPath(); g.moveTo(p, pos); g.lineTo(p, pos - grid); g.stroke(); g.strokeStyle = color; }
      g.beginPath(); g.moveTo(p, pos); g.lineTo(p, pos + tick); g.stroke();
      g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText(format(v), p, pos + tick + 6);
    }
  }
  g.restore();
}
