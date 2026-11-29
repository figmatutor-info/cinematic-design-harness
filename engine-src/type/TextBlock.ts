import * as THREE from 'three';
import { clamp, hexToRgb } from '../core/math';
import { ease } from '../core/easing';
import { hash1 } from '../core/random';
import { cssFont, type FontTable } from './fonts';
import type { TextRun } from '../types';

export interface TextOptions {
  x?: number;
  /** y of the first baseline when valign = 'baseline' (default) */
  y?: number;
  size?: number;
  font?: string;
  color?: string;
  align?: 'left' | 'center' | 'right';
  valign?: 'baseline' | 'top' | 'middle' | 'bottom';
  /** line height as a multiple of size */
  leading?: number;
  /** extra advance per glyph, in em */
  tracking?: number;
  maxWidth?: number;
  order?: number;
  /** atlas oversampling relative to the display scale */
  oversample?: number;
}

export interface Glyph {
  ch: string;
  /** visible glyph index */
  n: number;
  /** character index in the source string (including spaces) */
  ci: number;
  line: number;
  word: number;
  /** pen x, baseline y (block-local, virtual units) */
  x: number;
  y: number;
  adv: number;
  size: number;
  font: string;
  color: [number, number, number];
  cx: number;
  cy: number;
  lineTop: number;
  lineBottom: number;
  rect: [number, number, number, number];
  uv: [number, number, number, number];
}

/** Per-glyph modifiers written by animation functions each frame. */
export interface GlyphMod {
  dx: number; dy: number; rot: number; scale: number; sx: number; sy: number;
  skew: number; blur: number; alpha: number; clip: number;
  r: number; g: number; b: number;
}

export type GlyphFn = (g: Glyph, m: GlyphMod, block: TextBlock) => void;

export type RevealStyle = 'rise' | 'fade' | 'blur' | 'type' | 'drift' | 'scatter' | 'settle';

export interface RevealOptions {
  style?: RevealStyle;
  by?: 'glyph' | 'word' | 'line';
  stagger?: number;
  /** exit progress 0..1 */
  exit?: number;
  exitStyle?: RevealStyle;
  seed?: number;
}

const VS = /* glsl */ `precision highp float;
in vec3 position;
in vec4 aRect, aUv, aMove, aLook, aColor, aBox;
uniform mat4 projectionMatrix, modelMatrix, viewMatrix;
out vec2 vUv; out vec4 vColor; out float vBlur; out float vClip; out vec2 vPos; out vec2 vBox;
flat out vec4 vCell;
void main(){
  vec2 c = aRect.xy + aRect.zw * 0.5;
  vec2 q = position.xy * aRect.zw * aBox.zw * aMove.w;
  q.x -= q.y * aLook.z;
  float s = sin(aMove.z), k = cos(aMove.z);
  q = vec2(q.x * k - q.y * s, q.x * s + q.y * k);
  vec2 p = c + q + aMove.xy;
  vUv = aUv.xy + (position.xy + 0.5) * aUv.zw;
  vCell = vec4(aUv.xy, aUv.xy + aUv.zw);
  vColor = aColor;
  vBlur = aLook.y;
  vClip = aLook.w;
  vPos = p;
  vBox = aBox.xy;
  vColor.a *= aLook.x;
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 0.0, 1.0);
}`;

const FS = /* glsl */ `precision highp float;
in vec2 vUv; in vec4 vColor; in float vBlur; in float vClip; in vec2 vPos; in vec2 vBox;
flat in vec4 vCell;
out vec4 fragColor;
uniform sampler2D tAtlas; uniform vec2 uTexel; uniform float uAlpha, uPpu, uLinear, uGain;
float tapA(vec2 u){ return (any(lessThan(u, vCell.xy)) || any(greaterThan(u, vCell.zw))) ? 0.0 : texture(tAtlas, u).a; }
void main(){
  if (vClip > 0.5 && (vPos.y < vBox.x || vPos.y > vBox.y)) discard;
  float rad = vBlur * uPpu; // in atlas texels
  float a;
  if (rad < 0.4) a = tapA(vUv);
  else {
    a = 0.0;
    for (int i = 0; i < 24; i++) {
      float f = (float(i) + 0.5) / 24.0;
      float th = float(i) * 2.39996323;
      a += tapA(vUv + vec2(cos(th), sin(th)) * sqrt(f) * rad * uTexel);
    }
    a /= 24.0;
  }
  a *= vColor.a * uAlpha;
  vec3 c = vColor.rgb;
  if (uLinear > 0.5) c = mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)) * uGain;
  fragColor = vec4(c * a, a);
}`;

