// Papierblasen auf der Karte: Rivalen sagen etwas, in einem Ort wird getuschelt.
// Höchstens eine Blase zugleich, Rivalen gehen vor. Ohne freien Platz meldet show() false, dann kann eine Meldung daraus werden.
import { esc } from './dom.js';
import { icon } from './icons.js';

const WIDE = 224, EDGE = 8, TAIL = 11;

export class Bubbles {
  constructor() {
    this.root = document.createElement('div'); this.root.id = 'bubbles'; this.root.setAttribute('role', 'status');
    document.getElementById('flags').before(this.root); this.list = new Map();
  }

  // at() liefert den Punkt auf der Karte, up den Abstand der Spitze darüber (in Kartenpunkten), null = Sprecher ist weg
  show(kind, { name = '', text, ic = null, color = null }, at, view) {
    if (kind === 'rumor' && this.list.has('say')) return false;   // wer laut redet, geht vor
    const old = this.list.get(kind), el = document.createElement('div');
    el.className = `bubble sheet ${kind}`; if (color) el.style.setProperty('--t', color);
    el.innerHTML = `${name ? `<b>${esc(name)}</b>` : ''}<span>${ic ? icon(ic, 'ink') : ''}${esc(text)}</span><i></i>`;
    this.root.append(el);
    const b = { el, at, h: el.offsetHeight, w: el.offsetWidth, until: performance.now() + 2400 + text.length * 52 };
    if (!this.put(b, view)) { el.remove(); return false; }
    old?.el.remove(); if (kind === 'say') { this.list.get('rumor')?.el.remove(); this.list.delete('rumor'); }
    this.list.set(kind, b);
    return true;
  }

  // Legt die Blase über den Punkt, notfalls darunter. Zu nah am Rand oder unter einem Kärtchen: kein Platz.
  put(b, { cam, area, cards }) {
    const p = b.at(); if (!p) return false;
    const x = (p.x - cam.x) * cam.zoom + cam.w / 2, y = (p.y - cam.y) * cam.zoom + cam.h / 2, up = p.up * cam.zoom, w = Math.min(b.w, WIDE);
    if (x < area.x0 + 14 || x > area.x1 - 14 || y < area.y0 + 10 || y > area.y1 - 6) return false;
    const left = Math.max(area.x0 + EDGE, Math.min(area.x1 - EDGE - w, x - w / 2));
    const free = (top) => top > area.y0 + 4 && top + b.h < area.y1 - 4 && cards.every((c) => !(c?.height > 0) || left > c.right || left + w < c.left || top > c.bottom + 2 || top + b.h < c.top);
    let top = y - up - TAIL - b.h, below = false;
    if (!free(top)) { top = y + 26 * Math.min(1, cam.zoom) + TAIL; below = true; if (!free(top)) return false; }
    b.el.classList.toggle('below', below);
    b.el.style.translate = `${left.toFixed(1)}px ${top.toFixed(1)}px`;
    b.el.style.setProperty('--x', `${Math.max(16, Math.min(w - 16, x - left)).toFixed(1)}px`);
    return true;
  }

  // Je Bild: Blasen folgen ihrem Sprecher und verschwinden, wenn er aus dem Bild geht oder die Zeit um ist
  update(view) {
    if (!this.list.size) return;
    const now = performance.now();
    for (const [kind, b] of this.list) {
      if (b.out) continue;
      if (now > b.until || !this.put(b, view)) { b.out = true; b.el.classList.add('out'); setTimeout(() => { b.el.remove(); if (this.list.get(kind) === b) this.list.delete(kind); }, 220); }
    }
  }
  clear() { for (const b of this.list.values()) b.el.remove(); this.list.clear(); }
}
