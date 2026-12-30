// Kurze Effekte zu den Meldungen der Logik (state.fx). Jeder Eintrag: (F = Effektkasten aus particles.js,
// e = Effekt, at = Ort, cult, state), this = Renderer. Unbekanntes wird überhört. Die Wunder stehen in particles.js.
import { LEADER, POWERS } from '../core/config.js';
import { LIGHT, WEAR } from './palette.js';
import { risesOf } from './view.js';
import { GOLD } from './props.js';

const PAPER = '#c9bba6', LIGHTPAPER = '#f2ead9', CORN = '#d9b25a', col = (cult) => (cult ? cult.color : GOLD);
export const FX = {
  convert(F, e, at, cult) { const c = col(cult), n = e.n || 1; F.burst(at.x, at.y, c, Math.min(12, 4 + Math.round(n)), 60); F.glow(at.x, at.y, c, 56, 0.8); F.text(at.x, at.y - 30, `+${Math.max(1, Math.round(n))}`, c); },
  // Predigt: Trommelring in Kultfarbe, davor die Löcher des Kults
  preach(F, e, at, cult) { if (cult) F.wave(at.x, at.y, cult, LEADER.preachRange * 1.25, 1.2, false); F.drums(at.x, at.y, LEADER.preachRange, { color: col(cult), beats: 1, life: 1.2 }); F.glow(at.x, at.y, col(cult), 84, 0.8); },
  ascend(F, e, at, cult) { if (!cult) return; const L = cult.leader; F.tension(L.x, L.y, 200, { color: cult.color, life: 0.5 }); F.fold(L.x, L.y, 74, { delay: 0.35, color: cult.color, cult, n: 12, life: 1.7 }); F.wave(L.x, L.y, cult, 250, 1.9, true, 0.4); F.shafts(L.x, L.y, cult.color, 260, 16, 2, 0.4); F.glow(L.x, L.y, cult.color, 230, 1.8, 0.4); F.burst(L.x, L.y, cult.color, 28, 150, 1.4, 0.4); },
  build(F, e, at, cult) { F.fold(at.x, at.y, 40, { color: col(cult), cult, n: 8, life: 1.1 }); F.rain(at.x, at.y, 46, LIGHTPAPER, 8, 1.2, 'zettel'); F.glow(at.x, at.y, col(cult), 80, 0.9); },
  power(F, e, at, cult, state) {
    if (e.blocked) return;
    this.miracle(state, e, at, cult);
    // Zuschauer verstärken das Wunder: In ihren Orten steigen Laternen auf
    if (e.boosted) for (const s of state.settlements) { const n = s.f[e.cid] || 0; if (n >= 1 && Math.hypot(s.x - e.x, s.y - e.y) <= POWERS.spectatorRange) F.lanterns(s.x, s.y, 44, col(cult), Math.min(16, 4 + Math.round(n / 6)), 0.5); }
  },   // abgefangen: das zeigt guard
  // Papierschirm der Warte: der Einschlag zersplittert daran
  guard(F, e, at, cult) { F.closing(at.x, at.y - 30, 110, 46, { color: WEAR.ember, life: 0.4, size: 3.6 }); F.guard(at.x, at.y + 6, col(cult)); F.burst(at.x, at.y - 54, WEAR.ember, 22, 150, 1, 0.3); F.glow(at.x, at.y - 44, LIGHT.ember, 88, 0.7, 0.28); },
  event(F, e, at) { if (e.kind === 'plague') { F.closing(at.x, at.y, 60, 108, { color: '#7f8f4a', life: 1.3, hole: 'punkt', size: 4 }); F.rain(at.x, at.y, 84, '#6f8a4a', 26, 1.8, 'schnipsel'); } else if (e.kind === 'aufstand') { F.seam(at.x, at.y, 0.3, 190, { life: 1, amp: 10 }); F.burst(at.x, at.y, WEAR.ember, 20, 120, 1); } else { F.rise(at.x, at.y, '#ff8a3d', 18); F.glow(at.x, at.y, LIGHT.flame, 84, 1.2); } },
  death(F, e, at, cult, state) { F.bolt(at.x, at.y); F.tear(at.x, at.y, 0.4, 120, { color: col(cult), life: 1.6, width: 16 }); F.burst(at.x, at.y, col(cult), 44, 180, 1.5); F.glow(at.x, at.y, LIGHT.flame, 170, 1); F.rain(at.x, at.y, 90, PAPER, 16, 2.4, 'zettel', 0.4); this.scars.addLocal(state, 'duel', at.x, at.y, 60, e.cid); },
  respawn(F, e, at, cult) { if (cult) F.wave(at.x, at.y, cult, 120, 1.2, false); F.fold(at.x, at.y, 44, { color: col(cult), cult, n: 8 }); F.glow(at.x, at.y, col(cult), 110, 1.2); F.rise(at.x, at.y, col(cult), 18); },
  schism(F, e, at, cult) { F.tear(at.x, at.y, 0.9, 150, { color: col(cult) }); F.burst(at.x, at.y, col(cult), 26, 130, 1.4); if (cult) F.wave(at.x, at.y, cult, 140, 1.2, false, 0.3); },
  // Verrat: der Vertrag reißt
  betray(F, e, at, cult) { F.rip(at.x, at.y, [col(cult)]); F.burst(at.x, at.y - 30, LIGHTPAPER, 14, 90, 1.2, 0.1); F.glow(at.x, at.y - 30, LIGHT.ember, 70, 0.8); },
  destroy(F, e, at, cult, state) { this.scars.addLocal(state, 'ruin', at.x, at.y, 60, e.cid); F.burst(at.x, at.y, WEAR.ember, 26, 140); F.rain(at.x, at.y, 60, '#3a2a2a', 14, 2.4, 'asche', 0.3); F.glow(at.x, at.y, LIGHT.ember, 110, 1); },
  ruin(F, e, at, cult, state) { FX.destroy.call(this, F, e, at, cult, state); },
  // Weihe: Loch um Loch schließt sich der Kranz
  holy(F, e, at, cult) { if (!cult) return; F.punch(at.x, at.y, 122, cult.color); F.fold(at.x, at.y, 88, { color: cult.color, cult, n: 14, life: 1.5 }); F.wave(at.x, at.y, cult, 180, 1.6, false, 0.5); F.glow(at.x, at.y, cult.color, 120, 1.4); },
  unholy(F, e, at) { F.crack(at.x, at.y, 0.6, 250, { life: 5 }); F.closing(at.x, at.y, 118, 150, { color: PAPER, life: 1.2, hole: 'punkt', size: 3 }); F.rain(at.x, at.y, 110, PAPER, 16, 1.6, 'zettel'); },
  netlink(F, e, at, cult) { F.beckon(at.x, at.y, 170, col(cult), { life: 1.8, n: 11 }); F.closing(at.x, at.y, 74, 100, { color: col(cult), life: 1.1, hole: 'punkt', size: 3.4 }); F.glow(at.x, at.y, col(cult), 80, 1); },
  cut(F, e, at) { F.burst(at.x, at.y, PAPER, 18, 120, 1); F.rain(at.x, at.y, 40, PAPER, 8, 1.4, 'zettel', 0.2); },
  disciple(F, e, at, cult) { if (e.kind === 'neu') F.closing(at.x, at.y, 96, 30, { color: col(cult), life: 0.9, hole: 'punkt', size: 3.4 }); F.fold(at.x, at.y, 30, { color: col(cult), cult, n: 7, life: 1.1 }); F.glow(at.x, at.y, col(cult), 66, 1); },
  // Überläufer: Schnipsel der alten Farbe fallen, Lichtpunkte der neuen ziehen ab
  defect(F, e, at, cult, state) { const to = state.cults[e.to]; F.rain(at.x, at.y, 40, col(cult), 16, 1.6, 'schnipsel'); F.closing(at.x, at.y, 26, 84, { color: col(to ?? cult), life: 1.1, size: 4 }); F.burst(at.x, at.y, col(to ?? cult), 14, 90, 1, 0.3); if (to) F.glow(at.x, at.y, to.color, 76, 1.2, 0.2); },
  gift(F, e, at, cult) { F.closing(at.x, at.y, 128, 78, { color: GOLD, life: 1.1, hole: 'blatt', size: 3.6 }); F.rain(at.x, at.y, 74, CORN, 26, 1.8, 'blatt'); F.rain(at.x, at.y, 60, col(cult), 10, 1.8, 'schnipsel', 0.1); F.glow(at.x, at.y, GOLD, 90, 1.2); },
  charter(F, e, at, cult) { F.fold(at.x, at.y, 88, { color: col(cult), cult, n: 12, life: 1.8 }); F.rain(at.x, at.y, 70, LIGHTPAPER, 18, 1.8, 'zettel'); F.closing(at.x, at.y, 130, 104, { color: GOLD, life: 1.4, hole: 'punkt', size: 3.4 }); },
  broadcast(F, e, at, cult) { F.drums(at.x, at.y, 190, { color: col(cult), beats: 3, life: 1.8 }); if (cult) F.wave(at.x, at.y, cult, 150, 1.4, false); },
  scandal(F, e, at, cult, state) { F.tear(at.x, at.y, -0.4, 150, { color: col(cult), life: 1.8 }); F.rain(at.x, at.y, 120, LIGHTPAPER, 46, 2.6, 'zettel'); F.seam(at.x, at.y, 0.7, 210, { life: 1.4, amp: 9 }); this.scars.addLocal(state, 'enthuellung', at.x, at.y, 70, e.cid); },
  feast(F, e, at, cult) { F.drums(at.x, at.y, 150, { color: col(cult), beats: 4, life: 2.4 }); [col(cult), LIGHTPAPER, '#e9a7a0', CORN].forEach((c, k) => F.rain(at.x, at.y, 100, c, 12, 2, k === 3 ? 'blatt' : 'schnipsel', k * 0.1)); },
  fire(F, e, at) { F.rise(at.x, at.y, WEAR.ember, 24); F.closing(at.x, at.y, 60, 96, { color: WEAR.ember, life: 1, size: 3.6 }); F.glow(at.x, at.y, LIGHT.ember, 110, 1.4); },
  spot(F, e, at) { F.closing(at.x, at.y + 8, 130, 44, { color: GOLD, life: 0.8, size: 4.4 }); F.fold(at.x, at.y + 6, 42, { color: GOLD, n: 9, life: 1.3, delay: 0.3 }); F.shafts(at.x, at.y, GOLD, 110, 12, 1.8, 0.4); F.glow(at.x, at.y, GOLD, 90, 1.4, 0.4); },
  spotTaken(F, e, at, cult) { const c = col(cult); F.burst(at.x, at.y, GOLD, 26, 120, 1.3); F.fold(at.x, at.y, 34, { color: c, cult, n: 8, life: 1.1 }); F.glow(at.x, at.y, c, 80, 1); if (e.n) F.text(at.x, at.y - 34, `+${e.n}`, GOLD); },
  rise(F, e, at, cult) { if (!cult) return; F.tension(at.x, at.y, 240, { color: cult.color }); F.wave(at.x, at.y, cult, 300, 2.2, true, 0.5); F.shafts(at.x, at.y, cult.color, 300, 18, 2.4, 0.5); F.glow(at.x, at.y, cult.color, 260, 2, 0.5); },
  // Neuer Akt: der Thron legt einen Kranz um sich, nicht der Anführer
  riseAct(F, e, at, cult, state) { if (!cult) return; const p = risesOf(state).find((r) => r.cult === cult) ?? at; F.punch(p.x, p.y, 74, cult.color, { life: 2.6 }); F.wave(p.x, p.y, cult, 420, 2.6, false); F.fold(p.x, p.y, 104, { color: cult.color, cult, n: 16, life: 1.8 }); F.glow(p.x, p.y, cult.color, 240, 2); },
  riseHit(F, e, at) { F.crack(at.x, at.y, 0.8, 130, { life: 6, over: true }); F.burst(at.x, at.y, WEAR.ember, 22, 150, 1); F.glow(at.x, at.y, LIGHT.ember, 120, 0.9); },
  riseEnd(F, e, at, cult) { if (e.win ?? e.won) { FX.rise.call(this, F, e, at, cult); return; } F.tear(at.x, at.y, 0.5, 220, { color: col(cult), width: 18 }); F.rain(at.x, at.y, 150, col(cult), 34, 3, 'schnipsel', 0.2); F.rain(at.x, at.y, 120, LIGHTPAPER, 14, 3, 'zettel', 0.3); },
};
