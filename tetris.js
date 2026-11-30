// Hot Moves wave: Stack Rumble (`tet`) — a Tetris-99-style versus stacker on the race model.
// Both phones simulate their OWN well from the SAME seeded 7-bag piece sequence (deterministic
// mulberry from g.seed). Clears send gray junk rows to the partner well: single 0, double 1,
// triple 2, tetris 4 — pushed in after a 0.5s warning flash. Partners appear as a compact ghost
// thumbnail (stack + gray rows only, packed every ~4 frames). Topping out = bust + board reset,
// 3 lives each. Last one standing, or the higher (lines x 100 + junk sent) at the time cap, wins.
// Tetris clear fires a moment() twist for the partner; a top-out fires a bust() dare.
// Solo: split screen — top half plays 🟡, bottom half plays 🔴.
// Art: the authentic Tetris look — dark well, I cyan / O yellow / T purple / S green / Z red /
// J blue / L orange bricks with bevel highlights, faint grid, ghost piece, gray junk bricks,
// hard-drop streak flash and a NEXT preview box.
(function () {
  const H = () => window.HM;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const num = (v, d) => (v !== null && v !== '' && Number.isFinite(+v) ? +v : d);
  const mulberry = seed => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  const COLS = 10, ROWS = 20, LIVES = 3, WARNF = 30; // 0.5s junk warning at 60fps
  const TYPES = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];
  const TYPV = { I: 1, O: 2, T: 3, S: 4, Z: 5, J: 6, L: 7 };
  // 1..7 = the seven authentic piece colours, 8 = gray junk brick
  const PAL = [null, '#00d9e0', '#f5c518', '#a13ee6', '#43c34b', '#e8443a', '#2f5fe0', '#ef8b23', '#9aa1ab'];
  // SRS-ish shapes, rotations listed clockwise. Cells are [x, y] in a 4x4 box, y grows downward.
  const SHAPES = {
    I: [[[0, 1], [1, 1], [2, 1], [3, 1]], [[2, 0], [2, 1], [2, 2], [2, 3]], [[0, 2], [1, 2], [2, 2], [3, 2]], [[1, 0], [1, 1], [1, 2], [1, 3]]],
    O: [[[1, 0], [2, 0], [1, 1], [2, 1]], [[1, 0], [2, 0], [1, 1], [2, 1]], [[1, 0], [2, 0], [1, 1], [2, 1]], [[1, 0], [2, 0], [1, 1], [2, 1]]],
    T: [[[1, 0], [0, 1], [1, 1], [2, 1]], [[1, 0], [1, 1], [2, 1], [1, 2]], [[0, 1], [1, 1], [2, 1], [1, 2]], [[1, 0], [0, 1], [1, 1], [1, 2]]],
    S: [[[1, 0], [2, 0], [0, 1], [1, 1]], [[1, 0], [1, 1], [2, 1], [2, 2]], [[1, 1], [2, 1], [0, 2], [1, 2]], [[0, 0], [0, 1], [1, 1], [1, 2]]],
    Z: [[[0, 0], [1, 0], [1, 1], [2, 1]], [[2, 0], [1, 1], [2, 1], [1, 2]], [[0, 1], [1, 1], [1, 2], [2, 2]], [[1, 0], [0, 1], [1, 1], [0, 2]]],
    J: [[[0, 0], [0, 1], [1, 1], [2, 1]], [[1, 0], [2, 0], [1, 1], [1, 2]], [[0, 1], [1, 1], [2, 1], [2, 2]], [[1, 0], [1, 1], [0, 2], [1, 2]]],
    L: [[[2, 0], [0, 1], [1, 1], [2, 1]], [[1, 0], [1, 1], [1, 2], [2, 2]], [[0, 1], [1, 1], [2, 1], [0, 2]], [[0, 0], [1, 0], [1, 1], [1, 2]]],
  };
  const KICKS = [[0, 0], [-1, 0], [1, 0], [0, -1], [-2, 0], [2, 0]]; // simple playable wall kicks
  const JUNK_SEND = [0, 0, 1, 2, 4];   // lines cleared -> junk rows sent
  const CLEAR_PTS = [0, 100, 300, 500, 800];
  const DUR = f => f === 'quick' ? 40 : f === 'challenge' ? 80 : 60;

  const stackRumble = {
    name: 'Stack Rumble', emoji: '🧱', desc: 'Versus Tetris: clear lines to bury them in junk. Three tops and you are out.', rt: true,
    init(g) { g.seed = H().rnd(1e9); },
    mount(el, X) {
      const { esc, nm, other, trig, moment } = H();
      const dur = DUR(X.g.format);
      el.innerHTML = `<div class="rthud" id="thud"></div><div class="rtbox" id="tbox"></div><p class="muted small">${X.solo
        ? `Split screen — top half is ${esc(nm('g'))} 🟡, bottom half is ${esc(nm('h'))} 🔴.`
        : 'Your well against theirs.'} Tap = rotate · drag ←/→ = move · drag ↓ = soft drop · flick ↑ = hard drop. Double sends 1 junk row, triple 2, a Tetris 4${window.HM_FAMILY ? '' : ' — 🔥 dares fly both ways'}.</p>`;
      const hud = el.querySelector('#thud'), box = el.querySelector('#tbox');

      // ---- canvas (same sizing approach as the other race-model games) ----
      const c = document.createElement('canvas'); c.className = 'rtc'; c.style.touchAction = 'none'; box.appendChild(c);
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      const aspect = X.solo ? 1.55 : 1.15;
      let W = Math.min(el.clientWidth || 340, 480), Hh = W * aspect;
      const lim = Math.max(180, window.innerHeight - 230);
      if (Hh > lim) { Hh = lim; W = Hh / aspect; }
      c.style.width = W + 'px'; c.style.height = Hh + 'px';
      c.width = W * dpr; c.height = Hh * dpr;
      const ctx = c.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // ---- players: own well per phone; the shared bag comes from the SAME seed on both phones ----
      const pull = w => { if (!w.bag.length) { w.bag = TYPES.slice(); for (let i = 6; i > 0; i--) { const j = Math.floor(w.rand() * (i + 1)); [w.bag[i], w.bag[j]] = [w.bag[j], w.bag[i]]; } } return w.bag.pop(); };
      const mkWell = () => ({
        grid: Array.from({ length: ROWS }, () => Array(COLS).fill(0)),
        bag: [], rand: mulberry(X.g.seed),
        cur: null, next: null, gT: 0, grav: 34,
        lines: 0, sent: 0, junkIn: 0, score: 0, lives: LIVES, dead: false, locked: 0,
        queue: [], warn: 0, freeze: 0,
        fx: { blip: 0, drop: null, note: null },
        gh: null, // partner ghost (duo): { lines, sent, lives, rows(bottom-up) }
      });
      const P = { h: mkWell(), g: mkWell() };
      for (const k of ['h', 'g']) P[k].next = pull(P[k]); // both wells draw the same seeded 7-bag
      const mine = X.solo ? ['h', 'g'] : [X.me];
      const vps = X.solo
        ? { g: { x: 0, y: 0, w: W, h: Hh / 2 }, h: { x: 0, y: Hh / 2, w: W, h: Hh / 2 } }
        : { [X.me]: { x: 0, y: 0, w: W, h: Hh } };
      // local (non-shared) randomness for junk holes etc. — never touches the bag stream
      const locRand = mulberry((X.g.seed ^ 0x9E3779B9) >>> 0);

      const fits = (w, t, r, x, y) => {
        for (const [ox, oy] of SHAPES[t][r]) {
          const cx = x + ox, cy = y + oy;
          if (cx < 0 || cx >= COLS || cy >= ROWS) return false;
          if (cy >= 0 && w.grid[cy][cx]) return false;
        }
        return true;
      };
      const ghostY = w => { const cu = w.cur; let y = cu.y; while (fits(w, cu.t, cu.r, cu.x, y + 1)) y++; return y; };

      // ---- race control (same skeleton as games3/rtgames) ----
      let frame = 0, cd = 180, over = false, startAt = 0, pz = 0, sentDone = false, deathSent = false, endInfo = null;
      const now = () => Date.now(), elapsed = () => (startAt ? (pz || now()) - startAt : 0);
      const tickPause = () => { if (X.paused()) { if (!pz) pz = now(); } else if (pz) { if (startAt) startAt += now() - pz; pz = 0; } };
      const align = e => { cd = 0; const s = now() - e; if (!startAt || Math.abs(s - startAt) > 300) startAt = s; };
      const specScore = w => w.lines * 100 + w.sent;
      function end() {
        if (over || !(X.isHost || X.solo)) return;
        over = true;
        const a = specScore(P.h), b = specScore(P.g);
        const w = P.h.dead && !P.g.dead ? 'g' : P.g.dead && !P.h.dead ? 'h' : P.h.dead && P.g.dead ? 'draw' : a === b ? 'draw' : a > b ? 'h' : 'g';
        endInfo = { w };
        X.send({ t: 'tend' });
        X.event(`🏁 Stack Rumble: ${nm('h')} ${a} vs ${nm('g')} ${b} — ${w === 'draw' ? 'dead even!' : nm(w) + ' takes it!'} (lines×100 + junk sent)`);
        setTimeout(() => X.end(w), 600);
      }
      function checkEnd() {
        if (over || !startAt || elapsed() < dur * 1000) return;
        if (X.isHost || X.solo) end();
        else if (!sentDone) { sentDone = true; X.send({ t: 'ts', k: X.me, s: packWell(P[X.me]) }); X.send({ t: 'tdone' }); }
      }

      // ---- junk ----
      function sendJunk(k, n) {
        const hole = Math.floor(locRand() * COLS) % COLS;
        if (X.solo) { const q = P[other(k)]; q.queue.push({ n, h: hole }); if (q.warn <= 0) q.warn = WARNF; }
        else X.send({ t: 'jk', n, h: hole });
      }
      function applyJunk(w, k) {
        const it = w.queue.shift(); if (!it) return;
        let overflow = false;
        const cut = w.grid.splice(0, it.n);
        for (const row of cut) if (row.some(x => x)) overflow = true;
        for (let i = 0; i < it.n; i++) { const row = Array(COLS).fill(8); row[it.h] = 0; w.grid.push(row); }
        w.junkIn += it.n;
        if (overflow) return bust(w, k);
        if (w.cur) { // lift a falling piece clear of the risen stack
          let n = 0;
          while (!fits(w, w.cur.t, w.cur.r, w.cur.x, w.cur.y) && n < 4) { w.cur.y--; n++; }
          if (!fits(w, w.cur.t, w.cur.r, w.cur.x, w.cur.y)) bust(w, k);
        }
      }
      function bust(w, k) {
        w.lives--;
        X.event(`💀 ${nm(k)} topped out! ${trig('bust', k)} ${w.lives > 0 ? 'Board reset — ' + w.lives + (w.lives === 1 ? ' life' : ' lives') + ' left.' : 'No lives left!'}`);
        w.grid = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
        w.queue = []; w.warn = 0; w.cur = null; w.freeze = 80;
        if (w.lives <= 0) { w.lives = 0; w.dead = true; }
      }
      function spawn(w, k) {
        const t = w.next; w.next = pull(w);
        w.cur = { t, r: 0, x: 3, y: 0 }; w.gT = w.grav;
        if (!fits(w, t, 0, 3, 0)) bust(w, k);
      }
      function lock(w, k) {
        const cu = w.cur; w.cur = null;
        let above = false;
        for (const [ox, oy] of SHAPES[cu.t][cu.r]) {
          const cx = cu.x + ox, cy = cu.y + oy;
          if (cy < 0) { above = true; continue; }
          w.grid[cy][cx] = TYPV[cu.t]; w.locked++;
        }
        if (above) return bust(w, k);
        const full = [];
        for (let r = ROWS - 1; r >= 0; r--) if (w.grid[r].every(x => x)) full.push(r);
        if (full.length) {
          const fullSet = new Set(full);
          w.grid = w.grid.filter((row, i) => !fullSet.has(i));
          while (w.grid.length < ROWS) w.grid.unshift(Array(COLS).fill(0));
          const n = full.length;
          w.lines += n; w.score += CLEAR_PTS[n];
          w.fx.blip = 9;
          const j = JUNK_SEND[n];
          if (j) { w.sent += j; sendJunk(k, j); w.fx.note = { txt: n === 4 ? 'TETRIS! +4↑' : `+${n === 2 ? '1' : '2'} junk ↑`, t: 60 }; }
          else w.fx.note = { txt: 'LINE +100', t: 45 };
          if (n === 4) X.event(`🧱 TETRIS by ${nm(k)}! ${moment(other(k), 10)}`);
        }
      }
      function stepWell(k, w) {
        if (w.dead) return;
        if (w.freeze > 0) { w.freeze--; return; }
        if (w.warn > 0) { w.warn--; if (w.warn === 0) { applyJunk(w, k); return; } }
        if (!w.cur) { spawn(w, k); return; }
        if (--w.gT <= 0) {
          w.gT = w.grav;
          if (fits(w, w.cur.t, w.cur.r, w.cur.x, w.cur.y + 1)) w.cur.y++;
          else lock(w, k);
        }
      }

      // ---- controls: tap = rotate, drag ←/→ = move, drag ↓ = soft drop, flick ↑ = hard drop ----
      const GEO = { h: { cs: 16 }, g: { cs: 16 } };
      const ptr = new Map();
      const vpAt = y => (X.solo ? (y < Hh / 2 ? 'g' : 'h') : X.me);
      const canPlay = k => !over && cd <= 0 && !X.paused() && !P[k].dead && !P[k].freeze && P[k].cur;
      function rotate(k) {
        const w = P[k]; if (!canPlay(k)) return;
        const nr = (w.cur.r + 1) % 4;
        for (const [kx, ky] of KICKS) if (fits(w, w.cur.t, nr, w.cur.x + kx, w.cur.y + ky)) { w.cur.r = nr; w.cur.x += kx; w.cur.y += ky; return; }
      }
      function move(k, d) { const w = P[k]; if (canPlay(k) && fits(w, w.cur.t, w.cur.r, w.cur.x + d, w.cur.y)) w.cur.x += d; }
      function softStep(k) {
        const w = P[k]; if (!canPlay(k)) return;
        if (fits(w, w.cur.t, w.cur.r, w.cur.x, w.cur.y + 1)) { w.cur.y++; w.score++; }
        else lock(w, k);
      }
      function hardDrop(k) {
        const w = P[k]; if (!canPlay(k)) return;
        const cu = w.cur, y0 = cu.y;
        let n = 0;
        while (fits(w, cu.t, cu.r, cu.x, cu.y + 1)) { cu.y++; n++; }
        w.score += 2 * n;
        w.fx.drop = { cols: SHAPES[cu.t][cu.r].map(([ox]) => cu.x + ox), y0, y1: cu.y, t: 9 };
        lock(w, k);
      }
      c.addEventListener('pointerdown', e => {
        e.preventDefault();
        const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
        try { c.setPointerCapture(e.pointerId); } catch (err) {}
        ptr.set(e.pointerId, { k: vpAt(y), x0: x, y0: y, x, y, t0: performance.now(), accX: 0, accY: 0, moved: false, dropped: 0 });
      });
      c.addEventListener('pointermove', e => {
        const s = ptr.get(e.pointerId); if (!s) return;
        e.preventDefault();
        const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
        const cs = (GEO[s.k] && GEO[s.k].cs) || 16;
        s.accX += x - s.x; s.accY += y - s.y; s.x = x; s.y = y;
        while (s.accX >= cs) { move(s.k, 1); s.accX -= cs; s.moved = true; }
        while (s.accX <= -cs) { move(s.k, -1); s.accX += cs; s.moved = true; }
        while (s.accY >= cs * 0.9) { softStep(s.k); s.accY -= cs * 0.9; s.dropped++; s.moved = true; }
      });
      const up = e => {
        const s = ptr.get(e.pointerId); if (!s) return;
        ptr.delete(e.pointerId);
        const r = c.getBoundingClientRect(), dxT = (e.clientX - r.left) - s.x0, dyT = (e.clientY - r.top) - s.y0;
        const dt = performance.now() - s.t0, cs = (GEO[s.k] && GEO[s.k].cs) || 16;
        if (cd > 0 || over || X.paused()) return;
        if (!s.moved && dt < 350 && Math.abs(dxT) < 12 && Math.abs(dyT) < 12) rotate(s.k);
        else if (dyT < -cs * 1.2 && Math.abs(dyT) > Math.abs(dxT)) hardDrop(s.k);
        else if (dyT > cs * 1.2 && Math.abs(dyT) > Math.abs(dxT)) {
          const extra = clamp(Math.round(dyT / cs) - s.dropped, 1, 8);
          for (let i = 0; i < extra; i++) softStep(s.k);
        }
      };
      c.addEventListener('pointerup', up);
      c.addEventListener('pointercancel', e => { const s = ptr.get(e.pointerId); if (s) ptr.delete(e.pointerId); });

      // ---- networking: compact ghost pack + junk ----
      function packWell(w) {
        let top = ROWS, any = false;
        for (let r = 0; r < ROWS; r++) if (w.grid[r].some(x => x)) { top = r; any = true; break; }
        let s = '';
        if (any) for (let r = ROWS - 1; r >= top; r--) s += w.grid[r].join('');
        return [w.lines, w.sent, w.lives, s];
      }
      function onPeer(d) {
        if (!d) return;
        if (d.t === 'jk' && !over) {
          const w = P[X.me];
          const n = clamp((+d.n | 0) || 0, 1, 4), h = clamp((+d.h | 0) || 0, 0, COLS - 1);
          w.queue.push({ n, h }); if (w.warn <= 0) w.warn = WARNF;
        }
        if (d.t === 'ts' && (d.k === 'h' || d.k === 'g') && d.k !== X.me && Array.isArray(d.s)) {
          const gh = { lines: clamp(num(d.s[0], 0), 0, 999999) | 0, sent: clamp(num(d.s[1], 0), 0, 999999) | 0, lives: clamp(num(d.s[2], LIVES), 0, LIVES) | 0, rows: [] };
          const str = String(d.s[3] == null ? '' : d.s[3]).replace(/[^0-8]/g, '').slice(0, COLS * ROWS);
          for (let i = 0; i + COLS <= str.length; i += COLS) gh.rows.push(str.slice(i, i + COLS).split('').map(x => +x));
          P[d.k].gh = gh;
          if ((X.isHost || X.solo) && !over && gh.lives <= 0) end(); // partner lost all lives
        }
        if (d.t === 'ts' && !X.isHost && d.e != null && Number.isFinite(+d.e)) align(+d.e);
        if (d.t === 'tcd' && !X.isHost) { cd = clamp(+d.cd | 0, 0, 240); if (cd === 0) align(+d.e || 0); }
        if (d.t === 'tdone' && (X.isHost || X.solo) && startAt && elapsed() > (dur - 3) * 1000) end();
        if (d.t === 'tout' && (X.isHost || X.solo) && !over) {
          const k = d.k === 'h' || d.k === 'g' ? d.k : other(X.me);
          P[k].dead = true; P[k].lives = 0; end();
        }
        if (d.t === 'tend') over = true;
      }

      // ---- simulation ----
      function update() {
        tickPause(); if (over || X.paused()) return;
        if (cd > 0) {
          cd--; if (cd <= 0 && !startAt) startAt = now();
          if (X.isHost && !X.solo && cd % 30 === 0) X.send({ t: 'tcd', cd, e: elapsed() });
          return;
        }
        if (!startAt) startAt = now();
        checkEnd(); if (over || sentDone) return;
        frame++;
        const grav = Math.max(14, 34 - Math.floor(elapsed() / 1000));
        for (const k of mine) { const w = P[k]; w.grav = grav; stepWell(k, w); }
        if (!X.solo && frame % 4 === 0 && !P[X.me].dead) {
          const m = { t: 'ts', k: X.me, s: packWell(P[X.me]) };
          if (X.isHost) m.e = elapsed();
          X.send(m);
        }
        if (!over && (X.isHost || X.solo)) { for (const k of ['h', 'g']) if (P[k].dead) { end(); break; } }
        else if (!over && !deathSent && P[X.me].dead) { deathSent = true; X.send({ t: 'tout', k: X.me }); }
      }

      // ---- drawing ----
      function layout(k) {
        const v = vps[k];
        const panel = clamp(v.w * 0.32, 58, 104);
        const cs = Math.min((v.w - panel - 26) / COLS, (v.h - 14) / ROWS);
        const wellW = cs * COLS, wellH = cs * ROWS;
        const wx = Math.max(6, (v.w - wellW - panel - 10) / 2);
        return { cs, wx, wy: (v.h - wellH) / 2, w: wellW, h: wellH, px: wx + wellW + 12, pw: panel - 12, vw: v.w, vh: v.h };
      }
      function cell(x, y, s, v) {
        ctx.fillStyle = PAL[v]; ctx.fillRect(x, y, s, s);
        ctx.fillStyle = 'rgba(255,255,255,.30)'; ctx.fillRect(x, y, s, Math.max(1, s * 0.16));
        ctx.fillStyle = 'rgba(0,0,0,.32)'; ctx.fillRect(x, y + s - Math.max(1, s * 0.14), s, Math.max(1, s * 0.14));
        if (v === 8) { ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fillRect(x + s * 0.42, y + s * 0.42, Math.max(1, s * 0.16), Math.max(1, s * 0.16)); }
      }
      function drawPieceCells(cu, py, ghost) {
        const g = GEO[curK];
        for (const [ox, oy] of SHAPES[cu.t][cu.r]) {
          const cx = cu.x + ox, cy = py + oy;
          if (cy < 0) continue;
          const px = g.wx + cx * g.cs, pyx = g.wy + cy * g.cs;
          if (ghost) { ctx.globalAlpha = 0.35; ctx.strokeStyle = PAL[TYPV[cu.t]]; ctx.lineWidth = 1.5; ctx.strokeRect(px + 2, pyx + 2, g.cs - 5, g.cs - 5); ctx.globalAlpha = 1; }
          else cell(px, pyx, g.cs - 1, TYPV[cu.t]);
        }
      }
      let curK = 'h';
      const liveRows = q => {
        let top = ROWS;
        for (let r = 0; r < ROWS; r++) if (q.grid[r].some(x => x)) { top = r; break; }
        const out = []; for (let r = ROWS - 1; r >= top; r--) out.push(q.grid[r]);
        return out;
      };
      function peerInfo(k) {
        const q = P[other(k)];
        if (X.solo) return { rows: liveRows(q), lines: q.lines, sent: q.sent, lives: q.lives, dead: q.dead };
        return q.gh ? { rows: q.gh.rows, lines: q.gh.lines, sent: q.gh.sent, lives: q.gh.lives, dead: q.gh.lives <= 0 }
          : { rows: [], lines: 0, sent: 0, lives: LIVES, dead: false };
      }
      function veil(x, y, w2, h2, a) { ctx.fillStyle = `rgba(0,0,0,${a})`; ctx.fillRect(x, y, w2, h2); }
      function drawWell(k) {
        const v = vps[k], p = P[k], g = GEO[k];
        curK = k;
        ctx.save(); ctx.beginPath(); ctx.rect(v.x, v.y, v.w, v.h); ctx.clip(); ctx.translate(v.x, v.y);
        // backdrop + framed dark well
        ctx.fillStyle = '#0a0a12'; ctx.fillRect(0, 0, v.w, v.h);
        ctx.fillStyle = '#14141f'; ctx.fillRect(g.wx - 5, g.wy - 5, g.w + 10, g.h + 10);
        ctx.strokeStyle = '#565668'; ctx.lineWidth = 2; ctx.strokeRect(g.wx - 5, g.wy - 5, g.w + 10, g.h + 10);
        ctx.fillStyle = '#0d0d17'; ctx.fillRect(g.wx, g.wy, g.w, g.h);
        // faint grid guideline
        ctx.strokeStyle = 'rgba(255,255,255,.05)'; ctx.lineWidth = 1; ctx.beginPath();
        for (let cc = 1; cc < COLS; cc++) { const x = g.wx + cc * g.cs + .5; ctx.moveTo(x, g.wy); ctx.lineTo(x, g.wy + g.h); }
        for (let rr = 1; rr < ROWS; rr++) { const y = g.wy + rr * g.cs + .5; ctx.moveTo(g.wx, y); ctx.lineTo(g.wx + g.w, y); }
        ctx.stroke();
        // stack
        for (let rr = 0; rr < ROWS; rr++) for (let cc = 0; cc < COLS; cc++) { const val = p.grid[rr][cc]; if (val) cell(g.wx + cc * g.cs, g.wy + rr * g.cs, g.cs - 1, val); }
        // incoming junk preview: pulsing gray rows with the hole, plus a warning bar
        if (p.queue.length && !p.dead) {
          const pulse = 0.30 + 0.22 * Math.abs(Math.sin(frame * 0.25));
          let acc = 0;
          for (const it of p.queue) {
            for (let i = 0; i < it.n && acc + i < ROWS; i++) {
              const ry = ROWS - 1 - acc - i;
              ctx.globalAlpha = pulse; ctx.fillStyle = PAL[8];
              for (let cc = 0; cc < COLS; cc++) if (cc !== it.h) ctx.fillRect(g.wx + cc * g.cs + 1, g.wy + ry * g.cs + 1, g.cs - 3, g.cs - 3);
              ctx.globalAlpha = 1;
            }
            acc += it.n;
          }
          ctx.fillStyle = `rgba(255,59,48,${(0.5 + 0.5 * Math.abs(Math.sin(frame * 0.25))).toFixed(3)})`;
          ctx.fillRect(g.wx, g.wy + g.h - 3, g.w, 3);
        }
        // ghost piece + falling piece
        if (p.cur && !p.dead && p.freeze <= 0) { drawPieceCells(p.cur, ghostY(p), true); drawPieceCells(p.cur, p.cur.y, false); }
        // hard-drop streak flash
        if (p.fx.drop && p.fx.drop.t > 0) {
          const d = p.fx.drop; d.t--;
          ctx.globalAlpha = d.t * 0.06;
          for (const col of d.cols) { if (col < 0 || col >= COLS) continue; ctx.fillStyle = '#ffffff'; ctx.fillRect(g.wx + col * g.cs, g.wy + d.y0 * g.cs, g.cs - 1, (d.y1 - d.y0 + 1) * g.cs); }
          ctx.globalAlpha = 1;
          if (d.t <= 0) p.fx.drop = null;
        }
        // clear blip + note
        if (p.fx.blip > 0) { p.fx.blip--; ctx.fillStyle = `rgba(255,255,255,${(p.fx.blip * 0.02).toFixed(3)})`; ctx.fillRect(g.wx, g.wy, g.w, g.h); }
        if (p.fx.note && p.fx.note.t > 0) {
          p.fx.note.t--;
          ctx.globalAlpha = Math.min(1, p.fx.note.t / 20);
          ctx.font = `bold ${Math.max(11, g.cs * 0.9)}px -apple-system`; ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
          ctx.fillText(p.fx.note.txt, g.wx + g.w / 2, g.wy + g.h * 0.3 - (60 - p.fx.note.t) * 0.5);
          ctx.globalAlpha = 1;
          if (p.fx.note.t <= 0) p.fx.note = null;
        }
        // side panel: NEXT preview + partner thumbnail
        const ncs = Math.max(4, g.pw / 5);
        ctx.fillStyle = '#14141f'; ctx.fillRect(g.px, g.wy, g.pw, g.pw + 6);
        ctx.strokeStyle = '#3c3c4e'; ctx.lineWidth = 1; ctx.strokeRect(g.px + .5, g.wy + .5, g.pw - 1, g.pw + 5);
        ctx.fillStyle = '#8e8ea0'; ctx.font = 'bold 10px -apple-system'; ctx.textAlign = 'center';
        ctx.fillText('NEXT', g.px + g.pw / 2, g.wy + 12);
        if (p.next) {
          const nc = SHAPES[p.next][0];
          let minx = 9, miny = 9, maxx = 0, maxy = 0;
          for (const [ox, oy] of nc) { minx = Math.min(minx, ox); miny = Math.min(miny, oy); maxx = Math.max(maxx, ox); maxy = Math.max(maxy, oy); }
          const bw = (maxx - minx + 1) * ncs, bh = (maxy - miny + 1) * ncs;
          const bx = g.px + (g.pw - bw) / 2, by = g.wy + (g.pw + 6 - bh) / 2 + 4;
          for (const [ox, oy] of nc) cell(bx + (ox - minx) * ncs, by + (oy - miny) * ncs, ncs - 1, TYPV[p.next]);
        }
        const pe = peerInfo(k);
        const ty = g.wy + g.pw + 18;
        const tcs = Math.min(g.pw / COLS, (v.h - ty - 46) / ROWS);
        if (tcs >= 2) {
          const tw = tcs * COLS, th = tcs * ROWS;
          ctx.fillStyle = '#101019'; ctx.fillRect(g.px, ty, tw, th);
          ctx.strokeStyle = '#3c3c4e'; ctx.strokeRect(g.px + .5, ty + .5, tw - 1, th - 1);
          for (let i = 0; i < pe.rows.length && i < ROWS; i++) for (let cc = 0; cc < COLS; cc++) {
            const val = pe.rows[i][cc]; if (!val) continue;
            ctx.fillStyle = val === 8 ? '#8a8f98' : 'rgba(190,200,220,.75)';
            ctx.fillRect(g.px + cc * tcs, ty + th - (i + 1) * tcs, Math.max(1, tcs - 1), Math.max(1, tcs - 1));
          }
        }
        ctx.textAlign = 'left'; ctx.font = 'bold 11px -apple-system';
        ctx.fillStyle = X.solo ? (other(k) === 'h' ? '#ff5b6e' : '#ffd23f') : '#c8c8d4';
        ctx.fillText(nm(other(k)) + (pe.dead ? ' 💀' : ''), g.px, ty + (tcs >= 2 ? tcs * ROWS + 14 : 4));
        ctx.fillStyle = '#9a9aac'; ctx.font = '10px -apple-system';
        ctx.fillText(`${'❤'.repeat(Math.max(0, pe.lives)) || '—'}  ${pe.lines}L · ${pe.sent}↑`, g.px, ty + (tcs >= 2 ? tcs * ROWS + 27 : 17));
        // own status under the well
        ctx.fillStyle = '#9a9aac'; ctx.font = 'bold 10px -apple-system'; ctx.textAlign = 'left';
        ctx.fillText(`${p.lines}L · ${p.sent}↑ sent · ${'❤'.repeat(Math.max(0, p.lives)) || '💀'}`, g.wx, g.wy + g.h + 16);
        // bust freeze / dead veils
        if (p.dead) { veil(0, 0, v.w, v.h, 0.55); ctx.fillStyle = '#fff'; ctx.font = 'bold 22px -apple-system'; ctx.textAlign = 'center'; ctx.fillText('OUT 💀', v.w / 2, v.h / 2); }
        else if (p.freeze > 0) { veil(g.wx, g.wy, g.w, g.h, 0.45); ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 18px -apple-system'; ctx.textAlign = 'center'; ctx.fillText('💥 RESET', g.wx + g.w / 2, g.wy + g.h / 2); }
        if (X.solo) { ctx.fillStyle = k === 'h' ? '#ff5b6e' : '#ffd23f'; ctx.font = 'bold 13px -apple-system'; ctx.textAlign = 'left'; ctx.fillText(nm(k), 8, 18); }
        ctx.restore();
      }
      let hudStr = '';
      function draw() {
        ctx.clearRect(0, 0, W, Hh);
        for (const k of Object.keys(vps)) { GEO[k] = layout(k); drawWell(k); }
        if (X.solo) { ctx.fillStyle = '#000'; ctx.fillRect(0, Hh / 2 - 1, W, 2); }
        if (cd > 0) {
          veil(0, 0, W, Hh, 0.45);
          ctx.fillStyle = '#fff'; ctx.font = 'bold 48px -apple-system'; ctx.textAlign = 'center';
          ctx.fillText(String(Math.ceil(cd / 60)), W / 2, Hh / 2 + 16);
        }
        if (over && endInfo) {
          veil(0, 0, W, Hh, 0.5);
          ctx.fillStyle = '#fff'; ctx.font = 'bold 24px -apple-system'; ctx.textAlign = 'center';
          ctx.fillText(endInfo.w === 'draw' ? 'Dead even!' : `${nm(endInfo.w)} wins!`, W / 2, Hh / 2 - 4);
          ctx.font = '14px -apple-system'; ctx.fillStyle = '#c8c8d4';
          ctx.fillText(`Stack Rumble · ${nm('h')} ${specScore(P.h)} vs ${nm('g')} ${specScore(P.g)}`, W / 2, Hh / 2 + 22);
        }
        const tl = Math.max(0, Math.ceil(dur - elapsed() / 1000));
        const hearts = w => w.dead ? '💀' : '❤'.repeat(w.lives);
        const next = `<span class="on">🔴 ${esc(nm('h'))} ${P.h.lines}L·${P.h.sent}↑ ${hearts(P.h)}</span><span>⏱ ${tl}s</span><span class="on">${hearts(P.g)} ${P.g.lines}L·${P.g.sent}↑ ${esc(nm('g'))} 🟡</span>`;
        if (next !== hudStr) { hud.innerHTML = next; hudStr = next; }
      }

      // ---- main loop ----
      let id = 0, last = performance.now(), acc = 0, alive = true;
      const loopf = t => {
        if (!alive) return;
        acc += Math.min(100, t - last); last = t;
        let n = 0;
        while (acc >= 16.67 && n < 5) { update(); acc -= 16.67; n++; }
        draw();
        id = requestAnimationFrame(loopf);
      };
      id = requestAnimationFrame(loopf);
      const iv = setInterval(() => { tickPause(); checkEnd(); }, 1000); // deadline check even when rAF is throttled

      const snap = w => ({
        grid: w.grid.map(r => r.slice()), cur: w.cur ? { ...w.cur } : null, next: w.next,
        lines: w.lines, sent: w.sent, junkIn: w.junkIn, score: w.score, lives: w.lives, locked: w.locked,
        dead: w.dead, warn: w.warn, freeze: w.freeze, queue: w.queue.map(q => ({ ...q })),
      });
      return {
        onPeer,
        peek: () => ({ cols: COLS, rows: ROWS, shapes: SHAPES, over, dur, cd, elapsed: elapsed(), vps, geo: GEO, wells: { h: snap(P.h), g: snap(P.g) } }),
        destroy() { alive = false; cancelAnimationFrame(id); clearInterval(iv); },
      };
    },
    mark: () => '🧱',
  };

  window.HM_GAMES8 = { tet: stackRumble };
})();
