// Gebäude im Holzschnitt-Stil (STYLE.md): Grundriss + Dach von oben, Tuschekontur,
// Schraffur-Schatten nach rechts unten, Kultfarbe nur als Akzent.
import { PALETTES, tone } from './palette.js';
import { drawFlame } from './sprites.js';
import { TAU, W_BIG, W_SMALL, W_INNER, hatch, solid, blob, capsule, rect, inkStroke } from './ink.js';

// Größe für Auswahlring, Kraftort-Ring und Fahnen
export const FOOTPRINT = { altar: 18, tempel: 44, statue: 24 };

// Satteldach: helle Hälfte oben, dunkle unten, Firstlinie
function gableRoof(ctx, p, x, y, w, h, rot, fill) {
  hatch(ctx, p.ink, () => rect(ctx, x + 4, y + 4, w, h, rot));
  solid(ctx, fill, p.ink, W_BIG, () => rect(ctx, x, y, w, h, rot));
  const c = Math.cos(rot), s = Math.sin(rot);
  ctx.fillStyle = tone(fill, p.paper, 0.25);
  ctx.beginPath(); rect(ctx, x + s * h / 4, y - c * h / 4, w - 1.8, h / 2 - 0.9, rot); ctx.fill();
  // Ziegelreihen parallel zum First, dann der First
  ctx.strokeStyle = tone(fill, p.ink, 0.5); ctx.lineWidth = 0.8;
  ctx.beginPath();
  for (const k of [-0.33, -0.17, 0.17, 0.33]) {
    const ox = -s * h * k, oy = c * h * k;
    ctx.moveTo(x + ox - c * (w / 2 - 1.5), y + oy - s * (w / 2 - 1.5)); ctx.lineTo(x + ox + c * (w / 2 - 1.5), y + oy + s * (w / 2 - 1.5));
  }
  ctx.stroke();
  ctx.strokeStyle = p.ink; ctx.lineWidth = W_INNER;
  ctx.beginPath(); ctx.moveTo(x - c * w / 2, y - s * w / 2); ctx.lineTo(x + c * w / 2, y + s * w / 2); ctx.stroke();
}

