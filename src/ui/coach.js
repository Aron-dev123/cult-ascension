// Zeigt den aktuellen Hinweis und einen Lochring um sein Ziel, auf dem Schirm oder auf der Karte.
import { $ } from './dom.js';
import { icon } from './icons.js';

export class Coach {
  constructor() { this.tip = null; this.el = null; }
  show(tip) {
    const el = $('coach'), key = tip ? tip.key + tip.text : null;
    this.tip = tip;
    if (this.key !== key) {
      this.key = key;
      el.classList.toggle('hidden', !tip);
      if (tip) el.innerHTML = `${icon('tipps', 'ink')}<button class="ctext" data-act="coach-go">${tip.text}</button><button class="cx" data-act="coach-x" aria-label="Hinweis schließen">${icon('zu', 'ink')}</button>`;
    }
    // Knopf suchen, der gerade wirklich zu sehen ist
    this.el = null;
    for (const s of tip?.sel || []) { const b = document.querySelector(s); if (b && b.offsetParent !== null && !b.closest('.hidden')) { this.el = b; break; } }
  }
  // Je Bild: Ring an das Ziel legen (nur eine Verschiebung, kostet fast nichts)
  place(cam, area) {
    const p = $('pointer');
    if (!this.tip) { if (!p.hidden) p.hidden = true; return; }
    let x, y, w, h;
    if (this.el?.isConnected) { const r = this.el.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; w = r.width + 10; h = r.height + 10; p.className = 'rect'; }
    else if (this.tip.at) { x = (this.tip.at.x - cam.x) * cam.zoom + cam.w / 2; y = (this.tip.at.y - cam.y) * cam.zoom + cam.h / 2; w = h = Math.max(74, 150 * cam.zoom); p.className = 'round'; }
    const show = x !== undefined && x > area.x0 - 60 && x < window.innerWidth + 60 && y > 0 && y < window.innerHeight;
    if (p.hidden === show) p.hidden = !show;
    if (!show) return;
    p.style.width = `${w}px`; p.style.height = `${h}px`; p.style.transform = `translate(${(x - w / 2).toFixed(1)}px,${(y - h / 2).toFixed(1)}px)`;
  }
}
