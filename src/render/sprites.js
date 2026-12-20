// Zeichner für Spielobjekte in Weltkoordinaten. Jede Epoche hat eigene Formen.
import { hash2 } from '../core/rng.js';
import { unaffiliated } from '../core/state.js';
import { rgba } from './palette.js';

const TAU = Math.PI * 2;
export const SETTLEMENT_RADIUS = [34, 46, 62];

// Hausplätze je Siedlung werden einmal berechnet und gemerkt.
const layoutCache = new Map();
function houseLayout(s) {
  const count = Math.max(2, Math.min(16, Math.round(s.pop / 9)));
  const key = s.id;
  const hit = layoutCache.get(key);
  if (hit && hit.count === count) return hit.houses;
  const R = SETTLEMENT_RADIUS[s.size];
  const houses = [];
  for (let k = 0; k < count; k++) {
    const a = k * 2.399 + hash2(s.id, k, 1) * 0.6;
    const r = R * (0.35 + 0.65 * Math.sqrt((k + 1) / count)) * (0.85 + hash2(s.id, k, 2) * 0.3);
    houses.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, s: 0.8 + hash2(s.id, k, 3) * 0.5, rot: hash2(s.id, k, 4) * TAU });
  }
  layoutCache.set(key, { count, houses });
  return houses;
}

export function clearLayoutCache() { layoutCache.clear(); }

function drawHouse(ctx, pal, epoch, x, y, sc, rot, t) {
  if (epoch === 'stamm') {
    const r = 9 * sc;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.arc(x + 3, y + 3, r, 0, TAU); ctx.fill();
    ctx.fillStyle = pal.hutRoof;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.strokeStyle = pal.hutRoofDark; ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const a = rot + (i / 7) * TAU;
      ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    ctx.stroke();
    ctx.strokeStyle = pal.hutLine; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
    ctx.fillStyle = pal.hutLine;
    ctx.beginPath(); ctx.arc(x, y, 1.8 * sc, 0, TAU); ctx.fill();
  } else if (epoch === 'mittel') {
    const w = 16 * sc, h = 11 * sc;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.fillStyle = 'rgba(60,40,20,0.25)'; ctx.fillRect(-w / 2 + 2, -h / 2 + 2, w, h);
    ctx.fillStyle = pal.hutRoof; ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.fillStyle = pal.hutRoofDark; ctx.fillRect(-w / 2, 0, w, h / 2);
    ctx.strokeStyle = pal.hutLine; ctx.lineWidth = 1.2; ctx.strokeRect(-w / 2, -h / 2, w, h);
    ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.lineTo(w / 2, 0); ctx.stroke();
    ctx.restore();
  } else {
    const w = 15 * sc;
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.round(rot * 2) / 2);
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(-w / 2 + 3, -w / 2 + 3, w, w);
    ctx.fillStyle = pal.hutRoof; ctx.fillRect(-w / 2, -w / 2, w, w);
    ctx.strokeStyle = rgba(pal.hutLine, 0.35); ctx.lineWidth = 1; ctx.strokeRect(-w / 2, -w / 2, w, w);
    // Fenster flackern leicht
    for (let i = 0; i < 4; i++) {
      const on = Math.sin(t * 0.7 + x * 0.13 + i * 1.7) > -0.3;
      ctx.fillStyle = on ? 'rgba(255,220,140,0.85)' : 'rgba(80,90,120,0.6)';
      ctx.fillRect(-w / 2 + 3 + (i % 2) * (w / 2 - 1), -w / 2 + 3 + Math.floor(i / 2) * (w / 2 - 1), w / 4, w / 4);
    }
    ctx.restore();
  }
}