const BUILDING_DRAW = {
  stamm: {
    // Feuerstelle: Steinring mit Glut
    altar(ctx, p, b, c) {
      solid(ctx, tone(p.ink, p.stone, 0.5), p.ink, W_SMALL, () => blob(ctx, b.x, b.y, 9, b.id, 9));
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * TAU, x = b.x + Math.cos(a) * 12, y = b.y + Math.sin(a) * 12;
        hatch(ctx, p.ink, () => blob(ctx, x + 1.5, y + 1.5, 3.6, b.id + k, 7));
        solid(ctx, p.stone, p.ink, W_SMALL, () => blob(ctx, x, y, 3.6, b.id + k, 7));
      }
    },
    // Steinkreis: zehn stehende Steine, Opferplatte, Band in Kultfarbe
    tempel(ctx, p, b, c) {
      solid(ctx, tone(p.soil, p.paper, 0.5), null, 0, () => blob(ctx, b.x, b.y, 38, b.id, 14, 0.05));
      inkStroke(ctx, p.ink, c.color, 3, () => ctx.arc(b.x, b.y, 41, 0, TAU));
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * TAU, x = b.x + Math.cos(a) * 29, y = b.y + Math.sin(a) * 29;
        hatch(ctx, p.ink, () => rect(ctx, x + 4, y + 4, 9, 10, a));
        solid(ctx, p.stone, p.ink, W_SMALL, () => rect(ctx, x, y, 9, 10, a));
        ctx.fillStyle = tone(p.stone, p.paper, 0.5);
        ctx.beginPath(); rect(ctx, x - Math.cos(a) * 2.5, y - Math.sin(a) * 2.5, 3.4, 8.4, a); ctx.fill();
      }
      hatch(ctx, p.ink, () => rect(ctx, b.x + 4, b.y + 4, 24, 12));
      solid(ctx, tone(p.stone, p.paper, 0.5), p.ink, W_BIG, () => rect(ctx, b.x, b.y, 24, 12));
      solid(ctx, c.color, p.ink, W_SMALL, () => ctx.arc(b.x, b.y, 4, 0, TAU));
    },
    // Totem: geschnitzter Kopf mit Maske und Armen, langer Schatten
    statue(ctx, p, b, c) {
      hatch(ctx, p.ink, () => capsule(ctx, b.x, b.y, 10, 34));
      const wood = tone(p.accent, p.ink, 0.25);
      for (const d of [-1, 1]) {
        solid(ctx, wood, p.ink, W_BIG, () => { ctx.moveTo(b.x + d * 21, b.y - 9); ctx.lineTo(b.x + d * 8, b.y - 3); ctx.lineTo(b.x + d * 8, b.y + 3); ctx.lineTo(b.x + d * 21, b.y - 3); ctx.closePath(); });
      }
      solid(ctx, wood, p.ink, W_BIG, () => blob(ctx, b.x, b.y, 11, b.id, 10));
      solid(ctx, c.color, p.ink, W_SMALL, () => { ctx.moveTo(b.x, b.y - 8); ctx.lineTo(b.x + 7, b.y); ctx.lineTo(b.x, b.y + 8); ctx.lineTo(b.x - 7, b.y); ctx.closePath(); });
      ctx.fillStyle = p.ink;
      ctx.fillRect(b.x - 4, b.y - 2, 3, 2); ctx.fillRect(b.x + 1, b.y - 2, 3, 2); ctx.fillRect(b.x - 2, b.y + 3, 4, 1.4);
    },
  },
  mittel: {
    // Schrein: Häuschen mit Satteldach und Glocke in Kultfarbe
    altar(ctx, p, b, c) {
      gableRoof(ctx, p, b.x, b.y, 18, 13, 0, p.accent);
      solid(ctx, c.color, p.ink, W_SMALL, () => ctx.arc(b.x, b.y, 3.4, 0, TAU));
    },
    // Tempel: Halle mit Satteldach und Rundturm, Turmhaube in Kultfarbe
    tempel(ctx, p, b, c) {
      solid(ctx, tone(p.soil, p.paper, 0.5), p.ink, W_INNER, () => rect(ctx, b.x, b.y + 3, 74, 44));
      gableRoof(ctx, p, b.x - 8, b.y, 48, 26, 0, p.accent);
      const tx = b.x + 22, ty = b.y;
      hatch(ctx, p.ink, () => ctx.arc(tx + 5, ty + 5, 14, 0, TAU));
      solid(ctx, p.stone, p.ink, W_BIG, () => blob(ctx, tx, ty, 14, b.id, 12, 0.03));
      ctx.fillStyle = tone(p.stone, p.paper, 0.5);
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.arc(tx, ty, 13, Math.PI * 0.95, Math.PI * 1.6); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = p.ink; ctx.lineWidth = W_INNER;
      ctx.beginPath();
      for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; ctx.moveTo(tx + Math.cos(a) * 4, ty + Math.sin(a) * 4); ctx.lineTo(tx + Math.cos(a) * 13, ty + Math.sin(a) * 13); }
      ctx.stroke();
      solid(ctx, c.color, p.ink, W_SMALL, () => ctx.arc(tx, ty, 4.5, 0, TAU));
    },
    // Standbild: gestufter Sockel, Steinfigur mit Schärpe in Kultfarbe
    statue(ctx, p, b, c) {
      hatch(ctx, p.ink, () => capsule(ctx, b.x, b.y, 8, 26));
      hatch(ctx, p.ink, () => rect(ctx, b.x + 3, b.y + 3, 22, 22));
      solid(ctx, p.stone, p.ink, W_BIG, () => rect(ctx, b.x, b.y, 22, 22));
      solid(ctx, tone(p.stone, p.paper, 0.5), p.ink, W_INNER, () => rect(ctx, b.x, b.y, 15, 15));
      // Figur von oben: Schultern, Kopf, erhobener Arm mit Kugel in Kultfarbe
      const fig = tone(p.stone, p.paper, 0.75);
      ctx.strokeStyle = p.ink; ctx.lineWidth = 4.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(b.x + 5, b.y); ctx.lineTo(b.x + 13, b.y - 11); ctx.stroke();
      ctx.strokeStyle = fig; ctx.lineWidth = 2; ctx.stroke();
      solid(ctx, fig, p.ink, W_SMALL, () => ctx.ellipse(b.x, b.y + 1, 8, 4.8, 0, 0, TAU));
      solid(ctx, fig, p.ink, W_SMALL, () => ctx.arc(b.x, b.y, 3.6, 0, TAU));
      solid(ctx, c.color, p.ink, W_SMALL, () => ctx.arc(b.x + 14, b.y - 12, 3.4, 0, TAU));
    },
  },
  neu: {
    // Kiosk: Flachdach mit Markise in Kultfarbe
    altar(ctx, p, b, c) {
      hatch(ctx, p.ink, () => rect(ctx, b.x + 3, b.y + 3, 20, 15));
      solid(ctx, p.soil, p.ink, W_BIG, () => rect(ctx, b.x, b.y, 20, 15));
      ctx.strokeStyle = p.ink; ctx.lineWidth = W_INNER;
      ctx.beginPath(); rect(ctx, b.x, b.y - 1.5, 15, 9); ctx.stroke();
      for (let k = 0; k < 5; k++) {
        ctx.fillStyle = k % 2 ? p.paper : c.color;
        ctx.fillRect(b.x - 10 + k * 4, b.y + 7.5, 4, 4);
      }
      ctx.lineWidth = W_SMALL; ctx.strokeRect(b.x - 10, b.y + 7.5, 20, 4);
    },
    // Versammlungshalle: Flachdach mit Brüstung, Oberlichter, Kultzeichen auf dem Dach
    tempel(ctx, p, b, c) {
      solid(ctx, tone(p.soil, p.paper, 0.5), p.ink, W_INNER, () => rect(ctx, b.x, b.y + 4, 76, 50));
      ctx.strokeStyle = tone(p.soil, p.ink, 0.25); ctx.lineWidth = W_INNER;
      ctx.beginPath(); for (let k = -3; k <= 3; k++) { ctx.moveTo(b.x + k * 10, b.y + 22); ctx.lineTo(b.x + k * 10, b.y + 29); } ctx.stroke();
      hatch(ctx, p.ink, () => rect(ctx, b.x + 6, b.y + 6, 58, 36));
      solid(ctx, p.soil, p.ink, W_BIG, () => rect(ctx, b.x, b.y, 58, 36));
      solid(ctx, tone(p.soil, p.paper, 0.25), p.ink, W_INNER, () => rect(ctx, b.x, b.y, 51, 29));
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
        if (i === 1) continue;
        solid(ctx, p.stone, p.ink, W_INNER, () => rect(ctx, b.x - 16 + i * 16, b.y - 7 + j * 14, 10, 7));
      }
      solid(ctx, c.color, p.ink, W_BIG, () => ctx.arc(b.x, b.y, 9, 0, TAU));
      drawSigil(ctx, c.sigil, b.x, b.y, 6.5, p.ink);
    },
    // Leuchtsäule: runder Sockel, Säule in Kultfarbe, sehr langer Schatten
    statue(ctx, p, b, c) {
      hatch(ctx, p.ink, () => capsule(ctx, b.x, b.y, 6, 46));
      solid(ctx, p.stone, p.ink, W_BIG, () => ctx.arc(b.x, b.y, 11, 0, TAU));
      ctx.strokeStyle = p.ink; ctx.lineWidth = W_INNER;
      ctx.beginPath(); ctx.arc(b.x, b.y, 8, 0, TAU); ctx.stroke();
      solid(ctx, c.color, p.ink, W_BIG, () => ctx.arc(b.x, b.y, 5.5, 0, TAU));
      ctx.fillStyle = p.paper; ctx.beginPath(); ctx.arc(b.x - 1.8, b.y - 1.8, 1.8, 0, TAU); ctx.fill();
    },
  },
};

