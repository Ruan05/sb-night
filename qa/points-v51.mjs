import { chromium, devices } from 'playwright';
import assert from 'node:assert/strict';
const base=process.env.BASE || 'http://127.0.0.1:8798/';
const browser=await chromium.launch();
const errs=[];
const make=async ()=>{const p=await browser.newPage(devices['iPhone 13']);p.on('pageerror',e=>errs.push(e.message));return p;};
const loc=(p,s)=>p.locator(s);
const click=(p,s)=>loc(p,s).click({timeout:30000,noWaitAfter:true});
const hand=async p=>{if(await loc(p,'[data-local=holder]').isVisible())await click(p,'[data-local=holder]');};
const log=name=>console.log('PASS',name);
async function setup(p, url, exclude=[]){
 await p.goto(url,{waitUntil:'domcontentloaded'});
 await loc(p,'[data-local=solo]').evaluate(button=>button.click());
 for(const [i,name] of ['One','Two'].entries()){
  await loc(p,'[data-local=holder]').waitFor();await hand(p);await loc(p,'#nm').fill(name);
  assert.equal(await loc(p,'[data-local=ceil],[data-local=media]').count(),0);
  if(i)for(const category of exclude)await click(p,`[data-local=no][data-v=${category}]`);
  await click(p,'[data-local=ready]');
 }
}
async function win(p){
 await p.evaluate(()=>{
  const S=__hm.S; S.streak=null;
  __hm.doAct({a:'start',id:'ttt',as:S.chooser});
  // v6: carried rules are re-confirmed by both players before the next match starts.
  if(S.phase==='rules'){__hm.doAct({a:'ruleOk',val:'keep',as:'h',deal:S.ruleOk.id});__hm.doAct({a:'ruleOk',val:'keep',as:'g',deal:S.ruleOk.id});}
  const seq=S.g.turn==='h'?[0,3,1,4,2]:[0,3,1,4,8,5];
  for(const i of seq)__hm.doAct({a:'mv',i,as:S.g.turn});
  __hm.doAct({a:'go'});
 });
 await hand(p);
}
async function reward(p, selector){
 await click(p,'.prize-bank summary');
 await click(p,selector);
 await hand(p);
}
const hPts=p=>p.evaluate(()=>__hm.S.players.h.points);
try {
 const p=await make();await setup(p,base,['feet']); // v6: photo/video are never setup exclusions
 assert.equal(await p.evaluate(()=>__hm.S.cap),4);
 assert.equal(await p.evaluate(()=>__hm.S.lvl),0);
 await win(p);
 assert.equal(await loc(p,'[data-a=maxdare][data-val=photo]').count(),1);
 assert.equal(await loc(p,'[data-a=maxdare][data-val=video]').count(),1);
 await click(p,'.request-picker summary');await click(p,'[data-a=maxdare][data-val=video]');await hand(p);
 assert.equal(await p.evaluate(()=>__hm.S.forfeit.chosen),null);
 await click(p,'[data-a=specialVote][data-val=no]');await hand(p);await click(p,'[data-a=skip]');
 await click(p,'[data-a=pointsHeat]');await hand(p);await click(p,'[data-a=stake][data-val=up]');await hand(p);await click(p,'[data-a=stake][data-val=stay]');
 await win(p);await click(p,'[data-a=skip]');
 assert.equal(await hPts(p),6);assert.equal(await p.evaluate(()=>__hm.S.lvl),0);
 log('Mild start, automatic media availability, exclusions and win points');

 await click(p,'[data-a=pointsHeat]');
 for(let i=0;i<2;i++){await hand(p);await click(p,'[data-a=stake][data-val=up]');}
 assert.equal(await hPts(p),6);assert.equal(await p.evaluate(()=>__hm.S.lvl),1);
 log('Two votes raise heat without spending points');

 await win(p);await p.evaluate(()=>__hm.doAct({a:'maxdare',val:'next'}));await hand(p);
 await click(p,'[data-a=specialVote][data-val=yes]');
 assert.equal(await p.evaluate(()=>Boolean(__hm.S.forfeit.chosen.r)),true);
 assert.equal(await p.evaluate(()=>__hm.S.rules.length),0);
 while(await loc(p,'[data-a=confirm]').count()) await click(p,'[data-a=confirm]'); // two-person cards need both yeses
 await click(p,'[data-a=done]');assert.equal(await p.evaluate(()=>__hm.S.rules.length),1);
 await win(p);await click(p,'[data-a=skip]');
 await reward(p,'[data-a=pointsPrize][data-val=wild][data-as=h]');
 await click(p,'[data-a=specialVote][data-val=no]');
 assert.equal(await hPts(p),12);
 await reward(p,'[data-a=pointsPrize][data-val=wild][data-as=h]');
 await click(p,'[data-a=specialVote][data-val=yes]');
 assert.equal(await hPts(p),8);
 await click(p,'[data-a=skip]');
 log('Carryover rules activate after completion; declined prize preserves points');

 await p.clock.install();
 await loc(p,'#match-format').selectOption('quick');
 await click(p,'.gcard[data-id=lane]');
 await loc(p,'#rhud').waitFor();
 await p.waitForFunction(()=>/Race points/.test((document.querySelector('#rhud')||{}).innerText||''),null,{timeout:10000});
 await p.clock.runFor(35000);
 const race=await p.evaluate(()=>({points:__hm.S.g.racePoints,winner:__hm.S.g.winner}));
 assert.ok(race.points && Number.isInteger(race.points.h) && Number.isInteger(race.points.g));
 assert.equal(race.winner,race.points.h===race.points.g?'draw':race.points.h>race.points.g?'h':'g');
 await p.close();log('Lane Rush finishes on the displayed whole points');

 const q=await make();await setup(q,new URL('sb/',base).href);
 assert.equal(await q.evaluate(()=>__sb.S.cap),4);
 for(let i=0;i<120;i++){
  if(await q.evaluate(()=>__sb.S.card?.type==='media'))break;
  const used=await q.evaluate(()=>{
   const click=(selector)=>{const el=document.querySelector(selector);if(!el||el.disabled)return false;el.click();return true;};
   if(click('[data-local=holder]'))return true;
   const vote=[...document.querySelectorAll('.vote')].find(el=>!el.querySelector('.sel'));
   if(vote){vote.querySelector('[data-val=y]').click();return true;}
   return click('[data-a=heat][data-val=up]')||click('[data-a=setOk]')||click('[data-a=confirm]')||click('[data-a=go]')||click('[data-a=pick]')||click('[data-a=choose]')||click('[data-a=done]')||click('[data-a=skip]');
  });
  if(!used)await q.waitForTimeout(50);
 }
 assert.equal(await q.evaluate(()=>__sb.S.card.type),'media');
 assert.equal(await q.evaluate(()=>__sb.S.card.text),undefined);
 await hand(q);await click(q,'[data-a=mediaVote]');await hand(q);
 assert.equal(await q.evaluate(()=>__sb.S.card.text),undefined);
 await click(q,'[data-a=mediaVote]');
 assert.ok(await q.evaluate(()=>__sb.S.card.text));
 log('Slow Burn schedules camera requests and waits for both approvals');
 assert.deepEqual(errs,[]);
}finally{await browser.close();}
