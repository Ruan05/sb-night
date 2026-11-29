// Game Night journey mode: no-skip gates, act breaks with consent votes, hat-trick inside a night,
// sudden death on a tie, the Champion’s Prize, the crown screen — plus free-play and Wordle regressions.
import assert from 'node:assert/strict';
import { webkit, devices } from 'playwright';

const base = process.env.BASE || 'http://127.0.0.1:8812/';
const CROWN_LVL = 4; // XXX — the top of the heat ladder
const device = devices['iPhone 13'];
const errors = [];
const click = (page, selector) => page.locator(selector).click({ timeout: 15000 });
const read = (page, expression) => page.evaluate(expression);
const hand = async page => {
  if (await page.locator('[data-local=holder]').isVisible()) await click(page, '[data-local=holder]');
};
async function setup(browser) {
  const page = await browser.newPage(device);
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(new URL('hm/', base).href);
  await click(page, '[data-local=solo]');
  for (const [i, name] of ['Player A', 'Player B'].entries()) {
    await page.locator('[data-local=holder]').waitFor();
    await hand(page);
    await page.locator('#nm').fill(name);
    await click(page, '[data-local=ready]');
  }
  await page.waitForFunction(() => __hm.S.phase === 'menu');
  return page;
}
const NIGHT_PLAN = acts => acts.map(act => ({ id: 'ttt', act, fmt: null }));
async function rigPlan(page, plan) {
  await page.evaluate(plan => { __hm.S.night.plan = plan; __hm.render(); }, plan);
}
async function goNextGame(page) {
  await click(page, '[data-a=nightGo]');
  await page.waitForFunction(() => ['play', 'rules'].includes(__hm.S.phase));
  while (await read(page, () => __hm.S.phase) === 'rules') {
    await page.locator('[data-a=ruleOk][data-val=keep]').first().click();
    await page.waitForTimeout(120);
  }
  await page.waitForFunction(() => __hm.S.phase === 'play');
}
async function winTtt(page, who) {
  await page.evaluate(who => {
    const S = __hm.S;
    S.g.turn = who;
    __hm.doAct({ a: 'mv', i: 0, as: who });
    __hm.doAct({ a: 'mv', i: 3, as: S.g.turn });
    __hm.doAct({ a: 'mv', i: 1, as: who });
    __hm.doAct({ a: 'mv', i: 4, as: S.g.turn });
    __hm.doAct({ a: 'mv', i: 2, as: who });
    __hm.doAct({ a: 'go' });
  }, who);
  await hand(page);
}
async function settleForfeit(page) {
  await page.waitForFunction(() => __hm.S.phase === 'result' && __hm.S.forfeit && __hm.S.forfeit.choices);
  await page.locator('[data-a=choose]').first().click();
  await page.waitForFunction(() => ['forfeit', 'result'].includes(__hm.S.phase) && __hm.S.forfeit.chosen);
  for (let i = 0; i < 4 && (await page.locator('[data-a=confirm]').count()); i++) {
    await page.locator('[data-a=confirm]').first().click();
    await page.waitForTimeout(150);
  }
  await page.waitForFunction(() => !document.querySelector('[data-a=done][disabled]'));
  await click(page, '[data-a=done]');
}
async function voteHeat(page, val) {
  await page.waitForFunction(() => __hm.S.phase === 'stakes');
  await hand(page);
  await click(page, `[data-a=stake][data-val=${val}]`);
  await hand(page);
  await click(page, `[data-a=stake][data-val=${val}]`);
}
async function startNight(page, val) {
  await click(page, `[data-a=nightStart][data-val=${val}]`);
  await page.waitForFunction(() => __hm.S.phase === 'interlude' && __hm.S.night.stage === 'map');
}
const noExits = page => Promise.all(['skip', 'mercy', 'double'].map(a =>
  page.locator(`[data-a=${a}]`).count().then(n => assert.equal(n, 0, `night mode must not offer ${a}`))));