export function drawSigil(ctx, sigil, x, y, r, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sigil.rot);
  ctx.strokeStyle = color; ctx.fillStyle = color;
  ctx.lineWidth = r * 0.18; ctx.lineCap = 'round';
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

// Wimpel in Kultfarbe je Ausstattungsstufe (4 bzw. 8), fest um das Gebäude.
// Der Platz oben rechts (-45°) bleibt für das Banner frei.
const BANNER_ANGLE = -Math.PI / 4;
function pennants(ctx, p, b, c, r) {
  const n = b.level * 4;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + (n === 4 ? Math.PI / 4 : 0);
    if (Math.abs(Math.cos(a - BANNER_ANGLE) - 1) < 1e-6) continue;
    const x = b.x + Math.cos(a) * r, y = b.y + Math.sin(a) * r;
    solid(ctx, c.color, p.ink, W_INNER, () => { ctx.moveTo(x, y - 9); ctx.lineTo(x + 8, y - 6.5 + (i % 2 ? 1 : -1)); ctx.lineTo(x, y - 4); ctx.closePath(); });
    ctx.strokeStyle = p.ink; ctx.lineWidth = W_SMALL;
    ctx.beginPath(); ctx.moveTo(x, y - 10); ctx.lineTo(x, y + 1); ctx.stroke();
  }
}

