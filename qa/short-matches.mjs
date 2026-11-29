import assert from 'node:assert/strict';
import { chromium, webkit, devices } from 'playwright';

const base = process.env.BASE || 'http://127.0.0.1:8812/';
const device = devices['iPhone 13'];
const errors = [];
const click = (page, selector) => page.locator(selector).click({ timeout: 15000 });
const act = (page, action) => page.evaluate(action => __hm.doAct(action), action);
const read = (page, expression) => page.evaluate(expression);
const hand = async page => {
  if (await page.locator('[data-local=holder]').isVisible()) await click(page, '[data-local=holder]');
};
async function setup(browser, quiet = false) {
  const page = await browser.newPage(device);
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(new URL('hm/', base).href);
  await click(page, '[data-local=solo]');
  for (const [i, name] of ['Player A', 'Player B'].entries()) {
    await page.locator('[data-local=holder]').waitFor();
    await hand(page);
    await page.locator('#nm').fill(name);
    if (i === 0 && quiet) await click(page, '[data-local=quiet]');
    await click(page, '[data-local=ready]');
  }
  return page;
}
async function ttt(page) {
  await read(page, () => {
    const s = __hm.S;
    __hm.doAct({ a: 'start', id: 'ttt', as: s.chooser });
    for (const i of [0, 3, 1, 4, 2]) __hm.doAct({ a: 'mv', i, as: s.g.turn });
    __hm.doAct({ a: 'go' });
  });
  await hand(page);
}
async function roll(page, actor, value) {
  await page.evaluate(([actor, value]) => {
    const original = crypto.getRandomValues;
    crypto.getRandomValues = array => { array[0] = value - 1; return array; };
    try { __hm.doAct({ a: 'roll', as: actor }); } finally { crypto.getRandomValues = original; }
  }, [actor, value]);
}
async function start(page, id, format) {
  await page.locator('#match-format').selectOption(format);
  await click(page, `.gcard[data-id=${id}]`);
}
async function swipe(page, box, start, end) {
  const r = await page.locator(box).boundingBox();
  await page.mouse.move(r.x + r.width * start[0], r.y + r.height * start[1]);
  await page.mouse.down();
  await page.mouse.move(r.x + r.width * end[0], r.y + r.height * end[1], { steps: 8 });
  await page.mouse.up();
}

