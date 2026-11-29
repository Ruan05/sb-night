// Verify the full Beer Pong loop end to end: drag feedback, marker persistence, sinking, win.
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
  await page.evaluate(() => { __hm.S.chooser = 'h'; });
  await page.evaluate(() => __hm.doAct({ a: 'start', id: 'pong', as: 'h', val: 'classic' }));
  await page.waitForFunction(() => __hm.S.phase === 'play');
  const cups = [[0.5, 0.19], [0.33, 0.32], [0.67, 0.32]];
  const throwAt = async (x, y) => {
    const f = await page.locator('.pongfield').boundingBox();
    await page.mouse.move(f.x + f.width * 0.5, f.y + f.height * 0.92);
    await page.mouse.down();
    await page.mouse.move(f.x + f.width * x, f.y + f.height * y, { steps: 8 });
    const mid = await page.evaluate(() => ({
      ghost: !!document.querySelector('.pghost'),
      d: (document.querySelector('.pong-arc path') || {}).getAttribute?.('d') || '',
    }));
    await page.mouse.up();
    await page.waitForFunction(() => !document.querySelector('.pghost'));
    return mid;
  };
  // turn 1: sink the middle cup
  const first = await throwAt(...cups[0]);
  assert.ok(first.ghost && first.d.includes('Q'), 'drag shows a ghost ball and an arc');
  const after1 = await page.evaluate(() => ({
    marks: __hm.S.g.marks, cups: __hm.S.g.cups, turn: __hm.S.g.turn, target: __hm.S.g.turn === 'g' ? 'h' : 'g',
  }));
  assert.equal(after1.cups.g.filter(Boolean).length, 2, 'cup sunk');
  assert.ok(Math.abs(after1.marks.g.x - cups[0][0]) < 0.01 && Math.abs(after1.marks.g.y - cups[0][1]) < 0.01, 'landing recorded on the rack that was shot at');
  // turn 2 (Anna): miss wide — then the view is Ruan aiming at Anna’s rack, where his sink marker shows
  await throwAt(0.1, 0.8);
  const after2 = await page.evaluate(() => ({
    marks: __hm.S.g.marks, markEl: !!document.querySelector('.pmark.hit'), missEl: !!document.querySelector('.pmark:not(.hit)'),
  }));
  assert.equal(after2.marks.h.hit, false, 'miss recorded on the other rack');
  assert.ok(after2.markEl, 'Ruan sees where his last throw landed while aiming at Anna’s cups');
  // Ruan clears the rest; Anna misses between his throws; the game resolves on equal throws
  await throwAt(...cups[1]);
  await throwAt(0.1, 0.8);
  await throwAt(...cups[2]);
  await throwAt(0.1, 0.8);
  const end = await page.evaluate(() => ({ winner: __hm.S.g.winner, cupsLeft: __hm.S.g.cups.g.filter(Boolean).length, phase: __hm.S.phase, ball: !!document.querySelector('.pball') }));
  assert.equal(end.cupsLeft, 0);
  assert.equal(end.winner, 'h', `Ruan clears the rack: ${JSON.stringify(end)}`);
  assert.deepEqual(errors, []);
  console.log('PASS beer pong: drag feedback, persistent landing marks, sinks and resolves');
} finally { await web.close(); }
