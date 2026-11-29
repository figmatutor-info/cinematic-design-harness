import type { BeatState, EngineContext, SceneDef, SceneInstance } from '../types';
import type { Gfx, RT } from '../gfx/Gfx';
import { createBeatState, seekBeats, stepBeats } from '../timeline/BeatState';

/** Runtime wrapper around a SceneDef: lazy init under GPU ownership, parking, beat state. */
export class SceneHost {
  inst: SceneInstance | null = null;
  readonly s: BeatState;
  ready = false;
  parked = false;
  private initP: Promise<void> | null = null;

  constructor(readonly def: SceneDef, readonly index: number, private ctx: EngineContext, private gfx: Gfx) {
    this.s = createBeatState(def.beats);
  }

  init(): Promise<void> {
    if (this.ready) return Promise.resolve();
    if (this.initP) return this.initP;
    this.initP = (async () => {
      this.gfx.owner = this;
      let pending: void | Promise<void> = undefined;
      try {
        this.inst = this.def.create(this.ctx);
        pending = this.inst.init?.();
      } finally {
        if (!pending) this.gfx.owner = null;
      }
      if (pending) {
        // V2: keep ownership until the async init settles, so targets created after an await belong to this scene
        try { await pending; } finally { if (this.gfx.owner === this) this.gfx.owner = null; }
      }
      this.ready = true;
    })();
    return this.initP;
  }

  park(on: boolean) {
    if (!this.ready || this.parked === on) return;
    this.parked = on;
    this.gfx.park(this, on);
    if (!on) this.inst!.resize?.();
  }

  /** reset to `beat`; `complete` marks every beat up to it as finished */
  reset(beat = 0, complete = false) {
    const s = this.s;
    s.t = 0;
    s.beat = beat;
    s.enter = 1;
    s.exit = 0;
    s.dir = 1;
    for (let i = 0; i < s.n; i++) {
      const done = complete ? i <= beat : i < beat;
      s.p[i] = done ? 1 : 0;
      s.sinceArr[i] = done ? 1e3 : 0;
    }
  }

  step(dt: number) {
    stepBeats(this.s, this.def.beats, dt);
    this.inst!.update(this.s);
  }

  seek(beat: number, time: number) {
    seekBeats(this.s, this.def.beats, beat, time);
    this.inst!.update(this.s);
  }

  render(target: RT) {
    this.inst!.render(target, this.s);
  }
}