const web = await webkit.launch();
try {
  const page = await setup(web);
  await ttt(page);
  const f = await read(page, () => ({ loser: __hm.S.forfeit.for, winner: __hm.S.forfeit.by, cards: __hm.S.forfeit.choices }));
  assert.equal(await page.locator('[data-a=pointsHeat]').count(), 0);
  await act(page, { a: 'pointsHeat', as: f.winner });
  assert.equal(await read(page, () => __hm.S.phase), 'result');
  assert.equal(await page.locator('[data-a=double]').isDisabled(), true);
  await act(page, { a: 'double', as: f.loser });
  assert.equal(await read(page, () => __hm.S.phase), 'result');
  await page.evaluate(k => { __hm.S.players[k].points = 4; __hm.render(); }, f.loser);
  await click(page, '[data-a=double]');
  assert.equal(await read(page, () => __hm.S.players[__hm.S.forfeit.for].points), 0);
  await roll(page, f.loser, 2);
  await roll(page, f.winner, 2);
  assert.equal(await read(page, () => __hm.S.phase), 'dice');
  assert.equal(await read(page, () => __hm.S.players[__hm.S.forfeit.for].points), 0);
  await roll(page, f.loser, 1);
  await roll(page, f.winner, 4);
  assert.deepEqual(await read(page, () => __hm.S.forfeit.choices), f.cards.map(card => ({ ...card, sec: card.sec * 2 })));
  assert.equal(await read(page, () => __hm.S.lvl), 0);
  await hand(page);
  await click(page, '[data-a=choose][data-i="0"]');
  assert.equal(await read(page, () => __hm.S.forfeit.chosen.t), f.cards[0].t);
  await click(page, '[data-a=skip]');
  assert.equal(await read(page, () => __hm.S.phase), 'menu');
  await click(page, '[data-a=pointsHeat]');
  await hand(page);
  await click(page, '[data-a=stakesLater]');
  assert.equal(await read(page, () => __hm.S.phase), 'menu');
  assert.equal(await read(page, () => __hm.S.lvl), 0);
  await ttt(page);
  const pair = await read(page, () => [__hm.S.forfeit.for, __hm.S.forfeit.by]);
  await page.evaluate(k => { __hm.S.players[k].points = 5; __hm.render(); }, pair[0]);
  await click(page, '[data-a=double]');
  await roll(page, pair[0], 6);
  await roll(page, pair[1], 1);
  assert.equal(await read(page, () => __hm.S.phase), 'menu');
  assert.equal(await page.evaluate(k => __hm.S.players[k].points, pair[0]), 1);
  console.log('PASS four-point dice entry, free tie reroll, original choices kept, heat vote opens only from menu and can be deferred');
  await page.close();

  const sports = await setup(web, true);
  await start(sports, 'pong', 'classic');
  assert.deepEqual(await read(sports, () => [__hm.S.g.cups.h.length, __hm.S.g.cups.g.length]), [3, 3]);
  await swipe(sports, '.pongfield', [.5, .92], [.5, .19]);
  assert.equal(await read(sports, () => __hm.S.g.last.hit), true);
  for (let i = 0; i < 11; i++) await swipe(sports, '.pongfield', [.5, .92], [.95, .7]);
  const pong = await read(sports, () => ({ winner: __hm.S.g.winner, attempts: __hm.S.g.attempts }));
  assert.ok(['h','g'].includes(pong.winner));
  assert.deepEqual(pong.attempts, { h: 6, g: 6 });
  await click(sports, '[data-a=go]');

  await start(sports, 'arch', 'quick');
  const target = sports.locator('[data-arch-aim]');
  async function shoot(hit) {
    const i = await read(sports, () => __hm.S.g.shots.length);
    const wind = await read(sports, () => __hm.S.g.winds[__hm.S.g.shots.length]);
    await target.waitFor();
    const r = await target.boundingBox();
    await sports.mouse.click(r.x + r.width * (hit ? (50 - wind) / 100 : .05), r.y + r.height * (hit ? .44 : .94));
    await click(sports, '[data-k=shoot]');
    return read(sports, () => __hm.S.g.shots.at(-1).pts);
  }
  assert.equal(await shoot(true), 10);
  assert.equal(await shoot(false), 0);
  assert.equal(await shoot(true), 20);
  assert.equal(await shoot(false), 0);
  assert.ok(['h','g'].includes(await read(sports, () => __hm.S.g.winner)));
  await click(sports, '[data-a=go]');
  console.log('PASS Beer Pong ends at its equal throw cap; Archery takes aim on the board and doubles the final arrow');

  await sports.clock.install();
  await start(sports, 'tank', 'quick');
  await sports.locator('.tank-box canvas').waitFor();
  for (let i = 0; i < 2; i++) {
    await sports.clock.runFor(1250);
    const canvas = await sports.locator('.tank-box canvas').boundingBox();
    await sports.mouse.move(canvas.x + canvas.width * .03, canvas.y + canvas.height * .5);
    await sports.mouse.down();
    await sports.clock.runFor(70);
    await sports.locator('[data-tank-dash=h]').press('Enter');
    await sports.clock.runFor(750);
    await sports.mouse.up();
    assert.match(await sports.locator('.tank-hud').textContent(), /takes the round/);
    await sports.clock.runFor(1100);
  }
  assert.equal(await read(sports, () => __hm.S.g.winner), 'g');
  assert.match(await sports.locator('.race-result').innerText(), /rounds won/);
  console.log('PASS Tank Push resolves ring-outs and ends at two round wins');
  await sports.close();
} finally {
  await web.close();
}

const cr = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
try {
  const host = await cr.newPage(device), guest = await cr.newPage(device);
  for (const page of [host, guest]) page.on('pageerror', error => errors.push(error.message));
  await host.goto(base);
  await click(host, '[data-local=host]');
  await host.waitForFunction(() => localStorage.getItem('hm-code'));
  const invite = await read(host, () => localStorage.getItem('hm-code'));
  await guest.goto(base + '?join=' + invite);
  await click(guest, '[data-local=join]');
  for (const [page, name] of [[host, 'Host'], [guest, 'Guest']]) {
    await page.locator('#nm').fill(name);
    await click(page, '[data-local=ready]');
  }
  await host.waitForFunction(() => __hm.S.phase === 'menu');
  const chooser = await read(host, () => __hm.S.chooser) === 'h' ? host : guest;
  await start(chooser, 'tank', 'quick');
  await guest.locator('.tank-box canvas').waitFor();
  await guest.locator('[data-tank-dash=g]:enabled').waitFor();
  const c = await guest.locator('.tank-box canvas').boundingBox();
  await guest.mouse.move(c.x + c.width * .97, c.y + c.height * .5);
  await guest.mouse.down();
  await host.waitForFunction(() => document.querySelector('.tank-hud')?.textContent.includes('Host takes the round'));
  await guest.waitForFunction(() => document.querySelector('.tank-hud')?.textContent.includes('Host takes the round'));
  await guest.mouse.up();
  console.log('PASS connected Tank Push browsers share guest steering and ring-out results');
} finally {
  await cr.close();
}
assert.deepEqual(errors, []);
