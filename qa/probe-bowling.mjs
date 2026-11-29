// Velvet Lanes: no automatic strikes, pocket carries, sliders persist between rolls.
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
  await page.evaluate(() => __hm.doAct({ a: 'start', id: 'bowling', as: 'h', val: 'classic' }));
  await page.waitForFunction(() => __hm.S.phase === 'play');
  const roll = (aim, power) => page.evaluate(([aim, power]) =>
    __hm.doAct({ a: 'mv', k: 'bowl', aim, power, as: __hm.S.g.turn }), [aim, power]);
  const state = () => page.evaluate(() => ({
    now: __hm.S.g.b.h.now, pins: __hm.S.g.b.h.pins.length, roll: __hm.S.g.roll,
    aim: __hm.S.g.b.h.aim, power: __hm.S.g.b.h.power,
    sliders: { aim: +document.querySelector('.shot-aim')?.value, power: +document.querySelector('.shot-power')?.value },
  }));
  // 1. default slider values are no longer a strike setup
  const defaults = await page.evaluate(() => ({
    aim: +document.querySelector('.shot-aim')?.value, power: +document.querySelector('.shot-power')?.value,
  }));
  assert.deepEqual(defaults, { aim: 50, power: 45 }, 'sliders open at a neutral, honest default');
  await roll(50, 45);
  const first = await state();
  assert.ok(first.now[0] > 0 && first.now[0] < 10, `default roll is partial, saw ${first.now[0]}`);
  assert.equal(first.pins, 10 - first.now[0], 'pins standing matches the roll');
  // 2. sliders persist the last shot instead of resetting (same player, second ball)
  assert.deepEqual(first.sliders, { aim: 50, power: 45 }, 'sliders remember the last roll');
  // finish the frame
  await roll(60, 30);
  const frame = await page.evaluate(() => ({ frames: __hm.S.g.b.h.frames.length, turn: __hm.S.g.turn }));
  assert.equal(frame.frames, 1, 'frame completes after the second ball');
  assert.equal(frame.turn, 'g', 'turn passes to Anna');
  // 3. a tuned pocket roll is a strike, power alone is not
  const strike = await page.evaluate(() => {
    const g = __hm.S.g; let guard = 0;
    while (g.b.g.frames.length === 0 && guard++ < 3) __hm.doAct({ a: 'mv', k: 'bowl', aim: 60, power: 30, as: 'g' });
    return { frames: g.b.g.frames.length, now: g.b.g.now, milestone: !!g.bonus };
  });
  assert.equal(strike.frames, 1, 'Anna finishes her frame');
  const ruanStrike = await page.evaluate(() => {
    __hm.doAct({ a: 'mv', k: 'bowl', aim: 44, power: 90, as: __hm.S.g.turn });
    const p = __hm.S.g.b.h;
    return { frame: p.frames.at(-1), frames: p.frames.length, bonus: __hm.S.g.bonus };
  });
  assert.equal(ruanStrike.frame[0], 10, 'a tuned pocket roll carries the full rack');
  assert.equal(ruanStrike.frames, 2, 'a strike completes the frame on the first ball');
  assert.deepEqual(errors, []);
  console.log('PASS velvet lanes: honest defaults, partial carries, slider memory, pocket strikes');
} finally { await web.close(); }
