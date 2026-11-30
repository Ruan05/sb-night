// Hot Moves: Charm Crush — a Candy-Crush-style PvP match-3 duel (original build).
// Each phone plays its own 7×7 board from the SAME seeded opening board; swaps only
// count when they make a 3+; cascades resolve with gravity + seeded refills; 4-matches
// push a frozen blocker row onto the partner's board. Solo = 2048-Race-style turns.
// All spicy text goes through H().moment / H().trig only.
(function () {
  const H = () => window.HM;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mulberry = seed => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const N = (v, d, lo, hi) => { const n = v === null || v === '' ? NaN : Number(v); return Number.isFinite(n) ? clamp(n, lo == null ? -1e12 : lo, hi == null ? 1e12 : hi) : d; };
  const now = () => Date.now();
  const NN = 7, TYPES = 5, BLOCK = 9;
  const KIND = ['heart', 'star', 'drop', 'moon', 'gem'];
  const COL = ['#ff5f9e', '#ffd23f', '#4ad9ff', '#b07dff', '#4ade80'];
  const DUR = { quick: 45000, classic: 75000, challenge: 90000 };

  function life() {
    const iv = [], to = new Set(), ls = []; let raf = 0, alive = true;
    return {
      get alive() { return alive; },
      every(fn, ms) { iv.push(setInterval(() => { if (alive) fn(); }, ms)); },
      after(fn, ms) { const id = setTimeout(() => { to.delete(id); if (alive) fn(); }, ms); to.add(id); },
      on(t, ty, fn, o) { t.addEventListener(ty, fn, o); ls.push([t, ty, fn, o]); },
      loop(fn) { let last = performance.now(); const f = ts => { if (!alive) return; const dt = Math.min(0.05, Math.max(0, (ts - last) / 1000)); last = ts; fn(dt); raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); },
      kill() { alive = false; iv.forEach(clearInterval); to.forEach(clearTimeout); to.clear(); ls.forEach(([t, ty, fn, o]) => t.removeEventListener(ty, fn, o)); cancelAnimationFrame(raf); },
    };
  }
  function mkCanvas(el, aspect, help) {
    const { esc } = H();
    el.innerHTML = `<div class="rthud"></div><div class="rtbox"></div><p class="muted small">${esc(help)}</p>`;
    const hud = el.querySelector('.rthud'), box = el.querySelector('.rtbox');
    const c = document.createElement('canvas'); c.className = 'rtc'; c.style.touchAction = 'none'; box.appendChild(c);
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    let W = Math.min(el.clientWidth || 340, 460), Hh = W * aspect; const lim = window.innerHeight - 230;
    if (Hh > lim) { Hh = Math.max(240, lim); W = Hh / aspect; }
    W = Math.floor(W); Hh = Math.floor(Hh);
    c.style.width = W + 'px'; c.style.height = Hh + 'px'; c.width = W * dpr; c.height = Hh * dpr;
    const ctx = c.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { hud, c, ctx, W, H: Hh };
  }
  function clock(X, dur, cd) {
    let startAt = now() + (cd == null ? 3000 : cd), pz = 0;
    return {
      tick() { if (X.paused()) { if (!pz) pz = now(); } else if (pz) { startAt += now() - pz; pz = 0; } },
      el() { return (pz || now()) - startAt; },
      left() { return clamp(dur - this.el(), 0, dur); },
      align(e) { const s = now() - e; if (Math.abs(s - startAt) > 300) startAt = s; },
      reset(c2) { startAt = now() + (c2 == null ? 3000 : c2); pz = 0; },
    };
  }
  const rrect = (ctx, x, y, w, h, r) => { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
  function bigText(ctx, x, y, t, size, col) {
    ctx.textAlign = 'center'; ctx.font = `800 ${size}px -apple-system,system-ui`; ctx.fillStyle = col || '#fff';
    ctx.shadowColor = col || '#ff5f9e'; ctx.shadowBlur = 12; ctx.fillText(t, x, y); ctx.shadowBlur = 0;
  }
  const veil = (ctx, x, y, w, h, a) => { ctx.fillStyle = `rgba(24,10,34,${a == null ? 0.62 : a})`; ctx.fillRect(x, y, w, h); };

  // ---------- board logic ----------
  const idx = (r, c) => r * NN + c;
  function runsOf(b) {
    const out = [];
    for (let r = 0; r < NN; r++) for (let c = 0; c < NN;) {
      const v = b[idx(r, c)]; if (v >= TYPES) { c++; continue; }
      let e = c + 1; while (e < NN && b[idx(r, e)] === v) e++;
      if (e - c >= 3) out.push(Array.from({ length: e - c }, (_, i) => idx(r, c + i)));
      c = e;
    }
    for (let c = 0; c < NN; c++) for (let r = 0; r < NN;) {
      const v = b[idx(r, c)]; if (v >= TYPES) { r++; continue; }
      let e = r + 1; while (e < NN && b[idx(e, c)] === v) e++;
      if (e - r >= 3) out.push(Array.from({ length: e - r }, (_, i) => idx(r + i, c)));
      r = e;
    }
    return out;
  }
  const matchedSet = runs => { const s = new Set(); runs.forEach(rn => rn.forEach(i => s.add(i))); return s; };
  const hasMatch = b => runsOf(b).length > 0;
  function freshBoard(rnd) {
    const b = Array(NN * NN).fill(0);
    for (let i = 0; i < b.length; i++) b[i] = Math.floor(rnd() * TYPES);
    let guard = 0;
    while (hasMatch(b) && guard++ < 400) {
      for (const rn of runsOf(b)) for (const i of rn) b[i] = Math.floor(rnd() * TYPES);
    }
    return b;
  }
  function swapMakes(b, a, c) {
    const t = b[a]; b[a] = b[c]; b[c] = t;
    const ok = hasMatch(b);
    const u = b[a]; b[a] = b[c]; b[c] = u;
    return ok;
  }
  function anyMove(b) {
    for (let r = 0; r < NN; r++) for (let c = 0; c < NN; c++) {
      const i = idx(r, c);
      if (c + 1 < NN && b[i] < TYPES && b[i + 1] < TYPES && swapMakes(b, i, i + 1)) return [i, i + 1];
      if (r + 1 < NN && b[i] < TYPES && b[i + NN] < TYPES && swapMakes(b, i, i + NN)) return [i, i + NN];
    }
    return null;
  }

  const match = {
    name: 'Charm Crush', emoji: '🍬', desc: window.HM_FAMILY ? 'Match-3 duel on the same seeded board. 4-matches push frozen rows to the other side; 5-matches and long cascades earn bonus points.' : 'Match-3 duel on the same seeded board. 4-matches push frozen rows onto your partner; 5-matches and long cascades earn moments.', rt: true,
    init(g) { g.seed = H().rnd(1e9); },
    mount(el, X) {
      const { esc, nm, other, trig, moment } = H();
      const lf = life(), host = X.isHost || X.solo;
      const fmt = ['quick', 'classic', 'challenge'].includes(X.g && X.g.format) ? X.g.format : 'classic';
      const BASE = DUR[fmt] || 75000;
      const TURN = Math.round(BASE * (X.solo ? 0.6 : 1));
      const DURM = X.solo ? TURN : BASE;
      const ui = mkCanvas(el, 1.24, X.solo
        ? `Take turns on the same board: ${nm('h')} plays ${Math.round(TURN / 1000)} s, then ${nm('g')} plays ${Math.round(TURN / 1000)} s. Tap two neighbouring candies to swap them.`
        : window.HM_FAMILY ? 'Tap two neighbouring candies to swap. 4-match sends a frozen row to the other side; 5-matches and long cascades earn bonus points. Highest score wins.' : 'Tap two neighbouring candies to swap. 4-match sends a frozen row to your partner; 5-matches and long cascades earn moments. Highest score wins.');
      const { c, ctx, W, hud } = ui, Hh = ui.H, top = Hh - W;
      const pad = W * 0.03, cs = (W - pad * 2) / NN, by0 = top + pad;

      const mkP = () => { const r = mulberry(X.g.seed); const b = freshBoard(r); return { b, r, sc: 0, sel: -1, casc: 0, busy: false, done: false, fall: {}, pop: {}, best: 0 }; };
      const P = { h: mkP(), g: mkP() };
      const pv = { sc: 0, done: false, b: '' };
      const ck = clock(X, DURM);
      let phase = X.solo ? 'p1' : 'run', over = false, sentDone = false, final = null, lastTick = 0, ghostT = 0;

      const active = () => (X.solo ? (phase === 'p1' ? 'h' : phase === 'p2' ? 'g' : null) : X.me);
      const live = k => !!k && !over && !X.paused() && ck.el() >= 0 && ck.left() > 0 && !P[k].done;

      function sendMine() {
        if (X.solo) return;
        const p = P[X.me];
        X.send({ t: 'mb', s: p.sc, b: p.b.map(v => (v >= TYPES ? 5 : v)).join(''), d: p.done ? 1 : 0 });
      }
      function toast(t) { if (t) X.event(t); }

      // one cascade step: clear → gravity → refill → maybe again
      function step(k) {
        const p = P[k]; if (over) return;
        const runs = runsOf(p.b);
        if (!runs.length) {
          p.casc = 0; p.busy = false;
          if (!anyMove(p.b)) { // dead board: shuffle it
            p.b = freshBoard(p.r); p.sel = -1; toast(`🔀 ${nm(k)}'s board had no moves — reshuffled.`);
          }
          return;
        }
        p.casc++;
        const set = matchedSet(runs);
        const t = performance.now();
        // melt frozen blockers next to a cleared candy
        for (let i = 0; i < p.b.length; i++) if (p.b[i] === BLOCK) {
          const r = Math.floor(i / NN), c = i % NN;
          const nb = [r > 0 ? i - NN : -1, r < NN - 1 ? i + NN : -1, c > 0 ? i - 1 : -1, c < NN - 1 ? i + 1 : -1];
          if (nb.some(j => j >= 0 && set.has(j))) { p.b[i] = Math.floor(p.r() * TYPES); p.pop[i] = t; }
        }
        const gain = set.size * 10 * p.casc;
        p.sc += gain; if (gain > p.best) p.best = gain;
        set.forEach(i => { p.pop[i] = t; p.b[i] = -1; }); // clear first — gravity must not re-write them
        // 4-match → junk row to the partner; 5-match → moment
        const four = runs.some(rn => rn.length === 4), five = runs.some(rn => rn.length >= 5);
        if (four) {
          if (X.solo) toast(`🧊 ${nm(k)} made a 4-match!`);
          else { X.send({ t: 'mj' }); toast(`🧊 ${nm(k)} sent a frozen row to ${nm(other(k))}!`); }
        }
        if (five) toast(`💥 5-match! ${moment(other(k), 8)}`);
        else if (p.casc >= 3) toast(`🌊 ${p.casc}× cascade! ${moment(other(k), 10)}`);
        // gravity + refill: blocks are immovable; cleared cells (-1) compact downward
        for (let col = 0; col < NN; col++) {
          const slots = [], vals = [];
          for (let r = NN - 1; r >= 0; r--) {
            const i = idx(r, col);
            if (p.b[i] === BLOCK) continue;
            slots.push(i);
            if (p.b[i] !== -1) vals.push(p.b[i]);
          }
          for (let s = 0; s < slots.length; s++) p.b[slots[s]] = s < vals.length ? vals[s] : -1;
          let n = 0;
          for (let s = vals.length; s < slots.length; s++) { p.b[slots[s]] = Math.floor(p.r() * TYPES); p.fall[slots[s]] = t + n * 22; n++; }
        }
        sendMine();
        lf.after(() => { if (!over && P[k] === p) step(k); }, 170);
      }

      function trySwap(k, a, b) {
        const p = P[k]; if (!p || p.busy || !live(k)) return;
        if (p.b[a] === BLOCK || p.b[b] === BLOCK) { p.sel = -1; return; }
        if (!swapMakes(p.b, a, b)) { p.sel = b; return; }
        const t = p.b[a]; p.b[a] = p.b[b]; p.b[b] = t;
        p.sel = -1; p.busy = true; p.casc = 0;
        step(k);
      }
      function tapCell(k, r, c) {
        const p = P[k]; if (!p || !live(k) || p.busy) return;
        const i = idx(r, c);
        if (p.sel < 0) { p.sel = i; return; }
        if (p.sel === i) { p.sel = -1; return; }
        const pr = Math.floor(p.sel / NN), pc = p.sel % NN;
        if (Math.abs(pr - r) + Math.abs(pc - c) === 1) trySwap(k, p.sel, i);
        else p.sel = i;
      }
      function insertJunk(k) {
        const p = P[k];
        const hole = Math.floor(p.r() * NN), row = 1 + Math.floor(p.r() * (NN - 2));
        for (let r = 0; r < row; r++) for (let c = 0; c < NN; c++) p.b[idx(r, c)] = p.b[idx(r + 1, c)];
        for (let c = 0; c < NN; c++) p.b[idx(row, c)] = c === hole ? Math.floor(p.r() * TYPES) : BLOCK;
        p.sel = -1;
      }

      function turnDone(k) {
        P[k].done = true;
        if (X.solo) {
          if (phase === 'p1') { phase = 'hand'; return; }
          if (phase === 'p2') finish(); return;
        }
        if (!host && !sentDone) { sentDone = true; sendMine(); X.send({ t: 'md' }); }
        if (host) maybeEnd();
      }
      function maybeEnd() {
        if (over || !host || X.solo) return;
        if (ck.left() <= 0 || (P[X.me].done && pv.done)) finish();
      }
      function finish() {
        if (over || !host) return;
        over = true; phase = 'over';
        const sh = X.solo ? P.h.sc : X.me === 'h' ? P.h.sc : pv.sc;
        const sg = X.solo ? P.g.sc : X.me === 'g' ? P.g.sc : pv.sc;
        final = [sh, sg];
        const w = sh === sg ? 'draw' : sh > sg ? 'h' : 'g';
        X.send({ t: 'me', s: final });
        toast(`🏁 ${nm('h')} ${sh} vs ${nm('g')} ${sg}`);
        lf.after(() => X.end(w), 1600);
      }
      function tick() {
        ck.tick(); if (over) return;
        if (X.solo) {
          const k = active();
          if (k && ck.left() <= 0 && !P[k].done) turnDone(k);
          return;
        }
        if (ck.left() <= 0 && !P[X.me].done) turnDone(X.me);
        if (host) {
          maybeEnd();
          const t = now(); if (t - lastTick > 700) { lastTick = t; sendMine(); }
        }
      }
      lf.every(tick, 200);
      lf.every(() => { if (!X.solo && !host) sendMine(); }, 700);

      const pos = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      lf.on(c, 'pointerdown', e => {
        e.preventDefault();
        if (X.solo && phase === 'hand') { phase = 'p2'; ck.reset(); return; }
        const [x, y] = pos(e);
        const col = Math.floor((x - pad) / cs), row = Math.floor((y - by0) / cs);
        if (row < 0 || row >= NN || col < 0 || col >= NN) return;
        const k = active(); if (k) tapCell(k, row, col);
      });

      function onPeer(d) {
        if (!d) return;
        if (d.t === 'mb') {
          pv.sc = N(d.s, 0, 0, 1e7) | 0;
          if (typeof d.b === 'string' && /^[0-9]{49}$/.test(d.b)) pv.b = d.b;
          if (N(d.d, 0) > 0) pv.done = true;
          if (host) maybeEnd();
        }
        if (d.t === 'mj') { insertJunk(X.me); toast('🧊 A frozen row landed on your board!'); }
        if (d.t === 'md' && host) { pv.done = true; maybeEnd(); }
        if (d.t === 'me' && !host) { over = true; phase = 'over'; if (Array.isArray(d.s)) final = [N(d.s[0], 0, 0, 1e7) | 0, N(d.s[1], 0, 0, 1e7) | 0]; }
      }

      // ---------- drawing ----------
      function candy(type, x, y, r, t, seed) {
        const col = COL[type];
        ctx.fillStyle = 'rgba(0,0,0,.28)';
        ctx.beginPath(); ctx.ellipse(x, y + r * 0.72, r * 0.78, r * 0.28, 0, 0, 7); ctx.fill();
        ctx.fillStyle = col;
        if (type === 0) { // heart
          ctx.beginPath();
          ctx.moveTo(x, y + r * 0.72);
          ctx.bezierCurveTo(x - r * 1.15, y - r * 0.12, x - r * 0.5, y - r * 0.95, x, y - r * 0.3);
          ctx.bezierCurveTo(x + r * 0.5, y - r * 0.95, x + r * 1.15, y - r * 0.12, x, y + r * 0.72);
          ctx.fill();
        } else if (type === 1) { // star
          ctx.beginPath();
          for (let i = 0; i < 10; i++) {
            const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.46 : r * 0.98;
            const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
            i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
          }
          ctx.closePath(); ctx.fill();
        } else if (type === 2) { // drop
          ctx.beginPath();
          ctx.moveTo(x, y - r * 0.98);
          ctx.bezierCurveTo(x + r * 0.9, y - r * 0.1, x + r * 0.78, y + r * 0.86, x, y + r * 0.86);
          ctx.bezierCurveTo(x - r * 0.78, y + r * 0.86, x - r * 0.9, y - r * 0.1, x, y - r * 0.98);
          ctx.fill();
        } else if (type === 3) { // moon crescent
          ctx.beginPath(); ctx.arc(x, y, r * 0.92, 0, 7); ctx.fill();
          ctx.globalCompositeOperation = 'destination-out';
          ctx.beginPath(); ctx.arc(x + r * 0.44, y - r * 0.26, r * 0.8, 0, 7); ctx.fill();
          ctx.globalCompositeOperation = 'source-over';
        } else { // gem
          ctx.beginPath();
          ctx.moveTo(x, y - r * 0.95); ctx.lineTo(x + r * 0.86, y); ctx.lineTo(x, y + r * 0.95); ctx.lineTo(x - r * 0.86, y);
          ctx.closePath(); ctx.fill();
        }
        ctx.fillStyle = 'rgba(255,255,255,.55)';
        ctx.beginPath(); ctx.ellipse(x - r * 0.28, y - r * 0.34, r * 0.2, r * 0.13, -0.6, 0, 7); ctx.fill();
      }
      function blockCandy(x, y, r) {
        ctx.fillStyle = '#7d8a99'; rrect(ctx, x - r, y - r, r * 2, r * 2, r * 0.28); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = Math.max(1, r * 0.1);
        ctx.beginPath(); ctx.moveTo(x - r * 0.6, y - r * 0.15); ctx.lineTo(x - r * 0.1, y + r * 0.1); ctx.lineTo(x + r * 0.2, y - r * 0.5); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x + r * 0.1, y + r * 0.65); ctx.lineTo(x + r * 0.45, y + r * 0.3); ctx.stroke();
      }
      function drawBoard(p, k, t) {
        ctx.fillStyle = '#1b0f2b'; rrect(ctx, pad * 0.4, by0 - pad * 0.5, W - pad * 0.8, W - pad * 0.1, 18); ctx.fill();
        for (let r = 0; r < NN; r++) for (let cc = 0; cc < NN; cc++) {
          const i = idx(r, cc), x = pad + cc * cs, y = by0 + r * cs;
          ctx.fillStyle = (r + cc) % 2 ? 'rgba(255,255,255,.045)' : 'rgba(255,255,255,.075)';
          rrect(ctx, x + 1, y + 1, cs - 2, cs - 2, cs * 0.16); ctx.fill();
        }
        for (let r = 0; r < NN; r++) for (let cc = 0; cc < NN; cc++) {
          const i = idx(r, cc), v = p.b[i];
          const x = pad + cc * cs + cs / 2, y = by0 + r * cs + cs / 2;
          const rr = cs * 0.38;
          if (v === BLOCK) { blockCandy(x, y, cs * 0.4); continue; }
          if (v < 0 || v >= TYPES) continue;
          let sc = 1;
          const ft = p.fall[i];
          if (ft && t < ft + 190) { const e = (t - ft) / 190; sc = 1; ctx.save(); ctx.globalAlpha = 0.35 + 0.65 * e; ctx.translate(0, -cs * 1.1 * (1 - e)); candy(v, x, y, rr, t, i); ctx.restore(); continue; }
          const pt = p.pop[i];
          if (pt && t < pt + 130) sc = 1 + 0.25 * Math.sin(Math.PI * (t - pt) / 130);
          if (p.sel === i && k) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; rrect(ctx, x - cs * 0.46, y - cs * 0.46, cs * 0.92, cs * 0.92, cs * 0.2); ctx.stroke(); }
          candy(v, x, y, rr * sc, t, i);
        }
      }
      function drawGhost(t) {
        if (!pv.b) return;
        const gs = Math.min(46, top * 0.5), gx = W - gs - 6, gy = top - gs - 8, cell = gs / NN;
        ctx.fillStyle = 'rgba(255,255,255,.06)'; rrect(ctx, gx - 2, gy - 2, gs + 4, gs + 4, 5); ctx.fill();
        for (let i = 0; i < 49; i++) {
          const v = +pv.b[i], x = gx + (i % NN) * cell, y = gy + Math.floor(i / NN) * cell;
          ctx.fillStyle = v >= 5 ? '#7d8a99' : COL[v] || '#333';
          ctx.globalAlpha = 0.85; ctx.fillRect(x + 0.5, y + 0.5, cell - 1, cell - 1);
        }
        ctx.globalAlpha = 1;
      }
      function draw() {
        const t = performance.now(), k = active() || (X.solo ? (phase === 'hand' ? 'h' : 'p2') : X.me);
        const p = P[k] || P[X.me];
        ctx.fillStyle = '#120a1e'; ctx.fillRect(0, 0, W, Hh);
        // header
        const sc = q => `${q.sc}`;
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        ctx.font = '800 16px -apple-system,system-ui'; ctx.fillStyle = '#ff5f9e';
        ctx.fillText(`🔴 ${X.solo ? nm('h') : 'You'} ${sc(X.solo ? P.h : P[X.me])}`, 4, top * 0.42);
        ctx.font = '700 13px -apple-system,system-ui'; ctx.fillStyle = 'rgba(255,255,255,.62)';
        ctx.fillText(`cascade ×${Math.max(1, p.casc)}`, 4, top * 0.78);
        ctx.textAlign = 'right'; ctx.fillStyle = '#ffd23f'; ctx.font = '800 16px -apple-system,system-ui';
        ctx.fillText(`${sc(X.solo ? P.g : pv)} ${X.solo ? nm('g') : 'Partner'} 🟡`, W - 4, top * 0.42);
        ctx.textAlign = 'center'; ctx.font = '800 20px -apple-system,system-ui';
        ctx.fillStyle = ck.left() < 10000 && ck.el() >= 0 ? '#ff5f9e' : '#fff';
        ctx.fillText(`⏱ ${Math.ceil(ck.left() / 1000)}s`, W / 2, top * 0.5);
        drawGhost(t);
        drawBoard(p, k, t);
        const midY = by0 + (NN * cs) / 2;
        if (phase === 'hand') {
          veil(ctx, 0, by0, W, NN * cs, 0.84);
          bigText(ctx, W / 2, midY - 22, `${nm('h')} scored ${P.h.sc}`, 19, '#ff5f9e');
          bigText(ctx, W / 2, midY + 16, `Pass to ${nm('g')}`, 23, '#ffd23f');
          ctx.textAlign = 'center'; ctx.font = '600 14px -apple-system'; ctx.fillStyle = '#fff';
          ctx.fillText('Tap when ready', W / 2, midY + 48);
        } else if (over && final) {
          veil(ctx, 0, by0, W, NN * cs, 0.8);
          bigText(ctx, W / 2, midY - 12, `${final[0]} vs ${final[1]}`, 26);
          bigText(ctx, W / 2, midY + 26, final[0] === final[1] ? 'Draw!' : `${nm(final[0] > final[1] ? 'h' : 'g')} wins!`, 20, '#ffd23f');
        } else if (ck.el() < 0) {
          veil(ctx, 0, by0, W, NN * cs, 0.55);
          if (X.solo) bigText(ctx, W / 2, midY - 44, `${nm(k)}'s turn`, 19, k === 'h' ? '#ff5f9e' : '#ffd23f');
          bigText(ctx, W / 2, midY + 12, String(Math.ceil(-ck.el() / 1000)), 54);
        } else if (p.done) {
          veil(ctx, 0, by0, W, NN * cs, 0.62); bigText(ctx, W / 2, midY, 'Time! Waiting…', 22);
        }
        if (X.paused()) { veil(ctx, 0, 0, W, Hh, 0.5); bigText(ctx, W / 2, Hh / 2, 'Paused', 28); }
        hud.innerHTML = `<span class="on">🔴 ${esc(nm('h'))} ${X.solo ? P.h.sc : X.me === 'h' ? P[X.me].sc : pv.sc}</span><span>${X.solo ? (phase === 'p2' ? 'Turn 2/2' : 'Turn 1/2') : 'match-3'}</span><span class="on">${X.solo ? P.g.sc : X.me === 'g' ? P[X.me].sc : pv.sc} ${esc(nm('g'))} 🟡</span>`;
      }
      lf.loop(draw);

      // tiny read-only hook for the test suite (reports the ACTIVE player's board)
      window.__matchDebug = () => {
        const k = active() || X.me, p = P[k] || P[X.me];
        return {
          phase, over, board: p.b.slice(), turn: k,
          scores: { h: P.h.sc, g: X.solo ? P.g.sc : pv.sc },
          left: ck.left(), anyMove: anyMove(p.b),
        };
      };

      return { onPeer, destroy() { try { delete window.__matchDebug; } catch (_) { window.__matchDebug = null; } lf.kill(); } };
    },
  };

  window.HM_GAMES9 = { match };
})();
