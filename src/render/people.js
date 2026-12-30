// Menschen auf der Karte: wer in welchem Ort was tut, und die Wanderer dazwischen. Die Figuren selbst zeichnet figures.js.
import { hash2 } from '../core/rng.js';
import { unaffiliated } from '../core/state.js';
import { sectorAt } from './territory.js';
import { figureSprite, folkFrame, variantOf } from './figures.js';
import { layoutOf } from './villages.js';

export const figure = (epoch, color, night) => figureSprite(epoch, 0, 'raise', 0, color, night, 5);
const DOING = ['stand', 'stand', 'wave', 'sit', 'raise', 'carry', 'hammer', 'bow', 'hoe', 'point'], FREE = ['stand', 'sit', 'stand', 'hammer', 'carry', 'hoe', 'stand', 'sleep'];
export function drawPeople(ctx, state, s, info, t, night) {
  const { spots } = layoutOf(s), used = new Set(), list = [], res = ctx.getTransform().a > 2.4 ? 3.6 : 2.6, dark = night > 0.5;
  const crowd = (cid, n, mine, color) => {
    for (let q = 0, i = 0; q < spots.length && i < n; q++) {
      if (used.has(q) || !mine(spots[q])) continue;
      used.add(q); const seed = s.id * 53 + q * 7 + (cid ?? 9) * 3, h = hash2(seed, 2, 8); let { x, y } = spots[q], pose = (color ? DOING : FREE)[Math.floor(h * (color ? 10 : 8))], flip = hash2(seed, 3, 8) < 0.5;
      if (h > 0.62 || pose === 'carry') { // geht zwischen zwei freien Stellen hin und her
        const to = spots.find((o, j) => !used.has(j) && Math.hypot(o.x - x, o.y - y) < 24 && mine(o));
        if (to) { used.add(spots.indexOf(to)); const u = (t * 0.045 + hash2(seed, 4, 8)) % 1, v = u < 0.42 ? u / 0.42 : u < 0.5 ? 1 : u < 0.92 ? 1 - (u - 0.5) / 0.42 : 0, go = v > 0 && v < 1, back = u >= 0.5; flip = (to.x < x) !== back; x += (to.x - x) * v; y += (to.y - y) * v; pose = go ? (pose === 'carry' && !back ? 'carry' : 'walk') : 'stand'; } else if (pose === 'carry') pose = 'stand';
      }
      list.push([s.x + x, s.y + y - 5, color, variantOf(seed), pose, folkFrame(pose, t, seed), flip]); i++;
    }
  };
  for (const p of info.parts) crowd(p.cid, Math.min(12, Math.ceil(s.f[p.cid] / 5)), (q) => sectorAt(info.parts, q.a) === p, state.cults[p.cid].color);
  crowd(null, Math.min(5, Math.ceil(unaffiliated(s) / 10)), () => true, null);
  list.sort((a, b) => a[1] - b[1]);
  for (const [x, y, c, v, pose, f, flip] of list) figureSprite(state.epoch, v, pose, f, c, dark, res).put(ctx, x, y, 0.9, flip);
}

export function drawWanderer(ctx, w, state, pal, t, night) {
  const c = w.cid === null ? null : state.cults[w.cid].color, pose = w.kind === 'fluechtling' ? 'carry' : 'walk';
  figureSprite(state.epoch, variantOf(w.id * 13), pose, folkFrame(pose, t, w.id), c, night > 0.5, ctx.getTransform().a > 2.4 ? 3.6 : 2.6).put(ctx, w.x, w.y, 1.1, w.face < 0);
}
