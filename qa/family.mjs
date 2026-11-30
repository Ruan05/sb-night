// Family Game Night (family/): the all-ages build. Quiet mode is forced, the adult content modules
// are never downloaded, every visible surface stays clean, and Game Night still crowns a champion.
import assert from 'node:assert/strict';
import { webkit, devices } from 'playwright';

const base = process.env.BASE || 'http://127.0.0.1:8812/';
const device = devices['iPhone 13'];
const errors = [];
const click = (page, selector) => page.locator(selector).click({ timeout: 15000 });
const read = (page, expression, arg) => page.evaluate(expression, arg);
const hand = async page => {
  if (await page.locator('[data-local=holder]').isVisible()) await click(page, '[data-local=holder]');
};
const ADULT = /forfeit|\bdare\b|dared|strip|spicy|xxx|loser|kiss|cuddl|stake|naught|sexy|flirt|softer version|slower version|champion[’']s prize|wild draw|wild card|double or nothing|mercy|your partner|slow burn|adults 18|18\+|hot moves|nude|undress|🔞|💋|🌶️|🌡️|💞|🫦|👄| pdapriv/i;
const clean = (label, text) => {
  const hit = String(text).match(ADULT);
  assert.ok(!hit, `${label} leaked adult copy: ${hit} :: ${String(text).slice(0, 300)}`);
};
const bodyText = async page => (await read(page, () => document.body.innerText)).toLowerCase();

async function familySolo(browser) {
  const page = await browser.newPage(device);
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(new URL('family/', base).href);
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
const startGame = (page, id) => page.evaluate(gid => { __hm.doAct({ a: 'start', id: gid, as: __hm.S.chooser }); }, id)
  .then(() => page.waitForFunction(() => ['play', 'rules'].includes(__hm.S.phase), null, { timeout: 15000 }));
async function winTtt(page, who) {
  await read(page, who => {
    const S = __hm.S;
    S.g.turn = who;
    __hm.doAct({ a: 'mv', i: 0, as: who });
    __hm.doAct({ a: 'mv', i: 3, as: S.g.turn });
    __hm.doAct({ a: 'mv', i: 1, as: who });
    __hm.doAct({ a: 'mv', i: 4, as: S.g.turn });
    __hm.doAct({ a: 'mv', i: 2, as: who });
  }, who);
}

const web = await webkit.launch();
try {
  // ---------- landing ----------
  {
    const page = await web.newPage(device);
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(new URL('family/', base).href);
    await page.locator('h1').waitFor();
    assert.equal((await page.locator('h1').innerText()).toLowerCase(), 'family game night');
    const text = await bodyText(page);
    clean('landing', text);
    assert.ok(text.includes('all ages'), 'landing must say All ages');
    assert.equal(await page.locator('a[href*="sb/"]').count(), 0, 'no Slow Burn link on the family landing');
    await page.close();
    console.log('✓ landing');
  }

  // ---------- solo boot, forced quiet ----------
  const page = await familySolo(web);
  {
    const S = await read(page, () => ({ noStakes: __hm.S.noStakes, cap: __hm.S.cap, lvl: __hm.S.lvl }));
    assert.equal(S.noStakes, true, 'family sessions are quiet (no stakes)');
    assert.equal(S.cap, 0, 'family heat ladder is locked to 0');
    assert.equal(S.lvl, 0, 'family stays at level 0');
    clean('setup+menu', await bodyText(page));
    console.log('✓ quiet solo session');
  }

  // ---------- catalog: 44 games, renames, no twist ----------
  {
    const cat = await read(page, () => ({ ids: Object.keys(__hm.GAMES), names: Object.values(__hm.GAMES).map(G => G.name) }));
    assert.equal(cat.ids.length, 44, `family catalog should be 44 games, got ${cat.ids.length}`);
    assert.ok(!cat.ids.includes('twist'), 'Twist & Touch must not ship in family mode');
    for (const good of ['Charades', 'Cup Pong', 'Ludo', 'Battleship', 'Mini Golf', 'Tenpin Lanes', 'Wordle', 'Who Knows Me?'])
      assert.ok(cat.names.includes(good), `family catalog is missing the clean name "${good}"`);
    for (const bad of ['Twist & Touch', 'Hot Charades', 'Beer Pong', 'Ludo XXX', 'Strip Battleship', 'After Dark Mini Golf', 'Velvet Lanes', 'Spicy Wordle', 'Two Keys (co-op)'])
      assert.ok(!cat.names.includes(bad), `family catalog still shows "${bad}"`);
    console.log('✓ catalog names');
  }

  // ---------- adult modules never downloaded ----------
  {
    const resources = await read(page, () => performance.getEntriesByType('resource').map(r => r.name).join('\n'));
    for (const banned of ['content.js', 'forfeits.js', 'sexed.js', 'camera-prompts.js', 'evening-deck.js', 'pose-cards.js', 'twist.js'])
      assert.ok(!resources.includes(`/${banned}?`), `family must not download ${banned}`);
    assert.ok(resources.includes('/family-content.js?'), 'family-content.js must be downloaded');
    assert.ok(typeof await read(page, () => window.CARDKIT) === 'undefined', 'content.js must not have run');
    assert.ok(typeof await read(page, () => window.SEXED) === 'undefined', 'sexed.js must not have run');
    assert.ok(typeof await read(page, () => window.PoseCards) === 'undefined', 'pose-cards.js must not have run');
    console.log('✓ no adult modules fetched');
  }

  // ---------- word boards scrubbed ----------
  {
    const flat = await read(page, () => window.HM_WORDS.flatMap(s => [...s]));
    for (const bad of ['CLIT', 'ASS', 'ASSE', 'PISS', 'LUST', 'RANDY', 'HEROIN', 'EROS'])
      assert.ok(!flat.includes(bad), `board word list still contains ${bad}`);
  }

  // ---------- quiet game flow: win Tic-Tac-Toe, no forfeit ----------
  {
    await startGame(page, 'ttt');
    await page.waitForFunction(() => __hm.S.phase === 'play');
    await winTtt(page, 'h');
    await hand(page);
    await read(page, () => { __hm.doAct({ a: 'go' }); });
    await page.waitForFunction(() => __hm.S.phase === 'menu');
    assert.equal(await read(page, () => __hm.S.forfeit), null, 'quiet games never deal a forfeit');
    assert.equal(await page.locator('[data-a=choose]').count(), 0);
    assert.equal(await page.locator('[data-a=skip]').count(), 0);
    assert.equal(await page.locator('[data-a=double]').count(), 0);
    console.log('✓ quiet end-of-game: straight back to the menu');
  }

  // ---------- pause sheet ----------
  {
    await startGame(page, 'ttt');
    await page.waitForFunction(() => __hm.S.phase === 'play');
    await click(page, '[data-a=pause]');
    await page.locator('[data-a=resume]').waitFor();
    const sheet = await bodyText(page);
    clean('pause sheet', sheet);
    assert.ok(sheet.includes('end for today'), 'family pause offers End for today');
    assert.equal(await page.locator('[data-a=nightHeat]').count(), 0, 'no heat vote in the pause sheet');
    assert.equal(await page.locator('[data-a=cool]').count(), 0, 'no Lower-the-stakes in the pause sheet');
    await click(page, '[data-a=resume]');
    // end the match cleanly for the next block
    await read(page, () => { __hm.S.g.b = ['h','h','h','g','g','g','h','h','h']; __hm.S.g.winner = 'draw'; __hm.doAct({ a: 'go' }); });
    await page.waitForFunction(() => __hm.S.phase === 'menu');
    console.log('✓ pause sheet');
  }

  // ---------- family banks: charades, quiz, draw, wordle ----------
  {
    // charades
    await startGame(page, 'charades');
    await read(page, () => { __hm.S.g.actor = __hm.S.g.turn = __hm.me; });
    await page.locator('[data-a=mv][data-k=begin]').waitFor();
    await click(page, '[data-a=mv][data-k=begin]');
    const word = await read(page, () => __hm.S.g.word);
    const inCharades = await read(page, w => window.HM_FAMILY_WORDS[0].includes(w), word);
    assert.ok(inCharades, `charades dealt "${word}" — not from the family bank`);
    clean('charades', await bodyText(page));
    await read(page, () => { __hm.S.g.winner = 'draw'; __hm.S.g.state = 'done'; __hm.doAct({ a: 'go' }); });
    await page.waitForFunction(() => __hm.S.phase === 'menu');

    // quiz
    await startGame(page, 'quiz');
    const q = await read(page, () => __hm.S.g.q && __hm.S.g.q[0]);
    const inQuiz = await read(page, q => window.HM_FAMILY_QUIZ.some(lvl => lvl.some(item => item[0] === q)), q);
    assert.ok(inQuiz, `quiz dealt "${q}" — not from the family bank`);
    clean('quiz', await bodyText(page));
    await read(page, () => { __hm.S.g.winner = 'draw'; __hm.doAct({ a: 'go' }); });
    await page.waitForFunction(() => __hm.S.phase === 'menu');

    // draw & guess: hold the peek to reveal the prompt
    await startGame(page, 'draw');
    await page.locator('#dpeek').waitFor({ timeout: 20000 });
    const peek = page.locator('#dpeek');
    await peek.dispatchEvent('pointerdown');
    const drawn = (await peek.innerText()).trim();
    await peek.dispatchEvent('pointerup');
    const inDraws = await read(page, w => window.HM_FAMILY_DRAWS[0].includes(w), drawn);
    assert.ok(inDraws, `draw & guess dealt "${drawn}" — not from the family bank`);
    clean('draw', await bodyText(page));
    await read(page, () => { __hm.S.g.winner = 'draw'; __hm.doAct({ a: 'go' }); });
    await page.waitForFunction(() => __hm.S.phase === 'menu');

    // wordle: the clue must come from the family tier
    await startGame(page, 'wordle');
    await page.locator('#wdclue').waitFor({ timeout: 20000 });
    const clue = await read(page, () => document.querySelector('#wdclue').innerText.replace(/^💡 Clue: /, ''));
    const inWordle = await read(page, c => window.HM_FAMILY_WORDLE.some(([w, cl]) => cl === c), clue);
    assert.ok(inWordle, `wordle clue "${clue}" — not from the family tier`);
    clean('wordle', await bodyText(page));
    await read(page, () => { __hm.S.g.winner = 'draw'; __hm.doAct({ a: 'go' }); });
    await page.waitForFunction(() => __hm.S.phase === 'menu');
    console.log('✓ family banks: charades, quiz, draw, wordle');
  }

  // ---------- game night: champion crowned, no stakes ----------
  {
    await click(page, '[data-a=nightStart][data-val=quick]');
    await page.waitForFunction(() => __hm.S.phase === 'interlude' && __hm.S.night.stage === 'map');
    const mapText = await bodyText(page);
    clean('night map', mapText);
    assert.ok(mapText.includes('family game night'), 'night map is the family edition');
    assert.equal(await read(page, () => __hm.S.night.cap), 0, 'family night heat cap is 0');
    await read(page, () => { __hm.S.night.plan = [{ id: 'ttt', act: 0 }, { id: 'ttt', act: 0 }, { id: 'ttt', act: 1 }, { id: 'ttt', act: 2 }]; __hm.render(); });
    for (const [i, who] of ['h', 'g', 'h', 'h'].entries()) {
      await click(page, '[data-a=nightGo]');
      await page.waitForFunction(() => __hm.S.phase === 'play');
      await winTtt(page, who);
      await hand(page);
      await read(page, () => { __hm.doAct({ a: 'go' }); });
      await page.waitForFunction(() => ['interlude', 'final'].includes(__hm.S.phase));
      assert.equal(await read(page, () => __hm.S.phase === 'stakes'), false, 'family night never stops for a heat vote');
      assert.equal(await read(page, () => __hm.S.forfeit), null, 'family night deals no forfeits');
      if (i < 3) clean(`night interlude ${i + 1}`, await bodyText(page));
    }
    await page.waitForFunction(() => __hm.S.phase === 'final');
    const crown = await bodyText(page);
    clean('night crown', crown);
    assert.ok(crown.includes('tonight’s champion') || crown.includes('tonight\u2019s champion') || crown.includes('tonight?s champion'), `crown screen text: ${crown.slice(0, 200)}`);
    assert.ok(crown.includes('bragging rights'), 'family prize is bragging rights');
    assert.ok(crown.includes('3 – 1') || crown.includes('3 – 1'), 'final score 3–1 on the crown screen');
    console.log('✓ family game night crowns a champion');
  }

  // ---------- storage namespace + resume ----------
  {
    const keys = await read(page, () => Object.keys(localStorage).filter(k => k.startsWith('hm-') || k.startsWith('fam-')));
    assert.ok(keys.includes('fam-hm-solo'), 'family saves under fam-hm-solo');
    assert.ok(!keys.includes('hm-solo') && !keys.includes('hm-state'), 'adult save keys stay untouched');
    await page.goto(new URL('family/', base).href);
    await page.locator('[data-local=resumeSolo]').waitFor();
    const resume = await bodyText(page);
    clean('resume landing', resume);
    console.log('✓ namespaced saves and resume');
  }

  assert.deepEqual(errors, [], `page errors: ${errors.join(' | ')}`);
  console.log('\nFAMILY SUITE GREEN');
} finally {
  await web.close();
}
