// Central integration gate for the new-games wave (NEW-GAMES-DESIGN.md).
// Mounts every new game solo on an emulated iPhone (WebKit), drives it with
// generic input (canvas gestures for rt games, mv/peek clicks for turn-based),
// and asserts: game mounted, phase === 'play', no page errors, no crash.
//
// Serves nothing itself: expects hot-moves on BASE (default :8766).
//   node newgames-test.mjs
//   BASE=https://ruan05.github.io/sb-night/ node newgames-test.mjs
import { webkit, devices } from 'playwright';

const BASE = process.env.BASE || 'http://localhost:8766/';
const SHOTS = process.env.SHOTS || new URL('./shots', import.meta.url).pathname;
const iphone = devices['iPhone 15 Pro'] || devices['iPhone 13'];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const results = [];
const ok = (name, pass, info) => {
  results.push({ name, pass, info });
  console.log(pass ? 'PASS' : 'FAIL', name, info ? JSON.stringify(info).slice(0, 260) : '');
};

// id → { rt, formats }
const GAMES = [
  { id: 'arch', name: 'Archery Arrow', rt: false },
  { id: 'bowl', name: 'Ten-Pin Duel', rt: false },
  { id: 'e8', name: 'Crazy Eights', rt: false },
  { id: 'gaunt', name: 'Gauntlet Rush', rt: false },
  { id: 'bomb', name: 'Bomber Blitz', rt: true },
  { id: 'tank', name: 'Tank Push', rt: true },
  { id: 'tet', name: 'Stack Rumble', rt: true },
  { id: 'match', name: 'Charm Crush', rt: true },
  { id: 'pac', name: 'Ghost Chase', rt: true },
  { id: 'cross', name: 'Hop Rush', rt: true },
  { id: 'jump', name: 'Sky Hop', rt: true },
  { id: 'hoops', name: 'Hoops Showdown', rt: true },
  { id: 'fruit', name: 'Fruit Frenzy', rt: true },
  { id: 'whunt', name: 'Word Hunt', rt: true },
  { id: 'wordle', name: 'Spicy Wordle', rt: true },
];

async function newPage(browser) {
  const ctx = await browser.newContext({ ...iphone });
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', e => page.errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') page.errors.push(m.text()); });
  return page;
}

async function setupSolo(page) {
  await page.goto(BASE);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.click('[data-local=solo]');
  for (const n of ['Ruan', 'Anna']) {
    await page.locator('[data-local=holder]').waitFor();
    await page.click('[data-local=holder]');
    await page.fill('#nm', n); await page.click(`[data-local=sex][data-s=${n === 'Ruan' ? 'm' : 'f'}]`);
    await page.click('[data-local=ready]');
  }
}

// Drives one game for ~`ms` of wall clock inside the page.
const DRIVE = async ({ rt, ms }) => {
  const q = s => [...document.querySelectorAll(s)].filter(b => !b.disabled);
  const w = t => new Promise(r => setTimeout(r, t || 8));
  const end = Date.now() + ms;
  let steps = 0, gestures = 0, clicks = 0;
  const canvas = () => document.querySelector('canvas.rtc');
  const pt = (r, fx, fy) => ({ clientX: r.left + r.width * fx, clientY: r.top + r.height * fy });

  while (Date.now() < end && steps++ < 4000) {
    // Turn-based: handoff peek screens, then any legal move.
    const holder = q('[data-local=holder]')[0] || q('[data-local=peekdone]')[0];
    if (holder) { holder.click(); clicks++; await w(60); continue; }
    const mv = q('[data-a=mv]');
    if (mv.length) { mv[Math.floor(Math.random() * mv.length)].click(); clicks++; await w(45); continue; }
    const go = q('[data-a=go]')[0] || q('[data-a=choose]')[0] || q('[data-a=done]')[0];
    if (go) { go.click(); clicks++; await w(45); continue; }

    const c = canvas();
    if (c) {
      const r = c.getBoundingClientRect();
      c.setPointerCapture = () => {};
      // A swipe/tap/drag mix — covers lane games, drag-aim games, slicers and dpads.
      const kind = Math.floor(Math.random() * 4);
      const a = pt(r, 0.2 + Math.random() * 0.6, 0.55 + Math.random() * 0.35);
      const b = pt(r, 0.2 + Math.random() * 0.6, 0.35 + Math.random() * 0.4);
      const fire = (t, p) => c.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 1, isPrimary: true, ...p }));
      fire('pointerdown', a);
      if (kind > 0) { await w(16); fire('pointermove', b); }
      if (kind === 3) { await w(16); fire('pointermove', pt(r, 0.5, 0.5)); }
      await w(kind === 2 ? 260 : 40);
      fire('pointerup', b);
      gestures++;
      await w(rt ? 90 : 220);
      continue;
    }
    await w(60);
  }
  const S = window.__hm.S;
  return {
    steps, gestures, clicks,
    phase: S.phase, gameId: S.gameId,
    canvas: !!canvas(),
    hud: (document.querySelector('#rhud, #fhud, #whud, #thud') || {}).textContent || '',
  };
};

(async () => {
  const browser = await webkit.launch();
  try {
    for (const g of GAMES) {
      const page = await newPage(browser);
      try {
        await setupSolo(page);
        const started = await page.evaluate(id => {
          const b = document.querySelector(`[data-a=start][data-id=${id}]`);
          if (!b) return { found: false };
          b.click();
          return { found: true };
        }, g.id);
        if (!started.found) {
          // fall back to the programmatic start path used by every other suite
          await page.evaluate(id => { try { __hm.doAct({ a: 'start', id, as: __hm.S.chooser, val: 'quick' }); } catch (e) { } }, g.id);
        }
        await sleep(600);
        const mounted = await page.evaluate(id => ({
          gameId: __hm.S.gameId, phase: __hm.S.phase, hasG: !!__hm.S.g,
          canvas: !!document.querySelector('canvas.rtc'),
        }), g.id);
        ok(`${g.id} mounted`, mounted.gameId === g.id && mounted.phase === 'play' && mounted.hasG, mounted);

        const drv = await page.evaluate(DRIVE, { rt: g.rt, ms: g.rt ? 6000 : 5000 });
        // A game reaching 'result' under blind driving finished legitimately — that is the
        // strongest possible pass; staying in 'play' merely means the drive window closed first.
        ok(`${g.id} drivable`, drv.steps > 4 && ['play', 'result'].includes(drv.phase), {
          steps: drv.steps, gestures: drv.gestures, clicks: drv.clicks, phase: drv.phase,
        });
        ok(`${g.id} no page errors`, page.errors.length === 0, page.errors.slice(0, 3));

        await page.screenshot({ path: `${SHOTS}/${g.id}.png` });
      } catch (e) {
        ok(`${g.id} no page errors`, false, String(e).slice(0, 200));
      } finally {
        await page.context().close();
      }
    }
  } finally {
    await browser.close();
  }

  const failed = results.filter(r => !r.pass);
  console.log(`\n${results.length - failed.length}/${results.length} passed`);
  if (failed.length) { console.log('FAILED:', failed.map(f => f.name).join(', ')); process.exit(1); }
})();
