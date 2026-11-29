import assert from 'node:assert/strict';
import { chromium, webkit, devices } from 'playwright';

const base = process.env.BASE || 'http://127.0.0.1:8812/';
const device = devices['iPhone 13'];
const errors = [];
const click = (page, selector) => page.locator(selector).click({ timeout: 15000 });
const hand = async page => {
  if (await page.locator('[data-local=holder]').isVisible()) await click(page, '[data-local=holder]');
};
async function solo(browser, path = '', quiet = false) {
  const page = await browser.newPage(device);
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(new URL(path, base).href);
  await click(page, '[data-local=solo]');
  for (const [index, name] of ['One', 'Two'].entries()) {
    await page.locator('[data-local=holder]').waitFor();
    await hand(page);
    await page.locator('#nm').fill(name);
    if (quiet && index === 0) await click(page, '[data-local=quiet]');
    await click(page, '[data-local=ready]');
  }
  return page;
}

const hm = page => page.evaluate(() => {
  const s = __hm.S;
  return { phase: s.phase, level: s.lvl, heat: s.heatPoints, bank: s.players.h.points + s.players.g.points };
});
const sb = page => page.evaluate(() => {
  const s = __sb.S;
  return { phase: s.phase, level: s.lvl, heat: s.heatPoints, score: s.score };
});
const move = (page, action) => page.evaluate(action => __hm.doAct(action), action);
const burn = (page, action) => page.evaluate(action => __sb.doAct(action), action);

async function match(page, practice = false) {
  await page.evaluate(practice => {
    const s = __hm.S;
    __hm.doAct({ a: 'start', id: 'ttt', as: s.chooser, k: practice ? 'practice' : null });
    if (s.phase === 'rules') {
      for (const as of ['h', 'g']) __hm.doAct({ a: 'ruleOk', val: 'keep', deal: s.ruleOk.id, as });
    }
    for (const i of [0, 3, 1, 4, 2]) __hm.doAct({ a: 'mv', i, as: s.g.turn });
    __hm.doAct({ a: 'go' });
  }, practice);
}
async function both(page, kind, first = 'up', second = 'up') {
  for (const ballot of [first, second]) {
    await hand(page);
    await click(page, `[data-a=${kind}][data-val=${ballot}]`);
  }
}

