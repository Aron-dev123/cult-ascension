// Fester Teil der Oberfläche: Kopfzeile, Meldungen, Ansagen, Infofeld, Vollbild-Ebene.
import { TIERS, CLOCK } from '../core/config.js';
import { riseClaim, riseStatus, incomeOf } from '../core/info.js';
import { named } from '../core/data/epochs.js';
import { dayPhase, isNight, nightness, untilMorning, isEclipse, longNight } from '../core/clock.js';
import { $, esc, fmt, morph, mmss, sign, btn } from './dom.js';
import { icon } from './icons.js';
import { cultSigil } from './sigil.js';
import { applySkin, isWide } from './skin.js';
import { mountTitle, unmountTitle } from './title.js';

export const RES = {
  followers: ['anhaenger', 'Anhänger', 'Menschen, die an dich glauben. Sie bringen Opfergaben, Einfluss und den Aufstieg.'],
  offerings: ['opfer', 'Opfergaben', 'Damit baust und schenkst du. Sie wachsen mit Anhängern und ihrem Glauben.'],
  influence: ['einfluss', 'Einfluss', 'Bezahlt Wunder, Pakte und den Thron. {statue.plural} bringen am meisten.'],
};
export const dots = (n, on, cls = '') => `<span class="pips ${cls}">${Array.from({ length: n }, (_, k) => `<i class="${k < on ? 'on' : ''}"></i>`).join('')}</span>`;

// Was bis zum nächsten Rang fehlt. Neben Uhr und Werten ist wenig Platz: Erst fällt das „noch" weg, dann wird aus dem Wort das Symbol.
function gapLine(n, to) {
  const W = window.innerWidth, tall = window.innerHeight > W;
  if (W >= (tall ? 400 : 740)) return `noch ${n} Anhänger ${to}`;
  return tall && W >= 375 ? `${n} Anhänger ${to}` : `noch ${n} <span class="souls">${icon('anhaenger')}</span>  ${to}`;
}

// Ein Doppeltipp gilt einmal: Der zweite Tipp träfe sonst ungelesen, was eben erst unter dem Finger erschienen ist.
// Wer denselben Knopf schnell hintereinander drückt (Würfel, Tempo), meint es so, außer bei diesen, die etwas kosten.
const TWICE = { ms: 350, px: 40 }, COSTLY = new Set(['duel-move', 'upgrade', 'gift', 'feast', 'choose', 'offer-pact']);

