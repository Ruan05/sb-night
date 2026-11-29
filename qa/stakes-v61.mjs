import assert from 'node:assert/strict';
import { chromium, webkit, devices } from 'playwright';
const base=process.env.BASE || 'http://127.0.0.1:8807/';
const device=devices['iPhone 13'];
const errors=[];
const select=(p,s)=>p.locator(s);
const click=(p,s)=>select(p,s).click({timeout:18000});
const go=(p,url=base)=>p.goto(url,{waitUntil:'domcontentloaded'});
const hand=async p=>{if(await select(p,'[data-local=holder]').isVisible())await click(p,'[data-local=holder]');};
const watch=p=>p.on('pageerror',e=>errors.push(e.message));
async function setup(p,url,quiet=false){
 await go(p,url); await select(p,'[data-local=solo]').evaluate(e=>e.click());
 for(const [i,name] of ['One','Two'].entries()){
  await select(p,'[data-local=holder]').waitFor();await hand(p);
  await select(p,'#nm').fill(name);
  if(i===0&&quiet)await click(p,'[data-local=quiet]');
  await click(p,'[data-local=ready]');
 }
}
async function win(p){
 await p.evaluate(()=>{
  const S=__hm.S; S.streak=null;
  __hm.doAct({a:'start',id:'ttt',as:S.chooser});
  if(S.phase==='rules')for(const as of ['h','g'])__hm.doAct({a:'ruleOk',val:'keep',as,deal:S.ruleOk.id});
  for(const i of (S.g.turn==='h'?[0,3,1,4,2]:[0,3,1,4,8,5]))__hm.doAct({a:'mv',i,as:S.g.turn});
  __hm.doAct({a:'go'});
 });
 await hand(p);
}
async function resolveHeat(p, ballot) {
 if (!await select(p,'[data-a=pointsHeat]').count()) return;
 await click(p,'[data-a=pointsHeat]');
 for (let i = 0; i < 2; i++) { await hand(p); await click(p, `[data-a=stake][data-val=${ballot}]`); }
}
const balance=p=>p.evaluate(()=>HMCards.swapsLeft(__hm.S.forfeit));
const web=await webkit.launch();
try {
 const p=await web.newPage(device);watch(p);await setup(p,base);
 assert.deepEqual(await p.evaluate(()=>[__hm.S.lvl,__hm.S.cap]),[0,4]);
 await win(p);
 assert.equal(await select(p,'.request-picker summary').count(),1);
 assert.equal(await select(p,'[data-a=maxdare]:visible').count(),0);
 await click(p,'.request-picker summary');
 assert.deepEqual(await select(p,'[data-a=maxdare]:visible').allTextContents(),['Dare','Photo with pose art','Video']);
 await click(p,'[data-a=maxdare][data-val=photo]');await hand(p);
 assert.equal(await select(p,'.pose-art img').count(),0);
 await click(p,'[data-a=specialVote][data-val=yes]');
 await p.waitForFunction(()=>document.querySelector('.pose-art img')?.naturalWidth>0);
 await click(p,'[data-a=skip]');await resolveHeat(p,'up');
 console.log('PASS Mild default and a single request picker reveal illustrated photos after approval');

 await win(p);await select(p,'[data-a=choose]').first().click();
 assert.equal(await balance(p),3);
 await click(p,'[data-a=swap]');assert.equal(await balance(p),2);
 await click(p,'[data-a=pause]');await click(p,'.overlay [data-a=swap]');assert.equal(await balance(p),1);
 await p.reload({waitUntil:'domcontentloaded'});
 await select(p,'[data-local=resumeSolo]').evaluate(e=>e.click());
 await select(p,'[data-a=swap]').waitFor();assert.equal(await balance(p),1);
 await click(p,'[data-a=swap]');assert.equal(await balance(p),0);
 assert.equal(await select(p,'[data-a=swap]').isDisabled(),true);
 const deal=await p.evaluate(()=>__hm.S.forfeit.deal);
 await p.evaluate(()=>__hm.doAct({a:'swap',as:__hm.S.forfeit.for}));
 assert.equal(await p.evaluate(()=>__hm.S.forfeit.deal),deal);
 await click(p,'[data-a=skip]');await resolveHeat(p,'stay');await win(p);await select(p,'[data-a=choose]').first().click();
 assert.equal(await balance(p),3);
 await click(p,'[data-a=pause]');await click(p,'[data-a=cool]');
 assert.equal(await p.evaluate(()=>__hm.S.lvl),0);
 assert.equal(await p.evaluate(()=>__hm.S.forfeit),null);
 console.log('PASS three shared swaps persist on reload, fourth rejected, new round resets, cool and skip stay free');

 const sb=await web.newPage(device);watch(sb);await setup(sb,new URL('sb/',base).href);
 assert.equal(await sb.evaluate(()=>__sb.S.lvl),0);
 await sb.evaluate(()=>{
  __sb.S.plan=['dare','dare'];
  __sb.S.matchedLvls.push(0);
 });
 await click(sb,'[data-a=go]');
 for(let i=0;i<3;i++){
  const remaining=await sb.evaluate(()=>HMCards.swapsLeft(__sb.S));
  assert.equal(remaining,3-i);
  if(i===1){await click(sb,'[data-a=pause]');await click(sb,'.overlay [data-a=swap]');}
  else await click(sb,'[data-a=pass]');
 }
 assert.equal(await select(sb,'[data-a=pass]').isDisabled(),true);
 await click(sb,'[data-a=skip]');
 assert.equal(await sb.evaluate(()=>HMCards.swapsLeft(__sb.S)),3);
 console.log('PASS Slow Burn starts Mild and shares the three swaps across its card and pause controls');

 const quiet=await web.newPage(device);watch(quiet);await setup(quiet,base,true);
 assert.deepEqual(await quiet.evaluate(()=>[__hm.S.noStakes,__hm.S.lvl]),[true,0]);
 await win(quiet);assert.equal(await quiet.evaluate(()=>__hm.S.forfeit),null);
 console.log('PASS explicit game-only setup remains available');
}finally{await web.close();}