const web = await webkit.launch();
try {
  const page = await solo(web, 'hm/');
  assert.deepEqual(await hm(page), { phase: 'menu', level: 0, heat: 0, bank: 0 });
  await match(page, true);
  assert.deepEqual(await hm(page), { phase: 'menu', level: 0, heat: 0, bank: 4 });
  await match(page);
  assert.deepEqual(await hm(page), { phase: 'result', level: 0, heat: 4, bank: 8 });
  await page.evaluate(() => {
    const s = __hm.S;
    __hm.doAct({ a: 'maxdare', val: 'pose', i: 1, as: s.forfeit.by });
    if (s.forfeit.request) throw Error('Pose unlocked too early');
    __hm.doAct({ a: 'maxdare', val: 'act', i: 1, as: s.forfeit.by });
    if (s.forfeit.request?.level !== 0) throw Error('Legacy request escaped current heat');
  });
  await move(page, { a: 'skip' });
  assert.equal((await hm(page)).phase, 'menu');
  await click(page, '[data-a=pointsHeat]');
  const offer = await page.evaluate(() => __hm.S.stakes.id);
  await move(page, { a: 'stake', val: 'up', deal: 'old', as: 'h' });
  assert.equal(await page.evaluate(() => __hm.S.stakes.h), null);
  await move(page, { a: 'stake', val: 'up', deal: offer, as: 'h' });
  assert.equal((await hm(page)).level, 0);
  await page.reload();
  await click(page, '[data-local=resumeSolo]');
  await page.waitForFunction(() => window.__hm?.S?.stakes);
  assert.equal(await page.evaluate(() => __hm.S.stakes.h), 'up');
  await move(page, { a: 'stake', val: 'stay', deal: offer, as: 'g' });
  assert.equal((await hm(page)).level, 0);
  assert.equal((await hm(page)).bank, 8);
  await match(page);
  await move(page, { a: 'skip' });
  assert.equal((await hm(page)).phase, 'menu');
  await page.locator('.prize-bank summary').click();
  const prize = page.locator('[data-a=pointsPrize][data-val=pick]:enabled').first();
  await prize.click();
  assert.equal((await hm(page)).heat, 8);
  assert.equal((await hm(page)).bank, 8);
  await click(page, '[data-a=pointsHeat]');
  await both(page, 'stake');
  assert.deepEqual(await hm(page), { phase: 'menu', level: 1, heat: 8, bank: 8 });
  await page.evaluate(() => __hm.doAct({ a: 'start', id: 'ttt', as: __hm.S.chooser }));
  assert.equal((await hm(page)).phase, 'rules');
  assert.match(await page.locator('main .kicker').innerText(), /Flirty house rule/i);
  assert.equal(await page.locator('#activeRules').innerText(), '');
  await click(page, '[data-a=ruleOk][data-val=keep][data-as=h]');
  assert.equal((await hm(page)).phase, 'rules');
  await page.reload();
  await click(page, '[data-local=resumeSolo]');
  await click(page, '[data-a=ruleOk][data-val=keep][data-as=g]');
  assert.equal((await hm(page)).phase, 'play');
  assert.match(await page.locator('#activeRules').innerText(), /this game/);
  const heatBeforeEndingRule = (await hm(page)).heat;
  await click(page, '[data-a=pause]');
  await click(page, '[data-a=endRule]');
  assert.equal(await page.locator('#activeRules').innerText(), '');
  assert.equal((await hm(page)).heat, heatBeforeEndingRule);
  await click(page, '[data-a=backplay]');
  for (const expected of [2, 3, 4]) {
    for (let i = 0; i < 3 && !await page.locator('[data-a=pointsHeat]').count(); i++) {
      await match(page);
      if (await page.evaluate(() => __hm.S.forfeit.swapLimit === 1)) await move(page, { a: 'pause' });
      await move(page, { a: 'skip' });
    }
    assert.equal((await hm(page)).phase, 'menu');
    await click(page, '[data-a=pointsHeat]');
    await both(page, 'stake');
    assert.equal((await hm(page)).level, expected);
  }
  assert.deepEqual(await hm(page), { phase: 'menu', level: 4, heat: 24, bank: 24 });
  assert.match(await page.locator('.heat-progress').innerText(), /Top heat reached/);
  await move(page, { a: 'cool' });
  assert.equal((await hm(page)).level, 3);
  assert.equal((await hm(page)).heat, 24);
  await page.close();

  const slow = await solo(web, 'sb/');
  assert.deepEqual(await sb(slow), { phase: 'set', level: 0, heat: 0, score: 0 });
  await burn(slow, { a: 'go' });
  await slow.evaluate(() => {
    for (const i of __sb.S.card.items.keys()) {
      for (const as of ['h', 'g']) __sb.doAct({ a: 'vote', i, val: 'y', as });
    }
  });
  assert.ok((await sb(slow)).score >= 3);
  assert.equal((await sb(slow)).heat, 0);
  await burn(slow, { a: 'go' });
  assert.equal(await slow.evaluate(() => __sb.S.card.lvl), 0);
  await burn(slow, { a: 'skip' });
  assert.equal((await sb(slow)).heat, 0);

  // Seed a predictable set while exercising production actions and real heat votes.
  await slow.evaluate(() => {
    const s = __sb.S;
    s.set = 2;
    s.plan = ['truth', 'wyr', 'dare', 'truth', 'dare', 'truth', 'dare', 'dare', 'dare'];
    s.round = 0;
  });
  await click(slow, '[data-a=go]');
  await click(slow, '[data-a=done]');
  assert.equal((await sb(slow)).heat, 1);
  await burn(slow, { a: 'pick', val: 1, as: 'h' });
  await burn(slow, { a: 'pick', val: 1, as: 'g' });
  await burn(slow, { a: 'go' });
  const slowOffer = await slow.evaluate(() => __sb.S.heat.id);
  assert.equal((await sb(slow)).heat, 2);
  assert.equal(await slow.locator('[data-a=heat][data-val=max]').count(), 0);
  await burn(slow, { a: 'heat', val: 'max', cid: slowOffer, as: 'h' });
  assert.equal(await slow.evaluate(() => __sb.S.heat.h), null);
  const score = (await sb(slow)).score;
  await both(slow, 'heat');
  assert.deepEqual(await sb(slow), { phase: 'round', level: 1, heat: 2, score });
  async function finishRound() {
    await slow.evaluate(() => {
      const c = __sb.S.card;
      if (c.ok) for (const as of ['h', 'g']) __sb.doAct({ a: 'confirm', as, cid: c.id });
      __sb.doAct({ a: 'done', cid: c.id });
    });
  }
  for (const expected of [2, 3, 4]) {
    for (let i = 0; i < 10 && (await sb(slow)).phase === 'round'; i++) await finishRound();
    assert.equal((await sb(slow)).phase, 'heat');
    await both(slow, 'heat');
    assert.equal((await sb(slow)).level, expected);
  }
  assert.ok((await sb(slow)).heat >= 12);
  await slow.evaluate(() => {
    const s = __sb.S;
    s.round = s.plan.length;
    s.lastWild = s.played;
    __sb.doAct({ a: 'skip' });
  });
  assert.equal((await sb(slow)).phase, 'set');
  assert.match(await slow.locator('.rules-gate .lbl').innerText(), /XXX house rule/i);
  assert.equal(await slow.locator('[data-a=go]').isDisabled(), true);
  const beforeRule = await sb(slow);
  await click(slow, '[data-a=setOk][data-as=h]');
  assert.equal(await slow.locator('[data-a=go]').isDisabled(), true);
  await slow.getByRole('button', { name: 'Skip rule', exact: true }).click();
  const carried = slow.getByRole('button', { name: 'End rule', exact: true });
  while (await carried.count()) await carried.first().click();
  assert.equal(await slow.locator('[data-a=go]').isEnabled(), true);
  assert.deepEqual(await sb(slow), beforeRule);
  assert.equal(await slow.locator('.rules').count(), 0);
  await burn(slow, { a: 'cool' });
  assert.equal((await sb(slow)).level, 3);
  await slow.close();

  const quiet = await solo(web, 'sb/', true);
  for (let i = 0; i < 3; i++) {
    if ((await sb(quiet)).phase === 'set') await click(quiet, '[data-a=go]');
    await click(quiet, '[data-a=done]');
  }
  assert.equal((await sb(quiet)).heat, 0);
  assert.equal(await quiet.locator('.heat-progress').count(), 0);
  assert.equal(await quiet.evaluate(() => HMCards.takeHeatRule({ noStakes: true, lvl: 4 }, new Set(), () => 0)), null);
  assert.deepEqual(await quiet.evaluate(() => {
    const state = { lvl: 0 };
    return LEVELS.slice(1).map((level, index) => {
      state.lvl = index + 1;
      const rule = HMCards.takeHeatRule(state, new Set(['role', 'kissing', 'strip']), () => 0);
      return [rule.heatLevel, rule.tags || [], HMCards.takeHeatRule(state, new Set(), () => 0)];
    });
  }), [[1, [], null], [2, [], null], [3, [], null], [4, [], null]]);
  await quiet.close();
  console.log('PASS heat rules appear once per tier, honor exclusions, require both approvals, and can be skipped or ended free');
  console.log('PASS both ladders, in-round warmth, earned thresholds, decline, cooldown, reload, no spending, no instant Max, quiet play');
} finally {
  await web.close();
}

