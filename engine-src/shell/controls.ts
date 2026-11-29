import type { Deck } from '../deck/Deck';
import type { AudioDirector } from '../audio/AudioDirector';

const KEYS: [string, string][] = [
  ['Next', '→  Space  click'],
  ['Back', '←'],
  ['Play by itself', 'A'],
  ['Pause / resume', 'P  K'],
  ['Restart', 'R'],
  ['Full screen', 'F'],
  ['Sound on / off', 'M'],
  ['Black screen', 'B'],
  ['This help', 'H  ?'],
];

/** DOM presenter layer over the canvas. */
export function attachControls(deck: Deck, audio: AudioDirector, canvas: HTMLCanvasElement, ui: HTMLElement) {
  const el = (cls: string, html = '') => {
    const d = document.createElement('div');
    d.className = cls;
    d.innerHTML = html;
    return d;
  };
  const toast = (msg: string) => {
    const t = el('ce-toast', msg);
    ui.append(t);
    requestAnimationFrame(() => t.classList.add('on'));
    setTimeout(() => t.classList.remove('on'), 1300);
    setTimeout(() => t.remove(), 1800);
  };
  let help: HTMLElement | null = null;
  const toggleHelp = () => {
    if (help) { help.remove(); help = null; return; }
    help = el('ce-help', KEYS.map(([a, b]) => `<b>${a}</b><span>${b}</span>`).join(''));
    ui.append(help);
  };
  const pauseBadge = el('ce-badge', 'Paused');
  ui.append(pauseBadge);
  deck.on('pause', () => pauseBadge.classList.toggle('on', deck.paused));

  const onKey = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    audio.unlock();
    const k = e.key;
    if (['ArrowRight', 'ArrowDown', ' ', 'PageDown', 'Enter'].includes(k)) { e.preventDefault(); if (!e.repeat) deck.advance(); }
    else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) { e.preventDefault(); if (!e.repeat) deck.back(); }
    else if (k === 'a' || k === 'A') { deck.setAuto(!deck.auto); toast(deck.auto ? 'Playing by itself' : 'Manual'); }
    else if (k === 'p' || k === 'P' || k === 'k' || k === 'K') { deck.togglePause(); toast(deck.paused ? 'Paused' : 'Playing'); }
    else if (k === 'r' || k === 'R' || k === 'Home') { deck.restart(); toast('From the top'); }
    else if (k === 'End') deck.jump(deck.hosts.length - 1);
    else if (k === 'f' || k === 'F') {
      if (document.fullscreenElement) void document.exitFullscreen();
      else void document.documentElement.requestFullscreen?.().catch(() => toast('Full screen not available'));
    } else if (k === 'm' || k === 'M') { audio.mute(); toast(audio.muted ? 'Sound off' : 'Sound on'); }
    else if (k === 'b' || k === 'B' || k === '.') deck.toggleBlack();
    else if (k === 'h' || k === 'H' || k === '?') toggleHelp();
    else if (k === 'Escape' && help) toggleHelp();
  };
  addEventListener('keydown', onKey);

  let downX = 0, downY = 0, downT = 0;
  canvas.addEventListener('pointerdown', (e) => {
    audio.unlock();
    downX = e.clientX; downY = e.clientY; downT = performance.now();
  });
  canvas.addEventListener('pointerup', (e) => {
    const dx = e.clientX - downX, dy = e.clientY - downY;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { dx < 0 ? deck.advance() : deck.back(); return; }
    if (Math.abs(dx) < 10 && Math.abs(dy) < 10 && performance.now() - downT < 600 && e.button === 0) deck.advance();
  });
  canvas.addEventListener('contextmenu', (e) => { e.preventDefault(); deck.back(); });
  addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    deck.pointer(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    document.body.classList.remove('ce-idle');
    clearTimeout(idle);
    idle = setTimeout(() => document.body.classList.add('ce-idle'), 2200);
  });
  let idle = setTimeout(() => document.body.classList.add('ce-idle'), 2200);
  addEventListener('resize', () => deck.resizeNow());

  // deep link: #scene-beat
  const sync = () => {
    const i = deck.info();
    try { history.replaceState(null, '', `#${i.scene}${i.beat ? '-' + (i.beat + 1) : ''}`); } catch { /* file:// */ }
  };
  deck.on('change', sync);
  return { toast, toggleHelp };
}

export const SHELL_CSS = `
html,body{margin:0;height:100%;background:#000;overflow:hidden}
#stage{position:fixed;inset:0;width:100%;height:100%;display:block;outline:none;touch-action:none}
#ui{position:fixed;inset:0;pointer-events:none;font:15px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif;color:#eef0f4}
#ui>*{pointer-events:auto}
body.ce-idle{cursor:none}
.ce-toast{position:absolute;left:50%;bottom:36px;transform:translateX(-50%);background:rgba(14,16,22,.88);padding:8px 16px;border-radius:6px;opacity:0;transition:opacity .35s}
.ce-toast.on{opacity:1}
.ce-badge{position:absolute;top:20px;right:24px;background:rgba(14,16,22,.8);padding:4px 10px;border-radius:4px;font-size:13px;letter-spacing:.06em;text-transform:uppercase;opacity:0;transition:opacity .3s}
.ce-badge.on{opacity:1}
.ce-help{position:absolute;right:24px;bottom:24px;background:rgba(14,16,22,.92);padding:18px 22px;border-radius:8px;display:grid;grid-template-columns:auto auto;gap:5px 22px;max-width:calc(100vw - 48px)}
.ce-help b{font-weight:600}.ce-help span{color:#a8afbd;font-variant-numeric:tabular-nums}
.ce-load{position:absolute;inset:0;display:grid;place-content:center;gap:14px;background:#fff;color:#444;font:17px Arial,Helvetica,sans-serif}
.ce-load p{margin:0;text-align:center}
.ce-load div{width:min(320px,70vw);height:12px;border:1px solid #a0a0a0;background:#eee}
.ce-load i{display:block;height:100%;width:0;background:#4472c4}
.ce-start{margin-top:6px;justify-self:center;font:15px Arial,Helvetica,sans-serif;color:#666}
.ce-error{position:absolute;inset:0;display:grid;place-content:center;background:#111;color:#ddd;padding:24px;text-align:center}
`;
