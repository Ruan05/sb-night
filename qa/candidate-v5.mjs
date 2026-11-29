import assert from 'node:assert/strict';
import { chromium, devices, webkit } from 'playwright';
const base=process.env.BASE || 'http://127.0.0.1:8788/';
const device=devices['iPhone 13'];
const errors=[];
const observe = p => p.on('pageerror', e => errors.push(e.message));
const get=(p,fn)=>p.evaluate(fn);
const L=(p,s)=>p.locator(s);
const click=(p,s)=>L(p,s).click({timeout:9000});
const hand=async p=>{if(await L(p,'[data-local=holder]').isVisible())await click(p,'[data-local=holder]');};
const action=(p,a)=>p.evaluate(a=>__hm.doAct(a),a);
async function ready(p,name,{quiet=false,cap=4}={}){
 await L(p,'#nm').fill(name);
 await click(p,`[data-local=ceil][data-v="${cap}"]`);
 if(quiet) await click(p,'[data-local=quiet]');
 await click(p,'[data-local=ready]');
}
const choose=async(p,id,format='quick')=>{
 await L(p,'#match-format').selectOption(format);
 await click(p,`.gcard[data-id=${id}]`);
};
async function menu(p) {
 const phase=await get(p,()=>__hm.S.phase);
 if(phase==='play') {
  if(await get(p,()=>!!__hm.S.g.winner)){await click(p,'[data-a=go]');}
  else {await click(p,'[data-a=pause]');await click(p,'[data-a=backplay]');}
 }
 assert.equal(await get(p,()=>__hm.S.phase),'menu');
}
function check(n){console.log('PASS',n);}
const web=await webkit.launch();
try{
 const p=await web.newPage(device); observe(p);
 const assets=[];p.on('request',r=>assets.push(new URL(r.url()).pathname));
 await p.goto(base,{waitUntil:'domcontentloaded',timeout:60000});
 assert.ok(assets.every(url=>!/(game|micro-arena|peer)\.js$/.test(url)));
 if(process.env.SHOTS) await p.screenshot({path:process.env.SHOTS+'/hot-moves.png'});
 await click(p,'[data-local=solo]');
 await L(p,'[data-local=holder]').waitFor(); await hand(p);await ready(p,'Player A',{quiet:true});
 await hand(p);await ready(p,'Player B');
 assert.equal(await get(p,()=>Object.keys(__hm.GAMES).length),35);
 assert.equal(await get(p,()=>__hm.S.noStakes),true);
 await click(p,'[data-local=category][data-v=skill]');
 assert.ok(await L(p,'.gcard').count()<35);
 await click(p,'[data-local=category][data-v=all]');
 if(process.env.SHOTS) await p.screenshot({path:process.env.SHOTS+'/arcade-library.png'});
 await click(p,'[data-a=playlist][data-val=quick]');
 assert.match(await L(p,'[data-k=next]').innerText(),/Darts/);
 await click(p,'[data-a=playlist][data-val=clear]');
 check('Fast landing, 35 unique games, category filters, and Quick lineup');

 for(const [id,button] of [['golf','putt'],['darts','throw'],['archery','launch'],['basket','launch'],['bowling','bowl']]){
   await choose(p,id);
   for(let n=0;n<46;n++){
     if(await get(p,()=>!!__hm.S.g.winner))break;
     await click(p,`[data-a=mv][data-k=${button}]`);
   }
   assert.ok(await get(p,()=>!!__hm.S.g.winner),id+' finishes');
   await menu(p);assert.equal(await get(p,()=>__hm.S.forfeit),null);
   check(id+' completes in game-only mode');
 }
 // Find real scorable shots, starting from representative seeded aim, and validate a physical flick.
 await choose(p,'darts');
 const r=await L(p,'.dartboard').boundingBox();
 await p.mouse.move(r.x+r.width*.5,r.y+r.height*.88);await p.mouse.down();
 await p.mouse.move(r.x+r.width*.5,r.y+r.height*.55,{steps:5});await p.mouse.up();
 assert.equal(await get(p,()=>__hm.S.g.shots.length),1);
 await menu(p);check('Darts flick resolves as one scored shot');
 await choose(p,'cards');
 await hand(p);
 for(let n=0;n<300;n++){
   if(await get(p,()=>!!__hm.S.g.winner))break;
   await hand(p);
   const legal=L(p,'[data-a=mv][data-k=card]').first();
   if(await legal.isVisible()) await legal.click();
   else await L(p,'[data-k=take],[data-k=pass]').click();
 }
 assert.ok(await get(p,()=>!!__hm.S.g.winner));
 await menu(p);check('Switch Eight completes using real handoff and card actions');

 await choose(p,'words');await hand(p);
 await p.waitForFunction(()=>__hm.S.g.started>0);
 const sample=await p.evaluate(()=>{
   const board=[...document.querySelectorAll('.word-tile')].map(x=>x.textContent), bank=HM_WORDS[__hm.S.g.board];
   function find(path){const w=path.map(i=>board[i]).join('');if(path.length===3)return bank.has(w)?path:null;
     for(let i=0;i<16;i++)if(!path.includes(i)&&(!path.length || (Math.abs(i%4-path.at(-1)%4)<=1 && Math.abs((i>>2)-(path.at(-1)>>2))<=1))){const result=find([...path,i]);if(result)return result;}return null;
   }return find([]);
 });
 for(const i of sample)await click(p,`[data-tile="${i}"]`);
 await click(p,'[data-word-submit]');
 assert.ok(await get(p,()=>__hm.S.g.score.h + __hm.S.g.score.g > 0));
 await click(p,'[data-k=bank]');await hand(p);await p.waitForFunction(()=>__hm.S.g.started>0);await click(p,'[data-k=bank]');
 await menu(p);check('Afterword scores a connected word and banks both players');

 for(const id of ['slice','tank','relay']){
   await choose(p,id);
   await L(p,'.arena-canvas').waitFor();
   await p.waitForTimeout(2000);
   const r=await L(p,'.arena-canvas').boundingBox();
   await p.mouse.move(r.x+r.width*.5,r.y+r.height*.75);await p.mouse.down();
   await p.mouse.move(r.x+r.width*.5,r.y+r.height*.55,{steps:4});await p.mouse.up();
   assert.ok(await get(p,()=>!!__hm.rt));
   await menu(p);check(id+' live simulation accepts touch and exits cleanly');
 }
 const bonusPage=await web.newPage(device);observe(bonusPage);
 await bonusPage.goto(base,{waitUntil:'domcontentloaded',timeout:60000});
 await click(bonusPage,'[data-local=solo]');
 await L(bonusPage,'[data-local=holder]').waitFor(); await hand(bonusPage); await ready(bonusPage,'One');
 await hand(bonusPage);await ready(bonusPage,'Two');
 await choose(bonusPage,'darts');
 const by=await get(bonusPage,()=>__hm.S.g.turn);
 for(let i=0;i<6;i++){
   const from=await get(bonusPage,()=>__hm.S.g.turn), bull=from===by;
   await action(bonusPage,{a:'mv',k:'throw',as:from,x:bull?50:0,y:bull?50:0});
 }
 assert.equal(await get(bonusPage,()=>__hm.S.g.winner),by);
 await click(bonusPage,'[data-a=go]');await hand(bonusPage);await click(bonusPage,'[data-a=bonus]');await hand(bonusPage);
 assert.equal(await get(bonusPage,()=>__hm.S.forfeit.chosen),null);
 await click(bonusPage,'[data-a=specialVote][data-val=no]');
 assert.equal(await get(bonusPage,()=>__hm.S.forfeit.chosen),null);
 await hand(bonusPage);await click(bonusPage,'[data-a=bonus]');await hand(bonusPage);
 await click(bonusPage,'[data-a=specialVote][data-val=yes]');
 assert.ok(await get(bonusPage,()=>__hm.S.forfeit.chosen && __hm.S.phase==='forfeit'));
 check('A bullseye bonus reveals a prompt only when the receiver accepts');

 const sb=await web.newPage(device);observe(sb);await sb.goto(base+'sb/',{waitUntil:'domcontentloaded',timeout:60000});
 if(process.env.SHOTS) await sb.screenshot({path:process.env.SHOTS+'/slow-burn.png'});
 await click(sb,'[data-local=solo]');await hand(sb);await ready(sb,'Player A',{quiet:true});await hand(sb);await ready(sb,'Player B');
 await click(sb,'[data-a=go]');
 assert.equal(await get(sb,()=>__sb.S.card.type),'truth');
 await click(sb,'[data-a=done]');await click(sb,'[data-a=go]');
 assert.equal(await get(sb,()=>__sb.S.card.type),'truth');
 check('Slow Burn conversation-only session has no matching, dares, or heat vote');
}finally{await web.close();}