const measureCtx = document.createElement('canvas').getContext('2d')!;

export class TypeEngine {
  readonly blocks = new Set<TextBlock>();
  constructor(public fonts: FontTable, public getPpu: () => number) {}
  css(token: string, px: number) {
    const f = this.fonts[token] ?? this.fonts.default ?? { family: 'Arial', weight: 400, raw: true };
    return cssFont(f, px);
  }
  block(text: string | TextRun[], opts?: TextOptions) {
    return new TextBlock(this, text, opts);
  }
  refresh() {
    for (const b of this.blocks) b.reraster(true);
  }
}

const STRIDE = 24;

export class TextBlock {
  readonly o: Required<TextOptions>;
  readonly mesh: THREE.Mesh;
  readonly mat: THREE.RawShaderMaterial;
  text: string | TextRun[] = '';
  glyphs: Glyph[] = [];
  lines: { x: number; w: number; top: number; bottom: number; baseline: number }[] = [];
  width = 0;
  height = 0;
  words = 0;
  box = { x: 0, y: 0, w: 0, h: 0 };
  alpha = 1;
  x: number;
  y: number;
  scale = 1;
  rotation = 0;
  private canvas = document.createElement('canvas');
  private tex: THREE.CanvasTexture;
  private buf!: THREE.InstancedInterleavedBuffer;
  private cap = 0;
  private ppu = 0;
  private fn: GlyphFn | null = null;
  private mod: GlyphMod = { dx: 0, dy: 0, rot: 0, scale: 1, sx: 1, sy: 1, skew: 0, blur: 0, alpha: 1, clip: 0, r: 0, g: 0, b: 0 };

  constructor(private engine: TypeEngine, text: string | TextRun[], opts: TextOptions = {}) {
    this.o = {
      x: 0, y: 0, size: 48, font: 'default', color: '#ffffff', align: 'left', valign: 'baseline',
      leading: 1.2, tracking: 0, maxWidth: 0, order: 10, oversample: 2, ...opts,
    };
    this.x = this.o.x;
    this.y = this.o.y;
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.flipY = false;
    this.tex.generateMipmaps = false;
    this.tex.minFilter = this.tex.magFilter = THREE.LinearFilter;
    this.mat = new THREE.RawShaderMaterial({
      vertexShader: VS,
      fragmentShader: FS,
      glslVersion: THREE.GLSL3,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.OneFactor,
      blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
      uniforms: {
        tAtlas: { value: this.tex },
        uTexel: { value: new THREE.Vector2(1, 1) },
        uAlpha: { value: 1 },
        uPpu: { value: 1 },
        uLinear: { value: 0 },
        uGain: { value: 1 },
      },
    });
    const geo = new THREE.InstancedBufferGeometry();
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = this.o.order;
    // position/scale are applied here; matrixWorld must be refreshed because three computes
    // modelViewMatrix right after onBeforeRender
    this.mesh.onBeforeRender = () => { this.sync(); this.mesh.updateMatrixWorld(); };
    engine.blocks.add(this);
    this.set(text);
  }

  /** Replace the text. Relayout + reraster only when it changed. */
  set(text: string | TextRun[]) {
    const key = typeof text === 'string' ? text : JSON.stringify(text);
    const cur = typeof this.text === 'string' ? this.text : JSON.stringify(this.text);
    if (key === cur && this.glyphs.length) return this;
    this.text = text;
    this.layout();
    this.reraster(true);
    this.apply();
    return this;
  }

  /** Change layout options (font, size, colour…) and rebuild. */
  style(o: TextOptions) {
    Object.assign(this.o, o);
    if ('x' in o) this.x = o.x!;
    if ('y' in o) this.y = o.y!;
    const t = this.text;
    this.text = '';
    return this.set(t);
  }

