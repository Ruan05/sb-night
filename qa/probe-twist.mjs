// Twist & Touch plays through; Charades and Draw show their round styles; Darts sweeps faster.
import assert from 'node:assert/strict';
import { webkit, devices } from 'playwright';
const base = process.env.BASE || 'http://127.0.0.1:8812/';
const web = await webkit.launch();
try {
  const page = await web.newPage(devices['iPhone 13']);
  const errors = [];
  page.on('pageerror', e => errors.push(String(e).slice(0, 160)));
  const start = async id => {
    await page.evaluate(id => __hm.doAct({ a: 'start', id, as: __hm.S.chooser, val: 'classic' }), id);
    await page.waitForFunction(() => ['play', 'rules'].includes(__hm.S.phase), null, { timeout: 8000 });
    while (await page.evaluate(() => __hm.S.phase) === 'rules') {
      await page.locator('[data-a=ruleOk][data-val=keep]').first().click();
      await page.waitForTimeout(120);
    }
    if (await page.locator('[data-local=holder]').isVisible()) await page.locator('[data-local=holder]').click();
  };
  const backToMenu = async () => {
    await page.locator('.pausebtn').click();
    await page.locator('[data-a=backplay]').first().click().catch(async () => {
      // draw-style rt games have no backplay mid-countdown: end via pause menu is the same path
      await page.locator('[data-a=backplay]').first().click();
    });
    await page.waitForFunction(() => __hm.S.phase === 'menu');
  };
  await page.goto(new URL('hm/', base).href);
  await page.locator('[data-local=solo]').click();
  for (const n of ['Ruan', 'Anna']) {
    await page.locator('[data-local=holder]').waitFor();
    await page.locator('[data-local=holder]').click();
    await page.locator('#nm').fill(n);
    await page.locator('[data-local=ready]').click();
  }
  await page.waitForFunction(() => __hm.S.phase === 'menu');

  // ---- Twist & Touch: spin to the end, instructions well-formed, ends as a co-op draw ----
  await start('twist');
  assert.ok(await page.locator('text=Twist & Touch').first().isVisible());
  for (let i = 0; i < 5; i++) {
    const spin = page.locator('[data-a=mv][data-k=spin]');
    if (!await spin.count()) break;
    await spin.first().click();
    await page.waitForTimeout(150);
    const cards = await page.locator('.twist-card').allTextContents();
    assert.equal(cards.length, 2, 'each spin instructs both players');
    for (const c of cards) assert.ok(/(LEFT|RIGHT) hand on .*’s /.test(c), `hand+part instruction, saw: ${c}`);
  }
  const twistEnd = await page.evaluate(() => ({ winner: __hm.S.g.winner, done: __hm.S.g.done }));
  assert.equal(twistEnd.done, true, 'the interlude finishes');
  assert.ok(['draw', null].includes(twistEnd.winner) || twistEnd.winner === 'draw', `co-op end: ${JSON.stringify(twistEnd)}`);
  console.log('PASS twist & touch: both hands placed per spin, co-op finish');
  await backToMenu();

  // ---- Hot Charades: a per-word style twist is shown ----
  await start('charades');
  assert.ok(await page.locator('text=own twist').first().isVisible(), 'the ready screen advertises the twists');
  await page.locator('[data-a=mv][data-k=begin]').first().click();
  await page.waitForTimeout(300);
  const kickers = await page.locator('.kicker').allTextContents();
  const style = kickers.find(t => /Act it|One spoken word|Sound effects|No hands|Hum or whistle|Slow motion/.test(t));
  assert.ok(style, `a charades style shows, saw: ${JSON.stringify(kickers)}`);
  console.log(`PASS hot charades: per-word style twist rendered ("${style}")`);
  await backToMenu();

  // ---- Neon Darts: the sweep is quick now ----
  await start('darts');
  const speed = await page.evaluate(() => {
    const el = document.querySelector('.dart-sweep');
    return el && el.getAttribute('style');
  });
  assert.ok(/--speed:950ms/.test(speed || ''), `classic sweep speed 950ms, saw: ${speed}`);
  console.log('PASS neon darts: sweep runs at 950ms');
  assert.deepEqual(errors, []);
} finally { await web.close(); }
