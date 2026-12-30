// Papierfahnen am Bildrand zeigen auf Wichtiges außerhalb des Bildes. Antippen führt hin.
import { throneOf } from '../core/info.js';
import { $ } from './dom.js';
import { icon } from './icons.js';

// Alles, was gerade Aufmerksamkeit braucht: { key, ic, x, y, left (Sekunden), cls, label }
function wanted(state, tip) {
  const t = state.time, out = [], add = (key, ic, o, left, cls, label) => out.push({ key, ic, x: o.x, y: o.y, left, cls, label });
  for (const c of state.cults) { if (!c.rise) continue; const b = throneOf(state, c.id); if (b) add(`r${c.id}`, 'thron', b, null, c.isPlayer ? 'gold' : 'bad', c.isPlayer ? 'Dein Thron' : `Thron von ${c.leaderName}`); }
  for (const s of state.settlements) {
    if (s.riot > t && s.riotCid === 0) add(`a${s.id}`, 'aufstand', s, s.riot - t, 'bad', `Aufstand in ${s.name}`);
    if (s.plague > 0 && (s.f[0] || 0) >= 5) add(`p${s.id}`, 'plague', s, s.plague, 'bad', `Seuche in ${s.name}`);
  }
  if (tip) add('tip', 'tipps', tip, null, 'gold', 'Hier geht es weiter');
  if (state.spot) add('spot', 'fund', state.spot, state.spot.until - t, 'gold', 'Fundort');
  if (state.forecast?.x != null) add('vor', state.forecast.kind, state.forecast, state.forecast.at - t, '', `Vorzeichen: ${state.forecast.name}`);
  // Zeigt der Hinweis auf etwas, das schon eine Fahne hat, genügt diese
  return out.filter((f) => f.key !== 'tip' || !out.some((o) => o !== f && Math.hypot(o.x - f.x, o.y - f.y) < 40)).slice(0, 6);
}

export class Flags {
  constructor() { this.els = new Map(); }
  // tip = Ziel des Hinweises, wenn es auf der Karte liegt; cards = Kärtchen oben, die frei bleiben sollen;
  // open = Ort, dessen Karte gerade offen ist (braucht keine Fahne)
  update(state, cam, area, tip = null, cards = [], open = null) {
    const list = wanted(state, tip).filter((f) => f.key.slice(1) !== `${open}`), pad = 30, foot = 20, seen = new Set(), put = [], tall = window.innerHeight > window.innerWidth;
    for (const f of list) {
      const sx = (f.x - cam.x) * cam.zoom + cam.w / 2, sy = (f.y - cam.y) * cam.zoom + cam.h / 2;
      if (sx > area.x0 + 8 && sx < area.x1 - 8 && sy > area.y0 && sy < area.y1 - 8) continue;
      const cx = (area.x0 + area.x1) / 2, cy = (area.y0 + area.y1 - foot) / 2, dx = sx - cx, dy = sy - cy;
      const k = Math.min((area.x1 - area.x0 - pad * 2) / 2 / Math.max(1, Math.abs(dx)), (area.y1 - foot - area.y0 - pad * 2) / 2 / Math.max(1, Math.abs(dy)));
      // Fahnen weichen den Kärtchen oben und einander aus
      let px = cx + dx * k, py = cy + dy * k;
      const side = Math.abs(px - area.x0 - pad) < 3 || Math.abs(px - area.x1 + pad) < 3;
      for (const stack of cards) if (stack?.height > 0 && px > stack.left - 26 && px < stack.right + 26 && py < stack.bottom + 26) { if (tall || stack.right + 60 > area.x1) py = stack.bottom + 32; else px = stack.right + 34; }
      for (let n = 0; n < 6 && put.some((o) => Math.abs(o[0] - px) < 54 && Math.abs(o[1] - py) < 70); n++) { if (side || tall) py += py > cy ? -72 : 72; else px += px > cx ? -58 : 58; }
      if (py + 24 > area.y1 && tall || py < area.y0) continue;   // zwischen Kärtchen und offener Karte ist kein Platz: lieber keine Fahne als eine halb verdeckte
      put.push([px, py]); seen.add(f.key);
      let el = this.els.get(f.key);
      if (!el) {
        el = document.createElement('button'); el.dataset.act = 'goto'; el.innerHTML = `<i></i>${icon(f.ic)}<span></span>`;
        el.setAttribute('aria-label', f.label); el.title = f.label; $('flags').appendChild(el); this.els.set(f.key, el);
      }
      el.className = `flag ${f.cls}`; el.dataset.x = Math.round(f.x); el.dataset.y = Math.round(f.y);
      el.style.transform = `translate(${Math.round(px)}px,${Math.round(py)}px)`;
      el.firstChild.style.transform = `rotate(${Math.round(Math.atan2(dy, dx) * 180 / Math.PI)}deg)`;
      const txt = f.left === null ? '' : `${Math.ceil(f.left)} s`; if (el.lastChild.textContent !== txt) el.lastChild.textContent = txt;
    }
    for (const [k, el] of this.els) if (!seen.has(k)) { el.remove(); this.els.delete(k); }
  }
}
