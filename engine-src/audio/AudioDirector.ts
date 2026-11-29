import { audioRandom } from '../core/qa';
import { Bank, type BankEntry } from './Bank';
import { Mixer, PadVoice, type PlayOptions } from './Mixer';

/** Shared audio services handed to beds and transition sounds. */
export interface AudioKit {
  mixer: Mixer;
  bank: Bank;
  now(): number;
  pad(key: string, o?: ConstructorParameters<typeof PadVoice>[3]): PadVoice;
  play(key: string, when?: number, o?: PlayOptions): void;
}

/** Music/ambience for one scene. Content subclasses this. */
export abstract class Bed {
  protected voices: PadVoice[] = [];
  beat = -1;
  constructor(protected kit: AudioKit) {}
  protected pad(key: string, o?: ConstructorParameters<typeof PadVoice>[3]) {
    const v = this.kit.pad(key, o);
    this.voices.push(v);
    return v;
  }
  /** called when the scene's beat changes (fwd=false on back navigation or seek) */
  onBeat(_beat: number, _fwd: boolean) {}
  /** called every frame with scene-local time and beat */
  step(_t: number) {}
  /** a one-shot just played in this scene */
  onHit(_name: string) {}
  /** continuous scene parameter */
  onParam(_name: string, _v: number) {}
  stop(release = 1.5) {
    for (const v of this.voices) v.kill(release);
  }
}

export type BedFactory = (kit: AudioKit) => Bed;
export type TransitionSound = (kit: AudioKit, info: { dur: number; reverse: boolean }) => void;

export interface HitDef {
  /** bank keys of round-robin variants */
  variants: string[];
  gain?: number;
  bus?: string;
  send?: number;
  /** random pitch jitter (fraction) */
  jitter?: number;
  /** minimum seconds between two hits of this name */
  gap?: number;
}

export interface AudioDesign {
  bank: Record<string, BankEntry>;
  hits: Record<string, HitDef>;
  beds: Record<string, BedFactory>;
  transitions: Record<string, TransitionSound>;
  reverbKey?: string;
  /** optional per-scene filter of which hits may sound (content policy, not engine) */
  allowHit?: (scene: string, beat: number, name: string) => boolean;
}

/**
 * Scene- and transition-agnostic audio manager. All specifics come from the AudioDesign.
 * Without an AudioContext (headless) every call is a safe no-op.
 */
export class AudioDirector {
  private ctx: BaseAudioContext | null = null;
  private mixer: Mixer | null = null;
  readonly bank: Bank;
  private kit: AudioKit | null = null;
  private bed: Bed | null = null;
  private scene = '';
  private beat = -1;
  private sceneT = 0;
  private last = new Map<string, number>();
  private rr = new Map<string, number>();
  muted = false;
  quiet = false;

  constructor(readonly design: AudioDesign, { context = null as BaseAudioContext | null, autoBake = true } = {}) {
    this.bank = new Bank(design.bank);
    if (context) this.attach(context);
    if (autoBake && typeof AudioBuffer !== 'undefined') this.bank.run();
  }

  get context() {
    return this.ctx;
  }

  private attach(ctx: BaseAudioContext) {
    this.ctx = ctx;
    this.mixer = new Mixer(ctx);
    const mixer = this.mixer;
    this.kit = {
      mixer,
      bank: this.bank,
      now: () => ctx.currentTime,
      pad: (key, o) => new PadVoice(mixer, this.bank, key, o),
      play: (key, when = ctx.currentTime, o = {}) => {
        const r = this.bank.get(key);
        if (!r) { this.bank.need(key); return; }
        mixer.play(r, when, o);
      },
    };
    const rk = this.design.reverbKey;
    if (rk) {
      const r = this.bank.get(rk);
      const attach = (v: import('./dsp').Rendered) => { try { mixer.attachReverb(v); } catch (e) { console.warn('reverb unavailable', e); } };
      if (r) attach(r);
      else {
        this.bank.need(rk);
        const prev = this.bank.onReady;
        this.bank.onReady = (k, v) => { prev(k, v); if (k === rk) attach(v); };
      }
    }
    if (this.muted) mixer.master.gain.value = 0;
  }

  /** must be called from a user gesture */
  unlock() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) this.attach(new AC({ latencyHint: 'interactive' }));
    }
    const c = this.ctx as AudioContext | null;
    if (c && 'resume' in c && c.state === 'suspended') c.resume().catch(() => {});
  }

  private live() {
    const c = this.ctx as AudioContext | null;
    return !!c && (!('state' in c) || c.state === 'running' || c instanceof OfflineAudioContext);
  }

  mute(m = !this.muted) {
    this.muted = m;
    if (this.mixer && this.ctx) this.mixer.master.gain.setTargetAtTime(m ? 0 : 1, this.ctx.currentTime, 0.05);
  }

  hit(name: string, { gain = 1, pitch = 1, pan = 0 } = {}) {
    if (this.quiet || !this.live() || !this.kit) return;
    const d = this.design.hits[name];
    if (!d) return;
    if (this.design.allowHit && !this.design.allowHit(this.scene, this.beat, name)) return;
    const now = this.ctx!.currentTime;
    if (now - (this.last.get(name) ?? -9) < (d.gap ?? 0.02)) return;
    this.last.set(name, now);
    const i = ((this.rr.get(name) ?? -1) + 1) % d.variants.length;
    this.rr.set(name, i);
    const jit = d.jitter ? 1 + (audioRandom.fn() * 2 - 1) * d.jitter : 1;
    this.kit.play(d.variants[i], now, { gain: (d.gain ?? 1) * gain, rate: pitch * jit, pan, bus: d.bus ?? 'fx', send: d.send ?? 0.15 });
    this.bed?.onHit(name);
  }

  param(name: string, v: number) {
    if (this.quiet) return;
    this.bed?.onParam(name, v);
  }

  transition(name: string, info: { dur: number; reverse: boolean }) {
    if (this.quiet || !this.live() || !this.kit) return;
    this.design.transitions[name]?.(this.kit, info);
  }

  /** per frame: keeps the bed in sync with the deck */
  update(dt: number, scene: string, beat: number) {
    if (!this.live() || !this.kit) return;
    if (scene !== this.scene) {
      this.bed?.stop(scene ? 2.5 : 0.5);
      this.scene = scene;
      this.sceneT = 0;
      this.beat = -1;
      const f = this.design.beds[scene];
      this.bed = f ? f(this.kit) : null;
    }
    this.sceneT += dt;
    if (beat !== this.beat) {
      const fwd = beat > this.beat;
      this.beat = beat;
      this.bed?.onBeat(beat, fwd);
    }
    this.bed?.step(this.sceneT);
  }
}
