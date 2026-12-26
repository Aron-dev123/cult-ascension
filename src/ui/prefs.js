// Vorlieben der Oberfläche, die nicht zum Klang gehören: Vibration, weniger Bewegung und
// welche Hinweise auf diesem Gerät schon gelernt sind.
const KEY = 'cult-ascension-ui';
export function loadPrefs() {
  let o = {};
  try { o = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* Standard */ }
  return { vibration: o.vibration !== false, ruhig: o.ruhig ?? matchMedia('(prefers-reduced-motion: reduce)').matches, learned: { ...o.learned } };
}
export function savePrefs(p) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* gilt bis zum Neuladen */ } applyPrefs(p); }
export const applyPrefs = (p) => document.body.classList.toggle('ruhig', p.ruhig);
export const buzz = (p, pattern) => { if (p.vibration) try { navigator.vibrate?.(pattern); } catch { /* Gerät ohne Vibration */ } };
