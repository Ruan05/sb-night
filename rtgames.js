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
    name: '8-Ball Pool', emoji: '🎱', desc: '5 v 5 + the 8. Drag back to shoot. Call a clean shot.', rt: true,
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
        if (!H().quiet() && !scratch && own.length >= 2) X.event(`🎱 Double pot! ${nm(k)} gives ${nm(foe)} one 10-second command 😈`);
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

  // ======================= NIGHT FLIGHT (Badland-style flock race) =======================
  // Both phones fly the same seeded course. Camera and hazards run off a wall-clock frame (host-aligned, like race() in games3.js);
  // each phone simulates only its own flock and the partner is a ghost from ~10 Hz state packets. One phone: left/right halves.
  const FL_MAXN = 12;
  const flight = {
    name: 'Night Flight', emoji: '🦇', desc: 'Hold to fly through the neon forest, grow your flock, dodge saws and ride anti-grav zones. Challenge narrows the route.', rt: true,
    init(g) { g.seed = H().rnd(1e9); },
    mount(el, X) {
      const { esc, nm, trig, moment, other } = H();
      const challenge = X.g.format === 'challenge';
      const FL_TIME = X.g.format === 'quick' ? 35 : challenge ? 90 : 75;
      el.innerHTML = `<div class="rthud" id="fhud"></div><div class="rtbox" id="fbox"></div><p class="muted small">${X.solo ? `Hold the left half for ${esc(nm('h'))}, the right half for ${esc(nm('g'))}.` : 'Hold anywhere to fly.'} 🥚 +2 clones · ⇧ big · ⇩ tiny · 🛡 shield · 👻 ghost · ⇅ anti-grav · 🔥 dares your partner. Score = distance + 50/clone + 10/pod.</p>`;
      const hud = el.querySelector('#fhud');
      const { c, ctx, fit } = makeCanvas(el.querySelector('#fbox'), 1.25, window.innerHeight - 230);
      c.style.touchAction = 'none';
      const rand = mulberry(X.g.seed);
      const SEEDF = (X.g.seed % 997) + 0.5;
      const hash = i => { const v = Math.sin(i * 127.1 + SEEDF * 3.7) * 43758.5453; return v - Math.floor(v); };
      const TP = [0, 1, 2, 3].map(() => rand() * 6.283);
      const ceilY = x => 0.07 + 0.035 * (1 + Math.sin(x * 2.1 + TP[0])) + 0.02 * Math.sin(x * 5.3 + TP[1]);
      const gndY = x => 0.93 - 0.035 * (1 + Math.sin(x * 1.7 + TP[2])) - 0.02 * Math.sin(x * 4.9 + TP[3]);
      // ---- seeded course: hazards (HZ), pickups (PK), speed zones (ZN) ----
      const HZ = [], PK = [], ZN = [];
      {
        let x = 1.5, lastHeat = 0, narrow = false;
        while (x < (challenge ? 52 : 44)) {
          const prog = Math.min(1, x / 20), r = rand(), top = ceilY(x), bot = gndY(x), span = bot - top;
          let o;
          if (narrow) { o = { k: 'gate', x, cy: (top + bot) / 2 + (rand() - 0.5) * span * 0.3, gap: 0.12, hw: 0.04, narrow: true }; narrow = false; }
          else if (r < 0.36 - prog * 0.08) o = { k: 'gate', x, cy: top + 0.2 + rand() * (span - 0.4), gap: (challenge ? 0.27 : 0.33) - prog * 0.07, hw: 0.045 };
          else if (r < 0.53) o = { k: 'saw', x, y: top + 0.22 + rand() * (span - 0.44), amp: 0.05 + rand() * 0.1, r: 0.045 + rand() * 0.02, w: 0.02 + rand() * 0.02, ph: rand() * 6.28 };
          else if (r < 0.7) o = { k: 'pend', x, L: 0.3 + rand() * 0.22, A: 0.7 + rand() * 0.35, r: 0.045, w: 0.028 + rand() * 0.012, ph: rand() * 6.28 };
          else if (r < 0.85) o = { k: 'boul', x, r: 0.05 + rand() * 0.025, rng: 0.18 + rand() * 0.15, w: 0.012 + rand() * 0.01, ph: rand() * 6.28 };
          else o = { k: 'block', x, y: top + 0.2 + rand() * (span - 0.4), hw: 0.05, push: { h: 0, g: 0 } };
          HZ.push(o);
          const gapX = (challenge ? 0.52 : 0.6) - prog * 0.12 + rand() * 0.14;
          const px = x + gapX / 2, pt = ceilY(px), pb = gndY(px), py = pt + 0.14 + rand() * (pb - pt - 0.28), pr = rand();
          let pk = null;
          if (pr < 0.26) pk = 'pod'; else if (pr < 0.36) pk = 'grow'; else if (pr < 0.48) { pk = 'shrink'; narrow = true; } else if (pr < 0.56 && x - lastHeat > 6) { pk = 'heat'; lastHeat = x; } else if (pr < 0.65) pk = 'shield'; else if (pr < 0.72) pk = 'ghost';
          if (pk) PK.push({ k: pk, x: px, y: py, took: {} });
          const zr = rand();
          if (x > 3) { if (zr < 0.10) ZN.push({ x: x + 0.12, w: 0.3, f: 1.7 }); else if (zr < 0.18) ZN.push({ x: x + 0.12, w: 0.3, f: 0.65 }); else if (zr < 0.25 && x > 6) ZN.push({ x: x + 0.12, w: 0.36, f: 1, ag: 1 }); }
          x += gapX;
        }
      }
      // ---- wall-clock camera ----
      const CS0 = 0.0042, CSR = 0.0000005, CSMAX = 0.0064, TF = (CSMAX - CS0) / CSR;
      const camAt = f => (f < TF ? CS0 * f + CSR * f * f / 2 : CS0 * TF + CSR * TF * TF / 2 + CSMAX * (f - TF));
      const csAt = f => Math.min(CSMAX, CS0 + CSR * f);
      const SCALE = [1, 1.55, 0.55], CR = 0.019, COL = { h: '#ff2d55', g: '#ffd23f' };
      const FORM = Array.from({ length: FL_MAXN }, (_, i) => (i ? [Math.cos(i * 2.4) * 0.027 * Math.sqrt(i) - 0.006 * i, Math.sin(i * 2.4) * 0.027 * Math.sqrt(i)] : [0, 0]));
      const mk = () => ({ x: 0.22, y: 0.5, vy: 0, vx: CS0, boost: 0, n: 3, sz: 0, szT: 0, inv: 0, flap: 0, pods: 0, pen: 0, crashes: 0, sc: 0, tx: 0.22, ty: 0.5, seen: false, sh: 0, gh: 0, ag: 0 });
      const P = { h: mk(), g: mk() };
      const mine = X.solo ? ['h', 'g'] : [X.me];
      const isMine = k => mine.includes(k);
      const score = p => Math.round(p.x * 40) + 50 * p.n + 10 * p.pods - p.pen;
      const scoreOf = k => (isMine(k) ? score(P[k]) : P[k].sc);
      const clonePos = (p, i, f) => { const s = SCALE[p.sz], o = FORM[i]; return [p.x + o[0] * s, p.y + o[1] * s + Math.sin(f * 0.12 + i * 1.7) * 0.004 - p.vy * Math.sqrt(i) * 0.8]; };
      let cd = 180, over = false, startAt = 0, pz = 0, sentDone = false, simF = 0, sendT = 0, fr = 0;
      const now = () => Date.now(), elapsed = () => (startAt ? (pz || now()) - startAt : 0);
      const tickPause = () => { if (X.paused()) { if (!pz) pz = now(); } else if (pz) { if (startAt) startAt += now() - pz; pz = 0; } };
      const align = e => { cd = 0; const s = now() - e; if (!startAt || Math.abs(s - startAt) > 300) startAt = s; };
      // ---- effects ----
      const FX = [];
      function burst(x, y, col) { for (let i = 0; i < 18; i++) { const a = Math.random() * 6.283, v = 0.002 + Math.random() * 0.006; FX.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.002, l: 40 + Math.random() * 20, col: i % 3 ? col : '#fff' }); } }
      const floatTxt = (x, y, txt, col) => FX.push({ x, y, vx: 0, vy: -0.002, l: 60, col, txt });
      // ---- input: hold to fly (Badland-style sustained thrust, not discrete flaps) ----
      const held = { h: 0, g: 0 }, ptrK = new Map();
      function flap(k) {
        if (over || cd > 0 || X.paused() || sentDone) return;
        held[k] = Math.min(2, (held[k] || 0) + 1);
        const p = P[k]; p.flap = 10;
      }
      const unflap = k => { if (k === 'h' || k === 'g') held[k] = Math.max(0, (held[k] || 0) - 1); };
      c.addEventListener('pointerdown', e => {
        e.preventDefault();
        const k = X.solo ? (() => { const r = c.getBoundingClientRect(); return e.clientX - r.left < r.width / 2 ? 'h' : 'g'; })() : X.me;
        ptrK.set(e.pointerId, k); flap(k);
      });
      c.addEventListener('pointerup', e => { unflap(ptrK.get(e.pointerId)); ptrK.delete(e.pointerId); });
      c.addEventListener('pointercancel', e => { unflap(ptrK.get(e.pointerId)); ptrK.delete(e.pointerId); });
      // ---- simulation (own flock only) ----
      function sendState() {
        const p = P[X.me], m = { t: 'fs', k: X.me, s: [Math.round(p.y * 1000), Math.round(p.x * 1000), p.n, p.sz, score(p), p.crashes, p.pods, p.pen, p.sh > 0 ? 1 : 0, p.gh > 0 ? 1 : 0] };
        if (X.isHost) m.e = elapsed();
        X.send(m);
      }
      function killClone(k, i, f) {
        const p = P[k], [cx, cy] = clonePos(p, Math.min(i, p.n - 1), f);
        burst(cx, cy, COL[k]); p.n--; p.inv = 36;
        if (p.n <= 0) {
          p.n = 3; p.pen += 100; p.crashes++; p.inv = 150; p.sz = 0; p.szT = 0; p.vy = 0; p.boost = 0;
          p.x = Math.max(p.x, camAt(f) + 0.2); p.y = (ceilY(p.x) + gndY(p.x)) / 2;
          floatTxt(p.x, p.y - 0.08, '−100', COL[k]);
          X.event(`☠️ ${nm(k)} lost the whole flock: −100 and a respawn! ${trig('bust', k)} 🔁 Twist: ${moment(other(k), 15)}`);
        } else X.event(`💀 ${nm(k)} lost a clone (${p.n} left). ${trig('bust', k)}`);
        if (!X.solo) sendState();
      }
      const sawPos = (o, f) => [o.x, o.y + Math.sin(f * o.w + o.ph) * o.amp];
      const pendPos = (o, f) => { const a = Math.sin(f * o.w + o.ph) * o.A, py = ceilY(o.x); return [o.x + Math.sin(a) * o.L, py + Math.cos(a) * o.L, py]; };
      const boulPos = (o, f) => { const bx = o.x + Math.sin(f * o.w + o.ph) * o.rng; return [bx, gndY(bx) - o.r]; };
      function hits(o, cx, cy, r, f) {
        const rr = r * 0.8;
        if (o.k === 'gate') return Math.abs(cx - o.x) < o.hw + rr && (cy < o.cy - o.gap / 2 + rr || cy > o.cy + o.gap / 2 - rr);
        const q = o.k === 'saw' ? sawPos(o, f) : o.k === 'pend' ? pendPos(o, f) : o.k === 'boul' ? boulPos(o, f) : null;
        return !!q && (cx - q[0]) ** 2 + (cy - q[1]) ** 2 < (o.r + rr) ** 2;
      }
      function step(k, f) {
        const p = P[k], s = SCALE[p.sz], cam = camAt(f), vw = c._w / c._h;
        if (p.szT > 0 && --p.szT === 0) p.sz = 0;
        if (p.inv > 0) p.inv--;
        if (p.sh > 0) p.sh--;
        if (p.gh > 0) p.gh--;
        if ((held[k] || 0) > 0) p.flap = 8; else if (p.flap > 0) p.flap--;
        let zf = 1, agv = 0; for (const z of ZN) if (p.x > z.x && p.x < z.x + z.w) { zf = z.f; if (z.ag) agv = 1; }
        p.ag = agv;
        const grav = agv ? -1 : 1;
        p.vy = Math.min(0.017, p.vy + 0.00055 * grav * (p.sz === 1 ? 1.3 : p.sz === 2 ? 0.8 : 1));
        if ((held[k] || 0) > 0) p.vy -= 0.00115 * grav * (p.sz === 1 ? 0.8 : p.sz === 2 ? 1.2 : 1);
        p.vy = clamp(p.vy, -0.014, 0.017); p.y += p.vy;
        p.vx += (csAt(f) * zf + p.boost * (p.sz === 1 ? 0.7 : 1) - p.vx) * 0.07; p.x += p.vx;
        if (p.x > cam + vw * 0.6) { p.x = cam + vw * 0.6; p.vx = Math.min(p.vx, csAt(f)); }
        // terrain is solid but harmless
        let dn = 0, up = 0;
        for (let i = 0; i < p.n; i++) { const [cx, cy] = clonePos(p, i, f), r = CR * s; dn = Math.max(dn, ceilY(cx) - (cy - r)); up = Math.max(up, cy + r - gndY(cx)); }
        if (dn > 0) { p.y += dn; if (p.vy < 0) p.vy = 0; } else if (up > 0) { p.y -= up; if (p.vy > 0) p.vy = 0; p.vx *= 0.98; }
        // squeezed off the left edge
        if (p.x - cam < 0.025) { p.x = cam + 0.06; if (p.inv <= 0) killClone(k, p.n - 1, f); }
        const R = (0.03 + CR) * s;
        for (const o of HZ) {
          if (o.x < p.x - 0.7) continue; if (o.x > p.x + 0.7) break;
          if (o.k === 'block') {
            const bx = o.x + o.push[k], nx = clamp(p.x, bx - o.hw, bx + o.hw), ny = clamp(p.y, o.y - o.hw, o.y + o.hw), dx = p.x - nx, dy = p.y - ny, d = Math.hypot(dx, dy);
            if (d < R) {
              if (Math.abs(dx) >= Math.abs(dy) && dx <= 0) { o.push[k] += R - d + 0.0005; p.vx *= p.sz === 1 ? 0.9 : 0.75; }
              else if (Math.abs(dx) >= Math.abs(dy)) p.x += R - d;
              else { p.y += Math.sign(dy || 1) * (R - d); p.vy = 0; }
            }
            continue;
          }
          if (p.inv > 0 || p.gh > 0) continue;
          for (let i = 0; i < p.n; i++) { const [cx, cy] = clonePos(p, i, f); if (hits(o, cx, cy, CR * s, f)) { if (p.sh > 0) { p.sh = 0; p.inv = 100; burst(cx, cy, '#3ec8ff'); floatTxt(p.x, p.y - 0.1, '🛡 saved!', '#3ec8ff'); } else killClone(k, i, f); break; } }
          if (p.inv > 0 || p.gh > 0) break;
        }
        for (const q of PK) {
          if (q.x < p.x - 0.2) continue; if (q.x > p.x + 0.2) break;
          if (q.took[k] || (p.x - q.x) ** 2 + (p.y - q.y) ** 2 > (R + 0.03) ** 2) continue;
          q.took[k] = 1;
          if (q.k === 'pod') { const add = Math.min(2, FL_MAXN - p.n); p.n += add; p.pods++; floatTxt(q.x, q.y, `+${add} 🐾`, '#3df5ff'); }
          else if (q.k === 'grow') { p.sz = 1; p.szT = 360; floatTxt(q.x, q.y, 'BIG', '#7dff5a'); }
          else if (q.k === 'shrink') { p.sz = 2; p.szT = 360; floatTxt(q.x, q.y, 'tiny', '#c77dff'); }
          else if (q.k === 'shield') { p.sh = 480; floatTxt(q.x, q.y, '🛡', '#3ec8ff'); }
          else if (q.k === 'ghost') { p.gh = 300; floatTxt(q.x, q.y, '👻', '#cfe3ff'); }
          else if (q.k === 'heat') { floatTxt(q.x, q.y, '🔥', '#ff7a1a'); X.event('🔥 ' + nm(k) + ' grabbed a heat orb! ' + moment(other(k), 15)); }
        }
      }
      // ---- race control (mirrors race() in games3.js) ----
      function end() {
        if (over || !(X.isHost || X.solo)) return;
        over = true;
        const a = scoreOf('h'), b = scoreOf('g'), w = a === b ? 'draw' : a > b ? 'h' : 'g';
        X.send({ t: 'flend' });
        const line = k => `${nm(k)} ${scoreOf(k)} (🐾${P[k].n} alive, 🥚${P[k].pods}, ☠️${P[k].crashes})`;
        X.event(`🏁 Night Flight: ${line('h')} vs ${line('g')}. ${w === 'draw' ? 'Dead heat!' : nm(w) + ' wins!'}`);
        setTimeout(() => X.end(w), 600);
      }
      function checkEnd() {
        if (over || !startAt || elapsed() < FL_TIME * 1000) return;
        if (X.isHost || X.solo) end();
        else if (!sentDone) { sentDone = true; sendState(); X.send({ t: 'fdone' }); }
      }
      function onPeer(d) {
        if (!d) return;
        if (d.t === 'fs' && (d.k === 'h' || d.k === 'g') && d.k !== X.me && Array.isArray(d.s)) {
          const q = P[d.k], s = d.s.map(v => +v || 0), n = clamp(s[2] | 0, 1, FL_MAXN);
          if (q.seen && n < q.n) burst(q.x, q.y, COL[d.k]);
          q.ty = clamp(s[0] / 1000, 0, 1); q.tx = s[1] / 1000; q.n = n; q.sz = clamp(s[3] | 0, 0, 2);
          q.sc = Math.round(s[4]); q.crashes = s[5] | 0; q.pods = s[6] | 0; q.pen = s[7] | 0;
          q.sh = s[8] ? 480 : 0; q.gh = s[9] ? 300 : 0;
          if (!q.seen) { q.x = q.tx; q.y = q.ty; q.seen = true; }
        }
        if (d.t === 'fs' && !X.isHost && d.e != null && Number.isFinite(+d.e)) align(+d.e);
        if (d.t === 'fcd' && !X.isHost) { cd = Math.max(0, +d.cd | 0); if (cd === 0) align(+d.e || 0); }
        if (d.t === 'fdone' && X.isHost && startAt && elapsed() > (FL_TIME - 3) * 1000) end();
        if (d.t === 'flend') over = true;
      }
      function update() {
        tickPause(); if (over || X.paused()) return;
        if (cd > 0) { cd--; if (cd <= 0 && !startAt) startAt = now(); if (X.isHost && !X.solo && cd % 30 === 0) X.send({ t: 'fcd', cd, e: elapsed() }); return; }
        if (!startAt) startAt = now();
        checkEnd(); if (over || sentDone) return;
        fr = Math.floor(elapsed() / (1000 / 60));
        if (fr - simF > 20) { const jump = camAt(fr - 20) - camAt(simF); for (const k of mine) P[k].x += jump; simF = fr - 20; }
        while (simF < fr) { simF++; for (const k of mine) step(k, simF); }
        if (!X.solo) {
          const q = P[other(X.me)];
          if (q.seen) { q.x += csAt(fr); q.x += (q.tx - q.x) * 0.15; q.y += (q.ty - q.y) * 0.25; }
          if (++sendT % 6 === 0) sendState();
        }
        for (let i = FX.length - 1; i >= 0; i--) { const e = FX[i]; e.x += e.vx; e.y += e.vy; if (!e.txt) e.vy += 0.0003; if (--e.l <= 0) FX.splice(i, 1); }
      }
      // ---- drawing ----
      let hudStr = '';
      function draw() {
        const w = c._w, h = c._h, s = h, f = fr, cam = camAt(f), vw = w / h, SX = x => (x - cam) * s;
        // sky
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#0a0322'); g.addColorStop(0.45, '#2b0b4f'); g.addColorStop(0.75, '#7a1b6a'); g.addColorStop(1, '#0c3a4a');
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        // moon
        const mx = w * 0.74 - cam * s * 0.02, my = h * 0.2, mg = ctx.createRadialGradient(mx, my, 4, mx, my, h * 0.22);
        mg.addColorStop(0, 'rgba(255,220,255,.95)'); mg.addColorStop(0.18, 'rgba(255,150,230,.55)'); mg.addColorStop(1, 'rgba(255,80,200,0)');
        ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mx, my, h * 0.22, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.55)';
        for (let i = 0; i < 26; i++) { const x = ((i * 97 - cam * s * 0.05) % w + w) % w; ctx.fillRect(x, (i * 53) % (h * 0.45), 1.4, 1.4); }
        // parallax forest layers
        const layer = (par, sp, col, base, ht, kd) => {
          const off = cam * s * par, i0 = Math.floor(off / sp) - 1, i1 = Math.ceil((off + w) / sp) + 1;
          ctx.fillStyle = col; ctx.beginPath();
          for (let i = i0; i <= i1; i++) {
            const a = hash(i * 3 + kd), x = i * sp - off + a * sp * 0.5, th = ht * (0.55 + hash(i * 7 + kd) * 0.7), tw = sp * (0.4 + a * 0.35);
            for (let t = 0; t < 3; t++) { const y0 = base - th * t * 0.28; ctx.moveTo(x - tw / 2 * (1 - t * 0.22), y0); ctx.lineTo(x, y0 - th * 0.55); ctx.lineTo(x + tw / 2 * (1 - t * 0.22), y0); }
          }
          ctx.fill(); ctx.fillRect(0, base - 1, w, h - base + 1);
        };
        layer(0.12, 46, '#3c1466', h * 0.78, h * 0.3, 1);
        const fog = ctx.createLinearGradient(0, h * 0.55, 0, h); fog.addColorStop(0, 'rgba(255,60,170,0)'); fog.addColorStop(1, 'rgba(0,220,220,.18)');
        ctx.fillStyle = fog; ctx.fillRect(0, h * 0.55, w, h * 0.45);
        layer(0.3, 64, '#21093f', h * 0.86, h * 0.36, 2);
        // glowing mushrooms + fireflies on the mid layer
        { const off = cam * s * 0.3, i0 = Math.floor(off / 38) - 1, i1 = Math.ceil((off + w) / 38) + 1;
          for (let i = i0; i <= i1; i++) { if (hash(i * 11) < 0.55) continue; const x = i * 38 - off + hash(i * 5) * 20, y = h * 0.86 - 2; ctx.fillStyle = hash(i) < 0.5 ? 'rgba(0,240,255,.8)' : 'rgba(255,60,190,.8)'; ctx.beginPath(); ctx.ellipse(x, y - 4, 4, 2.5, 0, Math.PI, 0); ctx.fill(); ctx.fillRect(x - 0.7, y - 4, 1.4, 4); } }
        for (let i = 0; i < 16; i++) { const x = ((i * 71 + Math.sin(f * 0.02 + i) * 20 - cam * s * 0.5) % w + w) % w, y = h * (0.3 + 0.5 * hash(i * 13)) + Math.sin(f * 0.03 + i * 2) * 10; ctx.fillStyle = `rgba(190,255,90,${0.35 + 0.35 * Math.sin(f * 0.08 + i)})`; ctx.beginPath(); ctx.arc(x, y, 1.6, 0, 7); ctx.fill(); }
        layer(0.6, 90, '#12052a', h * 0.93, h * 0.42, 3);
        // speed + anti-gravity zones
        for (const z of ZN) {
          const x0 = SX(z.x), x1 = SX(z.x + z.w); if (x1 < 0 || x0 > w) continue;
          if (z.ag) {
            ctx.fillStyle = 'rgba(160,80,255,.14)'; ctx.fillRect(x0, 0, x1 - x0, h);
            ctx.fillStyle = 'rgba(220,160,255,.6)'; ctx.font = 'bold 18px -apple-system'; ctx.textAlign = 'center';
            for (let y = 0.2; y < 0.9; y += 0.22) ctx.fillText('⇅', (x0 + x1) / 2 + Math.sin(f * 0.05 + y * 9) * 5, ((y - f * 0.004) % 1 + 1) % 1 * h);
            ctx.font = 'bold 10px -apple-system'; ctx.fillText('ANTIGRAV', (x0 + x1) / 2, h * 0.2);
            continue;
          }
          const fast = z.f > 1; ctx.fillStyle = fast ? 'rgba(0,255,170,.13)' : 'rgba(80,140,255,.16)'; ctx.fillRect(x0, 0, x1 - x0, h);
          ctx.fillStyle = fast ? 'rgba(0,255,170,.55)' : 'rgba(120,170,255,.6)'; ctx.font = 'bold 18px -apple-system'; ctx.textAlign = 'center';
          for (let y = 0.25; y < 0.85; y += 0.2) ctx.fillText(fast ? '»' : '«', (x0 + x1) / 2 + (fast ? 1 : -1) * ((f * 0.6) % 12), y * h);
          ctx.font = 'bold 10px -apple-system'; ctx.fillText(fast ? 'FAST' : 'SLOW', (x0 + x1) / 2, h * 0.2);
        }
        // foreground silhouettes: terrain
        const SIL = '#040108';
        ctx.fillStyle = SIL; ctx.beginPath(); ctx.moveTo(0, 0);
        for (let px = 0; px <= w + 6; px += 6) ctx.lineTo(px, ceilY(cam + px / s) * s);
        ctx.lineTo(w + 6, 0); ctx.fill();
        ctx.beginPath(); ctx.moveTo(0, h);
        for (let px = 0; px <= w + 6; px += 6) ctx.lineTo(px, gndY(cam + px / s) * s);
        ctx.lineTo(w + 6, h); ctx.fill();
        ctx.strokeStyle = 'rgba(0,255,214,.35)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); for (let px = 0; px <= w + 6; px += 6) ctx.lineTo(px, ceilY(cam + px / s) * s); ctx.stroke();
        ctx.beginPath(); for (let px = 0; px <= w + 6; px += 6) ctx.lineTo(px, gndY(cam + px / s) * s); ctx.stroke();
        // vines and grass
        ctx.strokeStyle = SIL; ctx.lineWidth = 2;
        { const i0 = Math.floor(cam / 0.07), i1 = Math.ceil((cam + vw) / 0.07);
          ctx.beginPath();
          for (let i = i0; i <= i1; i++) {
            const wx = i * 0.07, x = SX(wx), a = hash(i * 17);
            if (a > 0.6) { const y0 = ceilY(wx) * s; ctx.moveTo(x, y0); ctx.quadraticCurveTo(x + Math.sin(f * 0.03 + i) * 4, y0 + a * 30, x, y0 + a * 55); }
            const gy = gndY(wx) * s; ctx.moveTo(x, gy + 1); ctx.lineTo(x - 3, gy - 6 - a * 6); ctx.moveTo(x + 5, gy + 1); ctx.lineTo(x + 7, gy - 4 - a * 5);
          }
          ctx.stroke(); }
        // hazards
        for (const o of HZ) {
          if (o.x < cam - 0.7) continue; if (o.x > cam + vw + 0.7) break;
          const x = SX(o.x);
          if (o.k === 'gate') {
            const top = (o.cy - o.gap / 2) * s, bot = (o.cy + o.gap / 2) * s, hw = o.hw * s, rim = o.narrow ? 'rgba(199,125,255,.9)' : 'rgba(255,45,149,.75)';
            ctx.fillStyle = SIL; ctx.strokeStyle = rim; ctx.lineWidth = 2;
            const trunk = (y0, y1, dir) => { ctx.beginPath(); ctx.moveTo(x - hw, y0); for (let y = y0; dir * (y1 - y) > 0; y += dir * 10) ctx.lineTo(x - hw + (hash(Math.round(y) + o.x * 99) * 4 - 2), y); ctx.lineTo(x - hw * 0.6, y1); ctx.lineTo(x, y1 + dir * 7); ctx.lineTo(x + hw * 0.6, y1); ctx.lineTo(x + hw, y0); ctx.closePath(); ctx.fill(); ctx.stroke(); };
            trunk(ceilY(o.x) * s - 4, top, 1); trunk(gndY(o.x) * s + 4, bot, -1);
          } else if (o.k === 'saw') {
            const [, sy] = sawPos(o, f), y = sy * s, r = o.r * s;
            ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, (o.y - o.amp) * s); ctx.lineTo(x, (o.y + o.amp) * s); ctx.stroke();
            ctx.save(); ctx.translate(x, y); ctx.rotate(f * 0.25);
            ctx.fillStyle = SIL; ctx.strokeStyle = 'rgba(255,50,50,.9)'; ctx.lineWidth = 1.5; ctx.beginPath();
            for (let j = 0; j < 28; j++) { const a = j / 28 * 6.283, rr = j % 2 ? r * 1.0 : r * 0.78; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
            ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#5a0b14'; ctx.beginPath(); ctx.arc(0, 0, r * 0.25, 0, 7); ctx.fill(); ctx.restore();
          } else if (o.k === 'pend') {
            const [bx, by, py] = pendPos(o, f), r = o.r * s;
            ctx.strokeStyle = '#1d1030'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x, py * s); ctx.lineTo(SX(bx), by * s); ctx.stroke();
            ctx.fillStyle = SIL; ctx.strokeStyle = 'rgba(255,140,40,.85)'; ctx.lineWidth = 1.5; ctx.beginPath();
            for (let j = 0; j < 20; j++) { const a = j / 20 * 6.283, rr = j % 2 ? r * 1.15 : r * 0.85; ctx.lineTo(SX(bx) + Math.cos(a) * rr, by * s + Math.sin(a) * rr); }
            ctx.closePath(); ctx.fill(); ctx.stroke();
          } else if (o.k === 'boul') {
            const [bx, by] = boulPos(o, f), r = o.r * s, X0 = SX(bx), Y0 = by * s;
            ctx.fillStyle = SIL; ctx.strokeStyle = 'rgba(255,90,60,.6)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(X0, Y0, r, 0, 7); ctx.fill(); ctx.stroke();
            ctx.save(); ctx.translate(X0, Y0); ctx.rotate(bx / o.r); ctx.strokeStyle = 'rgba(255,90,60,.35)'; ctx.beginPath(); ctx.moveTo(-r * 0.6, 0); ctx.lineTo(r * 0.1, -r * 0.2); ctx.lineTo(r * 0.5, r * 0.4); ctx.stroke(); ctx.restore();
          } else if (o.k === 'block') {
            const ks = X.solo ? ['h', 'g'] : [X.me];
            ks.forEach((k, ix) => {
              if (ix && o.push.g === o.push.h) return;
              const bx = SX(o.x + o.push[k]), hw = o.hw * s;
              ctx.globalAlpha = ix ? 0.45 : 1; ctx.fillStyle = '#0b0614'; ctx.strokeStyle = 'rgba(0,255,214,.7)'; ctx.lineWidth = 1.5;
              ctx.fillRect(bx - hw, o.y * s - hw, hw * 2, hw * 2); ctx.strokeRect(bx - hw, o.y * s - hw, hw * 2, hw * 2);
              ctx.fillStyle = 'rgba(0,255,214,.6)'; ctx.font = 'bold 12px -apple-system'; ctx.textAlign = 'center'; ctx.fillText('⇢', bx, o.y * s + 4);
              ctx.globalAlpha = 1;
            });
          }
        }
        // pickups
        const PKC = { pod: ['#3df5ff', '🥚'], grow: ['#7dff5a', '⇧'], shrink: ['#c77dff', '⇩'], heat: ['#ff7a1a', '🔥'], shield: ['#3ec8ff', '🛡'], ghost: ['#cfe3ff', '👻'] };
        for (const q of PK) {
          if (q.x < cam - 0.1) continue; if (q.x > cam + vw + 0.1) break;
          const gone = mine.every(k => q.took[k]); if (gone) continue;
          const x = SX(q.x), y = q.y * s + Math.sin(f * 0.06 + q.x * 9) * 4, [col, ic] = PKC[q.k], r = (q.k === 'heat' ? 0.034 + Math.sin(f * 0.15) * 0.005 : 0.028) * s;
          ctx.globalAlpha = mine.some(k => q.took[k]) ? 0.4 : 1;
          const rg = ctx.createRadialGradient(x, y, 1, x, y, r * 1.9); rg.addColorStop(0, col); rg.addColorStop(0.45, col + '88'); rg.addColorStop(1, col + '00');
          ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y, r * 1.9, 0, 7); ctx.fill();
          ctx.fillStyle = '#0a0414'; ctx.font = `bold ${Math.round(r * 1.2)}px -apple-system`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(ic, x, y + 1); ctx.textBaseline = 'alphabetic';
          ctx.globalAlpha = 1;
        }
        // flocks
        const critter = (x, y, r, col, fl, i, alpha, tilt) => {
          ctx.globalAlpha = alpha * 0.2; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r * 1.8, 0, 7); ctx.fill();
          ctx.globalAlpha = alpha; ctx.fillStyle = '#05020a';
          ctx.save(); ctx.translate(x - r * 0.25, y - r * 0.1); ctx.rotate((tilt || 0) + (fl > 0 ? -0.35 : 0.15 + Math.sin(f * 0.25 + i) * 0.15));
          ctx.beginPath(); ctx.ellipse(-r * 0.7, 0, r * 0.95, r * 0.34, 0, 0, 7); ctx.fill(); ctx.restore();
          ctx.beginPath(); for (let j = 0; j < 18; j++) { const a = j / 18 * 6.283, rr = r * (j % 2 ? 1.13 : 0.9); ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.fill();
          for (const [ex, ey, er] of [[0.18, -0.18, 0.2], [0.58, -0.12, 0.17]]) {
            ctx.fillStyle = col; ctx.globalAlpha = alpha * 0.5; ctx.beginPath(); ctx.arc(x + r * ex, y + r * ey, r * er * 1.8, 0, 7); ctx.fill();
            ctx.globalAlpha = alpha; ctx.beginPath(); ctx.arc(x + r * ex, y + r * ey, r * er, 0, 7); ctx.fill();
            ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + r * (ex + 0.04), y + r * (ey - 0.03), r * er * 0.4, 0, 7); ctx.fill();
          }
          ctx.globalAlpha = 1;
        };
        const flock = (k, ghost) => {
          const p = P[k]; if (ghost && !p.seen) return;
          const sc = SCALE[p.sz], blink = p.inv > 0 && Math.floor(p.inv / 5) % 2;
          const gho = !ghost && p.gh > 0, tilt = ghost ? 0 : clamp(-(p.vy || 0) * 55, -0.6, 0.5);
          for (let i = p.n - 1; i >= 0; i--) { const [cx, cy] = clonePos(p, i, f); critter(SX(cx), cy * s, CR * s * sc * 1.15, COL[k], ghost ? 0 : p.flap, i, ghost ? 0.45 : blink ? 0.35 : gho ? 0.5 : 1, tilt); }
          if (!ghost && p.sh > 0) { const [cx, cy] = clonePos(p, 0, f); ctx.strokeStyle = 'rgba(62,200,255,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(SX(cx), cy * s, CR * s * sc * 2.6, 0, 7); ctx.stroke(); }
          if (ghost || X.solo) { ctx.fillStyle = COL[k]; ctx.font = 'bold 11px -apple-system'; ctx.textAlign = 'center'; ctx.globalAlpha = ghost ? 0.7 : 0.9; ctx.fillText(`${nm(k)} ×${p.n}`, SX(p.x), (p.y - 0.06 * sc) * s - 6); ctx.globalAlpha = 1; }
        };
        if (X.solo) { flock('h', false); flock('g', false); } else { flock(other(X.me), true); flock(X.me, false); }
        for (const e of FX) {
          ctx.globalAlpha = Math.min(1, e.l / 30);
          if (e.txt) { ctx.fillStyle = e.col; ctx.font = 'bold 15px -apple-system'; ctx.textAlign = 'center'; ctx.fillText(e.txt, SX(e.x), e.y * s); }
          else { ctx.fillStyle = e.col; ctx.beginPath(); ctx.arc(SX(e.x), e.y * s, 2.2, 0, 7); ctx.fill(); }
        }
        ctx.globalAlpha = 1;
        if (X.solo) { ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(w / 2 - 0.5, 0, 1, h); }
        if (cd > 0) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = 'bold 44px -apple-system'; ctx.textAlign = 'center'; ctx.fillText(Math.ceil(cd / 60), w / 2, h / 2); ctx.font = '15px -apple-system'; ctx.fillText('Hold to fly · keep your flock alive', w / 2, h / 2 + 30); }
        const tl = Math.max(0, Math.ceil(FL_TIME - elapsed() / 1000)), SZ = ['', ' ⇧', ' ⇩'];
        const FXG = p => (p.sh > 0 ? ' 🛡' : '') + (p.gh > 0 ? ' 👻' : '') + (p.ag ? ' ⇅' : '');
        const str = `<span class="on" data-fl="h" data-n="${P.h.n}">🔴 ${esc(nm('h'))} 🐾${P.h.n}${SZ[P.h.sz]}${FXG(P.h)} · <b>${scoreOf('h')}</b></span><span>⏱ ${tl}s</span><span class="on" data-fl="g" data-n="${P.g.n}"><b>${scoreOf('g')}</b> · 🐾${P.g.n}${SZ[P.g.sz]}${FXG(P.g)} ${esc(nm('g'))} 🟡</span>`;
        if (str !== hudStr) { hudStr = str; hud.innerHTML = str; }
      }
      const stop = loop({ update, draw });
      const iv = setInterval(() => { tickPause(); checkEnd(); }, 1000); // deadline check even when rAF is throttled
      const onR = () => fit(); window.addEventListener('resize', onR);
      return { onPeer, destroy() { stop(); clearInterval(iv); window.removeEventListener('resize', onR); } };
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
