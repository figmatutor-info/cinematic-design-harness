import { qa } from '../core/qa';
import type { Rendered } from './dsp';

export type Maker = () => Rendered | Generator<void, Rendered>;
export interface BankEntry {
  /** lower bakes first */
  prio: number;
  make: Maker;
}

/**
 * Keyed registry of sound generators with cooperative, time-sliced baking.
 * Generators yield regularly; the scheduler runs them for `budgetMs` per tick so the main
 * thread never stalls. `need()` jumps a key to the front, `sync()` bakes it immediately.
 */
export class Bank {
  /** V2: when true (?selftest, ?strict) generator failures are console errors, so tests fail */
  static strict = false;
  static errors: { key: string; message: string }[] = [];
  static report(key: string, e: unknown) {
    const message = (e as Error)?.message ?? String(e);
    Bank.errors.push({ key, message }); qa.record('audio.bankError', { key, message });
    (Bank.strict ? console.error : console.warn)('bank', key, e);
  }
  private done = new Map<string, Rendered | null>();
  private queue: string[];
  private urgent: string[] = [];
  private active: { key: string; it: Generator<void, Rendered> } | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  onReady: (key: string, r: Rendered) => void = () => {};

  constructor(readonly entries: Record<string, BankEntry>) {
    this.queue = Object.keys(entries).sort((a, b) => entries[a].prio - entries[b].prio);
  }

  get(key: string) {
    return this.done.get(key) ?? null;
  }
  has(key: string) {
    return !!this.done.get(key);
  }
  need(key: string) {
    if (!this.done.has(key) && this.entries[key] && this.active?.key !== key && !this.urgent.includes(key)) this.urgent.push(key);
  }
  stats() {
    return { baked: this.done.size, total: Object.keys(this.entries).length };
  }

  private begin(key: string) {
    try {
      const r = this.entries[key].make();
      if (r && typeof (r as Generator).next === 'function') this.active = { key, it: r as Generator<void, Rendered> };
      else this.finish(key, r as Rendered);
    } catch (e) {
      Bank.report(key, e);
      this.done.set(key, null);
    }
  }
  private finish(key: string, r: Rendered | null) {
    this.done.set(key, r);
    this.active = null;
    if (r) this.onReady(key, r);
  }
  private stepActive() {
    const a = this.active!;
    try {
      const s = a.it.next();
      if (s.done) this.finish(a.key, s.value);
    } catch (e) {
      Bank.report(a.key, e);
      this.finish(a.key, null);
    }
  }
  private nextKey(): string | null {
    while (this.urgent.length) { const k = this.urgent.shift()!; if (!this.done.has(k)) return k; }
    while (this.queue.length) { const k = this.queue.shift()!; if (!this.done.has(k)) return k; }
    return null;
  }
  /** work for up to budgetMs; returns false when everything is baked */
  work(budgetMs: number) {
    const t0 = performance.now();
    do {
      if (this.active) this.stepActive();
      else {
        const k = this.nextKey();
        if (!k) return false;
        this.begin(k);
      }
    } while (performance.now() - t0 < budgetMs);
    return true;
  }
  sync(key: string) {
    if (this.done.has(key) || !this.entries[key]) return this.get(key);
    const saved = this.active;
    this.active = null;
    this.begin(key);
    while (this.active && (this.active as { key: string }).key === key) this.stepActive();
    this.active = saved;
    return this.get(key);
  }
  /** bake everything synchronously (tests / offline render) */
  all() {
    while (this.work(1e9));
  }
  run(intervalMs = 12, budgetMs = 4) {
    if (this.timer) return;
    const tick = () => {
      this.timer = this.work(this.urgent.length ? budgetMs * 2 : budgetMs) ? setTimeout(tick, intervalMs) : null;
    };
    this.timer = setTimeout(tick, 200);
  }
}
