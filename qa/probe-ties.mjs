// Tie cards: a real deck per level (8+ each, 10 at XXX) and consecutive draws never repeat.
import assert from 'node:assert/strict';
import { webkit, devices } from 'playwright';
const base = process.env.BASE || 'http://127.0.0.1:8812/';
const web = await webkit.launch();
try {
  const page = await web.newPage(devices['iPhone 13']);
  const errors = [];
  page.on('pageerror', e => errors.push(String(e).slice(0, 160)));
  await page.goto(new URL('hm/', base).href);
  await page.locator('[data-local=solo]').click();
  for (const n of ['Ruan', 'Anna']) {
    await page.locator('[data-local=holder]').waitFor();
    await page.locator('[data-local=holder]').click();
    await page.locator('#nm').fill(n);
    await page.locator('[data-local=ready]').click();
  }
  await page.waitForFunction(() => __hm.S.phase === 'menu');

  // 1. the deck itself: at least 8 per level, 10 at XXX
  const sizes = await page.evaluate(() => (window.TIE_CARDS || []).map(l => l.length));
  assert.deepEqual(sizes, [8, 8, 8, 8, 10], `tie deck sizes, saw ${JSON.stringify(sizes)}`);
  console.log('PASS tie deck: 8 per level, 10 at XXX');

  // a full-board Tic-Tac-Toe draw in nine moves (no line for either side)
  const DRAW_MOVES = [0, 1, 2, 3, 4, 6, 5, 8, 7];
  const playDrawAndGetTie = async () => {
    await page.evaluate(() => __hm.doAct({ a: 'start', id: 'ttt', as: __hm.S.chooser }));
    await page.waitForFunction(() => ['play', 'rules'].includes(__hm.S.phase), null, { timeout: 8000 });
    while (await page.evaluate(() => __hm.S.phase) === 'rules') {
      await page.locator('[data-a=ruleOk][data-val=keep]').first().click();
      await page.waitForTimeout(120);
    }
    await page.waitForFunction(() => __hm.S.phase === 'play');
    await page.evaluate(moves => {
      for (const i of moves) __hm.doAct({ a: 'mv', i, as: __hm.S.g.turn });
      __hm.doAct({ a: 'go' });
    }, DRAW_MOVES);
    await page.waitForFunction(() => __hm.S.phase === 'result' && __hm.S.forfeit && __hm.S.forfeit.tie);
    const text = await page.evaluate(() => document.querySelector('.card').textContent);
    // settle the tie card: both confirm, then done
    for (let i = 0; i < 2 && (await page.locator('[data-a=confirm]').count()); i++) {
      await page.locator('[data-a=confirm]').first().click();
      await page.waitForTimeout(150);
    }
    await page.locator('[data-a=done]').first().click();
    await page.waitForFunction(() => __hm.S.phase === 'menu');
    return text;
  };
  // 2. three draws at Mild — the bag deals without repeats
  const ties = [];
  for (let i = 0; i < 3; i++) ties.push(await playDrawAndGetTie());
  assert.equal(new Set(ties).size, 3, `three consecutive ties must differ, saw ${JSON.stringify(ties)}`);
  console.log('PASS mild ties never repeat:', JSON.stringify(ties.map(t => t.slice(0, 34))));

  // 3. a draw at XXX deals from the XXX deck, not the old constant fallback
  await page.evaluate(() => { __hm.S.lvl = 4; __hm.S.v++; });
  const xxxTie = await playDrawAndGetTie();
  const inDeck = await page.evaluate(text => (window.TIE_CARDS[4] || []).some(c => c.t === text), xxxTie);
  assert.ok(inDeck, `the XXX tie comes from the XXX deck, saw: ${xxxTie}`);
  console.log(`PASS xxx ties deal from their own deck ("${xxxTie.slice(0, 40)}…")`);
  assert.deepEqual(errors, []);
} finally { await web.close(); }
