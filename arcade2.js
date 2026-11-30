// Hot Moves v3, part 5: the arcade wave — Hop Rush, Sky Hop, Hoops Showdown, Fruit Frenzy.
// All four are real-time race-model games on the shared harness below (pattern from games3.js race()):
// each phone simulates its own player on the same seeded course, the partner is a ghost fed by compact
// pack/unpack packets every ~4 frames, timing runs off the wall clock with pause shifting, the host
// streams the countdown, the deadline is checked with an rdone/rdone handshake, and one-phone mode
// splits the canvas into two viewports. All spicy lines go through H().moment / H().trig only.
(function () {
  const H = () => window.HM;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mulberry = seed => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const num = (v, d) => (v !== null && v !== '' && Number.isFinite(+v) ? +v : d);
  const raceDuration = f => f === 'quick' ? 30 : f === 'challenge' ? 80 : 60;
  // distance from point (px,py) to segment (ax,ay)-(bx,by) — fruit slicing
  function segDist(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    const t = l2 ? clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1) : 0;
    return Math.hypot(px - ax - t * dx, py - ay - t * dy);
  }
  // rounded rect path via arcTo (no roundRect dependency — matches games3.js rr())
  function rrect(ctx, x, y, w2, h2, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.arcTo(x + w2, y, x + w2, y + h2, r); ctx.arcTo(x + w2, y + h2, x, y + h2, r);
    ctx.arcTo(x, y + h2, x, y, r); ctx.arcTo(x, y, x + w2, y, r); ctx.closePath();
  }

  // ---------------- shared race harness (compact re-implementation of games3.js race()) ----------------
  // o = { dur, aspect, soloAspect, crashCost, help, soloHelp, world(rand, w, vh), player(), input(p,kind,e),
  //       step(p,k,W,frame,api), pack(p), unpack(s), draw(ctx,v,p,q,k,W,frame) }
  // input kinds: 'down' {x,y,w,h}  'move' {x,y,px,py,w,h}  'up' {dx,dy,x,y,w,h,cancel}
  function race(el, X, o) {
    const { esc, nm, other, trig, moment } = H();
    el.innerHTML = `<div class="rthud" id="rhud"></div><div class="rtbox" id="rbox"></div><p class="muted small">${esc(X.solo ? o.soloHelp : o.help)}</p>`;
    const hud = el.querySelector('#rhud'), box = el.querySelector('#rbox');
    const c = document.createElement('canvas'); c.className = 'rtc'; c.style.touchAction = 'none'; box.appendChild(c);
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const aspect = X.solo ? o.soloAspect : o.aspect;
    let W = Math.min(el.clientWidth || 340, 480), Hh = W * aspect; const lim = Math.max(180, window.innerHeight - 230); if (Hh > lim) { Hh = lim; W = Hh / aspect; }
    c.style.width = W + 'px'; c.style.height = Hh + 'px'; c.width = W * dpr; c.height = Hh * dpr;
    const ctx = c.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const vh = X.solo ? Hh / 2 : Hh; // one viewport's playfield height
    const world = o.world(mulberry(X.g.seed), W, vh);
    const P = { h: o.player(), g: o.player() };
    const mine = X.solo ? ['h', 'g'] : [X.me];
    const vps = X.solo ? { g: { x: 0, y: 0, w: W, h: Hh / 2 }, h: { x: 0, y: Hh / 2, w: W, h: Hh / 2 } } : { [X.me]: { x: 0, y: 0, w: W, h: Hh } };
    let hudText = '';
    let frame = 0, cd = 180, over = false, startAt = 0, pz = 0, sentDone = false;
    const now = () => Date.now(), elapsed = () => (startAt ? (pz || now()) - startAt : 0);
    // pausing shifts the wall-clock start so paused time doesn't count
    const tickPause = () => { if (X.paused()) { if (!pz) pz = now(); } else if (pz) { if (startAt) startAt += now() - pz; pz = 0; } };
    const align = e => { cd = 0; const s = now() - e; if (!startAt || Math.abs(s - startAt) > 300) { startAt = s; frame = Math.max(frame, Math.round(e / 16.67)); } };
    function checkEnd() {
      if (over || !startAt || elapsed() < o.dur * 1000) return;
      if (X.isHost || X.solo) end();
      else if (!sentDone) { sentDone = true; X.send({ t: 'rp', k: X.me, s: o.pack(P[X.me]) }); X.send({ t: 'rdone' }); }
    }
    const api = {
      crash(k) {
        const p = P[k]; p.crashes++; p.inv = 120; p.score = Math.max(0, p.score - o.crashCost);
        X.event(`💥 ${nm(k)} crashed! ${trig('bust', k)}`);
      },
      reward(k, text) { X.event(`${text} ${moment(other(k), 10)}`); },
      score(k) { return P[k].score; },
    };
    // input routing (pointer paths tracked between down and up for slicing / aiming)
    const ptr = new Map();
    const vpAt = yy => (X.solo ? (yy < Hh / 2 ? 'g' : 'h') : X.me);
    c.addEventListener('pointerdown', e => {
      const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, k = vpAt(y);
      c.setPointerCapture(e.pointerId); ptr.set(e.pointerId, { k, x, y });
      if (!over && cd <= 0 && !X.paused()) o.input(P[k], 'down', { x: x - vps[k].x, y: y - vps[k].y, w: vps[k].w, h: vps[k].h }, api, k);
    });
    c.addEventListener('pointermove', e => {
      const s = ptr.get(e.pointerId); if (!s || over || cd > 0 || X.paused()) return;
      const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      o.input(P[s.k], 'move', { x: x - vps[s.k].x, y: y - vps[s.k].y, px: s.x - vps[s.k].x, py: s.y - vps[s.k].y, w: vps[s.k].w, h: vps[s.k].h }, api, s.k);
      s.x = x; s.y = y;
    });
    c.addEventListener('pointerup', e => {
      const s = ptr.get(e.pointerId); ptr.delete(e.pointerId); if (!s) return;
      const r = c.getBoundingClientRect(), dx = e.clientX - r.left - s.x, dy = e.clientY - r.top - s.y;
      if (!over && cd <= 0) o.input(P[s.k], 'up', { dx, dy, x: s.x - vps[s.k].x, y: s.y - vps[s.k].y, w: vps[s.k].w, h: vps[s.k].h, cancel: X.paused() }, api, s.k);
    });
    c.addEventListener('pointercancel', e => { const s = ptr.get(e.pointerId); ptr.delete(e.pointerId); if (s) o.input(P[s.k], 'up', { dx: 0, dy: 0, x: s.x - vps[s.k].x, y: s.y - vps[s.k].y, w: vps[s.k].w, cancel: true }, api, s.k); });
    function end() {
      if (over || !(X.isHost || X.solo)) return;
      over = true;
      const a = P.h.score, b = P.g.score;
      const w = Math.abs(a - b) < 1 ? 'draw' : a > b ? 'h' : 'g';
      X.send({ t: 'rend' });
      X.event(`🏁 ${nm('h')} ${Math.round(a)} vs ${nm('g')} ${Math.round(b)}`);
      setTimeout(() => X.end(w), 600);
    }
    function onPeer(d) {
      if (d.t === 'rp' && (d.k === 'h' || d.k === 'g') && d.k !== X.me && d.s) Object.assign(P[d.k], o.unpack(d.s));
      if (d.t === 'rp' && !X.isHost && Number.isFinite(+d.e) && d.e !== null) align(+d.e); // late/reloaded guest catches up
      if (d.t === 'rcd' && !X.isHost) { cd = Math.max(0, +d.cd | 0); if (cd === 0) align(+d.e || 0); }
      if (d.t === 'rdone' && X.isHost && startAt && elapsed() > (o.dur - 3) * 1000) end();
      if (d.t === 'rend') over = true;
    }
    function update() {
      tickPause(); if (over || X.paused()) return;
      if (cd > 0) { cd--; if (cd <= 0 && !startAt) startAt = now(); if (X.isHost && !X.solo && cd % 30 === 0) X.send({ t: 'rcd', cd, at: startAt, e: elapsed() }); return; }
      if (!startAt) startAt = now();
      checkEnd(); if (over || sentDone) return;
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
      const tl = Math.max(0, Math.ceil(o.dur - elapsed() / 1000));
      const nextHud = `<span class="on">🔴 ${esc(nm('h'))} ${Math.round(P.h.score)}${P.h.crashes ? ' 💥' + P.h.crashes : ''}</span><span>⏱ ${tl}s</span><span class="on">${Math.round(P.g.score)}${P.g.crashes ? ' 💥' + P.g.crashes : ''} ${esc(nm('g'))} 🟡</span>`;
      if (nextHud !== hudText) { hud.innerHTML = nextHud; hudText = nextHud; }
    }
    let id = 0, last = performance.now(), acc = 0, alive = true;
    const loopf = now => { if (!alive) return; acc += Math.min(100, now - last); last = now; let n = 0; while (acc >= 16.67 && n < 5) { update(); acc -= 16.67; n++; } draw(); id = requestAnimationFrame(loopf); };
    id = requestAnimationFrame(loopf);
    const iv = setInterval(() => { tickPause(); checkEnd(); }, 1000); // deadline check even when rAF is throttled
    return { onPeer, destroy() { alive = false; cancelAnimationFrame(id); clearInterval(iv); } };
  }

  const pop = (p, t, col) => { (p.pops || (p.pops = [])).push({ t, col: col || '#fff', life: 70 }); if (p.pops.length > 4) p.pops.shift(); };
  const tickPops = p => { if (p.pops) p.pops = p.pops.filter(o => --o.life > 0); };
  function drawPops(ctx, p, x, y) {
    if (!p.pops) return;
    ctx.textAlign = 'center'; ctx.font = 'bold 15px -apple-system';
    p.pops.forEach((o, i) => { ctx.globalAlpha = Math.min(1, o.life / 25); ctx.fillStyle = o.col; ctx.fillText(o.t, x, Math.max(58 + i * 18, y - (70 - o.life) * 0.6 - i * 18)); });
    ctx.globalAlpha = 1;
  }

  // ======================= HOP RUSH (`cross`, Crossy Road style) =======================
  // Grid hopper on a seeded course: grass, multi-lane roads with deterministic traffic, rivers with
  // logs, train tracks with a warning light before the express. Coins on grass cells; every 5 coins
  // buys the partner a dare. Cars, trains and water use the shared crash() pattern.
  const COLS = 9;
  const CARCOL = ['#d94f3d', '#3f6fb5', '#3fae6a', '#f0f0f2', '#9b59b6'];
  const hopRush = {
    name: 'Hop Rush', emoji: '🐔', rt: true,
    desc: window.HM_FAMILY ? 'Crossy-style dash: hop through traffic, ride the logs, beat the express. Coins add bonus points.' : 'Crossy-style dash: hop through traffic, ride the logs, beat the express. Every 5 🪙 buys your partner a dare.',
    init(g) { g.seed = H().rnd(1e9); },
    mount(el, X) {
      const { nm } = H();
      const challenge = X.g.format === 'challenge';
      const bank = (p, rows) => { let r = p.row; while (r > 0 && rows[r] && rows[r].t === 'river') r--; p.row = r; p.prow = r; p.x = clamp(p.x, 0, COLS - 1); p.px = p.x; };
      return race(el, X, {
        dur: raceDuration(X.g.format), aspect: 1.15, soloAspect: 1.5, crashCost: 60,
        help: window.HM_FAMILY ? 'Tap or swipe ↑ to hop forward, ←/→ thirds or swipes to sidestep, swipe ↓ to hop back. Ride logs across the river, mind the ⚠️ tracks. Coins add bonus points.' : 'Tap or swipe ↑ to hop forward, ←/→ thirds or swipes to sidestep, swipe ↓ to hop back. Ride logs across the river, mind the ⚠️ tracks. Every 5 coins dares your partner.',
        soloHelp: 'Each half is its own chicken: tap thirds / swipe to steer. 🟡 top, 🔴 bottom.',
        world(rand) {
          const rows = [];
          const grass = withCoin => { const r = { t: 'grass' }; if (withCoin && rand() < 0.45) r.coin = 1 + Math.floor(rand() * (COLS - 2)); rows.push(r); };
          grass(false); grass(false); grass(false);
          while (rows.length < 360) {
            const roll = rand();
            if (roll < 0.34) { // road block
              const n = 1 + Math.floor(rand() * 3);
              for (let i = 0; i < n; i++) rows.push({ t: 'road', dir: rand() < 0.5 ? -1 : 1, sp: 0.055 + rand() * (challenge ? 0.09 : 0.07), gap: 3.4 + rand() * (challenge ? 1.4 : 2.6), len: 1.3 + rand() * 0.7, ph: rand() * 20, col: Math.floor(rand() * 5) });
            } else if (roll < 0.58) { // river with logs
              const n = 1 + (rand() < 0.45 ? 1 : 0);
              for (let i = 0; i < n; i++) rows.push({ t: 'river', dir: rand() < 0.5 ? -1 : 1, sp: 0.02 + rand() * 0.02, gap: 2.7 + rand() * 1.5, len: 2 + Math.floor(rand() * 2), ph: rand() * 20 });
            } else if (roll < 0.7) { // train track
              rows.push({ t: 'rail', cyc: Math.floor(280 + rand() * 300), ph: Math.floor(rand() * 400), dur: 16 });
            } else { grass(true); if (rand() < 0.5) grass(true); continue; }
            grass(true); if (rand() < 0.6) grass(true);
          }
          return { rows };
        },
        player: () => ({ x: 4, row: 1, px: 4, prow: 1, hop: 0, best: 1, coins: 0, score: 0, crashes: 0, inv: 0, pops: [] }),
        input(p, kind, e) {
          if (kind !== 'up' || e.cancel) return;
          if (e.dy > 36 && e.dy > Math.abs(e.dx)) { p.row = Math.max(0, p.row - 1); p.hop = 7; return; } // backward hop (risk/reward)
          let dx = e.x < e.w / 3 ? -1 : e.x > e.w * 2 / 3 ? 1 : 0; // tap thirds
          if (Math.abs(e.dx) > 26 && Math.abs(e.dx) > Math.abs(e.dy)) dx = e.dx > 0 ? 1 : -1; // or a sideways swipe
          p.row += 1;
          p.x = clamp(p.x + dx, 0, COLS - 1);
          p.hop = 7;
        },
        step(p, k, W, frame, api) {
          tickPops(p);
          if (p.hop > 0) p.hop--;
          const rows = W.rows;
          p.row = clamp(p.row, 0, rows.length - 1); p.x = clamp(p.x, 0, COLS - 1);
          p.px += (p.x - p.px) * 0.32; p.prow += (p.row - p.prow) * 0.32;
          const row = rows[p.row];
          const phase = (row, f) => ((row.ph + f * row.sp * row.dir) % row.gap + row.gap) % row.gap;
          if (row.t === 'river') {
            const m = phase(row, frame), nx = m + Math.round((p.x - m) / row.gap) * row.gap;
            if (Math.abs(p.x - nx) < row.len / 2 + 0.2) p.x = clamp(p.x + row.sp * row.dir, -1, COLS); // riding the log
            else if (p.inv <= 0) { api.crash(k); bank(p, rows); pop(p, '💦 splash!', '#3ec8ff'); return; }
            if ((p.x < -0.45 || p.x > COLS - 0.55) && p.inv <= 0) { api.crash(k); bank(p, rows); pop(p, '💦 swept away!', '#3ec8ff'); return; }
          }
          if (row.t === 'road' && p.inv <= 0) {
            const m = phase(row, frame), nx = m + Math.round((p.x - m) / row.gap) * row.gap;
            if (Math.abs(p.x - nx) < row.len / 2 + 0.38) { api.crash(k); pop(p, '🚗 hit!', '#ff3b30'); return; }
          }
          if (row.t === 'rail' && p.inv <= 0) {
            const cf = (frame + row.ph) % row.cyc;
            if (cf < row.dur) { const hx = -4 + (cf / row.dur) * (COLS + 8); if (p.x > hx - 4.6 && p.x < hx + 0.6) { api.crash(k); pop(p, '🚆 hit!', '#ff3b30'); return; } }
          }
          if (row.t === 'grass' && row.coin >= 0 && Math.abs(p.x - row.coin) < 0.55) {
            row.coin = -1; p.coins++; p.score = Math.max(0, p.best * 10 + p.coins * 25);
            pop(p, '🪙 +25', '#ffd23f');
            if (p.coins % 5 === 0) X.event(window.HM_FAMILY ? `🪙 ${nm(k)} banked ${p.coins} coins!` : `🪙 ${nm(k)} banked ${p.coins} coins — coins buy dares! ${H().moment(H().other(k), 10)}`);
          }
          if (p.row > p.best) p.best = p.row;
          p.score = Math.max(0, p.best * 10 + p.coins * 25);
        },
        pack: p => ({ x: Math.round(p.px * 100) / 100, r: p.row | 0, s: Math.round(p.score), c: p.crashes | 0, o: p.coins | 0, i: p.inv | 0 }),
        unpack: s => ({ x: clamp(num(s.x, 4), -1, COLS), row: clamp(num(s.r, 0) | 0, 0, 999), score: Math.max(0, num(s.s, 0)), crashes: num(s.c, 0) | 0, coins: num(s.o, 0) | 0, inv: num(s.i, 0) }),
        draw(ctx, v, p, q, k, W, frame) {
          const w = v.w, h = v.h, cw = w / COLS, ch = cw * 0.82;
          const cam = Math.floor(p.prow) - 2, y0 = h - ch * 0.55;
          const sy = r => y0 - (r - cam) * ch;
          const nRows = Math.ceil(h / ch) + 2, rows = W.rows;
          for (let r = cam; r <= cam + nRows + 1; r++) {
            const row = rows[r], y = sy(r);
            if (r < 0 || !row || row.t === 'grass') { // grass checkerboard (also the start bank)
              for (let x = 0; x < COLS; x++) { ctx.fillStyle = (r + x) % 2 ? '#7ec850' : '#8fd45f'; ctx.fillRect(x * cw, y - ch, cw + 0.5, ch + 0.5); }
              if (row && row.coin >= 0) { // gold coin with a glint
                const cx = row.coin * cw + cw / 2, cy = y - ch / 2, cr = cw * 0.26;
                ctx.fillStyle = '#ffcf3f'; ctx.beginPath(); ctx.arc(cx, cy + Math.sin(frame * 0.12 + r) * 1.5, cr, 0, 7); ctx.fill();
                ctx.strokeStyle = '#c8901a'; ctx.lineWidth = 2; ctx.stroke();
                ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(cx - cr * 0.3, cy - cr * 0.35, cr * 0.22, 0, 7); ctx.fill();
              }
              continue;
            }
            const ph = ((row.ph + frame * row.sp * row.dir) % row.gap + row.gap) % row.gap;
            if (row.t === 'road') { // asphalt with white dashes
              ctx.fillStyle = '#3b4046'; ctx.fillRect(0, y - ch, w, ch + 0.5);
              ctx.fillStyle = '#e8e8e8';
              for (let x = 0; x < w; x += cw) ctx.fillRect(x + cw * 0.2, y - 2, cw * 0.6, 3);
              for (let kk = -1; kk < COLS / row.gap + 2; kk++) { // cars: low-poly colourful blocks
                const cxx = ph + kk * row.gap; if (cxx < -row.len - 1 || cxx > COLS + 1) continue;
                const bx = cxx * cw, bw = row.len * cw, by = y - ch * 0.72, bh = ch * 0.55;
                ctx.fillStyle = CARCOL[row.col]; ctx.fillRect(bx, by, bw, bh);
                ctx.fillStyle = 'rgba(20,26,34,.75)'; ctx.fillRect(bx + bw * (row.dir > 0 ? 0.55 : 0.12), by + bh * 0.12, bw * 0.3, bh * 0.5);
                ctx.fillStyle = '#2c3036'; ctx.fillRect(bx + bw * 0.1, by + bh * 0.78, bw * 0.8, bh * 0.22);
                ctx.fillStyle = '#fff6b0'; ctx.beginPath(); ctx.arc(bx + (row.dir > 0 ? bw - 3 : 3), by + bh * 0.6, 2.2, 0, 7); ctx.fill();
              }
            } else if (row.t === 'river') { // blue water with drifting wave lines
              ctx.fillStyle = '#3f8fd9'; ctx.fillRect(0, y - ch, w, ch + 0.5);
              ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.5;
              for (const off of [0.3, 0.7]) { ctx.beginPath(); for (let x = 0; x <= w; x += 8) ctx.lineTo(x, y - ch * off + Math.sin(x * 0.05 + frame * 0.06 + r) * 1.5); ctx.stroke(); }
              for (let kk = -1; kk < COLS / row.gap + 2; kk++) { // brown logs with end rings
                const lxx = ph + kk * row.gap; if (lxx < -row.len - 1 || lxx > COLS + 1) continue;
                const bx = lxx * cw, bw = row.len * cw, by = y - ch * 0.7;
                ctx.fillStyle = '#8a5a2b'; rrect(ctx, bx, by, bw, ch * 0.42, ch * 0.2); ctx.fill();
                ctx.fillStyle = '#c99b62'; ctx.beginPath(); ctx.ellipse(bx + (row.dir > 0 ? bw - ch * 0.2 : ch * 0.2), by + ch * 0.21, ch * 0.14, ch * 0.17, 0, 0, 7); ctx.fill();
              }
            } else if (row.t === 'rail') { // gravel bed, steel rails, sleepers, warning light
              ctx.fillStyle = '#9a8a72'; ctx.fillRect(0, y - ch, w, ch + 0.5);
              ctx.fillStyle = '#6f6250'; for (let x = 0; x < w; x += cw * 0.6) ctx.fillRect(x, y - ch * 0.78, cw * 0.22, ch * 0.62);
              ctx.strokeStyle = '#c8ccd2'; ctx.lineWidth = 3;
              ctx.beginPath(); ctx.moveTo(0, y - ch * 0.28); ctx.lineTo(w, y - ch * 0.28); ctx.moveTo(0, y - ch * 0.72); ctx.lineTo(w, y - ch * 0.72); ctx.stroke();
              const cf = (frame + row.ph) % row.cyc, warn = cf > row.cyc - 80;
              if (cf < row.dur) { // the express tears across
                const hx = -4 + (cf / row.dur) * (COLS + 8);
                ctx.fillStyle = '#f4c430'; ctx.fillRect((hx - 4.6) * cw, y - ch * 0.85, 5.2 * cw, ch * 0.7);
                ctx.fillStyle = '#d94f3d'; ctx.fillRect((hx - 4.6) * cw, y - ch * 0.48, 5.2 * cw, ch * 0.12);
                ctx.fillStyle = '#23303c'; for (let i = 0; i < 5; i++) ctx.fillRect((hx - 4.2 + i) * cw, y - ch * 0.75, cw * 0.6, ch * 0.18);
              }
              const lx = w - cw * 0.5, on = warn && frame % 14 < 7;
              ctx.fillStyle = '#4a4a52'; ctx.fillRect(lx - 1.5, y - ch * 1.15, 3, ch * 0.45);
              ctx.fillStyle = on ? '#ff3b30' : '#5a1f18'; ctx.beginPath(); ctx.arc(lx, y - ch * 1.18, 3.5, 0, 7); ctx.fill();
              if (on) { ctx.fillStyle = 'rgba(255,59,48,.3)'; ctx.beginPath(); ctx.arc(lx, y - ch * 1.18, 8, 0, 7); ctx.fill(); }
            }
          }
          // ghost: partner position marker
          if (q && q.row >= cam - 1 && q.row <= cam + nRows + 1) {
            ctx.globalAlpha = 0.4;
            chicken(ctx, q.x * cw + cw / 2, sy(q.row) - ch * 0.14, cw / 34, k === 'h' ? '#ffd23f' : '#ff2d55', frame, 0, false);
            ctx.globalAlpha = 1;
          }
          const hopY = p.hop > 0 ? Math.sin((7 - p.hop) / 7 * Math.PI) * ch * 0.55 : 0;
          ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(p.px * cw + cw / 2, sy(p.prow) - 2, cw * 0.3 * (1 - hopY / (ch * 2)), ch * 0.1, 0, 0, 7); ctx.fill();
          if (!(p.inv > 0 && Math.floor(p.inv / 6) % 2)) chicken(ctx, p.px * cw + cw / 2, sy(p.prow) - hopY, cw / 34, k === 'h' ? '#ff2d55' : '#ffd23f', frame, p.hop, false);
          drawPops(ctx, p, w / 2, sy(p.prow) - ch * 1.4);
          ctx.textAlign = 'left'; ctx.font = 'bold 13px -apple-system'; ctx.fillStyle = '#fff';
          ctx.fillText(`🪙 ${p.coins}`, 8, X.solo ? 36 : 20);
        },
      });
      // chicken-like blob runner: white body, red comb, orange beak, player-coloured wing
      function chicken(ctx, x, y, s, col, frame, hop, blink) {
        const t = hop > 0 ? hop / 7 : 0;
        ctx.save(); ctx.translate(x, y); ctx.scale(s * (2 - (1 + t * 0.25)), s * (1 + t * 0.25));
        if (blink) ctx.globalAlpha = 0.4;
        ctx.fillStyle = '#fff'; ctx.strokeStyle = '#c9c2b8'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(0, -10, 12, 10, 0, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ff3b30'; ctx.beginPath(); ctx.arc(0, -21, 3.4, 0, 7); ctx.fill();
        ctx.fillStyle = '#ff9f1c'; ctx.beginPath(); ctx.moveTo(-2, -17); ctx.lineTo(5.5, -15); ctx.lineTo(-2, -13); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(3.5, -19, 1.6, 0, 7); ctx.fill();
        ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(-3.5, -9, 5, 3.5, -0.4, 0, 7); ctx.fill();
        ctx.strokeStyle = '#ff9f1c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-4, -1); ctx.lineTo(-5, 3); ctx.moveTo(4, -1); ctx.lineTo(5, 3); ctx.stroke();
        ctx.restore(); ctx.globalAlpha = 1;
      }
    },
    mark: () => '🐔',
  };

  // ======================= SKY HOP (`jump`, Doodle Jump style) =======================
  // Bounce up an endless doodle tower: hold left/right to steer, walls wrap. Platforms are seeded by
  // height: normal, moving, breakable (crack through) and springs. A fall is the shared crash() and
  // respawns you at 70% height. Every 1000 ft the LEADER clears earns them a moment.
  const JSC = 0.55; // canvas px per altitude unit
  const skyHop = {
    name: 'Sky Hop', emoji: '🐸', rt: true,
    desc: 'Doodle-style climb: steer and bounce, walls wrap, springs boost. Every 1000 ft the leader clears earns a moment; falls cost you.',
    init(g) { g.seed = H().rnd(1e9); },
    mount(el, X) {
      const { nm, other } = H();
      const challenge = X.g.format === 'challenge';
      return race(el, X, {
        dur: raceDuration(X.g.format), aspect: 0.95, soloAspect: 1.5, crashCost: 100,
        help: 'Hold the left or right side to steer. You bounce automatically — normal, moving and spring platforms hold, cracked ones give way. Walls wrap. Don’t fall off the bottom!',
        soloHelp: 'Each half steers itself: hold left/right in that half. 🟡 top, 🔴 bottom.',
        world(rand, w, vh) {
          const plats = [{ y: 0, x: 0.5, t: 'n', ph: 0, rng: 0, hw: 0.075 }];
          let y = 34;
          while (y < 22000) {
            const early = y < 500, mid = y < 2600, hard = challenge ? 0.12 : 0;
            let t = 'n';
            const r = rand();
            if (r < 0.13 + hard) t = 'mv'; else if (r < 0.24 + hard && !early) t = 'br'; else if (r < 0.31 && !early) t = 'sp';
            if (early) { // the first screens are a friendly ladder: 3 wide platforms per level
              for (const bx of [0.25, 0.5, 0.75]) plats.push({ y, x: clamp(bx + (rand() - 0.5) * 0.12, 0.08, 0.92), t: 'n', ph: rand() * 6.28, rng: 0, hw: 0.075 });
            } else if (mid) { // two platforms per level, ranges meeting in the middle
              plats.push({ y, x: 0.08 + rand() * 0.42, t, ph: rand() * 6.28, rng: 0.1 + rand() * 0.12, hw: 0.068 });
              plats.push({ y, x: 0.5 + rand() * 0.42, t: rand() < 0.3 ? 'mv' : 'n', ph: rand() * 6.28, rng: 0.1 + rand() * 0.12, hw: 0.068 });
            } else {
              plats.push({ y, x: 0.07 + rand() * 0.86, t, ph: rand() * 6.28, rng: 0.1 + rand() * 0.15, hw: 0.065 });
            }
            y += early ? 34 + rand() * 8 : mid ? 42 + rand() * 16 : 46 + rand() * 24 + Math.min(18, y / 900) + hard * 18;
          }
          return { plats, h: vh };
        },
        player: () => ({ x: 0.5, y: 0, vx: 0, vy: 11.5, cam: 0, best: 0, mile: 0, dir: 0, pi: 0, pen: 0, broken: {}, fx: [], score: 0, crashes: 0, inv: 0, pops: [] }),
        input(p, kind, e) {
          if (kind === 'down') { p.dir = e.x < e.w / 2 ? -1 : 1; return; }
          if (kind === 'up' && (!e.cancel || true)) { // clear only the hold that matches this release
            if (e.cancel || (p.dir < 0 && e.x < e.w / 2) || (p.dir > 0 && e.x > e.w / 2)) p.dir = 0;
          }
        },
        step(p, k, W, frame, api) {
          tickPops(p);
          p.vx += p.dir * 0.0075; if (!p.dir) p.vx *= 0.9; p.vx = clamp(p.vx, -0.011, 0.011);
          p.x += p.vx; if (p.x < -0.03) p.x += 1; if (p.x > 1.03) p.x -= 1; // side walls wrap (authentic)
          const py0 = p.y;
          p.y += p.vy; p.vy -= 0.5;
          if (p.vy < 0) { // falling: track the platform pointer BOTH ways, then look for a crossing this frame
            while (p.pi > 0 && W.plats[p.pi].y > p.y + 12) p.pi--;
            while (p.pi < W.plats.length - 1 && W.plats[p.pi + 1].y < p.y + 12) p.pi++;
            for (let i = Math.max(0, p.pi - 2); i <= Math.min(W.plats.length - 1, p.pi + 3); i++) {
              const pt = W.plats[i]; if (p.broken[i]) continue;
              if (pt.y <= py0 && pt.y > p.y) {
                const px = pt.t === 'mv' ? pt.x + Math.sin(frame * 0.03 + pt.ph) * pt.rng : pt.x;
                const dx = Math.min(Math.abs(p.x - px), 1 - Math.abs(p.x - px));
                if (dx < pt.hw + 0.012) {
                  if (pt.t === 'br') { p.broken[i] = 1; p.fx.push({ x: px, y: pt.y, l: 30 }); pop(p, 'crack…', '#b06a2e'); }
                  else { p.y = pt.y; p.vy = pt.t === 'sp' ? 19.5 : 11.5; if (pt.t === 'sp') pop(p, 'BOING!', '#3ddc84'); }
                  break;
                }
              }
            }
          }
          if (p.y > p.best) p.best = p.y;
          if (p.y > p.cam) p.cam = p.y;
          p.score = Math.max(0, Math.round(p.best) - p.pen);
          // 1000-ft milestones: the leader's climb earns them a moment
          const m = Math.floor(p.best / 1000);
          if (m > p.mile) {
            p.mile = m;
            if (p.score >= api.score(other(k))) { X.event(`📈 ${nm(k)} climbed past ${m * 1000}! ${H().moment(k, 10)}`); pop(p, `📈 ${m * 1000}`, '#ff2d55'); }
            else pop(p, `📈 ${m * 1000}`, '#ffd23f');
          }
          // fell off the bottom of the screen: crash + respawn at 70% of the best height (race-friendly)
          if (p.y < p.cam - 0.28 * W.h / JSC - 50) {
            api.crash(k); p.pen += 100;
            const target = 0.7 * Math.max(p.best, 40);
            let j = p.pi;
            while (j > 0 && W.plats[j].y > target) j--;
            while (j > 0 && p.broken[j]) j--;
            const pt = W.plats[j];
            p.y = pt.y + 2; p.x = pt.x; p.vy = 11.5; p.pi = j; p.cam = p.y; p.vx = 0;
            pop(p, 'fell! respawn at 70%', '#3ec8ff');
          }
          p.fx = p.fx.filter(o => --o.l > 0);
        },
        pack: p => ({ a: Math.round(p.best), x: Math.round(p.x * 100) / 100, s: Math.round(p.score), c: p.crashes | 0, i: p.inv | 0 }),
        unpack: s => ({ best: Math.max(0, num(s.a, 0)), x: clamp(num(s.x, 0.5), -0.05, 1.05), score: Math.max(0, num(s.s, 0)), crashes: num(s.c, 0) | 0, inv: num(s.i, 0) }),
        draw(ctx, v, p, q, k, W, frame) {
          const w = v.w, h = v.h;
          const camB = p.cam - 0.28 * h / JSC;
          const sy = alt => h * 0.72 - (alt - p.cam) * JSC;
          // notebook paper: cream sheet, faint blue grid, pink margin line
          ctx.fillStyle = '#f8f4e6'; ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = 'rgba(120,160,210,.25)'; ctx.lineWidth = 1;
          ctx.beginPath();
          for (let gx = 0; gx <= w; gx += 26) { ctx.moveTo(gx, 0); ctx.lineTo(gx, h); }
          for (let alt = Math.ceil(camB / 47) * 47; ; alt += 47) { const y = sy(alt); if (y < -26) break; if (y > h + 26) continue; ctx.moveTo(0, y); ctx.lineTo(w, y); }
          ctx.stroke();
          ctx.strokeStyle = 'rgba(230,120,150,.5)'; ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(26, h); ctx.stroke();
          // platforms: ink-drawn, with edges
          for (let i = Math.max(0, p.pi - 40); i < Math.min(W.plats.length, p.pi + 80); i++) {
            const pt = W.plats[i]; if (p.broken[i]) continue;
            const y = sy(pt.y); if (y < -30 || y > h + 30) continue;
            const px = (pt.t === 'mv' ? pt.x + Math.sin(frame * 0.03 + pt.ph) * pt.rng : pt.x) * w;
            const pw = pt.hw * 2 * w;
            for (const ox of [0, -w, w]) { // draw thrice so wrapped platforms show on both edges
              const x0 = px - pw / 2 + ox; if (x0 > w + pw || x0 + pw < -pw) continue;
              ctx.lineWidth = 2.5; ctx.strokeStyle = '#2f2f45';
              ctx.fillStyle = pt.t === 'mv' ? '#bfe3ff' : pt.t === 'br' ? '#e8d9b0' : '#fff';
              rrect(ctx, x0, y - 5, pw, 10, 5); ctx.fill(); ctx.stroke();
              if (pt.t === 'br') { ctx.beginPath(); ctx.moveTo(x0 + pw * 0.25, y - 4); ctx.lineTo(x0 + pw * 0.42, y); ctx.lineTo(x0 + pw * 0.58, y - 3); ctx.lineTo(x0 + pw * 0.75, y + 2); ctx.stroke(); }
              if (pt.t === 'sp') { ctx.strokeStyle = '#2f2f45'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0 + pw * 0.35, y - 5); ctx.lineTo(x0 + pw * 0.65, y - 5); ctx.moveTo(x0 + pw * 0.35, y - 9); ctx.lineTo(x0 + pw * 0.65, y - 9); ctx.stroke(); ctx.fillStyle = '#8a8a96'; ctx.fillRect(x0 + pw * 0.42, y - 13, pw * 0.16, 5); }
            }
          }
          // falling debris from cracked platforms
          ctx.fillStyle = '#e8d9b0'; ctx.strokeStyle = '#2f2f45'; ctx.lineWidth = 1.5;
          for (const o of p.fx) { ctx.globalAlpha = Math.min(1, o.l / 30); rrect(ctx, o.x * w - 5, sy(o.y) + (30 - o.l) * 2.2, 10, 6, 2); ctx.fill(); ctx.stroke(); }
          ctx.globalAlpha = 1;
          // ghost: partner altitude line
          if (q && q.best > camB + 40 && q.best < camB + h / JSC) {
            const gy = sy(q.best);
            ctx.strokeStyle = k === 'h' ? 'rgba(255,210,63,.55)' : 'rgba(255,45,85,.55)';
            ctx.setLineDash([6, 6]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke(); ctx.setLineDash([]);
            ctx.fillStyle = ctx.strokeStyle; ctx.font = 'bold 11px -apple-system'; ctx.textAlign = 'right'; ctx.fillText('↑ partner', w - 8, gy - 5);
          }
          doodle(ctx, p.x * w, sy(p.y), k === 'h' ? '#ff2d55' : '#ffd23f', frame, p.vy, p.inv);
          drawPops(ctx, p, w / 2, sy(p.y) - 70);
          ctx.textAlign = 'left'; ctx.font = 'bold 13px -apple-system'; ctx.fillStyle = '#2f2f45';
          ctx.fillText(`${Math.round(p.best)} ft`, 8, X.solo ? 36 : 20);
        },
      });
      // doodle creature with legs, in ink style
      function doodle(ctx, x, y, col, frame, vy, inv) {
        ctx.save(); ctx.translate(x, y); ctx.rotate(clamp(-vy * 0.018, -0.3, 0.3));
        if (inv > 0 && Math.floor(inv / 6) % 2) ctx.globalAlpha = 0.4;
        ctx.lineWidth = 2.5; ctx.strokeStyle = '#2f2f45'; ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.ellipse(0, 0, 13, 11, 0, 0, 7); ctx.fill(); ctx.stroke();
        const kk = vy < -4 ? Math.sin(frame * 0.5) * 3 : 0;
        ctx.beginPath(); ctx.moveTo(-5, 9); ctx.lineTo(-7 + kk, 16); ctx.moveTo(5, 9); ctx.lineTo(7 + kk, 16); ctx.stroke(); // legs kick on the way down
        ctx.fillStyle = '#2f2f45'; ctx.beginPath(); ctx.arc(-4.5, -3, 1.7, 0, 7); ctx.arc(3.5, -3, 1.7, 0, 7); ctx.fill();
        ctx.strokeStyle = '#2f2f45'; ctx.beginPath(); ctx.moveTo(0, -11); ctx.quadraticCurveTo(4, -17, 8, -16); ctx.stroke(); // antenna
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, -11, 3.6, 0, 7); ctx.fill(); ctx.stroke(); // player-colour bobble
        ctx.restore(); ctx.globalAlpha = 1;
      }
    },
    mark: () => '🐸',
  };

  // ======================= HOOPS SHOWDOWN (`hoops`, flick basketball) =======================
  // Flick up to shoot; the hoop drifts across and shrinks as you score. Two rim circles + a backboard
  // bounce the ball; a clean swish is +3 (streak), a rim-in is +2. 3 swishes dares your partner,
  // 3 straight bricks dares you. Ghost = the partner's last shot arc, drawn faintly.
  const hoopsShow = {
    name: 'Hoops Showdown', emoji: '🏀', rt: true,
    desc: window.HM_FAMILY ? 'Flick to shoot at a drifting, shrinking hoop. Swish +3 · rim +2 · chase the streaks.' : 'Flick to shoot at a drifting, shrinking hoop. Swish +3 · rim +2 · 3 swishes dares them, 3 bricks dares you.',
    init(g) { g.seed = H().rnd(1e9); },
    mount(el, X) {
      const { nm, other } = H();
      const challenge = X.g.format === 'challenge';
      const SKY = {}; // cached sky gradients per size (perf: no per-frame gradient storms)
      return race(el, X, {
        dur: X.g.format === 'quick' ? 30 : X.g.format === 'challenge' ? 60 : 45,
        aspect: 1.1, soloAspect: 1.5, crashCost: 0,
        help: window.HM_FAMILY ? 'Flick up anywhere to launch the ball — the hoop drifts and shrinks as you score. SWISH (no rim) +3, rim-in +2.' : 'Flick up anywhere to launch the ball — the hoop drifts and shrinks as you score. SWISH (no rim) +3, rim-in +2. Three swishes dares your partner; three bricks dares you.',
        soloHelp: 'Each half has its own ball and hoop: flick upward inside your half. 🟡 top, 🔴 bottom.',
        world(rand, w, vh) {
          return { ph: rand() * 6.28, sp: 0.013 + rand() * 0.008 + (challenge ? 0.008 : 0), amp: 0.12 + rand() * 0.07, rimY: Math.round(vh * 0.26), w, vh };
        },
        player: () => ({ x: 0, y: 0, vx: 0, vy: 0, live: 0, rimT: 0, scored: 0, netT: 0, swish: 0, miss: 0, aim: 0, aim2: 0, lsa: null, hcx: 0, hrr: 28, score: 0, crashes: 0, inv: 0, pops: [] }),
        input(p, kind, e) {
          if (kind === 'down') { p.aim = { x: e.x, y: e.y }; p.aim2 = 0; return; }
          if (kind === 'move' && p.aim) { p.aim2 = { x: e.x, y: e.y }; return; }
          if (kind !== 'up' || e.cancel) return;
          if (!p.aim || p.live) { p.aim = 0; return; }
          const tx = e.x + e.dx, ty = e.y + e.dy, up = p.aim.y - ty;
          if (up < 22) { p.aim = 0; return; }
          const pow = clamp(up / 7, 6.5, 16.5);
          p.vx = clamp((tx - p.aim.x) * 0.06, -6, 6);
          p.vy = -pow;
          p.live = 1; p.rimT = 0; p.scored = 0; p.netT = 0;
          p.lsa = [Math.round(p.x), Math.round(p.y), Math.round(p.vx * 40) / 40, Math.round(p.vy * 40) / 40];
          p.aim = 0;
        },
        step(p, k, W, frame) {
          tickPops(p);
          const rimR = clamp(30 - p.score * 0.08, 17, 30); // the hoop shrinks as you score
          const cx = W.w * 0.5 + Math.sin(frame * W.sp + W.ph) * W.w * W.amp; // and drifts
          p.hcx = cx; p.hrr = rimR;
          if (!p.live) { p.x = W.w * 0.5; p.y = W.vh - 46; return; }
          const py0 = p.y;
          p.x += p.vx; p.y += p.vy; p.vy += 0.5;
          for (const s of [-1, 1]) { // two rim circles
            const rx = cx + s * rimR, ry = W.rimY;
            const dx = p.x - rx, dy = p.y - ry, d = Math.hypot(dx, dy);
            if (d < 16 && d > 0) {
              const nx = dx / d, ny = dy / d;
              p.x = rx + nx * 16; p.y = ry + ny * 16;
              const rel = p.vx * nx + p.vy * ny;
              if (rel < 0) { p.vx -= 1.55 * rel * nx; p.vy -= 1.55 * rel * ny; p.vx *= 0.85; p.vy *= 0.85; }
              if (Math.abs(p.x - cx) < rimR && p.y < ry) { p.x += (cx - p.x) * 0.25; p.vx *= 0.5; } // soft rim funnels near-misses in
              p.rimT = 1;
            }
          }
          const bbx = cx + rimR + 8; // backboard
          if (p.x + 12 > bbx && p.x - 12 < bbx + 7 && p.y < W.rimY + 14 && p.y > W.rimY - 60 && p.vx > 0) { p.x = bbx - 12; p.vx = -Math.abs(p.vx) * 0.45; p.rimT = 1; }
          if (!p.scored && p.vy > 0 && py0 < W.rimY && p.y >= W.rimY && Math.abs(p.x - cx) < rimR - 3) {
            p.scored = 1; p.netT = 24;
            if (!p.rimT) {
              p.score += 3; p.swish++; p.miss = 0;
              pop(p, p.swish >= 2 ? `SWISH ×${p.swish}! +3` : 'SWISH! +3', '#3ddc84');
              if (p.swish >= 3) { X.event(`🏀 ${nm(k)} — three swishes in a row! ${H().trig('sunk', other(k))}`); p.swish = 0; }
            } else { p.score += 2; p.swish = 0; p.miss = 0; pop(p, '+2', '#ffd23f'); }
          }
          if (p.y > W.vh + 60 || p.x < -60 || p.x > W.w + 60) {
            p.live = 0;
            if (!p.scored) { p.miss++; p.swish = 0; if (p.miss >= 3) { X.event(`🏀 ${nm(k)} bricked three straight! ${H().trig('bust', k)}`); p.miss = 0; } }
          }
        },
        pack: p => ({ s: Math.round(p.score), c: p.crashes | 0, w: p.swish | 0, a: p.lsa || 0 }),
        unpack: s => {
          const a = Array.isArray(s.a) ? s.a.map(v => +v || 0) : null;
          return { score: Math.max(0, num(s.s, 0)), crashes: num(s.c, 0) | 0, swish: clamp(num(s.w, 0) | 0, 0, 3), lsa: a && a.length === 4 ? a : null };
        },
        draw(ctx, v, p, q, k, W, frame) {
          const w = v.w, h = v.h;
          let sky = SKY[w + 'x' + h]; if (!sky) { const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#9fd4f2'); g.addColorStop(1, '#e8f4fa'); SKY[w + 'x' + h] = sky = g; } // cached
          ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = 'rgba(255,249,214,.5)'; ctx.beginPath(); ctx.arc(w * 0.2, h * 0.14, 22, 0, 7); ctx.fill(); // sun
          // wood floor strip
          ctx.fillStyle = '#c89a5c'; ctx.fillRect(0, h - 42, w, 42);
          ctx.strokeStyle = 'rgba(90,58,25,.4)'; ctx.lineWidth = 1;
          for (let x = 0; x < w; x += 34) { ctx.beginPath(); ctx.moveTo(x, h - 42); ctx.lineTo(x, h); ctx.stroke(); }
          ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(0, h - 42, w, 3);
          const cx = p.hcx || w / 2, rimR = p.hrr, ry = W.rimY, bbx = cx + rimR + 8;
          // backboard with the inner square
          ctx.fillStyle = 'rgba(240,244,248,.92)'; rrect(ctx, bbx, ry - 60, 7, 74, 3); ctx.fill();
          ctx.strokeStyle = '#b0431f'; ctx.lineWidth = 2; ctx.strokeRect(bbx + 1.5, ry - 48, 4, 26);
          // ghost: partner's last shot arc, faintly
          if (q && q.lsa) {
            ctx.strokeStyle = k === 'h' ? 'rgba(255,210,63,.4)' : 'rgba(255,45,85,.4)';
            ctx.setLineDash([4, 5]); ctx.lineWidth = 2; ctx.beginPath();
            for (let t = 0; t <= 62; t += 4) { const gx = q.lsa[0] + q.lsa[2] * t, gy = q.lsa[1] + q.lsa[3] * t + 0.5 * t * t; if (t === 0) ctx.moveTo(gx, gy); else ctx.lineTo(gx, gy); }
            ctx.stroke(); ctx.setLineDash([]);
          }
          // rim: orange bar + two rim knobs
          ctx.strokeStyle = '#e05a1e'; ctx.lineWidth = 5; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(cx - rimR, ry); ctx.lineTo(cx + rimR, ry); ctx.stroke();
          ctx.fillStyle = '#c9431a'; ctx.beginPath(); ctx.arc(cx - rimR, ry, 5, 0, 7); ctx.arc(cx + rimR, ry, 5, 0, 7); ctx.fill();
          // net lines, stretching when the ball drops through
          const st = p.netT > 0 ? (p.netT-- / 24) * 10 : 0;
          ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.5;
          for (let i = 0; i <= 4; i++) { const nx = cx - rimR + (2 * rimR) * i / 4; ctx.beginPath(); ctx.moveTo(nx, ry + 2); ctx.quadraticCurveTo(cx + (nx - cx) * 0.4, ry + 16 + st, cx + (nx - cx) * 0.15, ry + 26 + st); ctx.stroke(); }
          ctx.beginPath(); ctx.moveTo(cx - rimR * 0.7, ry + 8 + st * 0.6); ctx.quadraticCurveTo(cx, ry + 18 + st, cx + rimR * 0.7, ry + 8 + st * 0.6); ctx.stroke();
          // ball at rest / in flight, with seams + floor shadow
          if (!p.live) { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(p.x, h - 26, 13, 4, 0, 0, 7); ctx.fill(); }
          ctx.fillStyle = '#e0732a'; ctx.beginPath(); ctx.arc(p.x, p.y, 12, 0, 7); ctx.fill();
          ctx.strokeStyle = '#8a3d10'; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(p.x, p.y, 12, 0, 7); ctx.moveTo(p.x - 12, p.y); ctx.quadraticCurveTo(p.x, p.y - 6, p.x + 12, p.y); ctx.moveTo(p.x, p.y - 12); ctx.quadraticCurveTo(p.x - 5, p.y, p.x, p.y + 12); ctx.stroke();
          // aim line while dragging
          if (p.aim && p.aim2) { ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(p.aim.x, p.aim.y); ctx.lineTo(p.aim2.x, p.aim2.y); ctx.stroke(); ctx.setLineDash([]); }
          drawPops(ctx, p, w / 2, h * 0.6);
          ctx.textAlign = 'left'; ctx.font = 'bold 13px -apple-system'; ctx.fillStyle = '#123';
          ctx.fillText(p.swish > 0 ? `🔥 swish streak ${p.swish}` : `misses ${p.miss}/3`, 8, X.solo ? 36 : 20);
        },
      });
    },
    mark: () => '🏀',
  };

  // ======================= FRUIT FRENZY (`fruit`, Fruit Ninja VS) =======================
  // Seeded fruit volley from the bottom of the dojo: slice with pointer paths (fading white trails),
  // 3+ fruits in one swipe is a combo. Peach and cherry are the naughty fruits — slicing one sends
  // your partner a dare. Bombs use the shared crash() and briefly stun you.
  const FVAL = { apple: 2, orange: 2, melon: 3, peach: 3, cherry: 4 };
  const FRUIT = ['apple', 'orange', 'melon', 'peach', 'cherry'];
  const juiceCol = { apple: '#e74c3c', orange: '#f39c12', melon: '#2ecc71', peach: '#ffb072', cherry: '#e74c8c', bomb: '#555' };
  const fruitFrenzy = {
    name: 'Fruit Frenzy', emoji: '🍉', rt: true,
    desc: window.HM_FAMILY ? 'Slice the dojo volley — peach and cherry score extra, bombs sting. Combos double up.' : 'Slice the dojo volley — 🍑 and 🍒 are naughty and dare your partner, bombs sting. Combos double up.',
    init(g) { g.seed = H().rnd(1e9); },
    mount(el, X) {
      const { nm } = H();
      const challenge = X.g.format === 'challenge';
      return race(el, X, {
        dur: raceDuration(X.g.format), aspect: 1.2, soloAspect: 1.5, crashCost: 15,
        help: window.HM_FAMILY ? 'Swipe through fruit to slice them — 3+ in one swipe is a combo (×2). Peach and cherry score extra. Don’t slice the bombs!' : 'Swipe through fruit to slice them — 3+ in one swipe is a combo (×2). Peach and cherry send your partner a dare. Don’t slice the bombs!',
        soloHelp: 'Each half has its own volley: swipe inside your half. 🟡 top, 🔴 bottom.',
        world(rand) {
          const sched = [];
          let f = 50;
          while (f < 5600) {
            const n = rand() < 0.32 ? 2 : rand() < 0.09 ? 3 : 1;
            for (let i = 0; i < n; i++) {
              const r = rand();
              sched.push({ f: f + i * 4, t: r < (challenge ? 0.2 : 0.14) ? 'bomb' : FRUIT[Math.floor(rand() * 5)], x: 0.12 + rand() * 0.76, vx: (rand() - 0.5) * 0.008, vy: -(0.018 + rand() * 0.008), r: 0.082 });
            }
            f += (challenge ? 26 : 36) + rand() * 22;
          }
          sched.sort((a, b) => a.f - b.f);
          return { sched };
        },
        player: () => ({ fr: [], ni: 0, trail: [], sw: 0, stun: 0, ncd: 0, fx: [], score: 0, crashes: 0, inv: 0, pops: [] }),
        input(p, kind, e, api, k) {
          if (kind === 'down') { p.sw = 0; if (p.stun <= 0) p.trail.push({ x: e.x / e.w, y: e.y / e.h, l: 22 }); return; }
          if (kind === 'move') {
            if (p.stun > 0 || e.px === undefined) return;
            p.trail.push({ x: e.x / e.w, y: e.y / e.h, l: 22 });
            if (p.trail.length > 30) p.trail.shift();
            const x1 = e.px / e.w, y1 = e.py / e.h, x2 = e.x / e.w, y2 = e.y / e.h;
            for (const fr of p.fr) {
              if (fr.cut || fr.y < -0.05 || fr.y > 1.05) continue;
              if (segDist(fr.x, fr.y, x1, y1, x2, y2) < fr.r + 0.014) slice(p, fr, k, api);
            }
          }
        },
        step(p, k, W, frame, api) {
          tickPops(p);
          if (p.stun > 0) p.stun--;
          if (p.ncd > 0) p.ncd--;
          while (W.sched[p.ni] && W.sched[p.ni].f <= frame) { const s = W.sched[p.ni++]; p.fr.push({ t: s.t, x: s.x, y: 1.08, vx: s.vx, vy: s.vy, r: s.r, rot: frame * 0.05 }); }
          for (const fr of p.fr) { fr.x += fr.vx; fr.y += fr.vy; fr.vy += 0.00032; fr.rot += 0.06; }
          p.fr = p.fr.filter(fr => fr.y < 1.2 && !fr.cut);
          for (const o of p.fx) { o.x += o.vx || 0; o.y += o.vy || 0; o.vy += 0.0004; } // juice splash gravity
          p.trail = p.trail.filter(t => --t.l > 0);
          if (p.fx.length > 60) p.fx.splice(0, p.fx.length - 60);
          p.fx = p.fx.filter(t => --t.l > 0);
        },
        pack: p => ({ s: Math.round(p.score), c: p.crashes | 0 }),
        unpack: s => ({ score: Math.max(0, num(s.s, 0)), crashes: num(s.c, 0) | 0 }),
        draw(ctx, v, p, q, k, W, frame) {
          const w = v.w, h = v.h;
          // dojo: dark wood with subtle grain
          ctx.fillStyle = '#3a2a1a'; ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = 'rgba(0,0,0,.28)'; ctx.lineWidth = 1.5;
          for (let i = 0; i < 9; i++) { const gy = ((i * 53) % h); ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy + ((i % 3) - 1) * 4); ctx.stroke(); }
          ctx.fillStyle = 'rgba(255,255,255,.03)'; ctx.fillRect(0, 0, w, 6);
          ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fillRect(0, h - 26, w, 26);
          // fruits
          for (const fr of p.fr) {
            const x = fr.x * w, y = fr.y * h, r = fr.r * w;
            drawFruit(ctx, fr.t, x, y, r, fr.rot, frame);
          }
          // splash particles in the fruit's colour
          for (const o of p.fx) { ctx.globalAlpha = Math.min(1, o.l / 26); ctx.fillStyle = o.col; ctx.beginPath(); ctx.arc(o.x * w, o.y * h, o.s * (1 - o.l / 60), 0, 7); ctx.fill(); }
          ctx.globalAlpha = 1;
          // slice trail: white, fading
          if (p.trail.length > 1) {
            ctx.lineCap = 'round'; ctx.lineWidth = 3.5;
            for (let i = 1; i < p.trail.length; i++) {
              ctx.globalAlpha = (p.trail[i].l / 22) * 0.85; ctx.strokeStyle = '#fff';
              ctx.beginPath(); ctx.moveTo(p.trail[i - 1].x * w, p.trail[i - 1].y * h); ctx.lineTo(p.trail[i].x * w, p.trail[i].y * h); ctx.stroke();
            }
            ctx.globalAlpha = 1;
          }
          // bomb stun: red flash + recovery ring
          if (p.stun > 0) {
            ctx.fillStyle = `rgba(255,40,30,${0.08 + 0.07 * Math.abs(Math.sin(frame * 0.3))})`; ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = '#fff'; ctx.font = 'bold 30px -apple-system'; ctx.textAlign = 'center'; ctx.fillText('💥', w / 2, h / 2 - 8);
            ctx.font = 'bold 12px -apple-system'; ctx.fillText(`stunned ${(p.stun / 60).toFixed(1)}s`, w / 2, h / 2 + 14);
          }
          drawPops(ctx, p, w / 2, h * 0.55);
          ctx.textAlign = 'left'; ctx.font = 'bold 13px -apple-system'; ctx.fillStyle = '#f8e8c8';
          ctx.fillText(p.sw >= 2 ? `combo ${p.sw}×` : 'slice!', 8, X.solo ? 36 : 20);
        },
      });
      // slice one object of the volley (bombs sting, naughty fruits dare the partner)
      function slice(p, fr, k, api) {
        fr.cut = 1;
        const x = fr.x, y = fr.y;
        if (fr.t === 'bomb') {
          api.crash(k); p.stun = 55; p.sw = 0;
          pop(p, '💥 bomb!', '#ff3b30');
          for (let i = 0; i < 10; i++) { const a = Math.random() * 6.28, v = 0.004 + Math.random() * 0.01; p.fx.push({ x, y, col: i % 2 ? '#ffd23f' : '#ff3b30', s: 3 + Math.random() * 3, l: 26, vx: Math.cos(a) * v, vy: Math.sin(a) * v }); }
          return;
        }
        p.sw++;
        const mul = p.sw >= 3 ? 2 : 1;
        p.score += FVAL[fr.t] * mul;
        if (p.sw === 3) pop(p, 'COMBO ×2!', '#ffd23f');
        for (let i = 0; i < 8; i++) { const a = Math.random() * 6.28, v = 0.003 + Math.random() * 0.008; p.fx.push({ x, y, col: juiceCol[fr.t], s: 2 + Math.random() * 3, l: 26, vx: Math.cos(a) * v, vy: Math.sin(a) * v }); }
        if ((fr.t === 'peach' || fr.t === 'cherry') && p.ncd <= 0) {
          p.ncd = 150;
          X.event(window.HM_FAMILY ? `${fr.t === 'peach' ? '🍑' : '🍒'} ${nm(k)} sliced the bonus fruit!` : `${fr.t === 'peach' ? '🍑' : '🍒'} ${nm(k)} sliced the naughty fruit! ${H().moment(H().other(k), 10)}`);
        }
      }
      // drawn glossy fruit (no emoji): apple, orange, watermelon, peach, cherry, bomb with a sparking fuse
      function drawFruit(ctx, t, x, y, r, rot, frame) {
        ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(rot) * 0.4);
        ctx.lineWidth = Math.max(1.2, r * 0.09); ctx.strokeStyle = 'rgba(0,0,0,.35)';
        const gloss = () => { ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(-r * 0.35, -r * 0.4, r * 0.18, 0, 7); ctx.fill(); };
        if (t === 'apple') {
          ctx.fillStyle = '#e74c3c'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.arc(r * 0.25, r * 0.3, r * 0.55, 0, 7); ctx.fill();
          ctx.fillStyle = '#6b4423'; ctx.fillRect(-r * 0.06, -r * 1.15, r * 0.12, r * 0.35);
          ctx.fillStyle = '#27ae60'; ctx.beginPath(); ctx.ellipse(r * 0.3, -r * 1.05, r * 0.32, r * 0.16, -0.5, 0, 7); ctx.fill();
          gloss();
        } else if (t === 'orange') {
          ctx.fillStyle = '#f39c12'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.stroke();
          ctx.fillStyle = 'rgba(211,124,32,.6)';
          for (let i = 0; i < 7; i++) { const a = i * 0.9; ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, r * 0.06, 0, 7); ctx.fill(); }
          ctx.fillStyle = '#27ae60'; ctx.beginPath(); ctx.arc(0, -r, r * 0.14, 0, 7); ctx.fill();
          gloss();
        } else if (t === 'melon') {
          ctx.fillStyle = '#2ecc71'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = '#145a32'; ctx.lineWidth = Math.max(2, r * 0.16);
          for (let i = 0; i < 4; i++) { const a = -1.57 + (i - 1.5) * 0.5; ctx.beginPath(); ctx.moveTo(Math.cos(a - 0.14) * r * 0.9, Math.sin(a - 0.14) * r * 0.9); ctx.quadraticCurveTo(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, Math.cos(a + 0.14) * r * 0.9, Math.sin(a + 0.14) * r * 0.9); ctx.stroke(); }
          ctx.lineWidth = Math.max(1.2, r * 0.09); ctx.strokeStyle = 'rgba(0,0,0,.35)';
          ctx.fillStyle = '#6b4423'; ctx.beginPath(); ctx.moveTo(-r * 0.05, -r * 1.2); ctx.quadraticCurveTo(r * 0.25, -r * 1.3, r * 0.3, -r * 1.05); ctx.lineTo(-r * 0.05, -r * 1.05); ctx.fill();
          gloss();
        } else if (t === 'peach') {
          ctx.fillStyle = '#ffb072'; ctx.beginPath(); ctx.arc(-r * 0.18, 0, r * 0.88, 0, 7); ctx.arc(r * 0.18, 0, r * 0.88, 0, 7); ctx.fill(); ctx.stroke();
          ctx.fillStyle = 'rgba(255,127,80,.5)'; ctx.beginPath(); ctx.arc(0, r * 0.15, r * 0.7, 0, 7); ctx.fill();
          ctx.strokeStyle = '#c96a2a'; ctx.lineWidth = Math.max(1, r * 0.07); ctx.beginPath(); ctx.moveTo(0, -r * 0.75); ctx.quadraticCurveTo(r * 0.12, -r * 0.3, 0, r * 0.2); ctx.stroke(); // the cleft
          ctx.fillStyle = '#27ae60'; ctx.beginPath(); ctx.ellipse(r * 0.35, -r * 0.95, r * 0.3, r * 0.14, -0.5, 0, 7); ctx.fill();
          gloss();
        } else if (t === 'cherry') {
          ctx.strokeStyle = '#6b4423'; ctx.lineWidth = Math.max(1.5, r * 0.12);
          ctx.beginPath(); ctx.moveTo(-r * 0.45, -r * 0.15); ctx.quadraticCurveTo(0, -r * 1.3, r * 0.3, -r * 1.05); ctx.moveTo(r * 0.45, -r * 0.15); ctx.quadraticCurveTo(r * 0.3, -r * 0.8, r * 0.3, -r * 1.05); ctx.stroke();
          ctx.lineWidth = Math.max(1.2, r * 0.09); ctx.strokeStyle = 'rgba(0,0,0,.35)';
          ctx.fillStyle = '#e74c8c'; ctx.beginPath(); ctx.arc(-r * 0.45, r * 0.25, r * 0.55, 0, 7); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.arc(r * 0.45, r * 0.25, r * 0.55, 0, 7); ctx.fill(); ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(-r * 0.6, r * 0.1, r * 0.1, 0, 7); ctx.arc(r * 0.3, r * 0.1, r * 0.1, 0, 7); ctx.fill();
        } else { // bomb: black orb with a sparking fuse
          ctx.fillStyle = '#15151a'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.arc(-r * 0.3, -r * 0.3, r * 0.35, 0, 7); ctx.fill();
          ctx.strokeStyle = '#6b4423'; ctx.lineWidth = Math.max(2, r * 0.14);
          ctx.beginPath(); ctx.moveTo(0, -r); ctx.quadraticCurveTo(r * 0.4, -r * 1.4, r * 0.1, -r * 1.6); ctx.stroke();
          const fx = r * 0.1, fy = -r * 1.6;
          ctx.fillStyle = frame % 6 < 3 ? '#ffd23f' : '#ff9f1c';
          ctx.beginPath(); ctx.arc(fx, fy, r * 0.16 + (frame % 4) * 0.4, 0, 7); ctx.fill();
          ctx.fillStyle = '#ff3b30'; ctx.beginPath(); ctx.arc(fx, fy, r * 0.07, 0, 7); ctx.fill();
        }
        ctx.restore();
      }
    },
    mark: () => '🍉',
  };

  window.HM_GAMES11 = { cross: hopRush, jump: skyHop, hoops: hoopsShow, fruit: fruitFrenzy };
})();