const chromiumBrowser = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
try {
  const host = await chromiumBrowser.newPage(device);
  const guest = await chromiumBrowser.newPage(device);
  for (const page of [host, guest]) page.on('pageerror', error => errors.push(error.message));
  await host.goto(base);
  await click(host, '[data-local=host]');
  await host.waitForFunction(() => localStorage.getItem('hm-code'));
  const code = await host.evaluate(() => localStorage.getItem('hm-code'));
  await guest.goto(base + '?join=' + code);
  await click(guest, '[data-local=join]');
  for (const [page, name] of [[host, 'One'], [guest, 'Two']]) {
    await page.locator('#nm').fill(name);
    await click(page, '[data-local=ready]');
  }
  await host.waitForFunction(() => __hm.S.phase === 'menu');
  const chooser = await host.evaluate(() => __hm.S.chooser) === 'h' ? host : guest;
  await click(chooser, '.gcard[data-a=start][data-id=ttt]');
  await guest.waitForFunction(() => __hm.S.phase === 'play');
  for (const i of [0, 3, 1, 4, 2]) {
    const actor = await host.evaluate(() => __hm.S.g.turn) === 'h' ? host : guest;
    const version = await host.evaluate(() => __hm.S.v);
    await move(actor, { a: 'mv', i });
    await guest.waitForFunction(version => __hm.S.v > version, version);
  }
  await click(host, '[data-a=go]');
  await guest.waitForFunction(() => __hm.S.phase === 'result');
  await click(guest, '[data-a=skip]');
  await host.waitForFunction(() => __hm.S.phase === 'menu');
  await click(host, '[data-a=pointsHeat]');
  await guest.waitForFunction(() => __hm.S.phase === 'stakes');
  await click(host, '[data-a=stake][data-val=up]');
  const version = await host.evaluate(() => __hm.S.v);
  await guest.waitForFunction(version => __hm.S.v === version, version);
  assert.equal(await guest.evaluate(() => __hm.S.stakes.h), null);
  assert.equal((await hm(guest)).level, 0);
  await click(guest, '[data-a=stake][data-val=up]');
  await guest.waitForFunction(() => __hm.S.lvl === 1);
  assert.deepEqual(await hm(host), { phase: 'menu', level: 1, heat: 4, bank: 4 });
  assert.deepEqual(await hm(guest), await hm(host));
  const nextChooser = await host.evaluate(() => __hm.S.chooser) === 'h' ? host : guest;
  await click(nextChooser, '.gcard[data-a=start][data-id=ttt]');
  await guest.waitForFunction(() => __hm.S.phase === 'rules');
  await click(host, '[data-a=ruleOk][data-val=keep]');
  await host.waitForFunction(() => __hm.S.ruleOk.h === true);
  await guest.waitForFunction(() => __hm.S.ruleOk.h === true);
  assert.equal((await hm(guest)).phase, 'rules');
  await click(guest, '[data-a=ruleOk][data-val=drop]');
  await guest.waitForFunction(() => __hm.S.phase === 'play');
  assert.equal(await guest.evaluate(() => __hm.S.rules.length), 0);
  assert.equal((await hm(host)).heat, 4);
  console.log('PASS two phones share progression and either player can decline a new rule');
} finally {
  await chromiumBrowser.close();
}

assert.deepEqual(errors, []);
