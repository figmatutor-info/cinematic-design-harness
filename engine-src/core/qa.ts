/**
 * QA registry (V2). Engine components report findings here (camera guard hits, bank errors, ...);
 * the test API drains it. Inert unless enabled (headless, ?selftest, ?strict).
 */
export interface QaEvent { type: string; t: number; data?: unknown }
const events: QaEvent[] = [];
export const qa = {
  enabled: false,
  record(type: string, data?: unknown) {
    if (!qa.enabled || events.length >= 5000) return;
    events.push({ type, t: typeof performance !== 'undefined' ? performance.now() : 0, data });
  },
  drain(): QaEvent[] { return events.splice(0, events.length); },
};

/** V2: random source for audio variation (hit pitch jitter, pad loop offsets). Live playback uses Math.random (V1);
 *  deck.test.renderAudio swaps in a seeded generator so offline renders are reproducible. */
export const audioRandom = { fn: Math.random as () => number };
export function seeded(seed = 1) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

/** Motion preferences (V2). `scale` multiplies procedural camera motion; 0 under reduced motion. */
export const motion = { reduced: false, scale: 1 };
