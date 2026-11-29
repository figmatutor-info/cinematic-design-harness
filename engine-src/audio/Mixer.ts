import { audioRandom } from '../core/qa';
import type { Bank } from './Bank';
import { resampleTo, type Rendered } from './dsp';

export interface PlayOptions {
  gain?: number;
  rate?: number;
  pan?: number;
  bus?: string;
  /** 0..1 amount sent to the reverb */
  send?: number;
  lowpass?: number;
  highpass?: number;
  attack?: number;
  /** stop after this many seconds (with `release` fade) */
  dur?: number;
  release?: number;
  loop?: boolean;
  offset?: number;
}

/**
 * Web Audio graph: named buses → sum → compressor → soft clipper → master.
 * A convolution reverb send (procedural IR) is attached once its IR has baked.
 */
export class Mixer {
  readonly master: GainNode;
  readonly sum: GainNode;
  readonly reverbIn: GainNode;
  readonly buses = new Map<string, GainNode>();
  private bufCache = new WeakMap<Rendered, AudioBuffer>();
  private reverbReady = false;

  constructor(readonly ctx: BaseAudioContext, busNames: string[] = ['bed', 'fx', 'ui', 'transition']) {
    this.sum = ctx.createGain();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 8;
    comp.ratio.value = 4;
    comp.attack.value = 0.005;
    comp.release.value = 0.25;
    const makeup = ctx.createGain();
    makeup.gain.value = 0.7;
    const clip = ctx.createWaveShaper();
    const curve = new Float32Array(2049);
    for (let i = 0; i < curve.length; i++) {
      const x = (i / 2048) * 2 - 1;
      curve[i] = Math.tanh(1.4 * x) / Math.tanh(1.4);
    }
    clip.curve = curve;
    clip.oversample = '2x';
    this.master = ctx.createGain();
    this.sum.connect(comp).connect(makeup).connect(clip).connect(this.master).connect(ctx.destination);
    this.reverbIn = ctx.createGain();
    for (const n of busNames) {
      const g = ctx.createGain();
      g.connect(this.sum);
      this.buses.set(n, g);
    }
  }

  toBuffer(r: Rendered): AudioBuffer {
    let b = this.bufCache.get(r);
    if (b) return b;
    b = this.ctx.createBuffer(r.ch.length, r.ch[0].length, r.sr);
    r.ch.forEach((c, i) => b!.copyToChannel(c as Float32Array<ArrayBuffer>, i));
    this.bufCache.set(r, b);
    return b;
  }

  attachReverb(ir: Rendered, wet = 0.5) {
    if (this.reverbReady) return;
    const conv = this.ctx.createConvolver();
    conv.normalize = true;
    // the impulse response must match the context's sample rate (44.1 kHz on many devices)
    conv.buffer = this.toBuffer(resampleTo(ir, this.ctx.sampleRate));
    const g = this.ctx.createGain();
    g.gain.value = wet;
    this.reverbIn.connect(conv).connect(g).connect(this.sum);
    this.reverbReady = true;
  }

  bus(name = 'fx') {
    return this.buses.get(name) ?? this.buses.values().next().value!;
  }

  play(r: Rendered | null, when: number, o: PlayOptions = {}) {
    if (!r) return null;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.toBuffer(r);
    src.playbackRate.value = o.rate ?? 1;
    src.loop = !!o.loop;
    let node: AudioNode = src;
    if (o.lowpass) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lowpass; node.connect(f); node = f; }
    if (o.highpass) { const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = o.highpass; node.connect(f); node = f; }
    const g = ctx.createGain();
    const gain = o.gain ?? 1;
    when = Math.max(when, ctx.currentTime);
    if (o.attack) { g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(gain, when + o.attack); } else g.gain.value = gain;
    node.connect(g);
    node = g;
    if (o.pan) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan)); node.connect(p); node = p; }
    node.connect(this.bus(o.bus));
    if (o.send) { const s = ctx.createGain(); s.gain.value = o.send; node.connect(s); s.connect(this.reverbIn); }
    src.start(when, o.offset ?? 0);
    if (o.dur) {
      const rel = o.release ?? 0.05;
      g.gain.setValueAtTime(gain, when + Math.max(0, o.dur - rel));
      g.gain.linearRampToValueAtTime(0, when + o.dur);
      src.stop(when + o.dur + 0.02);
    }
    src.onended = () => { try { src.disconnect(); g.disconnect(); } catch { /* already gone */ } };
    return { src, gain: g.gain };
  }
}

/** Long-lived looping voice with filter + gain automation (beds, ambiences). */
export class PadVoice {
  private src: AudioBufferSourceNode | null = null;
  private filter: BiquadFilterNode;
  private amp: GainNode;
  private send: GainNode;
  dead = false;
  constructor(
    private mixer: Mixer,
    private bank: Bank,
    readonly key: string,
    { bus = 'bed', lowpass = 4000, send = 0.3, rate = 1, pan = 0 } = {},
  ) {
    const ctx = mixer.ctx;
    this.filter = ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.value = lowpass;
    this.amp = ctx.createGain();
    this.amp.gain.value = 0;
    this.send = ctx.createGain();
    this.send.gain.value = send;
    let out: AudioNode = this.amp;
    if (pan) { const p = ctx.createStereoPanner(); p.pan.value = pan; this.amp.connect(p); out = p; }
    this.filter.connect(this.amp);
    out.connect(mixer.bus(bus));
    out.connect(this.send);
    this.send.connect(mixer.reverbIn);
    this.rate = rate;
    this.tryStart();
  }
  private rate = 1;
  private tryStart() {
    if (this.src || this.dead) return;
    const r = this.bank.get(this.key);
    if (!r) { this.bank.need(this.key); return; }
    const s = this.mixer.ctx.createBufferSource();
    s.buffer = this.mixer.toBuffer(r);
    s.loop = true;
    s.playbackRate.value = this.rate;
    s.connect(this.filter);
    s.start(this.mixer.ctx.currentTime, audioRandom.fn() * s.buffer.duration);
    this.src = s;
  }
  /** approach a gain level with time constant tau (seconds) */
  level(g: number, tau = 0.5) {
    this.tryStart();
    const p = this.amp.gain, t = this.mixer.ctx.currentTime;
    p.cancelScheduledValues(t);
    p.setTargetAtTime(g, t, Math.max(0.005, tau));
    return this;
  }
  cutoff(hz: number, tau = 0.4) {
    this.filter.frequency.setTargetAtTime(hz, this.mixer.ctx.currentTime, tau);
    return this;
  }
  pitch(rate: number, tau = 0.3) {
    this.rate = rate;
    this.src?.playbackRate.setTargetAtTime(rate, this.mixer.ctx.currentTime, tau);
    return this;
  }
  kill(release = 1) {
    if (this.dead) return;
    this.dead = true;
    const t = this.mixer.ctx.currentTime;
    this.amp.gain.cancelScheduledValues(t);
    this.amp.gain.setTargetAtTime(0, t, release / 4);
    const s = this.src;
    setTimeout(() => { try { s?.stop(); s?.disconnect(); this.amp.disconnect(); this.send.disconnect(); } catch { /* ignore */ } }, release * 1500 + 100);
  }
}
