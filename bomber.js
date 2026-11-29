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
  const PADCX = { L: 2.2, R: 8.8 }, BOMBCX = { L: 4.6, R: 6.4 }, PADY = 10.3, U = 0.8;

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
    name: 'Bomber Blitz', emoji: '💣', desc: 'Corner-to-corner blast duel: crack bricks, grab power-ups, last bomber standing. 🔥 crates dare.',
    rt: true,
    init(g) { g.seed = H().rnd(1e9); },
    mount(el, X) {
      const { esc, nm } = H();
      const challenge = X.g.format === 'challenge';
      const CAP = (X.g.format === 'quick' ? 60 : 90) * 60; // sim frames
      const CD = 150;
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
      const ptr = new Map();
      const padK = side => (X.solo ? (side === 'L' ? 'h' : 'g') : X.me);
      function zoneAt(fx, fy) {
        const x = fx * BW, y = fy * (BH + BAR);
        if (y < BH) return null;
        const pads = X.solo ? [['L', PADCX.L], ['R', PADCX.R]] : [['L', PADCX.L]];
        for (const [side, cx] of pads) {
          if (Math.abs(x - cx) <= 1.15 && Math.abs(y - PADY) <= 1.15) {
            const dx = x - cx, dy = y - PADY;
            return { role: 'pad', side, dir: Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'd' : 'u') };
          }
        }
        const bombs = X.solo ? [['L', BOMBCX.L], ['R', BOMBCX.R]] : [['L', 8.8]];
        for (const [side, cx] of bombs) if (Math.hypot(x - cx, y - PADY) <= 0.85) return { role: 'bomb', side };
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
        else evQ.push('🔥 ' + H().moment(other(k)));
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
        if (want) tryBomb(k);
        const pi = St.pu.findIndex(u => u.i === ci);
        if (pi >= 0) { const u = St.pu.splice(pi, 1)[0]; applyPu(k, u.k); }
      }
      function hostTick() {
        if (St.over) return;
        if (St.cd > 0) { St.cd--; if (St.cd % 6 === 0) broadcast(); return; }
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
          ctx.font = '14px -apple-system'; ctx.fillText('Blast bricks · 🔥 crates dare your partner', w / 2, barY / 2 + 26);
        }
        // HUD + message (throttled)
        if (!(drawN++ % 6)) {
          const hearts = n => n > 0 ? '♥' + n : '—';
          const tl = Math.max(0, Math.ceil((CAP - (X.isHost ? St.f : V.f)) / 60));
          let bn = 0; for (let i = 0; i < BW * BH; i++) if (st.grid[i] === 2) bn++;
          const hs = `<span class="on">🔴 ${esc(nm('h'))} ${hearts(st.p.h.lives)}</span><span>⏱ ${tl}s · 🧱 ${bn} · 💥 ${st.booms}</span><span class="on">${hearts(st.p.g.lives)} ${esc(nm('g'))} 🟡</span>`;
          if (hs !== hudStr) { hudStr = hs; hud.innerHTML = hs; }
          const m = `${nm('h')} (${Math.round(st.p.h.x)},${Math.round(st.p.h.y)}) · ${nm('g')} (${Math.round(st.p.g.x)},${Math.round(st.p.g.y)}) · 💣${st.bombs.length} · ${X.solo ? `left pad = ${nm('h')}, right pad = ${nm('g')} · ` : ''}hold to run, tap 💣 to blast · 🔥 pickups dare`;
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

  // ======================= TANK PUSH (tank) =======================
  const AW = 1.15, AH = 1.0, TR = 0.045, SHR = 0.013, SHSPD = 0.5 / 60;
  const SPAWNT = { h: [0.22, 0.86], g: [0.93, 0.14] };
  function tankBlocks(seed) {
    const rand = mulberry(N(seed, 1) ^ 0x7a4b);
    const n = 4 + Math.floor(rand() * 3), out = [];
    let guard = 0;
    while (out.length < n && guard++ < 200) {
      const w2 = 0.09 + rand() * 0.09, h2 = 0.09 + rand() * 0.09;
      const x = 0.14 + rand() * (0.72 - w2), y = 0.12 + rand() * (0.76 - h2);
      if (x < 0.36 && y + h2 > 0.58) continue;              // keep h's corner open
      if (x + w2 > 0.68 && y < 0.46) continue;              // keep g's corner open
      if (out.some(o => !(x + w2 + 0.05 < o.x || o.x + o.w + 0.05 < x || y + h2 + 0.05 < o.y || o.y + o.h + 0.05 < y))) continue;
      out.push({ x, y, w: w2, h: h2 });
    }
    return out;
  }
  const turnTo = (a, target, rate) => {
    let d = target - a;
    while (d > Math.PI) d -= 6.283; while (d < -Math.PI) d += 6.283;
    return a + clamp(d, -rate, rate);
  };
  const lerpAng = (a, b, t) => {
    let d = b - a;
    while (d > Math.PI) d -= 6.283; while (d < -Math.PI) d += 6.283;
    return a + d * t;
  };

  const tankGame = {
    name: 'Tank Push', emoji: '🚙', desc: 'Bouncing shells with real knockback — shove your rival to nothing. Best of 5 rounds.',
    rt: true,
    init(g) { g.seed = H().rnd(1e9); },
    mount(el, X) {
      const { esc, nm } = H();
      const quick = X.g.format === 'quick';
      const ROUNDS = 3;                                  // first to 3 rounds (best of 5)
      const ROUND_CAP = (quick ? 30 : 45) * 60;          // sim frames per round
      el.innerHTML = `<div class="rthud" id="tkhud"></div><div class="rtbox" id="tkbox"></div><p class="muted small" id="tkmsg"></p>`;
      const hud = el.querySelector('#tkhud'), msgEl = el.querySelector('#tkmsg');
      const { c, ctx, fit } = makeCanvas(el.querySelector('#tkbox'), AW / AH, window.innerHeight - 210);
      const seed = N(X.g.seed, 1);
      const blocks = tankBlocks(seed);
      const evQ = evQueue(X);
      const hrand = mulberry((seed ^ 0x55aa) | 0);
      const mkTank = k => ({ x: SPAWNT[k][0], y: SPAWNT[k][1], ang: k === 'h' ? -Math.PI / 2 : Math.PI / 2, ta: k === 'h' ? -Math.PI / 2 : Math.PI / 2, hp: 3, kx: 0, ky: 0, cd: 0, sh: 0, tri: 0, spd: 0, shots: 0, treads: 0 });
      let endTO = 0, sq = 0;

      const R = X.isHost ? { t: { h: mkTank('h'), g: mkTank('g') }, sh: [], pu: [], fx: [], rw: { h: 0, g: 0 }, round: 1, roundF: 0, cdF: 120, overF: 0, over: false, puF: 0, ow: 0 } : null;
      const V = X.isHost ? null : {
        t: { h: mkTank('h'), g: mkTank('g') }, tp: {}, sh: [], pu: [], fx: [], rw: { h: 0, g: 0 }, round: 1, roundF: 0, cd: 120, st: 0, overF: 0, over: false, ow: 0, sq: 0,
      };

      // ---- input: hold your half to drive; the tank steers + auto-fires toward the pointer ----
      const tgt = { h: { x: 0.5, y: 0.5, on: false }, g: { x: 0.5, y: 0.5, on: false } };
      const ptr = new Map();
      function setTgt(k, x, y, on) {
        tgt[k] = { x: clamp(x, 0, AW), y: clamp(y, 0, AH), on: !!on };
        if (!X.isHost) sendTi();
      }
      let tiQ = 0;
      function sendTi() { if (!X.isHost) X.send({ t: 'ti', x: r2(tgt[X.me].x), y: r2(tgt[X.me].y), on: tgt[X.me].on ? 1 : 0 }); }
      const pt = e => { const r = c.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * AW, ((e.clientY - r.top) / r.height) * AH]; };
      c.addEventListener('pointerdown', e => {
        e.preventDefault();
        try { c.setPointerCapture(e.pointerId); } catch (_) {}
        const k = X.solo ? (e.clientX - c.getBoundingClientRect().left < c.getBoundingClientRect().width / 2 ? 'h' : 'g') : X.me;
        ptr.set(e.pointerId, k);
        const [x, y] = pt(e);
        setTgt(k, x, y, true);
      });
      c.addEventListener('pointermove', e => {
        const k = ptr.get(e.pointerId);
        if (!k) return;
        const [x, y] = pt(e);
        if (Math.hypot(x - tgt[k].x, y - tgt[k].y) < 0.015) return; // throttle intent spam
        setTgt(k, x, y, tgt[k].on);
      });
      const clearP = e => {
        const k = ptr.get(e.pointerId); ptr.delete(e.pointerId);
        if (!k) return;
        if (![...ptr.values()].includes(k)) setTgt(k, tgt[k].x, tgt[k].y, false);
      };
      c.addEventListener('pointerup', clearP);
      c.addEventListener('pointercancel', clearP);

      // ---- host sim ----
      function fire(k) {
        const t = R.t[k];
        t.shots++;
        for (const a of (t.tri > 0 ? [t.ta - 0.22, t.ta, t.ta + 0.22] : [t.ta])) {
          R.sh.push({ x: t.x + Math.cos(a) * 0.062, y: t.y + Math.sin(a) * 0.062, vx: Math.cos(a) * SHSPD, vy: Math.sin(a) * SHSPD, b: 0, own: k, life: 200 });
        }
        R.fx.push({ x: t.x + Math.cos(t.ta) * 0.09, y: t.y + Math.sin(t.ta) * 0.09, k: 'm', fl: 10 });
      }
      function collideTank(t) {
        t.x = clamp(t.x, TR, AW - TR); t.y = clamp(t.y, TR, AH - TR);
        for (const b of blocks) {
          const nx = clamp(t.x, b.x, b.x + b.w), ny = clamp(t.y, b.y, b.y + b.h);
          const dx = t.x - nx, dy = t.y - ny, d2 = dx * dx + dy * dy;
          if (d2 > TR * TR) continue;
          if (d2 === 0) {
            const l = t.x - b.x, rr = b.x + b.w - t.x, tp = t.y - b.y, bt = b.y + b.h - t.y, m = Math.min(l, rr, tp, bt);
            if (m === l) t.x = b.x - TR; else if (m === rr) t.x = b.x + b.w + TR; else if (m === tp) t.y = b.y - TR; else t.y = b.y + b.h + TR;
          } else { const d = Math.sqrt(d2); t.x = nx + (dx / d) * TR; t.y = ny + (dy / d) * TR; }
        }
      }
      function stepTank(k) {
        const t = R.t[k], tg = tgt[k];
        if (t.spd > 0) t.spd--; if (t.tri > 0) t.tri--;
        if (tg.on) {
          const da = Math.atan2(tg.y - t.y, tg.x - t.x);
          t.ang = turnTo(t.ang, da, 0.075);
          t.ta = turnTo(t.ta, da, 0.16);
          const sp = (0.24 * (t.spd > 0 ? 1.55 : 1)) / 60;
          t.x += Math.cos(t.ang) * sp; t.y += Math.sin(t.ang) * sp;
          t.treads += sp;
        }
        t.x += t.kx; t.y += t.ky; t.kx *= 0.88; t.ky *= 0.88;
        collideTank(t);
        if (t.cd > 0) t.cd--;
        if (tg.on && t.cd <= 0) { fire(k); t.cd = 84; } // 1.4 s auto-fire cadence
      }
      function tankVsTank() {
        const a = R.t.h, b = R.t.g;
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
        if (d === 0) { b.x += TR; return; }
        if (d < 2 * TR) { const push = (2 * TR - d) / 2; a.x -= (dx / d) * push; a.y -= (dy / d) * push; b.x += (dx / d) * push; b.y += (dy / d) * push; }
      }
      function shellBlock(s) {
        for (const b of blocks) {
          const nx = clamp(s.x, b.x, b.x + b.w), ny = clamp(s.y, b.y, b.y + b.h);
          const dx = s.x - nx, dy = s.y - ny;
          if (dx * dx + dy * dy > SHR * SHR) continue;
          if (Math.abs(dx) > Math.abs(dy)) { s.vx = Math.abs(s.vx) * Math.sign(dx || 1); s.x = nx + Math.sign(dx || 1) * (SHR + 0.001); }
          else { s.vy = Math.abs(s.vy) * Math.sign(dy || 1); s.y = ny + Math.sign(dy || 1) * (SHR + 0.001); }
          return true;
        }
        return false;
      }
      function smoke(x, y) { for (let j = 0; j < 5 && parts.length < 40; j++) parts.push({ x, y, vx: (Math.random() - 0.5) * 0.004, vy: -0.002 - Math.random() * 0.003, l: 26 + Math.random() * 18, r: 3 + Math.random() * 2.5 }); }
      function hitTank(k, s) {
        const t = R.t[k], d = Math.hypot(s.vx, s.vy) || 1;
        t.kx += (s.vx / d) * 0.013; t.ky += (s.vy / d) * 0.013; // the push
        smoke(t.x, t.y);
        if (t.sh) { t.sh = 0; R.fx.push({ x: t.x, y: t.y, k: 'sh', fl: 14 }); return; }
        t.hp--;
        R.fx.push({ x: t.x, y: t.y, k: 'hit', fl: 14 });
        if (t.hp <= 0) roundEnd(other(k));
      }
      function stepShells() {
        for (let i = R.sh.length - 1; i >= 0; i--) {
          const s = R.sh[i];
          s.x += s.vx; s.y += s.vy;
          let dead = --s.life <= 0;
          if (s.x < SHR) { if (s.b) dead = true; else { s.x = SHR; s.vx = Math.abs(s.vx); s.b = 1; R.fx.push({ x: s.x, y: s.y, k: 'w', fl: 8 }); } }
          if (!dead && s.x > AW - SHR) { if (s.b) dead = true; else { s.x = AW - SHR; s.vx = -Math.abs(s.vx); s.b = 1; R.fx.push({ x: s.x, y: s.y, k: 'w', fl: 8 }); } }
          if (!dead && s.y < SHR) { if (s.b) dead = true; else { s.y = SHR; s.vy = Math.abs(s.vy); s.b = 1; R.fx.push({ x: s.x, y: s.y, k: 'w', fl: 8 }); } }
          if (!dead && s.y > AH - SHR) { if (s.b) dead = true; else { s.y = AH - SHR; s.vy = -Math.abs(s.vy); s.b = 1; R.fx.push({ x: s.x, y: s.y, k: 'w', fl: 8 }); } }
          if (!dead && shellBlock(s)) { if (s.b) dead = true; else { s.b = 1; R.fx.push({ x: s.x, y: s.y, k: 'w', fl: 8 }); } }
          if (!dead) for (const k of KK) {
            const t = R.t[k];
            if (t.hp <= 0) continue;
            if (s.own === k && s.life > 185) continue; // your own barrel is safe for a beat
            if ((s.x - t.x) ** 2 + (s.y - t.y) ** 2 < (TR + SHR) ** 2) { hitTank(k, s); dead = true; break; }
          }
          if (dead) R.sh.splice(i, 1);
        }
      }
      function stepPu() {
        R.puF++;
        if (R.puF % 480 === 240 && R.pu.length < 2) {
          const spot = puSpot();
          if (spot) R.pu.push({ x: r2(spot[0]), y: r2(spot[1]), k: ['t', 'sh', 'sp'][(hrand() * 3) | 0], life: 700 });
        }
        for (let i = R.pu.length - 1; i >= 0; i--) {
          const u = R.pu[i];
          if (--u.life <= 0) { R.pu.splice(i, 1); continue; }
          for (const k of KK) {
            const t = R.t[k];
            if (t.hp <= 0) continue;
            if (Math.hypot(t.x - u.x, t.y - u.y) < TR + 0.03) {
              if (u.k === 't') t.tri = 360; else if (u.k === 'sh') t.sh = 1; else t.spd = 420;
              evQ.push(`🎁 ${nm(k)} grabbed ${u.k === 't' ? 'triple shot' : u.k === 'sh' ? 'a shield' : 'a speed boost'}!`);
              R.pu.splice(i, 1); break;
            }
          }
        }
      }
      function puSpot() {
        for (let tries = 0; tries < 40; tries++) {
          const x = 0.08 + hrand() * (AW - 0.16), y = 0.08 + hrand() * (AH - 0.16);
          if (blocks.some(b => x > b.x - 0.05 && x < b.x + b.w + 0.05 && y > b.y - 0.05 && y < b.y + b.h + 0.05)) continue;
          if (KK.some(k => Math.hypot(R.t[k].x - x, R.t[k].y - y) < 0.14)) continue;
          if (R.pu.some(u => Math.hypot(u.x - x, u.y - y) < 0.12)) continue;
          return [x, y];
        }
        return null;
      }
      function roundEnd(w) {
        if (R.overF || R.over) return;
        R.overF = 170; R.ow = w || 0;
        if (w) {
          R.rw[w]++;
          evQ.push(`💥 ${nm(w)} wins round ${R.round}! (${R.rw.h}–${R.rw.g})`);
          evQ.push(H().trig('bust', other(w)));
          if (R.rw[w] >= ROUNDS) {
            R.over = true;
            broadcast();
            endTO = setTimeout(() => { broadcast(); X.end(w); }, 1500);
            return;
          }
        } else evQ.push('⏱ Round time! Equal HP — run it back.');
        R.round++;
        broadcast();
      }
      function resetRound() {
        R.t = { h: mkTank('h'), g: mkTank('g') }; R.sh = []; R.pu = []; R.fx = [];
        R.roundF = 0; R.overF = 0; R.ow = 0; R.cdF = 120;
        for (const k of KK) tgt[k].on = false;
        broadcast();
      }
      function hostTick() {
        if (R.over) return;
        if (R.cdF > 0) { R.cdF--; if (R.cdF % 6 === 0 || R.cdF === 0) broadcast(); return; }
        if (R.overF > 0) { if (--R.overF === 0) resetRound(); else if (R.overF % 5 === 0) broadcast(); return; }
        R.roundF++;
        if (R.roundF > ROUND_CAP) { roundEnd(0); return; }
        for (const k of KK) stepTank(k);
        tankVsTank();
        stepShells();
        stepPu();
        R.fx = R.fx.filter(q => --q.fl > 0);
        if (++sq % 5 === 0) broadcast();
      }

      // ---- networking ----
      const TFLAG = t => (t.sh ? 1 : 0) | (t.tri ? 2 : 0) | (t.spd ? 4 : 0);
      function broadcast() {
        if (!X.isHost || X.solo) return;
        const o = {
          t: 'ts', sq, st: R.over ? 3 : R.overF ? 2 : R.cdF ? 0 : 1, cd: R.cdF | 0, rw: [R.rw.h | 0, R.rw.g | 0], rn: R.round | 0,
          rf: R.roundF | 0, ow: R.ow === 'h' ? 1 : R.ow === 'g' ? 2 : 0, ov: R.over ? 1 : 0,
          tk: {}, sh: R.sh.slice(0, 12).map(s => [r2(s.x), r2(s.y), Math.round(s.vx * 1000), Math.round(s.vy * 1000), s.b | 0]),
          pu: R.pu.map(u => [r2(u.x), r2(u.y), u.k, u.life | 0]),
          fx: R.fx.slice(0, 8).map(q => [r2(q.x), r2(q.y), q.k, q.fl | 0]),
        };
        for (const k of KK) { const t = R.t[k]; o.tk[k] = [r2(t.x), r2(t.y), r2(t.ang), r2(t.ta), t.hp | 0, TFLAG(t), t.shots | 0]; }
        X.send(o);
      }
      function cleanT(d) {
        if (!d || typeof d !== 'object') return null;
        const o = {
          sq: N(d.sq, 0) | 0, st: clamp(N(d.st, 1) | 0, 0, 3), cd: clamp(N(d.cd, 0) | 0, 0, 600),
          rw: [clamp(N(d.rw && d.rw[0], 0) | 0, 0, 3), clamp(N(d.rw && d.rw[1], 0) | 0, 0, 3)],
          rn: clamp(N(d.rn, 1) | 0, 1, 99), rf: clamp(N(d.rf, 0) | 0, 0, 99999),
          ow: d.ow === 1 ? 'h' : d.ow === 2 ? 'g' : 0, ov: !!N(d.ov, 0), tk: {}, sh: [], pu: [], fx: [],
        };
        for (const k of KK) {
          const a = Array.isArray(d.tk && d.tk[k]) ? d.tk[k] : [];
          o.tk[k] = {
            x: clamp(N(a[0], SPAWNT[k][0]), 0, AW), y: clamp(N(a[1], SPAWNT[k][1]), 0, AH),
            ang: N(a[2], 0), ta: N(a[3], 0), hp: clamp(N(a[4], 3) | 0, 0, 3),
            sh: !!(N(a[5], 0) & 1), tri: !!(N(a[5], 0) & 2), spd: !!(N(a[5], 0) & 4), shots: clamp(N(a[6], 0) | 0, 0, 9999),
          };
        }
        o.sh = (Array.isArray(d.sh) ? d.sh : []).slice(0, 12).map(s => ({ x: clamp(N(s && s[0], 0), 0, AW), y: clamp(N(s && s[1], 0), 0, AH), vx: clamp(N(s && s[2], 0), -20, 20) / 1000, vy: clamp(N(s && s[3], 0), -20, 20) / 1000, b: N(s && s[4], 0) ? 1 : 0, life: 200 }));
        o.pu = (Array.isArray(d.pu) ? d.pu : []).slice(0, 4).map(u => ({ x: clamp(N(u && u[0], 0.5), 0, AW), y: clamp(N(u && u[1], 0.5), 0, AH), k: ['t', 'sh', 'sp'].includes(u && u[2]) ? u[2] : 't', life: clamp(N(u && u[3], 700) | 0, 0, 700) }));
        o.fx = (Array.isArray(d.fx) ? d.fx : []).slice(0, 8).map(q => ({ x: clamp(N(q && q[0], 0), 0, AW), y: clamp(N(q && q[1], 0), 0, AH), k: ['m', 'w', 'hit', 'sh'].includes(q && q[2]) ? q[2] : 'w', fl: clamp(N(q && q[3], 8) | 0, 0, 30) }));
        return o;
      }
      function setV(q) {
        if (q.sq < V.sq) return;
        V.sq = q.sq; V.st = q.st; V.cd = q.cd; V.rw = q.rw; V.round = q.rn; V.roundF = q.rf; V.ow = q.ow; V.over = q.ov;
        for (const k of KK) {
          if (!V.tp[k]) V.tp[k] = { x: q.tk[k].x, y: q.tk[k].y, ang: q.tk[k].ang, ta: q.tk[k].ta };
          V.tp[k].x = q.tk[k].x; V.tp[k].y = q.tk[k].y; V.tp[k].ang = q.tk[k].ang; V.tp[k].ta = q.tk[k].ta;
          Object.assign(V.t[k], { hp: q.tk[k].hp, sh: q.tk[k].sh, tri: q.tk[k].tri, spd: q.tk[k].spd, shots: q.tk[k].shots });
        }
        V.sh = q.sh; V.pu = q.pu; V.fx = q.fx;
      }
      function onPeer(d) {
        if (!d || typeof d !== 'object') return;
        if (X.isHost) {
          if (X.solo) return;
          if (d.t === 'ti') { tgt.g = { x: clamp(N(d.x, 0.5), 0, AW), y: clamp(N(d.y, 0.5), 0, AH), on: !!N(d.on, 0) }; }
          return;
        }
        if (d.t === 'ts') { const q = cleanT(d); if (q) setV(q); }
      }

      // ---- guest cosmetic ----
      let tsend = 0;
      function guestStep() {
        for (const k of KK) {
          const t = V.t[k], tp = V.tp[k] || { x: t.x, y: t.y, ang: t.ang, ta: t.ta };
          t.x += (tp.x - t.x) * 0.5; t.y += (tp.y - t.y) * 0.5;
          t.ang = lerpAng(t.ang, tp.ang, 0.5); t.ta = lerpAng(t.ta, tp.ta, 0.5);
        }
        for (const s of V.sh) { s.x += s.vx; s.y += s.vy; s.life--; }
        V.sh = V.sh.filter(s => s.life > 0);
        for (const q of V.fx) q.fl--;
        V.fx = V.fx.filter(q => q.fl > 0);
        if (++tsend % 30 === 0) sendTi();
      }

      // ---- drawing ----
      let hudStr = '', msgStr = '', drawN = 0, parts = [];
      let dirtC = null, dirtW = 0, dirtH = 0;
      function dirtTex(w, h) {
        if (dirtC && dirtW === w && dirtH === h) return dirtC;
        const o = document.createElement('canvas'); o.width = Math.max(2, Math.round(w)); o.height = Math.max(2, Math.round(h));
        const g = o.getContext('2d');
        g.fillStyle = '#ad8253'; g.fillRect(0, 0, w, h);
        const hh = i => { const v = Math.sin(i * 127.1 + seed * 0.13) * 43758.5453; return v - Math.floor(v); };
        for (let i = 0; i < 260; i++) { g.fillStyle = i % 3 ? '#9c744a' : '#bd9260'; g.fillRect(hh(i * 3) * w, hh(i * 7 + 1) * h, 2 + hh(i) * 3, 1.6 + hh(i * 5) * 2); }
        for (let i = 0; i < 14; i++) { // faint tire arcs baked into the dirt
          g.strokeStyle = 'rgba(140,105,66,.5)'; g.lineWidth = 5;
          const x = hh(i * 11) * w, y = hh(i * 13 + 2) * h;
          g.beginPath(); g.arc(x, y, 16 + hh(i) * 22, hh(i * 3) * 6.28, hh(i * 3) * 6.28 + 1.2); g.stroke();
        }
        g.strokeStyle = '#6f6f78'; g.lineWidth = 7; g.strokeRect(3.5, 3.5, w - 7, h - 7);
        g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; g.strokeRect(8, 8, w - 16, h - 16);
        dirtC = o; dirtW = w; dirtH = h;
        return o;
      }
      const SX = x => (x / AW) * c._w, SY = y => (y / AH) * c._h, S = v => (v / AW) * c._w;
      function drawTank(k) {
        const st = X.isHost ? R : V;
        const t = st.t[k];
        if (t.hp <= 0) return;
        const col = k === 'h' ? '#d94f4d' : '#e8b93c', dark = k === 'h' ? '#8e2f2e' : '#9a742a';
        const x = SX(t.x), y = SY(t.y), sc = S(1);
        ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(x, y + S(TR) * 0.7, S(TR) * 1.05, S(TR) * 0.4, 0, 0, 7); ctx.fill();
        ctx.save(); ctx.translate(x, y); ctx.rotate(t.ang); ctx.scale(sc / 34, sc / 34);
        ctx.fillStyle = '#2b2e35';
        ctx.fillRect(-16, -15, 32, 8); ctx.fillRect(-16, 7, 32, 8); // treads
        ctx.fillStyle = '#454a52';
        const off = (t.treads * 340) % 6;
        for (let i = -15; i < 16; i += 6) { ctx.fillRect(i + off - 3, -14.5, 3, 6.5); ctx.fillRect(i + off - 3, 7.5, 3, 6.5); }
        ctx.fillStyle = col; ctx.strokeStyle = dark; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-13, -9); ctx.lineTo(9, -9); ctx.lineTo(15, -4); ctx.lineTo(15, 4); ctx.lineTo(9, 9); ctx.lineTo(-13, 9); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillRect(-11, -7, 20, 3);
        ctx.restore();
        ctx.save(); ctx.translate(x, y); ctx.rotate(t.ta); ctx.scale(sc / 34, sc / 34);
        ctx.fillStyle = '#4a4f57'; ctx.fillRect(6, -2.6, 17, 5.2); // barrel
        ctx.fillStyle = dark; ctx.beginPath(); ctx.arc(0, 0, 7.5, 0, 7); ctx.fill();
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, 7); ctx.fill();
        ctx.restore();
        if (t.sh) { ctx.strokeStyle = 'rgba(62,200,255,.85)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, S(TR) * 1.7 + Math.sin(performance.now() / 130) * 2, 0, 7); ctx.stroke(); }
        for (let i = 0; i < 3; i++) { ctx.fillStyle = i < t.hp ? '#58c24a' : '#3a3f46'; ctx.fillRect(x - 11 + i * 8, y - S(TR) * 2.1, 6, 3); }
      }
      function draw() {
        const st = X.isHost ? R : V;
        const w = c._w, h = c._h, t = performance.now();
        ctx.drawImage(dirtTex(w, h), 0, 0, w, h);
        // tread marks
        for (const m of marks) {
          m.l--;
          ctx.globalAlpha = clamp(m.l / 240, 0, 1) * 0.22; ctx.fillStyle = '#5c4326';
          ctx.save(); ctx.translate(SX(m.x), SY(m.y)); ctx.rotate(m.a);
          ctx.fillRect(-S(0.022), -S(0.05), S(0.044), S(0.1)); ctx.restore();
        }
        ctx.globalAlpha = 1; marks = marks.filter(m => m.l > 0);
        // blocks
        for (const b of blocks) {
          const x = SX(b.x), y = SY(b.y), bw2 = S(b.w), bh2 = (b.h / AH) * h;
          ctx.fillStyle = '#8f959c'; ctx.fillRect(x, y, bw2, bh2);
          ctx.fillStyle = '#b7bcc2'; ctx.fillRect(x, y, bw2, Math.min(5, bh2 * 0.3));
          ctx.fillStyle = '#5f646b'; ctx.fillRect(x, y + bh2 - Math.min(5, bh2 * 0.3), bw2, Math.min(5, bh2 * 0.3));
          ctx.strokeStyle = '#4a4e55'; ctx.lineWidth = 1; ctx.strokeRect(x, y, bw2, bh2);
          ctx.strokeStyle = 'rgba(74,78,85,.5)'; ctx.beginPath(); ctx.moveTo(x + bw2 * 0.25, y + bh2 * 0.55); ctx.lineTo(x + bw2 * 0.55, y + bh2 * 0.7); ctx.stroke();
        }
        // power-ups
        for (const u of st.pu) {
          const x = SX(u.x), y = SY(u.y) + Math.sin(t / 260 + u.x * 40) * 2.5;
          const col = u.k === 't' ? '#3f6fb5' : u.k === 'sh' ? '#3ec8ff' : '#58c24a';
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, S(0.026), 0, 7); ctx.fill();
          ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(x, y, S(0.03), 0, 7); ctx.stroke();
          ctx.fillStyle = col;
          if (u.k === 't') { for (const o of [-4, 0, 4]) { ctx.beginPath(); ctx.arc(x + o, y, 1.6, 0, 7); ctx.fill(); } }
          else if (u.k === 'sh') { ctx.lineWidth = 1.6; ctx.strokeStyle = col; ctx.beginPath(); ctx.arc(x, y, 4.2, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, 1.8, 0, 7); ctx.fill(); }
          else { ctx.beginPath(); ctx.moveTo(x - 4, y - 3); ctx.lineTo(x - 1, y); ctx.lineTo(x - 4, y + 3); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(x + 1, y - 3); ctx.lineTo(x + 4, y); ctx.lineTo(x + 1, y + 3); ctx.closePath(); ctx.fill(); }
        }
        // shells
        for (const s of st.sh) {
          const x = SX(s.x), y = SY(s.y);
          const d = Math.hypot(s.vx, s.vy) || 1;
          ctx.strokeStyle = 'rgba(255,220,120,.55)'; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - (s.vx / d) * 9, y - (s.vy / d) * 9); ctx.stroke();
          ctx.fillStyle = '#33373d'; ctx.beginPath(); ctx.ellipse(x, y, S(SHR) * 1.15, S(SHR) * 0.8, Math.atan2(s.vy, s.vx), 0, 7); ctx.fill();
          ctx.fillStyle = '#787f89'; ctx.beginPath(); ctx.arc(x, y, S(SHR) * 0.4, 0, 7); ctx.fill();
        }
        // tanks
        drawTank('h'); drawTank('g');
        // fx flashes
        for (const q of st.fx) {
          const x = SX(q.x), y = SY(q.y);
          if (q.k === 'm') { ctx.fillStyle = '#ffd23f'; ctx.beginPath(); for (let j = 0; j < 6; j++) { const a = j * 1.047, r2v = 5 + q.fl; ctx.lineTo(x + Math.cos(a) * r2v, y + Math.sin(a) * r2v); ctx.lineTo(x + Math.cos(a + 0.52) * 2.4, y + Math.sin(a + 0.52) * 2.4); } ctx.closePath(); ctx.globalAlpha = clamp(q.fl / 10, 0, 1); ctx.fill(); ctx.globalAlpha = 1; }
          else if (q.k === 'w') { ctx.fillStyle = '#fff'; ctx.globalAlpha = clamp(q.fl / 8, 0, 1) * 0.8; ctx.beginPath(); ctx.arc(x, y, 3 + (8 - q.fl), 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
          else if (q.k === 'hit') { if (!X.isHost && q.fl >= 13) smoke(q.x, q.y); ctx.fillStyle = '#ff7a1a'; ctx.globalAlpha = clamp(q.fl / 14, 0, 1) * 0.85; ctx.beginPath(); ctx.arc(x, y, 6 + (14 - q.fl) * 1.4, 0, 7); ctx.fill(); ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(x, y, 3.5 + (14 - q.fl), 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
          else if (q.k === 'sh') { ctx.strokeStyle = '#3ec8ff'; ctx.lineWidth = 2.5; ctx.globalAlpha = clamp(q.fl / 14, 0, 1); ctx.beginPath(); ctx.arc(x, y, S(TR) * 2 + (14 - q.fl) * 1.6, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
        }
        // smoke
        for (const p2 of parts) {
          p2.l--; p2.x += p2.vx; p2.y += p2.vy; p2.vy -= 0.00004;
          ctx.globalAlpha = clamp(p2.l / 40, 0, 1) * 0.6; ctx.fillStyle = '#7d838c';
          ctx.beginPath(); ctx.arc(SX(p2.x), SY(p2.y), p2.r + (40 - p2.l) * 0.12, 0, 7); ctx.fill();
        }
        ctx.globalAlpha = 1; parts = parts.filter(p2 => p2.l > 0);
        // solo split + labels
        if (X.solo) {
          ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.fillRect(w / 2 - 1, 0, 2, h);
          ctx.font = 'bold 11px -apple-system,system-ui'; ctx.textAlign = 'center';
          ctx.fillStyle = '#d94f4d'; ctx.fillText(nm('h') + ' · hold left', w * 0.25, h - 10);
          ctx.fillStyle = '#e8b93c'; ctx.fillText(nm('g') + ' · hold right', w * 0.75, h - 10);
        }
        // countdown / round banner
        if (st.cd > 0 && !st.over) {
          ctx.fillStyle = 'rgba(0,0,0,.38)'; ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#fff'; ctx.font = 'bold 44px -apple-system'; ctx.textAlign = 'center';
          ctx.fillText(Math.ceil(st.cd / 60), w / 2, h / 2 - 6);
          ctx.font = '15px -apple-system'; ctx.fillText(`Round ${st.round} — hold to drive & auto-fire`, w / 2, h / 2 + 24);
        }
        if ((X.isHost ? R.overF : (V.st === 2)) && st.ow) {
          ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#fff'; ctx.font = 'bold 22px -apple-system'; ctx.textAlign = 'center';
          ctx.fillText(`${nm(st.ow)} takes the round!`, w / 2, h / 2);
        }
        // HUD + msg
        if (!(drawN++ % 6)) {
          const hs = `<span class="on">🔴 ${esc(nm('h'))} R${st.rw.h} · ♥${st.t.h.hp}</span><span>round ${st.round} · ⏱ ${Math.max(0, Math.ceil((ROUND_CAP - st.roundF) / 60))}s</span><span class="on">♥${st.t.g.hp} · R${st.rw.g} ${esc(nm('g'))} 🟡</span>`;
          if (hs !== hudStr) { hudStr = hs; hud.innerHTML = hs; }
          const m = `${nm('h')} (${st.t.h.x.toFixed(2)},${st.t.h.y.toFixed(2)}) · 🔫${st.t.h.shots} | ${nm('g')} (${st.t.g.x.toFixed(2)},${st.t.g.y.toFixed(2)}) · 🔫${st.t.g.shots}${X.solo ? ` · left half = ${nm('h')}, right half = ${nm('g')}` : ''} · hold to drive & auto-fire`;
          if (m !== msgStr) { msgStr = m; msgEl.textContent = m; }
        }
      }
      // tread marks from movement (host live, guest from lerped pos)
      let marks = [], lastPos = { h: [0, 0], g: [0, 0] };
      function treadStep() {
        const st = X.isHost ? R : V;
        for (const k of KK) {
          const t = st.t[k];
          if (Math.hypot(t.x - lastPos[k][0], t.y - lastPos[k][1]) > 0.016 && t.hp > 0) {
            marks.push({ x: t.x, y: t.y, a: t.ang, l: 240 });
            if (marks.length > 80) marks.splice(0, marks.length - 80);
            lastPos[k] = [t.x, t.y];
          }
        }
      }
      const stop = X.isHost
        ? clockSim(X, 0, hostTick, () => { treadStep(); draw(); })
        : cosLoop(X, () => { treadStep(); guestStep(); }, draw);
      if (X.isHost) broadcast();
      const onR = () => { dirtC = null; fit(); }; window.addEventListener('resize', onR);
      return {
        onPeer,
        destroy() {
          stop(); evQ.stop(); clearTimeout(endTO); window.removeEventListener('resize', onR);
        },
      };
    },
    mark: () => '🚙',
  };

  window.HM_GAMES7 = { bomb: bombGame, tank: tankGame };
})();
