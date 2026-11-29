import { chromium, devices } from 'playwright';
import assert from 'node:assert/strict';
const base=process.env.BASE||'http://127.0.0.1:8788/';
const browser=await chromium.launch();
try {
 for(const [id,ms] of [['slice',37_000],['tank',76_000],['relay',59_000]]){
   const p=await browser.newPage(devices['iPhone 13']);
   const errors=[];p.on('pageerror',error=>errors.push(error.message));
   await p.clock.install();
   await p.goto(base,{waitUntil:'domcontentloaded',timeout:60000});
   await p.locator('[data-local=solo]').click();
   for(const n of ['One','Two']){
      await p.locator('[data-local=holder]').click();
      await p.locator('#nm').fill(n);await p.locator('[data-local=ready]').click();
   }
   await p.locator(`.gcard[data-id=${id}]`).click();
   await p.locator('.arena-canvas').waitFor();
   await p.clock.runFor(4200);
   const checkpoint=await p.evaluate(()=>JSON.parse(localStorage.getItem('hm-solo')).g.arena);
   assert.ok(checkpoint.state.time>=0||checkpoint.state.wait>0,id+' started');
   if(id==='slice'){
      await p.reload({waitUntil:'domcontentloaded',timeout:60000});
      await p.locator('[data-local=resumeSolo]').click();
      await p.locator('.arena-canvas').waitFor();
      const restored=await p.evaluate(()=>__hm.S.g.arena);
      assert.equal(restored.state.index,checkpoint.state.index);
      assert.ok(restored.state.time>=checkpoint.state.time-0.001, `restored ${restored.state.time} after ${checkpoint.state.time}`);
      assert.ok(restored.rngCalls>=checkpoint.rngCalls);
   }
   await p.clock.runFor(ms);
   assert.ok(['h','g','draw'].includes(await p.evaluate(()=>__hm.S.g.winner)),id+' results');
   assert.deepEqual(errors,[]);
   console.log('PASS',id,'runs through the full simulation and produces one result');
   await p.close();
 }
}finally{await browser.close();}
