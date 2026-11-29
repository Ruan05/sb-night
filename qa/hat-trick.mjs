import assert from 'node:assert/strict';
import { chromium, webkit, devices } from 'playwright';

const base = process.env.BASE || 'http://127.0.0.1:8812/';
const device = devices['iPhone 13'];
const errors = [];
const watch = page => page.on('pageerror', error => errors.push(error.message));
const click = (page, selector) => page.locator(selector).click({ timeout: 15000 });
const act = (page, action) => page.evaluate(action => __hm.doAct(action), action);
const round = page => page.evaluate(() => {
  const s = __hm.S, f = s.forfeit;
  return {
    phase: s.phase, level: s.lvl, streak: s.streak?.n ?? 0, winner: f?.by,
    choices: f?.choices, chosen: f?.chosen?.t, chosenLevel: f?.lv, deal: f?.deal, ok: f?.ok,
    limit: f?.swapLimit, remaining: f ? HMCards.swapsLeft(f) : null,
  };
});
async function solo(browser) {
  const page = await browser.newPage(device);
  watch(page);
  await page.goto(new URL('hm/', base).href);
  await click(page, '[data-local=solo]');
  for (const name of ['Winner', 'Partner']) {
    await click(page, '[data-local=holder]');
    await page.locator('#nm').fill(name);
    await click(page, '[data-local=ready]');
  }
  await page.evaluate(() => {
    __hm.S.heatOffered = 100;
    __hm.S.players.h.nos.push('role');
    __hm.S.players.g.nos.push('penetration');
  });
  return page;
}
async function playSolo(page, outcome = 'h', practice = false) {
  await page.evaluate(({ outcome, practice }) => {
    const s = __hm.S;
    __hm.doAct({ a: 'start', id: 'ttt', as: s.chooser, k: practice ? 'practice' : null });
    if (s.phase === 'rules') {
      const deal = s.ruleOk.id;
      for (const as of ['h', 'g']) __hm.doAct({ a: 'ruleOk', val: 'keep', deal, as });
    }
    if (s.phase !== 'play') throw Error('Match did not start');
    const sequence = outcome === 'draw' ? [0, 1, 2, 4, 3, 5, 7, 6, 8] :
      s.g.turn === outcome ? [0, 3, 1, 4, 2] : [0, 3, 1, 4, 8, 5];
    for (const i of sequence) __hm.doAct({ a: 'mv', i, as: s.g.turn });
    __hm.doAct({ a: 'go' });
  }, { outcome, practice });
}
async function leave(page) {
  if ((await round(page)).limit === 1) await act(page, { a: 'pause' });
  await act(page, { a: 'skip' });
}
function checkChoices(state) {
  assert.equal(state.choices.length, 7);
  assert.equal(new Set(state.choices.map(card => card.t)).size, 7);
  assert.equal(state.remaining, 1);
  assert.ok(state.choices.slice(0, 4).every(card => card.streakLevel == null));
  const alternates = state.choices.slice(4);
  assert.equal(new Set(alternates.map(card => card.streakLevel)).size, 3);
  assert.ok(alternates.every(card => card.streakLevel !== state.level));
  return alternates;
}

const web = await webkit.launch();
try {
  const page = await solo(web);
  await playSolo(page);
  assert.equal((await round(page)).remaining, 3);
  assert.equal((await round(page)).choices.length, 4);
  await leave(page);
  await playSolo(page, 'g', true);
  assert.equal((await round(page)).streak, 1);
  await playSolo(page);
  assert.equal((await round(page)).choices.length, 4);
  await leave(page);
  await playSolo(page);
  const third = await round(page);
  assert.equal(third.streak, 3);
  assert.ok(checkChoices(third).every(card => !card.tags.some(tag => ['role','penetration'].includes(tag))));
  if (await page.locator('[data-local=holder]').isVisible()) await click(page, '[data-local=holder]');
  assert.equal(await page.locator('.streak-choices [data-a=choose]').count(), 3);
  await act(page, { a: 'double', as: 'g' });
  await act(page, { a: 'mercy', as: 'g' });
  assert.equal((await round(page)).phase, 'result');
  await click(page, '[data-a=choose][data-i="4"]');
  const before = await round(page);
  assert.equal(before.chosenLevel, third.choices[4].streakLevel);
  assert.equal(before.level, third.level);
  assert.deepEqual(before.ok, { h: true, g: false });
  const actions = await page.locator('main [data-a]').evaluateAll(buttons => buttons.map(button => button.dataset.a));
  assert.deepEqual(actions.sort(), ['confirm', 'swap']);
  await act(page, { a: 'skip', as: 'g' });
  assert.equal((await round(page)).phase, 'forfeit');
  await click(page, '[data-a=swap]');
  const after = await round(page);
  assert.equal(after.remaining, 0);
  assert.notEqual(after.chosen, before.chosen);
  assert.equal(after.chosenLevel, before.chosenLevel);
  assert.deepEqual(after.ok, { h: false, g: false });
  await page.reload();
  await click(page, '[data-local=resumeSolo]');
  await page.locator('[data-a=confirm][data-as=g]').waitFor();
  assert.equal(await page.locator('[data-a=swap]').count(), 0);
  await act(page, { a: 'swap', as: 'g' });
  assert.equal((await round(page)).deal, after.deal);
  await click(page, '[data-a=confirm][data-as=g]');
  assert.equal(await page.locator('[data-a=done]').count(), 0);
  await click(page, '[data-a=confirm][data-as=h]');
  await click(page, '[data-a=done]');

  // A draw breaks the run and a normal forfeit still has the regular swap allowance.
  await playSolo(page, 'draw');
  assert.equal((await round(page)).streak, 0);
  await leave(page);
  await playSolo(page);
  assert.equal((await round(page)).choices.length, 4);
  assert.equal((await round(page)).remaining, 3);
  await leave(page);
  await playSolo(page);
  await leave(page);
  await playSolo(page);
  checkChoices(await round(page));
  await act(page, { a: 'choose', as: 'h', i: 0 });
  await click(page, '[data-a=confirm][data-as=g]');
  assert.equal(await page.locator('[data-a=swap]').count(), 0);
  assert.equal(await page.locator('[data-a=done]').isEnabled(), true);
  await act(page, { a: 'pause' });
  await act(page, { a: 'swap', as: 'g' });
  assert.equal((await round(page)).remaining, 1);
  await click(page, '.overlay [data-a=skip]');
  assert.equal((await round(page)).phase, 'menu');
  await page.close();
  console.log('PASS real three-win streak, 4+3 eligible options, agree or one random redraw, reload, draw reset and ordinary allowance');
} finally {
  await web.close();
}

