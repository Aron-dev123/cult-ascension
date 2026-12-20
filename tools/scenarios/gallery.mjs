// Galerie: jede Kategorie je Epoche als eigenes Bild (Prüfung gegen STYLE.md).
export const query = 'gallery.html';

export default async function (page, v, shot) {
  if (!v.isMobile) return 'nur Handy-Format geprüft';
  await page.waitForSelector('body[data-ready]', { timeout: 20000 });
  const parts = [];
  for (const e of ['stamm', 'mittel', 'neu']) {
    for (const k of ['gebaeude', 'figuren', 'wunder', 'karte']) {
      const loc = page.locator(`#${e}-${k}`);
      await loc.screenshot({ path: `shots/gallery-${e}-${k}.png` });
      parts.push(`${e}-${k}`);
    }
  }
  return `${parts.length} Bilder`;
}