export function drawSettlement(ctx, state, s, pal, zoom, t, selected) {
  const epoch = state.epoch;
  const R = SETTLEMENT_RADIUS[s.size];
  ctx.fillStyle = pal.ground;
  ctx.beginPath(); ctx.arc(s.x, s.y, R + 6, 0, TAU); ctx.fill();

  // Mitte: Feuer, Brunnen oder Platz
  const flick = 0.75 + Math.sin(t * 9 + s.id) * 0.15 + Math.sin(t * 23 + s.id * 3) * 0.1;
  ctx.fillStyle = rgba(pal.fire, 0.25 * flick);
  ctx.beginPath(); ctx.arc(s.x, s.y, 14, 0, TAU); ctx.fill();
  ctx.fillStyle = pal.fire;
  ctx.beginPath(); ctx.arc(s.x, s.y, 4 * flick, 0, TAU); ctx.fill();

  for (const h of houseLayout(s)) drawHouse(ctx, pal, epoch, s.x + h.x, s.y + h.y, h.s, h.rot, t);
  if (s.plague > 0) {
    ctx.fillStyle = `rgba(140,200,60,${0.18 + Math.sin(t * 2 + s.id) * 0.06})`;
    ctx.beginPath(); ctx.arc(s.x, s.y, R + 10, 0, TAU); ctx.fill();
  }

  if (zoom > 0.35) drawPeople(ctx, state, s, pal, t);
  drawShareRing(ctx, state, s, R + 14, zoom, selected, t);
}

// Anhänger als Punktgruppen (vereinfachte Masse), max. 24 je Kult.
function drawPeople(ctx, state, s, pal, t) {
  const R = SETTLEMENT_RADIUS[s.size];
  const groups = [[null, Math.min(10, Math.ceil(unaffiliated(s) / 10)), pal.neutral]];
  for (const k in s.f) if (s.f[k] >= 0.5) groups.push([+k, Math.min(24, Math.ceil(s.f[k] / 4)), state.cults[k].color]);
  for (const [cid, n, color] of groups) {
    ctx.fillStyle = color;
    const seed = (cid ?? 99) * 131 + s.id;
    for (let i = 0; i < n; i++) {
      const a = hash2(seed, i, 7) * TAU + t * 0.08 * (hash2(seed, i, 8) - 0.5);
      const r = R * (0.25 + hash2(seed, i, 9) * 0.85);
      const bob = Math.sin(t * 3 + i) * 0.8;
      ctx.beginPath(); ctx.arc(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r + bob, 2.6, 0, TAU); ctx.fill();
    }
  }
}

function drawShareRing(ctx, state, s, r, zoom, selected, t) {
  const lw = Math.min(9, 4.5 / Math.max(zoom, 0.3));
  const pop = Math.max(1, s.pop);
  ctx.lineWidth = lw;
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, TAU); ctx.stroke();
  let a = -Math.PI / 2;
  for (const k in s.f) {
    const frac = s.f[k] / pop;
    if (frac < 0.005) continue;
    ctx.strokeStyle = state.cults[k].color;
    ctx.beginPath(); ctx.arc(s.x, s.y, r, a, a + frac * TAU); ctx.stroke();
    a += frac * TAU;
  }
  if (selected) {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2 / zoom;
    ctx.setLineDash([8 / zoom, 6 / zoom]);
    ctx.lineDashOffset = -t * 20 / zoom;
    ctx.beginPath(); ctx.arc(s.x, s.y, r + lw + 4 / zoom, 0, TAU); ctx.stroke();
    ctx.setLineDash([]);
  }
}

