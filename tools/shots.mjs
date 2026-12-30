// Headless-Test: startet einen statischen Server, lädt das Spiel im Handy- und
// Desktop-Format, sammelt Konsolenfehler und macht Screenshots nach shots/.
// Aufruf: node tools/shots.mjs [szenario] [mobil|desktop]
// ORDNER=name legt die Bilder nach shots/name, damit mehrere Größen gleichzeitig laufen können
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const root = normalize(join(import.meta.dirname, '..'));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png' };
const server = createServer(async (req, res) => {
  const path = join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  try {
    const body = await readFile(path);
    res.writeHead(200, { 'content-type': types[extname(path)] || 'application/octet-stream' });
    res.end(body);
  } catch { res.writeHead(404); res.end(); }
}).listen(0);
const url = `http://127.0.0.1:${server.address().port}/`;
const ziel = join(root, 'shots', process.env.ORDNER || '');
await mkdir(ziel, { recursive: true });

const scenario = process.argv[2] || 'basic';
const views = [
  { name: 'mobil', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  { name: 'desktop', viewport: { width: 1280, height: 800 } },
];
const only = process.argv[3];
const browser = await chromium.launch();
let failed = false;
for (const v of views.filter((o) => !only || o.name === only)) {
  const ctx = await browser.newContext(v);
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.stack || String(e)));
  const scen = await import(`./scenarios/${scenario}.mjs`);
  // Szenarien starten direkt ein Spiel, außer sie geben selbst eine Adresse vor
  await page.goto(url + (scen.query ?? '?start=stamm'));
  await page.waitForTimeout(1200);
  const report = await scen.default(page, v, (n) => page.screenshot({ path: join(ziel, `${scenario}-${v.name}-${n}.png`) }));
  console.log(`[${v.name}] ${report}`);
  if (errors.length) { failed = true; console.log(`[${v.name}] FEHLER:\n  ` + errors.join('\n  ')); }
  await ctx.close();
}
await browser.close();
server.close();
process.exit(failed ? 1 : 0);
