// Papierfahnen am Bildrand zeigen auf Wichtiges außerhalb des Bildes. Antippen führt hin.
import { throneOf } from '../core/info.js';
import { $ } from './dom.js';
import { icon } from './icons.js';

// Alles, was gerade Aufmerksamkeit braucht: { key, ic, x, y, left (Sekunden), cls, label }
function wanted(state) {
  const t = state.time, out = [], add = (key, ic, o, left, cls, label) => out.push({ key, ic, x: o.x, y: o.y, left, cls, label });
  for (const c of state.cults) { if (!c.rise) continue; const b = throneOf(state, c.id); if (b) add(`r${c.id}`, 'thron', b, null, c.isPlayer ? 'gold' : 'bad', c.isPlayer ? 'Dein Thron' : `Thron von ${c.leaderName}`); }
  for (const s of state.settlements) {
    if (s.riot > t && s.riotCid === 0) add(`a${s.id}`, 'aufstand', s, s.riot - t, 'bad', `Aufstand in ${s.name}`);
    if (s.plague > 0 && (s.f[0] || 0) >= 5) add(`p${s.id}`, 'plague', s, s.plague, 'bad', `Seuche in ${s.name}`);
  }
  if (state.spot) add('spot', 'fund', state.spot, state.spot.until - t, 'gold', 'Fundort');
  if (state.forecast?.x != null) add('vor', state.forecast.kind, state.forecast, state.forecast.at - t, '', `Vorzeichen: ${state.forecast.name}`);
  return out.slice(0, 5);
}

export class Flags {
  constructor() { this.els = new Map(); }
  update(state, cam, area) {
    const list = wanted(state), pad = 30, seen = new Set();
    for (const f of list) {
      const sx = (f.x - cam.x) * cam.zoom + cam.w / 2, sy = (f.y - cam.y) * cam.zoom + cam.h / 2;
      if (sx > area.x0 + 8 && sx < area.x1 - 8 && sy > area.y0 && sy < area.y1 - 8) continue;
      seen.add(f.key);
      const cx = (area.x0 + area.x1) / 2, cy = (area.y0 + area.y1) / 2, dx = sx - cx, dy = sy - cy;
      const k = Math.min((area.x1 - area.x0 - pad * 2) / 2 / Math.max(1, Math.abs(dx)), (area.y1 - area.y0 - pad * 2) / 2 / Math.max(1, Math.abs(dy)));
      let el = this.els.get(f.key);
      if (!el) {
        el = document.createElement('button'); el.dataset.act = 'goto'; el.innerHTML = `<i></i>${icon(f.ic)}<span></span>`;
        el.setAttribute('aria-label', f.label); el.title = f.label; $('flags').appendChild(el); this.els.set(f.key, el);
      }
      el.className = `flag ${f.cls}`; el.dataset.x = Math.round(f.x); el.dataset.y = Math.round(f.y);
      el.style.transform = `translate(${Math.round(cx + dx * k)}px,${Math.round(cy + dy * k)}px)`;
      el.firstChild.style.transform = `rotate(${Math.round(Math.atan2(dy, dx) * 180 / Math.PI)}deg)`;
      const txt = f.left === null ? '' : `${Math.ceil(f.left)} s`; if (el.lastChild.textContent !== txt) el.lastChild.textContent = txt;
    }
    for (const [k, el] of this.els) if (!seen.has(k)) { el.remove(); this.els.delete(k); }
  }
}
