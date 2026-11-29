// Bomber Blitz input audit: sweep every pad direction for both players in solo.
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
  await page.evaluate(() => __hm.doAct({ a: 'start', id: 'bomb', as: __hm.S.chooser, val: 'classic' }));
  await page.waitForFunction(() => __hm.S.phase === 'play' || __hm.S.phase === 'rules');
  while (await page.evaluate(() => __hm.S.phase) === 'rules') {
    await page.locator('[data-a=ruleOk][data-val=keep]').first().click();
    await page.waitForTimeout(120);
  }
  await page.waitForSelector('canvas.rtc');
  await page.waitForTimeout(700);
  const box = await page.locator('canvas.rtc').boundingBox();
  const cell = { w: box.width / 11, h: box.height / 11.6 };
  const pos = () => page.evaluate(() => {
    const m = /Ruan \((\d+),(\d+)\) · Anna \((\d+),(\d+)\)/.exec(document.querySelector('#bbmsg')?.textContent || '');
    return m ? { h: [+m[1], +m[2]], g: [+m[3], +m[4]] } : null;
  });
  const hold = async (side, dir) => {
    const cx = side === 'L' ? 2.2 : 8.8;
    const off = { u: [0, -0.6], d: [0, 0.6], l: [-0.6, 0], r: [0.6, 0] }[dir];
    const x = box.x + (cx + off[0]) * cell.w, y = box.y + (10.3 + off[1]) * cell.h;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.waitForTimeout(900);
    await page.mouse.up();
    await page.waitForTimeout(150);
  };
  console.log('start:', JSON.stringify(await pos()));
  for (const dir of ['d', 'l']) {
    await hold('R', dir);
    console.log(`R pad ${dir}:`, JSON.stringify(await pos()));
  }
  for (const dir of ['u', 'r']) {
    await hold('L', dir);
    console.log(`L pad ${dir}:`, JSON.stringify(await pos()));
  }
  console.log('errors:', JSON.stringify(errors));
} finally { await web.close(); }
