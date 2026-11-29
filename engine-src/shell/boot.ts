import { Deck } from '../deck/Deck';
import { attachControls, SHELL_CSS } from './controls';
import { loadFonts, type FontFile, type FontTable } from '../type/fonts';
import { AudioDirector, type AudioDesign } from '../audio/AudioDirector';
import type { SceneDef, TransitionDef } from '../types';
import { qa, motion } from '../core/qa';
import { Bank } from '../audio/Bank';
import { fontFallback } from '../type/fonts';

export interface PresentationConfig {
  scenes: SceneDef[];
  transitions: Record<string, TransitionDef>;
  fonts: FontTable;
  fontFiles: FontFile[];
  audio: AudioDesign;
  loadingText?: string;
  /** V2: families tried per glyph after each token's family (e.g. ['Pretendard'] so Hangul renders in Pretendard) */
  fontFallback?: string[];
}

declare global {
  interface Window {
    __deck?: Deck;
    __ready?: boolean;
  }
}

/** Build the page shell, load fonts, create the deck, warm it up, start. */
export async function createPresentation(cfg: PresentationConfig) {
  const qs = new URLSearchParams(location.search);
  const headless = qs.has('headless');
  // V2 flags: QA registry in tests, strict audio generator errors, reduced motion
  qa.enabled = headless || qs.has('selftest') || qs.has('strict');
  Bank.strict = qs.has('selftest') || qs.has('strict');
  motion.reduced = qs.has('reduce') || (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches && !qs.has('motion'));
  motion.scale = motion.reduced ? 0 : 1;
  if (cfg.fontFallback) for (const f of cfg.fontFallback) if (!fontFallback.includes(f)) fontFallback.push(f);
  const style = document.createElement('style');
  style.textContent = SHELL_CSS;
  document.head.append(style);
  const canvas = document.createElement('canvas');
  canvas.id = 'stage';
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', 'Presentation');
  const ui = document.createElement('div');
  ui.id = 'ui';
  document.body.append(canvas, ui);

  await loadFonts(cfg.fontFiles);
  const audio = new AudioDirector(cfg.audio, { autoBake: !headless });
  let deck: Deck;
  try {
    const size = qs.get('size')?.split('x').map(Number) as [number, number] | undefined;
    deck = new Deck({ canvas, scenes: cfg.scenes, transitions: cfg.transitions, audio, fonts: cfg.fonts, headless, fixedSize: size });
  } catch (e) {
    console.error(e);
    const err = document.createElement('div');
    err.className = 'ce-error';
    err.textContent = 'This presentation needs WebGL 2. Please open it in a current desktop browser.';
    ui.append(err);
    return null;
  }
  window.__deck = deck;
  if (qs.has('q')) deck.quality.force(+qs.get('q')!);

  if (!headless && !qs.has('quick')) {
    const load = document.createElement('div');
    load.className = 'ce-load';
    load.innerHTML = `<p>${cfg.loadingText ?? 'Loading presentation'}</p><div><i></i></div>`;
    ui.append(load);
    const bar = load.querySelector('i') as HTMLElement;
    await new Promise((r) => requestAnimationFrame(r));
    await deck.warmAll((f) => (bar.style.width = Math.round(f * 100) + '%'));
    load.remove();
  } else if (!headless) await deck.warmAll();

  const m = /^#([a-z0-9-]+?)(?:-(\d+))?$/.exec(location.hash);
  const startId = m && cfg.scenes.some((s) => s.id === m[1]) ? m[1] : cfg.scenes[0].id;
  await deck.start(startId, m && m[2] ? +m[2] - 1 : 0);
  if (!headless) attachControls(deck, audio, canvas, ui);
  window.__ready = true;
  return deck;
}
