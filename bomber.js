// Hot Moves: Bomber Blitz (bomb) + Tank Push (tank) — real-time, host-authoritative duels.
// Loaded before game.js, which merges window.HM_GAMES7 into the game list.
// Both games: host simulates at 60 Hz and broadcasts compact state ~12 Hz; the guest sends input
// intents. Everything received from the peer is coerced (numbers clamped, strings whitelisted).
// Solo: one screen, both players controllable (bomb: corner d-pads; tank: half-screen steering).
(function () {
  const H = () => window.HM;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mulberry = seed => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const N = (v, d) => { const n = Number(v); return Number.isFinite(n) ? n : d; };
  const r2 = v => Math.round(v * 100) / 100;
  const KK = ['h', 'g'];
  const other = k => (k === 'h' ? 'g' : 'h');
  const isDir = v => v === 'u' || v === 'd' || v === 'l' || v === 'r';

  function makeCanvas(box, aspect, maxH) {
    const c = document.createElement('canvas');
    c.className = 'rtc';
    c.style.touchAction = 'none';
    box.appendChild(c);
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const fit = () => {
      let w = Math.min(box.clientWidth || 340, 520), h = w * aspect;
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

  // Host/solo driver: fixed 60 Hz sim off a wall clock, countdown first, pause-aware.
  function clockSim(X, cdFrames, tick, draw) {
    let raf = 0, alive = true, startAt = 0, pz = 0, simF = 0, cd = cdFrames;
    const now = () => Date.now();
    function pump() {
      if (!alive) return;
      if (X.paused()) { if (!pz) pz = now(); raf = requestAnimationFrame(pump); return; }
      if (pz) { if (startAt) startAt += now() - pz; pz = 0; }
      if (!startAt) {
        if (cd > 0) { cd--; tick(cd, cd + 1); }
        else startAt = now();
      } else {
        const t = Math.floor((now() - startAt) / (1000 / 60));
        if (t - simF > 45) simF = t - 45; // never fast-forward more than ~¾s
        let n = 0;
        while (simF < t && n < 5) { simF++; tick(simF + cdFrames, 0); n++; }
      }
      draw();
      raf = requestAnimationFrame(pump);
    }
    raf = requestAnimationFrame(pump);
    return () => { alive = false; cancelAnimationFrame(raf); }; // same shape as cosLoop
  }

  // Guest driver: cosmetic 60 Hz steps between host packets.
  function cosLoop(X, step, draw) {
    let id = 0, alive = true, last = performance.now(), acc = 0;
    const f = now => {
      if (!alive) return;
      acc += Math.min(100, now - last); last = now;
      let n = 0;
      while (acc >= 16.67 && n < 4) { if (!X.paused()) step(); acc -= 16.67; n++; }
      if (X.paused()) acc = 0;
      draw();
      id = requestAnimationFrame(f);
    };
    id = requestAnimationFrame(f);
    return () => { alive = false; cancelAnimationFrame(id); };
  }

  // Toast queue: stacked events spaced out instead of overlapping (host pushes; X.event mirrors).
  function evQueue(X) {
    const q = []; let t = 0, alive = true;
    const pump = () => { t = 0; if (!q.length || !alive) return; X.event(q.shift()); if (q.length) t = setTimeout(pump, 2300); };
    return {
      push: s => { q.push(String(s).slice(0, 160)); if (!t) pump(); },
      stop() { alive = false; clearTimeout(t); q.length = 0; },
    };
  }

  // ======================= BOMBER BLITZ (bomb) =======================
  const BW = 11, BH = 9, BAR = 2.6;          // grid + control bar, all in cell units
  const SPAWN = { h: [1, 7], g: [9, 1] };     // h bottom-left, g top-right
  const CLEAR = new Set(['1,7', '2,7', '1,6', '9,1', '8,1', '9,2']); // spawn pockets always open
  const DIRS = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };
  const PUK = ['r', 'n', 's', 'd'];           // range, +bomb, speed, dare bomb
  const isPUK = v => PUK.includes(v);
  const FUSE = 150;                            // 2.5 s
  const PADCX = { L: 2.2, R: 8.8 }, BOMBCX = { L: 4.6, R: 6.4 }, PADY = 10.3, U = 0.95;

  function bombGrid(seed) {
    const rand = mulberry(N(seed, 1) ^ 0xb0b5);
    const g = new Uint8Array(BW * BH);
    for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) {
      const i = y * BW + x;
      if (x === 0 || y === 0 || x === BW - 1 || y === BH - 1 || (x % 2 === 0 && y % 2 === 0)) g[i] = 1;
      else if (CLEAR.has(x + ',' + y)) g[i] = 0;
      else g[i] = rand() < 0.72 ? 2 : 0;
    }
    return g;
  }
  const cellOf = p => clamp(Math.round(p.y), 0, BH - 1) * BW + clamp(Math.round(p.x), 0, BW - 1);

  const bombGame = {
    name: 'Bomber Blitz', emoji: '💣', desc: window.HM_FAMILY ? 'Corner-to-corner blast duel: crack bricks, grab power-ups, last bomber standing.' : 'Corner-to-corner blast duel: crack bricks, grab power-ups, last bomber standing. 🔥 crates dare.',
    rt: true,
    init(g) { g.seed = H().rnd(1e9); },
    mount(el, X) {
      const { esc, nm } = H();
      const challenge = X.g.format === 'challenge';
      const CAP = (X.g.format === 'quick' ? 60 : 90) * 60; // sim frames
      const CD = 90;
      el.innerHTML = `<div class="rthud" id="bbhud"></div><div class="rtbox" id="bbbox"></div><p class="muted small" id="bbmsg"></p>`;
      const hud = el.querySelector('#bbhud'), msgEl = el.querySelector('#bbmsg');
      const { c, ctx, fit } = makeCanvas(el.querySelector('#bbbox'), (BH + BAR) / BW, window.innerHeight - 235);
      const seed = N(X.g.seed, 1);
      const evQ = evQueue(X);
      const mkP = k => ({ x: SPAWN[k][0], y: SPAWN[k][1], lives: 3, inv: 0, resp: 0, out: false, rng: 1, nb: 1, spd: 3.6, onB: -1 });

      // ---- authoritative state (host/solo) ----
      const St = X.isHost ? {
        grid: bombGrid(seed), pu: [], p: { h: mkP('h'), g: mkP('g') }, bombs: [], blasts: [],
        held: { h: 0, g: 0 }, bombReq: { h: 0, g: 0 }, gchg: [], gv: 0, booms: 0, f: 0, over: false, cd: CD,
      } : null;
      // ---- guest mirror ----
      const V = X.isHost ? null : {
        grid: bombGrid(seed), pu: [], p: { h: mkP('h'), g: mkP('g') }, tp: { h: { x: SPAWN.h[0], y: SPAWN.h[1] }, g: { x: SPAWN.g[0], y: SPAWN.g[1] } },
        bombs: [], blasts: [], booms: 0, f: 0, gv: 0, over: false, cd: CD,
      };
      const hrand = mulberry((seed ^ 0xfeed) | 0);
      let sq = 0, endTO = 0;

      // ---- networking ----
      function pack() {
        const o = {
          t: 'bs', sq: ++sq, gv: St.gv, ov: St.over ? 1 : 0, f: St.f | 0, bm: St.booms | 0,
          p: {}, b: St.bombs.map(b => [b.i | 0, b.fuse | 0, b.own === 'g' ? 1 : 0, b.rng | 0]),
          pu: St.pu.slice(0, 10).map(u => [u.i | 0, u.k]),
          bl: St.blasts.slice(-5).map(bl => [bl.i | 0, bl.cells.slice(0, 12), Math.max(0, bl.fl | 0)]),
          cd: St.cd | 0,
        };
        for (const k of KK) { const p = St.p[k]; o.p[k] = [r2(p.x), r2(p.y), p.lives | 0, p.inv | 0, p.resp | 0, p.out ? 1 : 0, p.rng | 0, p.nb | 0, r2(p.spd)]; }
        if (St.gchg.length) o.gx = St.gchg.slice(0, 40);
        return o;
      }
      function broadcast() {
        if (!X.isHost || X.solo) return;
        const o = pack();
        if (o.gx) St.gchg.splice(0, o.gx.length);
        X.send(o);
      }
      function fullGx() { const a = []; for (let i = 0; i < BW * BH; i++) a.push([i, St.grid[i] | 0]); return a; }
      function cleanGx(a) {
        return (Array.isArray(a) ? a : []).slice(0, 99).map(c => [clamp(N(c && c[0], -1) | 0, 0, 98), [0, 1, 2].includes(c && c[1]) ? c[1] | 0 : 0]);
      }
      function cleanB(d) {
        if (!d || typeof d !== 'object') return null;
        const p = {};
        for (const k of KK) {
          const a = Array.isArray(d.p && d.p[k]) ? d.p[k] : [];
          p[k] = {
            x: clamp(N(a[0], SPAWN[k][0]), 0, BW), y: clamp(N(a[1], SPAWN[k][1]), 0, BH),
            lives: clamp(N(a[2], 3) | 0, 0, 3), inv: clamp(N(a[3], 0) | 0, 0, 600),
            resp: clamp(N(a[4], 0) | 0, 0, 600), out: !!N(a[5], 0), rng: clamp(N(a[6], 1) | 0, 1, 8),
            nb: clamp(N(a[7], 1) | 0, 1, 8), spd: clamp(N(a[8], 3.6), 2, 7),
          };
        }
        return {
          sq: N(d.sq, 0) | 0, gv: N(d.gv, 0) | 0, ov: !!N(d.ov, 0), f: clamp(N(d.f, 0) | 0, 0, 36000), bm: clamp(N(d.bm, 0) | 0, 0, 999),
          p, cd: clamp(N(d.cd, 0) | 0, 0, 600),
          b: (Array.isArray(d.b) ? d.b : []).slice(0, 16).map(b => ({ i: clamp(N(b && b[0], -1) | 0, 0, 98), fuse: clamp(N(b && b[1], FUSE) | 0, 0, 600), own: b && b[2] === 1 ? 'g' : 'h', rng: clamp(N(b && b[3], 1) | 0, 1, 8) })),
          pu: (Array.isArray(d.pu) ? d.pu : []).slice(0, 10).map(u => ({ i: clamp(N(u && u[0], -1) | 0, 0, 98), k: isPUK(u && u[1]) ? u[1] : 'r' })),
          bl: (Array.isArray(d.bl) ? d.bl : []).slice(0, 6).map(b => ({ i: clamp(N(b && b[0], -1) | 0, 0, 98), cells: (Array.isArray(b && b[1]) ? b[1] : []).slice(0, 12).map(x => clamp(N(x, -1) | 0, 0, 98)), fl: clamp(N(b && b[2], 26) | 0, 0, 26) })),
          gx: cleanGx(d.gx),
        };
      }
      function setV(q) {
        if (q.sq < V.sq) return;
        V.sq = q.sq;
        if (q.gv > V.gv) {
          if (!q.gx.length) { if (!X.isHost) X.send({ t: 'bneed' }); }
          else { for (const [i, v] of q.gx) V.grid[i] = v; V.gv = q.gv; }
        }
        for (const k of KK) { V.tp[k].x = q.p[k].x; V.tp[k].y = q.p[k].y; Object.assign(V.p[k], { lives: q.p[k].lives, inv: q.p[k].inv, resp: q.p[k].resp, out: q.p[k].out, rng: q.p[k].rng, nb: q.p[k].nb, spd: q.p[k].spd }); }
        V.bombs = q.b; V.pu = q.pu; V.booms = q.bm; V.f = q.f; V.over = q.ov; V.cd = q.cd;
        for (const bl of q.bl) { if (bl.fl >= 24) fxForBlast(bl.i); }
        V.blasts = q.bl;
      }

      // ---- input (canvas-drawn corner d-pads + bomb buttons) ----
      const held = { h: 0, g: 0 }, press = { h: 0, g: 0 }, bombFlash = { h: 0, g: 0 };
      // read-only test hook: what the input layer believes right now
      window.__bombDebug = { get held() { return { h: held.h, g: held.g }; }, get pos() { return (St || V) && { h: [(St || V).p.h.x, (St || V).p.h.y], g: [(St || V).p.g.x, (St || V).p.g.y] }; }, get grid() { return (St || V) && Array.from((St || V).grid); } };
      const ptr = new Map();
      const padK = side => (X.solo ? (side === 'L' ? 'h' : 'g') : X.me);
      function zoneAt(fx, fy) {
        const x = fx * BW, y = fy * (BH + BAR);
        if (y < BH) return null;
        const pads = X.solo ? [['L', PADCX.L], ['R', PADCX.R]] : [['L', PADCX.L]];
        for (const [side, cx] of pads) {
          if (Math.abs(x - cx) <= 1.32 && Math.abs(y - PADY) <= 1.32) {
            const dx = x - cx, dy = y - PADY;
            return { role: 'pad', side, dir: Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'd' : 'u') };
          }
        }
        const bombs = X.solo ? [['L', BOMBCX.L], ['R', BOMBCX.R]] : [['L', 8.8]];
        for (const [side, cx] of bombs) if (Math.hypot(x - cx, y - PADY) <= 1.02) return { role: 'bomb', side };
        return null;
      }
      function setDir(k, d) {
        if (held[k] === d) return;
        held[k] = d;
        if (X.isHost) St.held[k] = d;
        else X.send({ t: 'bi', d: d || 0 });
      }
      function bombTap(k) {
        bombFlash[k] = 10;
        if (X.isHost) St.bombReq[k] = 1;
        else X.send({ t: 'bi', b: 1 });
      }
      const pt = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
      c.addEventListener('pointerdown', e => {
        e.preventDefault();
        try { c.setPointerCapture(e.pointerId); } catch (_) {}
        const z = zoneAt(...pt(e));
        if (!z) return;
        ptr.set(e.pointerId, z);
        if (z.role === 'pad') { const k = padK(z.side); press[k] = 1; setDir(k, z.dir); }
        else bombTap(padK(z.side));
      });
      c.addEventListener('pointermove', e => {
        const z = ptr.get(e.pointerId);
        if (!z || z.role !== 'pad') return;
        const k = padK(z.side);
        const z2 = zoneAt(...pt(e));
        setDir(k, z2 && z2.role === 'pad' && z2.side === z.side ? z2.dir : 0);
      });
      const clearP = e => { const z = ptr.get(e.pointerId); if (!z) return; if (z.role === 'pad') { const k = padK(z.side); press[k] = 0; setDir(k, 0); } ptr.delete(e.pointerId); };
      c.addEventListener('pointerup', clearP);
      c.addEventListener('pointercancel', clearP);

      // ---- host simulation ----
      function blocked(k, x, y) {
        const p = St.p[k], R = 0.36;
        for (const [ox, oy] of [[-R, -R], [R, -R], [-R, R], [R, R], [0, 0]]) {
          const cx = Math.round(x + ox), cy = Math.round(y + oy);
          if (cx < 0 || cy < 0 || cx >= BW || cy >= BH) return true;
          const i = cy * BW + cx, g = St.grid[i];
          if (g === 1 || g === 2) return true;
          const b = St.bombs.find(q => q.i === i);
          if (b && !(b.own === k && b.i === p.onB)) return true; // own fresh bomb: walk off it, not back in
        }
        return false;
      }
      function tryBomb(k) {
        const p = St.p[k];
        if (St.bombs.filter(b => b.own === k).length >= p.nb) return;
        const ci = cellOf(p);
        if (St.bombs.some(b => b.i === ci)) return;
        St.bombs.push({ i: ci, fuse: FUSE, own: k, rng: p.rng });
        p.onB = ci;
      }
      function blastCells(b) {
        const out = [b.i], bx = b.i % BW, by = (b.i / BW) | 0;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          for (let s = 1; s <= b.rng; s++) {
            const x = bx + dx * s, y = by + dy * s;
            if (x <= 0 || y <= 0 || x >= BW - 1 || y >= BH - 1) break;
            const i = y * BW + x, g = St.grid[i];
            if (g === 1) break;
            out.push(i);
            if (g === 2) {
              St.grid[i] = 0; St.gv++; St.gchg.push([i, 0]);
              if (hrand() < (challenge ? 0.34 : 0.24) && St.pu.length < 8) St.pu.push({ i, k: PUK[(hrand() * 4) | 0] });
              break;
            }
          }
        }
        return out;
      }
      function detonate(b) {
        St.booms++;
        const cells = blastCells(b);
        fxForBlast(b.i);
        const chain = [];
        for (const i of cells) { const ob = St.bombs.findIndex(q => q.i === i); if (ob >= 0) chain.push(St.bombs.splice(ob, 1)[0]); }
        St.blasts.push({ i: b.i, cells, fl: 26 });
        for (const k of KK) {
          const p = St.p[k];
          if (p.out || p.resp > 0 || p.inv > 0) continue;
          if (cells.includes(cellOf(p))) kill(k);
        }
        for (const q of chain) detonate(q);
      }
      function kill(k) {
        const p = St.p[k];
        p.lives--;
        evQ.push(`💥 ${nm(k)} got blasted! ${p.lives > 0 ? p.lives + (p.lives === 1 ? ' life' : ' lives') + ' left' : 'out!'}`);
        if (p.lives <= 0) p.out = true;
        else p.resp = 120;
      }
      function checkEnd() {
        if (St.over) return;
        const ho = St.p.h.out, go = St.p.g.out;
        if (!ho && !go) return;
        St.over = true;
        broadcast();
        endTO = setTimeout(() => X.end(ho && go ? 'draw' : ho ? 'g' : 'h'), 800);
      }
      function timeUp() {
        if (St.over) return;
        St.over = true;
        broadcast();
        const a = St.p.h.lives, b = St.p.g.lives;
        evQ.push('⏱ Time! ' + (a === b ? 'Same lives left — it’s a draw.' : `${a > b ? nm('h') : nm('g')} has more lives left!`));
        endTO = setTimeout(() => X.end(a === b ? 'draw' : a > b ? 'h' : 'g'), 900);
      }
      function applyPu(k, kind) {
        const p = St.p[k];
        if (kind === 'r') { p.rng = Math.min(8, p.rng + 1); evQ.push(`💣 ${nm(k)}: +1 blast range!`); }
        else if (kind === 'n') { p.nb = Math.min(8, p.nb + 1); evQ.push(`💣 ${nm(k)}: +1 bomb!`); }
        else if (kind === 's') { p.spd = Math.min(6.5, p.spd + 1.1); evQ.push(`👟 ${nm(k)} is speedier!`); }
        else evQ.push('🔥 ' + (H().moment(other(k)) || (window.HM_FAMILY ? 'Bonus crate!' : '')));
      }
      function stepP(k) {
        const p = St.p[k];
        const want = St.bombReq[k]; St.bombReq[k] = 0;
        if (p.out) return;
        if (p.resp > 0) { if (--p.resp === 0) { p.x = SPAWN[k][0]; p.y = SPAWN[k][1]; p.inv = 120; p.onB = -1; } return; }
        if (p.inv > 0) p.inv--;
        const ci = cellOf(p);
        if (p.onB >= 0 && ci !== p.onB) p.onB = -1;
        const d = St.held[k];
        if (d && isDir(d)) {
          const sp = p.spd / 60, [dx, dy] = DIRS[d];
          if (dx) p.y += clamp(Math.round(p.y) - p.y, -sp, sp); // auto-align to the lane
          if (dy) p.x += clamp(Math.round(p.x) - p.x, -sp, sp);
          if (!blocked(k, p.x + dx * sp, p.y)) p.x += dx * sp;
          if (!blocked(k, p.x, p.y + dy * sp)) p.y += dy * sp;
        }
        if (want && St.cd <= 0) tryBomb(k); // bombs arm after the countdown; walking never waits
        const pi = St.pu.findIndex(u => u.i === ci);
        if (pi >= 0) { const u = St.pu.splice(pi, 1)[0]; applyPu(k, u.k); }
      }
      function hostTick() {
        if (St.over) return;
        if (St.cd > 0) {
          // grace period: pads are live — you can walk to your opening brick, bombs arm after
          St.cd--;
          for (const k of KK) stepP(k);
          if (St.cd % 6 === 0) broadcast();
          return;
        }
        St.f++;
        for (const k of KK) stepP(k);
        for (let i = St.bombs.length - 1; i >= 0; i--) { const b = St.bombs[i]; if (--b.fuse <= 0) { St.bombs.splice(i, 1); detonate(b); } }
        checkEnd(); // after any chain detonations, so a double kill can end in a draw
        St.blasts = St.blasts.filter(bl => --bl.fl > 0);
        if (St.f >= CAP) { timeUp(); return; }
        if (St.f % 5 === 0) broadcast();
      }
      function onPeer(d) {
        if (!d || typeof d !== 'object') return;
        if (X.isHost) {
          if (X.solo) return;
          if (d.t === 'bi') { St.held.g = isDir(d.d) ? d.d : 0; if (N(d.b, 0)) St.bombReq.g = 1; }
          else if (d.t === 'bneed') X.send({ t: 'bsfull', gx: fullGx() });
          return;
        }
        if (d.t === 'bs') { const q = cleanB(d); if (q) setV(q); }
        else if (d.t === 'bsfull') { const a = cleanGx(d.gx); for (const [i, v] of a) V.grid[i] = v; }
      }

      // ---- cosmetic fx (pixel space; deduped per blast cell) ----
      let parts = [];
      const lastFx = new Map();
      function fxForBlast(i) {
        const t = performance.now();
        if (t - (lastFx.get(i) || 0) < 600) return;
        lastFx.set(i, t);
        const cell = c._w / BW;
        const x = (i % BW + 0.5) * cell, y = ((i / BW | 0) + 0.5) * cell;
        for (let j = 0; j < 6 && parts.length < 60; j++) parts.push({ x: x + (Math.random() - 0.5) * 8, y: y - 2, vx: (Math.random() - 0.5) * 0.5, vy: -0.4 - Math.random() * 0.4, l: 30 + Math.random() * 16, r: 3 + Math.random() * 3 });
      }

      // ---- guest cosmetic step ----
      function guestStep() {
        for (const k of KK) { const p = V.p[k], tp = V.tp[k]; p.x += (tp.x - p.x) * 0.4; p.y += (tp.y - p.y) * 0.4; }
        for (const b of V.bombs) b.fuse = Math.max(0, b.fuse - 1);
        for (const bl of V.blasts) bl.fl--;
        V.blasts = V.blasts.filter(bl => bl.fl > 0);
        if (++gsend % 30 === 0) X.send({ t: 'bi', d: held[X.me] || 0 }); // intent refresh
      }
      let gsend = 0;

      // ---- drawing ----
      let hudStr = '', msgStr = '', drawN = 0;
      function draw() {
        const st = X.isHost ? St : V;
        const w = c._w, hpx = c._h, cell = w / BW, t = performance.now();
        if (bombFlash.h > 0) bombFlash.h--; if (bombFlash.g > 0) bombFlash.g--;
        // field
        for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) {
          const i = y * BW + x, px = x * cell, py = y * cell, g = st.grid[i];
          ctx.fillStyle = (x + y) % 2 ? '#3f9c39' : '#46a83f';
          ctx.fillRect(px, py, cell + 0.6, cell + 0.6);
          if (g === 1) { // gray stone pillar with bevel
            ctx.fillStyle = '#8f959c'; ctx.fillRect(px, py, cell, cell);
            ctx.fillStyle = '#b7bcc2'; ctx.fillRect(px, py, cell, cell * 0.18);
            ctx.fillStyle = '#5f646b'; ctx.fillRect(px, py + cell * 0.82, cell, cell * 0.18);
          } else if (g === 2) { // brick crate
            ctx.fillStyle = '#c98d4e'; ctx.fillRect(px + 1, py + 1, cell - 2, cell - 2);
            ctx.fillStyle = '#a06a32';
            ctx.fillRect(px + 1, py + cell * 0.32, cell - 2, 1.5); ctx.fillRect(px + 1, py + cell * 0.66, cell - 2, 1.5);
            ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 1; ctx.strokeRect(px + 1, py + 1, cell - 2, cell - 2);
          }
        }
        // power-ups
        for (const u of st.pu) {
          const x = (u.i % BW) * cell + cell / 2, y = ((u.i / BW) | 0) * cell + cell / 2 + Math.sin(t / 300 + u.i) * 1.5;
          const col = u.k === 'r' ? '#ff7a1a' : u.k === 'n' ? '#9aa0a6' : u.k === 's' ? '#58c24a' : '#ff5fa2';
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, cell * 0.26, 0, 7); ctx.fill();
          ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(x, y, cell * 0.3, 0, 7); ctx.stroke();
          if (u.k === 'd') { ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t / 150); ctx.strokeStyle = col; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(x, y, cell * 0.42, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
          ctx.fillStyle = col;
          if (u.k === 'r') { for (const [ax, ay] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) { ctx.beginPath(); ctx.moveTo(x + ax * cell * 0.16, y + ay * cell * 0.16); ctx.lineTo(x + ax * cell * 0.16 - ay * cell * 0.06, y + ay * cell * 0.16 - ax * cell * 0.06); ctx.lineTo(x + ax * cell * 0.16 + ay * cell * 0.06, y + ay * cell * 0.16 + ax * cell * 0.06); ctx.closePath(); ctx.fill(); } }
          else if (u.k === 'n') { ctx.beginPath(); ctx.arc(x, y + 2, cell * 0.11, 0, 7); ctx.fill(); ctx.fillRect(x - 2, y - cell * 0.16, 1.5, 3); }
          else if (u.k === 's') { ctx.beginPath(); ctx.moveTo(x - cell * 0.14, y - cell * 0.12); ctx.lineTo(x, y); ctx.lineTo(x - cell * 0.14, y + cell * 0.12); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(x + cell * 0.02, y - cell * 0.12); ctx.lineTo(x + cell * 0.16, y); ctx.lineTo(x + cell * 0.02, y + cell * 0.12); ctx.closePath(); ctx.fill(); }
          else { ctx.beginPath(); ctx.arc(x - 2.2, y, 2.2, 0, 7); ctx.arc(x + 2.2, y, 2.2, 0, 7); ctx.moveTo(x - 4.4, y + 1); ctx.lineTo(x, y + 5.4); ctx.lineTo(x + 4.4, y + 1); ctx.closePath(); ctx.fill(); }
        }
        // bombs
        for (const b of st.bombs) {
          const x = (b.i % BW) * cell + cell / 2, y = ((b.i / BW) | 0) * cell + cell / 2;
          const pulse = 1 + Math.sin(t / (b.fuse > 60 ? 200 : 70)) * 0.09;
          const r = cell * 0.28 * pulse;
          ctx.fillStyle = '#1c1e24'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
          ctx.fillStyle = '#43464e'; ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.32, 0, 7); ctx.fill();
          ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x + 2.5, y - r - 3, x + 1, y - r - 5); ctx.stroke();
          ctx.fillStyle = Math.floor(t / 90) % 2 ? '#ffd23f' : '#ff7a1a'; ctx.beginPath(); ctx.arc(x + 1, y - r - 5, 1.8 + (b.fuse < 60 ? 1 : 0), 0, 7); ctx.fill();
        }
        // blasts: cartoon flame cross
        for (const bl of st.blasts) {
          const a = clamp(bl.fl, 0, 26) / 26, q = 1 - a;
          ctx.globalAlpha = clamp(a, 0, 1);
          for (const i of bl.cells) {
            const x = (i % BW) * cell + cell / 2, y = ((i / BW) | 0) * cell + cell / 2;
            const rr = cell * (0.3 + 0.26 * q);
            ctx.fillStyle = '#ff7a1a'; ctx.beginPath(); ctx.arc(x, y, rr, 0, 7); ctx.fill();
            ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(x, y, rr * 0.68, 0, 7); ctx.fill();
            ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, rr * 0.34, 0, 7); ctx.fill();
          }
          ctx.globalAlpha = 1;
        }
        // players (p.x/p.y are cell-index coords: standing on cell c means p.x = c)
        for (const k of KK) {
          const p = st.p[k];
          if (p.out) continue;
          if (p.resp > 0) { // respawn timer ring at the spawn cell
            const sx = SPAWN[k][0] * cell + cell / 2, sy = SPAWN[k][1] * cell + cell / 2;
            ctx.strokeStyle = k === 'h' ? 'rgba(226,69,90,.6)' : 'rgba(232,185,60,.6)'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(sx, sy, cell * 0.3, -Math.PI / 2, -Math.PI / 2 + (1 - p.resp / 120) * 6.283); ctx.stroke();
            continue;
          }
          if (p.inv > 0 && Math.floor(t / 110) % 2) continue; // invulnerable blink
          drawBomber((p.x + 0.5) * cell, (p.y + 0.5) * cell, k, t, cell, !!held[k]);
        }
        // particles (smoke)
        for (const p2 of parts) {
          p2.l--;
          p2.x += p2.vx; p2.y += p2.vy; p2.vy -= 0.008;
          ctx.globalAlpha = clamp(p2.l / 46, 0, 1) * 0.6; ctx.fillStyle = '#9aa0a6';
          ctx.beginPath(); ctx.arc(p2.x, p2.y, p2.r + (46 - p2.l) * 0.08, 0, 7); ctx.fill();
        }
        ctx.globalAlpha = 1; parts = parts.filter(p2 => p2.l > 0);
        // control bar
        const barY = BH * cell, barH = hpx - barY;
        ctx.fillStyle = '#1a232e'; ctx.fillRect(0, barY, w, barH);
        ctx.fillStyle = '#121a24'; ctx.fillRect(0, barY, w, 2);
        const pads = X.solo ? [['L', PADCX.L, 'h'], ['R', PADCX.R, 'g']] : [['L', PADCX.L, X.me]];
        for (const [, cxu, k] of pads) drawPad(cxu * cell, PADY * cell, cell, k);
        const bombs = X.solo ? [['L', BOMBCX.L, 'h'], ['R', BOMBCX.R, 'g']] : [['L', 8.8, X.me]];
        for (const [, cxu, k] of bombs) drawBombBtn(cxu * cell, PADY * cell, cell, bombFlash[k] > 0);
        // labels
        ctx.font = 'bold 10px -apple-system,system-ui'; ctx.textAlign = 'center';
        if (X.solo) {
          ctx.fillStyle = '#e2455a'; ctx.fillText(nm('h'), PADCX.L * cell, 11.55 * cell);
          ctx.fillStyle = '#e8b93c'; ctx.fillText(nm('g'), PADCX.R * cell, 11.55 * cell);
        } else {
          ctx.fillStyle = X.me === 'h' ? '#e2455a' : '#e8b93c'; ctx.fillText(nm(X.me), PADCX.L * cell, 11.55 * cell);
        }
        // countdown / over
        if (st.cd > 0 && !st.over) {
          ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(0, 0, w, barY);
          ctx.fillStyle = '#fff'; ctx.font = 'bold 46px -apple-system'; ctx.textAlign = 'center';
          ctx.fillText(Math.ceil(st.cd / 60), w / 2, barY / 2);
          ctx.font = '14px -apple-system'; ctx.fillText(window.HM_FAMILY ? 'Walk now — 💣 arms in a moment · blast bricks · grab the 🔥 crates' : 'Walk now — 💣 arms in a moment · blast bricks · 🔥 crates dare your partner', w / 2, barY / 2 + 26);
        }
        // HUD + message (throttled)
        if (!(drawN++ % 6)) {
          const hearts = n => n > 0 ? '♥' + n : '—';
          const tl = Math.max(0, Math.ceil((CAP - (X.isHost ? St.f : V.f)) / 60));
          let bn = 0; for (let i = 0; i < BW * BH; i++) if (st.grid[i] === 2) bn++;
          const hs = `<span class="on">🔴 ${esc(nm('h'))} ${hearts(st.p.h.lives)}</span><span>⏱ ${tl}s · 🧱 ${bn} · 💥 ${st.booms}</span><span class="on">${hearts(st.p.g.lives)} ${esc(nm('g'))} 🟡</span>`;
          if (hs !== hudStr) { hudStr = hs; hud.innerHTML = hs; }
          const m = `${nm('h')} (${Math.round(st.p.h.x)},${Math.round(st.p.h.y)}) · ${nm('g')} (${Math.round(st.p.g.x)},${Math.round(st.p.g.y)}) · 💣${st.bombs.length} · ${X.solo ? `left pad = ${nm('h')}, right pad = ${nm('g')} · ` : ''}hold to run, tap 💣 to blast${window.HM_FAMILY ? '' : ' · 🔥 pickups dare'}`;
          if (m !== msgStr) { msgStr = m; msgEl.textContent = m; }
        }
      }
      function drawBomber(x, y, k, t, cell, moving) {
        const col = k === 'h' ? '#e2455a' : '#e8b93c', dark = k === 'h' ? '#a53043' : '#a5822a';
        const R = cell * 0.34;
        ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(x, y + R * 0.85, R * 0.9, R * 0.32, 0, 0, 7); ctx.fill();
        const step = moving ? Math.sin(t / 60) * R * 0.22 : 0;
        ctx.fillStyle = '#2b2e35';
        ctx.beginPath(); ctx.ellipse(x - R * 0.55, y + R * 0.72 + step, R * 0.3, R * 0.24, 0, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.ellipse(x + R * 0.55, y + R * 0.72 - step, R * 0.3, R * 0.24, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#f4f1ea'; ctx.beginPath(); ctx.ellipse(x, y, R * 0.95, R, 0, 0, 7); ctx.fill();
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y - R * 0.42, R * 0.92, Math.PI, 0); ctx.closePath(); ctx.fill(); // helmet dome
        ctx.fillStyle = dark; ctx.fillRect(x - R * 0.95, y - R * 0.5, R * 1.9, R * 0.2); // helmet brim
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - R * 0.3, y - R * 0.05, R * 0.22, 0, 7); ctx.arc(x + R * 0.3, y - R * 0.05, R * 0.22, 0, 7); ctx.fill();
        ctx.fillStyle = '#161616'; ctx.beginPath(); ctx.arc(x - R * 0.26, y - R * 0.02, R * 0.1, 0, 7); ctx.arc(x + R * 0.34, y - R * 0.02, R * 0.1, 0, 7); ctx.fill();
        ctx.strokeStyle = '#c9c2b4'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y + R * 0.32, R * 0.2, 0.3, Math.PI - 0.3); ctx.stroke();
      }
      function drawPad(cx, cy, cell, k) {
        const u = U * cell, hl = k === 'h' ? '#e2455a' : '#e8b93c';
        const btn = (dx, dy, dir) => {
          const bx = cx + dx * u, by = cy + dy * u;
          ctx.fillStyle = press[k] && held[k] === dir ? hl : '#2c3947';
          ctx.beginPath(); roundRect(ctx, bx - u * 0.48, by - u * 0.48, u * 0.96, u * 0.96, u * 0.2); ctx.fill();
          ctx.strokeStyle = '#3d4d5e'; ctx.lineWidth = 1; ctx.stroke();
          ctx.fillStyle = '#dfe7ef'; ctx.beginPath();
          if (dir === 'u') { ctx.moveTo(bx, by - u * 0.22); ctx.lineTo(bx - u * 0.2, by + u * 0.1); ctx.lineTo(bx + u * 0.2, by + u * 0.1); }
          else if (dir === 'd') { ctx.moveTo(bx, by + u * 0.22); ctx.lineTo(bx - u * 0.2, by - u * 0.1); ctx.lineTo(bx + u * 0.2, by - u * 0.1); }
          else if (dir === 'l') { ctx.moveTo(bx - u * 0.22, by); ctx.lineTo(bx + u * 0.1, by - u * 0.2); ctx.lineTo(bx + u * 0.1, by + u * 0.2); }
          else { ctx.moveTo(bx + u * 0.22, by); ctx.lineTo(bx - u * 0.1, by - u * 0.2); ctx.lineTo(bx - u * 0.1, by + u * 0.2); }
          ctx.closePath(); ctx.fill();
        };
        btn(0, -1, 'u'); btn(0, 1, 'd'); btn(-1, 0, 'l'); btn(1, 0, 'r');
        ctx.fillStyle = '#222d38'; ctx.beginPath(); ctx.arc(cx, cy, u * 0.42, 0, 7); ctx.fill();
      }
      function drawBombBtn(cx, cy, cell, flash) {
        const u = U * cell, r = u * 0.62;
        ctx.fillStyle = flash ? '#31405a' : '#10151d'; ctx.beginPath(); ctx.arc(cx, cy, r + 2, 0, 7); ctx.fill();
        ctx.strokeStyle = flash ? '#ffd23f' : '#3d4d5e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, r + 2, 0, 7); ctx.stroke();
        ctx.fillStyle = '#1c1e24'; ctx.beginPath(); ctx.arc(cx, cy + r * 0.12, r * 0.62, 0, 7); ctx.fill();
        ctx.fillStyle = '#43464e'; ctx.beginPath(); ctx.arc(cx - r * 0.2, cy + r * 0.02, r * 0.2, 0, 7); ctx.fill();
        ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(cx, cy - r * 0.45); ctx.quadraticCurveTo(cx + 3, cy - r * 0.85, cx + 1.5, cy - r * 1.05); ctx.stroke();
        ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(cx + 1.5, cy - r * 1.1, 2, 0, 7); ctx.fill();
      }
      function roundRect(g, x, y, w2, h2, r) {
        g.moveTo(x + r, y); g.arcTo(x + w2, y, x + w2, y + h2, r); g.arcTo(x + w2, y + h2, x, y + h2, r); g.arcTo(x, y + h2, x, y, r); g.arcTo(x, y, x + w2, y, r); g.closePath();
      }

      const stop = X.isHost
        ? clockSim(X, 0, hostTick, draw)
        : cosLoop(X, guestStep, draw);
      if (X.isHost) broadcast();
      const onR = () => fit(); window.addEventListener('resize', onR);
      return {
        onPeer,
        destroy() {
          stop(); evQ.stop(); clearTimeout(endTO); window.removeEventListener('resize', onR);
        },
      };
    },
    mark: () => '💣',
  };

  // ======================= TANK PUSH =======================
  const TANK_RADIUS = 0.055;
  const centerDistance = p => Math.hypot(p.x - 0.5, p.y - 0.5);
  const newTanks = () => ({
    h: { x: .27, y: .5, a: 0, vx: 0, vy: 0, kx: 0, ky: 0, boost: 0, cooldown: 0 },
    g: { x: .73, y: .5, a: Math.PI, vx: 0, vy: 0, kx: 0, ky: 0, boost: 0, cooldown: 0 },
  });
  const tankGame = {
    name: 'Tank Push', emoji: '🚙',
    desc: 'Steer, dash and shove your rival out of a shrinking ring.',
    rt: true,
    init() {},
    mount(el, X) {
      const { esc, nm } = H();
      const length = (X.g.format === 'quick' ? 9 : X.g.format === 'challenge' ? 16 : 12) * 60;
      const rounds = X.g.format === 'challenge' ? 5 : 3;
      const ring = frames => 0.41 - 0.165 * clamp((frames - 150) / (length - 150), 0, 1);
      const owned = X.solo ? KK : [X.me];
      el.innerHTML = `<div class="rthud tank-hud"></div><div class="rtbox tank-box"></div>
        <div class="tank-boost">${owned.map(k => `<button class="btn ghost" data-tank-dash="${k}">${X.solo ? esc(nm(k)) + ' · ' : ''}Dash</button>`).join('')}</div>
        <p class="muted small tank-help">${X.solo ? 'Press on your side, then drag to steer. ' : 'Press and drag to steer. '}Dash to shove. Stay in the ring.</p>`;
      const hud = el.querySelector('.tank-hud');
      const buttons = [...el.querySelectorAll('[data-tank-dash]')];
      const { c, ctx, fit } = makeCanvas(el.querySelector('.tank-box'), 1, Math.max(160, window.innerHeight - 320));
      c.setAttribute('aria-label', 'Tank Push ring');
      const target = { h: null, g: null };
      const pointers = new Map();
      const empty = { tanks: newTanks(), wins: { h: 0, g: 0 }, round: 1, frames: 0, delay: 65, stage: 'ready', outcome: '', impact: 0 };
      let st = X.isHost && X.g.arena?.engine === 'ring-push' ? X.g.arena.state : empty;
      let seq = 0, guestSeq = -1, finishSent = false, sentFrame = 0, hudText = '';
      const seen = newTanks();

      function aim(k, point) {
        target[k] = point;
        if (!X.isHost) X.send({ t: 'tpAim', point });
      }
      function aimAt(event) {
        const r = c.getBoundingClientRect();
        return { x: clamp((event.clientX - r.left) / r.width, 0, 1), y: clamp((event.clientY - r.top) / r.height, 0, 1) };
      }
      c.addEventListener('pointerdown', event => {
        if (X.paused() || event.button !== 0) return;
        event.preventDefault();
        const point = aimAt(event), k = X.solo ? (point.x < .5 ? 'h' : 'g') : X.me;
        if ([...pointers.values()].includes(k)) return;
        pointers.set(event.pointerId, k);
        c.setPointerCapture(event.pointerId);
        aim(k, point);
      });
      c.addEventListener('pointermove', event => {
        const k = pointers.get(event.pointerId);
        if (!k || X.paused()) return;
        const point = aimAt(event);
        if (!target[k] || Math.hypot(point.x - target[k].x, point.y - target[k].y) > .015) aim(k, point);
      });
      function release(event) {
        const k = pointers.get(event.pointerId);
        pointers.delete(event.pointerId);
        if (k) aim(k, null);
      }
      c.addEventListener('pointerup', release);
      c.addEventListener('pointercancel', release);
      c.addEventListener('lostpointercapture', release);
      function dash(k) {
        const t = st.tanks[k];
        if (X.paused() || st.stage !== 'push' || t.cooldown) return;
        if (!X.isHost) { X.send({ t: 'tpDash' }); return; }
        t.boost = 13; t.cooldown = 85;
      }
      for (const button of buttons) button.addEventListener('click', () => dash(button.dataset.tankDash));

      function drive(k) {
        const t = st.tanks[k], aim = target[k];
        const dx = aim ? aim.x - t.x : 0, dy = aim ? aim.y - t.y : 0;
        const moving = Math.hypot(dx, dy) > .035;
        if (moving && !t.boost) t.a = Math.atan2(dy, dx);
        const speed = t.boost ? .016 : moving ? .0062 : 0;
        t.vx += (Math.cos(t.a) * speed - t.vx) * .32;
        t.vy += (Math.sin(t.a) * speed - t.vy) * .32;
        t.x += t.vx + t.kx; t.y += t.vy + t.ky;
        t.kx *= .83; t.ky *= .83;
        if (t.cooldown) t.cooldown--;
        if (t.boost) t.boost--;
      }
      function bump() {
        const a = st.tanks.h, b = st.tanks.g;
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
        if (d >= TANK_RADIUS * 2) return;
        const nx = d ? dx / d : 1, ny = d ? dy / d : 0;
        const step = (TANK_RADIUS * 2 - d) / 2;
        a.x -= nx * step; a.y -= ny * step;
        b.x += nx * step; b.y += ny * step;
        const pushA = Math.max(0, a.vx * nx + a.vy * ny);
        const pushB = Math.max(0, -b.vx * nx - b.vy * ny);
        a.kx -= nx * pushB * 1.5; a.ky -= ny * pushB * 1.5;
        b.kx += nx * pushA * 1.5; b.ky += ny * pushA * 1.5;
        if (pushA + pushB > .011) st.impact = 12;
      }
      function checkpoint() { X.checkpoint?.({ engine: 'ring-push', state: st }); }
      function sendState() {
        if (X.solo) return;
        X.send({ t: 'tpState', seq: seq++, stage: st.stage, delay: st.delay, frames: st.frames, round: st.round,
          wins: KK.map(k => st.wins[k]), outcome: st.outcome, impact: st.impact,
          tanks: KK.map(k => { const q = st.tanks[k]; return [r2(q.x), r2(q.y), r2(q.a), q.cooldown, q.boost]; }) });
      }
      function settle(winner) {
        if (winner !== 'draw') st.wins[winner]++;
        st.stage = 'result'; st.outcome = winner; st.delay = 62;
        checkpoint();
        sendState();
      }
      function tick() {
        if (st.stage === 'ready' && !--st.delay) st.stage = 'push';
        else if (st.stage === 'result' && !--st.delay) {
          const { h, g } = st.wins;
          if (finishSent) return;
          if (st.round >= rounds || h > rounds / 2 || g > rounds / 2) {
            finishSent = true;
            X.end(h === g ? 'draw' : h > g ? 'h' : 'g', { h, g });
            return;
          }
          st = { ...st, tanks: newTanks(), round: st.round + 1, stage: 'ready', delay: 52, frames: 0, outcome: '', impact: 0 };
          target.h = null; target.g = null;
          checkpoint();
        } else if (st.stage === 'push') {
          st.frames++;
          if (st.impact) st.impact--;
          for (const k of KK) drive(k);
          bump();
          const distances = KK.map(k => centerDistance(st.tanks[k]));
          const out = distances.map(distance => distance > ring(st.frames) + TANK_RADIUS * .35);
          if (out.some(Boolean)) settle(out[0] === out[1] ? 'draw' : out[0] ? 'g' : 'h');
          else if (st.frames >= length) {
            settle(Math.abs(distances[0] - distances[1]) < .035 ? 'draw' : distances[0] < distances[1] ? 'h' : 'g');
          }
        }
        sentFrame++;
        if (sentFrame % 5 === 0) sendState();
        if (sentFrame % 60 === 0) checkpoint();
      }
      function onPeer(data) {
        if (!data || typeof data !== 'object') return;
        if (X.isHost) {
          if (data.t === 'tpDash') dash('g');
          if (data.t === 'tpAim') {
            const p = data.point;
            target.g = p ? { x: clamp(N(p.x, .5), 0, 1), y: clamp(N(p.y, .5), 0, 1) } : null;
          }
          return;
        }
        if (data.t !== 'tpState' || !Number.isInteger(data.seq) || data.seq <= guestSeq || !Array.isArray(data.tanks)
          || !Array.isArray(data.wins) || !['ready', 'push', 'result'].includes(data.stage)) return;
        guestSeq = data.seq;
        const val = (n, max) => clamp(N(n, 0) | 0, 0, max);
        st.stage = data.stage; st.frames = val(data.frames, length); st.delay = val(data.delay, 70);
        st.round = clamp(N(data.round, 1) | 0, 1, rounds);
        st.outcome = ['h', 'g', 'draw'].includes(data.outcome) ? data.outcome : '';
        st.impact = val(data.impact, 12);
        KK.forEach((k, i) => {
          const p = data.tanks[i] || [];
          st.tanks[k] = { x: clamp(N(p[0], .5), 0, 1), y: clamp(N(p[1], .5), 0, 1),
            a: clamp(N(p[2], 0), -Math.PI, Math.PI), cooldown: val(p[3], 85), boost: val(p[4], 13) };
          st.wins[k] = val(data.wins[i], rounds);
        });
      }

      function draw() {
        const w = c._w, mid = w / 2, nowRadius = w * ring(st.frames), unit = w * TANK_RADIUS;
        ctx.fillStyle = '#101522'; ctx.fillRect(0, 0, w, w);
        ctx.fillStyle = '#263945'; ctx.strokeStyle = '#eab76a'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(mid, mid, nowRadius, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#f1deab24'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(mid, mid, nowRadius * .55, 0, 2 * Math.PI); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(mid, mid - nowRadius); ctx.lineTo(mid, mid + nowRadius); ctx.stroke();
        if (st.impact) {
          ctx.fillStyle = `rgba(255,221,132,${st.impact / 40})`;
          ctx.beginPath(); ctx.arc(w * (st.tanks.h.x + st.tanks.g.x) / 2, w * (st.tanks.h.y + st.tanks.g.y) / 2, unit * 1.15, 0, 2 * Math.PI); ctx.fill();
        }
        for (const k of KK) {
          const tank = st.tanks[k], p = X.isHost ? tank : seen[k];
          if (!X.isHost) { p.x += (tank.x - p.x) * .32; p.y += (tank.y - p.y) * .32; }
          ctx.save(); ctx.translate(p.x * w, p.y * w); ctx.rotate(tank.a);
          ctx.fillStyle = '#121922'; ctx.fillRect(-unit, -unit, unit * 1.9, unit * .46); ctx.fillRect(-unit, unit * .54, unit * 1.9, unit * .46);
          ctx.fillStyle = k === 'h' ? '#62e6db' : '#ffd05c';
          ctx.beginPath(); ctx.moveTo(-unit * .75, -unit * .65); ctx.lineTo(unit * .55, -unit * .65); ctx.lineTo(unit, 0);
          ctx.lineTo(unit * .55, unit * .65); ctx.lineTo(-unit * .75, unit * .65); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#20303d'; ctx.fillRect(-unit * .3, -unit * .38, unit * .55, unit * .76);
          if (tank.boost) { ctx.fillStyle = '#fff2c4'; ctx.fillRect(-unit * 1.45, -unit * .12, unit * .55, unit * .24); }
          ctx.restore();
        }
        const status = st.stage === 'result' ? st.outcome === 'draw' ? 'Draw' : `${nm(st.outcome)} takes the round` :
          st.stage === 'ready' ? 'Ready' : `${Math.max(0, Math.ceil((length - st.frames) / 60))}s`;
        ctx.textAlign = 'center'; ctx.fillStyle = '#e9edf2'; ctx.font = 'bold 13px system-ui';
        if (st.stage !== 'push') ctx.fillText(status, mid, w * .92);
        const markup = `<span>${esc(nm('h'))} <b>${st.wins.h}</b></span><span>Round ${st.round}/${rounds} · ${esc(status)}</span><span><b>${st.wins.g}</b> ${esc(nm('g'))}</span>`;
        if (markup !== hudText) { hudText = markup; hud.innerHTML = markup; }
        for (const button of buttons) {
          const k = button.dataset.tankDash, cooldown = st.tanks[k].cooldown;
          button.disabled = st.stage !== 'push' || cooldown > 0;
          const label = (X.solo ? nm(k) + ' · ' : '') + (cooldown ? `Dash ${(cooldown / 60).toFixed(1)}s` : 'Dash');
          if (button.textContent !== label) button.textContent = label;
        }
      }
      const stop = X.isHost ? clockSim(X, 0, tick, draw) : cosLoop(X, () => {}, draw);
      window.addEventListener('resize', fit);
      return { onPeer, destroy() { stop(); delete window.__bombDebug; window.removeEventListener("resize", fit); } };
    },
    mark: () => '🚙',
  };

  window.HM_GAMES7 = { bomb: bombGame, tank: tankGame };
})();
