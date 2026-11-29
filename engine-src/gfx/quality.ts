/**
 * Adaptive render-resolution governor.
 * Keeps an exponential moving average of frame time and walks a ladder of internal
 * resolution scales: down quickly when frames are slow, up slowly after sustained headroom.
 */
export class QualityGovernor {
  readonly ladder = [1, 0.85, 0.72, 0.6, 0.5];
  level = 0;
  private ema = 16.7;
  private sinceChange = 0;
  private goodFor = 0;
  private upgrades: number[] = [0, 0, 0, 0, 0];
  enabled = true;
  constructor(private targetMs = 1000 / 60, private onChange: (scale: number) => void = () => {}) {}

  get scale() {
    return this.ladder[this.level];
  }

  /** call once per frame with the real frame time in ms; `busy` blocks upgrades (e.g. during transitions) */
  frame(ms: number, busy = false) {
    if (!this.enabled || ms <= 0 || ms > 250) return;
    this.ema = this.ema * 0.93 + ms * 0.07;
    this.sinceChange += ms;
    this.goodFor = ms < this.targetMs * 1.12 ? this.goodFor + ms : Math.max(0, this.goodFor - ms * 10);
    if (this.ema > this.targetMs * 1.3 && this.sinceChange > 1000 && this.level < this.ladder.length - 1) {
      this.level++;
      this.reset();
    } else if (!busy && this.level > 0 && this.goodFor > 5000 && this.sinceChange > 6000 && this.upgrades[this.level - 1] < 3) {
      this.upgrades[this.level - 1]++;
      this.level--;
      this.reset();
    }
  }

  force(level: number) {
    this.level = Math.max(0, Math.min(this.ladder.length - 1, level));
    this.reset();
  }

  private reset() {
    this.sinceChange = 0;
    this.goodFor = 0;
    this.ema = this.targetMs;
    this.onChange(this.scale);
  }
}
