// Hot Moves: arcade pack (original builds in the spirit of classic offline mini-game collections).
// Snake Duel (host-authoritative live snake fight), 2048 Race (seeded boards, timed) and Stack Tower (seeded drop-stacker).
(function () {
  const H = () => window.HM;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mulberry = seed => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const N = (v, d, lo, hi) => { const n = v === null || v === '' ? NaN : Number(v); return Number.isFinite(n) ? clamp(n, lo == null ? -1e12 : lo, hi == null ? 1e12 : hi) : d; };
  const KK = ['h', 'g'];
  const COL = { h: '#ff2d55', g: '#ffd23f' };
  const now = () => Date.now();

  // Tracks every timer, rAF loop and listener so destroy() can clear them all.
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
    let W = Math.min(el.clientWidth || 340, 480), Hh = W * aspect; const lim = window.innerHeight - 230; if (Hh > lim) { Hh = Math.max(240, lim); W = Hh / aspect; }
    W = Math.floor(W); Hh = Math.floor(Hh);
    c.style.width = W + 'px'; c.style.height = Hh + 'px'; c.width = W * dpr; c.height = Hh * dpr;
    const ctx = c.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { hud, c, ctx, W, H: Hh };
  }
  // Wall-clock match clock: negative elapsed during the countdown; paused time is shifted out.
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
  // Swipes (fired as soon as the finger travels far enough) and taps on a canvas. cb(kind, dir, x, y) with x,y = touch-down point.
  // dir: 0 up, 1 right, 2 down, 3 left.
  function gestures(lf, c, cb) {
    const P = new Map();
    const pos = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const dirOf = (dx, dy) => (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0));
    lf.on(c, 'pointerdown', e => { e.preventDefault(); const [x, y] = pos(e); try { c.setPointerCapture(e.pointerId); } catch (_) {} P.set(e.pointerId, { x, y, used: false }); });
    lf.on(c, 'pointermove', e => {
      const s = P.get(e.pointerId); if (!s || s.used) return;
      const [x, y] = pos(e), dx = x - s.x, dy = y - s.y;
      if (Math.hypot(dx, dy) > 22) { s.used = true; cb('swipe', dirOf(dx, dy), s.x, s.y); }
    });
    lf.on(c, 'pointerup', e => {
      const s = P.get(e.pointerId); P.delete(e.pointerId); if (!s || s.used) return;
      const [x, y] = pos(e), dx = x - s.x, dy = y - s.y;
      if (Math.hypot(dx, dy) > 22) cb('swipe', dirOf(dx, dy), s.x, s.y); else cb('tap', -1, s.x, s.y);
    });
    lf.on(c, 'pointercancel', e => P.delete(e.pointerId));
  }
  const KEYDIR = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3, w: 0, d: 1, s: 2, a: 3, W: 0, D: 1, S: 2, A: 3 };
  const typing = e => { const t = e.target; return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable); };
  function bigText(ctx, x, y, t, size, col) {
    ctx.textAlign = 'center'; ctx.font = `800 ${size}px -apple-system,system-ui`; ctx.fillStyle = col || '#fff';
    ctx.shadowColor = col || '#ff2d55'; ctx.shadowBlur = 14; ctx.fillText(t, x, y); ctx.shadowBlur = 0;
  }
  function veil(ctx, x, y, w, h, a) { ctx.fillStyle = `rgba(5,0,12,${a == null ? 0.55 : a})`; ctx.fillRect(x, y, w, h); }
  function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

  // ======================= SNAKE DUEL =======================
  const SC = 24, SR = 36, CELLS = SC * SR, DV = [[0, -1], [1, 0], [0, 1], [-1, 0]], ST = ['cd', 'run', 'gap', 'over'];
  const snake = {
    name: 'Snake Duel', emoji: '🐍', desc: 'Live snake fight on one grid. Eat 💗 to grow, crash into anything and lose the round. Best of 3.', rt: true,
    init(g) { g.seed = H().rnd(1e9); },
    mount(el, X) {
      const { esc, nm, other, trig, moment } = H();
      const lf = life(), host = X.isHost || X.solo;
      const ui = mkCanvas(el, SR / SC, X.solo
        ? (window.HM_FAMILY ? 'Bottom half: 🔴 · top half: 🟡. Swipe in your half, or tap toward an edge, to turn. Hit a wall, yourself or the other snake and you lose the round.' : 'Bottom half: 🔴 · top half: 🟡. Swipe in your half, or tap toward an edge, to turn. Hit a wall, yourself or your partner and you lose the round.')
        : (window.HM_FAMILY ? 'Swipe, or tap near an edge, to turn. Eat 💗 to grow. Crash into a wall, yourself or the other snake and you lose the round. Best of 3.' : 'Swipe, or tap near an edge, to turn. Eat 💗 to grow. Crash into a wall, yourself or your partner and you lose the round. Best of 3.'));
      const { c, ctx, W, hud } = ui, Hh = ui.H, cw = W / SC, ch = Hh / SR;
      const rand = mulberry(X.g.seed);
      const mk = k => (k === 'h' ? { b: [5 + 29 * SC, 5 + 30 * SC, 5 + 31 * SC], d: 0, q: [], grow: 0 } : { b: [18 + 6 * SC, 18 + 5 * SC, 18 + 4 * SC], d: 2, q: [], grow: 0 });
      // V is the view state; on the host it is also the authoritative state.
      const V = { sn: { h: mk('h'), g: mk('g') }, hr: [], w: { h: 0, g: 0 }, p: { h: 0, g: 0 }, r: 1, st: 'cd', left: 3000, msg: '' };
      const ate = { h: 0, g: 0 };
      let until = now() + 3000, nextAt = 0, roundAt = 0, pz = 0, lastSend = 0, over = false, rounds = 0;
      const free = i => !V.hr.includes(i) && !V.sn.h.b.includes(i) && !V.sn.g.b.includes(i);
      function spawnHeart() { for (let t = 0; t < 300; t++) { const x = 1 + Math.floor(rand() * (SC - 2)), y = 2 + Math.floor(rand() * (SR - 4)), i = x + y * SC; if (free(i)) { V.hr.push(i); return; } } }
      function newRound() { V.sn = { h: mk('h'), g: mk('g') }; V.hr = []; for (let i = 0; i < 3; i++) spawnHeart(); V.st = 'cd'; until = now() + 2500; V.msg = 'Round ' + V.r; }
      newRound(); V.msg = '';
      function pack() {
        return { t: 'sn', a: V.sn.h.b, b: V.sn.g.b, d: [V.sn.h.d, V.sn.g.d], hr: V.hr, w: [V.w.h, V.w.g], p: [V.p.h, V.p.g], r: V.r, s: ST.indexOf(V.st), l: Math.max(0, until - now()), m: V.msg.slice(0, 60) };
      }
      const send = () => { if (!X.solo) { X.send(pack()); lastSend = now(); } };
      function step() {
        const nh = {}, dead = {};
        for (const k of KK) {
          const s = V.sn[k];
          if (s.q.length) { const d = s.q.shift(); if ((d + 2) % 4 !== s.d) s.d = d; }
          const hx = s.b[0] % SC, hy = Math.floor(s.b[0] / SC), x = hx + DV[s.d][0], y = hy + DV[s.d][1];
          nh[k] = x < 0 || y < 0 || x >= SC || y >= SR ? -1 : x + y * SC;
        }
        const occ = new Set();
        for (const k of KK) { const b = V.sn[k].b; b.forEach((i, j) => { if (j < b.length - 1 || V.sn[k].grow > 0) occ.add(i); }); }
        for (const k of KK) dead[k] = nh[k] < 0 || occ.has(nh[k]);
        if (nh.h >= 0 && nh.h === nh.g) dead.h = dead.g = true;
        for (const k of KK) {
          if (dead[k]) continue;
          const s = V.sn[k]; s.b.unshift(nh[k]);
          if (s.grow > 0) s.grow--; else s.b.pop();
          const hi = V.hr.indexOf(nh[k]);
          if (hi >= 0) {
            V.hr.splice(hi, 1); s.grow += 2; V.p[k]++; ate[k]++;
            if (ate[k] % 5 === 0) X.event(`${nm(k)} ate 5 hearts! ${moment(other(k), 10)}`);
            spawnHeart();
          }
        }
        if (dead.h || dead.g) roundOver(dead);
      }
      function roundOver(dead) {
        rounds++;
        if (dead.h && dead.g) { V.msg = 'Both crashed! Replay the round'; X.event(`💥 Double crash! ${trig('bust', rand() < 0.5 ? 'h' : 'g')}`); }
        else {
          const loser = dead.h ? 'h' : 'g', w = other(loser); V.w[w]++;
          V.msg = `${nm(loser)} crashed! Round to ${nm(w)}`;
          X.event('💥 ' + trig('bust', loser));
          if (V.w[w] >= 2) { finish(w); return; }
          V.r++;
        }
        if (rounds >= 7) { finish(V.w.h === V.w.g ? (V.p.h === V.p.g ? 'draw' : V.p.h > V.p.g ? 'h' : 'g') : V.w.h > V.w.g ? 'h' : 'g'); return; }
        V.st = 'gap'; until = now() + 2200;
      }
      function finish(w) {
        V.st = 'over'; over = true; V.msg = w === 'draw' ? 'Draw!' : `${nm(w)} wins ${Math.max(V.w.h, V.w.g)}–${Math.min(V.w.h, V.w.g)}!`;
        send(); lf.after(() => X.end(w), 1800);
      }
      function hostTick() {
        if (over) return;
        const t = now();
        if (X.paused()) { if (!pz) pz = t; return; }
        if (pz) { const dz = t - pz; until += dz; nextAt += dz; roundAt += dz; pz = 0; }
        let changed = false;
        if ((V.st === 'cd' || V.st === 'gap') && t >= until) {
          if (V.st === 'gap') newRound();
          else { V.st = 'run'; V.msg = ''; nextAt = t; roundAt = t; }
          changed = true;
        }
        if (V.st === 'run') {
          const tick = Math.max(80, 125 - Math.floor((t - roundAt) / 15000) * 10); // speeds up the longer a round lasts
          let n = 0;
          while (t >= nextAt && n < 4 && V.st === 'run') { step(); nextAt += tick; n++; changed = true; }
          if (t - nextAt > 1000) nextAt = t;
        }
        V.left = Math.max(0, until - t);
        if (changed || t - lastSend > 300) send();
      }
      function turn(k, d) {
        if (over || X.paused() || d < 0 || d > 3) return;
        if (host) {
          const s = V.sn[k], last = s.q.length ? s.q[s.q.length - 1] : s.d;
          if (d === last || (d + 2) % 4 === last || s.q.length >= 3) return;
          s.q.push(d);
        } else {
          const s = V.sn[X.me]; if (d === s.d || (d + 2) % 4 === s.d) return;
          X.send({ t: 'st', d });
        }
      }
      // input
      const ownerAt = y => (X.solo ? (y < Hh / 2 ? 'g' : 'h') : X.me);
      gestures(lf, c, (kind, dir, x, y) => {
        const k = ownerAt(y);
        if (kind === 'tap') {
          const cy = X.solo ? (k === 'g' ? Hh / 4 : Hh * 0.75) : Hh / 2, rh = X.solo ? Hh / 2 : Hh;
          const dx = (x - W / 2) / W, dy = (y - cy) / rh;
          dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0);
        }
        turn(k, dir);
      });
      lf.on(window, 'keydown', e => {
        if (typing(e) || !(e.key in KEYDIR)) return;
        const arrow = e.key.startsWith('Arrow'); e.preventDefault();
        turn(X.solo ? (arrow ? 'h' : 'g') : X.me, KEYDIR[e.key]);
      });
      function onPeer(d) {
        if (!d) return;
        if (host) { if (d.t === 'st') { const v = N(d.d, -1, -1, 3) | 0; if (v >= 0) { const k = X.me === 'h' ? 'g' : 'h', s = V.sn[k], last = s.q.length ? s.q[s.q.length - 1] : s.d; if (v !== last && (v + 2) % 4 !== last && s.q.length < 3) s.q.push(v); } } return; }
        if (d.t === 'sn') {
          const cells = a => (Array.isArray(a) ? a.slice(0, CELLS).map(v => N(v, -1, -1, CELLS - 1) | 0).filter(v => v >= 0) : []);
          V.sn.h.b = cells(d.a); V.sn.g.b = cells(d.b);
          if (Array.isArray(d.d)) { V.sn.h.d = N(d.d[0], 0, 0, 3) | 0; V.sn.g.d = N(d.d[1], 0, 0, 3) | 0; }
          V.hr = cells(d.hr).slice(0, 20);
          if (Array.isArray(d.w)) { V.w.h = N(d.w[0], 0, 0, 9) | 0; V.w.g = N(d.w[1], 0, 0, 9) | 0; }
          if (Array.isArray(d.p)) { V.p.h = N(d.p[0], 0, 0, 9999) | 0; V.p.g = N(d.p[1], 0, 0, 9999) | 0; }
          V.r = N(d.r, 1, 1, 99) | 0; V.st = ST[N(d.s, 0, 0, 3) | 0]; V.left = N(d.l, 0, 0, 10000); until = now() + V.left;
          V.msg = String(d.m || '').slice(0, 60);
        }
      }
      if (host) lf.every(hostTick, 30);
      // drawing
      function drawSnake(k) {
        const s = V.sn[k], col = COL[k]; if (!s.b.length) return;
        ctx.shadowColor = col; ctx.shadowBlur = 10;
        s.b.forEach((i, j) => {
          const x = (i % SC) * cw, y = Math.floor(i / SC) * ch;
          ctx.globalAlpha = j === 0 ? 1 : Math.max(0.45, 0.9 - j * 0.015);
          ctx.fillStyle = col; rrect(ctx, x + 1, y + 1, cw - 2, ch - 2, Math.min(cw, ch) * 0.3); ctx.fill();
        });
        ctx.globalAlpha = 1; ctx.shadowBlur = 0;
        const hx = (s.b[0] % SC) * cw + cw / 2, hy = Math.floor(s.b[0] / SC) * ch + ch / 2, [dx, dy] = DV[s.d];
        ctx.fillStyle = '#120018';
        for (const sgn of [-1, 1]) { ctx.beginPath(); ctx.arc(hx + dx * cw * 0.15 - dy * sgn * cw * 0.2, hy + dy * ch * 0.15 + dx * sgn * ch * 0.2, Math.max(1.5, cw * 0.11), 0, 7); ctx.fill(); }
      }
      function draw() {
        ctx.fillStyle = '#0b0614'; ctx.fillRect(0, 0, W, Hh);
        ctx.fillStyle = 'rgba(180,120,255,.13)';
        for (let y = 0; y < SR; y++) for (let x = 0; x < SC; x++) ctx.fillRect(x * cw + cw / 2 - 0.75, y * ch + ch / 2 - 0.75, 1.5, 1.5);
        ctx.strokeStyle = '#b44dff'; ctx.lineWidth = 2; ctx.shadowColor = '#b44dff'; ctx.shadowBlur = 12; ctx.strokeRect(1, 1, W - 2, Hh - 2); ctx.shadowBlur = 0;
        if (X.solo) { ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(0, Hh / 2); ctx.lineTo(W, Hh / 2); ctx.stroke(); ctx.setLineDash([]); }
        // edge arrows (tap targets)
        ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.font = `${Math.round(cw * 1.1)}px -apple-system`; ctx.textAlign = 'center';
        const zones = X.solo ? [[0, Hh / 2], [Hh / 2, Hh / 2]] : [[0, Hh]];
        for (const [y0, h] of zones) { ctx.fillText('▲', W / 2, y0 + cw * 1.3); ctx.fillText('▼', W / 2, y0 + h - cw * 0.5); ctx.fillText('◀', cw * 0.8, y0 + h / 2); ctx.fillText('▶', W - cw * 0.8, y0 + h / 2); }
        ctx.font = `${Math.round(Math.min(cw, ch) * 0.95)}px -apple-system`; ctx.textBaseline = 'middle';
        for (const i of V.hr) ctx.fillText('💗', (i % SC) * cw + cw / 2, Math.floor(i / SC) * ch + ch / 2 + 1);
        ctx.textBaseline = 'alphabetic';
        drawSnake('g'); drawSnake('h');
        if (V.st !== 'run') {
          veil(ctx, 0, 0, W, Hh, 0.45);
          if (V.st === 'cd') { bigText(ctx, W / 2, Hh / 2 - 20, 'Round ' + V.r, 22, '#b44dff'); bigText(ctx, W / 2, Hh / 2 + 30, String(Math.max(1, Math.ceil((until - now()) / 1000))), 52); }
          else bigText(ctx, W / 2, Hh / 2, V.msg, 19, '#ff2d55');
          if (X.solo && V.st === 'cd') { ctx.font = 'bold 13px -apple-system'; ctx.fillStyle = COL.g; ctx.fillText('▲ ' + nm('g') + ' steers up here', W / 2, 40); ctx.fillStyle = COL.h; ctx.fillText('▼ ' + nm('h') + ' steers down here', W / 2, Hh - 28); }
        }
        if (X.paused()) { veil(ctx, 0, 0, W, Hh, 0.5); bigText(ctx, W / 2, Hh / 2, 'Paused', 28); }
        const dots = k => '●'.repeat(V.w[k]) + '○'.repeat(Math.max(0, 2 - V.w[k]));
        hud.innerHTML = `<span class="on">🔴 ${esc(nm('h'))} ${dots('h')} 💗${V.p.h}</span><span>Round ${V.r}</span><span class="on">💗${V.p.g} ${dots('g')} ${esc(nm('g'))} 🟡</span>`;
      }
      lf.loop(draw);
      return { onPeer, destroy() { lf.kill(); } };
    },
  };

  // ======================= 2048 RACE =======================
  const LINES = (() => {
    const L = [[], [], [], []];
    for (let i = 0; i < 4; i++) {
      const col = [i, i + 4, i + 8, i + 12], row = [i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 3];
      L[0].push(col); L[2].push(col.slice().reverse()); L[3].push(row); L[1].push(row.slice().reverse());
    }
    return L;
  })();
  function slide(b, dir) {
    let moved = false, gain = 0; const nb = b.slice(), merged = [];
    for (const line of LINES[dir]) {
      const vals = line.map(i => b[i]).filter(Boolean), out = [];
      for (let j = 0; j < vals.length; j++) {
        if (j + 1 < vals.length && vals[j] === vals[j + 1]) { out.push(vals[j] * 2); gain += vals[j] * 2; merged.push(line[out.length - 1]); j++; } else out.push(vals[j]);
      }
      line.forEach((i, j) => { const v = out[j] || 0; if (nb[i] !== v) moved = true; nb[i] = v; });
    }
    return { nb, moved, gain, merged };
  }
  const canMove = b => b.some(v => !v) || [0, 1, 2, 3].some(d => slide(b, d).moved);
  function spawnTile(b, r) { const e = []; b.forEach((v, i) => { if (!v) e.push(i); }); if (!e.length) return -1; const i = e[Math.floor(r() * e.length)]; b[i] = r() < 0.9 ? 2 : 4; return i; }
  const TILE = { 2: '#3a1f5c', 4: '#4b2275', 8: '#ff6b9d', 16: '#ff3b7a', 32: '#ff2d55', 64: '#ff5a1f', 128: '#ffd23f', 256: '#ffe066', 512: '#3ec8ff', 1024: '#7cf29c', 2048: '#ffffff' };
  const g2048 = {
    name: '2048 Race', emoji: '🔢', desc: 'Same seeded 2048 board, 90 s on the clock. Highest score wins. 128, 256 and 512 earn moments.', rt: true,
    init(g) { g.seed = H().rnd(1e9); },
    mount(el, X) {
      const { esc, nm, other, trig, moment } = H();
      const lf = life(), host = X.isHost || X.solo, DUR = X.solo ? 45000 : 90000;
      const ui = mkCanvas(el, 1.18, X.solo
        ? `Take turns: ${nm('h')} plays 45 s, then ${nm('g')} plays 45 s on the same board. Swipe to slide tiles.`
        : (window.HM_FAMILY ? 'Swipe to slide and merge tiles. The other player plays the same seed. Highest score after 90 s wins. No moves left = locked out.' : 'Swipe to slide and merge tiles. Your partner plays the same seed. Highest score after 90 s wins. No moves left = locked out.'));
      const { c, ctx, W, hud } = ui, Hh = ui.H;
      const mkP = () => { const r = mulberry(X.g.seed), b = Array(16).fill(0); spawnTile(b, r); spawnTile(b, r); return { b, r, sc: 0, mx: 2, lock: false, ann: {}, done: false, pop: {}, mg: {} }; };
      const P = { h: mkP(), g: mkP() };
      P.h.mx = P.g.mx = Math.max(...P.h.b);
      const pv = { sc: 0, mx: 2, lock: false, done: false }; // partner summary in duo
      const ck = clock(X, DUR);
      let phase = X.solo ? 'p1' : 'run', over = false, sentDone = false, final = null, lastTick = 0;
      const active = () => (X.solo ? (phase === 'p1' ? 'h' : phase === 'p2' ? 'g' : null) : X.me);
      function sendMine() { if (!X.solo) { const p = P[X.me]; X.send({ t: 'gb', s: p.sc, m: p.mx, l: p.lock ? 1 : 0 }); } }
      function move(dir) {
        const k = active(); if (!k || over || X.paused() || ck.el() < 0 || ck.left() <= 0) return;
        const p = P[k]; if (p.lock || p.done) return;
        const { nb, moved, gain, merged } = slide(p.b, dir); if (!moved) return;
        p.b = nb; p.sc += gain; const t = performance.now();
        p.mg = {}; merged.forEach(i => { p.mg[i] = t; });
        const ni = spawnTile(p.b, p.r); p.pop = {}; if (ni >= 0) p.pop[ni] = t;
        const mx = Math.max(...p.b);
        for (const m of [128, 256, 512]) if (mx >= m && !p.ann[m]) { p.ann[m] = 1; if (mx === m) X.event(`${nm(k)} made ${m}! ${moment(other(k), 10)}`); }
        p.mx = mx;
        if (!canMove(p.b)) { p.lock = true; X.event(`🔒 ${nm(k)} is locked out! ${trig('bust', k)}`); }
        sendMine();
        if (p.lock) turnDone(k);
      }
      function turnDone(k) {
        P[k].done = true;
        if (X.solo) { if (phase === 'p1') phase = 'hand'; else if (phase === 'p2') finish(); return; }
        if (!host && !sentDone) { sentDone = true; sendMine(); X.send({ t: 'gd' }); }
        if (host) maybeEnd();
      }
      function maybeEnd() {
        if (over || !host || X.solo) return;
        const mine = P[X.me];
        if (ck.left() <= 0 || (mine.done && pv.done) || (mine.lock && pv.lock)) finish();
      }
      function finish() {
        if (over || !host) return;
        over = true; phase = 'over';
        const sh = X.solo ? P.h.sc : X.me === 'h' ? P.h.sc : pv.sc, sg = X.solo ? P.g.sc : X.me === 'g' ? P.g.sc : pv.sc;
        final = [sh, sg];
        const w = sh === sg ? 'draw' : sh > sg ? 'h' : 'g';
        X.send({ t: 'ge', s: final });
        X.event(`🏁 ${nm('h')} ${sh} vs ${nm('g')} ${sg}`);
        lf.after(() => X.end(w), 1500);
      }
      function tick() {
        ck.tick(); if (over) return;
        const k = active();
        if (X.solo) { if (k && ck.left() <= 0 && !P[k].done) turnDone(k); return; }
        if (ck.left() <= 0 && !P[X.me].done) turnDone(X.me);
        if (host) { maybeEnd(); const t = now(); if (t - lastTick > 1000) { lastTick = t; X.send({ t: 'ck', e: ck.el() }); } }
      }
      lf.every(tick, 200);
      gestures(lf, c, (kind, dir) => {
        if (kind === 'tap') { if (X.solo && phase === 'hand') { phase = 'p2'; ck.reset(); } return; }
        move(dir);
      });
      lf.on(window, 'keydown', e => { if (typing(e) || !(e.key in KEYDIR)) return; e.preventDefault(); move(KEYDIR[e.key]); });
      function onPeer(d) {
        if (!d) return;
        if (d.t === 'gb') { pv.sc = N(d.s, 0, 0, 1e7) | 0; pv.mx = N(d.m, 2, 0, 131072) | 0; pv.lock = !!d.l; if (pv.lock) pv.done = true; if (host) maybeEnd(); }
        if (d.t === 'gd' && host) { pv.done = true; if (ck.el() >= DUR - 3000 || P[X.me].done || P[X.me].lock) finish(); else maybeEnd(); }
        if (d.t === 'ck' && !host) { const e = N(d.e, null); if (e !== null) ck.align(e); }
        if (d.t === 'ge' && !host) { over = true; phase = 'over'; if (Array.isArray(d.s)) final = [N(d.s[0], 0, 0, 1e7) | 0, N(d.s[1], 0, 0, 1e7) | 0]; }
      }
      // drawing
      const top = Hh - W, pad = W * 0.03, cs = (W - pad * 5) / 4;
      function drawBoard(p, t) {
        ctx.fillStyle = '#140a24'; rrect(ctx, 0, top, W, W, 16); ctx.fill();
        for (let i = 0; i < 16; i++) {
          const v = p.b[i], x = pad + (i % 4) * (cs + pad), y = top + pad + Math.floor(i / 4) * (cs + pad);
          ctx.fillStyle = 'rgba(255,255,255,.05)'; rrect(ctx, x, y, cs, cs, 10); ctx.fill();
          if (!v) continue;
          let s = 1; const pt = p.pop[i], mt = p.mg[i];
          if (pt && t - pt < 160) s = 0.4 + 0.6 * ((t - pt) / 160); else if (mt && t - mt < 180) s = 1 + 0.12 * Math.sin(Math.PI * (t - mt) / 180);
          const col = TILE[v] || '#ffffff', w = cs * s, o = (cs - w) / 2;
          ctx.shadowColor = col; ctx.shadowBlur = v >= 8 ? 14 : 0; ctx.fillStyle = col; rrect(ctx, x + o, y + o, w, w, 10); ctx.fill(); ctx.shadowBlur = 0;
          ctx.fillStyle = v >= 128 && v <= 256 ? '#2a0a12' : '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.font = `800 ${Math.round(cs * (v < 100 ? 0.42 : v < 1000 ? 0.34 : 0.27) * s)}px -apple-system,system-ui`; ctx.fillText(v, x + cs / 2, y + cs / 2 + 1); ctx.textBaseline = 'alphabetic';
        }
      }
      function draw() {
        const t = performance.now(), k = active() || (X.solo ? (phase === 'hand' ? 'h' : 'g') : X.me), p = P[k];
        ctx.fillStyle = '#0b0614'; ctx.fillRect(0, 0, W, Hh);
        ctx.textAlign = 'left'; ctx.font = '800 18px -apple-system,system-ui'; ctx.fillStyle = COL[k]; ctx.shadowColor = COL[k]; ctx.shadowBlur = 10;
        ctx.fillText(`${X.solo ? nm(k) : 'You'}: ${p.sc}`, 4, top * 0.45); ctx.shadowBlur = 0;
        ctx.font = '600 13px -apple-system,system-ui'; ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillText(`best tile ${p.mx}`, 4, top * 0.8);
        ctx.textAlign = 'right'; ctx.font = '800 22px -apple-system,system-ui'; ctx.fillStyle = ck.left() < 10000 && ck.el() >= 0 ? '#ff2d55' : '#fff';
        ctx.fillText(`⏱ ${Math.ceil(ck.left() / 1000)}s`, W - 4, top * 0.62);
        drawBoard(p, t);
        const mid = top + W / 2;
        if (phase === 'hand') { veil(ctx, 0, top, W, W, 0.8); bigText(ctx, W / 2, mid - 20, `${nm('h')} scored ${P.h.sc}`, 20, COL.h); bigText(ctx, W / 2, mid + 20, `Pass to ${nm('g')}`, 22, COL.g); ctx.font = '600 14px -apple-system'; ctx.fillStyle = '#fff'; ctx.fillText('Tap when ready', W / 2, mid + 52); }
        else if (over && final) { veil(ctx, 0, top, W, W, 0.75); bigText(ctx, W / 2, mid - 10, `${final[0]} vs ${final[1]}`, 26); bigText(ctx, W / 2, mid + 26, final[0] === final[1] ? 'Draw!' : `${nm(final[0] > final[1] ? 'h' : 'g')} wins!`, 20, '#ffd23f'); }
        else if (ck.el() < 0) { veil(ctx, 0, top, W, W, 0.5); if (X.solo) bigText(ctx, W / 2, mid - 40, `${nm(k)}'s turn`, 20, COL[k]); bigText(ctx, W / 2, mid + 16, String(Math.ceil(-ck.el() / 1000)), 54); }
        else if (p.lock) { veil(ctx, 0, top, W, W, 0.6); bigText(ctx, W / 2, mid, '🔒 Locked out', 24, '#ff2d55'); }
        else if (p.done) { veil(ctx, 0, top, W, W, 0.6); bigText(ctx, W / 2, mid, 'Time! Waiting…', 22); }
        if (X.paused()) { veil(ctx, 0, 0, W, Hh, 0.5); bigText(ctx, W / 2, Hh / 2, 'Paused', 28); }
        const L = X.solo ? { h: P.h, g: P.g } : { [X.me]: P[X.me], [other(X.me)]: pv };
        const seg = q => `${q.sc} · ${q.mx}${q.lock ? ' 🔒' : ''}`;
        hud.innerHTML = `<span class="on">🔴 ${esc(nm('h'))} ${seg(L.h)}</span><span>${X.solo ? (phase === 'p2' ? 'Turn 2/2' : 'Turn 1/2') : 'best tile'}</span><span class="on">${seg(L.g)} ${esc(nm('g'))} 🟡</span>`;
      }
      lf.loop(draw);
      return { onPeer, destroy() { lf.kill(); } };
    },
  };

  // ======================= STACK TOWER =======================
  const BASE_W = 0.62, VIS = 11;
  const stack = {
    name: 'Stack Tower', emoji: '🗼', desc: 'Tap to drop the sliding block; the overhang is cut off. Same seed, side by side. Tallest tower wins (60 s).', rt: true,
    init(g) { g.seed = H().rnd(1e9); },
    mount(el, X) {
      const { esc, nm, other, trig, moment } = H();
      const lf = life(), host = X.isHost || X.solo, DUR = 60000;
      const ui = mkCanvas(el, X.solo ? 1.45 : 1.35, X.solo
        ? `Left half: ${nm('h')} 🔴 · right half: ${nm('g')} 🟡. Tap your half to drop. Perfect drops in a row grow the block back.`
        : (window.HM_FAMILY ? 'Tap anywhere to drop the block. Only the overlap stays. The other player stacks the same blocks on the right. 60 s, tallest wins.' : 'Tap anywhere to drop the block. Only the overlap stays. Your partner stacks the same blocks on the right. 60 s, tallest wins.'));
      const { c, ctx, W, hud } = ui, Hh = ui.H, vw = W / 2, bh = Math.max(14, Math.min(24, Hh / 16));
      const seq = (() => { const r = mulberry(X.g.seed), a = []; for (let i = 0; i < 400; i++) a.push(r() < 0.5 ? 0 : 1); return a; })();
      const mkP = () => ({ bl: [{ x: (1 - BASE_W) / 2, w: BASE_W }], mx: 0, md: 1, dead: false, streak: 0, cam: 0, deb: [], fl: 0, done: false });
      const P = { h: mkP(), g: mkP() };
      const local = X.solo ? ['h', 'g'] : [X.me];
      const ck = clock(X, DUR);
      let over = false, sentDone = false, lastSm = 0, lastTick = 0, final = null;
      const speed = n => Math.min(1.5, 0.55 + n * 0.035);
      function nextBlock(p) { const n = p.bl.length, w = p.bl[n - 1].w, side = seq[n % seq.length]; p.md = side ? -1 : 1; p.mx = side ? 1.15 - w : -0.15; }
      KK.forEach(k => nextBlock(P[k]));
      function drop(k) {
        const p = P[k]; if (over || p.dead || p.done || X.paused() || ck.el() < 0 || ck.left() <= 0) return;
        const top = p.bl[p.bl.length - 1], w = top.w;
        let x = p.mx; const L = Math.max(x, top.x), R = Math.min(x + w, top.x + top.w), ov = R - L;
        if (ov <= 0.008) {
          p.dead = true; p.deb.push({ x, w, y: p.bl.length, vy: 0, a: 1 });
          X.event(`💥 ${nm(k)}'s tower is done at ${p.bl.length - 1}! ${trig('bust', k)}`);
          return after(k);
        }
        let nb, perfect = Math.abs(x - top.x) < 0.014;
        if (perfect) {
          p.streak++; nb = { x: top.x, w: top.w };
          if (p.streak % 3 === 0) { const g2 = Math.min(BASE_W, nb.w + 0.05); nb.x = clamp(nb.x - (g2 - nb.w) / 2, 0, 1 - g2); nb.w = g2; p.fl = 40; }
        } else {
          p.streak = 0; nb = { x: L, w: ov };
          p.deb.push(x < top.x ? { x, w: L - x, y: p.bl.length, vy: 0, a: 1 } : { x: R, w: x + w - R, y: p.bl.length, vy: 0, a: 1 });
        }
        p.bl.push(nb);
        const n = p.bl.length - 1;
        if (n % 10 === 0) X.event(`${nm(k)} stacked ${n}! ${moment(other(k), 10)}`);
        else if (perfect && p.streak % 3 === 0) X.event(`✨ ${nm(k)}: ${p.streak} perfect drops in a row! Block grows back.`);
        nextBlock(p); after(k);
      }
      function after(k) {
        const p = P[k];
        if (!X.solo && k === X.me) X.send({ t: 'sp', n: p.bl.length - 1, x: +p.bl[p.bl.length - 1].x.toFixed(4), w: +p.bl[p.bl.length - 1].w.toFixed(4), f: p.dead ? 1 : 0 });
        if (p.dead) finishMine(k);
      }
      function finishMine(k) {
        P[k].done = true;
        if (!host && !sentDone) { sentDone = true; X.send({ t: 'sd', n: P[k].bl.length - 1 }); }
        maybeEnd();
      }
      function maybeEnd() {
        if (over || !host) return;
        if (ck.left() <= 0 || (P.h.done && P.g.done)) finish();
      }
      function finish() {
        if (over || !host) return;
        over = true;
        const a = P.h.bl.length - 1, b = P.g.bl.length - 1; final = [a, b];
        X.send({ t: 'se', s: final });
        X.event(`🏁 ${nm('h')} ${a} vs ${nm('g')} ${b}`);
        lf.after(() => X.end(a === b ? 'draw' : a > b ? 'h' : 'g'), 1500);
      }
      function tick() {
        ck.tick(); if (over) return;
        if (ck.left() <= 0) for (const k of local) if (!P[k].done) finishMine(k);
        if (host) { maybeEnd(); const t = now(); if (!X.solo && t - lastTick > 1000) { lastTick = t; X.send({ t: 'ck', e: ck.el() }); } }
      }
      lf.every(tick, 200);
      gestures(lf, c, (kind, dir, x) => { drop(X.solo ? (x < W / 2 ? 'h' : 'g') : X.me); });
      lf.on(window, 'keydown', e => { if (typing(e)) return; if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); drop(X.solo ? (e.key === ' ' ? 'h' : 'g') : X.me); } });
      function onPeer(d) {
        if (!d) return;
        const k = other(X.me), p = P[k];
        if (d.t === 'sp') {
          const n = N(d.n, 0, 0, 999) | 0, x = N(d.x, 0, -1, 2), w = N(d.w, 0.1, 0, 1);
          while (p.bl.length - 1 < n) p.bl.push({ x, w });
          if (n >= 1) p.bl[n] = { x, w };
          p.bl.length = n + 1; nextBlock(p);
          if (d.f) { p.dead = true; p.done = true; }
          if (host) maybeEnd();
        }
        if (d.t === 'sm') { p.mx = N(d.x, p.mx, -1, 2); p.md = 0; }
        if (d.t === 'sd' && host) { p.done = true; if (ck.el() >= DUR - 3000 || P[X.me].done) finish(); else maybeEnd(); }
        if (d.t === 'ck' && !host) { const e = N(d.e, null); if (e !== null) ck.align(e); }
        if (d.t === 'se' && !host) { over = true; if (Array.isArray(d.s)) final = [N(d.s[0], 0, 0, 999) | 0, N(d.s[1], 0, 0, 999) | 0]; }
      }
      function update(dt) {
        if (over || X.paused() || ck.el() < 0) return;
        for (const k of local) {
          const p = P[k]; if (p.dead || p.done) continue;
          const w = p.bl[p.bl.length - 1].w, lo = -0.15, hi = 1.15 - w;
          p.mx += p.md * speed(p.bl.length - 1) * dt;
          if (p.mx > hi) { p.mx = hi; p.md = -1; } else if (p.mx < lo) { p.mx = lo; p.md = 1; }
        }
        if (!X.solo) { const t = now(); if (t - lastSm > 150 && !P[X.me].dead) { lastSm = t; X.send({ t: 'sm', x: +P[X.me].mx.toFixed(3) }); } }
      }
      function drawTower(k, ox, dt) {
        const p = P[k], n = p.bl.length, baseY = Hh - 34;
        const want = Math.max(0, n - VIS) * bh; p.cam += (want - p.cam) * Math.min(1, dt * 6);
        ctx.save(); ctx.beginPath(); ctx.rect(ox, 0, vw, Hh); ctx.clip();
        const yOf = i => baseY - (i + 1) * bh + p.cam, X0 = x => ox + 8 + x * (vw - 16), WW = w => w * (vw - 16);
        // floor glow
        ctx.fillStyle = COL[k]; ctx.globalAlpha = 0.25; ctx.fillRect(ox + 4, baseY + p.cam, vw - 8, 3); ctx.globalAlpha = 1;
        p.bl.forEach((b, i) => {
          const y = yOf(i); if (y > Hh || y < -bh) return;
          const col = i === 0 ? '#5b2a86' : `hsl(${(320 + i * 11) % 360},100%,${i === n - 1 && p.fl > 0 ? 75 : 60}%)`;
          ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 8; ctx.fillRect(X0(b.x), y, WW(b.w), bh - 2); ctx.shadowBlur = 0;
        });
        if (p.fl > 0) p.fl--;
        // falling offcuts
        p.deb = p.deb.filter(o => o.a > 0.02);
        for (const o of p.deb) { o.vy += 600 * dt; o.y -= (o.vy * dt) / bh; o.a -= dt * 0.9; ctx.globalAlpha = Math.max(0, o.a); ctx.fillStyle = '#ff6b9d'; ctx.fillRect(X0(o.x), yOf(o.y), WW(o.w), bh - 2); }
        ctx.globalAlpha = 1;
        if (!p.dead && !p.done && !over) {
          const w = p.bl[n - 1].w, y = yOf(n), col = `hsl(${(320 + n * 11) % 360},100%,70%)`;
          ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 16; ctx.fillRect(X0(p.mx), y, WW(w), bh - 2); ctx.shadowBlur = 0;
        }
        ctx.restore();
        // label + height
        ctx.textAlign = 'center'; ctx.font = '800 15px -apple-system,system-ui'; ctx.fillStyle = COL[k]; ctx.shadowColor = COL[k]; ctx.shadowBlur = 8;
        ctx.fillText(`${nm(k)}${!X.solo && k === X.me ? ' (you)' : ''}`, ox + vw / 2, 20); ctx.shadowBlur = 0;
        bigText(ctx, ox + vw / 2, 52, String(n - 1), 28, COL[k]);
        if (p.streak >= 2 && !p.dead) { ctx.font = '700 12px -apple-system'; ctx.fillStyle = '#7cf29c'; ctx.fillText(`✨ ${p.streak} perfect`, ox + vw / 2, 70); }
        if (p.dead) { veil(ctx, ox, 0, vw, Hh, 0.35); bigText(ctx, ox + vw / 2, Hh / 2, '💥 Done', 22, '#ff2d55'); }
        else if (p.done && !over) { veil(ctx, ox, 0, vw, Hh, 0.3); bigText(ctx, ox + vw / 2, Hh / 2, 'Time!', 22); }
      }
      function draw(dt) {
        update(dt);
        ctx.fillStyle = '#0b0614'; ctx.fillRect(0, 0, W, Hh);
        const left = X.solo ? 'h' : X.me, right = other(left);
        drawTower(left, 0, dt); drawTower(right, vw, dt);
        ctx.fillStyle = 'rgba(180,77,255,.5)'; ctx.fillRect(vw - 1, 0, 2, Hh);
        if (ck.el() < 0) { veil(ctx, 0, 0, W, Hh, 0.45); bigText(ctx, W / 2, Hh / 2, String(Math.ceil(-ck.el() / 1000)), 54); }
        if (over && final) { veil(ctx, 0, 0, W, Hh, 0.55); bigText(ctx, W / 2, Hh / 2, final[0] === final[1] ? `Draw ${final[0]}–${final[1]}` : `${nm(final[0] > final[1] ? 'h' : 'g')} wins ${Math.max(...final)}–${Math.min(...final)}`, 22, '#ffd23f'); }
        if (X.paused()) { veil(ctx, 0, 0, W, Hh, 0.5); bigText(ctx, W / 2, Hh / 2, 'Paused', 28); }
        hud.innerHTML = `<span class="on">🔴 ${esc(nm('h'))} ${P.h.bl.length - 1}${P.h.dead ? ' 💥' : ''}</span><span>⏱ ${Math.ceil(ck.left() / 1000)}s</span><span class="on">${P.g.dead ? '💥 ' : ''}${P.g.bl.length - 1} ${esc(nm('g'))} 🟡</span>`;
      }
      lf.loop(draw);
      return { onPeer, peek: () => P, destroy() { lf.kill(); } };
    },
  };

  window.HM_GAMES5 = { snake, g2048, stack };
})();
