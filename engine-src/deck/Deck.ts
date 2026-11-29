import * as THREE from 'three';
import { Gfx, type RT } from '../gfx/Gfx';
import { PostFX } from '../gfx/post';
import { QualityGovernor } from '../gfx/quality';
import { View } from '../view/View';
import { Layer2D } from '../view/Layer2D';
import { TypeEngine } from '../type/TextBlock';
import type { FontTable } from '../type/fonts';
import { AudioDirector } from '../audio/AudioDirector';
import { qa, audioRandom, seeded } from '../core/qa';
import type { EngineContext, SceneDef, TransitionDef, TransitionInstance } from '../types';
import { SceneHost } from './SceneHost';
import { beatSpan } from '../timeline/BeatState';
import { clamp, damp } from '../core/math';

export interface DeckOptions {
  canvas: HTMLCanvasElement;
  scenes: SceneDef[];
  transitions: Record<string, TransitionDef>;
  audio: AudioDirector;
  fonts: FontTable;
  headless?: boolean;
  /** cap on canvas pixels (default 2560×1440) */
  maxPixels?: number;
  /** force a fixed canvas size (tests) */
  fixedSize?: [number, number];
}

interface TransState {
  from: number;
  to: number;
  name: string;
  T: TransitionInstance;
  def: TransitionDef;
  t: number;
  dur: number;
  progress: number;
  speed: number;
  reverse: boolean;
}

type DeckEvent = 'change' | 'auto' | 'pause' | 'mute' | 'quality';

export class Deck {
  readonly gfx: Gfx;
  readonly view = new View();
  readonly type: TypeEngine;
  readonly post: PostFX;
  readonly ctx: EngineContext;
  readonly hosts: SceneHost[];
  readonly quality: QualityGovernor;
  cur = -1;
  trans: TransState | null = null;
  paused = false;
  auto = false;
  time = 0;
  private black = 0;
  private blackTarget = 0;
  private A: RT;
  private B: RT;
  private OUT: RT;
  private tInst = new Map<string, TransitionInstance>();
  private listeners = new Map<DeckEvent, Array<() => void>>();
  private lastFrame = 0;
  private mouseT = { x: 0, y: 0 };
  private raf = 0;
  private fixedSize?: [number, number];

  constructor(private o: DeckOptions) {
    this.fixedSize = o.fixedSize;
    this.gfx = new Gfx(o.canvas, { preserve: !!o.headless });
    this.type = new TypeEngine(o.fonts, () => this.view.scale);
    this.resizeNow(false);
    this.post = new PostFX(this.gfx);
    const gfx = this.gfx;
    this.ctx = {
      THREE,
      gfx,
      view: this.view,
      type: this.type,
      audio: o.audio,
      mouse: { x: 0, y: 0 },
      headless: !!o.headless,
      text: (s, opts) => this.type.block(s, opts),
      layer: () => new Layer2D(gfx, this.view),
      sfx: (name, opts) => o.audio.hit(name, opts),
      snapshots: {},
      post: this.post,
      deck: this as unknown as EngineContext['deck'],
    };
    this.A = gfx.target({});
    this.B = gfx.target({});
    this.OUT = gfx.target({});
    this.hosts = o.scenes.map((d, i) => new SceneHost(d, i, this.ctx, gfx));
    this.quality = new QualityGovernor(1000 / 60, () => { this.resizeNow(); this.emit('quality'); });
    if (o.headless) this.quality.enabled = false;
  }

  on(e: DeckEvent, fn: () => void) {
    (this.listeners.get(e) ?? this.listeners.set(e, []).get(e)!).push(fn);
    return this;
  }
  private emit(e: DeckEvent) {
    for (const f of this.listeners.get(e) ?? []) f();
  }

  get current() {
    return this.hosts[this.cur];
  }

  info() {
    const h = this.hosts[this.trans ? this.trans.to : this.cur];
    return {
      scene: h?.def.id ?? '', title: h?.def.title ?? '', index: h?.index ?? 0, beat: h?.s.beat ?? 0,
      beats: h?.def.beats.length ?? 0, notes: h?.def.notes?.[h.s.beat] ?? '', paused: this.paused, auto: this.auto,
      quality: this.quality.scale, transition: this.trans ? this.trans.name : null,
    };
  }