const cr=await chromium.launch({args:['--disable-features=WebRtcHideLocalIpsWithMdns']});
try{
 const a=await cr.newPage(device),b=await cr.newPage(device);watch(a);watch(b);
 await go(a);await select(a,'[data-local=host]').evaluate(e=>e.click());
 await a.waitForFunction(()=>localStorage.getItem('hm-code'));
 const invite=await a.evaluate(()=>localStorage.getItem('hm-code'));
 await go(b,base+'?join='+invite);await select(b,'[data-local=join]').evaluate(e=>e.click());
 for(const [p,name] of [[a,'One'],[b,'Two']]){await select(p,'#nm').fill(name);await click(p,'[data-local=ready]');}
 await a.waitForFunction(()=>__hm.S.phase==='menu');
 const chooser=await a.evaluate(()=>__hm.S.chooser)==='h'?a:b;
 await click(chooser,'.gcard[data-id=ttt]');
 await b.waitForFunction(()=>__hm.S.phase==='play');
 const seq=await a.evaluate(()=>__hm.S.g.turn)==='h'?[0,3,1,4,2]:[0,3,1,4,8,5];
 for(const i of seq){
  const actor=await a.evaluate(()=>__hm.S.g.turn)==='h'?a:b;
  const v=await a.evaluate(()=>__hm.S.v);
  await actor.evaluate(i=>__hm.doAct({a:'mv',i}),i);
  await b.waitForFunction(v=>__hm.S.v>v,v);
 }
 await click(a,'[data-a=go]');
 await select(a,'[data-a=choose]').first().click();
 await click(b,'[data-a=swap]');
 await a.waitForFunction(()=>HMCards.swapsLeft(__hm.S.forfeit)===2);
 await click(a,'[data-a=pause]');await click(a,'.overlay [data-a=swap]');
 await b.waitForFunction(()=>HMCards.swapsLeft(__hm.S.forfeit)===1);
 await click(b,'[data-a=swap]');
 await a.waitForFunction(()=>HMCards.swapsLeft(__hm.S.forfeit)===0);
 await b.waitForFunction(()=>HMCards.swapsLeft(__hm.S.forfeit)===0);
 assert.equal(await select(b,'[data-a=swap]').isDisabled(),true);
 console.log('PASS two phone browsers share one authoritative swap budget');
}finally{await cr.close();}
assert.deepEqual(errors,[]);
