// Uhr: Tag und Nacht als Spielregel. Grafik, Predigt und Glaube lesen genau diese Werte.
import { CLOCK } from './config.js';

export const DAY_LENGTH = CLOCK.dayLength;

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

// Phase 0 = Morgen, 0.25 Mittag, 0.5 Abend, 0.75 Mitternacht
export const dayPhase = (state) => state.phase;

// Tempo der Uhr: Nachts bremsen das Omen „naechte" und der Wolfswinter.
function clockRate(state) {
  if (state.phase < CLOCK.nightFrom) return 1;
  let r = 1;
  if (state.omens.includes('naechte')) r *= CLOCK.omenNight;
  if (state.winter > state.time) r *= CLOCK.winterNight;
  return r;
}

export function tickClock(state, dt) {
  state.phase = (state.phase + (dt * clockRate(state)) / DAY_LENGTH) % 1;
  // Die lange Nacht zieht langsam herauf und weicht langsam
  const want = longNight(state) ? 1 : 0;
  if (state.dark !== want) state.dark = clamp01(state.dark + Math.sign(want - state.dark) * dt / CLOCK.fade);
}

// Dritter Akt einer Erhebung: Die Sonne geht nicht mehr auf.
export const longNight = (state) => state.cults.some((c) => c.alive && c.rise?.act === 2);

export const isEclipse = (state) => state.eclipse > state.time;

// 0 = heller Tag, 1 = tiefe Nacht
export function nightness(state) {
  const base = clamp01((-Math.sin(state.phase * Math.PI * 2) - 0.25) / 0.6);
  return Math.max(base, eclipseDepth(state), state.dark);
}

function eclipseDepth(state) {
  if (!isEclipse(state)) return 0;
  return clamp01(Math.min(state.eclipse - state.time, state.time - state.eclipseFrom) / CLOCK.fade);
}

export const isNight = (state) => nightness(state) >= 0.5;

// Finsternis und lange Nacht: Wunder kosten alle die Hälfte
export const darkHours = (state) => isEclipse(state) || longNight(state);

// Sekunden bis zum nächsten Morgen beim jetzigen Tempo der Uhr
export function untilMorning(state) {
  const day = Math.max(0, CLOCK.nightFrom - state.phase);
  const night = 1 - Math.max(state.phase, CLOCK.nightFrom);
  let rate = 1;
  if (state.omens.includes('naechte')) rate *= CLOCK.omenNight;
  if (state.winter > state.time) rate *= CLOCK.winterNight;
  return (day + night / rate) * DAY_LENGTH;
}
