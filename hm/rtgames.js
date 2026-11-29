// Hot Moves v3: Ludo XXX (turn-based), 8-Ball Pool, Air Hockey and Night Flight (real-time).
// Loaded before game.js, which merges window.HM_GAMES into its game list and exposes helpers on window.HM.
// Real-time games (rt: true) implement mount(el, ctx) and return { destroy, onPeer }.
(function () {
  const H = () => window.HM;
  const mulberry = seed => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function makeCanvas(el, aspect, maxH) {
    const c = document.createElement('canvas');
    c.className = 'rtc';
    el.appendChild(c);
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const fit = () => {
      let w = Math.min(el.clientWidth || 340, 520), h = w * aspect;
      const lim = maxH || (window.innerHeight - 230);
      if (h > lim) { h = lim; w = h / aspect; }
      c.style.width = w + 'px'; c.style.height = h + 'px';
      c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
      c._w = w; c._h = h;
      c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    fit();
    return { c, ctx: c.getContext('2d'), fit };
  }
  function loop(fn) {
    let id = 0, alive = true, last = performance.now(), acc = 0;
    const step = 1000 / 60;
    const f = now => {
      if (!alive) return;
      acc += Math.min(100, now - last); last = now;
      let n = 0;
      while (acc >= step && n < 5) { fn.update(); acc -= step; n++; }
      fn.draw();
      id = requestAnimationFrame(f);
    };
    id = requestAnimationFrame(f);
    return () => { alive = false; cancelAnimationFrame(id); };
  }

  // ======================= LUDO XXX =======================
  // 52-cell track on a 15×15 board. h = red (starts at index 0), g = gold (starts at index 26). Two tokens each.
  const PATH = [];
  (() => {
    const add = (r, c) => PATH.push([r, c]);
    for (let c = 1; c <= 5; c++) add(6, c);
    for (let r = 5; r >= 0; r--) add(r, 6);
    add(0, 7); add(0, 8);
    for (let r = 1; r <= 5; r++) add(r, 8);
    for (let c = 9; c <= 14; c++) add(6, c);
    add(7, 14); add(8, 14);
    for (let c = 13; c >= 9; c--) add(8, c);
    for (let r = 9; r <= 14; r++) add(r, 8);
    add(14, 7); add(14, 6);
    for (let r = 13; r >= 9; r--) add(r, 6);
    for (let c = 5; c >= 0; c--) add(8, c);
    add(7, 0); add(6, 0);
  })();
  const START = { h: 0, g: 26 };
  const HOMECOL = { h: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]], g: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]] };
  const YARD = { h: [[2, 2], [3, 3]], g: [[11, 11], [12, 12]] };
  const SAFE = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
  const SPICY = new Set([4, 11, 17, 23, 30, 37, 43, 49]);
  const FIN = 56;
  const absOf = (k, p) => (START[k] + p) % 52;
  function ludoCell(k, p, i) {
    if (p < 0) return YARD[k][i];
    if (p <= 50) return PATH[absOf(k, p)];
    if (p < FIN) return HOMECOL[k][p - 51];
    return [7, 7];
  }
  function ludoMovable(g, k, d) {
    const allYard = g.tok[k].every(p => p < 0);
    const canExit = d >= 5 || (allYard && g.fails[k] >= 2);
    return g.tok[k].map((p, i) => ((p < 0 && canExit) || (p >= 0 && p < FIN && p + d <= FIN) ? i : -1)).filter(i => i >= 0);
  }

  const ludo = {
    name: 'Ludo XXX', emoji: '🎯', desc: 'Race 2 tokens home. 🔥 squares & captures get spicy.',
    init(g) { g.tok = { h: [-1, -1], g: [-1, -1] }; g.roll = null; g.rolled = false; g.fails = { h: 0, g: 0 }; g.event = null; g.msg = ''; },
    move(g, from, m) {
      const { rnd, nm, other, trig, moment } = H();
      if (m.k === 'roll') {
        if (g.rolled) return false;
        const d = 1 + rnd(6); g.roll = d; g.event = null;
        const mv = ludoMovable(g, from, d);
        if (!mv.length) {
          if (g.tok[from].every(p => p < 0)) g.fails[from]++;
          g.msg = `${nm(from)} rolled ${d} — no move`;
          g.turn = other(from); g.rolled = false;
          return true;
        }
        g.rolled = true; g.msg = `${nm(from)} rolled ${d}`;
        return true;
      }
      if (m.k === 'tok') {
        const i = m.i | 0;
        if (!g.rolled || !ludoMovable(g, from, g.roll).includes(i)) return false;
        const d = g.roll; let p = g.tok[from][i];
        p = p < 0 ? 0 : p + d;
        g.tok[from][i] = p; g.fails[from] = 0;
        let extra = d === 6;
        if (p <= 50) {
          const a = absOf(from, p), foe = other(from);
          if (!SAFE.has(a)) {
            g.tok[foe].forEach((q, j) => {
              if (q >= 0 && q <= 50 && absOf(foe, q) === a) { g.tok[foe][j] = q - 6 < 0 ? -1 : q - 6; extra = true; g.event = `Captured! ${nm(foe)} slides back 6. ${trig('sunk', foe)}`; }
            });
          }
          if (!g.event && SPICY.has(a)) g.event = `🔥 ${moment(from)}`;
        }
        if (p === FIN) { extra = true; g.msg = `${nm(from)} got a token home! 🏁`; }
        if (g.tok[from].every(x => x === FIN)) { g.winner = from; return true; }
        g.rolled = false;
        if (!extra) g.turn = other(from);
        return true;
      }
      return false;
    },
    render(g, mine) {
      const { esc, nm } = H();
      const me = H().me, solo = H().mode === 'solo';
      const actor = solo ? g.turn : me;
      const mv = mine && g.rolled ? ludoMovable(g, actor, g.roll) : [];
      const grid = Array.from({ length: 15 }, () => Array(15).fill(null));
      PATH.forEach(([r, c], i) => { grid[r][c] = { t: SPICY.has(i) ? 'spicy' : SAFE.has(i) ? 'safe' : 'track', start: i === 0 ? 'h' : i === 26 ? 'g' : '' }; });
      HOMECOL.h.forEach(([r, c]) => { grid[r][c] = { t: 'hh' }; });
      HOMECOL.g.forEach(([r, c]) => { grid[r][c] = { t: 'hg' }; });
      grid[7][7] = { t: 'center' };
      const toks = {};
      ['h', 'g'].forEach(k => g.tok[k].forEach((p, i) => {
        const [r, c] = ludoCell(k, p, i); const key = r + ',' + c;
        (toks[key] = toks[key] || []).push({ k, i });
      }));
      let html = '<div class="ludo">';
      for (let r = 0; r < 15; r++) for (let c = 0; c < 15; c++) {
        const cell = grid[r][c];
        const yard = (r < 6 && c < 6) ? 'yh' : (r > 8 && c > 8) ? 'yg' : (r < 6 && c > 8) || (r > 8 && c < 6) ? 'yx' : '';
        const cls = cell ? cell.t + (cell.start ? ' st' + cell.start : '') : yard || 'void';
        const here = toks[r + ',' + c] || [];
        const tap = here.find(t => t.k === actor && mv.includes(t.i));
        const face = here.length ? here.map(t => `<i class="tk t${t.k}"></i>`).join('') : cell && cell.t === 'spicy' ? '🔥' : cell && cell.t === 'safe' ? '★' : cell && cell.t === 'center' ? '🏁' : '';
        html += tap ? `<button class="lc ${cls} can" data-a="mv" data-k="tok" data-i="${tap.i}">${face}</button>` : `<i class="lc ${cls}">${face}</i>`;
      }
      html += '</div>';
      const F = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
      const home = k => g.tok[k].filter(p => p === FIN).length;
      return `${g.event ? `<p class="notice big2">${esc(g.event)}</p>` : ''}${html}
        <div class="ludobar"><span>🔴 ${esc(nm('h'))} ${home('h')}/2</span><span class="die sm">${g.roll ? F[g.roll] : '🎲'}</span><span>🟡 ${esc(nm('g'))} ${home('g')}/2</span></div>
        <p class="muted small">${esc(g.msg || 'Roll a 5 or 6 to leave the yard (3rd try is free). Captures knock back 6.')}</p>
        ${mine && !g.rolled ? `<button class="btn" data-a="mv" data-k="roll">Roll 🎲</button>` : mine && g.rolled ? `<p class="muted">Tap a glowing token to move ${g.roll}.</p>` : ''}`;
    },
    mark: k => (k === 'h' ? '🔴' : '🟡'),
  };

  // ======================= 8-BALL POOL =======================
  const PW = 1, PH = 2, BR = 0.031;
  const POCKETS = [[0, 0, 0.068], [1, 0, 0.068], [0, 1, 0.058], [1, 1, 0.058], [0, 2, 0.068], [1, 2, 0.068]];
  const COLORS = ['#fff', '#f5c518', '#1f5fd1', '#d62828', '#6a3fb5', '#f77f00', '#1a8a3a', '#7a1f1f', '#111'];
  const ballColor = n => COLORS[n > 8 ? n - 8 : n];
  function rack(rand) {
    const others = [1, 2, 3, 4, 5, 9, 10, 11, 12, 13];
    for (let i = others.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [others[i], others[j]] = [others[j], others[i]]; }
    const balls = [{ n: 0, x: 0.5, y: 1.5, vx: 0, vy: 0, in: false }];
    let k = 0;
    for (let row = 0; row < 4; row++) for (let j = 0; j <= row; j++) {
      const x = 0.5 + (j - row / 2) * BR * 2.02, y = 0.6 - row * BR * 1.75;
      const n = row === 2 && j === 1 ? 8 : others[k++];
      balls.push({ n, x, y, vx: 0, vy: 0, in: false });
    }
    balls.push({ n: others[k], x: 0.5, y: 0.6 - 4 * BR * 1.75, vx: 0, vy: 0, in: false });
    return balls;
  }
  function simulate(balls0, ang, pow) {
    const b = balls0.map(o => ({ ...o }));
    const cue = b.find(o => o.n === 0);
    const sp = 0.045 * pow; cue.vx = Math.cos(ang) * sp; cue.vy = Math.sin(ang) * sp;
    const frames = [], potted = []; let firstHit = null;
    for (let step = 0; step < 2400; step++) {
      for (let sub = 0; sub < 4; sub++) {
        for (const o of b) { if (o.in) continue; o.x += o.vx / 4; o.y += o.vy / 4; }
        for (const o of b) {
          if (o.in) continue;
          for (const [px, py, pr] of POCKETS) if ((o.x - px) ** 2 + (o.y - py) ** 2 < pr * pr) { o.in = true; o.vx = o.vy = 0; potted.push(o.n); break; }
          if (o.in) continue;
          const nearMid = Math.abs(o.y - 1) < 0.055, nearTop = o.y < 0.07, nearBot = o.y > PH - 0.07, nearL = o.x < 0.07, nearR = o.x > PW - 0.07;
          if (o.x < BR && !(nearMid || nearTop || nearBot)) { o.x = BR; o.vx = Math.abs(o.vx) * 0.82; }
          if (o.x > PW - BR && !(nearMid || nearTop || nearBot)) { o.x = PW - BR; o.vx = -Math.abs(o.vx) * 0.82; }
          if (o.y < BR && !(nearL || nearR)) { o.y = BR; o.vy = Math.abs(o.vy) * 0.82; }
          if (o.y > PH - BR && !(nearL || nearR)) { o.y = PH - BR; o.vy = -Math.abs(o.vy) * 0.82; }
          if (o.x < -0.05 || o.x > PW + 0.05 || o.y < -0.05 || o.y > PH + 0.05) { o.in = true; potted.push(o.n); }
        }
        for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) {
          const p = b[i], q = b[j]; if (p.in || q.in) continue;
          const dx = q.x - p.x, dy = q.y - p.y, d2 = dx * dx + dy * dy;
          if (d2 >= 4 * BR * BR || d2 === 0) continue;
          const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
          const rel = (p.vx - q.vx) * nx + (p.vy - q.vy) * ny;
          const ov = 2 * BR - d; p.x -= nx * ov / 2; p.y -= ny * ov / 2; q.x += nx * ov / 2; q.y += ny * ov / 2;
          if (rel <= 0) continue;
          const imp = rel * 0.97;
          p.vx -= imp * nx; p.vy -= imp * ny; q.vx += imp * nx; q.vy += imp * ny;
          if (firstHit === null && (p.n === 0 || q.n === 0)) firstHit = p.n === 0 ? q.n : p.n;
        }
      }
      let moving = false;
      for (const o of b) {
        if (o.in) continue;
        o.vx *= 0.986; o.vy *= 0.986;
        if (o.vx * o.vx + o.vy * o.vy < 1e-8) { o.vx = 0; o.vy = 0; } else moving = true;
      }
      if (step % 2 === 0) frames.push(b.map(o => (o.in ? null : [o.x, o.y])));
      if (!moving) break;
    }
    return { balls: b, frames, potted, firstHit };
  }
  const groupOf = n => (n >= 1 && n <= 7 ? 'solid' : n >= 9 ? 'stripe' : null);

  const pool = {
    name: '8-Ball Pool', emoji: '🎱', desc: '5 v 5 + the 8. Drag back to shoot. Scratch = strip.', rt: true,
    init(g) { g.seed = H().rnd(1e9); },
    mount(el, X) {
      const { esc, nm, other, trig } = H();
      el.innerHTML = `<div class="rthud" id="phud"></div><div class="rtbox" id="pbox"></div><p class="muted small" id="pmsg"></p>`;
      const box = el.querySelector('#pbox'), hud = el.querySelector('#phud'), msgEl = el.querySelector('#pmsg');
      const { c, ctx, fit } = makeCanvas(box, 2, window.innerHeight - 260);
      let P = X.isHost ? { balls: rack(mulberry(X.g.seed)), turn: X.g.turn, grp: { h: null, g: null }, msg: 'Break! Drag back from anywhere, release to shoot.', shots: 0 } : null;
      let anim = null, pendingP = null, aim = null;
      const myTurn = () => P && !anim && !X.paused() && (X.solo || P.turn === X.me);
      const sync = () => { if (X.isHost) X.send({ t: 'pool', P }); };
      sync();
      const resyncT = setInterval(() => { if (!anim) sync(); }, 3000);
      function hudDraw() {
        if (!P) { hud.textContent = 'Racking up…'; return; }
        const lab = k => (P.grp[k] ? (P.grp[k] === 'solid' ? '● solids' : '◐ stripes') : '');
        const left = k => (P.grp[k] ? P.balls.filter(b => !b.in && groupOf(b.n) === P.grp[k]).length : '');
        hud.innerHTML = `<span class="${P.turn === 'h' ? 'on' : ''}">${esc(nm('h'))} ${lab('h')} ${left('h') !== '' ? '· ' + left('h') + ' left' : ''}</span><span class="${P.turn === 'g' ? 'on' : ''}">${esc(nm('g'))} ${lab('g')} ${left('g') !== '' ? '· ' + left('g') + ' left' : ''}</span>`;
        msgEl.textContent = anim ? '…' : (myTurn() ? (X.solo ? `${nm(P.turn)}’s shot — drag back, release to shoot` : 'Your shot — drag back, release to shoot') : `${nm(P.turn)} is lining up…`) + (P.msg ? ' · ' + P.msg : '');
      }
      function shoot(a, p) {
        if (!X.isHost) { X.send({ t: 'shot', a, p }); return; }
        if (anim) return;
        const pre = P.balls.map(o => ({ ...o }));
        const sim = simulate(pre, a, p);
        X.send({ t: 'anim', a, p, pre });
        anim = { frames: sim.frames, i: 0, done: () => resolve(sim) };
      }
      function resolve(sim) {
        const k = P.turn, foe = other(k);
        P.balls = sim.balls.map(o => ({ ...o, vx: 0, vy: 0 }));
        P.shots++;
        const pot = sim.potted;
        const scratch = pot.includes(0);
        const eight = pot.includes(8);
        if (scratch) { const cb = P.balls.find(o => o.n === 0); cb.in = false; cb.x = 0.5; cb.y = 1.5; let tries = 0; while (P.balls.some(o => o !== cb && !o.in && (o.x - cb.x) ** 2 + (o.y - cb.y) ** 2 < 4 * BR * BR) && tries++ < 30) cb.y -= BR * 2; }
        if (!P.grp[k]) { const first = pot.find(n => groupOf(n)); if (first) { P.grp[k] = groupOf(first); P.grp[foe] = P.grp[k] === 'solid' ? 'stripe' : 'solid'; } }
        if (eight) {
          const cleared = P.grp[k] && !P.balls.some(o => !o.in && groupOf(o.n) === P.grp[k]);
          const win = cleared && !scratch;
          P.msg = win ? `${nm(k)} sank the 8! 🎱` : `${nm(k)} sank the 8 too early 😬`;
          sync(); hudDraw();
          X.end(win ? k : foe);
          return;
        }
        const own = pot.filter(n => n && (P.grp[k] ? groupOf(n) === P.grp[k] : true));
        let keep = own.length > 0 && !scratch;
        if (scratch) { P.msg = `Scratch!`; X.event(`🎱 Scratch! ${trig('bust', k)}`); }
        else if (sim.firstHit === null) { P.msg = 'Missed everything — foul'; keep = false; }
        else P.msg = own.length ? `${nm(k)} potted ${own.length} — shoot again` : '';
        if (!scratch && own.length >= 2) X.event(`🎱 Double pot! ${nm(k)} gives ${nm(foe)} one 10-second command 😈`);
        if (!keep) P.turn = foe;
        sync(); hudDraw();
      }
      function onPeer(d) {
        if (X.isHost) { if (d.t === 'shot' && P.turn === 'g' && !anim) shoot(+d.a || 0, clamp(+d.p || 0, 0, 1)); return; }
        if (d.t === 'pool') { if (anim) pendingP = d.P; else { P = d.P; hudDraw(); } }
        if (d.t === 'anim' && Array.isArray(d.pre)) {
          const sim = simulate(d.pre, +d.a || 0, clamp(+d.p || 0, 0, 1));
          anim = { frames: sim.frames, i: 0, done: () => { if (pendingP) { P = pendingP; pendingP = null; } hudDraw(); } };
        }
      }
      // input: drag back anywhere, release to shoot
      const pt = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height * 2]; };
      c.addEventListener('pointerdown', e => { if (!myTurn()) return; aim = { s: pt(e), e: pt(e) }; c.setPointerCapture(e.pointerId); });
      c.addEventListener('pointermove', e => { if (aim) aim.e = pt(e); });
      c.addEventListener('pointerup', () => {
        if (!aim) return;
        const dx = aim.s[0] - aim.e[0], dy = aim.s[1] - aim.e[1], len = Math.hypot(dx, dy);
        aim = null;
        if (len < 0.03 || !myTurn()) return;
        shoot(Math.atan2(dy, dx), clamp(len / 0.6, 0.08, 1));
      });
      c.addEventListener('pointercancel', () => { aim = null; });
      function draw() {
        const w = c._w, s = w; // 1 unit = w px
        ctx.fillStyle = '#3a1d0e'; ctx.fillRect(0, 0, w, c._h);
        ctx.fillStyle = '#0d5c3a'; ctx.fillRect(BR * 0.4 * s, BR * 0.4 * s, w - BR * 0.8 * s, c._h - BR * 0.8 * s);
        ctx.fillStyle = '#000';
        for (const [px, py, pr] of POCKETS) { ctx.beginPath(); ctx.arc(px * s, py * s, pr * s * 0.8, 0, 7); ctx.fill(); }
        ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.beginPath(); ctx.moveTo(0, 1.5 * s); ctx.lineTo(w, 1.5 * s); ctx.stroke();
        let pos = P ? P.balls.map(o => (o.in ? null : [o.x, o.y])) : [];
        if (anim) { pos = anim.frames[Math.min(anim.i, anim.frames.length - 1)]; }
        const balls = P ? P.balls : [];
        balls.forEach((o, i) => {
          const q = pos[i]; if (!q) return;
          const x = q[0] * s, y = q[1] * s, r = BR * s;
          ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = o.n > 8 ? '#fff' : ballColor(o.n); ctx.fill();
          if (o.n > 8) { ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.clip(); ctx.fillStyle = ballColor(o.n); ctx.fillRect(x - r, y - r * 0.55, 2 * r, r * 1.1); ctx.restore(); }
          if (o.n) { ctx.fillStyle = o.n === 8 ? '#fff' : '#000'; ctx.font = `bold ${Math.max(7, r * 0.9)}px -apple-system`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.n, x, y + 0.5); }
        });
        if (aim && P) {
          const cb = P.balls.find(o => o.n === 0);
          const dx = aim.s[0] - aim.e[0], dy = aim.s[1] - aim.e[1], len = Math.hypot(dx, dy);
          if (len > 0.01) {
            const ux = dx / len, uy = dy / len, pw = clamp(len / 0.6, 0.08, 1);
            ctx.setLineDash([6, 6]); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(cb.x * s, cb.y * s); ctx.lineTo((cb.x + ux * 0.9) * s, (cb.y + uy * 0.9) * s); ctx.stroke(); ctx.setLineDash([]);
            ctx.strokeStyle = '#c8a15a'; ctx.lineWidth = 5;
            ctx.beginPath(); ctx.moveTo((cb.x - ux * (BR * 1.5 + pw * 0.15)) * s, (cb.y - uy * (BR * 1.5 + pw * 0.15)) * s); ctx.lineTo((cb.x - ux * (0.5 + pw * 0.15)) * s, (cb.y - uy * (0.5 + pw * 0.15)) * s); ctx.stroke();
            ctx.fillStyle = `hsl(${120 - pw * 120},90%,55%)`; ctx.fillRect(8, c._h - 14, (w - 16) * pw, 6);
          }
        }
      }
      const stop = loop({
        update() { if (anim) { anim.i++; if (anim.i >= anim.frames.length) { const d = anim.done; anim = null; d(); } } },
        draw() { draw(); },
      });
      hudDraw();
      const onR = () => fit(); window.addEventListener('resize', onR);
      return { onPeer, destroy() { stop(); clearInterval(resyncT); window.removeEventListener('resize', onR); } };
    },
    mark: () => '🎱',
  };

  // ======================= AIR HOCKEY =======================
  const AW = 1, AH = 1.6, PR = 0.075, KR = 0.042, GOAL = 0.34, TO = 5;
  const hockey = {
    name: 'Air Hockey', emoji: '🏒', desc: 'Real-time, first to 5. Fast & furious.', rt: true,
    init() {},
    mount(el, X) {
      const { esc, nm } = H();
      el.innerHTML = `<div class="rthud" id="ahud"></div><div class="rtbox" id="abox"></div>`;
      const hud = el.querySelector('#ahud');
      const { c, ctx, fit } = makeCanvas(el.querySelector('#abox'), AH / AW, window.innerHeight - 200);
      c.style.touchAction = 'none';
      // world coordinates are the host's view: h paddle at bottom, g at top
      const W = { pk: { x: 0.5, y: AH / 2, vx: 0, vy: 0 }, h: { x: 0.5, y: AH - 0.2, vx: 0, vy: 0 }, g: { x: 0.5, y: 0.2, vx: 0, vy: 0 }, s: { h: 0, g: 0 }, cd: 180, over: false, t: 0 };
      const flip = X.me === 'g' && !X.solo; // the guest draws the world rotated so its own paddle is at the bottom
      const target = { h: { x: 0.5, y: AH - 0.2 }, g: { x: 0.5, y: 0.2 } };
      const toWorld = (u, v) => (flip ? [AW - u, AH - v] : [u, v]);
      const ptrs = new Map();
      function pointer(e) {
        const r = c.getBoundingClientRect(); const u = (e.clientX - r.left) / r.width * AW, v = (e.clientY - r.top) / r.height * AH;
        const [x, y] = toWorld(u, v);
        let k = X.solo ? (y > AH / 2 ? 'h' : 'g') : X.me;
        if (X.solo && ptrs.has(e.pointerId)) k = ptrs.get(e.pointerId);
        ptrs.set(e.pointerId, k);
        const lo = k === 'h' ? AH / 2 + PR : PR, hi = k === 'h' ? AH - PR : AH / 2 - PR;
        target[k] = { x: clamp(x, PR, AW - PR), y: clamp(y, lo, hi) };
        if (!X.isHost && !X.solo) X.send({ t: 'pad', x: target.g.x, y: target.g.y });
      }
      c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); pointer(e); });
      c.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'touch') pointer(e); });
      c.addEventListener('pointerup', e => ptrs.delete(e.pointerId));
      function serve(toward) { W.pk = { x: 0.5, y: AH / 2 + (toward === 'h' ? 0.15 : -0.15), vx: 0, vy: 0 }; W.cd = 60; }
      const prOf = k => (W.s[k === 'h' ? 'g' : 'h'] - W.s[k] >= 2 ? PR * 1.3 : PR);
      function hit(p, k) {
        const R = prOf(k), pk = W.pk, dx = pk.x - p.x, dy = pk.y - p.y, d = Math.hypot(dx, dy);
        if (d >= R + KR || d === 0) return;
        const nx = dx / d, ny = dy / d;
        pk.x = p.x + nx * (R + KR); pk.y = p.y + ny * (R + KR);
        const rel = (pk.vx - p.vx) * nx + (pk.vy - p.vy) * ny;
        if (rel < 0) { pk.vx -= 1.9 * rel * nx; pk.vy -= 1.9 * rel * ny; }
        const sp = Math.hypot(pk.vx, pk.vy), mx = 0.05; if (sp > mx) { pk.vx *= mx / sp; pk.vy *= mx / sp; }
      }
      function update() {
        if (X.paused() || W.over) return;
        for (const k of ['h', 'g']) {
          const p = W[k], t = target[k];
          const nx = p.x + (t.x - p.x) * 0.6, ny = p.y + (t.y - p.y) * 0.6;
          p.vx = nx - p.x; p.vy = ny - p.y; p.x = nx; p.y = ny;
        }
        if (!X.isHost && !X.solo) return; // the guest only renders the host's world
        if (W.cd > 0) { W.cd--; return; }
        const pk = W.pk;
        pk.x += pk.vx; pk.y += pk.vy; pk.vx *= 0.996; pk.vy *= 0.996;
        if (pk.x < KR) { pk.x = KR; pk.vx = Math.abs(pk.vx); } if (pk.x > AW - KR) { pk.x = AW - KR; pk.vx = -Math.abs(pk.vx); }
        const inGoal = Math.abs(pk.x - AW / 2) < GOAL / 2;
        if (pk.y < KR && !inGoal) { pk.y = KR; pk.vy = Math.abs(pk.vy); }
        if (pk.y > AH - KR && !inGoal) { pk.y = AH - KR; pk.vy = -Math.abs(pk.vy); }
        hit(W.h, 'h'); hit(W.g, 'g');
        if (++W.t >= 7200) { W.over = true; X.send({ t: 'ah', w: pack() }); X.end(W.s.h === W.s.g ? 'draw' : W.s.h > W.s.g ? 'h' : 'g'); return; }
        if (pk.y < -KR) score('h'); else if (pk.y > AH + KR) score('g');
      }
      function score(k) {
        W.s[k]++;
        const loser = k === 'h' ? 'g' : 'h';
        if (W.s[k] >= TO) { W.over = true; X.send({ t: 'ah', w: pack() }); X.end(k); return; }
        X.event(W.s[k] === TO - 1 ? `🏒 Match point ${nm(k)}! ${H().trig('bust', loser)}` : `🏒 Goal ${nm(k)}! ${H().moment(loser, 5)}`);
        serve(loser);
      }
      const pack = () => [W.pk.x, W.pk.y, W.h.x, W.h.y, W.g.x, W.g.y, W.s.h, W.s.g, W.cd, W.t].map(v => Math.round(v * 1000) / 1000);
      let sendT = 0;
      function onPeer(d) {
        if (X.isHost) { if (d.t === 'pad') { target.g = { x: clamp(+d.x || 0.5, PR, AW - PR), y: clamp(+d.y || 0.2, PR, AH / 2 - PR) }; } return; }
        if (d.t === 'ah' && Array.isArray(d.w)) { const w = d.w.map(Number); W.pk.x = w[0]; W.pk.y = w[1]; W.h.x = w[2]; W.h.y = w[3]; W.s.h = w[6]; W.s.g = w[7]; W.cd = w[8]; W.t = w[9] || W.t; }
      }
      function draw() {
        const w = c._w, h = c._h, sx = w / AW, sy = h / AH;
        const P = (x, y) => (flip ? [(AW - x) * sx, (AH - y) * sy] : [x * sx, y * sy]);
        ctx.fillStyle = '#0b1a2e'; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = 'rgba(120,200,255,.35)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(w / 2, h / 2, 0.15 * sx, 0, 7); ctx.stroke();
        ctx.fillStyle = '#ff2d55'; ctx.fillRect((AW / 2 - GOAL / 2) * sx, flip ? 0 : h - 5, GOAL * sx, 5);
        ctx.fillStyle = '#ffd23f'; ctx.fillRect((AW / 2 - GOAL / 2) * sx, flip ? h - 5 : 0, GOAL * sx, 5);
        const disc = (x, y, r, col, glow) => { const [a, b] = P(x, y); ctx.shadowColor = col; ctx.shadowBlur = glow; ctx.beginPath(); ctx.arc(a, b, r * sx, 0, 7); ctx.fillStyle = col; ctx.fill(); ctx.shadowBlur = 0; };
        disc(W.h.x, W.h.y, prOf('h'), '#ff2d55', 18); disc(W.g.x, W.g.y, prOf('g'), '#ffd23f', 18); disc(W.pk.x, W.pk.y, KR, '#fff', 14);
        if (W.cd > 0 && !W.over) { ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = 'bold 40px -apple-system'; ctx.textAlign = 'center'; ctx.fillText(Math.ceil(W.cd / 60), w / 2, h / 2 - 20); }
        hud.innerHTML = `<span class="on">🔴 ${esc(nm('h'))} ${W.s.h}</span><span>to ${TO} · ${Math.max(0, Math.ceil((7200 - W.t) / 60))}s</span><span class="on">${W.s.g} ${esc(nm('g'))} 🟡</span>`;
      }
      const stop = loop({
        update() {
          update();
          if (X.isHost && !X.solo && ++sendT % 2 === 0) X.send({ t: 'ah', w: pack() });
          if (!X.isHost && !X.solo && ++sendT % 2 === 0) X.send({ t: 'pad', x: target.g.x, y: target.g.y });
        },
        draw,
      });
      const onR = () => fit(); window.addEventListener('resize', onR);
      return { onPeer, destroy() { stop(); window.removeEventListener('resize', onR); } };
    },
    mark: () => '🏒',
  };

  // ======================= NIGHT FLIGHT (Badland-style race) =======================
  const FL_TIME = 75, FL_MAX = 4;
  const flight = {
    name: 'Night Flight', emoji: '🦇', desc: 'Tap to fly through the neon forest. Every crash costs you.', rt: true,
    init(g) { g.seed = H().rnd(1e9); },
    mount(el, X) {
      const { esc, nm, trig } = H();
      el.innerHTML = `<div class="rthud" id="fhud"></div><div class="rtbox" id="fbox"></div><p class="muted small">${X.solo ? `Tap the left half for ${esc(nm('h'))}, the right half for ${esc(nm('g'))}.` : 'Tap anywhere to flap. Fewest crashes wins.'}</p>`;
      const hud = el.querySelector('#fhud');
      const { c, ctx, fit } = makeCanvas(el.querySelector('#fbox'), 1.25, window.innerHeight - 230);
      c.style.touchAction = 'none';
      const rand = mulberry(X.g.seed);
      const obs = [];
      for (let i = 0, x = 1.3; i < 400; i++) {
        const prog = Math.min(1, i / 60);
        const gap = 0.36 - prog * 0.1, cy = 0.22 + rand() * 0.56, orb = i > 5 && rand() < 0.28;
        obs.push({ x, cy, gap, orb, ph: rand() * 6.28 });
        x += 0.62 - prog * 0.12 + rand() * 0.1;
      }
      const mk = () => ({ y: 0.5, vy: 0, crashes: 0, inv: 0, flap: 0 });
      const P = { h: mk(), g: mk() };
      const mine = X.solo ? ['h', 'g'] : [X.me];
      let t0 = null, frame = 0, over = false, startCd = 180;
      const speed = f => 0.0045 + Math.min(0.0035, f * 0.0000012);
      let dist = 0;
      const RX = 0.32, RR = 0.032;
      function flap(k) { if (over || X.paused()) return; P[k].vy = -0.0125; P[k].flap = 8; }
      c.addEventListener('pointerdown', e => {
        if (X.solo) { const r = c.getBoundingClientRect(); flap(e.clientX - r.left < r.width / 2 ? 'h' : 'g'); }
        else flap(X.me);
      });
      function collide(k) {
        const p = P[k];
        if (p.y < RR || p.y > 1 - RR) return true;
        for (const o of obs) {
          const sx = o.x - dist; if (sx < RX - 0.2) continue; if (sx > RX + 0.2) break;
          const half = 0.07;
          if (Math.abs(sx - RX) < half + RR && (p.y < o.cy - o.gap / 2 + RR * 0.6 || p.y > o.cy + o.gap / 2 - RR * 0.6)) return true;
          if (o.orb) { const oy = o.cy + Math.sin(frame / 40 + o.ph) * o.gap * 0.32; if ((sx - RX) ** 2 + (p.y - oy) ** 2 < (RR + 0.035) ** 2) return true; }
        }
        return false;
      }
      function crash(k) {
        const p = P[k]; p.crashes++; p.inv = 100; p.y = 0.5; p.vy = 0;
        if (X.solo || k === X.me) {
          X.event(`💥 ${nm(k)} crashed! ${trig('bust', k)}`);
          if (!X.solo) X.send({ t: 'fl', k, y: p.y, c: p.crashes, inv: p.inv });
        }
        checkEnd();
      }
      function checkEnd() {
        if (over || !(X.isHost || X.solo)) return;
        const tl = FL_TIME - frame / 60;
        if (P.h.crashes >= FL_MAX || P.g.crashes >= FL_MAX || tl <= 0) {
          over = true;
          const w = P.h.crashes === P.g.crashes ? 'draw' : P.h.crashes < P.g.crashes ? 'h' : 'g';
          X.send({ t: 'flend' });
          X.end(w);
        }
      }
      function onPeer(d) {
        if (d.t === 'fl' && (d.k === 'h' || d.k === 'g') && d.k !== X.me) { const p = P[d.k]; p.y = clamp(+d.y || 0.5, 0, 1); p.crashes = Math.max(p.crashes, +d.c | 0); p.inv = +d.inv || 0; checkEnd(); }
        if (d.t === 'flgo' && !X.isHost) { startCd = Math.max(0, +d.cd | 0); }
        if (d.t === 'flend') over = true;
      }
      function update() {
        if (over || X.paused()) return;
        if (startCd > 0) { startCd--; if (X.isHost && !X.solo && startCd % 30 === 0) X.send({ t: 'flgo', cd: startCd }); return; }
        frame++; dist += speed(frame);
        for (const k of mine) {
          const p = P[k];
          p.vy += 0.00062; p.vy = Math.min(p.vy, 0.02); p.y += p.vy;
          if (p.flap) p.flap--;
          if (p.inv > 0) p.inv--; else if (collide(k)) crash(k);
        }
        if (!X.solo && frame % 3 === 0) { const p = P[X.me]; X.send({ t: 'fl', k: X.me, y: Math.round(p.y * 1000) / 1000, c: p.crashes, inv: p.inv }); }
        if (frame % 30 === 0) checkEnd();
      }
      function draw() {
        const w = c._w, h = c._h, s = h; // 1 world unit = canvas height
        const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#120326'); g.addColorStop(1, '#3a0a3a'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = 'rgba(255,255,255,.6)';
        for (let i = 0; i < 30; i++) { const x = ((i * 97 - dist * s * 0.1) % w + w) % w; ctx.fillRect(x, (i * 53) % (h * 0.6), 1.5, 1.5); }
        ctx.fillStyle = '#1c0630';
        ctx.beginPath(); ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += 10) ctx.lineTo(x, h - 30 - Math.sin((x + dist * s * 0.4) / 50) * 14 - Math.sin((x + dist * s * 0.4) / 23) * 8);
        ctx.lineTo(w, h); ctx.fill();
        for (const o of obs) {
          const sx = (o.x - dist) * s; if (sx < -60) continue; if (sx > w + 60) break;
          const top = (o.cy - o.gap / 2) * s, bot = (o.cy + o.gap / 2) * s, half = 0.07 * s;
          ctx.shadowColor = '#ff2d95'; ctx.shadowBlur = 14; ctx.fillStyle = '#2a0b3d'; ctx.strokeStyle = '#ff2d95'; ctx.lineWidth = 2;
          ctx.fillRect(sx - half, -2, half * 2, top + 2); ctx.strokeRect(sx - half, -2, half * 2, top + 2);
          ctx.fillRect(sx - half, bot, half * 2, h - bot + 2); ctx.strokeRect(sx - half, bot, half * 2, h - bot + 2);
          if (o.orb) { const oy = (o.cy + Math.sin(frame / 40 + o.ph) * o.gap * 0.32) * s; ctx.shadowColor = '#00e5ff'; ctx.fillStyle = '#00e5ff'; ctx.beginPath(); ctx.arc(sx, oy, 0.035 * s, 0, 7); ctx.fill(); }
          ctx.shadowBlur = 0;
        }
        const bird = (k, col, ghost) => {
          const p = P[k]; const x = RX * s, y = p.y * s, r = RR * s;
          if (p.inv > 0 && Math.floor(p.inv / 6) % 2) return;
          ctx.globalAlpha = ghost ? 0.55 : 1; ctx.shadowColor = col; ctx.shadowBlur = 16;
          ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
          ctx.beginPath(); ctx.ellipse(x - r * 0.6, y - (p.flap ? r * 0.9 : r * 0.2), r * 0.9, r * 0.35, -0.5, 0, 7); ctx.fill();
          ctx.shadowBlur = 0; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + r * 0.35, y - r * 0.2, r * 0.28, 0, 7); ctx.fill();
          ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(x + r * 0.42, y - r * 0.2, r * 0.13, 0, 7); ctx.fill();
          ctx.globalAlpha = 1;
        };
        bird('h', '#ff2d55', !X.solo && X.me !== 'h'); bird('g', '#ffd23f', !X.solo && X.me !== 'g');
        if (startCd > 0) { ctx.fillStyle = '#fff'; ctx.font = 'bold 44px -apple-system'; ctx.textAlign = 'center'; ctx.fillText(Math.ceil(startCd / 60), w / 2, h / 2); ctx.font = '16px -apple-system'; ctx.fillText('Tap to flap', w / 2, h / 2 + 30); }
        const tl = Math.max(0, Math.ceil(FL_TIME - frame / 60));
        hud.innerHTML = `<span class="on">🔴 ${esc(nm('h'))} 💥${P.h.crashes}/${FL_MAX}</span><span>⏱ ${tl}s</span><span class="on">💥${P.g.crashes}/${FL_MAX} ${esc(nm('g'))} 🟡</span>`;
      }
      const stop = loop({ update, draw });
      const onR = () => fit(); window.addEventListener('resize', onR);
      return { onPeer, destroy() { stop(); window.removeEventListener('resize', onR); } };
    },
    mark: () => '🦇',
  };

  // ======================= QUICK DRAW (reaction duel) =======================
  const quick = {
    name: 'Quick Draw', emoji: '⚡', desc: 'Wait for GO, tap first. Best of 5. Jump early = lose the round.', rt: true,
    init(g) { g.seed = H().rnd(1e9); },
    mount(el, X) {
      const { esc, nm, other } = H();
      el.innerHTML = `<div class="rthud" id="qhud"></div><div class="qd" id="qd"></div>`;
      const hud = el.querySelector('#qhud'), box = el.querySelector('#qd');
      const rand = mulberry(X.g.seed);
      const R = { s: { h: 0, g: 0 }, round: 0, state: 'idle', goAt: 0, taps: {}, msg: '' };
      let timer = null;
      const pads = X.solo ? ['g', 'h'] : [X.me];
      function paint() {
        hud.innerHTML = `<span class="on">🔴 ${esc(nm('h'))} ${R.s.h}</span><span>first to 3</span><span class="on">${R.s.g} ${esc(nm('g'))} 🟡</span>`;
        const label = R.state === 'wait' ? 'Wait for it…' : R.state === 'go' ? 'GO! TAP!' : R.msg || 'Get ready…';
        box.className = 'qd ' + R.state;
        box.innerHTML = pads.map(k => `<button class="qpad q${k} ${X.solo && k === 'g' ? 'flipq' : ''}" data-q="${k}"><b>${esc(label)}</b><small>${esc(nm(k))}</small></button>`).join('');
      }
      function startRound() {
        if (!(X.isHost || X.solo)) return;
        R.round++; R.taps = {}; R.state = 'wait'; R.msg = '';
        const delay = 1500 + Math.floor(rand() * 3500);
        X.send({ t: 'qd', st: 'wait', s: R.s, delay });
        paint();
        clearTimeout(timer); timer = setTimeout(() => { R.state = 'go'; R.goAt = performance.now(); paint(); }, delay);
      }
      function tap(k) {
        if (X.paused() || R.taps[k] != null || (R.state !== 'wait' && R.state !== 'go')) return;
        const t = R.state === 'go' ? performance.now() - R.goAt : -1; // -1 = jumped early
        R.taps[k] = t;
        if (X.isHost || X.solo) judge(); else X.send({ t: 'qtap', k, ms: t });
        paint();
      }
      function judge() {
        const a = R.taps.h, b = R.taps.g;
        let w = null;
        if (a === -1) w = 'g'; else if (b === -1) w = 'h';
        else if (a != null && b != null) w = a <= b ? 'h' : 'g';
        else if (a != null && a >= 0 && R.state === 'go' && performance.now() - R.goAt > a + 900) w = 'h';
        else if (b != null && b >= 0 && R.state === 'go' && performance.now() - R.goAt > b + 900) w = 'g';
        if (!w) { clearTimeout(timer2); timer2 = setTimeout(judge, 300); return; }
        clearTimeout(timer); clearTimeout(timer2);
        R.s[w]++; R.state = 'done';
        const jump = (w === 'h' ? b : a) === -1;
        R.msg = jump ? `${nm(other(w))} jumped the gun!` : `${nm(w)} wins the round${R.taps[w] > 0 ? ' (' + Math.round(R.taps[w]) + ' ms)' : ''}`;
        X.send({ t: 'qd', st: 'done', s: R.s, msg: R.msg });
        paint();
        if (R.s[w] >= 3) { setTimeout(() => X.end(w), 1200); return; }
        setTimeout(startRound, 1800);
      }
      let timer2 = null;
      box.addEventListener('pointerdown', e => { const b = e.target.closest('[data-q]'); if (b) { e.preventDefault(); tap(b.dataset.q); } });
      function onPeer(d) {
        if (X.isHost) { if (d.t === 'qtap' && d.k === 'g' && R.taps.g == null) { R.taps.g = +d.ms; judge(); } return; }
        if (d.t === 'qd') {
          R.s = { h: +d.s.h | 0, g: +d.s.g | 0 };
          if (d.st === 'wait') { R.taps = {}; R.state = 'wait'; R.msg = ''; clearTimeout(timer); timer = setTimeout(() => { R.state = 'go'; R.goAt = performance.now(); paint(); }, Math.max(0, +d.delay || 0)); }
          if (d.st === 'done') { clearTimeout(timer); R.state = 'done'; R.msg = String(d.msg || ''); }
          paint();
        }
      }
      paint();
      const start = setTimeout(startRound, 1500);
      return { onPeer, destroy() { clearTimeout(start); clearTimeout(timer); clearTimeout(timer2); } };
    },
    mark: () => '⚡',
  };

  window.HM_GAMES = { ludo, pool, hockey, flight, quick };
})();
