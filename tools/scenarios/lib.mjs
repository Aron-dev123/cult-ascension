// Hilfen für Browser-Szenarien: tippen, prüfen, Bildschirme begutachten, Spielstände bauen.
export async function tapWorld(page, v, x, y) {
  const [sx, sy] = await page.evaluate(([x, y]) => {
    const c = window.__game.cam;
    return [(x - c.x) * c.zoom + c.w / 2, (y - c.y) * c.zoom + c.h / 2];
  }, [x, y]);
  if (v.hasTouch) await page.touchscreen.tap(sx, sy); else await page.mouse.click(sx, sy);
}

export async function press(page, v, selector) {
  const el = page.locator(selector).first();
  if (v.hasTouch) await el.tap({ timeout: 6000 }); else await el.click({ timeout: 6000 });
}

// Gesperrte Knöpfe melden sich als „disabled“, sollen aber antippbar sein und den Grund nennen
export const pressLocked = (page, selector) => page.locator(selector).first().dispatchEvent('click');

export const startSettlement = (page) => page.evaluate(() => {
  const st = window.__game.state; const s = st.settlements[st.startSettlement]; return { x: s.x, y: s.y, id: s.id };
});

// Harte Prüfung: Was nicht stimmt, bricht das Szenario mit klarer Meldung ab.
export function soll(cond, text) { if (!cond) throw new Error(`FEHLGESCHLAGEN: ${text}`); }
export const wait = (page, ms) => page.waitForTimeout(ms);
export const seen = (page, sel) => page.locator(sel).first().isVisible();
// Warten, bis eine Bedingung im Spiel gilt (Rückgabe: ob sie eingetreten ist)
export const until = (page, fn, arg, timeout = 8000) => page.waitForFunction(fn, arg, { timeout, polling: 100 }).then(() => true, () => false);
// Bildschirmgröße aus W und H (Handy) oder wie vorgegeben
export async function size(page, v, w = 375, h = 667) {
  if (v.isMobile) await page.setViewportSize({ width: +process.env.W || w, height: +process.env.H || h });
  await page.waitForTimeout(250);
}

// Eine Gemeinde mitten im Spiel. Alles läuft über den Zustand, wie ihn ein Spielstand hätte.
export const gemeinde = (page, o = {}) => page.evaluate(async (o) => {
  const st = window.__game.state, me = st.cults[0], { addFollowers } = await import('./src/core/state.js');
  const L = me.leader, near = [...st.settlements].sort((a, b) => Math.hypot(a.x - L.x, a.y - L.y) - Math.hypot(b.x - L.x, b.y - L.y));
  near.slice(0, o.orte ?? 1).forEach((s, k) => {
    s.pop = s.cap = o.pop ?? 180; for (const c in s.f) delete s.f[c];
    addFollowers(s, 0, o.anhaenger ?? 110); s.faith[0] = o.glaube ?? 62;
    if (o.rivale && k === 0) { addFollowers(s, 1, o.rivale); s.faith[1] = 40; }
    if (o.geweiht) { s.holy = 0; s.holyT = { 0: 20 }; }
  });
  me.offerings = o.gaben ?? 190; me.influence = o.einfluss ?? 140;
  if (o.rang !== undefined) { me.tier = o.rang; me.commandmentsOffered = 9; me.recruitAt = 1e9; }
  if (o.zeit) { st.time = o.zeit; st.phase = o.phase ?? (o.zeit % 360) / 360; }
  // Ruhe: kein Zufallsereignis in den nächsten Minuten und keine offene Entscheidung, die eine Karte verdeckt
  if (o.ruhe !== false) { st.next = { kind: 'pilger', sid: null, x: null, y: null, ready: false, ...st.next, at: st.time + 9999 }; if (st.decision && !['gebot', 'juenger'].includes(st.decision.kind)) st.decision = null; }
  return near.slice(0, o.orte ?? 1).map((s) => s.id);
}, o);

// Alle offenen Gebote und Jünger wählen (die Karten halten das Spiel an)
export async function waehlen(page, times = 6) {
  for (let i = 0; i < times; i++) {
    await page.waitForTimeout(120);
    await page.evaluate(() => { const d = window.__game.state.decision; if (d && ['gebot', 'juenger'].includes(d.kind)) window.__game.act('choose', { id: d.options[0].id }); });
  }
}