export class Hud {
  constructor(onAction) {
    this.last = {}; this.queue = []; this.shown = []; this.banners = []; this.note = null;
    // Alle Knöpfe laufen über eine Stelle. Gesperrte Knöpfe sagen, warum sie gesperrt sind.
    document.body.addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]');
      if (!b || b.disabled || (e.detail && this.echo(e.clientX, e.clientY, e.timeStamp, b))) return;
      if (b.dataset.why) onAction('blocked', { why: b.dataset.why });
      else onAction(b.dataset.act, b.dataset, b);
    });
    document.body.addEventListener('input', (e) => { const b = e.target.closest('[data-in]'); if (b) onAction('input', { name: b.dataset.in, value: b.type === 'checkbox' ? b.checked : b.value }, b); });
    $('b-menu').innerHTML = icon('menue');
    $('b-clock').innerHTML = `<svg viewBox="-24 -24 48 48" aria-hidden="true"><path d="M-21 6A21 21 0 0 1 21 6z" fill="#120a22"/><g class="disc"><circle r="19.5" fill="#241a3a"/><path d="M-19.5 0A19.5 19.5 0 0 1 19.5 0z" fill="#ffc436"/>
      <circle cy="-10" r="5.4" fill="#fffdf0"/>${Array.from({ length: 7 }, (_, k) => { const a = Math.PI + (k + 0.5) / 7 * Math.PI; return `<path d="M${Math.cos(a) * 14.6} ${Math.sin(a) * 14.6}L${Math.cos(a) * 18} ${Math.sin(a) * 18}" stroke="#fffdf0" stroke-width="2"/>`; }).join('')}
      <circle cy="10" r="5.4" fill="#e8e4ff"/><circle cx="2.4" cy="8.2" r="1.7" fill="#b9b2dc"/><circle cx="-2.6" cy="12.6" r=".9" fill="#b9b2dc"/>${[[-9, 7], [-13, 3.4], [9, 6], [13, 4], [-6, 15], [7, 14.6]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".9" fill="#fff3c4"/>`).join('')}</g>
      <path d="M-24 -24H24V24H-24zM-20 5A20 20 0 0 1 20 5z" fill="var(--mid)" fill-rule="evenodd"/><path d="M-20 5A20 20 0 0 1 20 5z" fill="none" stroke="#120a22" stroke-width="1.6"/><path d="M-20 5.8H20" stroke="var(--warm)" stroke-width="1.2" stroke-dasharray="1.4 2.6"/></svg><span id="clock-t"></span>`;
    for (const k in RES) $(`r-${k}`).innerHTML = `${icon(RES[k][0])}<b>0</b>`;
  }

  // Kam dieser Tipp zu schnell nach dem letzten an derselben Stelle? on = Knopf oder null für die Karte
  // at = Zeit der Berührung selbst: Auf trägen Geräten kommt sie erst später hier an
  echo(x, y, at, on = null) {
    const l = this.tap, key = on ? JSON.stringify({ ...on.dataset }) : '';
    if (l && at - l.at < TWICE.ms && Math.hypot(x - l.x, y - l.y) < TWICE.px && (key !== l.key || COSTLY.has(on?.dataset.act))) return true;
    this.tap = { at, x, y, key };
    return false;
  }

  set(key, value, fn) { if (this.last[key] !== value) { this.last[key] = value; fn(value); } }

  setChip(k, value) {
    this.set(k, fmt(value), (v) => {
      const el = $(`r-${k}`), old = this.last[k + 'n'];
      el.querySelector('b').textContent = v;
      // Größere Sprünge falten die Zahl um, kleine Schritte bleiben ruhig
      if (old !== undefined && Math.abs(value - old) >= Math.max(3, old * 0.04)) { const b = el.querySelector('b'); b.classList.remove('falt'); void b.offsetWidth; b.classList.add('falt'); }
      if (old !== undefined && value > old + 0.5) { el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse'); }
    });
    this.last[k + 'n'] = value;
  }

  update(state, ui) {
    const me = state.cults[0];
    applySkin(state.epoch);
    for (const k in RES) this.setChip(k, me[k]);
    const tier = TIERS[me.tier], next = TIERS[me.tier + 1], goal = next && Number.isFinite(next.at) ? next.at : null;
    let k = 1, line = 'Höchster Rang';
    if (me.leader.dead > 0) { line = `Wiederkehr in ${Math.ceil(me.leader.dead)} s`; k = 0; }
    else if (goal) { const left = Math.ceil(goal - me.followers); k = (me.followers - tier.at) / (goal - tier.at); line = left > 0 ? gapLine(left, `bis ${next.name}`) : `gleich ${next.name}`; }
    else if (me.rise) { const s = riseStatus(state, 0); k = s.p / 100; line = `Erhebung ${Math.floor(s.p)} %`; }
    else if (me.tier < TIERS.length - 1) { const c = riseClaim(state, 0), f = c.items.find((i) => i.id === 'followers'); k = Math.min(1, f.have / f.need); line = c.ok ? 'Bereit für den Thron' : f.ok ? `Netz: ${c.items.find((i) => i.id === 'net').have} von ${c.items.find((i) => i.id === 'net').need} Orten` : gapLine(f.need - f.have, 'zum Thron'); }
    this.set('tier', `${tier.name}|${me.lives}`, () => { $('tier-label').innerHTML = `${tier.name}<span class="souls" title="Seelenfunken">${icon('seele').repeat(Math.max(0, me.lives))}</span>`; });
    this.set('line', line, (v) => { $('tier-next').innerHTML = v; });
    const on = Math.round(Math.max(0, Math.min(1, k)) * 26);
    this.set('emblem', `${on}|${me.tier}|${me.color}`, () => { $('emblem').innerHTML = `${cultSigil(me, me.tier)}<svg class="prog" viewBox="-50 -50 100 100">${Array.from({ length: 26 }, (_, q) => { const a = (q / 26) * Math.PI * 2 - Math.PI / 2; return `<circle cx="${(Math.cos(a) * 45.5).toFixed(1)}" cy="${(Math.sin(a) * 45.5).toFixed(1)}" r="3" class="${q < on ? 'on' : ''}"/>`; }).join('')}</svg>`; });
    // Tagesscheibe: oben im Fenster steht, was gerade am Himmel ist
    const dark = isEclipse(state) || longNight(state), ph = dark ? 0.75 : dayPhase(state);
    this.set('disc', Math.round((ph - 0.25) * 180) * 2, (d) => { $('b-clock').querySelector('.disc').style.transform = `rotate(${d}deg)`; });
    this.set('clock', dark ? 'dunkel' : isNight(state) ? 'Nacht' : ph < CLOCK.nightFrom * 0.35 ? 'Morgen' : ph > CLOCK.nightFrom * 0.8 ? 'Abend' : 'Tag', (v) => { $('clock-t').textContent = v; });
    this.set('night', nightness(state) > 0.5, (v) => document.body.classList.toggle('nacht', v));
    this.set('speed', ui.paused ? 'pause' : `tempo${ui.speed}`, (v) => { $('b-speed').innerHTML = icon(v); $('b-speed').setAttribute('aria-label', ui.paused ? 'Weiter' : `Tempo ${ui.speed}`); document.body.classList.toggle('pausiert', ui.paused); });
    const tabs = { me: ui.sheet === 'me', build: ui.sheet === 'build' || ui.build, powers: ui.sheet === 'powers' || ui.target, cults: ui.sheet === 'cults' || ui.selLeader !== null };
    for (const id in tabs) this.set(`t-${id}`, !!tabs[id], (v) => $(`b-${id}`).classList.toggle('on', v));
    this.set('t-preach', me.leader.dead > 0, (v) => $('b-preach').classList.toggle('locked', v));
    this.set('t-lock', !me.unlocked.powers.length, (v) => $('b-powers').classList.toggle('locked', v));
    for (const [id, set] of [['build', ui.fresh.buildings], ['powers', ui.fresh.powers], ['me', ui.fresh.me]]) this.set(`f-${id}`, set.size > 0, (v) => $(`b-${id}`).classList.toggle('fresh', v));
    if (this.note) this.showNote(state, this.note);
    this.tickToasts();
  }

  // Zettel unter den Werten: Bedeutung und Ertrag je Minute
  showNote(state, what) {
    this.note = what;
    const el = $('note');
    if (!what) { el.classList.add('hidden'); return; }
    if (what === 'clock') {
      const night = isNight(state), dark = isEclipse(state) || longNight(state);
      const left = night ? untilMorning(state) : Math.max(0, CLOCK.nightFrom - dayPhase(state)) * CLOCK.dayLength;
      const rule = state.epoch === 'stamm' ? 'Nachts sinkt der Glaube in dunklen Orten.' : 'Nachts ziehen Kulte mit Laternen durchs Land.';
      morph(el, `<b>${dark ? 'Dunkelheit' : night ? 'Nacht' : 'Tag'}</b><span class="num">${longNight(state) ? '' : `noch ${mmss(dark && isEclipse(state) ? state.eclipse - state.time : left)}`}</span><p>${dark ? 'Solange es dunkel ist, kosten Wunder die Hälfte.' : rule}</p>`);
    } else {
      const [ic, name, text] = RES[what], r = incomeOf(state, 0)[what] * 60;
      morph(el, `${icon(ic, 'ink')}<b>${name}</b><span class="num ${r < -0.05 ? 'bad' : r > 0.05 ? 'good' : ''}">${Math.abs(r) <= 0.05 ? 'bleibt gleich' : `${sign(Math.abs(r) < 10 ? r : Math.round(r))} je Minute`}</span><p>${named(text, state.epoch)}</p>`);
    }
    el.classList.remove('hidden');
  }
  // Die Uhr läuft ab dem Antippen: update() frischt den offenen Zettel laufend auf und darf sie nicht neu stellen
  toggleNote(state, what) {
    this.showNote(state, this.note === what ? null : what);
    clearTimeout(this.noteT);
    if (this.note) this.noteT = setTimeout(() => this.showNote(state, null), 6000);
  }

  // ---------- Meldungen: höchstens zwei zugleich, Gleiches wird gezählt ----------
  // now = Antwort auf eine Berührung: kommt sofort und verdrängt notfalls die älteste Meldung
  toast(text, kind = 'info', ic = '', now = false) {
    const same = [...this.shown, ...this.queue].find((t) => t.text === text);
    if (same) { same.n++; if (same.el?.isConnected) { same.el.querySelector('em').textContent = `×${same.n}`; same.until += 800; } return; }
    const t = { text, kind, ic, now, n: 1, over: this.overlayOpen };
    if (now) { this.queue.unshift(t); while (this.shown.length >= this.room) this.shown.shift().el.remove(); } else this.queue.push(t);
    // Bei Andrang zählt das Wichtige: Nebensachen fallen heraus
    while (this.queue.length > 4) { const i = this.queue.findIndex((t) => t.kind === 'info'); this.queue.splice(i < 0 ? 1 : i, 1); }
    this.tickToasts();
  }
  // Eine Meldung statt zwei, wenn oben schon viel steht: Hinweis, Angebot oder zwei Erhebungen über einer offenen Karte
  get room() { return document.querySelector('#note:not(.hidden), #coach:not(.hidden), #offer:not(.hidden), :is(.paneled, .deciding) #risebar:not(.hidden) .rise + .rise') && !isWide() ? 1 : 2; }
  tickToasts() {
    const now = performance.now(), room = this.room;
    for (const t of this.shown) if (now > t.until && !t.out) { t.out = true; t.el.classList.add('out'); setTimeout(() => { t.el.remove(); this.shown = this.shown.filter((o) => o !== t); }, 260); }
    // Über einem Vollbild erscheint nur, was dort ausgelöst wurde. Der Rest wartet, bis die Karte wieder zu sehen ist.
    const over = this.overlayOpen;
    for (const t of this.shown) if (t.over !== over && !t.out) { t.el.remove(); this.shown = this.shown.filter((o) => o !== t); if (!t.over) this.queue.unshift(t); }
    // Eben ist es enger geworden: Die Antwort auf eine Berührung bleibt stehen, anderes wartet noch einmal
    while (this.shown.length > room) { const i = this.shown.findLastIndex((t) => !t.now), [t] = this.shown.splice(Math.max(0, i), 1); t.el.remove(); if (!t.out && !t.now) this.queue.unshift(t); }
    while (this.shown.length < room) {
      const i = this.queue.findIndex((t) => t.over === over); if (i < 0) break;
      const [t] = this.queue.splice(i, 1);
      t.el = document.createElement('div');
      t.el.className = `toast sheet ${t.kind}`;
      t.el.innerHTML = `${t.ic ? icon(t.ic, 'ink') : ''}<span>${esc(t.text)}</span><em>${t.n > 1 ? `×${t.n}` : ''}</em>`;
      $('toasts').appendChild(t.el);
      t.until = now + (1900 + t.text.length * 42) * (this.queue.length > 1 ? 0.7 : 1);
      this.shown.push(t);
    }
  }

  // ---------- Große Ansagen, eine nach der anderen ----------
  banner(big, small = '', art = '', cls = '') {
    this.banners.push({ big, small, art, cls });
    if (this.banners.length === 1) this.nextBanner();
  }
  nextBanner() {
    const el = $('banner'), b = this.banners[0];
    clearTimeout(this.bannerT); this.bannerAt = performance.now();
    if (!b) { el.className = 'hidden'; return; }
    el.innerHTML = `<div class="band"></div>${b.art}<div><div class="big">${esc(b.big)}</div>${b.small ? `<div class="small">${esc(b.small)}</div>` : ''}</div>`;
    el.className = b.cls; void el.offsetWidth; el.classList.add('show');
    this.bannerT = setTimeout(() => this.endBanner(), this.banners.length > 1 ? 2400 : 3400);
  }
  endBanner() { this.banners.shift(); this.nextBanner(); }
  // Wer weitertippt, hat gelesen
  skipBanner() { if (this.banners.length && performance.now() - this.bannerAt > 700) this.endBanner(); }

  // ---------- Infofeld ----------
  showPanel(key, html) {
    const p = $('panel');
    if (this.panelKey !== key) {
      this.panelKey = key; p._html = null; p.innerHTML = '';
      clearTimeout(this.panelT); p.classList.remove('hidden', 'unfold', 'fold'); void p.offsetWidth; p.classList.add('unfold');
      document.body.classList.add('paneled');
    }
    p.classList.toggle('low', /class="place"/.test(html));
    morph(p, `<button class="close" data-act="close-panel" aria-label="Schließen">${icon('zu')}</button>${html}`);
  }
  hidePanel() {
    if (!this.panelKey) return;
    const p = $('panel'); this.panelKey = null; document.body.classList.remove('paneled');
    p.classList.remove('unfold'); p.classList.add('fold');   // klappt weg und ist sofort nicht mehr antippbar
    clearTimeout(this.panelT); this.panelT = setTimeout(() => p.classList.add('hidden'), 150);
  }

  // Paktangebot eines Rivalen: schmaler Streifen oben
  showOffer(state) {
    const el = $('offer'), o = state.pactOffer, key = o && state.time <= o.until && state.cults[o.from].alive ? o.from : null;
    this.set('offer', key, () => {
      el.classList.toggle('hidden', key === null);
      if (key === null) return;
      const c = state.cults[key];
      el.innerHTML = `<div class="mini">${cultSigil(c, 0)}</div><p><b>${esc(c.leaderName)}</b> bietet dir einen Pakt an: Ihr werbt euch niemanden mehr ab.</p><div class="row">${btn('pact-no', 'Ablehnen')}${btn('pact-yes', 'Annehmen', { cls: 'primary' })}</div>`;
    });
  }

  // Freie Kartenfläche in Bildschirmpunkten: dort soll das Wichtige stehen
  freeArea() {
    const W = window.innerWidth, H = window.innerHeight, a = { x0: 0, y0: $('top').offsetHeight, x1: W, y1: H }, rise = H > W ? $('risebar').offsetHeight : 0;
    a.y0 += rise;
    // Der Hinweis des Tutorials liegt oben über der Karte und fängt Tipps ab
    const tip = $('coach'), box = tip?.offsetParent; if (box && H > W) a.y0 = Math.max(a.y0, box.offsetTop + tip.offsetTop + tip.offsetHeight);
    const bar = $('bar').getBoundingClientRect();
    if (bar.height > bar.width) a.x0 = bar.right; else a.y1 = bar.top + 28;
    for (const id of ['panel', 'decision']) {
      const el = $(id); if (el.classList.contains('hidden') || el.classList.contains('fold')) continue;
      // offset… statt getBoundingClientRect: Mitten im Aufklappen stünde die Karte sonst scheinbar viel tiefer
      const r = { left: el.offsetLeft, top: el.offsetTop, width: el.offsetWidth }; if (!r.width) continue;
      if (r.left > W * 0.4) a.x1 = Math.min(a.x1, r.left); else if (r.top > H * 0.3) a.y1 = Math.min(a.y1, r.top);
    }
    return a;
  }

  // ---------- Vollbild-Ebene ----------
  overlay(html, { cls = '', epoch = document.body.dataset.epoch, cult = null } = {}) {
    const o = $('overlay'), fresh = this.overlayKey !== cls + (html.match(/data-screen="(\w+)"/)?.[1] ?? '');
    this.overlayKey = cls + (html.match(/data-screen="(\w+)"/)?.[1] ?? '');
    applySkin(epoch);
    if (fresh) { o._html = null; o.innerHTML = ''; }
    o.className = cls;
    document.body.classList.add('over');
    morph(o, html);
    if (fresh) o.scrollTop = 0;
    const scene = $('title-scene');
    document.body.classList.toggle('titled', !!scene);
    if (scene) { if (fresh) mountTitle(scene, epoch, cult); } else unmountTitle();
  }
  closeOverlay() { const o = $('overlay'); o.className = 'hidden'; o._html = null; o.innerHTML = ''; this.overlayKey = null; document.body.classList.remove('titled', 'over'); unmountTitle(); }
  get overlayOpen() { return !$('overlay').classList.contains('hidden'); }
}