// Alles Unbewegte eines Gebäudes: Kraftort-Ring, Bau, Wimpel, Banner
function drawBody(ctx, state, b, c, p, r) {
  if (b.kraft) {
    // Kraftort: Papierring mit geschnitzten Strahlen
    inkStroke(ctx, p.ink, p.paper, 2.2, () => ctx.arc(b.x, b.y, r + 10, 0, TAU));
    ctx.strokeStyle = p.ink; ctx.lineWidth = W_SMALL;
    ctx.beginPath();
    for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; ctx.moveTo(b.x + Math.cos(a) * (r + 14), b.y + Math.sin(a) * (r + 14)); ctx.lineTo(b.x + Math.cos(a) * (r + 19), b.y + Math.sin(a) * (r + 19)); }
    ctx.stroke();
  }
  BUILDING_DRAW[state.epoch][b.type](ctx, p, b, c);
  if (b.level > 0) pennants(ctx, p, b, c, r + 2);
  // Banner mit dem Zeichen des Kults (die Halle der Neuzeit trägt es auf dem Dach)
  if (!(b.type === 'tempel' && state.epoch === 'neu')) {
    const bx = b.x + Math.cos(BANNER_ANGLE) * (r + 2), by = b.y + Math.sin(BANNER_ANGLE) * (r + 2);
    solid(ctx, c.color, p.ink, W_SMALL, () => ctx.arc(bx, by, 7, 0, TAU));
    drawSigil(ctx, c.sigil, bx, by, 5, p.ink);
  }
}

// Gebäude werden als Bild gemerkt und nur neu gezeichnet, wenn sich Stufe, Ort oder Besitzer ändern
const SPRITE_SCALE = 2;
const spriteCache = new Map();
export function clearBuildingCache() { spriteCache.clear(); }

function buildingSprite(state, b, c, p, r) {
  const key = `${state.epoch}|${b.type}|${b.level}|${b.kraft ? 1 : 0}|${b.cid}|${c.color}|${b.x}|${b.y}`;
  let e = spriteCache.get(b.id);
  if (e && e.key === key) return e;
  if (spriteCache.size > 300) spriteCache.clear();
  const half = r + 32;
  const cv = document.createElement('canvas');
  cv.width = cv.height = half * 2 * SPRITE_SCALE;
  const ctx = cv.getContext('2d');
  ctx.setTransform(SPRITE_SCALE, 0, 0, SPRITE_SCALE, (half - b.x) * SPRITE_SCALE, (half - b.y) * SPRITE_SCALE);
  drawBody(ctx, state, b, c, p, r);
  e = { key, cv, half };
  spriteCache.set(b.id, e);
  return e;
}

// Lebendig bleiben nur die Flammen von Feuerstelle und Schrein
const FLAME = { stamm: [0, 0, 1], mittel: [0, 11, 0.5] };

export function drawBuilding(ctx, state, b, t, zoom, selected) {
  const c = state.cults[b.cid];
  const p = PALETTES[state.epoch];
  const r = FOOTPRINT[b.type];
  if (b.id < 0) drawBody(ctx, state, b, c, p, r);  // Bauvorschau
  else {
    const e = buildingSprite(state, b, c, p, r);
    ctx.drawImage(e.cv, b.x - e.half, b.y - e.half, e.half * 2, e.half * 2);
  }
  const f = b.type === 'altar' && FLAME[state.epoch];
  if (f) drawFlame(ctx, p, b.x + f[0], b.y + f[1], f[2], t);
  if (selected) {
    ctx.setLineDash([6 / zoom, 5 / zoom]);
    inkStroke(ctx, p.ink, p.paper, 2 / zoom, () => ctx.arc(b.x, b.y, r + 24, 0, TAU));
    ctx.setLineDash([]);
  }
}
