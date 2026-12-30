// Startet mehrere Browser-Szenarien nebeneinander (je Ansicht ein Auftrag, höchstens 7 zugleich).
// Aufruf: node tools/all.mjs [szenario ...]   (ohne Angabe: alle außer perf und compare)
// KERNE=3 begrenzt, wie viele zugleich laufen (wenn nebenher noch anderes arbeitet)
import { spawn } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
const dir = import.meta.dirname;
const skip = new Set(['lib', 'perf', 'compare', 'proto', 'fps']);
// Lange Szenarien laufen in Teilen nebeneinander (Umgebungsvariable TEIL), geprüft wird trotzdem alles
const PARTS = { landschaft: ['karte,marken', 'tiere', 'wunder', 'netz', 'sparsam,wege', 'wetter', 'zeit'],
  menschen: ['alltag,kinder,anteil', 'taten', 'nacht,sparsam', 'predigt', 'wunder', 'andacht,gruss', 'zug,wanderer', 'streit,fest', 'flucht', 'bekehrt', 'schlaf', 'zeit', 'dauer'],
  orte: ['plan,marke', 'wachstum', 'zoom', 'feld,vorrat,kram', 'lage', 'besitz', 'zeit'] };
const names = process.argv.slice(2).length ? process.argv.slice(2)
  : readdirSync(join(dir, 'scenarios')).map((f) => f.replace('.mjs', '')).filter((n) => !skip.has(n) && !n.startsWith('_'));
const t0 = Date.now(); let bad = 0;
const run = ([n, view, part]) => new Promise((res) => {
  let out = ''; const s = Date.now();
  const p = spawn(process.execPath, [join(dir, 'shots.mjs'), n, view], { env: part ? { ...process.env, TEIL: part } : process.env });
  p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { out += d; });
  const timer = setTimeout(() => { out += 'ZEITÜBERSCHREITUNG\n'; p.kill(); }, 170000);
  p.on('close', (code) => {
    clearTimeout(timer);
    const fail = code !== 0 || /FEHLGESCHLAGEN|LANGSAM|ZEITÜBER/.test(out);
    if (fail) bad++;
    console.log(`${fail ? '✗' : '✓'} ${n}${part ? ` ${part}` : ''} (${((Date.now() - s) / 1000).toFixed(0)} s)\n` + out.trim().split('\n').map((l) => '    ' + l).join('\n'));
    res();
  });
});
const queue = names.flatMap((n) => (PARTS[n] && !process.env.TEIL ? PARTS[n].map((p) => [n, 'mobil', p]) : [[n, 'mobil'], [n, 'desktop']]));
const total = queue.length;
await Promise.all(Array.from({ length: +process.env.KERNE || 7 }, async () => { while (queue.length) await run(queue.shift()); }));
console.log(`${total - bad}/${total} Läufe in Ordnung, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
process.exit(bad ? 1 : 0);
