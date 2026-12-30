// Effekte der Logik in Klang, Meldungen, Ansagen und Vibration übersetzen.
import { TIERS } from '../core/config.js';
import { EPOCHS } from '../core/data/epochs.js';
import { ACTS } from '../ui/build.js';
import { cultSigil } from '../ui/sigil.js';
import { land } from '../render/scenery.js';
import { leaderSpot } from '../render/leaders.js';
import { buzz } from '../ui/prefs.js';

const OWN = new Set(['preach', 'convert', 'build', 'holy', 'unholy', 'netlink', 'fire', 'gift', 'feast', 'broadcast', 'scandal', 'commandment', 'charter', 'disciple', 'guard', 'defect']);
const SEEN = new Set(['build', 'destroy', 'ruin', 'fire', 'feast', 'gift', 'cut', 'spotTaken', 'schism', 'guard']);   // auch fremde, wenn sie im Bild sind
const FORYOU = new Set(['drohung', 'triumph', 'erhebung']);
const BUZZ = { unlock: 18, holy: 25, decision: 20, ascend: [30, 50, 70], rise: [60, 60, 60, 60, 140], riseAct: [40, 60, 90], riseHit: 90, death: 160, scandal: [60, 40, 60], betray: 80, victory: [60, 60, 60, 60, 240], defeat: 260 };

export function handleFx(g) {
  const { state, hud, sound, ui, cam } = g, me = 0;
  const visible = (e) => e.x !== undefined && Math.abs(e.x - cam.x) * cam.zoom < cam.w / 2 && Math.abs(e.y - cam.y) * cam.zoom < cam.h / 2;
  const name = (cid) => state.cults[cid].leaderName;
  let skip = false;   // Ansagen ersetzen die Meldung, die direkt danach kommt
  for (const e of state.fx) {
    if (e.type === 'toast') { if (skip) { skip = false; continue; } hud.toast(e.text, e.kind); if (e.kind === 'bad') sound.play('bad'); continue; }
    skip = false;
    const own = e.cid === me;
    if (BUZZ[e.type] && (own || e.cid === undefined || e.target === me)) buzz(g.prefs, BUZZ[e.type]);
    switch (e.type) {
      case 'power': if (own || visible(e)) { sound.play(e.id); g.bubbles.clear(); }   // Bühne frei
        if (own) hud.toast(e.blocked ? `${EPOCHS[state.epoch].powers[e.id].name} wurde abgefangen.` : e.gained >= 0.5 ? `${EPOCHS[state.epoch].powers[e.id].name}: ${Math.round(e.gained)} neue Anhänger${e.boosted ? ', das Publikum tobt' : ''}` : `${EPOCHS[state.epoch].powers[e.id].name} wirkt.`, e.blocked ? 'warn' : 'good', e.id);
        break;
      case 'unlock': if (own && state.time > 1) { ui.fresh[e.kind].add(e.id); hud.toast(`Neu: ${EPOCHS[state.epoch][e.kind][e.id].name}`, 'good', e.id); sound.play('unlock'); } break;
      case 'ascend': if (own && e.tier < TIERS.length - 1) { sound.play('ascend'); hud.banner(`Du bist ${TIERS[e.tier].name}`, e.tier === 1 ? 'Man spricht deinen Namen jetzt leiser aus.' : 'Der Himmel hat dich bemerkt. Und die Rivalen auch.', cultSigil(state.cults[0], e.tier, { spin: true })); } break;
      case 'rise': sound.play('rise'); skip = true;
        hud.banner(own ? 'Die Erhebung beginnt' : `${name(e.cid)} erhebt sich`, own ? 'Halte den Thron. Alle wissen es.' : 'Stell dich an den Thron, sonst gehört der Himmel jemand anderem.', cultSigil(state.cults[e.cid], 2, { spin: true }), own ? '' : 'dunkel'); break;
      case 'riseAct': sound.play('riseAct'); skip = true;
        hud.banner(ACTS[e.act], e.act === 1 ? (own ? 'Die übrigen Kulte schließen einen Bund gegen dich.' : `${name(e.cid)} kommt voran. Die Kulte schließen einen Bund.`) : own ? 'Die Sonne geht nicht mehr auf. Nur dein Licht bleibt.' : `${name(e.cid)} steht kurz davor. Wunder kosten jetzt die Hälfte.`, cultSigil(state.cults[e.cid], e.act + 1, { spin: true }), 'dunkel'); break;
      case 'riseHit': if (own || visible(e)) sound.play('riseHit'); if (own) hud.toast(`Rückschlag: Deine Erhebung fällt um ${Math.round(e.loss)}.`, 'bad', 'zorn'); else if (e.by === me) hud.toast(`Treffer! Die Erhebung von ${name(e.cid)} fällt um ${Math.round(e.loss)}.`, 'good', 'zorn'); break;
      case 'riseEnd': sound.play('riseEnd'); skip = !e.won; if (!e.won) hud.banner(own ? 'Dein Licht erlischt' : `${name(e.cid)} ist gescheitert`, own ? 'Der Thron wartet auf einen neuen Versuch.' : 'Der Himmel ist wieder frei.', '', own ? 'dunkel' : ''); break;
      case 'spot': sound.play('spot'); break;
      // Rivalen reden auf der Karte. Was dir gilt, hörst du auch, wenn sie gerade nicht im Bild sind.
      case 'say': { const c = state.cults[e.cid], L = c.leader;
        if (!g.bubbles.show('say', { name: c.leaderName, text: e.text, color: c.color }, () => (c.alive && L.dead <= 0 ? { ...leaderSpot(c), up: 58 } : null), g.view()) && FORYOU.has(e.group)) hud.toast(`${c.leaderName}: „${e.text}“`, 'info', 'absicht');
        break; }
      // Beinamen: der eigene als Meldung, die der Rivalen stehen auf ihrer Karte
      case 'epithet': if (own) { hud.toast(`Man kennt dich jetzt als den Kult ${e.text}.`, 'good', 'kulte'); sound.play('spot'); } break;
      // Gerüchte hängen am Ort. Ist er nicht im Bild, kommt eine Meldung, aber nur, wenn oben nichts steht (nachlesen: Kulte)
      case 'rumor': { const s = e.sid === null ? null : state.settlements[e.sid];
        if (!(s && g.bubbles.show('rumor', { text: e.text, ic: 'geruecht' }, () => ({ x: s.x, y: s.y, up: 40 }), g.view())) && !hud.shown.length && !hud.queue.length) hud.toast(e.text, 'info', 'geruecht');
        break; }
      case 'eclipse': case 'event': case 'decision': sound.play(e.type); break;
      case 'death': if (own) sound.play('hurt'); break;
      case 'betray': if (e.target === me) sound.play('defect'); break;
      case 'victory': sound.play('victory'); g.finish({ won: true }); break;
      case 'defeat': sound.play('defeat'); g.finish({ won: false, reason: e.reason, by: e.reason === 'rise' ? e.cid : null }); break;
      default:
        if (own && e.type === 'disciple' && e.kind === 'neu') ui.fresh.me.add(e.did);
        if ((OWN.has(e.type) && own && e.kind !== 'da') || (SEEN.has(e.type) && visible(e))) sound.play(e.type);
    }
  }
}

