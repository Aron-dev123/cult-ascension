// Hilfen für Browser-Szenarien.
export async function tapWorld(page, v, x, y) {
  const [sx, sy] = await page.evaluate(([x, y]) => {
    const c = window.__game.cam;
    return [(x - c.x) * c.zoom + c.w / 2, (y - c.y) * c.zoom + c.h / 2];
  }, [x, y]);
  if (v.hasTouch) await page.touchscreen.tap(sx, sy); else await page.mouse.click(sx, sy);
}

export async function press(page, v, selector) {
  const el = page.locator(selector).first();
  if (v.hasTouch) await el.tap(); else await el.click();
}

export const startSettlement = (page) => page.evaluate(() => {
  const st = window.__game.state; const s = st.settlements[st.startSettlement]; return { x: s.x, y: s.y, id: s.id };
});