  /* ---------------- sizing & quality ---------------- */

  resizeNow(notify = true) {
    const c = this.o.canvas;
    let cw: number, ch: number;
    if (this.fixedSize) [cw, ch] = this.fixedSize;
    else {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cw = Math.round((c.clientWidth || innerWidth) * dpr);
      ch = Math.round((c.clientHeight || innerHeight) * dpr);
      const max = this.o.maxPixels ?? 2560 * 1440;
      const k = Math.min(1, Math.sqrt(max / (cw * ch)));
      cw = Math.round(cw * k);
      ch = Math.round(ch * k);
    }
    const q = this.quality?.scale ?? 1;
    const iw = Math.max(2, Math.round(cw * q)), ih = Math.max(2, Math.round(ch * q));
    this.view.resize(iw, ih);
    this.gfx.resize(iw, ih, cw, ch);
    if (!notify) return;
    this.type.refresh();
    for (const h of this.hosts) if (h.ready && !h.parked) h.inst!.resize?.();
  }

  /* ---------------- lifecycle ---------------- */

  private transition(name: string) {
    let T = this.tInst.get(name);
    const def = this.o.transitions[name] ?? this.o.transitions.fade;
    if (!T) {
      this.gfx.owner = def;
      try { T = def.create(this.ctx); } finally { this.gfx.owner = null; }
      this.tInst.set(name, T);
    }
    this.gfx.park(def, false);
    return { T, def };
  }

  /** park everything not adjacent to the current scene */
  private schedule() {
    this.hosts.forEach((h, i) => h.park(Math.abs(i - this.cur) > 1 && !(this.trans && (i === this.trans.from || i === this.trans.to))));
    const needed = new Set([this.cur, this.cur + 1].map((i) => this.o.scenes[i]?.enterWith).filter(Boolean) as string[]);
    for (const [name] of this.tInst) {
      const def = this.o.transitions[name];
      if (def) this.gfx.park(def, !needed.has(name) && !(this.trans && this.trans.name === name));
    }
  }

  /** compile shaders / upload textures for every scene and its entry transition */
  async warmAll(progress?: (f: number) => void) {
    const scratch = this.A;
    const n = this.hosts.length;
    this.o.audio.quiet = true;
    for (let i = 0; i < n; i++) {
      const h = this.hosts[i];
      await h.init();
      h.park(false);
      for (let b = 0; b < h.s.n; b++) {
        for (const f of [0.5, 1]) {
          h.seek(b, (h.def.beats[b].delay ?? 0) + h.def.beats[b].dur * f);
          h.render(scratch);
        }
      }
      if (i > 0) {
        const prev = this.hosts[i - 1];
        const { T } = this.transition(h.def.enterWith ?? 'fade');
        prev.seek(prev.s.n - 1, 1e3);
        prev.render(this.A);
        for (const p of [0.1, 0.5, 0.9]) {
          h.seek(0, 0);
          h.s.enter = p;
          h.inst!.update(h.s);
          h.render(this.B);
          T.render({ from: this.A, to: this.B, out: this.OUT, p, fromScene: prev.inst!, toScene: h.inst!, fromState: prev.s, toState: h.s, time: 0 });
        }
      }
      h.reset(0);
      progress?.((i + 1) / n);
      await new Promise((r) => setTimeout(r, 0));
    }
    this.gfx.gl.finish();
    this.o.audio.quiet = false;
  }

  async start(id: string | number = 0, beat = 0) {
    const i = typeof id === 'number' ? id : Math.max(0, this.hosts.findIndex((h) => h.def.id === id));
    const h = this.hosts[i];
    await h.init();
    h.park(false);
    h.reset(beat, false);
    h.inst!.enter?.(h.s);
    this.cur = i;
    this.schedule();
    this.emit('change');
    if (!this.o.headless) {
      this.lastFrame = performance.now();
      const loop = (now: number) => {
        this.raf = requestAnimationFrame(loop);
        this.frame(now);
      };
      this.raf = requestAnimationFrame(loop);
    }
  }

