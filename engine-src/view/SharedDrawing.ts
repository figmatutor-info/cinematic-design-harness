import * as THREE from 'three';
import type { Gfx } from '../gfx/Gfx';
import type { View } from './View';

/**
 * A Canvas2D drawing covering the view's full visible extents at the INTERNAL render resolution.
 * Two scenes that call `draw()` with the same function and arguments get identical pixels —
 * the basis of pixel-matched portal transitions (a flat frame becoming a surface in a 3D world).
 *
 *   const d = new SharedDrawing(gfx, view);
 *   d.draw('final', (g, view) => drawMySlide(g, view, FINAL));  // redraws only when the key changes
 *   quad.map(d.texture)          // 2D scene: full-screen quad
 *   paperMaterial.map = d.texture // 3D scene: a plane sized view.w*K × view.h*K
 */
export class SharedDrawing {
  readonly canvas = document.createElement('canvas');
  readonly texture: THREE.CanvasTexture;
  private key = '';
  constructor(private gfx: Gfx, private view: View, { mips = false } = {}) {
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.generateMipmaps = mips;
    this.texture.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
    this.texture.magFilter = THREE.LinearFilter;
    if (mips) this.texture.anisotropy = 8;
  }
  /** draw in VIEW units (1920×1080 design space, y down). `key` memoises: same key + size ⇒ no redraw. */
  draw(key: string, fn: (g: CanvasRenderingContext2D, view: View) => void) {
    const k = key + '|' + this.gfx.W + 'x' + this.gfx.H + '|' + this.view.x0.toFixed(3) + ',' + this.view.y0.toFixed(3);
    if (k === this.key) return false;
    this.key = k;
    if (this.canvas.width !== this.gfx.W || this.canvas.height !== this.gfx.H) {
      this.canvas.width = this.gfx.W;
      this.canvas.height = this.gfx.H;
      this.texture.dispose();
    }
    const g = this.canvas.getContext('2d')!;
    const s = this.canvas.width / this.view.w;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    g.setTransform(s, 0, 0, s, -this.view.x0 * s, -this.view.y0 * s);
    fn(g, this.view);
    this.texture.needsUpdate = true;
    return true;
  }
  invalidate() { this.key = ''; }
}