  private layout() {
    const o = this.o;
    const runs: TextRun[] = typeof this.text === 'string' ? [{ t: this.text }] : this.text;
    type C = { ch: string; size: number; font: string; color: string; ci: number };
    const chars: C[] = [];
    let ci = 0;
    for (const r of runs) for (const ch of r.t) chars.push({ ch, size: r.size ?? o.size, font: r.font ?? o.font, color: r.color ?? o.color, ci: ci++ });

    // split hard lines
    let lines: C[][] = [[]];
    for (const c of chars) c.ch === '\n' ? lines.push([]) : lines[lines.length - 1].push(c);

    const place = (line: C[]) => {
      // pen positions from prefix widths (captures kerning), per style segment
      const xs: number[] = [];
      let pen = 0;
      let i = 0;
      while (i < line.length) {
        let j = i;
        while (j < line.length && line[j].font === line[i].font && line[j].size === line[i].size) j++;
        measureCtx.font = this.engine.css(line[i].font, line[i].size);
        let s = '';
        for (let k = i; k < j; k++) {
          xs[k] = pen + measureCtx.measureText(s).width + (k - i) * o.tracking * line[k].size;
          s += line[k].ch;
        }
        pen += measureCtx.measureText(s).width + (j - i) * o.tracking * line[i].size;
        i = j;
      }
      const w = pen - (line.length ? o.tracking * line[line.length - 1].size : 0);
      return { xs, w };
    };

    if (o.maxWidth > 0) {
      const wrapped: C[][] = [];
      for (const line of lines) {
        let cur: C[] = [];
        let word: C[] = [];
        const flush = () => {
          if (!word.length) return;
          const trial = cur.concat(word);
          if (cur.length && place(trial).w > o.maxWidth) {
            while (cur.length && cur[cur.length - 1].ch === ' ') cur.pop();
            wrapped.push(cur);
            while (word.length && word[0].ch === ' ') word.shift();
            cur = word;
          } else cur = trial;
          word = [];
        };
        for (const c of line) {
          if (c.ch === ' ') { flush(); word = [c]; flush(); } else word.push(c);
        }
        flush();
        wrapped.push(cur);
      }
      lines = wrapped;
    }

    const lineH = lines.map((l) => Math.max(o.size, ...l.map((c) => c.size)) * o.leading);
    const total = lineH.reduce((a, b) => a + b, 0);
    const first = lines[0]?.length ? Math.max(...lines[0].map((c) => c.size)) : o.size;
    // offset so that y is the first baseline / top / middle / bottom
    const asc0 = first * 0.8;
    let top = o.valign === 'baseline' ? -asc0 - (lineH[0] - first) / 2 : o.valign === 'top' ? 0 : o.valign === 'middle' ? -total / 2 : -total;

    this.glyphs = [];
    this.lines = [];
    this.width = 0;
    let n = 0, word = -1;
    lines.forEach((line, li) => {
      const { xs, w } = place(line);
      const lx = o.align === 'center' ? -w / 2 : o.align === 'right' ? -w : 0;
      const h = lineH[li];
      const size = line.length ? Math.max(...line.map((c) => c.size)) : o.size;
      const baseline = top + (h - size) / 2 + size * 0.8;
      this.lines.push({ x: lx, w, top, bottom: top + h, baseline });
      this.width = Math.max(this.width, w);
      let inWord = false;
      line.forEach((c, k) => {
        if (c.ch === ' ') { inWord = false; return; }
        if (!inWord) { word++; inWord = true; }
        measureCtx.font = this.engine.css(c.font, c.size);
        const adv = measureCtx.measureText(c.ch).width;
        this.glyphs.push({
          ch: c.ch, n: n++, ci: c.ci, line: li, word, x: lx + xs[k], y: baseline, adv, size: c.size, font: c.font,
          color: hexToRgb(c.color), cx: lx + xs[k] + adv / 2, cy: baseline - c.size * 0.35,
          lineTop: top, lineBottom: top + h, rect: [0, 0, 0, 0], uv: [0, 0, 0, 0],
        });
      });
      top += h;
    });
    this.words = word + 1;
    this.height = total;
    const bx = o.align === 'center' ? -this.width / 2 : o.align === 'right' ? -this.width : 0;
    this.box = { x: bx, y: this.lines[0]?.top ?? 0, w: this.width, h: total };

    if (this.glyphs.length > this.cap || !this.buf) {
      this.cap = Math.max(16, Math.ceil(this.glyphs.length * 1.25));
      const geo = new THREE.InstancedBufferGeometry();
      const plane = new THREE.PlaneGeometry(1, 1);
      // flip y so that position.y = -0.5 is the TOP in y-down view space
      const pos = plane.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) pos.setY(i, -pos.getY(i));
      geo.index = plane.index;
      geo.setAttribute('position', pos);
      this.buf = new THREE.InstancedInterleavedBuffer(new Float32Array(this.cap * STRIDE), STRIDE, 1);
      this.buf.setUsage(THREE.DynamicDrawUsage);
      ['aRect', 'aUv', 'aMove', 'aLook', 'aColor', 'aBox'].forEach((name, i) =>
        geo.setAttribute(name, new THREE.InterleavedBufferAttribute(this.buf, 4, i * 4)),
      );
      geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9);
      this.mesh.geometry.dispose();
      this.mesh.geometry = geo;
    }
    (this.mesh.geometry as THREE.InstancedBufferGeometry).instanceCount = this.glyphs.length;
  }

  /** Rebuild the glyph atlas at the current display resolution. */
  reraster(force = false) {
    const ppu = Math.min(6, this.engine.getPpu() * this.o.oversample);
    if (!force && Math.abs(ppu - this.ppu) < 1e-3) return;
    this.ppu = ppu;
    const pad = (g: Glyph) => g.size * 0.28 + 2;
    let area = 0;
    for (const g of this.glyphs) area += (g.adv + 2 * pad(g)) * (g.size * 1.3 + 2 * pad(g));
    const W = Math.min(8192, Math.max(64, Math.ceil(Math.sqrt(area * ppu * ppu) * 1.2 + 32)));
    let px = 1, py = 1, rowH = 0;
    const cells: [number, number, number, number][] = [];
    for (const g of this.glyphs) {
      const cw = Math.ceil((g.adv + 2 * pad(g)) * ppu), ch = Math.ceil((g.size * 1.3 + 2 * pad(g)) * ppu);
      if (px + cw + 1 > W) { px = 1; py += rowH + 1; rowH = 0; }
      cells.push([px, py, cw, ch]);
      px += cw + 1;
      rowH = Math.max(rowH, ch);
    }
    const H = Math.max(4, py + rowH + 1);
    if (this.canvas.width !== W || this.canvas.height !== H) {
      this.canvas.width = W;
      this.canvas.height = H;
      this.tex.dispose();
    }
    const ctx = this.canvas.getContext('2d')!;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#fff';
    ctx.textBaseline = 'alphabetic';
    this.glyphs.forEach((g, i) => {
      const [cx, cy, cw, chh] = cells[i];
      const p = pad(g);
      const asc = g.size * 1.0;
      ctx.font = this.engine.css(g.font, g.size * ppu);
      ctx.fillText(g.ch, cx + p * ppu, cy + (p + asc) * ppu);
      g.rect = [g.x - p, g.y - asc - p, cw / ppu, chh / ppu];
      g.uv = [cx / W, cy / H, cw / W, chh / H];
    });
    this.tex.needsUpdate = true;
    (this.mat.uniforms.uTexel.value as THREE.Vector2).set(1 / W, 1 / H);
    this.mat.uniforms.uPpu.value = ppu;
    this.apply();
  }

  private sync() {
    this.mat.uniforms.uAlpha.value = this.alpha;
    this.mesh.position.set(this.x, this.y, 0);
    this.mesh.scale.setScalar(this.scale);
    this.mesh.rotation.z = this.rotation;
  }

  /** Set a per-glyph animation function (re-applied every call / after relayout). */
  animate(fn: GlyphFn | null = this.fn) {
    this.fn = fn;
    this.apply();
    return this;
  }

  private apply() {
    if (!this.buf) return;
    const a = this.buf.array as Float32Array;
    const m = this.mod;
    for (const g of this.glyphs) {
      m.dx = m.dy = m.rot = m.skew = m.blur = m.clip = 0;
      m.scale = m.sx = m.sy = m.alpha = 1;
      m.r = g.color[0]; m.g = g.color[1]; m.b = g.color[2];
      if (this.fn) this.fn(g, m, this);
      const o = g.n * STRIDE;
      a[o] = g.rect[0]; a[o + 1] = g.rect[1]; a[o + 2] = g.rect[2]; a[o + 3] = g.rect[3];
      a[o + 4] = g.uv[0]; a[o + 5] = g.uv[1]; a[o + 6] = g.uv[2]; a[o + 7] = g.uv[3];
      a[o + 8] = m.dx; a[o + 9] = m.dy; a[o + 10] = m.rot; a[o + 11] = m.scale;
      a[o + 12] = m.alpha; a[o + 13] = m.blur; a[o + 14] = m.skew; a[o + 15] = m.clip;
      a[o + 16] = m.r; a[o + 17] = m.g; a[o + 18] = m.b; a[o + 19] = 1;
      a[o + 20] = g.lineTop - g.size * 0.1; a[o + 21] = g.lineBottom + g.size * 0.15; a[o + 22] = m.sx; a[o + 23] = m.sy;
    }
    this.buf.needsUpdate = true;
    this.mesh.visible = this.alpha > 0.001 && this.glyphs.length > 0;
  }

  /**
   * Preset reveal/exit. p: entry progress 0..1, exit: exit progress 0..1.
   * Staggered by glyph, word or line.
   */
  show(p: number, o: RevealOptions = {}) {
    this.alpha = p > 0 && (o.exit ?? 0) < 1 ? 1 : 0;
    if (!this.alpha) { this.mesh.visible = false; this.fn = null; return this; }
    return this.animate(this.revealFn(p, o));
  }

  /** The reveal as a composable GlyphFn (combine with spatial.* helpers via spatial.all). Does not touch alpha. */
  revealFn(p: number, { style = 'rise', by = 'glyph', stagger = 0.5, exit = 0, exitStyle, seed = 1 }: RevealOptions = {}): GlyphFn {
    const count = by === 'word' ? this.words : by === 'line' ? this.lines.length : this.glyphs.length;
    const xs = exitStyle ?? style;
    return (g, m) => {
      const idx = by === 'word' ? g.word : by === 'line' ? g.line : g.n;
      const off = count > 1 ? (idx / (count - 1)) * stagger : 0;
      const a = clamp((p - off) / (1 - stagger));
      const b = clamp((exit - off) / (1 - stagger));
      applyStyle(style, a, g, m, seed, false);
      if (b > 0) applyStyle(xs, b, g, m, seed, true);
    };
  }

  /** Embed in a perspective scene: returns a Group, switches to linear output. */
  in3D(unitsPerVirtual = 0.01, gain = 1) {
    this.mat.uniforms.uLinear.value = 1;
    this.mat.uniforms.uGain.value = gain;
    const g = new THREE.Group();
    g.scale.set(unitsPerVirtual, -unitsPerVirtual, unitsPerVirtual);
    g.add(this.mesh);
    return g;
  }

  dispose() {
    this.engine.blocks.delete(this);
    this.tex.dispose();
    this.mat.dispose();
    this.mesh.geometry.dispose();
  }
}

