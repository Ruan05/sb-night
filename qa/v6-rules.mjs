// v6 deterministic checks: unique catalog ids and aliases, owner decisions (no heat selector, no media
// toggle, food pre-excluded, old-save migration), the two-player confirm gate, carried-rule cancellation,
// the shuffle bag across a reload, subpath assets and the /hm/ redirect.
// BASE = the site root (default http://127.0.0.1:8810/). SUBPATH_BASE (optional) = the same files served
// under /sb-night/ to prove every asset resolves under the GitHub Pages subpath.
import assert from 'node:assert/strict';
import { chromium, devices } from 'playwright';
const base = process.env.BASE || 'http://127.0.0.1:8810/';
const subBase = process.env.SUBPATH_BASE || '';
const browser = await chromium.launch();
const errors = [];
const pass = n => console.log('PASS', n);
const make = async () => {
  const p = await browser.newPage(devices['iPhone 13']);
  p.on('pageerror', e => errors.push(e.message));
  p.warnings = []; p.on('console', m => { if (m.type() === 'warning') p.warnings.push(m.text()); if (m.type() === 'error') errors.push(m.text()); });
  return p;
};
const hand = async p => { if (await p.locator('[data-local=holder]').isVisible()) await p.locator('[data-local=holder]').click(); };
const ev = (p, fn, arg) => p.evaluate(fn, arg);
async function soloSetup(p, url, names = ['Ruan', 'Anna']) {
  await p.goto(url, { waitUntil: 'domcontentloaded' });
  await p.evaluate(() => localStorage.clear());
  await p.reload({ waitUntil: 'domcontentloaded' });
  await p.locator('[data-local=solo]').click();
  for (const n of names) { await p.locator('[data-local=holder]').waitFor(); await hand(p); await p.locator('#nm').fill(n); await p.locator('[data-local=ready]').click(); }
}
const winTtt = p => ev(p, () => {
  const S = __hm.S; S.streak = null;
  __hm.doAct({ a: 'start', id: 'ttt', as: S.chooser });
  if (S.phase === 'rules') return 'rules';
  for (const i of (S.g.turn === 'h' ? [0, 3, 1, 4, 2] : [0, 3, 1, 4, 8, 5])) __hm.doAct({ a: 'mv', i, as: S.g.turn });
  __hm.doAct({ a: 'go' });
  return S.phase;
});

