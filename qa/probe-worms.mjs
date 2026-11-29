// Wiggle Wars: full-flight aim preview with impact marker, readable angle/power, tame wind.
import assert from 'node:assert/strict';
import { webkit, devices } from 'playwright';
const base = process.env.BASE || 'http://127.0.0.1:8812/';
const web = await webkit.launch();
try {
  const page = await web.newPage(devices['iPhone 13']);
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(new URL('hm/', base).href);
  await page.locator('[data-local=solo]').click();
  for (const n of ['Ruan', 'Anna']) {
    await page.locator('[data-local=holder]').waitFor();
    await page.locator('[data-local=holder]').click();
    await page.locator('#nm').fill(n);
    await page.locator('[data-local=ready]').click();
  }
  await page.waitForFunction(() => __hm.S.phase === 'menu');
  await page.evaluate(() => __hm.doAct({ a: 'start', id: 'worms', as: __hm.S.chooser, val: 'classic' }));
  await page.waitForFunction(() => ['play', 'rules'].includes(__hm.S.phase));
  while (await page.evaluate(() => __hm.S.phase) === 'rules') {
    await page.locator('[data-a=ruleOk][data-val=keep]').first().click();
    await page.waitForTimeout(120);
  }
  await page.waitForSelector('canvas');
  await page.waitForTimeout(600);
  const hud = await page.evaluate(() => document.querySelector('.rthud')?.textContent || document.body.innerText.slice(0, 120));
  const windMatch = /💨 [→←]?(\d+)/.exec(hud || '');
  assert.ok(windMatch, `wind shown in hud: ${hud}`);
  assert.ok(+windMatch[1] <= 12, `classic wind is tamed (≤12), saw ${windMatch[1]}`);
  const canvas = await page.locator('canvas').first();
  const box = await canvas.boundingBox();
  const scan = () => page.evaluate(() => {
    const cv = document.querySelector('canvas');
    const ctx = cv.getContext('2d');
    const { width: w, height: h } = cv;
    const d = ctx.getImageData(0, 0, w, h).data;
    let marker = 0, dots = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i] > 200 && d[i + 1] < 130 && d[i + 2] < 130) marker++;
      if (d[i] > 220 && d[i + 1] > 220 && d[i + 2] > 220 && d[i + 3] > 150) dots++;
    }
    return { marker, dots };
  });
  const before = await scan();
  // drag back from mid-field like a real shot
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.55);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.42, box.y + box.height * 0.75, { steps: 6 });
  await page.waitForTimeout(350);
  const mid = await scan();
  assert.ok(mid.dots > before.dots + 10, `full flight dots drawn while aiming (${before.dots} → ${mid.dots})`);
  assert.ok(mid.marker >= 4, `red impact marker drawn (${mid.marker} px)`);
  await page.mouse.up();
  await page.waitForTimeout(400);
  const after = await page.evaluate(() => __hm.S.g && __hm.S.phase);
  assert.deepEqual(errors, []);
  console.log('PASS wiggle wars: tamed wind, full-flight preview with impact marker while aiming');
} finally { await web.close(); }
