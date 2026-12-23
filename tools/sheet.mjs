// Kontaktbogen: legt mehrere Bilder nebeneinander in eine JPG-Datei.
// Aufruf: node tools/sheet.mjs ziel.jpg <Bildbreite> <Spalten> bild1.png bild2.png ...
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
const [out, w, cols, ...files] = process.argv.slice(2);
const html = `<body style="margin:0;background:#222;display:grid;grid-template-columns:repeat(${cols},${w}px);gap:8px;padding:8px;width:max-content;font:14px sans-serif;color:#ddd">` +
  files.map((f) => `<div><img style="width:${w}px;display:block" src="data:image/png;base64,${readFileSync(f).toString('base64')}">${basename(f).replace(/\.png$/, '').replace(/^proto-mobil-|^compare-mobil-/, '')}</div>`).join('') + '</body>';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: w * cols + 8 * (+cols + 1), height: 600 } });
await p.setContent(html); await p.waitForTimeout(200);
await p.screenshot({ path: out, fullPage: true, type: 'jpeg', quality: 86 });
await b.close();
