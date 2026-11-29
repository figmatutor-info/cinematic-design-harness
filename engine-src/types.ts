/**
 * Core contracts of the cinematic presentation engine.
 *
 * Principles (see ARCHITECTURE.md §13):
 *  1. A scene never renders to the screen. It renders into a target the deck hands it.
 *  2. A scene is a pure function of its BeatState (progress[], t, enter, exit, quality),
 *     so reverse navigation, seeking and autoplay come for free.
 *  3. Every GPU resource is created under an owner; owners far from the current scene are parked.
 *  4. Transitions receive both frames AND both scene instances. Match cuts happen through
 *     declared hooks (portal.in / portal.out).
 *  5. Audio is driven by deck events and scene-emitted signals; specifics live in content.
 */
import type * as THREE from 'three';
import type { Gfx, RT } from './gfx/Gfx';
import type { View } from './view/View';
import type { TypeEngine, TextBlock, TextOptions } from './type/TextBlock';
import type { AudioDirector } from './audio/AudioDirector';
import type { Layer2D } from './view/Layer2D';
import type { PostFX } from './gfx/post';

export type Ease = (t: number) => number;

export interface BeatDef {
  /** seconds the beat's progress takes to go 0 → 1 */
  dur: number;
  /** seconds to wait after the beat is triggered before progress starts */
  delay?: number;
  /** autoplay: seconds to hold after the beat completes before advancing (default 3) */
  hold?: number;
  /** optional label for presenter UI */
  label?: string;
}

export interface BeatState {
  /** scene-local clock (seconds since the scene was entered) */
  t: number;
  /** last frame delta in seconds (0 while paused or seeking) */
  dt: number;
  /** index of the current (latest triggered) beat */
  beat: number;
  /** progress 0..1 per beat */
  p: number[];
  /** seconds since each beat was triggered */
  sinceArr: number[];
  n: number;
  /** 0..1 entering progress driven by a linked transition (1 when fully entered) */
  enter: number;
  /** 0..1 exiting progress driven by a linked transition */
  exit: number;
  /** +1 forward, -1 backward navigation */
  dir: number;
  /** adaptive quality level 0.5..1 */
  q: number;
  /** true while state was produced by seek() (no one-shots should fire) */
  seeking: boolean;
  /** local seconds into beat i (p[i] * dur) */
  at(i: number): number;
  /** eased 0..1 inside the seconds window [t0, t1] of beat i */
  win(i: number, t0: number, t1: number, ease?: Ease): number;
  since(i: number): number;
}

/** Four clip-space corners: top-left, top-right, bottom-right, bottom-left. */
export type Quad = [[number, number], [number, number], [number, number], [number, number]];

export interface PortalFrame {
  corners: Quad;
  /** opacity of the other scene's frame inside the quad */
  alpha: number;
  /** multiplicative shade on the other scene's frame */
  shade?: number;
}

export interface PortalHooks {
  /** called on the DESTINATION scene: where does the outgoing frame live in my world? */
  in?(s: BeatState): PortalFrame;
  /** called on the SOURCE scene: where does the incoming frame live in my world? */
  out?(s: BeatState): PortalFrame;
}

export interface AnchorFrame {
  x: number;
  y: number;
  /** target width in view units */
  size: number;
  angle?: number;
}

export interface SceneInstance {
  init?(): void | Promise<void>;
  enter?(s: BeatState): void;
  exit?(s: BeatState): void;
  update(s: BeatState): void;
  render(target: RT, s: BeatState): void;
  resize?(): void;
  portal?: PortalHooks;
  /** where an object-like transition (e.g. fold) should land in this scene, in view units */
  anchor?(s: BeatState): AnchorFrame;
  dispose?(): void;
}

export interface SceneDef {
  id: string;
  title: string;
  /** name of the transition used when ENTERING this scene */
  enterWith?: string;
  beats: BeatDef[];
  notes?: string[];
  create(ctx: EngineContext): SceneInstance;
}

export interface TransitionIO {
  from: RT;
  to: RT;
  out: RT;
  /** 0..1 progress, already reversed on back navigation */
  p: number;
  fromScene: SceneInstance;
  toScene: SceneInstance;
  fromState: BeatState;
  toState: BeatState;
  time: number;
}

export interface TransitionInstance {
  start?(): void;
  render(io: TransitionIO): void;
}

export interface TransitionDef {
  duration: number;
  /** linked transitions drive toState.enter / fromState.exit with their progress */
  linked?: boolean;
  create(ctx: EngineContext): TransitionInstance;
}

/** The SDK object handed to every scene and transition. */
export interface EngineContext {
  THREE: typeof THREE;
  gfx: Gfx;
  view: View;
  type: TypeEngine;
  audio: AudioDirector;
  mouse: { x: number; y: number };
  headless: boolean;
  text(str: string | TextRun[], opts?: TextOptions): TextBlock;
  layer(): Layer2D;
  sfx(name: string, opts?: { gain?: number; pitch?: number; pan?: number }): void;
  snapshots: Record<string, RT>;
  /** shared post-processing stack (bloom, tone, grade, grain…) */
  post: PostFX;
  /** navigation/state of the running deck (read-mostly) */
  deck: DeckHandle;
}

export interface DeckHandle {
  info(): { scene: string; index: number; beat: number; paused: boolean; auto: boolean; quality: number; transition: string | null };
  advance(): void;
  back(): void;
  jump(id: string | number, beat?: number): void;
  /** capture the current frame of any initialised scene into ctx.snapshots[id] */
  snapshot(id: string): RT | null;
  readonly time: number;
}

export interface TextRun {
  t: string;
  size?: number;
  font?: string;
  color?: string;
}