  /* ---------------- navigation ---------------- */

  advance() {
    if (this.trans) { this.trans.speed = 3; return; }
    const h = this.current;
    if (!h) return;
    if (h.s.beat < h.s.n - 1) {
      h.s.beat++;
      h.s.dir = 1;
      this.emit('change');
    } else if (this.cur < this.hosts.length - 1) {
      void this.go(this.cur + 1);
    } else if (this.auto) {
      this.setAuto(false);
    }
  }

  back() {
    if (this.trans) { this.trans.speed = 3; return; }
    const h = this.current;
    if (!h) return;
    h.s.dir = -1;
    if (h.s.beat > 0) {
      h.s.beat--;
      this.emit('change');
    } else if (this.cur > 0) {
      void this.go(this.cur - 1, { reverse: true, beat: this.hosts[this.cur - 1].s.n - 1 });
    }
  }

  async go(i: number, { reverse = false, beat = 0, with: name }: { reverse?: boolean; beat?: number; with?: string } = {}) {
    if (i === this.cur || i < 0 || i >= this.hosts.length || this.trans) return;
    const target = this.hosts[i];
    await target.init();
    target.park(false);
    target.reset(beat, reverse);
    target.inst!.enter?.(target.s);
    const later = reverse ? this.hosts[this.cur] : target;
    const tname = name ?? later.def.enterWith ?? 'fade';
    const { T, def } = this.transition(tname);
    this.captureIndex(this.cur);
    const dur = def.duration * (reverse ? 0.6 : 1);
    this.trans = { from: this.cur, to: i, name: tname, T, def, t: 0, dur, progress: 0, speed: 1, reverse };
    T.start?.();
    this.o.audio.transition(tname, { dur, reverse });
    this.schedule();
    this.emit('change');
  }

  jump(id: string | number, beat = 0) {
    const i = typeof id === 'number' ? id : this.hosts.findIndex((h) => h.def.id === id);
    if (i < 0) return;
    this.trans = null;
    void this.hosts[i].init().then(() => {
      const h = this.hosts[i];
      h.park(false);
      h.reset(beat, false);
      h.inst!.enter?.(h.s);
      this.cur = i;
      this.schedule();
      this.emit('change');
    });
  }

  restart() {
    this.paused = false;
    this.jump(0, 0);
    this.emit('pause');
  }

  setAuto(on: boolean) {
    this.auto = on;
    if (on && this.paused) this.togglePause(false);
    this.emit('auto');
  }
  togglePause(p = !this.paused) {
    this.paused = p;
    this.emit('pause');
  }
  toggleBlack() {
    this.blackTarget = this.blackTarget ? 0 : 1;
  }
  pointer(x: number, y: number) {
    this.mouseT.x = x;
    this.mouseT.y = y;
  }

  /** capture scene `id` (by id) into ctx.snapshots — public API */
  snapshot(id: string) {
    const i = this.hosts.findIndex((h) => h.def.id === id);
    if (i < 0 || !this.hosts[i].ready) return null;
    const h = this.hosts[i], wasParked = h.parked;
    if (wasParked) h.park(false); // never capture a parked (2×2) scene
    this.captureIndex(i);
    if (wasParked) h.park(true);
    return this.ctx.snapshots[id] ?? null;
  }

  private captureIndex(i: number) {
    const h = this.hosts[i];
    if (!h?.ready) return;
    let rt = this.ctx.snapshots[h.def.id];
    if (!rt) {
      const prev = this.gfx.owner;
      this.gfx.owner = null;
      rt = this.ctx.snapshots[h.def.id] = this.gfx.target({ w: 640, h: 360, type: THREE.UnsignedByteType });
      this.gfx.owner = prev;
    }
    h.render(this.A);
    this.gfx.copy(this.A, rt);
  }

  /* ---------------- frame ---------------- */