try {
  // Isolate this suite's card and rule checks from automatic milestone votes.
  // The heat-ladder suite exercises those votes end to end.
  // ---------- 1. catalog ----------
  const p = await make();
  await soloSetup(p, base);
  await ev(p, () => { __hm.S.heatOffered = 100; });
  const cat = await ev(p, () => ({ n: Object.keys(__hm.GAMES).length, dupes: __hm.DUPES.slice(), ids: Object.keys(__hm.GAMES) }));
  assert.equal(cat.n, 45); assert.deepEqual(cat.dupes, []);
  assert.equal(new Set(cat.ids).size, cat.ids.length);
  for (const gone of ['archery', 'slice', 'cards', 'words']) assert.ok(!cat.ids.includes(gone), gone + ' retired');
  const rejected = await ev(p, () => __hm.register('ttt', { name: 'Impostor' }, 'qa'));
  assert.equal(rejected, false);
  assert.ok(p.warnings.some(w => /duplicate game id "ttt"/.test(w)), 'duplicate registration warns');
  assert.equal(await ev(p, () => __hm.GAMES.ttt.name), 'Tic-Tac-Toe');
  assert.deepEqual(await ev(p, () => ['archery', 'slice', 'cards', 'words', 'ttt', 'nope'].map(__hm.resolveId)), ['arch', 'fruit', 'e8', 'whunt', 'ttt', 'nope']);
  assert.deepEqual(await ev(p, () => ['basket', 'bowling', 'relay'].map(id => __hm.GAMES[id].variantOf)), ['hoops', 'bowl', 'gaunt']);
  pass('45 unique ids, duplicate registration rejected with a warning, aliases and variants');

  // ---------- 2. both-confirm gate ----------
  assert.equal(await winTtt(p), 'result'); await hand(p);
  await ev(p, () => { __hm.S.forfeit.choices = [{ t: 'QA two-person card', sec: 30, both: true, kind: 'dare', tags: [], alt: 'QA softer' }]; __hm.render(); });
  await hand(p);
  await p.locator('[data-a=choose]').first().click(); await hand(p);
  const F0 = await ev(p, () => ({ ok: __hm.S.forfeit.ok, deal: __hm.S.forfeit.deal }));
  assert.deepEqual(F0.ok, { h: false, g: false });
  assert.equal(await p.locator('[data-a=timer]').count(), 0, 'no timer before consent');
  assert.ok(await p.locator('[data-a=done]').isDisabled(), 'done disabled before consent');
  await ev(p, d => { __hm.doAct({ a: 'timer', deal: d }); __hm.doAct({ a: 'done', deal: d }); }, F0.deal);
  assert.equal(await ev(p, () => __hm.S.timer), null); assert.equal(await ev(p, () => __hm.S.phase), 'forfeit');
  // Softer version one tap away, and switching resets consent.
  await p.locator('[data-a=soft]').click();
  assert.match(await p.locator('.card').innerText(), /QA softer/);
  await p.locator('[data-a=soft]').click();
  await p.locator('[data-a=confirm][data-as=h]').click();
  assert.ok(await p.locator('[data-a=done]').isDisabled(), 'one yes is not enough');
  await ev(p, () => __hm.doAct({ a: 'confirm', deal: 'stale', as: 'g' }));
  assert.equal(await ev(p, () => __hm.S.forfeit.ok.g), false, 'stale deal id cannot confirm');
  await p.locator('[data-a=confirm][data-as=g]').click();
  await p.locator('[data-a=timer]').click();
  assert.ok(await ev(p, () => !!__hm.S.timer), 'timer starts only after both');
  await p.locator('[data-a=done]').click();
  assert.equal(await ev(p, () => __hm.S.phase), 'menu');
  pass('both:true cards wait for both players before any timer, and the softer version is one tap away');

  // ---------- 3. carried rule: stable id, no reactivation, re-confirm and cancel ----------
  assert.equal(await winTtt(p), 'result'); await hand(p);
  await ev(p, () => { __hm.S.forfeit.choices = [{ t: 'QA rule card', r: 'Kiss between turns', n: 2, kind: 'rule', tags: [] }]; __hm.render(); });
  await hand(p); await p.locator('[data-a=choose]').first().click(); await hand(p);
  const deal = await ev(p, () => __hm.S.forfeit.deal);
  await p.locator('[data-a=done]').click();
  const rules1 = await ev(p, () => __hm.S.rules.map(r => r.id));
  assert.equal(rules1.length, 1); assert.equal(rules1[0], 'r' + deal);
  // Replays of the same done (stale version, same deal) never add it again.
  await ev(p, d => { __hm.doAct({ a: 'done', deal: d }); }, deal);
  assert.equal(await ev(p, () => __hm.S.rules.length), 1);
  // Reload: the rule survives once, the bag survives, nothing re-activates.
  const bagsBefore = await ev(p, () => JSON.stringify(__hm.S.bags));
  await p.reload({ waitUntil: 'domcontentloaded' }); await p.locator('[data-local=resumeSolo]').click();
  await p.waitForFunction(() => window.__hm && __hm.S);
  assert.equal(await ev(p, () => __hm.S.rules.length), 1);
  assert.equal(await ev(p, () => JSON.stringify(__hm.S.bags)), bagsBefore);
  // Next match: both re-confirm; either can end the rule; ending costs nothing.
  const pts = await ev(p, () => [__hm.S.players.h.points, __hm.S.players.g.points]);
  assert.equal(await ev(p, () => { __hm.doAct({ a: 'start', id: 'ttt', as: __hm.S.chooser }); return __hm.S.phase; }), 'rules');
  await hand(p);
  assert.equal(await p.locator('.rule-list li').count(), 1);
  await p.locator('[data-a=ruleOk][data-val=keep][data-as=h]').click();
  assert.equal(await ev(p, () => __hm.S.phase), 'rules', 'one confirmation does not start the match');
  await p.locator('[data-a=ruleOk][data-val=drop]').click();
  assert.equal(await ev(p, () => __hm.S.phase), 'play');
  assert.equal(await ev(p, () => __hm.S.rules.length), 0);
  assert.deepEqual(await ev(p, () => [__hm.S.players.h.points, __hm.S.players.g.points]), pts);
  await ev(p, d => { __hm.doAct({ a: 'done', deal: d }); }, deal);
  assert.equal(await ev(p, () => __hm.S.rules.length), 0, 'a cancelled rule never comes back');
  pass('carried rules have stable ids, survive a reload once, are re-confirmed and can be cancelled');

  // ---------- 3b. a Max-heat deal can produce every card kind ----------
  const kinds = await ev(p, () => {
    const S = __hm.S, top = LEVELS.length - 1, seen = {};
    S.lvl = top;
    for (let i = 0; i < 40; i++) for (const c of __hm.deal('g', top)) seen[c.kind] = (seen[c.kind] || 0) + 1;
    const out = { deal: Object.keys(seen) };
    for (const k of ['next', 'photo', 'video', 'request', 'pose', 'wild']) { const c = __hm.special(k, top, 'g'); out[k] = c && { kind: c.kind, both: c.both, alt: !!c.alt, id: !!c.id, pose: Number.isInteger(c.poseIdx), mode: c.mode || null }; }
    out.toast = __hm.toast('crash', 'h'); out.wildTags = WILDS[top].every(w => Array.isArray(w.tags));
    S.lvl = 0; return out;
  });
  console.log('Max-heat kinds', JSON.stringify(kinds));
  assert.ok(kinds.deal.includes('dare') && kinds.deal.includes('rule'), 'forfeit deal has dares and rules');
  assert.equal(kinds.next.kind, 'rule'); assert.equal(kinds.photo.kind, 'media'); assert.equal(kinds.video.kind, 'media');
  assert.equal(kinds.request.kind, 'request'); assert.equal(kinds.pose.kind, 'pose'); assert.ok(kinds.pose.pose && kinds.pose.both && kinds.pose.alt);
  for (const k of ['next', 'photo', 'request', 'pose']) assert.ok(kinds[k].alt && kinds[k].id, k + ' carries alt and id');
  assert.ok(kinds.toast.length > 0 && kinds.wildTags);
  pass('a Max-heat deal produces rule, dare, media, pose and request cards, each with id and softer alt');

  // ---------- 4. shuffle bag ----------
  const bag = await ev(p, () => {
    const list = Array.from({ length: 7 }, (_, i) => ({ t: 'card ' + i })), store = {};
    const seen = [];
    for (let i = 0; i < 7; i++) seen.push(HMCards.draw(store, 'qa', list, 1, n => Math.floor(Math.random() * n))[0].t);
    const next = HMCards.draw(store, 'qa', list, 1, n => 0)[0].t;
    return { unique: new Set(seen).size, next, round: store.qa.round };
  });
  assert.equal(bag.unique, 7); assert.equal(bag.round, 2);
  pass('shuffle bag deals every eligible card once before any repeat');
  await p.close();

  // ---------- 5. setup: no heat selector, no media toggle, food pre-excluded (both apps) ----------
  for (const [url, label] of [[base, 'Hot Moves'], [new URL('sb/', base).href, 'Slow Burn']]) {
    const q = await make();
    await q.goto(url, { waitUntil: 'domcontentloaded' }); await q.evaluate(() => localStorage.clear()); await q.reload();
    await q.locator('[data-local=solo]').click(); await q.locator('[data-local=holder]').waitFor(); await hand(q);
    assert.equal(await q.locator('[data-local=ceil],[data-local=media],[data-local=heat]').count(), 0, label + ' heat/media selectors');
    assert.equal(await q.locator('[data-local=no][data-v=photos],[data-local=no][data-v=photo],[data-local=no][data-v=video]').count(), 0, label + ' media chips');
    assert.equal(await q.locator('[data-local=no][data-v=food].no').count(), 1, label + ' food pre-excluded');
    await q.locator('[data-local=no][data-v=food]').click();
    assert.equal(await q.locator('[data-local=no][data-v=food].no').count(), 0, label + ' food can be untoggled');
    await q.locator('[data-local=no][data-v=food]').click();
    await q.locator('#nm').fill('One'); await q.locator('[data-local=ready]').click();
    const g = label === 'Hot Moves' ? '__hm' : '__sb';
    assert.deepEqual(await q.evaluate(g => window[g].S.players.h.nos, g), ['food']);
    await hand(q);
    assert.equal(await q.locator('[data-local=no][data-v=food].no').count(), 1, label + ' second phone starts with food excluded too');
    await q.close();
  }
  pass('both apps: no heat or media selector, food starts excluded and can be turned back on');

  // ---------- 6. old-save migration (both apps) ----------
  const m = await make();
  await m.goto(base, { waitUntil: 'domcontentloaded' });
  await m.evaluate(() => {
    const old = { v: 9, phase: 'menu', lvl: 1, cap: 1, chooser: 'h', gameId: null, g: null, history: [{ id: 'cards', w: 'h' }, { id: 'words', w: 'g' }],
      players: { h: { name: 'Ruan', ready: true, ceil: 1, nos: ['photos', 'food'], media: [], wins: 1, sex: 'm', mercy: 0 },
        g: { name: 'Anna', ready: true, ceil: 2, nos: ['photo', 'video', 'oral'], media: ['video'], wins: 1, sex: 'f', mercy: 0 } },
      used: { ff1: [0, 1] }, rules: [{ t: 'Old rule', at: 0, until: 3 }], played: 2, notice: '', stakes: null, forfeit: null, timer: null };
    localStorage.setItem('hm-solo', JSON.stringify(old));
    localStorage.setItem('sb-solo', JSON.stringify({ v: 3, phase: 'set', len: 3, sets: 6, set: 1, lvl: 1, cap: 2, plan: ['truth'], round: 0, turn: 'h', score: 4,
      players: { h: { name: 'Ruan', ready: true, ceil: 2, nos: ['photos', 'food'], media: false, sex: 'm' }, g: { name: 'Anna', ready: true, ceil: 1, nos: ['photos'], sex: 'f' } },
      matches: [], matchedLvls: [0], used: { truth1: [1] }, rules: [{ t: 'Old SB rule', left: 2 }], played: 3, lastWild: 0 }));
  });
  await m.reload(); await m.locator('[data-local=resumeSolo]').click(); await m.waitForFunction(() => window.__hm && __hm.S);
  const hm = await m.evaluate(() => ({ cap: __hm.S.cap, crown: LEVELS.length - 1, h: __hm.S.players.h, g: __hm.S.players.g, hist: __hm.S.history.map(x => x.id), rules: __hm.S.rules, level: __hm.S.lvl, used: 'used' in __hm.S, bags: typeof __hm.S.bags, schema: __hm.S.schema }));
  assert.equal(hm.cap, hm.crown);
  assert.ok(!('ceil' in hm.h) && !('ceil' in hm.g) && !('media' in hm.h) && !('media' in hm.g));
  assert.deepEqual(hm.h.nos, ['food']); assert.deepEqual(hm.g.nos, ['oral']);
  assert.deepEqual(hm.hist, ['e8', 'whunt']); assert.deepEqual(hm.rules, []); assert.equal(hm.level, 0); assert.equal(hm.used, false); assert.equal(hm.bags, 'object'); assert.equal(hm.schema, 6);
  await m.goto(new URL('sb/', base).href, { waitUntil: 'domcontentloaded' });
  await m.locator('[data-local=resumeSolo]').click(); await m.waitForFunction(() => window.__sb && __sb.S);
  const sb = await m.evaluate(() => ({ cap: __sb.S.cap, top: LEVELS.length - 1, h: __sb.S.players.h, g: __sb.S.players.g, rules: __sb.S.rules, level: __sb.S.lvl }));
  assert.equal(sb.cap, sb.top); assert.ok(!('ceil' in sb.h) && !('ceil' in sb.g));
  assert.deepEqual(sb.h.nos, ['food']); assert.deepEqual(sb.g.nos, []); assert.deepEqual(sb.rules, []); assert.equal(sb.level, 0);
  await m.close();
  pass('old saves: lower ceiling → Max, media opt-out → on, food kept, retired ids migrated, and heat starts at Mild');

  // ---------- 7. Slow Burn consent gate and rule re-confirmation ----------
  const s = await make();
  await soloSetup(s, new URL('sb/', base).href);
  await s.evaluate(() => {
    const S = __sb.S; S.heatOffered = 100; S.phase = 'round'; S.paused = false;
    S.card = { type: 'dare', lvl: 3, turn: 'h', id: 'qa1', text: 'QA SB two-person dare', sec: 30, rule: { t: 'QA SB rule', n: 2 }, both: true, ok: { h: false, g: false }, alt: 'QA SB softer', soft: false };
    __sb.render();
  });
  await hand(s);
  assert.ok(await s.locator('[data-a=done]').isDisabled());
  assert.equal(await s.locator('[data-a=timer]').count(), 0);
  await s.locator('[data-a=soft]').click(); await hand(s);
  assert.match(await s.locator('.card').innerText(), /QA SB softer/);
  await s.locator('[data-a=soft]').click(); await hand(s);
  await s.locator('[data-a=confirm][data-as=h]').click(); await hand(s);
  await s.locator('[data-a=confirm][data-as=g]').click(); await hand(s);
  await s.locator('[data-a=done]').click();
  assert.equal(await s.evaluate(() => __sb.S.rules.filter(r => r.id === 'rqa1').length), 1);
  await s.evaluate(() => { __sb.S.phase = 'round'; __sb.S.card = { type: 'dare', lvl: 3, turn: 'h', id: 'qa1', text: 'replay', sec: 0, rule: { t: 'QA SB rule', n: 2 } }; __sb.render(); });
  await hand(s); await s.locator('[data-a=done]').click();
  assert.equal(await s.evaluate(() => __sb.S.rules.filter(r => r.id === 'rqa1').length), 1, 'replayed card id never re-adds its rule');
  pass('Slow Burn: both-confirm gate, softer version and once-only rule activation');
  await s.close();

  // ---------- 8. /hm/ redirect and subpath assets ----------
  const r = await make();
  await r.goto(new URL('hm/?join=TEST#x', base).href);
  await r.waitForURL(u => !/\/hm\//.test(u.pathname));
  const u = new URL(r.url());
  assert.equal(u.search, '?join=TEST'); assert.equal(u.hash, '#x');
  await r.close();
  pass('/hm/ forwards ?join and #hash');
  if (subBase) {
    for (const path of ['', 'sb/']) {
      const a = await make(); const bad = [];
      a.on('response', res => { if (res.status() >= 400) bad.push(res.status() + ' ' + res.url()); });
      a.on('requestfailed', req => { if (!/peerjs/.test(req.url())) bad.push('failed ' + req.url()); });
      await a.goto(subBase + path, { waitUntil: 'load' });
      await a.locator('[data-local=solo]').click(); await a.locator('[data-local=holder]').waitFor();
      await a.waitForLoadState('networkidle');
      assert.deepEqual(bad, [], 'subpath assets for /' + path);
      await a.close();
    }
    pass('every asset resolves under /sb-night/');
  }
  assert.deepEqual(errors, []);
  console.log('ALL v6 checks passed');
} finally { await browser.close(); }
