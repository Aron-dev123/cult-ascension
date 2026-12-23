// Bewegung: gerade Linien, Wasser bremst, Brücken nicht; gebrochene Wege bremsen Anführer.
import { SIM, ROADS, POWERS } from './config.js';
import { isWater, roadPoint, roadDistance } from './world.js';

const onBridge = (state, x, y) => state.roads.some((r) => r.bridge && r.cut <= state.time && roadDistance(r, x, y) <= ROADS.bridgeRange);

const waterSlow = (state, x, y) => (isWater(state.seed, x, y) && !onBridge(state, x, y) ? SIM.waterSlow : 1);

// Bruchstelle eines unterbrochenen Wegs (Mitte der Straße)
export const cutPoint = (r) => roadPoint(r, 0.5);

export function cutSlow(state, x, y) {
  for (const r of state.roads) {
    if (r.cut <= state.time) continue;
    const p = cutPoint(r);
    if (Math.hypot(p.x - x, p.y - y) <= POWERS.wegbruch.slowRange) return POWERS.wegbruch.slow;
  }
  return 1;
}

// Rückgabe true, wenn das Ziel erreicht ist
export function moveToward(state, obj, tx, ty, speed, dt) {
  const dx = tx - obj.x, dy = ty - obj.y;
  const d = Math.hypot(dx, dy);
  const stepLen = speed * waterSlow(state, obj.x, obj.y) * dt;
  if (d <= stepLen) { obj.x = tx; obj.y = ty; return true; }
  obj.x += (dx / d) * stepLen;
  obj.y += (dy / d) * stepLen;
  if (Math.abs(dx) > 1) obj.face = dx > 0 ? 1 : -1;
  return false;
}
