// Variation pass: bigger charades/draw banks + more per-word twists, and the co-op title is gone.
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
  await page.evaluate(() => { __hm.S.chooser = 'h'; __hm.S.v++; });

  // ---- the co-op game and its filter chip are gone ----
  const cat = await page.evaluate(() => ({
    ids: Object.keys(__hm.GAMES), n: Object.keys(__hm.GAMES).length,
    chips: [...document.querySelectorAll('[data-local=category]')].map(b => b.textContent.trim()),
  }));
  assert.equal(cat.n, 45, `catalog size, saw ${cat.n}`);
  assert.ok(!cat.ids.includes('keys'), 'Two Keys is not registered');
  assert.ok(!cat.chips.includes('Co-op'), `no Co-op chip, saw ${JSON.stringify(cat.chips)}`);
  const before = await page.evaluate(() => __hm.S.phase);
  await page.evaluate(() => __hm.doAct({ a: 'start', id: 'keys', as: __hm.S.chooser }));
  assert.equal(await page.evaluate(() => __hm.S.phase), before, 'starting the retired game is a no-op');
  console.log('PASS co-op: Two Keys retired, Co-op chip gone, 45 games');

  // ---- the banks themselves ----
  const banks = await page.evaluate(() => __hmVariation);
  const uniq = l => new Set(l).size === l.length;
  assert.deepEqual(banks.words.map(l => l.length), [50, 50, 50, 50, 50], 'charades: 50 words per level');
  assert.deepEqual(banks.draws.map(l => l.length), [40, 40, 40, 40, 40], 'draw: 40 words per level');
  assert.ok(banks.words.every(uniq), 'no duplicate charades words within a level');
  assert.ok(banks.draws.every(uniq), 'no duplicate draw words within a level');
  assert.ok(banks.charadeStyles.length >= 9 && new Set(banks.charadeStyles).size === banks.charadeStyles.length, 'charades has 9+ distinct twists');
  assert.ok(banks.drawStyles.length >= 9 && new Set(banks.drawStyles).size === banks.drawStyles.length, 'draw has 9+ distinct twists');
  console.log(`PASS banks: charades ${banks.words[0].length}/level · ${banks.charadeStyles.length} twists; draw ${banks.draws[0].length}/level · ${banks.drawStyles.length} twists`);

  // ---- draw: the dealt word is from the draw bank, the style from the draw twists ----
  await page.evaluate(() => __hm.doAct({ a: 'start', id: 'draw', as: __hm.S.chooser, val: 'classic' }));
  await page.waitForFunction(() => ['play', 'rules'].includes(__hm.S.phase));
  while (await page.evaluate(() => __hm.S.phase) === 'rules') {
    await page.locator('[data-a=ruleOk][data-val=keep]').first().click();
    await page.waitForTimeout(120);
  }
  await page.waitForSelector('#dpeek');
  await page.waitForTimeout(1400);
  const deal = await page.evaluate(() => {
    const pk = document.querySelector('#dpeek');
    pk.dispatchEvent(new Event('pointerdown'));
    const word = pk.textContent;
    pk.dispatchEvent(new Event('pointerup'));
    return { word, style: document.querySelector('#dword .kicker')?.textContent || '' };
  });
  assert.ok(banks.draws[0].includes(deal.word), `"${deal.word}" comes from the draw bank`);
  assert.ok(banks.drawStyles.includes(deal.style), `"${deal.style}" is a draw twist`);
  console.log(`PASS draw: dealt "${deal.word}" with twist "${deal.style}"`);
  await page.locator('.pausebtn').click();
  await page.locator('[data-a=backplay]').first().click();
  await page.waitForFunction(() => __hm.S.phase === 'menu');

  // ---- charades: challenge runs 4 turns, classic 2, words and twists come from the new banks ----
  const runCharades = async format => {
    await page.evaluate(f => __hm.doAct({ a: 'start', id: 'charades', as: __hm.S.chooser, val: f }), format);
    await page.waitForFunction(() => ['play', 'rules'].includes(__hm.S.phase));
    while (await page.evaluate(() => __hm.S.phase) === 'rules') {
      await page.locator('[data-a=ruleOk][data-val=keep]').first().click();
      await page.waitForTimeout(120);
    }
    const seen = [];
    for (let t = 0; t < 6; t++) {
      const st = await page.evaluate(() => ({ phase: __hm.S.phase, state: __hm.S.g?.state, actor: __hm.S.g?.actor, word: __hm.S.g?.word, style: __hm.S.g?.style, round: __hm.S.g?.round }));
      if (st.phase !== 'play' || st.state !== 'ready') break;
      await page.evaluate(a => __hm.doAct({ a: 'mv', k: 'begin', as: a }), st.actor);
      const live = await page.evaluate(() => ({ word: __hm.S.g.word, style: __hm.S.g.style, actor: __hm.S.g.actor }));
      // view() masks the word for the non-actor, so read the actor's card instead
      const cardWord = await page.locator('.card.huge2').first().textContent();
      seen.push({ word: cardWord.trim(), style: live.style });
      assert.ok(banks.words[0].includes(cardWord.trim()) || banks.words[1].includes(cardWord.trim()), `"${cardWord}" comes from the charades bank`);
      assert.ok(banks.charadeStyles.includes(live.style), `"${live.style}" is a charades twist`);
      await page.evaluate(() => { __hm.S.g.end = Date.now(); });
      await page.evaluate(() => __hm.doAct({ a: 'mv', k: 'timeup' }));
      await page.waitForTimeout(150);
    }
    const end = await page.evaluate(() => ({ phase: __hm.S.phase, winner: __hm.S.g?.winner, round: __hm.S.g?.round }));
    // a finished turn game waits on the "go" action (forfeit time), then the forfeit itself
    if (end.phase === 'play' && end.winner) {
      await page.evaluate(() => __hm.doAct({ a: 'go' }));
      await page.waitForTimeout(300);
    }
    if (end.phase !== 'menu') {
      for (let i = 0; i < 8 && (await page.evaluate(() => __hm.S.phase)) !== 'menu'; i++) {
        const c = page.locator('[data-a=confirm]').first();
        if (await c.count()) { await c.click(); await page.waitForTimeout(150); continue; }
        const d = page.locator('[data-a=done]').first();
        if (await d.count()) { await d.click(); await page.waitForTimeout(300); continue; }
        await page.waitForTimeout(200);
      }
    }
    return { seen, end };
  };
  const challenge = await runCharades('challenge');
  assert.equal(challenge.seen.length, 4, `challenge runs two turns each, saw ${challenge.seen.length}`);
  assert.equal(new Set(challenge.seen.map(s => s.word)).size, 4, `challenge deals four different words, saw ${JSON.stringify(challenge.seen)}`);
  console.log(`PASS charades challenge: 4 turns, words ${JSON.stringify(challenge.seen.map(s => s.word))}`);

  const classic = await runCharades('classic');
  assert.equal(classic.seen.length, 2, `classic runs one turn each, saw ${classic.seen.length}`);
  console.log(`PASS charades classic: 2 turns, words ${JSON.stringify(classic.seen.map(s => s.word))}`);
  assert.deepEqual(errors, []);
} finally { await web.close(); }
