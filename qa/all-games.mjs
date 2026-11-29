// Catalog sweep: boot every registered game in solo, assert it renders interactive content
// with no page errors, capture its instruction copy for review, and screenshot the opening state.
import assert from 'node:assert/strict';
import { webkit, devices } from 'playwright';
import { mkdirSync } from 'node:fs';

const base = process.env.BASE || 'http://127.0.0.1:8812/';
const device = devices['iPhone 13'];
const errors = [];
mkdirSync('shots/games', { recursive: true });
const INTERACTIVE = 'button,canvas,svg,[data-swipe],[data-arch-aim],[data-tank-dash],[data-q]';

const web = await webkit.launch();
try {
  const page = await web.newPage(device);
  page.on('pageerror', e => errors.push(String(e.message).slice(0, 160)));
  await page.goto(new URL('hm/', base).href);
  await page.locator('[data-local=solo]').click();
  for (const [i, name] of ['Ruan', 'Anna'].entries()) {
    await page.locator('[data-local=holder]').waitFor();
    if (await page.locator('[data-local=holder]').isVisible()) await page.locator('[data-local=holder]').click();
    await page.locator('#nm').fill(name);
    await page.locator('[data-local=ready]').click();
  }
  await page.waitForFunction(() => __hm.S.phase === 'menu');
  const games = await page.evaluate(() => Object.fromEntries(Object.entries(__hm.GAMES).map(([id, G]) =>
    [id, { duoOnly: !!G.duoOnly, rt: !!G.rt, name: G.name }])));
  const ids = Object.keys(games);
  console.log(`catalog: ${ids.length} games`);
  const rows = [];
  for (const id of ids) {
    const G = games[id];
    if (G.duoOnly) { rows.push([id, G.name, 'duoOnly — skipped in solo (by design)']); continue; }
    await page.evaluate(id => __hm.doAct({ a: 'start', id, as: __hm.S.chooser, val: 'classic' }), id);
    await page.waitForFunction(() => ['play', 'rules'].includes(__hm.S.phase), null, { timeout: 8000 });
    while (await page.evaluate(() => __hm.S.phase) === 'rules') {
      await page.locator('[data-a=ruleOk][data-val=keep]').first().click();
      await page.waitForTimeout(120);
    }
    await page.waitForFunction(() => __hm.S.phase === 'play', null, { timeout: 8000 });
    // solo secret games (rps, ship, quiz…) sit behind a phone handoff first
    if (await page.locator('[data-local=holder]').isVisible()) await page.locator('[data-local=holder]').click();
    await page.waitForTimeout(G.rt ? 700 : 350);
    const probe = await page.evaluate(sel => {
      const main = document.querySelector('main');
      return {
        interactive: main.querySelectorAll(sel).length,
        text: main.innerText.replace(/\s+/g, ' ').trim().slice(0, 170),
      };
    }, INTERACTIVE);
    await page.screenshot({ path: `shots/games/${id}.png` });
    rows.push([id, G.name, `${probe.interactive} interactive · ${probe.text}`]);
    // back to the menu for the next game
    await page.locator('.pausebtn').click();
    await page.locator('[data-a=backplay]').click();
    await page.waitForFunction(() => __hm.S.phase === 'menu');
  }
  for (const [id, name, note] of rows) {
    assert.ok(!/error|exception/i.test(note), `${id} surfaced an error`);
    if (!/duoOnly/.test(note)) assert.ok(note.match(/^(\d+) interactive/)[1] > 0, `${id} rendered nothing interactive`);
    console.log(`${id.padEnd(9)} ${String(name).padEnd(22)} ${note}`);
  }
  assert.deepEqual(errors, []);
  console.log('ALL games boot, render and explain themselves');
} finally {
  await web.close();
}
