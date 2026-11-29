import * as THREE from 'three';

/**
 * Virtual 1920×1080 design space, y down. The whole design area is always visible ("contain");
 * on other aspect ratios the visible area extends beyond it (x0..x1, y0..y1).
 * Scenes that must line up pixel-for-pixel (shared drawings) use these extents.
 */
export class View {
  readonly W = 1920;
  readonly H = 1080;
  x0 = 0; y0 = 0; x1 = 1920; y1 = 1080; w = 1920; h = 1080;
  /** device pixels per virtual unit (internal render resolution) */
  scale = 1;
  readonly cam = new THREE.OrthographicCamera(0, 1920, 0, 1080, -100, 100);

  resize(pxW: number, pxH: number) {
    const s = Math.min(pxW / this.W, pxH / this.H);
    this.scale = s;
    this.w = pxW / s;
    this.h = pxH / s;
    this.x0 = (this.W - this.w) / 2;
    this.y0 = (this.H - this.h) / 2;
    this.x1 = this.x0 + this.w;
    this.y1 = this.y0 + this.h;
    const c = this.cam;
    c.left = this.x0; c.right = this.x1; c.top = this.y0; c.bottom = this.y1;
    c.updateProjectionMatrix();
  }

  /** virtual → clip */
  toClip(x: number, y: number): [number, number] {
    return [((x - this.x0) / this.w) * 2 - 1, 1 - ((y - this.y0) / this.h) * 2];
  }

  /** clip → virtual */
  fromClip(cx: number, cy: number): [number, number] {
    return [this.x0 + (cx * 0.5 + 0.5) * this.w, this.y0 + (0.5 - cy * 0.5) * this.h];
  }
}