function applyStyle(style: RevealStyle, t: number, g: Glyph, m: GlyphMod, seed: number, out: boolean) {
  const e = out ? ease.inCubic(t) : ease.outQuart(t);
  const k = out ? e : 1 - e; // amount of "away"
  switch (style) {
    case 'rise':
      m.clip = 1;
      m.dy += (out ? -1 : 1) * k * g.size * 1.1;
      if (out && t >= 1) m.alpha = 0;
      if (!out && t <= 0) m.alpha = 0;
      break;
    case 'fade':
      m.alpha *= 1 - k;
      break;
    case 'blur':
      m.alpha *= ease.outQuad(1 - k);
      m.blur += k * g.size * 0.3;
      m.dx += (out ? -1 : 1) * k * g.size * 0.15;
      break;
    case 'type':
      m.alpha *= out ? (t < 1 ? 1 : 0) : t > 0 ? 1 : 0;
      break;
    case 'drift':
      m.alpha *= 1 - k;
      m.dy += k * g.size * 0.35;
      m.blur += k * g.size * 0.08;
      break;
    case 'settle': {
      const s = out ? 1 - e : ease.outBack(t, 1.6);
      m.alpha *= clamp(out ? 1 - t * 1.5 : t * 2);
      m.scale *= 0.6 + 0.4 * s;
      m.dy += (1 - s) * g.size * 0.2;
      break;
    }
    case 'scatter': {
      const a = hash1(g.n * 7 + seed * 131) * Math.PI * 2;
      const r = k * g.size * (2 + 4 * hash1(g.n * 3 + seed));
      m.dx += Math.cos(a) * r;
      m.dy += Math.sin(a) * r;
      m.rot += k * (hash1(g.n + 9) - 0.5) * 2.5;
      m.alpha *= 1 - k;
      break;
    }
  }
}
