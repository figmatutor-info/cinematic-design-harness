import { QuadCompositor, type PortalDraw } from '../gfx/homography';
import { smooth, invLerp } from '../core/math';
import type { Quad, TransitionDef } from '../types';

export const fade: TransitionDef = {
  duration: 0.8,
  linked: false,
  create(ctx) {
    const pass = ctx.gfx.pass(
      'uniform sampler2D tA, tB; uniform float p; void main(){ fragColor = mix(texture(tA, vUv), texture(tB, vUv), p); }',
      { tA: null, tB: null, p: 0 },
    );
    return {
      render({ from, to, out, p }) {
        pass.uniforms.tA.value = from.texture;
        pass.uniforms.tB.value = to.texture;
        pass.uniforms.p.value = smooth(p);
        pass.render(out);
      },
    };
  },
};

const FULL: Quad = [[-1, 1], [1, 1], [1, -1], [-1, -1]];

/** generic fallback when a scene does not declare a portal hook: the frame recedes and tilts */
function recede(k: number, aspect: number): Quad {
  const s = 1 - 0.62 * k;
  const tilt = 0.18 * k;
  return FULL.map(([x, y]) => {
    const z = 1 + tilt * x;
    return [(x * s) / z + 0.25 * k, (y * s) / z + 0.15 * k * k] as [number, number];
  }) as Quad;
  void aspect;
}

/**
 * portal-in: the INCOMING scene fills the screen; the OUTGOING frame is projected onto
 * four corners supplied by the incoming scene's `portal.in(state)` hook.
 * This is how a flat frame becomes a surface inside a 3D world without a cut.
 */
export const portalIn = (duration = 4): TransitionDef => ({
  duration,
  linked: true,
  create(ctx) {
    const comp = new QuadCompositor(ctx.gfx);
    return {
      render({ from, to, out, p, toScene, toState }) {
        if (p <= 0) return ctx.gfx.copy(from, out);
        if (p >= 1) return ctx.gfx.copy(to, out);
        const hook = toScene.portal?.in;
        let frame: PortalDraw | null;
        if (hook) frame = hook.call(toScene.portal, toState);
        else {
          const k = smooth(invLerp(0, 0.95, p));
          frame = { corners: recede(k, ctx.gfx.aspect), alpha: 1 - smooth(invLerp(0.6, 0.95, p)) };
        }
        comp.draw(to, from, frame, out);
      },
    };
  },
});

/** portal-out: the incoming frame is projected into the outgoing scene's world. */
export const portalOut = (duration = 3): TransitionDef => ({
  duration,
  linked: true,
  create(ctx) {
    const comp = new QuadCompositor(ctx.gfx);
    return {
      render({ from, to, out, p, fromScene, fromState }) {
        if (p <= 0) return ctx.gfx.copy(from, out);
        if (p >= 1) return ctx.gfx.copy(to, out);
        const hook = fromScene.portal?.out;
        const frame: PortalDraw = hook
          ? hook.call(fromScene.portal, fromState)
          : { corners: recede(1 - smooth(p), ctx.gfx.aspect), alpha: smooth(invLerp(0, 0.4, p)) };
        comp.draw(from, to, frame, out);
      },
    };
  },
});