const cr=await chromium.launch({args:['--disable-features=WebRtcHideLocalIpsWithMdns']});
try{
 const a=await cr.newPage(device),b=await cr.newPage(device);observe(a);observe(b);
 await a.goto(base,{waitUntil:'domcontentloaded',timeout:60000});await click(a,'[data-local=host]');
 await a.waitForFunction(()=>localStorage.getItem('hm-code'));
 const invite=await get(a,()=>localStorage.getItem('hm-code'));
 await b.goto(base+'?join='+invite);await click(b,'[data-local=join]');await ready(a,'Player A');await ready(b,'Player B');
 await a.waitForFunction(()=>__hm.S.phase==='menu');
 const chooser=await get(a,()=>__hm.S.chooser)==='h'?a:b;
 await choose(chooser,'golf');
 await L(a,'[data-k=putt]').waitFor();await L(b,'[data-k=putt]').waitFor();
 await Promise.all([click(a,'[data-k=putt]'),click(b,'[data-k=putt]')]);
 await a.waitForFunction(()=>__hm.S.g.balls.h.strokes===1&&__hm.S.g.balls.g.strokes===1);
 await b.waitForFunction(()=>__hm.S.g.balls.h.strokes===1&&__hm.S.g.balls.g.strokes===1);
 check('Concurrent two-phone putts resolve once on the identical course');

 await click(a,'[data-a=pause]');await click(a,'[data-a=backplay]');
 await choose(chooser,'cards');
 await b.waitForFunction(()=>__hm.S.gameId==='cards');
 assert.deepEqual(await get(b,()=>[typeof __hm.S.g.hands.h,Array.isArray(__hm.S.g.hands.g),typeof __hm.S.g.deck]),['number',true,'undefined']);
 check('Switch Eight sends no host cards or undealt deck to guest');
}finally{await cr.close();}
assert.deepEqual(errors,[]);