// ---------- Begutachtung eines Bildschirms ----------
// Findet, was sich messen lässt: kleine Schrift, kleine Tippflächen, abgeschnittener oder
// überdeckter Inhalt, zu wenig Kontrast, Emojis, ungewolltes Rollen. Rückgabe: Liste von Mängeln.
export async function gutachten(page) {
  const png = (await page.screenshot({ scale: 'css' })).toString('base64');
  return page.evaluate(async (png) => {
    const out = new Set(), W = innerWidth, H = innerHeight, vis = (e) => e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
    const name = (e) => `${e.tagName.toLowerCase()}${e.id ? `#${e.id}` : ''}${e.dataset?.act ? `[${e.dataset.act}${e.dataset.id ? `:${e.dataset.id}` : ''}]` : ''}${e.classList?.[0] ? `.${[...e.classList].join('.')}` : ''}`;
    const root = document.body.classList.contains('over') ? document.getElementById('overlay') : document.body.classList.contains('choosing') ? document.getElementById('decision') : document.body;
    // sichtbarer Ausschnitt eines Elements, begrenzt durch Rollflächen
    const clipOf = (e) => { let x0 = 0, y0 = 0, x1 = W, y1 = H; for (let p = e.parentElement; p; p = p.parentElement) { const o = getComputedStyle(p); if (/auto|scroll|hidden/.test(o.overflowY + o.overflowX)) { const r = p.getBoundingClientRect(); x0 = Math.max(x0, r.left); y0 = Math.max(y0, r.top); x1 = Math.min(x1, r.right); y1 = Math.min(y1, r.bottom); } } return { x0, y0, x1, y1 }; };
    const img = new Image(); img.src = `data:image/png;base64,${png}`; await img.decode();
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, W, H);
    const lum = (r, q, b) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(q) + 0.0722 * f(b); };
    const moving = (e) => { for (; e; e = e.parentElement) if (e.id !== 'banner' && e.getAnimations().some((a) => a.playState === 'running' && a.effect?.getTiming().iterations !== Infinity)) return true; return false; };
    const bn = document.querySelector('#banner:not(.hidden)')?.getBoundingClientRect(), hides = (r, p) => bn && !p.closest('#banner') && r.top < bn.bottom && r.bottom > bn.top;   // hinter der großen Ansage
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      const text = n.nodeValue.trim(), p = n.parentElement;
      if (!text || !p || !vis(p) || p.closest('script,style') || p.closest('.toast.out') || moving(p)) continue;   // was gerade auf- oder zuklappt, zählt nicht
      const cs = getComputedStyle(p), px = parseFloat(cs.fontSize), rg = document.createRange(); rg.selectNodeContents(n);
      const rects = [...rg.getClientRects()], c = clipOf(p), label = `„${text.slice(0, 28)}" in ${name(p)}`;
      if (/\p{Extended_Pictographic}/u.test(text)) out.add(`Emoji: ${label}`);
      if (px < 12) out.add(`Schrift ${px} px: ${label}`);
      for (const r of rects) {
        if (r.bottom <= c.y0 + 2 || r.top >= c.y1 - 2 || r.width < 2 || hides(r, p)) continue;
        if (r.left < -1 || r.right > W + 1) out.add(`Text ragt aus dem Bild: ${label}`);
        const box = p.closest('button,.btn,.tile,.sheet,.ph,.tag,.chip,.act,.plate'); if (box && !/hidden/.test(cs.overflowX)) { const b = box.getBoundingClientRect(); if (r.right > b.right + 1.5 || r.left < b.left - 1.5) out.add(`Text ragt aus ${name(box)}: ${label}`); }
        // Kontrast: häufigste Farbe am oberen und unteren Zeilenrand gilt als Grund
        const x = Math.max(0, Math.floor(r.left)), y = Math.max(0, Math.floor(r.top)), w = Math.min(W - x, Math.ceil(r.width)), h = Math.min(H - y, Math.ceil(r.height)); if (w < 4 || h < 6 || r.bottom > c.y1 || r.top < c.y0) continue;
        const d = g.getImageData(x, y, w, h).data, bins = new Map(), edge = Math.max(2, Math.round(h * 0.14)) * w * 4;
        for (let i = 0; i < d.length; i += 4) { if (i > edge && i < d.length - edge) continue; const k = (d[i] >> 4) << 8 | (d[i + 1] >> 4) << 4 | d[i + 2] >> 4, o = bins.get(k) || [0, 0, 0, 0]; o[0]++; o[1] += d[i]; o[2] += d[i + 1]; o[3] += d[i + 2]; bins.set(k, o); }
        const top2 = [...bins.values()].sort((a, b) => b[0] - a[0]), [cr, cg, cb] = cs.color.match(/[\d.]+/g).map(Number), a = lum(cr, cg, cb), of = (m) => lum(m[1] / m[0], m[2] / m[0], m[3] / m[0]);
        let b = of(top2[0]); if (Math.abs(a - b) < 0.02 && top2[1]?.[0] > top2[0][0] * 0.25) b = of(top2[1]);   // fette Schrift: die häufigste Farbe ist sie selbst
        const k = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), big = px >= 24 || (px >= 18.6 && +cs.fontWeight >= 700) || cs.fontFamily.startsWith('Stanze');
        if (k < (big ? 3 : 4.5) && !p.closest('.ouch,:disabled')) out.add(`Kontrast ${k.toFixed(1)}: ${label}`);
      }
      if (p.scrollWidth > p.clientWidth + 2 && /hidden/.test(cs.overflowX) && p.clientWidth) out.add(`abgeschnitten: ${label}`);
    }
    for (const b of root.querySelectorAll('button,input,[data-act]')) {
      if (!vis(b)) continue;
      const r = b.getBoundingClientRect(), c = clipOf(b), hidden = b.closest('#coach,#toasts') ? 0 : 0;
      if (r.bottom <= c.y0 || r.top >= c.y1) continue;
      if (r.width < 43.5 || r.height < 43.5) out.add(`Tippfläche ${r.width.toFixed(0)}×${r.height.toFixed(0)}: ${name(b)}`);
      const x = (Math.max(r.left, c.x0) + Math.min(r.right, c.x1)) / 2, y = (Math.max(r.top, c.y0) + Math.min(r.bottom, c.y1)) / 2, top = document.elementFromPoint(x, y);
      if (Math.min(r.bottom, c.y1) - Math.max(r.top, c.y0) > 20 && top && !b.contains(top) && !top.contains(b) && !hidden) out.add(`überdeckt: ${name(b)} von ${name(top)}`);
      if (r.left < -1 || r.right > W + 1) out.add(`ragt aus dem Bild: ${name(b)}`);
    }
    for (const e of root.querySelectorAll('*')) { const o = getComputedStyle(e); if (/auto|scroll/.test(o.overflowX) && e.scrollWidth > e.clientWidth + 1) out.add(`rollt seitlich: ${name(e)}`); }
    const de = document.scrollingElement; if (de.scrollHeight > H + 1 || de.scrollWidth > W + 1) out.add(`Seite rollt: ${de.scrollWidth}×${de.scrollHeight}`);
    return [...out];
  }, png);
}

// Bildschirme nacheinander zeigen, knipsen und begutachten. NUR=ab,c wählt über den Anfang des Namens aus.
export function schau(page, shot) {
  const only = process.env.NUR?.split(','), all = [];
  const zeig = async (id, ms = 450) => {
    await page.waitForTimeout(ms);
    if (only && !only.some((o) => id.startsWith(o))) return;
    await shot(id);
    // Zwei Blicke kurz nacheinander: Was nur einmal auffällt, war eine Bewegung und kein Mangel
    let list = await gutachten(page);
    if (list.length) { await page.waitForTimeout(350); const again = new Set(await gutachten(page)); list = list.filter((o) => again.has(o)); }
    if (list.length) all.push(`${id}:\n      ${list.join('\n      ')}`);
  };
  return { zeig, will: (id) => !only || only.some((o) => id.startsWith(o)), bericht: (n) => (all.length ? `FEHLGESCHLAGEN, Mängel:\n    ${all.join('\n    ')}` : `${n ?? 'Alle'} Bildschirme ohne messbare Mängel OK`) };
}
