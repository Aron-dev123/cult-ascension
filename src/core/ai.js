// KI der Rivalen. Sie nutzt dieselben Befehle, Regeln und Kosten wie der Spieler; die Schwierigkeit
// ändert nur Einkommen, Denktempo, Zahl der Rivalen und ab wann sie sich erheben (DIFFICULTY).
//
// think() geht zuerst HABITS durch (Dinge nebenbei: Wunder, Bau, Jünger, Fest, Feuer, Senden, Pakte),
// dann GOALS: Das erste Ziel, das true meldet, bestimmt, was der Anführer tut, und setzt die Absicht
// c.ai.intent = { kind, sid?, cid?, bid? } (Texte: intentText in info.js).
// Von selbst laufen bei KI-Kulten: Gebote, Jünger-Berufung, Entscheidungen, Herzort.
//   ai/mind.js     Überblick, wen man angreifen darf, Ankündigungen
//   ai/build.js    Bauen und Ausbauen     ai/wonders.js  Ziele der acht Wunder
//   ai/goals.js    Wege des Anführers     ai/daily.js    alles, was nebenbei geht
import { OMEN } from './config.js';
import { PERSONALITIES, DIFFICULTY } from './data/personalities.js';
import { range } from './rng.js';
import { survey, intend } from './ai/mind.js';
import { tryBuild } from './ai/build.js';
import { tryPowers } from './ai/wonders.js';
import { tryDisciples, tryFeast, tryFires, tryBroadcast, tryDiplomacy } from './ai/daily.js';
import { holdThrone, claimThrone, tryDuel, calmRiot, disturbRise, healPlague, raceSpot, courtLord, chooseGoal } from './ai/goals.js';

const HABITS = [tryPowers, tryBuild, tryDisciples, tryFeast, tryFires, tryBroadcast, tryDiplomacy];
const GOALS = [tryDuel, holdThrone, claimThrone, calmRiot, disturbRise, healPlague, raceSpot, courtLord, chooseGoal];

export function tickAI(state, dt) {
  for (const c of state.cults) {
    if (!c.alive || c.isPlayer || c.leader.dead > 0) continue;
    c.ai.think -= dt;
    if (c.ai.think > 0) continue;
    c.ai.think = DIFFICULTY[state.difficulty].think * (state.omens.includes('eifer') ? OMEN.think : 1) * range(state, 0.8, 1.2);
    think(state, c);
  }
}

function think(state, c) {
  const P = PERSONALITIES[c.personality];
  const V = survey(state, c);
  for (const habit of HABITS) habit(state, c, P, V);
  for (const goal of GOALS) if (goal(state, c, P, V)) break;
  // Ein angekündigter Angriff ist das, was der Kult gerade wirklich vorhat
  if (c.ai.plot) intend(c, 'angriff', { sid: c.ai.plot.sid, cid: c.ai.plot.cid });
}