export function drawSettlementLabel(ctx, state, s, pal, zoom) {
  const R = SETTLEMENT_RADIUS[s.size];
  const fs = 13 / zoom;
  ctx.font = `600 ${fs}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  const y = s.y - R - 18 / zoom - 4;
  ctx.lineWidth = 3 / zoom;
  ctx.strokeStyle = pal.labelShadow;
  ctx.fillStyle = pal.label;
  const mine = Math.floor(s.f[0] || 0);
  const txt = zoom > 0.5 ? `${s.name} · ${mine}/${Math.floor(s.pop)}` : s.name;
  ctx.strokeText(txt, s.x, y);
  ctx.fillText(txt, s.x, y);
}

export function drawKraftort(ctx, k, pal, t, i) {
  const pulse = 0.6 + Math.sin(t * 1.6 + i) * 0.25;
  const g = ctx.createRadialGradient(k.x, k.y, 2, k.x, k.y, 60);
  g.addColorStop(0, rgba(pal.kraft, 0.55 * pulse));
  g.addColorStop(1, rgba(pal.kraft, 0));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(k.x, k.y, 60, 0, TAU); ctx.fill();
  for (let j = 0; j < 6; j++) {
    const a = (j / 6) * TAU + i;
    const x = k.x + Math.cos(a) * 24, y = k.y + Math.sin(a) * 24;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(x - 2, y - 2, 8, 6);
    ctx.fillStyle = pal.kraftStone;
    ctx.fillRect(x - 4, y - 5, 8, 7);
  }
  ctx.fillStyle = rgba(pal.kraft, 0.9);
  ctx.beginPath(); ctx.arc(k.x, k.y, 4 + pulse * 2, 0, TAU); ctx.fill();
}

export function drawSigil(ctx, sigil, x, y, r, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sigil.rot);
  ctx.strokeStyle = color; ctx.fillStyle = color;
  ctx.lineWidth = r * 0.16;
  if (sigil.ring) { ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke(); }
  for (let i = 0; i < sigil.rays; i++) {
    const a = (i / sigil.rays) * TAU;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62);
    ctx.lineTo(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95);
    ctx.stroke();
  }
  const q = r * 0.45;
  ctx.beginPath();
  if (sigil.shape === 0) { ctx.arc(0, 0, q, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, q * 0.35, 0, TAU); ctx.fill(); }
  else if (sigil.shape === 1) { ctx.moveTo(0, -q); ctx.lineTo(q * 0.9, q * 0.6); ctx.lineTo(-q * 0.9, q * 0.6); ctx.closePath(); ctx.stroke(); }
  else if (sigil.shape === 2) { for (let a = 0; a < TAU * 2; a += 0.3) ctx.lineTo(Math.cos(a) * q * a / (TAU * 2), Math.sin(a) * q * a / (TAU * 2)); ctx.stroke(); }
  else { ctx.moveTo(0, -q); ctx.lineTo(q * 0.7, 0); ctx.lineTo(0, q); ctx.lineTo(-q * 0.7, 0); ctx.closePath(); ctx.stroke(); }
  ctx.restore();
}

export function drawLeader(ctx, cult, pal, t, zoom, epoch) {
  const L = cult.leader;
  if (L.dead > 0) return;
  const moving = L.task && (L.task.kind === 'move' || L.channel === 0);
  const bob = moving ? Math.abs(Math.sin(t * 10)) * 2 : 0;
  const x = L.x, y = L.y - bob;
  const preaching = L.task && L.task.kind === 'preach' && L.channel > 0;

  // Aura wächst mit der Stufe
  const aura = 20 + cult.tier * 8 + Math.sin(t * 3) * 2;
  const g = ctx.createRadialGradient(x, y, 4, x, y, aura);
  g.addColorStop(0, rgba(cult.color, 0.45));
  g.addColorStop(1, rgba(cult.color, 0));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, aura, 0, TAU); ctx.fill();

  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(L.x + 3, L.y + 5, 10, 6, 0, 0, TAU); ctx.fill();

  // Stab
  ctx.strokeStyle = epoch === 'neu' ? '#cfd8e8' : '#6b4a26';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(x + 9 * L.face, y + 6); ctx.lineTo(x + 11 * L.face, y - (preaching ? 20 : 13)); ctx.stroke();
  if (preaching) {
    ctx.fillStyle = cult.color;
    ctx.beginPath(); ctx.arc(x + 11 * L.face, y - 21, 3 + Math.sin(t * 12), 0, TAU); ctx.fill();
  }
  // Gewand und Kopf
  ctx.fillStyle = cult.color;
  ctx.beginPath(); ctx.arc(x, y, 9, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = epoch === 'neu' ? '#f1d2b6' : '#d8a77a';
  ctx.beginPath(); ctx.arc(x, y - 2, 4.5, 0, TAU); ctx.fill();
  if (cult.tier >= 2) {
    ctx.strokeStyle = rgba('#fff6c8', 0.9); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(x, y - 3, 7.5, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
  }
  if (zoom > 0.45 && !cult.isPlayer) {
    ctx.font = `600 ${11 / zoom}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.lineWidth = 3 / zoom; ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.fillStyle = cult.color;
    ctx.strokeText(cult.leaderName, L.x, L.y + 12); ctx.fillText(cult.leaderName, L.x, L.y + 12);
  }
}

