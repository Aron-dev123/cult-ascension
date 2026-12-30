// Kleine Helfer der Oberfläche: Zahlen, Texte, Knöpfe und ein sparsamer DOM-Abgleich.
import { icon } from './icons.js';

export const $ = (id) => document.getElementById(id);
// Maskiert Text für HTML und setzt nebenbei deutsche Schlusszeichen: „so“
export const esc = (s) => String(s).replace(/„([^"“”]*)"/g, '„$1“').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const fmt = (n) => (n >= 10000 ? `${(n / 1000).toFixed(0)}k` : n >= 1000 ? `${(n / 1000).toFixed(1).replace('.', ',')}k` : `${Math.floor(n)}`);
export const dec = (n, d = 1) => n.toFixed(d).replace(/\.0+$/, '').replace('.', ',');
export const pct = (v) => `${Math.round(v * 100)} %`;
export const sign = (n) => `${n < 0 ? '−' : '+'}${dec(Math.abs(n))}`;
export const mmss = (sec) => `${Math.floor(Math.max(0, sec) / 60)}:${String(Math.floor(Math.max(0, sec) % 60)).padStart(2, '0')}`;
export const reduced = () => document.body.classList.contains('ruhig');

const data = (o) => Object.entries(o || {}).filter(([, v]) => v !== undefined && v !== null).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('');
// Knopf. why = Grund, warum es gerade nicht geht (bleibt antippbar und sagt es dann).
export const btn = (act, label, { cls = '', why = null, sub = '', ic = '', key = '', ...d } = {}) =>
  `<button class="btn ${cls}${why ? ' off' : ''}" data-act="${act}"${data(d)}${why ? ` data-why="${esc(why)}" aria-disabled="true"` : ''}>${ic ? icon(ic, 'ink') : ''}<span>${label}${sub ? `<small>${sub}</small>` : ''}</span>${key ? `<kbd>${key}</kbd>` : ''}</button>`;
// Aktionskachel in Karten: Symbol links, Name und Folge rechts
export const tile = (act, ic, label, sub, { why = null, cls = '', key = '', ...d } = {}) =>
  `<button class="tile ${cls}${why ? ' off' : ''}" data-act="${act}"${data(d)}${why ? ` data-why="${esc(why)}" aria-disabled="true"` : ''}><span class="win">${icon(ic)}</span><span><b>${label}</b><small>${why ? esc(why) : sub}</small></span>${key ? `<kbd>${key}</kbd>` : ''}</button>`;
export const tag = (ic, text, cls = '') => `<span class="tag ${cls}">${ic ? icon(ic, 'ink') : ''}${text}</span>`;
export const cost = (n, kind = 'opfer') => `<span class="cost">${n}${icon(kind, 'ink')}</span>`;
export const head = (title, sub = '', art = '') => `<header class="ph">${art}<div><h3${title.length > 19 ? ' class="long"' : ''}>${title}</h3>${sub ? `<p>${sub}</p>` : ''}</div></header>`;

// Gleicht den Inhalt von el an html an. Unverändertes bleibt stehen, damit Rollstand,
// Fokus und Klapp-Animationen nicht bei jeder Zahl neu beginnen.
export function morph(el, html) {
  if (el._html === html) return false;
  el._html = html;
  const t = document.createElement('template');
  t.innerHTML = html;
  patch(el, t.content);
  return true;
}
function patch(a, b) {
  const A = [...a.childNodes], B = [...b.childNodes];
  for (let i = 0; i < Math.max(A.length, B.length); i++) {
    const x = A[i], y = B[i];
    if (!y) x.remove();
    else if (!x) a.appendChild(y);
    else if (x.nodeName !== y.nodeName || x.dataset?.k !== y.dataset?.k) a.replaceChild(y, x);
    else if (x.nodeType !== 1) { if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; } else if (x.dataset.keep === undefined) {
      for (const at of [...x.attributes]) if (!y.hasAttribute(at.name)) x.removeAttribute(at.name);
      for (const at of y.attributes) if (x.getAttribute(at.name) !== at.value) x.setAttribute(at.name, at.value);
      patch(x, y);
    }
  }
}
