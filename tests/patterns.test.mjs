import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, createSplinter } from '../src/core/state.js';
import { assignPatterns, patternOf } from '../src/render/patterns.js';

// Eine Partie, in der ein Kult erlischt und danach eine Abspaltung entsteht
function partie(seed) {
  const st = newGame({ seed, difficulty: ['leicht', 'normal', 'schwer'][seed % 3] }); assignPatterns(st.cults);
  st.cults[1 + (seed % (st.cults.length - 1))].alive = false;
  createSplinter(st, st.cults[0], st.settlements[st.startSettlement]); assignPatterns(st.cults);
  return st;
}

test('Lochmuster: nach dem Laden hat jeder Kult dieselbe Sprache wie im laufenden Spiel', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const st = partie(seed), neu = JSON.parse(JSON.stringify(st.cults)); assignPatterns(neu);
    assert.deepEqual(neu.map(patternOf), st.cults.map(patternOf), `Partie ${seed}`);
  }
});

test('Lochmuster: nie sprechen zwei Kulte einer Partie dieselbe Sprache', () => {
  for (let seed = 1; seed <= 200; seed++) { const st = partie(seed); assert.equal(new Set(st.cults.map(patternOf)).size, st.cults.length, `Partie ${seed}`); }
});