export function drawWanderer(ctx, w, state, pal, t) {
  const bob = Math.abs(Math.sin(t * 8 + w.id)) * 1.5;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(w.x + 2, w.y + 3, 5, 3, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = w.cid === null ? pal.neutral : state.cults[w.cid].color;
  ctx.beginPath(); ctx.arc(w.x, w.y - bob, 5, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1; ctx.stroke();
  if (w.cid === null) {
    // Fragezeichen-Blase: noch zu gewinnen
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath(); ctx.arc(w.x + 5, w.y - 10 - bob, 3, 0, TAU); ctx.fill();
  }
}

// ---------- Gebäude ----------
function stoneRing(ctx, x, y, r, n, w, h, color, shadow) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const sx = x + Math.cos(a) * r, sy = y + Math.sin(a) * r;
    ctx.fillStyle = shadow; ctx.fillRect(sx - w / 2 + 3, sy - h / 2 + 3, w, h);
    ctx.fillStyle = color; ctx.fillRect(sx - w / 2, sy - h / 2, w, h);
  }
}

function flame(ctx, x, y, s, t, color) {
  const f = 0.8 + Math.sin(t * 13 + x) * 0.12 + Math.sin(t * 29 + y) * 0.08;
  ctx.fillStyle = rgba(color, 0.3); ctx.beginPath(); ctx.arc(x, y, 12 * s * f, 0, TAU); ctx.fill();
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, 5 * s * f, 0, TAU); ctx.fill();
  ctx.fillStyle = '#fff3c0'; ctx.beginPath(); ctx.arc(x, y, 2.2 * s * f, 0, TAU); ctx.fill();
}

const BUILDING_DRAW = {
  stamm: {
    altar(ctx, b, c, t) {
      stoneRing(ctx, b.x, b.y, 13, 9, 5, 5, '#8a7a62', 'rgba(0,0,0,0.3)');
      flame(ctx, b.x, b.y, 1.2, t, '#ff9a3c');
    },
    tempel(ctx, b, c, t) {
      ctx.fillStyle = rgba(c.color, 0.18); ctx.beginPath(); ctx.arc(b.x, b.y, 34, 0, TAU); ctx.fill();
      stoneRing(ctx, b.x, b.y, 30, 10, 8, 12, '#7d7262', 'rgba(0,0,0,0.35)');
      ctx.fillStyle = '#9a8e7a'; ctx.fillRect(b.x - 10, b.y - 5, 20, 10);
      ctx.fillStyle = c.color; ctx.fillRect(b.x - 4, b.y - 2, 8, 4);
    },
    statue(ctx, b, c, t) {
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath(); ctx.moveTo(b.x - 5, b.y); ctx.lineTo(b.x + 40, b.y + 14); ctx.lineTo(b.x + 40, b.y + 22); ctx.lineTo(b.x + 5, b.y + 6); ctx.fill();
      ctx.fillStyle = '#7a4e2a'; ctx.beginPath(); ctx.arc(b.x, b.y, 9, 0, TAU); ctx.fill();
      ctx.fillStyle = c.color; ctx.beginPath(); ctx.arc(b.x, b.y, 6, 0, TAU); ctx.fill();
      ctx.fillStyle = '#2a1a0a';
      ctx.fillRect(b.x - 3, b.y - 2, 2, 2); ctx.fillRect(b.x + 1, b.y - 2, 2, 2); ctx.fillRect(b.x - 2, b.y + 2, 4, 1.5);
      ctx.strokeStyle = '#c99a5a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(b.x - 16, b.y - 4); ctx.lineTo(b.x - 9, b.y); ctx.moveTo(b.x + 16, b.y - 4); ctx.lineTo(b.x + 9, b.y); ctx.stroke();
    },
  },
  mittel: {
    altar(ctx, b, c, t) {
      ctx.fillStyle = 'rgba(60,40,20,0.3)'; ctx.beginPath(); ctx.arc(b.x + 2, b.y + 2, 11, 0, TAU); ctx.fill();
      ctx.fillStyle = '#b9a586'; ctx.beginPath(); ctx.arc(b.x, b.y, 11, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#3c2a1a'; ctx.lineWidth = 1.3; ctx.stroke();
      ctx.beginPath(); ctx.arc(b.x, b.y, 7, 0, TAU); ctx.stroke();
      flame(ctx, b.x, b.y, 0.7, t, '#ffcf6a');
    },
    tempel(ctx, b, c, t) {
      ctx.fillStyle = 'rgba(60,40,20,0.3)'; ctx.fillRect(b.x - 24, b.y - 15, 52, 34);
      ctx.fillStyle = '#d8c8a8'; ctx.fillRect(b.x - 27, b.y - 18, 52, 34);
      ctx.strokeStyle = '#3c2a1a'; ctx.lineWidth = 1.5; ctx.strokeRect(b.x - 27, b.y - 18, 52, 34);
      ctx.fillStyle = '#8a8f9a'; ctx.beginPath(); ctx.arc(b.x - 1, b.y - 1, 12, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = c.color; ctx.beginPath(); ctx.arc(b.x - 1, b.y - 1, 4, 0, TAU); ctx.fill();
    },
    statue(ctx, b, c, t) {
      ctx.fillStyle = 'rgba(60,40,20,0.3)'; ctx.fillRect(b.x - 7, b.y - 7, 18, 18);
      ctx.fillStyle = '#a89a84'; ctx.fillRect(b.x - 9, b.y - 9, 18, 18);
      ctx.strokeStyle = '#3c2a1a'; ctx.lineWidth = 1.2; ctx.strokeRect(b.x - 9, b.y - 9, 18, 18);
      ctx.fillStyle = c.color; ctx.beginPath(); ctx.arc(b.x, b.y, 5.5, 0, TAU); ctx.fill(); ctx.stroke();
    },
  },
  neu: {
    altar(ctx, b, c, t) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(b.x - 7, b.y - 7, 18, 14);
      ctx.fillStyle = '#20253c'; ctx.fillRect(b.x - 9, b.y - 9, 18, 14);
      ctx.shadowColor = c.color; ctx.shadowBlur = 8;
      ctx.strokeStyle = c.color; ctx.lineWidth = 1.5; ctx.strokeRect(b.x - 9, b.y - 9, 18, 14);
      ctx.shadowBlur = 0;
    },
    tempel(ctx, b, c, t) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(b.x - 26, b.y - 16, 56, 36);
      ctx.fillStyle = '#1a1e34'; ctx.fillRect(b.x - 29, b.y - 19, 56, 36);
      ctx.shadowColor = c.color; ctx.shadowBlur = 12;
      ctx.strokeStyle = c.color; ctx.lineWidth = 2; ctx.strokeRect(b.x - 29, b.y - 19, 56, 36);
      ctx.shadowBlur = 0;
      ctx.fillStyle = rgba(c.color, 0.5 + Math.sin(t * 2) * 0.2); ctx.fillRect(b.x - 20, b.y - 4, 38, 6);
    },
    statue(ctx, b, c, t) {
      const pulse = 0.6 + Math.sin(t * 3 + b.id) * 0.3;
      ctx.fillStyle = rgba(c.color, 0.25 * pulse); ctx.beginPath(); ctx.arc(b.x, b.y, 22, 0, TAU); ctx.fill();
      ctx.fillStyle = '#d8e8ff'; ctx.beginPath(); ctx.arc(b.x, b.y, 6, 0, TAU); ctx.fill();
      ctx.strokeStyle = c.color; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(b.x, b.y, 9, 0, TAU); ctx.stroke();
    },
  },
};

