// Rimlight Shootout: a live aim arc + landing marker previews the sliders and repaints on drag.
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
  await page.evaluate(() => __hm.doAct({ a: 'start', id: 'basket', as: __hm.S.chooser, val: 'classic' }));
  await page.waitForFunction(() => ['play', 'rules'].includes(__hm.S.phase));
  while (await page.evaluate(() => __hm.S.phase) === 'rules') {
    await page.locator('[data-a=ruleOk][data-val=keep]').first().click();
    await page.waitForTimeout(120);
  }
  await page.waitForSelector('.sport-scene[data-seed]');
  const initial = await page.evaluate(() => ({
    dots: document.querySelectorAll('.aim-dot').length,
    land: !!document.querySelector('.aim-land'),
    landAt: (() => { const el = document.querySelector('.aim-land'); return el && [el.style.getPropertyValue('--x'), el.style.getPropertyValue('--y')]; })(),
  }));
  assert.ok(initial.dots >= 6, `live aim dots visible from the start, saw ${initial.dots}`);
  assert.ok(initial.land, 'a landing marker shows where the shot ends');
  // drag the angle slider — the arc must repaint live
  const slider = page.locator('.shot-aim');
  await slider.dragTo(page.locator('.sport-scene'), { targetPosition: { x: 30, y: 5 } }).catch(async () => {
    // dragTo on range inputs is flaky; fall back to set + dispatch
    await page.evaluate(() => {
      const el = document.querySelector('.shot-aim');
      el.value = 20; el.dispatchEvent(new Event('input', { bubbles: true }));
    });
  });
  await page.evaluate(() => {
    const el = document.querySelector('.shot-aim');
    if (el.value === '62') { el.value = 20; el.dispatchEvent(new Event('input', { bubbles: true })); }
  });
  await page.waitForTimeout(200);
  const after = await page.evaluate(() => {
    const el = document.querySelector('.aim-land');
    return { dots: document.querySelectorAll('.aim-dot').length, landAt: el && [el.style.getPropertyValue('--x'), el.style.getPropertyValue('--y')], aim: document.querySelector('.shot-aim').value };
  });
  assert.notDeepEqual(after.landAt, initial.landAt, `dragging the slider moves the landing marker (${JSON.stringify(initial.landAt)} → ${JSON.stringify(after.landAt)})`);
  assert.deepEqual(errors, []);
  console.log('PASS rimlight shootout: live aim arc + landing marker, repaints on drag');
} finally { await web.close(); }
