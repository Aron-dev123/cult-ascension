import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fuzz } from './helfer/dauerlauf.mjs';

test('Dauerlauf mittel: Spieler befiehlt zufällig, 20 Minuten, vier Karten', () => {
  for (const seed of [11, 12, 13, 14]) {
    const { ms } = fuzz('mittel', seed);
    assert.ok(ms < 0.15, `${ms.toFixed(3)} ms je Schritt`);
  }
});

test('Dauerlauf mittel: alle Kulte mächtig und wild', () => {
  for (const seed of [21, 22, 23, 24]) fuzz('mittel', seed, { rich: true, all: true });
});