export function drawBuilding(ctx, state, b, t, zoom, selected) {
  const c = state.cults[b.cid];
  BUILDING_DRAW[state.epoch][b.type](ctx, b, c, t);
  // Ausstattung: goldene Punkte bzw. Lichtkranz
  if (b.level > 0) {
    ctx.fillStyle = '#ffe17a';
    const r = b.type === 'tempel' ? 40 : 20;
    const n = b.level * 4;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + t * 0.4;
      ctx.beginPath(); ctx.arc(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r, 2.2, 0, TAU); ctx.fill();
    }
  }
  if (b.kraft) {
    ctx.strokeStyle = rgba('#ffffff', 0.5 + Math.sin(t * 2) * 0.2);
    ctx.lineWidth = 1.5 / zoom;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.type === 'tempel' ? 46 : 26, 0, TAU); ctx.stroke();
  }
  if (zoom > 0.55) drawSigil(ctx, c.sigil, b.x + (b.type === 'tempel' ? 34 : 18), b.y - (b.type === 'tempel' ? 28 : 16), 6, c.color);
  if (selected) {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2 / zoom;
    ctx.setLineDash([6 / zoom, 5 / zoom]);
    ctx.beginPath(); ctx.arc(b.x, b.y, b.type === 'tempel' ? 50 : 28, 0, TAU); ctx.stroke();
    ctx.setLineDash([]);
  }
}