  private finishTransition() {
    const tr = this.trans!;
    const from = this.hosts[tr.from], to = this.hosts[tr.to];
    from.s.exit = 0;
    to.s.enter = 1;
    from.inst!.exit?.(from.s);
    this.cur = tr.to;
    this.trans = null;
    this.schedule();
    this.emit('change');
  }

  update(dt: number) {
    const m = this.ctx.mouse, k = damp(4, dt);
    m.x += (this.mouseT.x - m.x) * k;
    m.y += (this.mouseT.y - m.y) * k;
    this.black += (this.blackTarget - this.black) * damp(6, dt || 1 / 60);
    const sdt = this.paused ? 0 : dt;
    this.time += sdt;
    const tr = this.trans;
    if (tr) {
      tr.t += sdt * tr.speed;
      tr.progress = clamp(tr.t / tr.dur);
      const from = this.hosts[tr.from], to = this.hosts[tr.to];
      const pv = tr.reverse ? 1 - tr.progress : tr.progress;
      const earlier = tr.reverse ? to : from, later = tr.reverse ? from : to;
      if (tr.def.linked !== false) { later.s.enter = pv; earlier.s.exit = pv; }
      from.s.q = to.s.q = this.quality.scale;
      from.step(sdt);
      to.step(sdt);
      if (tr.progress >= 1) this.finishTransition();
    } else if (this.cur >= 0) {
      const h = this.current;
      h.s.q = this.quality.scale;
      h.step(sdt);
      if (this.auto && !this.paused) {
        const b = h.def.beats[h.s.beat];
        if (h.s.sinceArr[h.s.beat] > beatSpan(b)) this.advance();
      }
    }
    const h = this.hosts[this.trans ? this.trans.to : this.cur];
    if (h) this.o.audio.update(sdt, h.def.id, h.s.beat);
  }

  render() {
    if (this.cur < 0) return;
    let out = this.A;
    const tr = this.trans;
    if (tr) {
      const from = this.hosts[tr.from], to = this.hosts[tr.to];
      const earlier = tr.reverse ? to : from, later = tr.reverse ? from : to;
      earlier.render(this.A);
      later.render(this.B);
      tr.T.render({
        from: this.A, to: this.B, out: this.OUT, p: tr.reverse ? 1 - tr.progress : tr.progress,
        fromScene: earlier.inst!, toScene: later.inst!, fromState: earlier.s, toState: later.s, time: this.time,
      });
      out = this.OUT;
    } else this.current.render(this.A);
    this.gfx.present(out, { time: this.time, black: this.black });
  }

  frame(now: number) {
    const ms = now - this.lastFrame;
    this.lastFrame = now;
    if (document.hidden) return;
    this.quality.frame(ms, !!this.trans);
    this.update(Math.min(0.05, Math.max(0, ms / 1000)));
    this.render();
  }

  /* ---------------- deterministic test API ---------------- */

