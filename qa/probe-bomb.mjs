// Bomber Blitz: drive both pads + bomb taps in solo and watch the sim respond.
import { webkit, devices } from 'playwright';
const base = process.env.BASE || 'http://127.0.0.1:8812/';
const web = await webkit.launch();
try {
  const page = await web.newPage(devices['iPhone 13']);
  const errors = [];
  page.on('pageerror', e => errors.push(String(e).slice(0, 200)));
  await page.goto(new URL('hm/', base).href);
  await page.locator('[data-local=solo]').click();
  for (const n of ['Ruan', 'Anna']) {
    await page.locator('[data-local=holder]').waitFor();
    await page.locator('[data-local=holder]').click();
    await page.locator('#nm').fill(n);
    await page.locator('[data-local=ready]').click();
  }
  await page.waitForFunction(() => __hm.S.phase === 'menu');
  await page.evaluate(() => __hm.doAct({ a: 'start', id: 'bomb', as: __hm.S.chooser, val: 'classic' }));
  await page.waitForFunction(() => ['play', 'rules'].includes(__hm.S.phase));
  while (await page.evaluate(() => __hm.S.phase) === 'rules') {
    await page.locator('[data-a=ruleOk][data-val=keep]').first().click();
    await page.waitForTimeout(120);
  }
  await page.waitForSelector('canvas.rtc');
  await page.waitForTimeout(800);
  const box = await page.locator('canvas.rtc').boundingBox();
  // canvas is (BW=11, BH+BAR=11.6) cell units wide/high
  const cell = { w: box.width / 11, h: box.height / 11.6 };
  const at = (cx, cy) => ({ x: box.x + cx * cell.w, y: box.y + cy * cell.h });
  const snapshot = () => page.evaluate(() => {
    const S = __hm.S;
    return { phase: S.phase, over: S.g && S.g.winner, hud: document.querySelector('#bbhud')?.textContent, msg: document.querySelector('#bbmsg')?.textContent };
  });
  console.log('boot:', JSON.stringify(await snapshot()));
  // hold RIGHT pad "up" for 1.2s
  const rPad = at(8.8, 10.3);
  await page.mouse.move(rPad.x, rPad.y + 8);
  await page.mouse.down();
  await page.waitForTimeout(1200);
  const pos = await page.evaluate(() => {
    const S = __hm.S;
    return S.g ? null : null; // state lives in the rt module, read positions from canvas instead
  });
  // read drawn player positions from canvas pixels is heavy; instead read the game end + hud after a bomb
  await page.mouse.up();
  // tap the right bomb button 3 times
  const rBomb = at(6.4, 10.3);
  for (let i = 0; i < 3; i++) {
    await page.mouse.click(rBomb.x, rBomb.y);
    await page.waitForTimeout(400);
  }
  await page.waitForTimeout(2600);
  console.log('after bombs:', JSON.stringify(await snapshot()));
  // left pad: hold right for 1s (h player moves toward center)
  const lPad = at(2.2, 10.3);
  await page.mouse.move(lPad.x + 10, lPad.y);
  await page.mouse.down();
  await page.waitForTimeout(1000);
  await page.mouse.up();
  console.log('after left move:', JSON.stringify(await snapshot()));
  console.log('errors:', JSON.stringify(errors));
} finally { await web.close(); }