const browser = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
try {
  const host = await browser.newPage(device), guest = await browser.newPage(device);
  watch(host); watch(guest);
  await host.goto(base);
  await click(host, '[data-local=host]');
  await host.waitForFunction(() => localStorage.getItem('hm-code'));
  const code = await host.evaluate(() => localStorage.getItem('hm-code'));
  await guest.goto(base + '?join=' + code);
  await click(guest, '[data-local=join]');
  for (const [page, name] of [[host, 'Winner'], [guest, 'Partner']]) {
    await page.locator('#nm').fill(name);
    await click(page, '[data-local=ready]');
  }
  await host.waitForFunction(() => __hm.S.phase === 'menu');
  await host.evaluate(() => { __hm.S.heatOffered = 100; __hm.S.streak = { k: 'h', n: 2 }; });
  const chooser = await host.evaluate(() => __hm.S.chooser);
  await click(chooser === 'h' ? host : guest, '.gcard[data-id=ttt]');
  await guest.waitForFunction(() => __hm.S.phase === 'play');
  const seq = chooser === 'h' ? [0, 3, 1, 4, 2] : [0, 3, 1, 4, 8, 5];
  for (const i of seq) {
    const turn = await host.evaluate(() => __hm.S.g.turn);
    const version = await host.evaluate(() => __hm.S.v);
    await act(turn === 'h' ? host : guest, { a: 'mv', i });
    await guest.waitForFunction(version => __hm.S.v > version, version);
  }
  await click(host, '[data-a=go]');
  await guest.waitForFunction(() => __hm.S.phase === 'result');
  checkChoices(await round(host));
  assert.equal((await round(guest)).choices, null);
  assert.equal(await guest.locator('[data-a=choose],[data-a=swap],[data-a=mercy]').count(), 0);
  await click(host, '[data-a=choose][data-i="0"]');
  await guest.waitForFunction(() => __hm.S.phase === 'forfeit');
  assert.deepEqual(await guest.locator('main [data-a]').evaluateAll(buttons => buttons.map(button => button.dataset.a).sort()), ['confirm','swap']);
  await click(host, '[data-a=pause]');
  assert.equal(await host.locator('.overlay [data-a=swap]').count(), 0);
  await act(host, { a: 'swap' });
  assert.equal((await round(host)).remaining, 1);
  await guest.waitForFunction(() => __hm.S.paused);
  await click(guest, '.overlay [data-a=swap]');
  await host.waitForFunction(() => HMCards.swapsLeft(__hm.S.forfeit) === 0);
  await guest.waitForFunction(() => HMCards.swapsLeft(__hm.S.forfeit) === 0);
  assert.equal(await guest.locator('[data-a=swap]').count(), 0);
  assert.equal(await guest.locator('main [data-a=confirm]').innerText(), 'Agree');
  await click(guest, '[data-a=confirm]');
  await host.waitForFunction(() => __hm.S.forfeit.ok.g);
  assert.equal(await host.locator('[data-a=done]').count(), 0);
  await click(host, '[data-a=confirm]');
  await click(host, '[data-a=done]');
  await guest.waitForFunction(() => __hm.S.phase === 'menu');
  console.log('PASS winner-only choices, loser-only random swap including Pause, redraw consent shared across phones');
} finally {
  await browser.close();
}
assert.deepEqual(errors, []);