  readonly test = {
    /** show scene `id` at `beat`, `time` seconds after the beat started */
    seek: async (id: string, beat: number, time: number) => {
      const i = this.hosts.findIndex((h) => h.def.id === id);
      const h = this.hosts[i];
      await h.init();
      h.park(false);
      this.trans = null;
      this.cur = i;
      h.s.enter = 1;
      h.s.exit = 0;
      h.seek(beat, time);
      this.render();
    },
    /** show the transition into scene `id` at progress p */
    trans: async (id: string, p: number, toTime?: number) => {
      const i = this.hosts.findIndex((h) => h.def.id === id);
      const from = this.hosts[i - 1], to = this.hosts[i];
      await from.init();
      await to.init();
      from.park(false);
      to.park(false);
      const last = from.s.n - 1;
      from.seek(last, beatSpan(from.def.beats[last]) + 30);
      const name = to.def.enterWith ?? 'fade';
      const { T, def } = this.transition(name);
      this.cur = i - 1;
      this.trans = { from: i - 1, to: i, name, T, def, t: p * def.duration, dur: def.duration, progress: p, speed: 1, reverse: false };
      to.s.enter = p;
      from.s.exit = p;
      to.seek(0, toTime ?? p * def.duration);
      to.s.enter = p;
      from.s.exit = p;
      to.inst!.update(to.s);
      from.inst!.update(from.s);
      this.render();
      // V2: the transition state stays until the next seek/trans, so a later render() shows the same frame
    },
    read: () => this.gfx.readCanvas(),
    size: () => [this.gfx.canvasW, this.gfx.canvasH],
    step: (dt: number, n = 1) => { for (let k = 0; k < n; k++) this.update(dt); this.render(); },
    /** V2: current playback state */
    state: () => this.info(),
    /** V2: text blocks currently attached and visible (view units; meaningful for text in 2D layers) */
    layout: () => [...this.type.blocks].filter((b) => b.mesh.parent && b.mesh.visible && b.alpha > 0.01).map((b) => ({
      text: (typeof (b as unknown as { text: unknown }).text === 'string' ? (b as unknown as { text: string }).text : '[runs]').slice(0, 60),
      x: b.x + b.box.x, y: b.y + b.box.y, w: b.box.w, h: b.box.h, alpha: b.alpha, size: b.o.size,
    })),
    /** V2: drain QA events (camera guard corrections, audio generator errors, ...) */
    qa: () => qa.drain(),
    /**
     * V2: render the soundtrack offline. A fresh AudioDirector on an OfflineAudioContext follows the deck's real
     * autoplay at `fps` (cues, beds and transitions fire exactly as in playback). Returns a 16-bit WAV as base64
     * plus peak, RMS and generator errors. The deck is left at the end state.
     */
    renderAudio: async (seconds: number, { fps = 60, sampleRate = 48000, tail = 2 } = {}) => {
      const off = new OfflineAudioContext(2, Math.ceil(sampleRate * (seconds + tail)), sampleRate);
      const dir = new AudioDirector(this.o.audio.design, { context: off, autoBake: true });
      const t0 = performance.now();
      while (dir.bank.stats().baked < dir.bank.stats().total && performance.now() - t0 < 240000) await new Promise((r) => setTimeout(r, 30));
      const live = this.o.audio, liveRandom = audioRandom.fn;
      audioRandom.fn = seeded(1); // reproducible: same jitter and pad offsets on every render
      for (const h of this.hosts) await h.init(); // as in live playback (warm-up): no lazy init during stepping
      await this.test.seek(this.hosts[0].def.id, 0, 0);
      this.jump(0, 0);
      this.o.audio = dir;
      this.setAuto(true);
      let t = 0; const st = 1 / fps;
      const sched = () => { t += st; if (t < seconds) off.suspend(t).then(() => { if (this.auto) this.update(st); sched(); off.resume(); }); };
      sched();
      const buf = await off.startRendering();
      this.o.audio = live; audioRandom.fn = liveRandom;
      const L = buf.getChannelData(0), R = buf.getChannelData(1), n = L.length;
      const ab = new ArrayBuffer(44 + n * 4), v = new DataView(ab);
      const w = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
      w(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true);
      v.setUint32(24, sampleRate, true); v.setUint32(28, sampleRate * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 4, true);
      let peak = 0, ss = 0, clipped = 0;
      for (let i = 0; i < n; i++) {
        const a = L[i], c = R[i]; const m = Math.max(Math.abs(a), Math.abs(c)); peak = Math.max(peak, m); ss += a * a + c * c; if (m >= 0.999) clipped++;
        v.setInt16(44 + i * 4, Math.max(-1, Math.min(1, a)) * 32767, true); v.setInt16(46 + i * 4, Math.max(-1, Math.min(1, c)) * 32767, true);
      }
      const u8 = new Uint8Array(ab); let s = '';
      for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, Array.from(u8.subarray(i, i + 0x8000)));
      const errs = (dir.bank as unknown as { constructor: { errors: { key: string; message: string }[] } }).constructor.errors.slice();
      return { wav: btoa(s), seconds: n / sampleRate, sampleRate, peak, rms: Math.sqrt(ss / (2 * n)), clippedSamples: clipped, baked: dir.bank.stats(), bankErrors: errs };
    },
  };
}