// Zweimal je Sekunde: Musik und Umgebung folgen dem Spiel
export function feedSound(g, menu, nightness, terrainAt, T) {
  const { state, cam, sound } = g, r = Math.max(0, ...state.cults.map((c) => c.rise?.p ?? 0)), foe = state.cults.some((c) => !c.isPlayer && c.rise?.p > 50), L = state.cults[0].leader;
  const danger = Math.min(1, (foe ? 0.5 : 0) + (state.settlements.some((s) => s.riot > state.time && s.riotCid === 0) ? 0.35 : 0) + (state.cults.some((c) => !c.isPlayer && c.alive && c.leader.dead <= 0 && Math.hypot(c.leader.x - L.x, c.leader.y - L.y) < 200) ? 0.25 : 0));
  sound.scene({ epoch: state.epoch, tier: state.cults[0].tier, night: nightness(state), rise: state.cults.some((c) => c.rise) ? r : null, danger, menu, duel: !!state.duel, motif: g.motif });
  let water = 0, forest = 0; const R = Math.min(700, cam.w / 2 / cam.zoom);
  for (let k = 0; k < 12; k++) { const a = k * 2.4, q = R * Math.sqrt((k + 1) / 12), t = terrainAt(state.seed, cam.x + Math.cos(a) * q, cam.y + Math.sin(a) * q); if (t === T.WATER) water++; else if (t === T.FOREST) forest++; }
  const near = Math.min(...state.settlements.map((s) => Math.hypot(s.x - cam.x, s.y - cam.y)));
  sound.place({ epoch: state.epoch, night: nightness(state), water: water / 12, forest: forest / 12, town: Math.max(0, 1 - near / 420) * Math.min(1, cam.zoom + 0.3), rain: land.rain });
}
