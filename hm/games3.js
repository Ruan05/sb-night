// Hot Moves v3, part 3: PvP racers, original builds in the spirit of endless runners and hill-climb racers.
// Lane Rush (3-lane runner) and Hill Rush (physics hill-climb). Both phones race the same seeded course.
// Each phone simulates its own player; partners appear as ghosts. In one-phone mode the screen splits in two.
(function () {
  const H = () => window.HM;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mulberry = seed => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  // ---------------- shared race engine ----------------
  function race(el, X, o) {
    const { esc, nm, other, trig, moment } = H();
    el.innerHTML = `<div class="rthud" id="rhud"></div><div class="rtbox" id="rbox"></div><p class="muted small">${esc(X.solo ? o.soloHelp : o.help)}</p>`;
    const hud = el.querySelector('#rhud'), box = el.querySelector('#rbox');
    const c = document.createElement('canvas'); c.className = 'rtc'; c.style.touchAction = 'none'; box.appendChild(c);
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const aspect = X.solo ? o.soloAspect : o.aspect;
    let W = Math.min(el.clientWidth || 340, 480), Hh = W * aspect; const lim = window.innerHeight - 230; if (Hh > lim) { Hh = lim; W = Hh / aspect; }
    c.style.width = W + 'px'; c.style.height = Hh + 'px'; c.width = W * dpr; c.height = Hh * dpr;
    const ctx = c.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const world = o.world(mulberry(X.g.seed));
    const P = { h: o.player(), g: o.player() };
    const mine = X.solo ? ['h', 'g'] : [X.me];
    const vps = X.solo ? { g: { x: 0, y: 0, w: W, h: Hh / 2 }, h: { x: 0, y: Hh / 2, w: W, h: Hh / 2 } } : { [X.me]: { x: 0, y: 0, w: W, h: Hh } };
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
      if (!over && cd <= 0 && !X.paused()) o.input(P[s.k], 'up', { dx, dy, x: s.x - vps[s.k].x, w: vps[s.k].w });
    });
    c.addEventListener('pointercancel', e => { const s = ptr.get(e.pointerId); ptr.delete(e.pointerId); if (s) o.input(P[s.k], 'up', { dx: 0, dy: 0, x: s.x, w: vps[s.k].w, cancel: true }); });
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
      hud.innerHTML = `<span class="on">🔴 ${esc(nm('h'))} ${Math.round(P.h.score)}${P.h.crashes ? ' 💥' + P.h.crashes : ''}</span><span>⏱ ${tl}s</span><span class="on">${Math.round(P.g.score)}${P.g.crashes ? ' 💥' + P.g.crashes : ''} ${esc(nm('g'))} 🟡</span>`;
    }
    let id = 0, last = performance.now(), acc = 0, alive = true;
    const loopf = now => { if (!alive) return; acc += Math.min(100, now - last); last = now; let n = 0; while (acc >= 16.67 && n < 5) { update(); acc -= 16.67; n++; } draw(); id = requestAnimationFrame(loopf); };
    id = requestAnimationFrame(loopf);
    const iv = setInterval(() => { tickPause(); checkEnd(); }, 1000); // deadline check even when rAF is throttled
    return { onPeer, destroy() { alive = false; cancelAnimationFrame(id); clearInterval(iv); } };
  }
  const num = (v, d) => (v !== null && v !== '' && Number.isFinite(+v) ? +v : d);

  // ======================= LANE RUSH (3-lane runner) =======================
  const laneRush = {
    name: 'Lane Rush', emoji: '🏃', desc: 'PvP runner: swipe to dodge, tap to jump. 60 s. Crash = strip.', rt: true,
    init(g) { g.seed = H().rnd(1e9); },
    mount(el, X) {
      return race(el, X, {
        dur: 60, aspect: 1.35, soloAspect: 1.5, crashCost: 60,
        help: 'Swipe left/right to switch lanes, tap or swipe up to jump. Hearts = points.',
        soloHelp: 'Top half: 🟡 · bottom half: 🔴. Swipe in your half to switch lanes, tap to jump.',
        world(rand) {
          const rows = [];
          for (let z = 30, i = 0; i < 600; i++) {
            const pat = rand();
            const free = Math.floor(rand() * 3);
            const row = { z, ob: [], hearts: [] };
            for (let l = 0; l < 3; l++) {
              if (l === free) continue;
              if (pat < 0.35) row.ob.push({ l, t: 'low' });
              else if (pat < 0.75) { if (rand() < 0.6) row.ob.push({ l, t: 'block' }); }
              else row.ob.push({ l, t: rand() < 0.5 ? 'low' : 'block' });
            }
            for (let k = 0; k < 3; k++) row.hearts.push({ l: free, z: z - 6 + k * 3 });
            rows.push(row);
            z += 16 + rand() * 10 - Math.min(6, i * 0.05);
          }
          return rows;
        },
        player: () => ({ lane: 1, x: 1, y: 0, vy: 0, z: 0, v: 0.32, score: 0, crashes: 0, inv: 0, hearts: 0, got: {} }),
        input(p, kind, e) {
          if (kind === 'up') {
            if (e.cancel) return;
            if (Math.abs(e.dx) > 24 && Math.abs(e.dx) > Math.abs(e.dy)) p.lane = clamp(p.lane + (e.dx > 0 ? 1 : -1), 0, 2);
            else if (p.y <= 0.001) p.vy = 0.24;
          }
        },
        step(p, k, rows, frame, api) {
          p.v = 0.32 + Math.min(0.28, frame * 0.00008);
          p.z += p.v; p.score += p.v * 0.5;
          p.x += (p.lane - p.x) * 0.3;
          if (p.y > 0 || p.vy > 0) { p.y += p.vy; p.vy -= 0.018; if (p.y <= 0) { p.y = 0; p.vy = 0; } }
          for (const r of rows) {
            if (r.z > p.z + 2) break; if (r.z < p.z - 2) continue;
            for (const h of r.hearts) {
              const key = r.z + ':' + h.z;
              if (!p.got[key] && Math.abs(h.z - p.z) < 0.9 && Math.round(p.x) === h.l && p.y < 1.2) {
                p.got[key] = 1; p.hearts++; p.score += 10;
                if (p.hearts % 15 === 0) api.reward(k, `💖 ${H().nm(k)} grabbed ${p.hearts} hearts!`);
              }
            }
            if (p.inv > 0) continue;
            for (const ob of r.ob) {
              if (Math.abs(r.z - p.z) < 0.7 && Math.abs(p.x - ob.l) < 0.45 && (ob.t === 'block' || p.y < 0.9)) { api.crash(k); return; }
            }
          }
        },
        pack: p => ({ x: Math.round(p.x * 100) / 100, y: Math.round(p.y * 100) / 100, z: Math.round(p.z * 10) / 10, s: Math.round(p.score), c: p.crashes, i: p.inv }),
        unpack: s => ({ x: num(s.x, 1), y: num(s.y, 0), z: num(s.z, 0), score: num(s.s, 0), crashes: num(s.c, 0) | 0, inv: num(s.i, 0) }),
        draw(ctx, v, p, q, k, rows) {
          const w = v.w, h = v.h, hz = h * 0.28, laneW = w * 0.3;
          const g = ctx.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, '#1b0630'); g.addColorStop(1, '#ff2d8a'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, hz);
          ctx.fillStyle = '#16061f'; ctx.fillRect(0, hz, w, h - hz);
          const proj = (lane, d, yy) => { const s = 1 / (1 + d * 0.09); return [w / 2 + (lane - 1) * laneW * s, hz + (h - hz) * s - yy * h * 0.18 * s, s]; };
          ctx.strokeStyle = 'rgba(255,45,149,.6)'; ctx.lineWidth = 2;
          for (const L of [-0.5, 0.5, 1.5, 2.5]) { const [x1, y1] = proj(L, 0, 0), [x2, y2] = proj(L, 60, 0); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
          for (let m = 0; m < 12; m++) { const d = ((m * 5 - (p.z % 5)) + 60) % 60; const [xa, ya] = proj(-0.5, d, 0), [xb] = proj(2.5, d, 0); ctx.strokeStyle = 'rgba(255,45,149,.18)'; ctx.beginPath(); ctx.moveTo(xa, ya); ctx.lineTo(xb, ya); ctx.stroke(); }
          const items = [];
          for (const r of rows) {
            const d = r.z - p.z; if (d < -1) continue; if (d > 55) break;
            for (const ob of r.ob) items.push({ d, draw: () => { const [x, y, s] = proj(ob.l, d, 0), bw = laneW * 0.8 * s, bh = (ob.t === 'block' ? 0.95 : 0.35) * h * 0.4 * s; ctx.fillStyle = ob.t === 'block' ? '#7a1fff' : '#ff9f1c'; ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 12; ctx.fillRect(x - bw / 2, y - bh, bw, bh); ctx.shadowBlur = 0; } });
            for (const hh of r.hearts) { const dd = hh.z - p.z; if (dd < -1 || dd > 55 || p.got[r.z + ':' + hh.z]) continue; items.push({ d: dd, draw: () => { const [x, y, s] = proj(hh.l, dd, 0.6); ctx.font = `${Math.max(8, 30 * s)}px serif`; ctx.textAlign = 'center'; ctx.fillText('💖', x, y); } }); }
          }
          if (q && Math.abs(q.z - p.z) < 50) items.push({ d: q.z - p.z, draw: () => { const [x, y, s] = proj(q.x, q.z - p.z, q.y); ctx.globalAlpha = 0.45; runner(ctx, x, y, s * 1.2, k === 'h' ? '#ffd23f' : '#ff2d55'); ctx.globalAlpha = 1; } });
          items.sort((a, b) => b.d - a.d).forEach(it => it.draw());
          const [px, py] = proj(p.x, 0.5, p.y);
          if (!(p.inv > 0 && Math.floor(p.inv / 6) % 2)) runner(ctx, px, py, 1.15, k === 'h' ? '#ff2d55' : '#ffd23f');
        },
      });
      function runner(ctx, x, y, s, col) {
        ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 14;
        ctx.beginPath(); ctx.arc(x, y - 52 * s, 9 * s, 0, 7); ctx.fill();
        ctx.fillRect(x - 8 * s, y - 42 * s, 16 * s, 24 * s);
        ctx.fillRect(x - 8 * s, y - 18 * s, 6 * s, 18 * s); ctx.fillRect(x + 2 * s, y - 18 * s, 6 * s, 18 * s);
        ctx.shadowBlur = 0;
      }
    },
    mark: () => '🏃',
  };

  // ======================= HILL RUSH (hill-climb racer) =======================
  const hillRush = {
    name: 'Hill Rush', emoji: '🏎️', desc: 'PvP hill-climb: hold GAS / BRAKE, don’t flip. Farthest in 60 s wins.', rt: true,
    init(g) { g.seed = H().rnd(1e9); },
    mount(el, X) {
      const G = 0.012;
      return race(el, X, {
        dur: 60, aspect: 0.95, soloAspect: 1.5, crashCost: 25,
        help: 'Hold the right side for GAS, left side for BRAKE. Lean in the air with gas/brake. Don’t land on your roof!',
        soloHelp: 'Each half has its own pedals: left = BRAKE, right = GAS. 🟡 top, 🔴 bottom.',
        world(rand) {
          const amps = [], N = 6;
          for (let i = 0; i < N; i++) amps.push([rand() * 6.28, 0.6 + rand() * 1.4, 18 + rand() * 60]);
          const h = x => { let y = 0; const grow = Math.min(1, x / 400) * 0.8 + 0.2; for (const [ph, a, l] of amps) y += Math.sin(x / l + ph) * a * grow * (l / 30); return y + Math.min(x, 1200) * 0.01; };
          const cans = []; for (let x = 120; x < 5000; x += 110 + rand() * 60) cans.push(x);
          return { h, cans };
        },
        player: () => ({ x: 4, y: 0, vx: 0, vy: 0, a: 0, va: 0, v: 0, ground: true, gas: 0, brake: 0, score: 0, crashes: 0, inv: 0, fuel: 100, check: 4, ms: 100, got: {} }),
        input(p, kind, e) {
          if (kind === 'down') { if (e.x > e.w / 2) p.gas = 1; else p.brake = 1; }
          if (kind === 'up') { if (e.x > e.w / 2) p.gas = 0; else p.brake = 0; }
        },
        step(p, k, W, frame, api) {
          const th = (p.fuel > 0 ? p.gas : 0) - p.brake;
          if (p.gas && p.fuel > 0) p.fuel -= 0.06;
          const slope = Math.atan((W.h(p.x + 0.5) - W.h(p.x - 0.5)));
          if (p.ground) {
            p.v += th * 0.0042 - Math.sin(slope) * G * 0.55; p.v *= 0.992; p.v = clamp(p.v, -0.25, 0.6);
            p.a += (slope - p.a) * 0.35;
            const nx = p.x + p.v * Math.cos(slope), ny = W.h(nx);
            const balY = p.y + p.v * Math.sin(slope) - G;
            if (balY > ny + 0.05 && p.v > 0.15) { p.ground = false; p.vx = p.v * Math.cos(slope); p.vy = p.v * Math.sin(slope); p.x = nx; p.y = balY; }
            else { p.x = nx; p.y = ny; }
          } else {
            p.vy -= G; p.x += p.vx; p.y += p.vy;
            p.va += th * 0.0035; p.va *= 0.97; p.a += p.va;
            const gy = W.h(p.x);
            if (p.y <= gy) {
              const sl = Math.atan(W.h(p.x + 0.5) - W.h(p.x - 0.5));
              let diff = ((p.a - sl) % 6.283 + 9.42) % 6.283 - 3.14;
              p.y = gy; p.ground = true; p.va = 0;
              if (Math.abs(diff) > 1.25 && p.inv <= 0) { api.crash(k); p.x = p.check; p.y = W.h(p.x); p.v = 0; p.a = 0; return; }
              p.v = p.vx * Math.cos(sl) + p.vy * Math.sin(sl); p.a = sl;
            }
          }
          for (const cx of W.cans) { if (cx > p.x + 2) break; if (!p.got[cx] && Math.abs(cx - p.x) < 1.2) { p.got[cx] = 1; p.fuel = 100; } }
          if (p.x > p.ms) { api.reward(k, `🏁 ${H().nm(k)} passed ${p.ms} m!`); p.ms += 100; }
          if (p.ground) p.check = Math.max(p.check, p.x - 3);
          p.score = Math.max(p.score, p.x - 4);
        },
        pack: p => ({ x: Math.round(p.x * 100) / 100, y: Math.round(p.y * 100) / 100, a: Math.round(p.a * 100) / 100, s: Math.round(p.score), c: p.crashes }),
        unpack: s => ({ x: num(s.x, 0), y: num(s.y, 0), a: num(s.a, 0), score: num(s.s, 0), crashes: num(s.c, 0) | 0 }),
        draw(ctx, v, p, q, k, W) {
          const w = v.w, h = v.h, S = Math.min(w, h * 1.3) / 22;
          const cx = p.x - 6, cy = p.y + 3;
          const sx = x => (x - cx) * S, sy = y => h * 0.62 - (y - p.y) * S;
          const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2b0b3f'); g.addColorStop(1, '#ff5f6d'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < 6; i++) { const mx = ((i * 120 - p.x * S * 0.2) % (w + 120) + w + 120) % (w + 120) - 60; ctx.beginPath(); ctx.moveTo(mx - 70, h); ctx.lineTo(mx, h * 0.45); ctx.lineTo(mx + 70, h); ctx.fill(); }
          ctx.fillStyle = '#2e1140'; ctx.strokeStyle = '#ff2d95'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(0, h);
          for (let px = 0; px <= w; px += 4) { const x = cx + px / S; ctx.lineTo(px, sy(W.h(x))); }
          ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
          ctx.beginPath(); for (let px = 0; px <= w; px += 4) { const x = cx + px / S; px ? ctx.lineTo(px, sy(W.h(x))) : ctx.moveTo(px, sy(W.h(x))); } ctx.stroke();
          ctx.font = `${S * 1.4}px serif`; ctx.textAlign = 'center';
          for (const fx of W.cans) { if (fx < cx - 2) continue; if (fx > cx + w / S + 2) break; if (!p.got[fx]) ctx.fillText('⛽', sx(fx), sy(W.h(fx)) - S * 0.3); }
          for (let m = Math.ceil(cx / 100) * 100; m < cx + w / S; m += 100) { ctx.fillStyle = '#fff'; ctx.fillRect(sx(m), sy(W.h(m)) - S * 3, 2, S * 3); ctx.font = `bold ${S * 0.8}px -apple-system`; ctx.fillText(m + 'm', sx(m), sy(W.h(m)) - S * 3.2); }
          if (q) { ctx.globalAlpha = 0.4; car(ctx, sx(q.x), sy(q.y), q.a, S, k === 'h' ? '#ffd23f' : '#ff2d55'); ctx.globalAlpha = 1; }
          if (!(p.inv > 0 && Math.floor(p.inv / 6) % 2)) car(ctx, sx(p.x), sy(p.y), p.a, S, k === 'h' ? '#ff2d55' : '#ffd23f');
          ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(8, h - 16, 80, 8); ctx.fillStyle = p.fuel > 25 ? '#3ddc84' : '#ff3b30'; ctx.fillRect(8, h - 16, 80 * Math.max(0, p.fuel) / 100, 8);
          ctx.fillStyle = p.brake ? 'rgba(255,59,48,.35)' : 'rgba(255,255,255,.08)'; ctx.fillRect(0, h - 56, w / 2 - 4, 40);
          ctx.fillStyle = p.gas ? 'rgba(61,220,132,.35)' : 'rgba(255,255,255,.08)'; ctx.fillRect(w / 2 + 4, h - 56, w / 2 - 4, 40);
          ctx.fillStyle = '#fff'; ctx.font = 'bold 13px -apple-system'; ctx.fillText('BRAKE', w / 4, h - 31); ctx.fillText('GAS', w * 3 / 4, h - 31);
        },
      });
      function car(ctx, x, y, a, S, col) {
        ctx.save(); ctx.translate(x, y); ctx.rotate(-a);
        ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 10;
        ctx.fillRect(-S * 1.6, -S * 1.5, S * 3.2, S * 0.9); ctx.fillRect(-S * 0.8, -S * 2.2, S * 1.4, S * 0.8);
        ctx.shadowBlur = 0; ctx.fillStyle = '#111';
        ctx.beginPath(); ctx.arc(-S * 1.05, -S * 0.5, S * 0.55, 0, 7); ctx.arc(S * 1.05, -S * 0.5, S * 0.55, 0, 7); ctx.fill();
        ctx.fillStyle = '#ffd6e0'; ctx.beginPath(); ctx.arc(-S * 0.1, -S * 2.6, S * 0.35, 0, 7); ctx.fill();
        ctx.restore();
      }
    },
    mark: () => '🏎️',
  };


  // ======================= WIGGLE WARS (Worms-style artillery) =======================
  const WN = 240, WAT = 0.93, ER = 0.075, WGR = 0.00045;
  function wTerrain(rand) {
    const ph = [rand() * 6, rand() * 6, rand() * 6], t = [];
    for (let i = 0; i < WN; i++) { const x = i / WN; t.push(0.55 + Math.sin(x * 6 + ph[0]) * 0.1 + Math.sin(x * 13 + ph[1]) * 0.05 + Math.sin(x * 29 + ph[2]) * 0.02 + (x < 0.04 || x > 0.96 ? 0.3 : 0)); }
    return t;
  }
  const gAt = (T, x) => T[clamp(Math.floor(x * WN), 0, WN - 1)];
  function wSim(Wd, wpn, ang, pow) {
    const T = Wd.t.slice(), worms = JSON.parse(JSON.stringify(Wd.worms));
    const k = Wd.turn, me = worms[k][Wd.wi[k]];
    let x = me.x, y = me.y - 0.04, vx = Math.cos(ang) * pow * 0.03, vy = Math.sin(ang) * pow * 0.03;
    const frames = []; let boom = null, fuse = wpn === 'gren' ? 200 : 9999;
    for (let s = 0; s < 1600; s++) {
      vy += WGR; if (wpn === 'baz') vx += Wd.wind * 0.00002;
      x += vx; y += vy; fuse--;
      if (s % 2 === 0) frames.push([x, y]);
      if (x < -0.05 || x > 1.05 || y > 1.05) break;
      let hitWorm = false;
      for (const kk of ['h', 'g']) for (const w of worms[kk]) if (w.alive && !(w === me && s < 12) && (w.x - x) ** 2 + (w.y - 0.015 - y) ** 2 < 0.0004) hitWorm = true;
      if (y >= gAt(T, x) || hitWorm) {
        if (wpn === 'gren' && !hitWorm && fuse > 0) { y = gAt(T, x) - 0.002; vy = -Math.abs(vy) * 0.45; vx *= 0.7; continue; }
        boom = [x, y]; break;
      }
      if (fuse <= 0) { boom = [x, y]; break; }
    }
    const deaths = [];
    if (boom) {
      for (let i = 0; i < WN; i++) { const cx = (i + 0.5) / WN, dx = cx - boom[0]; if (Math.abs(dx) < ER) { const low = boom[1] + Math.sqrt(ER * ER - dx * dx); if (T[i] < low) T[i] = Math.min(1.2, low); } }
      for (const kk of ['h', 'g']) worms[kk].forEach((w, i) => {
        if (!w.alive) return;
        const d = Math.hypot(w.x - boom[0], w.y - 0.015 - boom[1]);
        if (d < 0.12) { w.hp -= Math.round(55 * (1 - d / 0.12)); w.x = clamp(w.x + Math.sign(w.x - boom[0] || 1) * (0.12 - d) * 0.4, 0.01, 0.99); }
      });
    }
    for (const kk of ['h', 'g']) worms[kk].forEach((w, i) => {
      if (!w.alive) return;
      w.y = gAt(T, w.x);
      if (w.hp <= 0 || w.y >= (Number.isFinite(Wd.wat) ? Wd.wat : WAT)) { w.alive = false; w.hp = 0; deaths.push([kk, i]); }
    });
    return { T, worms, frames, boom, deaths };
  }
  const wiggle = {
    name: 'Wiggle Wars', emoji: '🪱', desc: 'Worms-style artillery. Bazooka & grenade, wind, 2 worms each. Every kill costs.', rt: true,
    init(g) { g.seed = H().rnd(1e9); },
    mount(el, X) {
      const { esc, nm, other, trig, rnd } = H();
      el.innerHTML = `<div class="rthud" id="whud"></div><div class="rtbox" id="wbox"></div>
        <div class="seg wctl" id="wctl"><button class="chip" data-w="l">◀ Walk</button><button class="chip" data-w="baz">🚀 Bazooka</button><button class="chip" data-w="gren">💣 Grenade</button><button class="chip" data-w="r">Walk ▶</button></div><p class="muted small" id="wmsg"></p>`;
      const hud = el.querySelector('#whud'), msgEl = el.querySelector('#wmsg'), ctlEl = el.querySelector('#wctl');
      const c = document.createElement('canvas'); c.className = 'rtc'; c.style.touchAction = 'none'; el.querySelector('#wbox').appendChild(c);
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      let Wpx = Math.min(el.clientWidth || 340, 520), Hpx = Wpx * 0.8; const lim = window.innerHeight - 290; if (Hpx > lim) { Hpx = lim; Wpx = Hpx / 0.8; }
      c.style.width = Wpx + 'px'; c.style.height = Hpx + 'px'; c.width = Wpx * dpr; c.height = Hpx * dpr;
      const ctx = c.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const rand = mulberry(X.g.seed);
      let W = null;
      if (X.isHost) {
        const t = wTerrain(rand);
        const spots = [0.12, 0.36, 0.62, 0.86].sort(() => rand() - 0.5);
        const mk = x => ({ x, y: gAt(t, x), hp: 100, alive: true });
        W = { t, worms: { h: [mk(spots[0]), mk(spots[1])], g: [mk(spots[2]), mk(spots[3])] }, turn: X.g.turn, wi: { h: 0, g: 0 }, wind: Math.round((rand() - 0.5) * 20), wpn: 'baz', steps: 0, msg: 'Drag back from anywhere to aim, release to fire.', wat: WAT, shots: 0, sd: 0, seq: 0 };
      }
      const TURN = 30000, r4 = v => Math.round(v * 1e4) / 1e4;
      let anim = null, pend = null, aim = null, over = false, dl = Date.now() + TURN, pz = 0;
      const wat = () => (W && Number.isFinite(W.wat) ? W.wat : WAT);
      const tleft = () => Math.max(0, Math.ceil((dl - (pz || Date.now())) / 1000));
      const sync = () => { if (X.isHost && W) { W.seq = (W.seq | 0) + 1; W.tleft = tleft(); X.send({ t: 'ww', W }); } };
      const setW = nw => { W = nw; if (Number.isFinite(+W.tleft)) dl = Date.now() + W.tleft * 1000; };
      sync(); const rs = setInterval(() => { if (!anim) sync(); }, 3000);
      const myTurn = () => W && !anim && !over && !X.paused() && (X.solo || W.turn === X.me);
      const cur = () => W.worms[W.turn][W.wi[W.turn]];
      const deathMsg = kk => X.event(`💀 ${nm(kk)}’s worm got blown up! ${trig('sunk', kk)}`);
      function won() {
        const hl = W.worms.h.some(w => w.alive), gl = W.worms.g.some(w => w.alive);
        if (hl && gl) return false;
        over = true; sync(); paintHud(); X.end(!hl && !gl ? 'draw' : hl ? 'h' : 'g'); return true;
      }
      function nextTurn() {
        const k = other(W.turn);
        const alive = W.worms[k].map((w, i) => (w.alive ? i : -1)).filter(i => i >= 0);
        if (!alive.length) return;
        W.wi[k] = alive[(alive.indexOf(W.wi[k]) + 1) % alive.length] ?? alive[0];
        if (!W.worms[k][W.wi[k]].alive) W.wi[k] = alive[0];
        W.turn = k; W.steps = 0; W.wind = Math.round((rnd(1000) / 1000 - 0.5) * 20); dl = Date.now() + TURN;
      }
      function act(a) {
        if (!X.isHost) { X.send({ t: 'wa', a }); return; }
        if (anim || !W || over) return;
        if (a.k === 'wpn') { W.wpn = a.w === 'gren' ? 'gren' : 'baz'; sync(); paintHud(); return; }
        if (a.k === 'walk') {
          if (W.steps >= 12) return; const w = cur(); const nx = clamp(w.x + (a.d > 0 ? 0.012 : -0.012), 0.02, 0.98);
          if (gAt(W.t, nx) > w.y - 0.03) {
            w.x = nx; w.y = gAt(W.t, nx); W.steps++;
            if (w.y >= wat()) { w.alive = false; w.hp = 0; deathMsg(W.turn); if (won()) return; W.msg = 'Splash!'; nextTurn(); }
          }
          sync(); paintHud(); return;
        }
        if (a.k === 'fire') {
          const ang = +a.ang || 0, pow = clamp(+a.pow || 0, 0.1, 1);
          const sim = wSim(W, W.wpn, ang, pow); // wSim copies W, never mutates it
          X.send({ t: 'wanim', seq: W.seq | 0, frames: sim.frames.filter((_, i) => i % 2 === 0).map(f => [r4(f[0]), r4(f[1])]), boom: sim.boom && sim.boom.map(r4), T: sim.T.map(r4), worms: { h: sim.worms.h.map(w => ({ ...w, x: r4(w.x), y: r4(w.y) })), g: sim.worms.g.map(w => ({ ...w, x: r4(w.x), y: r4(w.y) })) } });
          anim = { frames: sim.frames, i: 0, sp: 1, boom: sim.boom, done: () => resolve(sim) };
        }
      }
      function resolve(sim) {
        W.t = sim.T; W.worms = sim.worms; W.shots = (W.shots | 0) + 1;
        const deaths = sim.deaths.slice();
        if (W.shots > 10) { // sudden death: the water rises every shot
          W.wat = Math.max(0.2, wat() - 0.02);
          if (!W.sd) { W.sd = 1; X.event('🌊 Sudden death — the water is rising!'); }
          for (const kk of ['h', 'g']) W.worms[kk].forEach((w, i) => { if (w.alive && w.y >= W.wat) { w.alive = false; w.hp = 0; deaths.push([kk, i]); } });
        }
        for (const [kk] of deaths) deathMsg(kk);
        if (won()) return;
        W.msg = deaths.length ? '' : sim.boom ? 'Boom!' : 'Missed!';
        nextTurn(); sync(); paintHud();
      }
      function onPeer(d) {
        if (X.isHost) { if (d.t === 'wa' && d.a && W.turn === 'g') act(d.a); return; }
        if (d.t === 'ww' && d.W) { if (anim) pend = d.W; else { setW(d.W); paintHud(); } }
        if (d.t === 'wanim' && Array.isArray(d.frames)) {
          pend = null; const seq = +d.seq | 0;
          anim = { frames: d.frames, i: 0, sp: 0.5, boom: Array.isArray(d.boom) ? d.boom : null, done: () => {
            if (W) { if (Array.isArray(d.T)) W.t = d.T; if (d.worms && d.worms.h && d.worms.g) W.worms = d.worms; }
            if (pend && (pend.seq | 0) > seq) setW(pend);
            pend = null; paintHud();
          } };
        }
      }
      const tm = setInterval(() => { // turn timer
        if (!W || over) return;
        if (X.paused()) { if (!pz) pz = Date.now(); return; } if (pz) { dl += Date.now() - pz; pz = 0; }
        if (X.isHost && !anim && Date.now() >= dl) { const tp = W.turn; aim = null; W.msg = 'Too slow!'; nextTurn(); sync(); X.event('⏱ Too slow! ' + H().moment(tp, 10)); }
        paintHud();
      }, 1000);
      ctlEl.addEventListener('click', e => {
        const b = e.target.closest('[data-w]'); if (!b || !myTurn()) return;
        const v = b.dataset.w;
        if (v === 'l' || v === 'r') act({ k: 'walk', d: v === 'r' ? 1 : -1 }); else act({ k: 'wpn', w: v });
      });
      const pt = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
      c.addEventListener('pointerdown', e => { if (!myTurn()) return; c.setPointerCapture(e.pointerId); aim = { s: pt(e), e: pt(e) }; });
      c.addEventListener('pointermove', e => { if (aim) aim.e = pt(e); });
      c.addEventListener('pointerup', () => {
        if (!aim) return; const dx = aim.s[0] - aim.e[0], dy = (aim.s[1] - aim.e[1]) * 0.8, len = Math.hypot(dx, dy); aim = null;
        if (len < 0.03 || !myTurn()) return;
        act({ k: 'fire', ang: Math.atan2(dy, dx), pow: clamp(len / 0.45, 0.1, 1) });
      });
      function paintHud() {
        if (!W) { hud.textContent = 'Digging in…'; return; }
        const hp = k => W.worms[k].map(w => (w.alive ? w.hp : '☠')).join(' / ');
        hud.innerHTML = `<span class="${W.turn === 'h' ? 'on' : ''}">🔴 ${esc(nm('h'))} ${hp('h')}</span><span>💨 ${W.wind > 0 ? '→' : W.wind < 0 ? '←' : '·'}${Math.abs(W.wind)} · ⏱ ${anim ? '…' : tleft() + 's'}</span><span class="${W.turn === 'g' ? 'on' : ''}">${hp('g')} ${esc(nm('g'))} 🟡</span>`;
        msgEl.textContent = anim ? '…' : (myTurn() ? `${X.solo ? nm(W.turn) + '’s' : 'Your'} turn — ${W.wpn === 'gren' ? '💣 grenade' : '🚀 bazooka'} · walk ${12 - W.steps} left` : `${nm(W.turn)} is aiming…`) + (W.msg ? ' · ' + W.msg : '');
        ctlEl.querySelectorAll('[data-w]').forEach(b => { b.classList.toggle('sel', b.dataset.w === W.wpn); b.disabled = !myTurn(); });
      }
      function draw() {
        const w = Wpx, h = Hpx;
        const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1d0835'); g.addColorStop(1, '#8a1f5c'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        if (!W) return;
        ctx.fillStyle = '#4a1a3a'; ctx.beginPath(); ctx.moveTo(0, h);
        W.t.forEach((y, i) => ctx.lineTo((i / WN) * w, y * h)); ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#ff7ab0'; ctx.lineWidth = 3; ctx.beginPath(); W.t.forEach((y, i) => (i ? ctx.lineTo((i / WN) * w, y * h) : ctx.moveTo(0, y * h))); ctx.stroke();
        ctx.fillStyle = 'rgba(40,120,255,.55)'; const tt = performance.now() / 600; ctx.beginPath(); ctx.moveTo(0, h); for (let x = 0; x <= w; x += 8) ctx.lineTo(x, wat() * h + Math.sin(x / 20 + tt) * 3); ctx.lineTo(w, h); ctx.fill();
        for (const k of ['h', 'g']) W.worms[k].forEach((wm, i) => {
          if (!wm.alive) { ctx.font = '16px serif'; ctx.textAlign = 'center'; ctx.fillText('🪦', wm.x * w, Math.min(wm.y, wat()) * h - 2); return; }
          const x = wm.x * w, y = wm.y * h, col = k === 'h' ? '#ff4d6d' : '#ffd23f';
          const active = W.turn === k && W.wi[k] === i;
          ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = active ? 14 : 0;
          ctx.beginPath(); ctx.ellipse(x, y - 9, 6, 9, 0, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - 2, y - 13, 2.2, 0, 7); ctx.arc(x + 2.5, y - 13, 2.2, 0, 7); ctx.fill();
          ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(x - 2, y - 13, 1, 0, 7); ctx.arc(x + 2.5, y - 13, 1, 0, 7); ctx.fill();
          ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(x - 12, y - 26, 24, 4); ctx.fillStyle = col; ctx.fillRect(x - 12, y - 26, 24 * wm.hp / 100, 4);
          if (active && !anim) { ctx.fillStyle = '#fff'; ctx.font = 'bold 11px -apple-system'; ctx.textAlign = 'center'; ctx.fillText('▼', x, y - 30); }
        });
        if (anim) {
          const f = anim.frames[Math.min(Math.floor(anim.i), anim.frames.length - 1)];
          if (f) { ctx.fillStyle = '#fff'; ctx.shadowColor = '#ffde59'; ctx.shadowBlur = 12; ctx.beginPath(); ctx.arc(f[0] * w, f[1] * h, 4, 0, 7); ctx.fill(); ctx.shadowBlur = 0; }
          if (anim.i >= anim.frames.length - 1 && anim.boom) { ctx.fillStyle = 'rgba(255,180,60,.8)'; ctx.beginPath(); ctx.arc(anim.boom[0] * w, anim.boom[1] * h, ER * w * Math.max(0.1, 1 + (anim.i - anim.frames.length) / anim.sp * 0.02), 0, 7); ctx.fill(); }
        }
        if (aim && W) {
          const wm = cur(), dx = aim.s[0] - aim.e[0], dy = (aim.s[1] - aim.e[1]) * 0.8, len = Math.hypot(dx, dy);
          if (len > 0.01) { const pw = clamp(len / 0.45, 0.1, 1); ctx.setLineDash([5, 5]); ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(wm.x * w, wm.y * h - 12); ctx.lineTo(wm.x * w + dx / len * 60 * pw, wm.y * h - 12 + dy / len * 60 * pw / 0.8 * 0.8); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = `hsl(${120 - pw * 120},90%,55%)`; ctx.fillRect(8, h - 12, (w - 16) * pw, 5); }
        }
      }
      let id = 0, alive = true, last = performance.now(), acc = 0;
      const loopf = now => { if (!alive) return; acc += Math.min(100, now - last); last = now; while (acc >= 16.67) { if (anim) { anim.i += anim.sp; if (anim.i >= anim.frames.length + 18 * anim.sp) { const d = anim.done; anim = null; d(); } } acc -= 16.67; } draw(); id = requestAnimationFrame(loopf); };
      id = requestAnimationFrame(loopf); paintHud();
      return { onPeer, destroy() { alive = false; cancelAnimationFrame(id); clearInterval(rs); clearInterval(tm); } };
    },
    mark: () => '🪱',
  };

  window.HM_GAMES3 = { lane: laneRush, hill: hillRush, worms: wiggle };
})();
