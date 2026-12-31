// Papierblasen auf der Karte: Rivalen sagen etwas, in einem Ort wird getuschelt.
// Höchstens eine Blase zugleich, Rivalen gehen vor. Ohne freien Platz meldet show() false, dann kann eine Meldung daraus werden.
// Eine Blase weicht Schildern und deiner Figur aus: zur Seite, höher oder unter den Sprecher. Sie wechselt träge und gleitet, damit nichts zittert.
import { esc } from './dom.js';
import { icon } from './icons.js';

const WIDE = 224, EDGE = 8, TAIL = 11, LIFT = 90, STAY = 600;
const share = (l, t, w, h, r) => Math.max(0, Math.min(l + w, r[2]) - Math.max(l, r[0])) * Math.max(0, Math.min(t + h, r[3]) - Math.max(t, r[1])) / ((r[2] - r[0]) * (r[3] - r[1]));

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
    const b = { el, at, h: el.offsetHeight, w: Math.min(el.offsetWidth, WIDE), spot: -1, dx: 0, dy: 0, since: 0, last: 0, until: performance.now() + 2400 + text.length * 52 };
    if (!this.put(b, view)) { el.remove(); return false; }
    old?.el.remove(); if (kind === 'say') { this.list.get('rumor')?.el.remove(); this.list.delete('rumor'); }
    this.list.set(kind, b);
    return true;
  }

  // Legt die Blase an den Punkt. false = Sprecher zu nah am Rand oder nirgends Platz neben Kärtchen und Rand
  put(b, { cam, area, cards, labels }) {
    const p = b.at(); if (!p) return false;
    const { w, h } = b, z = cam.zoom, ox = cam.w / 2 - cam.x * z, oy = cam.h / 2 - cam.y * z, x = p.x * z + ox, y = p.y * z + oy, now = performance.now();
    if (x < area.x0 + 14 || x > area.x1 - 14 || y < area.y0 + 10 || y > area.y1 - 6) return false;
    const on = (r) => [r[0] + ox, r[1] + oy, r[2] + ox, r[3] + oy], me = labels.people.find((o) => o.c.isPlayer), keep = labels.signs.map(on); if (me) keep.push(on(me.box));
    const leftOf = (dx) => Math.max(area.x0 + EDGE, Math.min(area.x1 - EDGE - w, x + dx - w / 2));
    const free = (l, t) => t > area.y0 + 4 && t + h < area.y1 - 4 && cards.every((c) => !(c?.height > 0) || l > c.right || l + w < c.left || t > c.bottom + 2 || t + h < c.top);
    // Zwölf Lagen: über oder unter dem Sprecher, mittig oder seitlich, dicht dran oder so weit weg, dass die Schilder frei bleiben
    const side = w / 2 - 24, spots = [];
    for (const far of [0, 1]) for (const under of [0, 1]) for (const dx of [0, side, -side]) {
      const l = leftOf(dx), base = under ? 26 * Math.min(1, z) + TAIL : -p.up * z - TAIL - h; let dy = base;
      if (far) for (let i = 0; i < 4; i++) for (const r of keep) if (share(l - 2, y + dy - 2, w + 4, h + 4, r) > 0) dy = under ? r[3] + 3 - y : r[1] - 3 - h - y;
      const away = Math.abs(dy - base), t = y + dy;
      spots.push({ dx, dy, under, cost: away > LIFT || !free(l, t) ? Infinity : keep.reduce((c, r) => c + share(l, t, w, h, r), 0) + away * 0.003 + (dx ? 0.06 : 0) + under * 0.09 });
    }
    let best = 0; spots.forEach((s, i) => { if (s.cost < spots[best].cost) best = i; });
    if (spots[best].cost === Infinity) return false;
    const fresh = b.spot < 0;
    if (fresh || spots[b.spot].cost === Infinity || (spots[b.spot].cost - spots[best].cost > 0.12 && now - b.since > STAY)) { b.spot = best; b.since = now; }
    const s = spots[b.spot], k = fresh ? 1 : Math.min(1, (now - b.last) * 0.011), left = leftOf((b.dx += (s.dx - b.dx) * k)); b.dy += (s.dy - b.dy) * k; b.last = now;
    b.el.classList.toggle('below', !!s.under);
    b.el.style.translate = `${left.toFixed(1)}px ${(y + b.dy).toFixed(1)}px`;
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