const web = await webkit.launch();
try {
  // ---------- A · full standard night, one player takes everything ----------
  const a = await setup(web);
  assert.equal(await a.locator('[data-a=nightStart]').count(), 4);
  assert.ok(await a.locator('[data-a=nightStart][data-val=marathon]').isVisible());
  assert.ok(await a.locator('.night-launch:has-text("XXX")').count() >= 1, 'the night entry states the full ladder up to XXX');
  await startNight(a, 'standard');
  assert.ok(await a.locator('text=last game is offered at 🔞 XXX').count() >= 1, 'the night map states the automatic finale offer');
  assert.equal(await read(a, () => __hm.S.night.plan.length), 8, '6 games + a Twist & Touch interlude after each heat vote');
  assert.equal(await a.locator('.night-act').count(), 3);
  assert.equal(await a.locator('.night-game').count(), 8);
  assert.equal(await a.locator('text=· interlude').count(), 2, 'the map shows the two interludes');
  const before = await read(a, () => __hm.S.night.plan.map(p => p.id).join(','));
  await click(a, '[data-a=nightShuffle]');
  assert.notEqual(await read(a, () => __hm.S.night.plan.map(p => p.id).join(',')), before);
  assert.ok(await a.locator('[data-a=nightShuffle][disabled]').count());
  await rigPlan(a, NIGHT_PLAN([0, 0, 1, 1, 2, 2]));
  await goNextGame(a);
  let actsVoted = 0;
  for (let i = 0; i < 6; i++) {
    if (i > 0) await goNextGame(a);
    await winTtt(a, 'h');
    await noExits(a);
    if (i === 2) {
      const hat = await read(a, () => ({ n: __hm.S.forfeit.choices.length, swapLimit: __hm.S.forfeit.swapLimit }));
      assert.ok(hat.n >= 5, `hat trick must deal 4+3 choices, saw ${hat.n}`);
      assert.equal(hat.swapLimit, 1);
    }
    await settleForfeit(a);
    const phase = await read(a, () => __hm.S.phase);
    if (i === 1 || i === 3) {
      assert.equal(phase, 'stakes', `act break vote expected after game ${i + 1}`);
      await voteHeat(a, 'up'); actsVoted++;
    } else if (i === 4) {
      // the finale offer fires by itself before the last game — no pause-menu hunting
      assert.equal(phase, 'stakes', 'the night automatically offers the finale vote before the last game');
      const to = await read(a, () => __hm.S.stakes.night);
      assert.equal(to.to, CROWN_LVL, 'the finale vote targets XXX');
      assert.equal(to.finale, 1, 'the finale vote is flagged in the flow');
      await voteHeat(a, 'up'); actsVoted++;
      assert.equal(await read(a, () => __hm.S.lvl), CROWN_LVL, 'the night reached XXX through its own flow');
    } else if (i < 5) assert.equal(phase, 'interlude');
  }
  assert.equal(actsVoted, 3);
  assert.equal(await read(a, () => __hm.S.lvl), CROWN_LVL, 'act votes plus the finale offer carry the night to XXX');
  // champion’s prize
  assert.equal(await read(a, () => __hm.S.forfeit.champion), 1);
  await hand(a);
  assert.ok(await a.locator('text=Champion’s Prize').first().isVisible());
  await noExits(a);
  await settleForfeit(a);
  await a.waitForFunction(() => __hm.S.phase === 'final');
  assert.ok(await a.locator('h1:has-text("Player A is tonight’s champion")').isVisible());
  assert.ok(await a.locator('text=6 – 0').first().isVisible());
  assert.equal(await a.locator('.night-recap span').count(), 6);
  assert.ok(await read(a, () => __hm.S.night.paid) >= 6);
  await click(a, '[data-a=nightAgain]');
  await a.waitForFunction(() => __hm.S.phase === 'interlude' && __hm.S.night.stage === 'map' && __hm.S.night.score.h === 0);
  await click(a, '.pausebtn');
  assert.ok(await a.locator('text=Abandon the night').first().isVisible());
  assert.equal(await a.locator('[data-a=skip]').count(), 0);
  await click(a, '[data-a=nightQuit]');
  await a.waitForFunction(() => __hm.S.phase === 'menu' && !__hm.S.night.on);
  console.log('PASS standard night: map + reshuffle, acts with consent votes, hat-trick, no exits, champion’s prize, crown, fresh night, abandon');

  // ---------- B · tie forces sudden death; declines keep heat; mid-night vote from pause ----------
  const b = await setup(web);
  await startNight(b, 'quick');
  await rigPlan(b, NIGHT_PLAN([0, 0, 1, 1, 2, 2]));
  await goNextGame(b);
  for (let i = 0; i < 6; i++) {
    if (i > 0) await goNextGame(b);
    if (i === 4) {
      // pause mid-game: the free mid-night raise is offered and returns to the board
      await click(b, '.pausebtn');
      await click(b, '[data-a=nightHeat]');
      await voteHeat(b, 'up');
      assert.equal(await read(b, () => __hm.S.phase), 'play');
      assert.equal(await read(b, () => __hm.S.lvl), 1);
    }
    await winTtt(b, i % 2 ? 'g' : 'h');
    await settleForfeit(b);
    // declines everywhere — including the automatic finale offer before the last game
    if (i === 1 || i === 3 || i === 4) await voteHeat(b, 'stay');
  }
  const sudden = await read(b, () => ({ phase: __hm.S.phase, len: __hm.S.night.plan.length, item: __hm.S.night.plan[6] }));
  assert.equal(sudden.phase, 'interlude');
  assert.equal(sudden.len, 7);
  assert.ok(sudden.item.sudden, 'a sudden-death game is dealt on a tie');
  assert.ok(['tank', 'darts', 'arch', 'rps'].includes(sudden.item.id), `pool game expected, saw ${sudden.item.id}`);
  await rigPlan(b, NIGHT_PLAN([0, 0, 1, 1, 2, 2]).concat([{ id: 'ttt', act: 2, fmt: null, sudden: 1 }]));
  await goNextGame(b);
  await winTtt(b, 'h');
  await settleForfeit(b);
  assert.equal(await read(b, () => __hm.S.forfeit.champion), 1);
  await hand(b);
  await settleForfeit(b);
  await b.waitForFunction(() => __hm.S.phase === 'final');
  assert.ok(await b.locator('text=4 – 3').first().isVisible());
  console.log('PASS quick night: declined votes keep heat, mid-night raise from pause, tie → sudden death, crown');

  // ---------- C · free play untouched + spicy Wordle explains itself ----------
  const c = await setup(web);
  await read(c, () => __hm.doAct({ a: 'start', id: 'ttt', as: __hm.S.chooser }));
  await c.waitForFunction(() => ['play', 'rules'].includes(__hm.S.phase));
  while (await read(c, () => __hm.S.phase) === 'rules') {
    await click(c, '[data-a=ruleOk][data-val=keep]');
    await c.waitForTimeout(120);
  }
  await winTtt(c, 'h');
  assert.ok(await c.locator('[data-a=skip]').count() >= 1, 'free play still offers the skip');
  await click(c, '[data-a=skip]');
  await c.waitForFunction(() => __hm.S.phase === 'menu');
  // wordle: clue, legend and the three-guess hint
  await read(c, () => __hm.doAct({ a: 'start', id: 'wordle', as: __hm.S.chooser }));
  await c.waitForSelector('.wd-clue');
  const clue = await c.locator('.wd-clue').textContent();
  assert.ok(/Clue:/.test(clue), `a clue line must explain the word to hunt, saw: ${clue}`);
  const dbg = await read(c, () => window.__wordleDebug);
  assert.ok(dbg.clue && dbg.clue.length > 8, 'every word carries its own hand-written clue');
  assert.ok(clue.includes(dbg.clue), 'the clue on screen is the authored clue for tonight’s word');
  assert.ok(dbg.tier, `the word is heat-tiered, saw ${JSON.stringify(dbg)}`);
  assert.ok(await c.locator('text=right letter, right spot').count() >= 1, 'the colour legend must be shown');
  const word = await read(c, () => window.__wordleDebug.word);
  const wrong = 'qwxfjvhz'.split('').filter(ch => !word.includes(ch)).slice(0, 5);
  assert.equal(wrong.length, 5);
  await c.waitForSelector('.wd-veil.show');
  await c.waitForFunction(() => !document.querySelector('.wd-veil.show'));
  for (let row = 0; row < 3; row++) {
    for (const ch of wrong) await click(c, `[data-k=${ch}]`);
    await click(c, '[data-k=enter]');
    await c.waitForTimeout(2100);
  }
  const msg = await c.locator('#wdmsg').textContent();
  assert.ok(/Hint: starts with/.test(msg), `three wrong guesses must reveal a hint, saw: ${msg}`);
  assert.ok(msg.toUpperCase().includes(word[0].toUpperCase()), 'the hint letter must match the secret word');
  await click(c, '.pausebtn');
  await click(c, '[data-a=backplay]');
  await c.waitForFunction(() => __hm.S.phase === 'menu');
  console.log('PASS free play keeps its skip; Wordle shows clue, legend and a first-letter hint');

  // ---------- D · quick night: the act break IS the finale, so one vote offers XXX ----------
  const d = await setup(web);
  await startNight(d, 'quick');
  await rigPlan(d, NIGHT_PLAN([0, 0, 1, 2]));
  await goNextGame(d);
  for (let i = 0; i < 4; i++) {
    if (i > 0) await goNextGame(d);
    await winTtt(d, 'h');
    await settleForfeit(d);
    const phase = await read(d, () => __hm.S.phase);
    if (i === 1) {
      assert.equal(phase, 'stakes');
      await voteHeat(d, 'up');
    } else if (i === 2) {
      // the last game also opens act III: the single combined vote must offer the top heat
      assert.equal(phase, 'stakes', 'combined act-break/finale vote before the quick night’s last game');
      const to = await read(d, () => __hm.S.stakes.night);
      assert.equal(to.to, CROWN_LVL, 'the combined vote targets XXX');
      assert.equal(to.finale, 1, 'the combined vote carries the finale flag');
      await voteHeat(d, 'up');
      assert.equal(await read(d, () => __hm.S.lvl), CROWN_LVL, 'even a quick night covers the ladder to XXX');
    } else if (i < 3) assert.equal(phase, 'interlude');
  }
  await hand(d);
  await settleForfeit(d); // champion’s prize at XXX
  await d.waitForFunction(() => __hm.S.phase === 'final');
  assert.ok(await d.locator('text=4 – 0').first().isVisible());
  console.log('PASS quick night: the combined act-break/finale vote takes a 4-game night to XXX');

  assert.deepEqual(errors, []);
  console.log('ALL night-mode checks passed');
} finally {
  await web.close();
}
