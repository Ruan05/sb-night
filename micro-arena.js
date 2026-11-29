// Real-time arcade matches use a single simulation on the host. Guests send bounded input and draw snapshots.
(function () {
  const H = () => window.HM, KEYS = ['h', 'g'];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const score = () => ({ h: 0, g: 0 });
  const names = { fruit: 'Slice the fruit', ring: 'Push your rival out', light: 'Tap after GO', orbit: 'Tap the lit target', rally: 'Move to return the ball' };
  const colors = { h: '#ff587c', g: '#ffca66' };
  const relayEvents = ['light', 'orbit', 'rally', 'fruit', 'ring'];

  function seeded(seed) {
    return () => {
      seed = (seed + 0x6D2B79F5) | 0;
      let n = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      n = (n + Math.imul(n ^ (n >>> 7), 61 | n)) ^ n;
      return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
    };
  }
  const bot = (x, angle) => ({ x, y: .5, angle, vx: 0, vy: 0, cd: 0 });
  function segment(x, y, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay;
    const t = clamp(((x - ax) * dx + (y - ay) * dy) / Math.max(.00001, dx * dx + dy * dy), 0, 1);
    return Math.hypot(x - ax - dx * t, y - ay - dy * t);
  }

  function mount(el, X, type) {
    const next = seeded(X.g.seed), solo = X.solo, host = X.isHost;
    let rngCalls=0;
    const rand=()=>{rngCalls++; return next();};
    const total = type === 'relay' || type === 'tank' ? 5 : 1;
    const canvas = document.createElement('canvas');
    canvas.className = 'arena-canvas';
    canvas.setAttribute('aria-label', type === 'tank' ? 'Tank push arena' : type === 'slice' ? 'Fruit slicing arena' : 'Arcade relay arena');
    el.innerHTML = '<div class="sport-score arena-score"></div><p class="sport-meta arena-help"></p><p class="arena-keyboard fine"></p>';
    el.insertBefore(canvas, el.lastChild);
    const hud = el.querySelector('.arena-score'), help = el.querySelector('.arena-help'), keyboard = el.querySelector('.arena-keyboard');
    const ctx = canvas.getContext('2d', { alpha: false });
    const match = score();
    let state, disposed = false, pendingEnd = false, frameHandle, lastHUD = '', lastSend = 0, previous = performance.now();
    const pointer = new Map();
    let lastRemote = 0, width = 0, height = 0;
    const modes = type === 'relay' ? relayEvents : [type === 'tank' ? 'ring' : 'fruit'];
    const length = mode => mode === 'fruit' ? type === 'slice' ? 32 : 8 : mode === 'ring' ? type === 'tank' ? 11 : 9 : mode === 'light' ? 5 : 8;
    function ready(index) {
      const mode = modes[index % modes.length];
      state = { index, mode, time: -1.8, match, points: score(), active: { h: [], g: [] }, spawn: 0, light: 1.25 + rand() * 1.6,
        hit: { h: false, g: false }, target: { x: .24 + rand() * .52, y: .26 + rand() * .48, tick: 0 },
        bots: { h: bot(.25, 0), g: bot(.75, Math.PI) },
        pads: { h: .5, g: .5 }, ball: { x: .5, y: .5, vx: .33, vy: .38 }, status: '', wait: 0 };
    }
    const saved=X.g.arena;
    if (host && saved && names[saved.state?.mode] && Number.isInteger(saved.rngCalls) && saved.rngCalls>=0 && saved.rngCalls<3000) {
      state=saved.state;
      Object.assign(match,state.match); state.match=match;
      while(rngCalls<saved.rngCalls) rand();
    } else ready(0);
    function size() {
      const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
      width = Math.max(200, r.width);
      height = width * (solo ? 1.11 : .87);
      canvas.style.height = height + 'px'; canvas.width = width * dpr; canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    size(); window.addEventListener('resize', size);

    function note(k, label) { X.milestone(k, label); }
    function round(winner, label) {
      if (state.wait || pendingEnd) return;
      const s = state;
      if (winner !== 'draw') {
        match[winner]++;
        if (type !== 'slice') note(H().other(winner), type === 'tank' ? 'Ring-out' : 'Relay round');
      }
      s.status = label; s.wait = 1.6;
    }
    function byPoints() {
      const p = state.points;
      return p.h === p.g ? 'draw' : p.h > p.g ? 'h' : 'g';
    }
    function input(k, a) {
      const s = state;
      if (s.time < 0 || s.wait || X.paused() || pendingEnd) return;
      const other = H().other(k);
      if (s.mode === 'fruit' && a.move) {
        const hits = s.active[k].filter(f => !f.hit && segment(f.x, f.y, a.ax, a.ay, a.x, a.y) < .082);
        for (const f of hits) {
          f.hit = true;
          if (f.kind === 0) { s.points[k] = Math.max(0, s.points[k] - 4); note(k, 'Bomb hit'); }
          else { s.points[k] += f.kind >= 3 ? 3 : 1; if (f.kind >= 3) note(other, 'Special fruit'); }
        }
      } else if (s.mode === 'ring' && !a.move) {
        const b = s.bots[k];
        if (!b.cd) { b.vx += Math.cos(b.angle) * .85; b.vy += Math.sin(b.angle) * .85; b.cd = .47; }
      } else if (s.mode === 'light' && !a.move && !s.hit[k]) {
        s.hit[k] = true;
        if (s.time < s.light) round(other, 'False start');
        else round(k, 'Quickest tap');
      } else if (s.mode === 'orbit' && !a.move && !s.hit[k]) {
        s.hit[k] = true;
        if (Math.hypot(s.target.x - a.x, s.target.y - a.y) < .15) s.points[k]++;
      } else if (s.mode === 'rally') s.pads[k] = clamp(a.y,.14,.86);
    }
    function frame(dt) {
      const s = state;
      if (pendingEnd || X.paused()) return;
      if (s.wait) {
        s.wait = Math.max(0, s.wait - dt);
        if (s.wait) return;
        if (s.index + 1 === total) {
          pendingEnd = true;
          const winner = match.h === match.g ? 'draw' : match.h > match.g ? 'h' : 'g';
          X.end(winner);
        } else ready(s.index + 1);
        return;
      }
      s.time += dt;
      if (s.time < 0) return;
      if (s.time >= length(s.mode)) { round(byPoints(), 'Time'); return; }
      if (s.mode === 'fruit') {
        s.spawn -= dt;
        if (s.spawn <= 0) {
          s.spawn = .57;
          const x = .15 + rand()*.7, kind = Math.floor(rand()*5), vx = (rand()-.5)*.5;
          for (const k of KEYS) s.active[k].push({ x, y: 1.06, vy: -1.7-randSeededArc(x), vx, kind, hit: false });
        }
        for (const k of KEYS) {
          for (const f of s.active[k]) { f.x += f.vx*dt; f.y += f.vy*dt; f.vy += 2.42*dt; }
          s.active[k] = s.active[k].filter(f => !f.hit && f.y < 1.16);
        }
      } else if (s.mode === 'ring') {
        for (const k of KEYS) {
          const b = s.bots[k];
          b.cd = Math.max(0,b.cd-dt); b.angle += dt*(k === 'h' ? 2.5 : -2.5);
          b.x += b.vx*dt; b.y += b.vy*dt; b.vx *= Math.pow(.22, dt); b.vy *= Math.pow(.22,dt);
        }
        const {h,g} = s.bots, dx = g.x-h.x, dy = g.y-h.y, d = Math.hypot(dx,dy);
        if (d > 0 && d < .156) {
          const nx=dx/d, ny=dy/d, extra=(.156-d)/2, impact=(h.vx-g.vx)*nx+(h.vy-g.vy)*ny;
          h.x-=nx*extra; g.x+=nx*extra; h.y-=ny*extra; g.y+=ny*extra;
          if (impact>0) { h.vx-=impact*nx; h.vy-=impact*ny; g.vx+=impact*nx; g.vy+=impact*ny; }
        }
        const radius=.48-Math.max(0,s.time-4)*.012;
        const gone=KEYS.filter(k=>Math.hypot(s.bots[k].x-.5,s.bots[k].y-.5)>radius);
        if (gone.length) round(gone.length===2?'draw':H().other(gone[0]), 'Ring-out');
        else for (const k of KEYS) s.points[k] = Math.round(1000*(1-Math.hypot(s.bots[k].x-.5,s.bots[k].y-.5)));
      } else if (s.mode === 'orbit' && s.time >= s.target.tick + .86) {
        s.hit={ h:false,g:false }; s.target={ x:.16+rand()*.68, y:.15+rand()*.7, tick:s.time };
      } else if (s.mode === 'rally') {
        const b=s.ball; b.x+=b.vx*dt; b.y+=b.vy*dt;
        if (b.y < .06 || b.y > .94) { b.y=clamp(b.y,.06,.94); b.vy*=-1; }
        for (const k of KEYS) {
          const left=k==='h', x=left?.07:.93, toward=left?b.vx<0:b.vx>0;
          if (toward && Math.abs(b.x-x)<.045 && Math.abs(b.y-s.pads[k])<.16) {
            b.x=x; b.vx*=-1.09; b.vy=clamp(b.vy+(b.y-s.pads[k])*1.6,-.85,.85); s.points[k]++;
          }
        }
        if (b.x < -.03 || b.x > 1.03) { const w=b.x>1?'h':'g'; s.points[w]+=2; s.ball={x:.5,y:.5,vx:b.x>1?.37:-.37,vy:.27}; }
      }
    }
    function randSeededArc(x) { return .26+Math.sin(x*17)*.18; }

    function region(y) {
      if (!solo) return X.me;
      return y < .5 ? 'g' : 'h';
    }
    function fromEvent(e, k) {
      const r=canvas.getBoundingClientRect(), x=clamp((e.clientX-r.left)/r.width,0,1);
      const y=(e.clientY-r.top)/r.height;
      return {x,y:clamp(solo ? y*2-(k==='h'?1:0) : y,0,1)};
    }
    const dispatch = (k, a) => host ? input(k,a) : X.send({t:'arena-input',...a});
    canvas.addEventListener('pointerdown', e => {
      if (disposed) return;
      const r=canvas.getBoundingClientRect(), k=region((e.clientY-r.top)/r.height), p=fromEvent(e,k);
      canvas.setPointerCapture(e.pointerId); pointer.set(e.pointerId,{k,...p,time:0});
      dispatch(k,{...p,move:state.mode==='fruit',ax:p.x,ay:p.y});
    });
    canvas.addEventListener('pointermove', e => {
      const p=pointer.get(e.pointerId);
      if (!p || performance.now()-p.time < 33) return;
      const q=fromEvent(e,p.k); dispatch(p.k,{...q,move:true,ax:p.x,ay:p.y});
      pointer.set(e.pointerId,{k:p.k,...q,time:performance.now()});
    });
    for (const event of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(event,e=>pointer.delete(e.pointerId));

    function keydown(e) {
      if (e.repeat || e.target.closest('input,button,select,a') || !['a','l',' '].includes(e.key.toLowerCase())) return;
      e.preventDefault(); const k=solo && e.key.toLowerCase()==='l'?'g':X.me;
      const x=state.target.x,y=state.target.y;
      if (state.mode==='fruit') {
        const fruit=state.active[k]?.find(f=>f.kind!==0 && f.y>.08 && f.y<.93);
        if (fruit) dispatch(k,{x:fruit.x,y:fruit.y,move:true,ax:fruit.x,ay:fruit.y});
      } else if (state.mode==='rally') dispatch(k,{x:.5,y:state.ball.y,move:true});
      else dispatch(k,{x,y,move:false});
    }
    document.addEventListener('keydown',keydown);
    function onPeer(d) {
      if (!d || disposed) return;
      if (host && d.t==='arena-input') {
        const now=performance.now();
        if (now-lastRemote < 13 || ![d.x,d.y].every(v=>Number.isFinite(v)&&v>=0&&v<=1)) return;
        lastRemote=now;
        const move=d.move===true, ax=Number.isFinite(d.ax)?clamp(d.ax,0,1):d.x, ay=Number.isFinite(d.ay)?clamp(d.ay,0,1):d.y;
        input('g',{x:d.x,y:d.y,move,ax,ay});
      } else if (!host && d.t==='arena-state' && d.s && names[d.s.mode]) state=d.s;
    }

    function drawView(k, top, size) {
      const s=state, rectH=size;
      const point=(x,y)=>[x*width,top+y*rectH];
      const circ=(x,y,r,color)=>{
        const [px,py]=point(x,y);ctx.fillStyle=color;ctx.beginPath();ctx.arc(px,py,r*rectH,0,Math.PI*2);ctx.fill();
      };
      ctx.save(); ctx.beginPath(); ctx.rect(0,top,width,rectH); ctx.clip();
      const bg=ctx.createLinearGradient(0,top,width,top+rectH);
      bg.addColorStop(0,'#300f29');bg.addColorStop(1,'#131024');ctx.fillStyle=bg;ctx.fillRect(0,top,width,rectH);
      ctx.strokeStyle='#fc8bbb25';ctx.lineWidth=1;
      for(let i=1;i<9;i++){ctx.beginPath();ctx.moveTo(i*width/9,top);ctx.lineTo(i*width/9,top+rectH);ctx.stroke();}
      if (s.mode==='fruit') {
        const skins=['#261c2e','#4ed1a5','#f19247','#ff6585','#e62c55'];
        for(const f of s.active[k]){
          const [x,y]=point(f.x,f.y);
          ctx.shadowBlur=12;ctx.shadowColor=skins[f.kind];circ(f.x,f.y,.058,skins[f.kind]);ctx.shadowBlur=0;
          ctx.fillStyle=f.kind?'#fff6ed':'#ffd059';ctx.font='bold 13px system-ui';ctx.textAlign='center';
          ctx.fillText(['✹','✦','✚','◆','✿'][f.kind],x,y+4);
        }
      } else if (s.mode==='ring') {
        const [x,y]=point(.5,.5), rad=.48-Math.max(0,s.time-4)*.012;
        ctx.strokeStyle='#ff8fb2';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(x,y,rad*width,rad*rectH,0,0,Math.PI*2);ctx.stroke();
        for(const kk of KEYS){
          const b=s.bots[kk],[px,py]=point(b.x,b.y);
          ctx.save();ctx.translate(px,py);ctx.rotate(b.angle);ctx.fillStyle=colors[kk];
          ctx.fillRect(-16,-13,27,26);ctx.fillStyle='#ffeddb';ctx.fillRect(0,-3,22,6);ctx.fillStyle='#241d30';ctx.fillRect(-18,-15,5,30);ctx.restore();
        }
      } else if (s.mode==='orbit') {
        circ(s.target.x,s.target.y,.125,s.hit[k]?'#463546':'#eb5684');circ(s.target.x,s.target.y,.061,'#ffd5de');
      } else if (s.mode==='light') {
        const live=s.time>=s.light;
        circ(.5,.5,.25,live?'#15846e':'#a72054');ctx.fillStyle='#fff1ea';ctx.textAlign='center';ctx.font='900 25px system-ui';ctx.fillText(live?'GO':'WAIT',width/2,top+rectH/2+9);
      } else {
        ctx.strokeStyle='#fff6ed77';ctx.setLineDash([4,6]);ctx.beginPath();ctx.moveTo(width/2,top);ctx.lineTo(width/2,top+rectH);ctx.stroke();ctx.setLineDash([]);
        ctx.fillStyle=colors.h;ctx.fillRect(width*.06,top+(s.pads.h-.13)*rectH,6,.26*rectH);ctx.fillStyle=colors.g;ctx.fillRect(width*.93,top+(s.pads.g-.13)*rectH,6,.26*rectH);
        circ(s.ball.x,s.ball.y,.024,'#fff2db');
      }
      if (s.time<0 || s.wait || X.paused()) {
        ctx.fillStyle='#120c1bba';ctx.fillRect(0,top,width,rectH);ctx.fillStyle='#fff6ed';ctx.textAlign='center';ctx.font='900 25px system-ui';
        ctx.fillText(X.paused()?'Paused':s.wait?s.status:Math.ceil(-s.time),width/2,top+rectH/2+8);
      }
      if(solo){ctx.fillStyle=colors[k];ctx.textAlign='left';ctx.font='700 11px system-ui';ctx.fillText(H().nm(k),8,top+17);}
      ctx.restore();
    }
    function paint() {
      if(solo){drawView('g',0,height/2);drawView('h',height/2,height/2);}
      else drawView(X.me,0,height);
      const s=state, pts=type==='slice'||!s.wait ? s.points : s.match;
      const time=Math.max(0,Math.ceil(length(s.mode)-s.time));
      const row=`<span>${H().esc(H().nm('h'))} <b>${pts.h}</b></span><span>${s.index+1}/${total} · ${time}s</span><span><b>${pts.g}</b> ${H().esc(H().nm('g'))}</span>`;
      if(row!==lastHUD){lastHUD=row;hud.innerHTML=row;help.textContent=names[s.mode];keyboard.textContent=solo?'Gold plays on top. Coral plays below.':'Tap or drag in the arena.';}
    }
    let savedAt=0;
    function loop(now) {
      if(disposed)return;
      if(host) {
        frame(Math.min(.04,(now-previous)/1000));
        if(now-savedAt>=1500 && !pendingEnd) { savedAt=now; X.checkpoint({rngCalls,state}); }
        if(!solo && now-lastSend>=50){lastSend=now;X.send({t:'arena-state',s:state});}
      }
      previous=now;paint();frameHandle=requestAnimationFrame(loop);
    }
    frameHandle=requestAnimationFrame(loop);
    return {onPeer,destroy(){disposed=true;cancelAnimationFrame(frameHandle);window.removeEventListener('resize',size);document.removeEventListener('keydown',keydown);pointer.clear();}};
  }
  const meta = (name,emoji,desc,type) => ({ name,emoji,desc,category:'arcade',rt:true,
    init(g){g.seed=H().rnd(1e9);}, mount(el,X){return mount(el,X,type);} });
  window.HM_MICRO = {
    slice: meta('Orchard at Night','🍑','Slice fruit in your lane. Special fruit pays more. Bombs cost points.','slice'),
    tank: meta('Pocket Tank Bash','◈','One-tap thrust, spinning controls and shrinking-ring physics. Best of five.','tank'),
    relay: meta('Arcade Relay','⚡','Five live micro-duels across reaction, aim, paddle play, slicing and ring-out.','relay'),
  };
})();
