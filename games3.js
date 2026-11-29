// Hot Moves v3, part 3: PvP racers, original builds in the spirit of endless runners and hill-climb racers.
// Lane Rush (3-lane runner) and Hill Rush (physics hill-climb). Both phones race the same seeded course.
// Each phone simulates its own player; partners appear as ghosts. In one-phone mode the screen splits in two.
(function () {
  const H = () => window.HM;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mulberry = seed => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  const raceDuration = format => format === 'quick' ? 30 : format === 'challenge' ? 80 : 60;

  // ---------------- shared race engine ----------------
  function race(el, X, o) {
    const { esc, nm, other, trig, moment } = H();
    el.innerHTML = `<div class="rthud race-points" id="rhud"></div><div class="rtbox" id="rbox"></div><p class="muted small">${esc(X.solo ? o.soloHelp : o.help)}</p>`;
    const hud = el.querySelector('#rhud'), box = el.querySelector('#rbox');
    const c = document.createElement('canvas'); c.className = 'rtc'; c.style.touchAction = 'none'; box.appendChild(c);
    const aspect = X.solo ? o.soloAspect : o.aspect, ctx = c.getContext('2d');
    let W, Hh, vps;
    function fit() {
      W = Math.min(el.clientWidth || 340, 480); Hh = W * aspect;
      const lim = Math.max(180, window.innerHeight - 230); if (Hh > lim) { Hh = lim; W = Hh / aspect; }
      const dpr = Math.min(2,window.devicePixelRatio || 1);
      c.style.width = W + 'px'; c.style.height = Hh + 'px'; c.width = Math.round(W * dpr); c.height = Math.round(Hh * dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
      vps = X.solo ? { g: { x:0,y:0,w:W,h:Hh/2 }, h: { x:0,y:Hh/2,w:W,h:Hh/2 } } : { [X.me]: { x:0,y:0,w:W,h:Hh } };
    }
    fit(); window.addEventListener('resize', fit);
    const world = o.world(mulberry(X.g.seed));
    const P = { h: o.player(), g: o.player() };
    const mine = X.solo ? ['h', 'g'] : [X.me];
    let hudText = '', published = { h: 0, g: 0 }, nextPublish = 3000, guestDone = false;
    const tally = () => ({ h: Math.floor(Math.max(0, P.h.score) / o.scoreStep), g: Math.floor(Math.max(0, P.g.score) / o.scoreStep) });
    let frame = 0, cd = 180, over = false, startAt = 0, pz = 0, sentDone = false;
    const now = () => Date.now(), elapsed = () => (startAt ? (pz || now()) - startAt : 0);
    // pausing shifts the wall-clock start so paused time doesn't count
    const tickPause = () => { if (X.paused()) { if (!pz) pz = now(); } else if (pz) { if (startAt) startAt += now() - pz; pz = 0; } };
    const align = e => { cd = 0; const s = now() - e; if (!startAt || Math.abs(s - startAt) > 300) { startAt = s; frame = Math.max(frame, Math.round(e / 16.67)); } };
    function checkEnd() {
      if (over || !startAt || elapsed() < o.dur * 1000) return;
      if (X.isHost || X.solo) { if (X.solo || guestDone || elapsed() >= o.dur * 1000 + 450) end(); }
      else if (!sentDone) { sentDone = true; X.send({ t: 'rp', k: X.me, s: o.pack(P[X.me]) }); X.send({ t: 'rdone' }); }
    }
    const api = {
      crash(k) {
        const p = P[k]; p.crashes++; p.inv = 120; p.score = Math.max(0, p.score - o.crashCost);
        X.event(`💥 ${nm(k)} crashed! ${trig('bust', k)}`);
      },
      reward(k, text) { X.event(`${text} ${moment(other(k), 10)}`); },
    };
    // input routing
    const ptr = new Map();
    const vpAt = (yy) => (X.solo ? (yy < Hh / 2 ? 'g' : 'h') : X.me);
    c.addEventListener('pointerdown', e => {
      const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, k = vpAt(y);
      c.setPointerCapture(e.pointerId); ptr.set(e.pointerId, { k, x, y, t: performance.now() });
      if (!over && cd <= 0 && !X.paused()) o.input(P[k], 'down', { x: x - vps[k].x, y: y - vps[k].y, w: vps[k].w, h: vps[k].h });
    });
    c.addEventListener('pointerup', e => {
      const s = ptr.get(e.pointerId); ptr.delete(e.pointerId); if (!s) return;
      const r = c.getBoundingClientRect(), dx = e.clientX - r.left - s.x, dy = e.clientY - r.top - s.y;
      if (!over && cd <= 0) o.input(P[s.k], 'up', { dx, dy, x: s.x - vps[s.k].x, w: vps[s.k].w, cancel: X.paused() });
    });
    c.addEventListener('pointercancel', e => { const s = ptr.get(e.pointerId); ptr.delete(e.pointerId); if (s) o.input(P[s.k], 'up', { dx: 0, dy: 0, x: s.x - vps[s.k].x, w: vps[s.k].w, cancel: true }); });
    function end() {
      if (over || !(X.isHost || X.solo)) return;
      over = true;
      published = tally();
      const { h, g } = published;
      const w = h === g ? 'draw' : h > g ? 'h' : 'g';
      X.send({ t: 'rend', points: published });
      X.event(`🏁 ${nm('h')} ${h} vs ${nm('g')} ${g} race pts`);
      setTimeout(() => X.end(w, published), 600);
    }
    function onPeer(d) {
      if (d.t === 'rp' && (d.k === 'h' || d.k === 'g') && d.k !== X.me && d.s) Object.assign(P[d.k], o.unpack(d.s));
      if (d.t === 'rp' && !X.isHost && Number.isFinite(+d.e) && d.e !== null) align(+d.e); // late/reloaded guest catches up
      if (d.t === 'rcd' && !X.isHost) { cd = Math.max(0, +d.cd | 0); if (cd === 0) align(+d.e || 0); }
      if (d.t === 'rdone' && X.isHost && startAt && elapsed() >= o.dur * 1000 - 450) { guestDone = true; checkEnd(); }
      if (d.t === 'rend' && !X.isHost) {
        published = { h: Math.max(0, +d.points?.h | 0), g: Math.max(0, +d.points?.g | 0) };
        over = true;
      }
    }
    function update() {
      tickPause(); if (over || X.paused()) return;
      if (cd > 0) { cd--; if (cd <= 0 && !startAt) startAt = now(); if (X.isHost && !X.solo && cd % 30 === 0) X.send({ t: 'rcd', cd, at: startAt, e: elapsed() }); return; }
      if (!startAt) startAt = now();
      checkEnd(); if (over || sentDone || elapsed() >= o.dur * 1000) return;
      frame++;
      for (const k of mine) { const p = P[k]; if (p.inv > 0) p.inv--; o.step(p, k, world, frame, api); }
      if (!X.solo && frame % 4 === 0) X.send(X.isHost ? { t: 'rp', k: X.me, s: o.pack(P[X.me]), e: elapsed() } : { t: 'rp', k: X.me, s: o.pack(P[X.me]) });
    }
    function draw() {
      ctx.clearRect(0, 0, W, Hh);
      for (const k of Object.keys(vps)) {
        const v = vps[k];
        ctx.save(); ctx.beginPath(); ctx.rect(v.x, v.y, v.w, v.h); ctx.clip(); ctx.translate(v.x, v.y);
        o.draw(ctx, v, P[k], P[other(k)], k, world, frame);
        ctx.restore();
        if (X.solo) { ctx.fillStyle = k === 'h' ? '#ff2d55' : '#ffd23f'; ctx.font = 'bold 13px -apple-system'; ctx.textAlign = 'left'; ctx.fillText(nm(k), v.x + 8, v.y + 18); }
      }
      if (X.solo) { ctx.fillStyle = '#000'; ctx.fillRect(0, Hh / 2 - 1, W, 2); }
      if (cd > 0) { ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(0, 0, W, Hh); ctx.fillStyle = '#fff'; ctx.font = 'bold 48px -apple-system'; ctx.textAlign = 'center'; ctx.fillText(Math.ceil(cd / 60), W / 2, Hh / 2 + 16); }
      const elapsedMs = elapsed();
      if (!over && elapsedMs >= nextPublish) { published = tally(); nextPublish = elapsedMs + 3000; }
      const tl = Math.max(0, Math.ceil(o.dur - elapsedMs / 1000));
      const nextHud = `<span class="on">🔴 ${esc(nm('h'))}<b>${published.h} pts</b></span><span>Race points<b>${tl}s</b></span><span class="on">${esc(nm('g'))} 🟡<b>${published.g} pts</b></span>`;
      if (nextHud !== hudText) { hud.innerHTML = nextHud; hudText = nextHud; }
    }
    let id = 0, last = performance.now(), acc = 0, alive = true;
    const loopf = now => { if (!alive) return; acc += Math.min(100, now - last); last = now; let n = 0; while (acc >= 16.67 && n < 5) { update(); acc -= 16.67; n++; } draw(); id = requestAnimationFrame(loopf); };
    id = requestAnimationFrame(loopf);
    const iv = setInterval(() => { tickPause(); checkEnd(); }, 1000); // deadline check even when rAF is throttled
    return { onPeer, destroy() { alive = false; cancelAnimationFrame(id); clearInterval(iv); window.removeEventListener('resize',fit); } };
  }
  const num = (v, d) => (v !== null && v !== '' && Number.isFinite(+v) ? +v : d);

  const pop = (p, t, col) => { (p.pops || (p.pops = [])).push({ t, col: col || '#fff', life: 70 }); if (p.pops.length > 4) p.pops.shift(); };
  const tickPops = p => { if (p.pops) p.pops = p.pops.filter(o => --o.life > 0); };
  function drawPops(ctx, p, x, y) {
    if (!p.pops) return;
    ctx.textAlign = 'center'; ctx.font = 'bold 15px -apple-system';
    p.pops.forEach((o, i) => { ctx.globalAlpha = Math.min(1, o.life / 25); ctx.fillStyle = o.col; ctx.fillText(o.t, x, Math.max(58 + i * 18, y - (70 - o.life) * 0.6 - i * 18)); });
    ctx.globalAlpha = 1;
  }
  // power-up badges (top-right of a viewport): icon + seconds left + drain bar
  function badges(ctx, w, list) {
    let x = w - 6;
    ctx.textAlign = 'center';
    for (const [ic, t, T, col] of list) {
      const bw = 40; x -= bw;
      ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(x, 6, bw, 34);
      ctx.font = '15px -apple-system'; ctx.fillStyle = '#fff'; ctx.fillText(ic, x + bw / 2, 23);
      ctx.font = 'bold 10px -apple-system'; ctx.fillText(T ? Math.ceil(t / 60) + 's' : '✓', x + bw / 2, 35);
      if (T) { ctx.fillStyle = col; ctx.fillRect(x, 38, bw * clamp(t / T, 0, 1), 2); }
      x -= 4;
    }
  }

  // ======================= LANE RUSH (3-lane runner) =======================
  const TOP = 2.2, RAMP = 5, PU = { mag: ['🧲', 480, '#ff3b5c'], jet: ['🚀', 360, '#ff9f1c'], sh: ['🛸', 0, '#3ec8ff'], x2: ['2×', 600, '#ffd23f'], snik: ['👟', 420, '#7dff5a'], mys: ['🎁', 0, '#b78cff'], fire: ['🔥', 0, '#ff2d55'] };
  const laneRush = {
    name: 'Lane Rush', emoji: '🏃', desc: '3-lane dash: dodge parked and express trains, jump or slide barriers, grab sneakers, hoverboards and mystery boxes.', rt: true,
    init(g) { g.seed = H().rnd(1e9); },
    mount(el, X) {
      const { nm } = H();
      const challenge = X.g.format === 'challenge', courseEnd = challenge ? 4700 : 3400;
      return race(el, X, {
        dur: raceDuration(X.g.format), aspect: 1.35, soloAspect: 1.5, crashCost: 60, scoreStep: 50,
        help: 'Swipe ←/→ lanes, tap/↑ jump, ↓ slide. ⚠️ express trains come at you — hop lanes early. Ramps lead onto train roofs. 👟 high jumps · 🛸 saves one crash · 🎁 mystery box · race points update every three seconds.',
        soloHelp: 'Top half: 🟡 · bottom half: 🔴. In your half: swipe ←/→ lanes, tap/↑ jump, ↓ slide.',
        world(rand) {
          const obs = [], hearts = [], pw = [], sky = [], mtr = [];
          const line = (l, z0, n, gap, y, on) => { for (let i = 0; i < n; i++) hearts.push({ l, z: z0 + i * gap, y, on }); };
          const pickPU = () => { const r = rand(); return r < 0.3 ? 'mag' : r < 0.5 ? 'snik' : r < 0.68 ? 'sh' : r < 0.86 ? 'x2' : 'jet'; };
          let z = 34;
          for (let i = 0; z < courseEnd; i++) {
            const gap = 14 + rand() * 8 - Math.min(5, i * 0.04) - (challenge ? 3 : 0);
            const r = rand(), free = Math.floor(rand() * 3);
            let adv = gap;
            if (i < 2 || r < 0.38) { // barrier row: hurdles (jump), overhead bars (slide) and half-height blocks (jump OR slide)
              for (let l = 0; l < 3; l++) {
                if (l === free) continue;
                const t = rand();
                if (t < 0.4) { obs.push({ l, z, t: 'low' }); if (rand() < 0.5) { hearts.push({ l, z: z - 2.5, y: 1.3 }, { l, z, y: 2.0 }, { l, z: z + 2.5, y: 1.3 }); } }
                else if (t < 0.66) obs.push({ l, z, t: 'bar' });
                else obs.push({ l, z, t: 'mid' });
              }
              line(free, z - 6, 4, 3, 0.6);
            } else if (r < 0.8) { // trains: switch lanes, or run up a ramp onto the roof
              let maxLen = 0;
              for (let l = 0; l < 3; l++) {
                if (l === free || rand() < 0.25) continue;
                const len = 10 + Math.floor(rand() * 14), ramp = rand() < 0.45;
                obs.push({ l, z, t: 'train', len, ramp }); maxLen = Math.max(maxLen, len);
                if (ramp) line(l, z + 1.5, Math.floor(len / 2.6), 2.5, TOP + 0.6, z);
              }
              line(free, z - 4, Math.max(3, Math.floor(maxLen / 3)), 3, 0.6);
              adv = maxLen + gap;
              // an express train barrels down one lane toward the runner — watch for the warning
              if (i > 6 && rand() < 0.16) {
                const l = Math.floor(rand() * 3);
                mtr.push({ l, z: z + 68, len: 7 + Math.floor(rand() * 5), mv: -(0.22 + rand() * 0.1) * (challenge ? 1.2 : 1) });
              }
            } else { // mixed: a train in one lane plus a hurdle or bar in another
              const others = [0, 1, 2].filter(l => l !== free), tl = others[Math.floor(rand() * 2)], ol = others.find(l => l !== tl);
              const len = 12 + Math.floor(rand() * 10), ramp = rand() < 0.6;
              obs.push({ l: tl, z, t: 'train', len, ramp });
              if (ramp) line(tl, z + 1.5, Math.floor(len / 2.6), 2.5, TOP + 0.6, z);
              obs.push({ l: ol, z: z + Math.floor(len / 2), t: rand() < 0.5 ? 'low' : rand() < 0.5 ? 'bar' : 'mid' });
              line(free, z - 4, 5, 3, 0.6);
              adv = len + gap;
            }
            if (rand() < 0.22) pw.push({ l: free, z: z + 4, t: pickPU() });
            if (rand() < 0.06) pw.push({ l: free, z: z + 5.5, t: 'mys' });
            if (rand() < 0.045) pw.push({ l: free, z: z + 7.5, t: 'fire' });
            z += adv;
          }
          // sky trail: only collectable while flying the jetpack
          for (let zz = 40, l = 1; zz < courseEnd; zz += 2.6) { if (rand() < 0.08) l = clamp(l + (rand() < 0.5 ? -1 : 1), 0, 2); sky.push({ l, z: zz }); }
          const byZ = (a, b) => a.z - b.z;
          obs.sort(byZ); hearts.sort(byZ); pw.sort(byZ);
          return { obs, hearts, pw, sky, mtr, tickF: 0 };
        },
        player: () => ({ lane: 1, x: 1, y: 0, vy: 0, z: 0, v: 0.3, fl: 0, score: 0, crashes: 0, inv: 0, hearts: 0, got: {}, sl: 0, jet: 0, mag: 0, x2: 0, snik: 0, sh: 0, cb: 0, cbt: 99, m: 1 }),
        input(p, kind, e) {
          if (kind !== 'up' || e.cancel) return;
          const ax = Math.abs(e.dx), ay = Math.abs(e.dy);
          if (ax > 24 && ax > ay) p.lane = clamp(p.lane + (e.dx > 0 ? 1 : -1), 0, 2);
          else if (ay > 24 && e.dy > 0) { if (p.jet <= 0) { p.sl = 38; if (p.y > p.fl + 0.05) p.vy = -0.32; } }
          else if (p.jet <= 0 && p.y <= p.fl + 0.03) { p.vy = p.snik > 0 ? 0.36 : 0.245; p.sl = 0; }
        },
        step(p, k, W, frame, api) {
          if (W.mtr && W.mtr.length && W.tickF !== frame) { W.tickF = frame; for (const m of W.mtr) { if (!m.done) { m.z += m.mv; if (m.z + m.len < p.z - 30) m.done = 1; } } }
          p.v = ((challenge ? 0.37 : 0.3) + Math.min(0.32, frame * 0.0001)) * (p.jet > 0 ? 1.15 : 1);
          p.z += p.v;
          const mul = p.x2 > 0 ? 2 : 1;
          p.score += p.v * 0.5 * mul;
          p.x += (p.lane - p.x) * 0.3;
          for (const t of ['sl', 'mag', 'x2', 'snik']) if (p[t] > 0) p[t]--;
          if (p.jet > 0 && --p.jet === 0) p.inv = Math.max(p.inv, 60);
          if (++p.cbt > 50) { p.cb = 0; p.m = 1; }
          tickPops(p);
          const hit = () => {
            if (p.inv > 0 || p.jet > 0) return;
            if (p.sh) { p.sh = 0; p.inv = 60; pop(p, '🛡️ Shield saved you!', '#3ec8ff'); return; }
            p.cb = 0; p.m = 1; api.crash(k);
          };
          // ground height: track, ramp, train roof (static + express trains)
          let fl = 0;
          for (const ob of W.obs) {
            if (ob.z - RAMP > p.z) break;
            if (ob.t !== 'train' || p.z > ob.z + ob.len || Math.abs(p.x - ob.l) >= 0.5) continue;
            if (p.z >= ob.z) fl = TOP; else if (ob.ramp) fl = Math.max(fl, (p.z - ob.z + RAMP) / RAMP * TOP);
          }
          if (W.mtr) for (const m of W.mtr) { if (!m.done && p.z >= m.z && p.z <= m.z + m.len && Math.abs(p.x - m.l) < 0.5) fl = Math.max(fl, TOP); }
          p.fl = fl;
          if (p.jet > 0) { p.y += (3.6 - p.y) * 0.08; p.vy = 0; if (p.y < fl) p.y = fl; }
          else {
            p.vy -= 0.018; p.y += p.vy;
            if (p.y < fl - 0.5) { hit(); p.y = fl; p.vy = 0; } // ran into a train's front or side
            else if (p.y <= fl) { p.y = fl; p.vy = 0; }
          }
          for (const ob of W.obs) {
            if (ob.z > p.z + 1) break;
            if (ob.t === 'train' || Math.abs(ob.z - p.z) > 0.6 || Math.abs(p.x - ob.l) >= 0.45) continue;
            if (ob.t === 'low' && p.y < 0.9) hit();
            if (ob.t === 'bar' && !(p.sl > 0) && p.y < 2.0) hit();
            if (ob.t === 'mid' && p.y < 0.9 && !(p.sl > 0)) hit();
          }
          // hearts (+ combo multiplier)
          const grab = () => {
            p.hearts++; p.cb = p.cbt <= 50 ? p.cb + 1 : 1; p.cbt = 0; p.m = Math.min(5, 1 + Math.floor(p.cb / 5));
            p.score += 10 * p.m * mul;
            if (p.cb > 0 && p.cb % 5 === 0) pop(p, `Combo ×${p.m}!`, '#ffd23f');
            if (p.hearts % 15 === 0) X.event(`💖 ${nm(k)} hit ${p.hearts} hearts! ${H().moment(H().other(k), 10)}`);
          };
          const reach = p.mag > 0 ? 1.3 : 0.9;
          for (let i = 0; i < W.hearts.length; i++) {
            const hh = W.hearts[i]; if (hh.z > p.z + 2) break; if (hh.z < p.z - 2) continue;
            if (p.got['h' + i] || Math.abs(hh.z - p.z) > reach) continue;
            const inLane = Math.abs(p.x - hh.l) < 0.5 && Math.abs(p.y + 0.6 - hh.y) < 1.0;
            if (inLane || (p.mag > 0 && Math.abs(p.y + 0.6 - hh.y) < 2.8) || (p.jet > 0 && Math.abs(p.x - hh.l) < 0.5)) { p.got['h' + i] = 1; grab(); }
          }
          if (p.jet > 0) for (let i = 0; i < W.sky.length; i++) {
            const s = W.sky[i]; if (s.z > p.z + 2) break; if (s.z < p.z - 2 || p.got['s' + i]) continue;
            if (Math.abs(s.z - p.z) < 1.1 && (Math.abs(p.x - s.l) < 0.5 || p.mag > 0)) { p.got['s' + i] = 1; grab(); }
          }
          for (let i = 0; i < W.pw.length; i++) {
            const u = W.pw[i]; if (u.z > p.z + 2) break; if (u.z < p.z - 2 || p.got['p' + i]) continue;
            if (Math.abs(u.z - p.z) < 1 && Math.abs(p.x - u.l) < 0.5 && (p.y < 3 || p.mag > 0)) {
              p.got['p' + i] = 1;
              if (u.t === 'fire') { pop(p, '🔥 Dare sent!', '#ff2d55'); X.event(`🔥 ${nm(k)} grabbed the fire! ${H().moment(H().other(k), 10)}`); }
              else if (u.t === 'sh') { p.sh = 1; pop(p, '🛸 Hoverboard', '#3ec8ff'); }
              else if (u.t === 'mys') {
                const pool = ['mag', 'snik', 'x2', 'sh', 'jet'], pick = pool[Math.floor(Math.random() * pool.length)];
                if (pick === 'sh') p.sh = 1; else { p[pick] = PU[pick][1]; if (pick === 'jet') { p.sl = 0; p.vy = 0; } }
                pop(p, `🎁 ${PU[pick][0]} ${pick === 'x2' ? 'Double score' : pick === 'mag' ? 'Magnet' : pick === 'snik' ? 'Super sneakers' : pick === 'jet' ? 'Jetpack' : 'Hoverboard'}!`, PU[pick][2]);
              }
              else { p[u.t] = PU[u.t][1]; if (u.t === 'jet') { p.sl = 0; p.vy = 0; } pop(p, `${PU[u.t][0]} ${u.t === 'x2' ? 'Double score' : u.t === 'mag' ? 'Magnet' : u.t === 'snik' ? 'Super sneakers' : 'Jetpack'}`, PU[u.t][2]); }
            }
          }
        },
        pack: p => ({ x: Math.round(p.x * 100) / 100, y: Math.round(p.y * 100) / 100, z: Math.round(p.z * 10) / 10, s: Math.round(p.score), c: p.crashes, i: p.inv, f: (p.sl > 0 ? 1 : 0) | (p.jet > 0 ? 2 : 0) | (p.sh ? 4 : 0) }),
        unpack: s => { const f = num(s.f, 0) | 0; return { x: num(s.x, 1), y: num(s.y, 0), z: num(s.z, 0), score: num(s.s, 0), crashes: num(s.c, 0) | 0, inv: num(s.i, 0), sl: f & 1 ? 1 : 0, jet: f & 2 ? 1 : 0, sh: f & 4 ? 1 : 0 }; },
        draw(ctx, v, p, q, k, W, frame) {
          const w = v.w, h = v.h, hz = h * 0.3, laneW = w * 0.3, rs = clamp(h / 420, 0.55, 1.15);
          p._cam = (p._cam || 0) + (p.y * 0.55 - (p._cam || 0)) * 0.12; const cam = p._cam;
          const proj = (lane, d, yy) => { const s = 1 / (1 + Math.max(-0.9, d) * 0.09); return [w / 2 + (lane - 1) * laneW * s, hz + (h - hz) * s - (yy - cam) * h * 0.18 * s, s]; };
          // sky: neon dusk, striped sun, skyline
          const g = ctx.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, '#12042a'); g.addColorStop(1, '#ff2d8a'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, hz);
          const sg = ctx.createLinearGradient(0, hz - h * 0.18, 0, hz); sg.addColorStop(0, '#ffe066'); sg.addColorStop(1, '#ff4f9a'); ctx.fillStyle = sg;
          ctx.beginPath(); ctx.arc(w / 2, hz, h * 0.16, Math.PI, 0); ctx.fill();
          ctx.fillStyle = '#ff2d8a'; for (let i = 1; i < 6; i++) ctx.fillRect(w / 2 - h * 0.17, hz - i * h * 0.024, h * 0.34, i * 0.8);
          ctx.fillStyle = '#2a0b45';
          for (let i = 0; i < 16; i++) { const bw = 18 + (i * 37) % 22, bh = 14 + (i * 53) % 40, bx = ((i * 47 - p.z * 0.6) % (w + 60) + w + 60) % (w + 60) - 30; ctx.fillRect(bx, hz - bh, bw, bh); }
          ctx.fillStyle = '#14051f'; ctx.fillRect(0, hz, w, h - hz);
          // rails and sleepers
          ctx.lineWidth = 1.5;
          for (let l = 0; l < 3; l++) {
            ctx.strokeStyle = 'rgba(255,120,200,.22)';
            for (let m = 0; m < 28; m++) { const d = m * 2 - (p.z % 2); if (d < -0.8) continue; const [a1, y1] = proj(l - 0.32, d, 0), [a2] = proj(l + 0.32, d, 0); ctx.beginPath(); ctx.moveTo(a1, y1); ctx.lineTo(a2, y1); ctx.stroke(); }
            ctx.strokeStyle = 'rgba(200,210,255,.45)';
            for (const o of [-0.22, 0.22]) { const [x1, y1] = proj(l + o, -0.8, 0), [x2, y2] = proj(l + o, 60, 0); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
          }
          ctx.strokeStyle = 'rgba(255,45,149,.55)'; ctx.lineWidth = 2;
          for (const L of [-0.5, 2.5]) { const [x1, y1] = proj(L, -0.8, 0), [x2, y2] = proj(L, 60, 0); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
          const quad = (pts, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < 4; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); ctx.fill(); };
          const items = [];
          const TC = ['#5b2bff', '#00b3a4', '#ff6a3d'];
          for (const ob of W.obs) {
            const d0 = ob.z - p.z; if (d0 > 58) break;
            if (ob.t === 'train') {
              const d1 = ob.z + ob.len - p.z; if (d1 < -1) continue;
              const col = TC[(ob.z | 0) % 3], l = ob.l, a = Math.max(d0, -0.85), b = Math.min(d1, 60);
              if (ob.ramp && d0 > -0.85) items.push({ d: d0 - RAMP / 2, draw: () => {
                const r0 = Math.max(d0 - RAMP, -0.85), y0 = (r0 - d0 + RAMP) / RAMP * TOP;
                quad([proj(l - 0.42, r0, y0), proj(l + 0.42, r0, y0), proj(l + 0.42, d0, TOP), proj(l - 0.42, d0, TOP)], '#ffb000');
                ctx.strokeStyle = '#3a2400'; ctx.lineWidth = 2;
                for (let t = 1; t < 5; t++) { const dd = d0 - RAMP + t, yy = t / RAMP * TOP; if (dd < r0) continue; const [x1, y1] = proj(l - 0.3, dd, yy), [x2, y2] = proj(l + 0.3, dd, yy); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
              } });
              items.push({ d: d0, draw: () => {
                const nl = proj(l - 0.45, a, 0), nr = proj(l + 0.45, a, 0), ntl = proj(l - 0.45, a, TOP), ntr = proj(l + 0.45, a, TOP);
                const fl_ = proj(l - 0.45, b, 0), fr = proj(l + 0.45, b, 0), ftl = proj(l - 0.45, b, TOP), ftr = proj(l + 0.45, b, TOP);
                if (l === 0) quad([nr, ntr, ftr, fr], '#1d0b33');
                if (l === 2) quad([nl, ntl, ftl, fl_], '#1d0b33');
                quad([ntl, ntr, ftr, ftl], '#2f1650');
                ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ntl[0], ntl[1]); ctx.lineTo(ftl[0], ftl[1]); ctx.moveTo(ntr[0], ntr[1]); ctx.lineTo(ftr[0], ftr[1]); ctx.stroke();
                if (d0 > -0.85) { // front face
                  const fw = nr[0] - nl[0], fh = nl[1] - ntl[1];
                  ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 10; ctx.fillRect(nl[0], ntl[1], fw, fh); ctx.shadowBlur = 0;
                  ctx.fillStyle = '#0d0420'; ctx.fillRect(nl[0] + fw * 0.12, ntl[1] + fh * 0.12, fw * 0.76, fh * 0.3);
                  ctx.fillStyle = '#fff6b0'; ctx.beginPath(); ctx.arc(nl[0] + fw * 0.2, ntl[1] + fh * 0.75, fw * 0.07, 0, 7); ctx.arc(nl[0] + fw * 0.8, ntl[1] + fh * 0.75, fw * 0.07, 0, 7); ctx.fill();
                  ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(nl[0], ntl[1] + fh * 0.55, fw, Math.max(1, fh * 0.05));
                }
              } });
            } else {
              if (d0 < -1) continue;
              items.push({ d: d0, draw: () => {
                const lo = ob.t === 'low', mid = ob.t === 'mid', y0 = lo ? 0.25 : mid ? 0.55 : 1.25, y1 = lo ? 0.85 : mid ? 1.05 : 1.9;
                const pl = proj(ob.l - 0.42, d0, 0), pr = proj(ob.l + 0.42, d0, 0), tl = proj(ob.l - 0.42, d0, y1), tr = proj(ob.l + 0.42, d0, y1), bl = proj(ob.l - 0.42, d0, y0);
                const s = pl[2];
                ctx.fillStyle = '#ddd'; ctx.fillRect(pl[0] - 2 * s, tl[1], 4 * s, pl[1] - tl[1]); ctx.fillRect(pr[0] - 2 * s, tr[1], 4 * s, pr[1] - tr[1]);
                const bw = pr[0] - pl[0], bh = bl[1] - tl[1], n = 6;
                const hi = mid ? '#ff9f1c' : lo ? '#ff3b30' : '#ffd23f', dk = mid || lo ? '#fff' : '#111';
                for (let i = 0; i < n; i++) { ctx.fillStyle = i % 2 ? dk : hi; ctx.fillRect(pl[0] + bw * i / n, tl[1], bw / n + 0.5, bh); }
                ctx.shadowColor = hi; ctx.shadowBlur = 10; ctx.strokeStyle = hi; ctx.lineWidth = 1.5; ctx.strokeRect(pl[0], tl[1], bw, bh); ctx.shadowBlur = 0;
              } });
            }
          }
          if (W.mtr) for (const m of W.mtr) {
            if (m.done) continue;
            const d0 = m.z - p.z; if (d0 > 62) continue;
            const d1 = m.z + m.len - p.z; if (d1 < -1) continue;
            items.push({ d: Math.max(d0, -0.85), draw: () => {
              const l = m.l, a = Math.max(d0, -0.85), b = Math.min(d1, 60);
              const nl = proj(l - 0.45, a, 0), nr = proj(l + 0.45, a, 0), ntl = proj(l - 0.45, a, TOP), ntr = proj(l + 0.45, a, TOP);
              const fl_ = proj(l - 0.45, b, 0), fr = proj(l + 0.45, b, 0), ftl = proj(l - 0.45, b, TOP), ftr = proj(l + 0.45, b, TOP);
              quad([ntl, ntr, ftr, ftl], '#4a1016');
              ctx.strokeStyle = '#ff3b30'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ntl[0], ntl[1]); ctx.lineTo(ftl[0], ftl[1]); ctx.moveTo(ntr[0], ntr[1]); ctx.lineTo(ftr[0], ftr[1]); ctx.stroke();
              if (d0 > -0.85) { // front face with headlights
                const fw = nr[0] - nl[0], fh = nl[1] - ntl[1];
                ctx.fillStyle = '#c6222a'; ctx.shadowColor = '#ff3b30'; ctx.shadowBlur = 14; ctx.fillRect(nl[0], ntl[1], fw, fh); ctx.shadowBlur = 0;
                ctx.fillStyle = '#1a0508'; ctx.fillRect(nl[0] + fw * 0.12, ntl[1] + fh * 0.12, fw * 0.76, fh * 0.3);
                ctx.fillStyle = frame % 8 < 4 ? '#fff6b0' : '#ffe14d';
                ctx.beginPath(); ctx.arc(nl[0] + fw * 0.2, ntl[1] + fh * 0.75, fw * 0.08, 0, 7); ctx.arc(nl[0] + fw * 0.8, ntl[1] + fh * 0.75, fw * 0.08, 0, 7); ctx.fill();
              }
            } });
            if (d0 > 4 && d0 < 48) items.push({ d: 40, draw: () => { // warning at the horizon
              const [wx, wy, s] = proj(m.l, 40, 1.4);
              ctx.font = `bold ${Math.max(16, 30 * s)}px -apple-system`; ctx.textAlign = 'center';
              ctx.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(frame * 0.25));
              ctx.fillText('⚠️', wx, wy); ctx.globalAlpha = 1;
            } });
          }
          for (let i = 0; i < W.hearts.length; i++) {
            const hh = W.hearts[i], dd = hh.z - p.z; if (dd > 55) break; if (dd < -1 || p.got['h' + i]) continue;
            let l = hh.l, yy = hh.y; if (p.mag > 0 && dd < 7) { const t = 1 - dd / 7; l += (p.x - l) * t; yy += (p.y + 0.6 - yy) * t; }
            items.push({ d: hh.on !== undefined ? Math.min(dd, hh.on - p.z - 0.01) : dd, draw: () => { const [x, y, s] = proj(l, dd, yy); ctx.font = `${Math.max(8, 28 * s)}px serif`; ctx.textAlign = 'center'; ctx.fillText('💖', x, y); } });
          }
          if (p.jet > 0) for (let i = 0; i < W.sky.length; i++) { const sh = W.sky[i], dd = sh.z - p.z; if (dd > 45) break; if (dd < -1 || p.got['s' + i]) continue; items.push({ d: dd - 100, draw: () => { const [x, y, s] = proj(sh.l, dd, 4.2); ctx.font = `${Math.max(8, 26 * s)}px serif`; ctx.textAlign = 'center'; ctx.fillText('💖', x, y); } }); }
          for (let i = 0; i < W.pw.length; i++) {
            const u = W.pw[i], dd = u.z - p.z; if (dd > 55) break; if (dd < -1 || p.got['p' + i]) continue;
            items.push({ d: dd, draw: () => { const [x, y, s] = proj(u.l, dd, 0.8 + Math.sin(frame * 0.1 + i) * 0.15), [ic, , col] = PU[u.t], r = Math.max(5, 17 * s);
              ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.shadowColor = col; ctx.shadowBlur = 16; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
              ctx.strokeStyle = col; ctx.lineWidth = 2.5 * s + 0.5; ctx.stroke();
              ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.max(7, 18 * s)}px -apple-system`; ctx.textAlign = 'center'; ctx.fillText(ic, x, y + 6 * s); } });
          }
          if (q && Math.abs(q.z - p.z) < 50) items.push({ d: q.z - p.z, draw: () => { const [x, y, s] = proj(q.x, q.z - p.z, q.y); ctx.globalAlpha = 0.45; runner(ctx, x, y, s * rs * 1.05, k === 'h' ? '#ffd23f' : '#ff2d55', q, frame); ctx.globalAlpha = 1; } });
          items.sort((a, b) => b.d - a.d).forEach(it => it.draw());
          const [px, py] = proj(p.x, 0.5, p.y);
          if (p.y > p.fl + 0.05 || p.jet > 0) { const [sx, sy] = proj(p.x, 0.5, p.fl); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(sx, sy, 16 * rs, 5 * rs, 0, 0, 7); ctx.fill(); }
          if (!(p.inv > 0 && Math.floor(p.inv / 6) % 2)) runner(ctx, px, py, rs, k === 'h' ? '#ff2d55' : '#ffd23f', p, frame);
          drawPops(ctx, p, w / 2, py - 75 * rs);
          // HUD: hearts, combo, power-ups
          ctx.textAlign = 'left'; ctx.font = 'bold 13px -apple-system'; ctx.fillStyle = '#fff';
          ctx.fillText(`💖 ${p.hearts}${p.m > 1 ? `  ×${p.m} combo` : ''}`, 8, X.solo ? 36 : 20);
          const bl = []; for (const t of ['jet', 'mag', 'x2', 'snik']) if (p[t] > 0) bl.push([PU[t][0], p[t], PU[t][1], PU[t][2]]); if (p.sh) bl.push(['🛸', 0, 0, '#3ec8ff']);
          badges(ctx, w, bl);
        },
      });
      function runner(ctx, x, y, s, col, st, frame) {
        ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
        ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.shadowColor = col; ctx.shadowBlur = 12;
        const air = st.y > (st.fl || 0) + 0.05;
        if (st.sl > 0 && !st.jet) { // low roll
          ctx.beginPath(); ctx.ellipse(0, -12, 16, 11, 0, 0, 7); ctx.fill();
          ctx.beginPath(); ctx.arc(0, -26, 8, 0, 7); ctx.fill();
          ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -12, 7, frame * 0.4, frame * 0.4 + 4); ctx.stroke();
        } else {
          const ph = air || st.jet ? 0.5 : Math.sin(frame * 0.4) * 0.8;
          ctx.lineWidth = 6; ctx.beginPath();
          ctx.moveTo(-3, -22); ctx.lineTo(-3 + Math.sin(ph) * 8, air ? -8 : 0);
          ctx.moveTo(3, -22); ctx.lineTo(3 - Math.sin(ph) * 8, air ? -6 : 0);
          ctx.moveTo(-6, -40); ctx.lineTo(-14, -30 - Math.sin(ph) * 6);
          ctx.moveTo(6, -40); ctx.lineTo(14, -30 + Math.sin(ph) * 6); ctx.stroke();
          ctx.fillRect(-8, -44, 16, 24);
          ctx.beginPath(); ctx.arc(0, -53, 9, 0, 7); ctx.fill();
          ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.font = '9px serif'; ctx.textAlign = 'center'; ctx.fillText('♥', 0, -29);
          if (st.jet > 0) {
            ctx.fillStyle = '#cfd3e0'; ctx.fillRect(-10, -46, 8, 18); ctx.fillRect(2, -46, 8, 18);
            ctx.fillStyle = frame % 4 < 2 ? '#ffd23f' : '#ff7a00';
            for (const fx of [-6, 6]) { ctx.beginPath(); ctx.moveTo(fx - 4, -28); ctx.lineTo(fx + 4, -28); ctx.lineTo(fx, -12 - (frame % 3) * 3); ctx.fill(); }
          }
        }
        if (st.sh && !(st.sl > 0 && !st.jet)) { // hoverboard under the feet
          ctx.shadowBlur = 0;
          ctx.fillStyle = 'rgba(62,200,255,.9)'; ctx.beginPath(); ctx.ellipse(0, -4, 22, 6, 0, 0, 7); ctx.fill();
          ctx.fillStyle = 'rgba(62,200,255,.3)'; ctx.beginPath(); ctx.ellipse(-6 - (frame % 4), 3, 20, 6, 0, 0, 7); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.font = '9px serif'; ctx.textAlign = 'center'; ctx.fillText('♥', 0, -1);
        }
        ctx.restore();
      }
    },
    mark: () => '🏃',
  };

  // ======================= HILL RUSH (hill-climb racer) =======================
  const BIOMES = [
    { n: '🌿 Grass hills', sky: ['#123a6b', '#ffb08a'], gr: '#1d6b35', ed: '#8dff7a', mt: '#2b5266' },
    { n: '🏜️ Desert dunes', sky: ['#5a2a10', '#ffcf6b'], gr: '#c4853a', ed: '#ffe7a3', mt: '#9a5a30' },
    { n: '❄️ Arctic ice', sky: ['#0a1d33', '#cfe9ff'], gr: '#a8cfe0', ed: '#ffffff', mt: '#5b7d99' },
    { n: '🌙 Moon: low gravity!', sky: ['#03010c', '#2b1458'], gr: '#55536a', ed: '#e2e0ff', mt: '#24223a' },
  ];
  const rgb = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
  BIOMES.forEach(b => { b.c = { sky0: rgb(b.sky[0]), sky1: rgb(b.sky[1]), gr: rgb(b.gr), ed: rgb(b.ed), mt: rgb(b.mt) }; });
  const mixC = (key, wt) => { let r = 0, g = 0, b = 0; for (let i = 0; i < 4; i++) { const c = BIOMES[i].c[key]; r += c[0] * wt[i]; g += c[1] * wt[i]; b += c[2] * wt[i]; } return `rgb(${r | 0},${g | 0},${b | 0})`; };
  const BL = 250, TR = 24, WB = 1.05, WR = 0.55;
  const hillRush = {
    name: 'Hill Rush', emoji: '🏎️', desc: 'Grass, dunes, ❄️ ice and moon hills. Fuel burns all race — grab ⛽ cans and land your flips. Challenge starts on the moon.', rt: true,
    init(g) { g.seed = H().rnd(1e9); },
    mount(el, X) {
      const G = 0.012, { nm, other } = H();
      const challenge = X.g.format === 'challenge';
      return race(el, X, {
        dur: raceDuration(X.g.format), aspect: 0.95, soloAspect: 1.5, crashCost: 25, scoreStep: 45,
        help: 'Hold right = GAS, left = BRAKE, middle = NITRO (2 per race). ⛽ burns all race — grab cans or you reset to the last checkpoint. In the air, gas/brake tilt the car: land a full flip for +50. Ice is slippery. Don’t land on your roof!',
        soloHelp: 'Each half has its own pedals: left = BRAKE, middle = NITRO, right = GAS. 🟡 top, 🔴 bottom.',
        world(rand) {
          const amps = [], N = 6;
          for (let i = 0; i < N; i++) amps.push([rand() * 6.28, 0.6 + rand() * 1.4, 18 + rand() * 60]);
          const d1 = rand() * 6.28, m1 = rand() * 6.28, m2 = rand() * 6.28, i1 = rand() * 6.28, i2 = rand() * 6.28;
          const wts = x => { const w = [0, 0, 0, 0]; x = Math.max(0, x); const seg = Math.floor(x / BL), f = x - seg * BL, biome = seg + (challenge ? 3 : 0); let e = f > BL - TR ? (f - BL + TR) / TR : 0; e = e * e * (3 - 2 * e); w[biome % 4] += 1 - e; w[(biome + 1) % 4] += e; return w; };
          const osc = x => { let y = 0; const grow = Math.min(1, x / 400) * 0.8 + 0.2; for (const [ph, a, l] of amps) y += Math.sin(x / l + ph) * a * grow * (l / 30); return y; };
          const dune = x => { const s = 1 - Math.abs(Math.sin(x / 11 + d1)); return 2.4 * s * s - 0.8; };
          const ice = x => 1.1 * Math.sin(x / 9 + i1) + 0.8 * Math.pow(1 - Math.abs(Math.sin(x / 3.1 + i2)), 2);
          const moon = x => 1.6 * Math.sin(x / 19 + m1) + 1.7 * Math.pow(1 - Math.abs(Math.sin(x / 8 + m2)), 3);
          const h = x => { const [a, b, c, d] = wts(x); return osc(x) * (a + 0.55 * b + 0.5 * c + 0.45 * d) + b * dune(x) + c * ice(x) + d * moon(x) + Math.min(x, 1200) * 0.01; };
          const gm = x => 1 - 0.55 * wts(x)[3];
          const cans = []; for (let x = 120; x < 5000; x += (challenge ? 140 : 105) + rand() * 55) cans.push(x);
          const coins = []; for (let x = 40; x < 5000; x += 30 + rand() * 35) { const n = 5 + Math.floor(rand() * 4); for (let i = 0; i < n; i++) coins.push(x + i * 1.3); }
          return { h, gm, wts, cans, coins };
        },
        player: () => ({ x: 4, y: 0, vx: 0, vy: 0, a: 0, va: 0, v: 0, ground: true, gas: 0, brake: 0, score: 0, crashes: 0, inv: 0, fuel: challenge ? 65 : 100, check: 4, cp: 150, got: {}, dist: 0, bonus: 0, coins: 0, nit: 2, nb: 0, nx: [], rot: 0, air: 0, ba: 0, bav: 0, bo: 0, bov: 0, py: 0, pdy: 0, bi: 0 }),
        input(p, kind, e) {
          const mid = e.x > e.w * 0.36 && e.x < e.w * 0.64;
          if (kind === 'down') {
            if (mid && e.y > e.h - 64) { p.nx.push(e.x); if (p.nit > 0 && p.nb <= 0) { p.nit--; p.nb = 100; pop(p, '🚀 NITRO!', '#3ec8ff'); } return; }
            if (e.x > e.w / 2) p.gas = 1; else p.brake = 1;
          }
          if (kind === 'up') {
            const j = p.nx.indexOf(e.x); if (j >= 0) { p.nx.splice(j, 1); return; } // release of a nitro tap
            if (e.x > e.w / 2) p.gas = 0; else p.brake = 0;
          }
        },
        step(p, k, W, frame, api) {
          const g = G * W.gm(p.x);
          const iceW = 1 - 0.5 * W.wts(p.x)[2]; // 1 on ice, 0 elsewhere
          const th = (p.fuel > 0 ? p.gas : 0) - p.brake;
          p.fuel = Math.max(0, p.fuel - 0.011 - (p.gas && p.fuel > 0 ? 0.05 : 0)); // fuel burns over time, faster on the throttle
          if (p.fuel < 25 && !p.w25) { p.w25 = 1; pop(p, '⛽ Fuel low!', '#ff9f1c'); }
          if (p.fuel < 10 && !p.w10) { p.w10 = 1; pop(p, '⛽ Almost empty!', '#ff3b30'); }
          if (p.nb > 0) p.nb--;
          tickPops(p);
          const reset = () => { api.crash(k); p.x = p.check; p.y = (W.h(p.x - WB) + W.h(p.x + WB)) / 2; p.v = 0; p.a = 0; p.ba = 0; p.bav = 0; p.va = 0; p.rot = 0; p.ground = true; p.nb = 0; };
          if (p.fuel <= 0 && p.ground && Math.abs(p.v) < 0.012) { // HCR-style: out of fuel = coast to a stop, then back to the checkpoint
            p.stall = (p.stall || 0) + 1;
            if (p.stall > 110) { reset(); p.fuel = 45; p.stall = 0; pop(p, '⛽ Out of fuel — checkpoint + ½ tank', '#ff3b30'); }
          } else if (p.fuel > 0) p.stall = 0;
          if (p.ground) {
            const slope = Math.atan2(W.h(p.x + WB) - W.h(p.x - WB), 2 * WB);
            p.v += th * 0.0042 * (1 - 0.35 * iceW) - Math.sin(slope) * g * 0.55 + (p.nb > 0 ? 0.009 : 0); p.v *= 0.992 + iceW * 0.006; p.v = clamp(p.v, -0.25, p.nb > 0 ? 0.85 : 0.6);
            p.a += (slope - p.a) * 0.35;
            const nx = p.x + p.v * Math.cos(slope), ny = (W.h(nx - WB) + W.h(nx + WB)) / 2;
            const balY = p.y + p.v * Math.sin(slope) - g;
            if (balY > ny + 0.05 && p.v > 0.15) { p.ground = false; p.vx = p.v * Math.cos(slope); p.vy = p.v * Math.sin(slope); p.x = nx; p.y = balY; p.air = 0; p.rot = 0; }
            else { p.x = nx; p.y = ny; }
            // suspension: vertical acceleration of the chassis compresses / extends the springs
            const dy = p.y - p.py; p.bov -= (dy - p.pdy) * 0.9; p.pdy = dy;
          } else {
            p.air++;
            p.vy -= g;
            if (p.nb > 0) { p.vx += 0.007 * Math.cos(p.a); p.vy += 0.007 * Math.sin(p.a); }
            p.x += p.vx; p.y += p.vy;
            p.va += th * 0.005; p.va *= 0.97; p.a += p.va; p.rot += p.va;
            const ca = Math.cos(p.a), sa = Math.sin(p.a);
            // head bonk: driver's head or roof touches the ground = crash
            const hx = p.x - sa * 2.55, hy = p.y + ca * 2.55, rx2 = p.x + ca * 0.6 - sa * 2.0, ry2 = p.y + sa * 0.6 + ca * 2.0;
            if ((hy <= W.h(hx) || ry2 <= W.h(rx2)) && p.inv <= 0) { reset(); return; }
            const rx = p.x - WB * ca, ry = p.y - WB * sa, fx = p.x + WB * ca, fy = p.y + WB * sa;
            if (ry <= W.h(rx) || fy <= W.h(fx) || p.y <= W.h(p.x)) {
              const sl = Math.atan2(W.h(p.x + WB) - W.h(p.x - WB), 2 * WB);
              const diff = ((p.a - sl) % 6.283 + 9.42) % 6.283 - 3.14;
              p.ground = true; p.va = 0; p.y = (W.h(p.x - WB) + W.h(p.x + WB)) / 2; p.py = p.y; p.pdy = 0;
              if (Math.abs(diff) > 1.25 && p.inv <= 0) { reset(); return; }
              const imp = -p.vx * Math.sin(sl) + p.vy * Math.cos(sl);
              p.v = p.vx * Math.cos(sl) + p.vy * Math.sin(sl); p.a = sl; p.ba = sl + diff;
              p.bov += Math.min(0, imp) * 1.6;
              const flips = Math.floor((Math.abs(p.rot) + 0.6) / 6.283);
              if (flips > 0) {
                p.bonus += 50 * flips;
                const kind = flips > 1 ? `${flips}× flip` : p.rot > 0 ? 'back flip' : 'front flip';
                pop(p, `🔄 ${kind} +${50 * flips}`, '#ffd23f');
                X.event(H().S.lvl >= 2 ? `🔄 ${nm(k)} flipped! ${H().moment(other(k), 10)}` : `🔄 ${nm(k)} landed a ${kind}! +${50 * flips}`);
              }
              if (p.air > 50) { const b = Math.round(p.air / 30) * 5; p.bonus += b; pop(p, `✈️ Air ${(p.air / 60).toFixed(1)}s +${b}`, '#8de9ff'); }
              p.rot = 0;
            }
          }
          p.py = p.y;
          p.bav += (p.a - p.ba) * 0.3; p.bav *= 0.7; p.ba += p.bav;
          p.bov -= p.bo * 0.22; p.bov *= 0.8; p.bo = clamp(p.bo + p.bov, -0.4, 0.3);
          for (const cx of W.cans) { if (cx > p.x + 2) break; if (!p.got[cx] && Math.abs(cx - p.x) < 1.2) { p.got[cx] = 1; p.fuel = 100; p.w25 = 0; p.w10 = 0; pop(p, '⛽ Refuelled', '#3ddc84'); } }
          for (let i = 0; i < W.coins.length; i++) { const cx = W.coins[i]; if (cx > p.x + 2) break; if (cx < p.x - 2 || p.got['c' + i]) continue; if (Math.abs(cx - p.x) < 1 && Math.abs(W.h(cx) + 1.4 - (p.y + 1)) < 1.8) { p.got['c' + i] = 1; p.coins++; p.bonus += 5; } }
          if (p.x > p.cp) { api.reward(k, `🏁 ${nm(k)} reached the ${p.cp} m checkpoint!`); pop(p, `🏁 ${p.cp} m`, '#fff'); p.check = Math.max(p.check, p.cp); p.cp += 150; }
          const bi = (Math.floor(Math.max(0, p.x) / BL) + (challenge ? 3 : 0)) % 4; if (bi !== p.bi) { p.bi = bi; pop(p, BIOMES[bi].n, BIOMES[bi].ed); }
          if (p.ground) p.check = Math.max(p.check, p.x - 3);
          p.dist = Math.max(p.dist, p.x - 4);
          p.score = Math.max(0, p.dist + p.bonus - p.crashes * 25);
        },
        pack: p => ({ x: Math.round(p.x * 100) / 100, y: Math.round(p.y * 100) / 100, a: Math.round(p.a * 100) / 100, s: Math.round(p.score), c: p.crashes, f: (p.nb > 0 ? 1 : 0) | (p.ground ? 2 : 0) }),
        unpack: s => { const f = num(s.f, 0) | 0; return { x: num(s.x, 0), y: num(s.y, 0), a: num(s.a, 0), score: num(s.s, 0), crashes: num(s.c, 0) | 0, nb: f & 1 ? 1 : 0, ground: !!(f & 2) }; },
        draw(ctx, v, p, q, k, W, frame) {
          const w = v.w, h = v.h, S = Math.min(w, h * 1.3) / 22;
          const cx = p.x - 6;
          const sx = x => (x - cx) * S, sy = y => h * 0.6 - (y - p.y) * S;
          const wt = W.wts(p.x);
          const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, mixC('sky0', wt)); g.addColorStop(1, mixC('sky1', wt)); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
          if (wt[3] > 0.05) { ctx.fillStyle = `rgba(255,255,255,${wt[3] * 0.8})`; for (let i = 0; i < 40; i++) { const xx = ((i * 97 - p.x * S * 0.05) % w + w) % w, yy = (i * 61) % (h * 0.5); ctx.fillRect(xx, yy, 1.5, 1.5); } ctx.beginPath(); ctx.fillStyle = `rgba(120,170,255,${wt[3]})`; ctx.arc(w * 0.8, h * 0.15, S * 1.6, 0, 7); ctx.fill(); }
          else { ctx.fillStyle = 'rgba(255,240,200,.7)'; ctx.beginPath(); ctx.arc(w * 0.8, h * 0.16, S * 1.4, 0, 7); ctx.fill(); }
          if (wt[2] > 0.04) { // snowfall on the ice biome
            ctx.fillStyle = `rgba(255,255,255,${wt[2] * 0.75})`;
            for (let i = 0; i < 26; i++) { const xx = ((i * 83 + Math.sin(frame * 0.02 + i) * 18 - p.x * S * 0.08) % w + w) % w, yy = ((i * 47 + frame * (0.8 + (i % 3) * 0.4)) % (h * 0.8)); ctx.fillRect(xx, yy, 2, 2); }
          }
          ctx.fillStyle = mixC('mt', wt);
          for (let i = 0; i < 7; i++) { const mx = ((i * 120 - p.x * S * 0.2) % (w + 140) + w + 140) % (w + 140) - 70, mh = h * (0.4 + (i * 37 % 20) / 100); ctx.beginPath(); ctx.moveTo(mx - 80, h); ctx.lineTo(mx, mh); ctx.lineTo(mx + 80, h); ctx.fill(); }
          // ground, coloured by biome along x
          const gg = ctx.createLinearGradient(0, 0, w, 0), eg = ctx.createLinearGradient(0, 0, w, 0);
          for (let px = 0; px <= w; px += Math.max(8, w / 12)) { const ww = W.wts(cx + px / S); gg.addColorStop(px / w, mixC('gr', ww)); eg.addColorStop(px / w, mixC('ed', ww)); }
          const pts = []; for (let px = 0; px <= w + 4; px += 4) pts.push([px, sy(W.h(cx + px / S))]);
          ctx.fillStyle = gg; ctx.beginPath(); ctx.moveTo(0, h); pts.forEach(([a, b]) => ctx.lineTo(a, b)); ctx.lineTo(w + 4, h); ctx.closePath(); ctx.fill();
          ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.moveTo(0, h); pts.forEach(([a, b]) => ctx.lineTo(a, b + S * 0.9)); ctx.lineTo(w + 4, h); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = eg; ctx.lineWidth = 4; ctx.beginPath(); pts.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.stroke();
          const x1 = cx + w / S + 2;
          // checkpoints every 150 m
          for (let m = Math.max(150, Math.ceil(cx / 150) * 150); m < x1; m += 150) {
            const bx = sx(m), by = sy(W.h(m)); ctx.fillStyle = '#eee'; ctx.fillRect(bx - 1, by - S * 4, 3, S * 4);
            for (let r = 0; r < 2; r++) for (let c2 = 0; c2 < 4; c2++) { ctx.fillStyle = (r + c2) % 2 ? '#111' : '#fff'; ctx.fillRect(bx + 2 + c2 * S * 0.35, by - S * 4 + r * S * 0.35, S * 0.35, S * 0.35); }
            ctx.fillStyle = '#fff'; ctx.font = `bold ${S * 0.8}px -apple-system`; ctx.textAlign = 'center'; ctx.fillText(m + ' m', bx + S * 0.7, by - S * 4.3);
          }
          ctx.font = `${S * 1.4}px serif`; ctx.textAlign = 'center';
          for (const fx of W.cans) { if (fx < cx - 2) continue; if (fx > x1) break; if (!p.got[fx]) ctx.fillText('⛽', sx(fx), sy(W.h(fx)) - S * 0.3); }
          for (let i = 0; i < W.coins.length; i++) {
            const fx = W.coins[i]; if (fx < cx - 2) continue; if (fx > x1) break; if (p.got['c' + i]) continue;
            const x = sx(fx), y = sy(W.h(fx) + 1.4), sq = Math.abs(Math.cos(frame * 0.08 + i));
            ctx.fillStyle = '#ffcc00'; ctx.strokeStyle = '#a86b00'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(x, y, S * 0.38 * (0.3 + 0.7 * sq), S * 0.38, 0, 0, 7); ctx.fill(); ctx.stroke();
            if (sq > 0.5) { ctx.fillStyle = '#a86b00'; ctx.font = `bold ${S * 0.45}px serif`; ctx.fillText('♥', x, y + S * 0.16); }
          }
          if (q) { ctx.globalAlpha = 0.4; car(ctx, W, sx, sy, S, { x: q.x, y: q.y, a: q.a, ba: q.a, bo: 0, ground: q.ground, nb: q.nb }, k === 'h' ? '#ffd23f' : '#ff2d55', frame); ctx.globalAlpha = 1; }
          if (!(p.inv > 0 && Math.floor(p.inv / 6) % 2)) car(ctx, W, sx, sy, S, p, k === 'h' ? '#ff2d55' : '#ffd23f', frame);
          drawPops(ctx, p, sx(p.x), sy(p.y) - S * 3.5);
          // HUD: distance, speed, coins, fuel
          ctx.textAlign = 'left'; ctx.font = 'bold 13px -apple-system'; ctx.fillStyle = '#fff';
          ctx.fillText(`${Math.round(p.dist)} m · ${Math.round(Math.abs(p.v) * 230)} km/h · 🪙 ${p.coins}`, 8, X.solo ? 36 : 20);
          ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(8, h - 70, 80, 8);
          if (p.fuel < 25) ctx.globalAlpha = 0.55 + 0.45 * Math.abs(Math.sin(frame * 0.25));
          ctx.fillStyle = p.fuel > 25 ? '#3ddc84' : '#ff3b30'; ctx.fillRect(8, h - 70, 80 * Math.max(0, p.fuel) / 100, 8);
          ctx.globalAlpha = 1;
          ctx.fillStyle = '#fff'; ctx.font = '10px -apple-system'; ctx.fillText('⛽ fuel', 92, h - 62);
          const bl = []; if (p.nb > 0) bl.push(['🚀', p.nb, 100, '#3ec8ff']); badges(ctx, w, bl);
          // pedals: BRAKE | NITRO | GAS
          const by = h - 56, m0 = w * 0.36, m1 = w * 0.64;
          ctx.fillStyle = p.brake ? 'rgba(255,59,48,.4)' : 'rgba(255,255,255,.1)'; ctx.fillRect(0, by, m0 - 4, 48);
          ctx.fillStyle = p.gas ? 'rgba(61,220,132,.4)' : 'rgba(255,255,255,.1)'; ctx.fillRect(m1 + 4, by, w - m1 - 4, 48);
          ctx.fillStyle = p.nb > 0 ? 'rgba(62,200,255,.55)' : p.nit > 0 ? 'rgba(62,200,255,.22)' : 'rgba(255,255,255,.05)'; ctx.fillRect(m0 + 2, by, m1 - m0 - 4, 48);
          ctx.fillStyle = '#fff'; ctx.font = 'bold 13px -apple-system'; ctx.textAlign = 'center';
          ctx.fillText('BRAKE', m0 / 2, by + 29); ctx.fillText('GAS', (m1 + w) / 2, by + 29);
          ctx.font = 'bold 11px -apple-system'; ctx.fillText('NITRO', w / 2, by + 21); ctx.fillText(p.nit > 0 ? '🚀'.repeat(p.nit) : '—', w / 2, by + 38);
        },
      });
      // car with two sprung wheels: wheels follow the terrain, body tilts and bobs on the springs
      function car(ctx, W, sx, sy, S, st, col, frame) {
        const ca = Math.cos(st.a), sa = Math.sin(st.a), wh = [];
        for (const sgn of [-1, 1]) {
          if (st.ground) { const wx = st.x + sgn * WB; wh.push([wx, W.h(wx) + WR]); }
          else wh.push([st.x + sgn * WB * ca - sa * WR, st.y + sgn * WB * sa + ca * WR]);
        }
        const bc = Math.cos(st.ba), bs = Math.sin(st.ba), lift = WR + 0.5 + (st.bo || 0);
        const toW = (lx, ly) => [st.x + lx * bc - ly * bs, st.y + lx * bs + ly * bc];
        // springs
        ctx.strokeStyle = '#ccc'; ctx.lineWidth = Math.max(1.5, S * 0.12);
        wh.forEach(([wx, wy], i) => { const [mx, my] = toW((i ? 1 : -1) * WB * 0.9, lift + 0.1); ctx.beginPath(); ctx.moveTo(sx(mx), sy(my)); ctx.lineTo(sx(wx), sy(wy)); ctx.stroke(); });
        // wheels
        wh.forEach(([wx, wy]) => {
          const x = sx(wx), y = sy(wy), spin = -wx / WR;
          ctx.fillStyle = '#151515'; ctx.beginPath(); ctx.arc(x, y, S * WR, 0, 7); ctx.fill();
          ctx.fillStyle = '#9aa'; ctx.beginPath(); ctx.arc(x, y, S * WR * 0.45, 0, 7); ctx.fill();
          ctx.strokeStyle = '#333'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(spin) * S * WR * 0.45, y + Math.sin(spin) * S * WR * 0.45); ctx.stroke();
        });
        // body
        const [bx, by] = toW(0, lift);
        ctx.save(); ctx.translate(sx(bx), sy(by)); ctx.rotate(-st.ba);
        if (st.nb > 0) { ctx.fillStyle = frame % 4 < 2 ? '#7fe3ff' : '#2f7bff'; ctx.beginPath(); ctx.moveTo(-S * 1.6, -S * 0.15); ctx.lineTo(-S * (2.6 + (frame % 3) * 0.3), S * 0.1); ctx.lineTo(-S * 1.6, S * 0.35); ctx.fill(); }
        ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.moveTo(-S * 1.7, S * 0.35); ctx.lineTo(S * 1.75, S * 0.35); ctx.lineTo(S * 1.85, -S * 0.15); ctx.lineTo(S * 0.9, -S * 0.45); ctx.lineTo(-S * 1.7, -S * 0.5); ctx.closePath(); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#222'; ctx.lineWidth = Math.max(2, S * 0.14); ctx.beginPath(); ctx.moveTo(-S * 0.9, -S * 0.45); ctx.lineTo(-S * 0.6, -S * 1.55); ctx.lineTo(S * 0.55, -S * 1.55); ctx.lineTo(S * 0.85, -S * 0.45); ctx.stroke();
        ctx.fillStyle = 'rgba(160,220,255,.35)'; ctx.beginPath(); ctx.moveTo(S * 0.55, -S * 1.5); ctx.lineTo(S * 0.85, -S * 0.5); ctx.lineTo(S * 0.3, -S * 0.5); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffd6e0'; ctx.beginPath(); ctx.arc(-S * 0.05, -S * 1.0 - (st.bo || 0) * S * 1.1, S * 0.32, 0, 7); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = `${S * 0.45}px serif`; ctx.textAlign = 'center'; ctx.fillText('♥', -S * 1.15, S * 0.12);
        ctx.fillStyle = '#fff6b0'; ctx.fillRect(S * 1.6, -S * 0.1, S * 0.2, S * 0.18);
        ctx.restore();
      }
    },
    mark: () => '🏎️',
  };


  window.HM_GAMES3 = { lane: laneRush, hill: hillRush };
})();
