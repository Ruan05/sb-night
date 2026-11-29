import assert from 'node:assert/strict';
import { chromium, devices } from 'playwright';
const base = process.env.BASE || 'http://127.0.0.1:8798/';
const browser = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
const errors = [];
const dev = devices['iPhone 13'];
const make = async () => { const p = await browser.newPage(dev); p.on('pageerror', e => errors.push(e.message)); return p; };
const sel = (p, s) => p.locator(s);
const click = (p, s) => sel(p,s).click({ timeout: 15000, noWaitAfter: true });
const hand = async p => { if (await sel(p,'[data-local=holder]').isVisible()) await click(p,'[data-local=holder]'); };
const go = async (p, url=base) => p.goto(url,{ waitUntil:'domcontentloaded', timeout:45000 });
async function ready(p, name, excluded) {
  await sel(p,'#nm').fill(name);
  if (excluded) await click(p,`[data-local=no][data-v=${excluded}]`);
  await click(p,'[data-local=ready]');
}
async function solo(p, excluded) {
  await go(p); await sel(p,'[data-local=solo]').evaluate(el=>el.click());
  for (const name of ['Ruan','Anna']) {
    await sel(p,'[data-local=holder]').waitFor(); await hand(p); await ready(p,name,name==='Anna'?excluded:null);
  }
  await p.evaluate(()=>{
    const S=__hm.S; S.lvl=2; __hm.S.heatRuleLevels=[2];
    __hm.doAct({a:'start',id:'ttt',as:S.chooser});
    for (const i of (S.g.turn==='h'?[0,3,1,4,2]:[0,3,1,4,8,5])) __hm.doAct({a:'mv',i,as:S.g.turn});
    __hm.doAct({a:'go'});
  });
  await hand(p);
}
try {
  const p=await make(); await solo(p);
  await click(p,'.request-picker summary');
  await click(p,'[data-a=poseOpen]'); await hand(p);
  assert.equal(await sel(p,'.pose-art img').count(),0);
  await click(p,'[data-a=poseOpen]'); await hand(p);
  assert.equal(await sel(p,'.pose-art img').count(),0);
  await click(p,'[data-a=poseVote][data-val=yes]'); await hand(p);
  const fig = sel(p,'.pose-art img');
  await fig.waitFor();
  await p.waitForFunction(() => document.querySelector('.pose-art img')?.naturalWidth>0);
  const previous=await fig.getAttribute('src');
  await click(p,'[data-a=poseNext]');
  const replacement = await fig.getAttribute('src');
  assert.notEqual(replacement,previous);
  assert.equal(await p.evaluate(()=>HMCards.swapsLeft(__hm.S.forfeit)),2);
  if (process.env.SHOTS) await p.screenshot({path:process.env.SHOTS+'/v51-poses.png'});
  await click(p,'[data-a=poseBack]');
  assert.equal(await sel(p,'.pose-art img').count(),0);
  await hand(p); await click(p,'.request-picker summary');
  await click(p,'[data-a=poseOpen]'); await hand(p);
  await click(p,'[data-a=poseOpen]'); await hand(p);
  await click(p,'[data-a=poseVote][data-val=yes]'); await hand(p);
  assert.equal(await fig.getAttribute('src'),replacement);
  assert.equal(await p.evaluate(()=>HMCards.swapsLeft(__hm.S.forfeit)),2);
  console.log('PASS solo pose approval, image load, charged redraw and free return to the same pose');
  await p.close();

  const exclude = await make(); await solo(exclude,'strip'); // v6: no photo chip; nudity exclusion still removes the pose offer
  assert.equal(await sel(exclude,'[data-a=poseOpen]').count(),0);
  await exclude.close();
  console.log('PASS pose offers obey either player’s undressing exclusion');

  const a=await make(), b=await make();
  await go(a); await sel(a,'[data-local=host]').evaluate(el=>el.click());
  await a.waitForFunction(()=>localStorage.getItem('hm-code'));
  const invite=await a.evaluate(()=>localStorage.getItem('hm-code'));
  await go(b,base+'?join='+invite); await sel(b,'[data-local=join]').evaluate(el=>el.click());
  await ready(a,'Ruan'); await ready(b,'Anna');
  await a.waitForFunction(()=>__hm.S.phase==='menu');
  const chooser=await a.evaluate(()=>__hm.S.chooser)==='h'?a:b;
  await a.evaluate(()=>{__hm.S.lvl=2; __hm.S.heatRuleLevels=[2];});
  await click(chooser,'.gcard[data-id=ttt]');
  await b.waitForFunction(()=>__hm.S.phase==='play');
  const start=await a.evaluate(()=>__hm.S.g.turn);
  const seq=start==='h'?[0,3,1,4,2]:[0,3,1,4,8,5];
  for (let i=0;i<seq.length;i++) {
    const actor=await a.evaluate(()=>__hm.S.g.turn)==='h'?a:b;
    const before=await a.evaluate(()=>__hm.S.v);
    await actor.evaluate(i=>__hm.doAct({a:'mv',i}),seq[i]);
    await a.waitForFunction(v=>__hm.S.v>v,before);
    await b.waitForFunction(v=>__hm.S.v>v,before);
  }
  await click(a,'[data-a=go]');
  await click(b,'[data-a=poseOpen]');
  assert.equal(await sel(b,'.pose-art img').count(),0);
  await click(a,'[data-a=poseVote][data-val=yes]');
  await sel(b,'.pose-art img').waitFor();
  assert.equal(await sel(a,'.pose-art img').count(),0);
  console.log('PASS two phones reveal the pose only on the recipient’s screen');
  assert.deepEqual(errors,[]);
} finally {await browser.close();}
