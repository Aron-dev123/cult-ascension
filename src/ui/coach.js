// Zeigt den aktuellen Hinweis und einen Lochring um sein Ziel, auf dem Schirm oder auf der Karte.
// Liegt auf dem Handy eine Karte offen, macht er Platz für Meldungen und bleibt weg, wo es zu eng wird.
import { $ } from './dom.js';
import { icon } from './icons.js';
import { isWide, isFlat } from './skin.js';

export class Coach {
  constructor() {
    this.tip = null; this.el = null; this.clip = null; this.stack = null;
    // Erhebungsband und Angebot stehen länger: Um ihre Höhe wird die offene Karte niedriger (--karte-h in style.css).
    // Steht viel da, kommt nur eine Meldung zugleich (Hud.room), dann genügt der halbe Streifen
    const band = $('risebar'), offer = $('offer'), eyes = new ResizeObserver(() => {
      const b = band.offsetHeight, o = isWide() ? 0 : offer.offsetHeight, one = o || (b && band.children.length > 1 && !isWide());
      document.documentElement.style.setProperty('--fest', `${(b && b + 6) + (o && o + 6) - (one ? 66 : 0)}px`);
    });
    eyes.observe(band); eyes.observe(offer);
  }
  // busy = gerade stehen Meldungen da
  show(tip, busy = false) {
    // Knopf suchen, der gerade wirklich zu sehen ist
    this.el = null;
    for (const s of tip?.sel || []) { const b = document.querySelector(s); if (b && b.offsetParent !== null && !b.closest('.hidden')) { this.el = b; break; } }
    this.clip = this.el?.closest('.scroll') || null;
    if (tip && document.body.matches('.paneled, .deciding') && !isWide() && !isFlat()) { const room = this.gap(); if (room < 64 || (busy && (room < 130 || !this.el?.closest('#panel')))) tip = null; }
    const el = $('coach'), key = tip ? tip.key + tip.text : null;
    this.tip = tip;
    if (this.key !== key) {
      this.key = key;
      el.classList.toggle('hidden', !tip);
      if (tip) { el.innerHTML = `${icon('tipps', 'ink')}<button class="ctext" data-act="coach-go">${tip.text}</button><button class="cx" data-act="coach-x" aria-label="Hinweis schließen">${icon('zu', 'ink')}</button>`; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; }
    }
    this.stack = $('topstack').getBoundingClientRect(); this.band = $('risebar').getBoundingClientRect();   // am Schreibtisch steht das Band für sich
  }
  // Freie Höhe zwischen den Kärtchen oben und der offenen Karte
  gap() {
    const card = document.querySelector(document.body.classList.contains('deciding') ? '#decision' : '#panel'); let y = $('topstack').offsetTop;   // offset…: mitten im Aufklappen stünde die Karte sonst scheinbar tiefer
    for (const id of ['note', 'risebar', 'offer']) y += $(id).offsetHeight ? $(id).offsetHeight + 6 : 0;
    return card.offsetTop - y;
  }
  // Je Bild: Ring an das Ziel legen (nur eine Verschiebung, kostet fast nichts)
  place(cam, area) {
    const p = $('pointer');
    if (!this.tip) { if (!p.hidden) p.hidden = true; return; }
    let x, y, w, h, show = false;
    if (this.el?.isConnected) {
      const r = this.el.getBoundingClientRect(), c = this.clip?.getBoundingClientRect();
      x = r.left + r.width / 2; y = r.top + r.height / 2; w = r.width + 10; h = r.height + 10; p.className = 'rect';
      show = r.width > 0 && (!c || (r.top >= c.top - 6 && r.bottom <= c.bottom + 6));
    } else if (this.tip.at) {
      x = (this.tip.at.x - cam.x) * cam.zoom + cam.w / 2; y = (this.tip.at.y - cam.y) * cam.zoom + cam.h / 2; w = h = Math.max(74, 150 * cam.zoom); p.className = 'round';
      const s = this.stack, under = s && s.height > 0 && x > s.left - 10 && x < s.right + 10 && y < s.bottom + 14;
      show = !under && x > area.x0 && x < area.x1 && y > area.y0 && y < area.y1;
    }
    if (p.hidden === show) p.hidden = !show;
    if (!show) return;
    p.style.width = `${w}px`; p.style.height = `${h}px`; p.style.transform = `translate(${(x - w / 2).toFixed(1)}px,${(y - h / 2).toFixed(1)}px)`;
  }
}
