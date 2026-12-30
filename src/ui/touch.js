// Lochwelle: Jede Berührung stanzt einen kleinen Ring aus Löchern ins Papier, der sich öffnet und verlischt.
// Zwei Elemente im Wechsel genügen, nichts wird je Berührung neu gebaut. Abschaltbar mit „Weniger Bewegung".
import { buzz } from './prefs.js';

const RING = Array.from({ length: 12 }, (_, k) => { const a = (k / 12) * Math.PI * 2; return `<circle cx="${(Math.cos(a) * 21).toFixed(1)}" cy="${(Math.sin(a) * 21).toFixed(1)}" r="${k % 3 ? 1.7 : 2.6}"/>`; }).join('');

export function mountTouch(prefs) {
  const pool = [0, 1].map(() => { const el = document.createElement('div'); el.className = 'welle'; el.innerHTML = `<svg viewBox="-28 -28 56 56" aria-hidden="true">${RING}</svg>`; el.hidden = true; el.addEventListener('animationend', () => { el.hidden = true; }); document.body.append(el); return el; });
  let n = 0;
  window.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    const hit = e.target.closest?.('button, summary, [data-act], label');
    if (hit && e.pointerType === 'touch') buzz(prefs, 7);
    if (prefs.ruhig) return;
    const el = pool[(n = (n + 1) % 2)];
    el.hidden = true; void el.offsetWidth;   // Bewegung von vorn beginnen
    el.style.left = `${e.clientX}px`; el.style.top = `${e.clientY}px`; el.classList.toggle('knopf', !!hit); el.hidden = false;
  }, { capture: true, passive: true });
}
