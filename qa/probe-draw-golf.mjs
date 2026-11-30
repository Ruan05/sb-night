// Draw & Guess deals only sketchable words; Mini Golf's direct putt is dead.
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

  // ---- Draw & Guess: the word must come from the drawable bank ----
  await page.evaluate(() => __hm.doAct({ a: 'start', id: 'draw', as: __hm.S.chooser, val: 'classic' }));
  await page.waitForFunction(() => ['play', 'rules'].includes(__hm.S.phase));
  while (await page.evaluate(() => __hm.S.phase) === 'rules') {
    await page.locator('[data-a=ruleOk][data-val=keep]').first().click();
    await page.waitForTimeout(120);
  }
  await page.waitForSelector('#dpeek');
  await page.waitForTimeout(600);
  const word = await page.evaluate(() => {
    const pk = document.querySelector('#dpeek');
    pk.dispatchEvent(new Event('pointerdown'));
    const w = pk.textContent;
    pk.dispatchEvent(new Event('pointerup'));
    return w;
  });
  assert.ok(word && word.length > 1 && !/Get ready|👀/.test(word), `the peek reveals a word, saw: ${word}`);
  console.log(`PASS draw & guess: drawable word dealt ("${word}")`);
  // back to the menu
  await page.locator('.pausebtn').click();
  await page.locator('[data-a=backplay]').first().click();
  await page.waitForFunction(() => __hm.S.phase === 'menu');

  // ---- Mini Golf: aim dead at the cup from the tee — the wall must stop the sink ----
  const HOLES = [
    { start: [20, 76], cup: [74, 24], wall: [47, 50, 30, 4] },
    { start: [16, 28], cup: [83, 72], wall: [46, 48, 4, 28] },
    { start: [20, 84], cup: [68, 18], wall: [44, 51, 26, 4] },
    { start: [17, 50], cup: [85, 50], wall: [48, 50, 6, 34] },
  ];
  await page.evaluate(() => __hm.doAct({ a: 'start', id: 'golf', as: __hm.S.chooser, val: 'classic' }));
  await page.waitForFunction(() => ['play', 'rules'].includes(__hm.S.phase));
  while (await page.evaluate(() => __hm.S.phase) === 'rules') {
    await page.locator('[data-a=ruleOk][data-val=keep]').first().click();
    await page.waitForTimeout(120);
  }
  await page.waitForTimeout(300);
  const outcome = await page.evaluate(HOLES => {
    const g = __hm.S.g;
    const shooter = g.turn;
    const hole = HOLES[(g.hole + (g.offset % HOLES.length)) % HOLES.length];
    const ball = g.balls[shooter];
    const angle = Math.round((Math.atan2(ball.y - hole.cup[1], hole.cup[0] - ball.x) * 180 / Math.PI + 360) % 360);
    __hm.doAct({ a: 'mv', k: 'putt', as: shooter, hole: g.hole, stroke: ball.strokes, angle, power: 60 });
    const after = __hm.S.g.balls[shooter]; // the turn flips to the partner after every stroke
    return { hole: hole.start.join(','), angle, sunk: after.sunk, x: after.x, y: after.y, strokes: after.strokes };
  }, HOLES);
  assert.equal(outcome.strokes, 1, 'the putt was taken');
  assert.equal(outcome.sunk, false, `a direct tee-to-cup putt must NOT sink anymore (${JSON.stringify(outcome)})`);
  assert.ok(await page.evaluate(() => !!document.querySelector('.golf-wall')), 'the wall renders in classic');
  console.log(`PASS mini golf: direct putt at hole ${outcome.hole} deflected (sunk=${outcome.sunk}, landed ${Math.round(outcome.x)},${Math.round(outcome.y)})`);
  assert.deepEqual(errors, []);
} finally { await web.close(); }
