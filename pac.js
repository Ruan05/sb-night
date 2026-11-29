// Hot Moves: Ghost Chase (pac) — async PvP Pac-Man-style chase, original build. Loaded before game.js.
// Host-authoritative: the host (or the solo phone) simulates both entities from direction intents,
// broadcasts compact state at ~15 Hz; the guest coerces everything and renders. One phone: two pads
// (left = Pac, right = ghost) with a gentle auto-pilot for the side the player isn't touching.
(function () {
  const H = () => window.HM;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mulberry = seed => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const N = (v, d) => { const n = Number(v); return Number.isFinite(n) ? n : d; };
  const r2 = v => Math.round(v * 100) / 100;

  const MW = 28, MH = 20, TUN = 9, CELLS = MW * MH; // grid; row TUN wraps at both ends
  const DR = [-1, 0, 1, 0], DC = [0, 1, 0, -1], OPP = d => (d + 2) % 4;
  const idx = (r, c) => r * MW + c;
  const openIn = (wall, r, c) => r >= 0 && r < MH && c >= 0 && c < MW && !wall[idx(r, c)];

  // ---------- seeded classic-style maze: symmetric corridors, no dead ends, tunnel row ----------
  function genMaze(seed) {
    const rand = mulberry(seed | 0);
    const wall = new Uint8Array(CELLS);
    for (let c = 0; c < MW; c++) { wall[idx(0, c)] = 1; wall[idx(MH - 1, c)] = 1; }
    for (let r = 0; r < MH; r++) { wall[idx(r, 0)] = 1; wall[idx(r, MW - 1)] = 1; }
    const evenBet = (a, b) => { const o = []; for (let v = a + 1; v < b; v++) if (!(v & 1)) o.push(v); return o; };
    const oddIn = (a, b) => { const o = []; for (let v = a; v <= b; v++) if (v & 1) o.push(v); return o; };
    // recursive division: walls sit on even lines, gaps on odd ones — 1-wide classic corridors
    (function divide(x0, y0, x1, y1) {
      const w = x1 - x0, h = y1 - y0;
      if (w < 2 || h < 2) return;
      let horiz;
      if (w < h) horiz = true; else if (h < w) horiz = false; else horiz = rand() < 0.5;
      if (horiz) {
        const rows = evenBet(y0, y1), gaps = oddIn(x0, x1);
        if (!rows.length || !gaps.length) return;
        const wr = rows[(rand() * rows.length) | 0], gc = gaps[(rand() * gaps.length) | 0];
        for (let c = x0; c <= x1; c++) if (c !== gc) wall[idx(wr, c)] = 1;
        divide(x0, y0, x1, wr - 1); divide(x0, wr + 1, x1, y1);
      } else {
        const cols = evenBet(x0, x1), gaps = oddIn(y0, y1);
        if (!cols.length || !gaps.length) return;
        const wc = cols[(rand() * cols.length) | 0], gr = gaps[(rand() * gaps.length) | 0];
        for (let r = y0; r <= y1; r++) if (r !== gr) wall[idx(r, wc)] = 1;
        divide(x0, y0, wc - 1, y1); divide(wc + 1, y0, x1, y1);
      }
    })(1, 1, MW - 2, MH - 2);
    // the middle tunnel row runs clean through both borders (classic side tunnel)
    for (let c = 0; c < MW; c++) wall[idx(TUN, c)] = 0;
    // braid: kill every dead end by opening one wall (2-step extension preferred, pocket fallback)
    const deg = (r, c) => { let d = 0; for (let i = 0; i < 4; i++) if (openIn(wall, r + DR[i], c + DC[i])) d++; return d; };
    function braidOnce() {
      let fixed = 0;
      for (let r = 1; r < MH - 1; r++) for (let c = 1; c < MW - 1; c++) {
        if (r === TUN || wall[idx(r, c)] || deg(r, c) !== 1) continue;
        const order = [0, 1, 2, 3].sort(() => rand() - 0.5);
        let done = false;
        for (const d of order) {
          const nr = r + DR[d], nc = c + DC[d];
          if (!wall[idx(nr, nc)] || nr === 0 || nr === MH - 1 || nc === 0 || nc === MW - 1) continue;
          if (openIn(wall, r + 2 * DR[d], c + 2 * DC[d])) { wall[idx(nr, nc)] = 0; fixed++; done = true; break; }
        }
        if (done) continue;
        for (const d of order) {
          const nr = r + DR[d], nc = c + DC[d];
          if (!wall[idx(nr, nc)] || nr === 0 || nr === MH - 1 || nc === 0 || nc === MW - 1) continue;
          let others = 0;
          for (let i = 0; i < 4; i++) { const ar = nr + DR[i], ac = nc + DC[i]; if ((ar !== r || ac !== c) && openIn(wall, ar, ac)) others++; }
          if (others >= 1) { wall[idx(nr, nc)] = 0; fixed++; break; }
        }
      }
      return fixed;
    }
    for (let i = 0; i < 4 && braidOnce(); i++);
    // classic left-right symmetry: mirror the left half over the right
    for (let r = 0; r < MH; r++) for (let c = MW / 2; c < MW; c++) wall[idx(r, c)] = wall[idx(r, MW - 1 - c)];
    // connectivity repair: flood the open cells (the tunnel row links both ends), then
    // BFS through interior walls to any stranded pocket and open the path — border stays solid
    (function repair() {
      for (let guard = 0; guard < 12; guard++) {
        const seen = new Uint8Array(CELLS);
        const st = [idx(TUN, 1)]; seen[st[0]] = 1;
        for (let qi = 0; qi < st.length; qi++) {
          const i = st[qi], r = (i / MW) | 0, c = i % MW;
          for (let d = 0; d < 4; d++) {
            const nr = r + DR[d], nc = c + DC[d];
            if (nr < 0 || nr >= MH || nc < 0 || nc >= MW) continue;
            const ni = idx(nr, nc);
            if (!seen[ni] && !wall[ni]) { seen[ni] = 1; st.push(ni); }
          }
        }
        let tgt = -1;
        for (let i = 0; i < CELLS; i++) if (!wall[i] && !seen[i]) { tgt = i; break; }
        if (tgt < 0) return;
        const prev = new Int32Array(CELLS).fill(-2);
        let start = -1;
        for (let i = 0; i < CELLS; i++) if (seen[i] && (i / MW | 0) > 0 && (i / MW | 0) < MH - 1 && i % MW > 0 && i % MW < MW - 1) { start = i; break; }
        if (start < 0) start = idx(TUN, 1);
        const q = [start]; prev[start] = -1;
        for (let qi = 0; qi < q.length; qi++) {
          const i = q[qi], r = (i / MW) | 0, c = i % MW;
          if (i === tgt) break;
          for (let d = 0; d < 4; d++) {
            const nr = r + DR[d], nc = c + DC[d];
            if (nr <= 0 || nr >= MH - 1 || nc <= 0 || nc >= MW - 1) continue;
            const ni = idx(nr, nc);
            if (prev[ni] !== -2) continue;
            prev[ni] = i; q.push(ni);
          }
        }
        if (prev[tgt] === -2) continue; // shouldn't happen; guard count caps the loop
        for (let i = tgt; i !== start && i >= 0; i = prev[i]) if (wall[i]) wall[i] = 0;
      }
    })();
    // find the nearest open interior cell to a target (ring search), honouring exclusions
    function near(tr, tc, ex) {
      for (let rad = 0; rad < 24; rad++) for (let dr = -rad; dr <= rad; dr++) for (let dc = -rad; dc <= rad; dc++) {
        if (Math.max(Math.abs(dr), Math.abs(dc)) !== rad) continue;
        const r = tr + dr, c = tc + dc;
        if (r < 1 || r > MH - 2 || c < 1 || c > MW - 2 || r === TUN || wall[idx(r, c)] || ex.has(idx(r, c))) continue;
        return [r, c];
      }
      return [TUN + 1, 1];
    }
    const ex = new Set();
    const pel = [[2, 2], [2, MW - 3], [MH - 3, 2], [MH - 3, MW - 3]].map(([r, c]) => { const p = near(r, c, ex); ex.add(idx(p[0], p[1])); return p; });
    const pac = near(15, 13, ex); ex.add(idx(pac[0], pac[1]));
    const gho = near(4, 13, ex); ex.add(idx(gho[0], gho[1]));
    const pellets = new Set(pel.map(([r, c]) => idx(r, c)));
    const dots = new Set();
    for (let r = 1; r < MH - 1; r++) for (let c = 1; c < MW - 1; c++) {
      const i = idx(r, c);
      if (r !== TUN && !wall[i] && !pellets.has(i) && !ex.has(i)) dots.add(i);
    }
    return { wall, dots, pellets, pac, gho };
  }

  // ======================= GHOST CHASE (pac) =======================
  const pacgame = {
    name: 'Ghost Chase', emoji: '👻', desc: 'Pac vs ghost in a seeded maze — dots score, ⚡ flips the hunt, catch wins the round.',
    rt: true,
    init(g) { g.seed = H().rnd(1e9); },
    mount(el, X) {
      const { esc, nm, other, trig, moment } = H();
      const fmt = X.g.format === 'quick' ? 'quick' : X.g.format === 'challenge' ? 'challenge' : 'classic';
      const DUR = fmt === 'quick' ? 30 : fmt === 'challenge' ? 60 : 45;
      const SPDM = fmt === 'challenge' ? 1.22 : 1;
      const ROUNDS = 2, CDF = 180, PWMAX = 8;

      el.innerHTML = `<div class="rthud" id="pchud"></div><div class="rtbox" id="pbox"></div><div id="pctl"></div><p class="muted small" id="pmsg"></p>`;
      const hud = el.querySelector('#pchud'), box = el.querySelector('#pbox'), ctl = el.querySelector('#pctl'), msgEl = el.querySelector('#pmsg');
      const styleEl = document.createElement('style');
      styleEl.textContent = `#pctl{display:flex;gap:8px;justify-content:center;margin-top:8px}
.ppad{flex:1;max-width:172px;text-align:center}
.ppad b{display:block;font-size:12px;margin-bottom:3px;letter-spacing:.02em}
.pgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:5px}
.pbtn{min-height:46px;font-size:18px;border-radius:12px;border:1px solid rgba(255,255,255,.28);background:rgba(255,255,255,.1);color:#fff;touch-action:manipulation;-webkit-user-select:none;user-select:none}
.pbtn:active{background:rgba(255,255,255,.34)}
.pacovl{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;background:rgba(4,4,16,.86);border-radius:14px;padding:20px;font-weight:800;font-size:16px;line-height:1.5;z-index:3;color:#fff}
.hide{display:none!important}`;
      document.head.appendChild(styleEl);
      box.style.position = 'relative';
      const ovl = document.createElement('div'); ovl.className = 'pacovl hide'; box.appendChild(ovl);

      // ---- shared round state (declared before any draw/resize path touches it) ----
      let round = 0, pacK = 'h', ghoK = 'g';
      let maze = null, dots = new Set(), pellets = new Set(), mzDirty = true;
      let sc = { h: 0, g: 0 }, pw = 0, totalEaten = 0;
      const roundSeed = r => (N(X.g.seed, 1) | 0) ^ Math.imul(r, 0x9e3779b1);
      const dotsLeft = () => dots.size + pellets.size;

      const c = document.createElement('canvas'); c.className = 'rtc'; c.style.touchAction = 'none'; box.appendChild(c);
      const ctx = c.getContext('2d');
      const mz = document.createElement('canvas');
      const mzx = mz.getContext('2d');
      let CW = 340, CH = 244, CS = 12;
      function size() {
        const dpr = Math.min(3, window.devicePixelRatio || 1);
        CW = Math.min(el.clientWidth || 340, 560); CH = CW * MH / MW;
        const lim = Math.max(190, window.innerHeight - 330);
        if (CH > lim) { CH = lim; CW = CH * MW / MH; }
        c.style.width = CW + 'px'; c.style.height = CH + 'px';
        c.width = Math.round(CW * dpr); c.height = Math.round(CH * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        mz.width = c.width; mz.height = c.height; mzx.setTransform(dpr, 0, 0, dpr, 0, 0);
        CS = CW / MW; mzDirty = true;
      }
      size(); window.addEventListener('resize', size);

      // ---- host sim state ----
      let phase = 'cd', cd = CDF, startAt = 0, pz = 0, ovAt = 0, nextRound = 0, matchDone = false, over = false;
      let E = { h: null, g: null }, touch = { h: 0, g: 0 }, eaten = [], eatenAll = new Set(), bc = 0;
      const mkE = (r, cc, dir) => ({ fr: r, fc: cc, tr: r, tc: cc, t: 0, dir, want: null });
      const isMov = e => e.tr !== e.fr || e.tc !== e.fc;
      const cellOf = (r, cc, d) => { let nr = r + DR[d], nc = cc + DC[d]; if (r === TUN) { if (nc < 0) nc = MW - 1; else if (nc >= MW) nc = 0; } return [nr, nc]; };
      const openAt = (r, cc) => openIn(maze.wall, r, cc);
      const spdOf = k => (k === pacK ? 4.4 : pw > 0 ? 3.05 : 4.15) * SPDM;
      function epos(e) {
        if (!isMov(e)) return [e.fc, e.fr];
        const wrap = Math.abs(e.tc - e.fc) > 1;
        const x = wrap ? (e.dir === 3 ? e.fc - e.t : e.fc + e.t) : e.fc + (e.tc - e.fc) * e.t;
        return [x, e.fr + (e.tr - e.fr) * e.t];
      }
      function applyWant(e, d) {
        e.want = d;
        if (isMov(e) && d === OPP(e.dir)) {
          if (Math.abs(e.tc - e.fc) > 1) { e.tr = e.fr; e.tc = e.fc; e.t = 0; e.dir = d; }
          else { const r = e.fr, cc = e.fc; e.fr = e.tr; e.fc = e.tc; e.tr = r; e.tc = cc; e.t = 1 - e.t; e.dir = d; }
        }
      }
      function bfsDist(r0, c0) {
        const D = new Int16Array(CELLS).fill(-1);
        const q = [idx(r0, c0)]; D[q[0]] = 0;
        for (let qi = 0; qi < q.length; qi++) {
          const i = q[qi], r = (i / MW) | 0, cc = i % MW;
          for (let d = 0; d < 4; d++) {
            const [nr, nc] = cellOf(r, cc, d);
            if (nr < 0 || nr >= MH || nc < 0 || nc >= MW) continue;
            const ni = idx(nr, nc);
            if (maze.wall[ni] || D[ni] !== -1) continue;
            D[ni] = D[i] + 1; q.push(ni);
          }
        }
        return D;
      }
      // gentle auto-pilot for the side a solo player isn't touching: chase when hunting, evade when hunted
      function autop(k, opts, e) {
        const foe = E[other(k)];
        const D = bfsDist(foe.fr, foe.fc);
        const hunter = (k === pacK) === (pw > 0);
        const cand = opts.filter(d => d !== OPP(e.dir));
        const list = cand.length ? cand : opts;
        let best = list[0], bs = -1e9;
        for (const d of list) {
          const [nr, nc] = cellOf(e.fr, e.fc, d);
          const v = D[idx(nr, nc)] < 0 ? 999 : D[idx(nr, nc)];
          const score = (hunter ? -(v + Math.random() * 2) : v + Math.random() * 2);
          if (score > bs) { bs = score; best = d; }
        }
        return best;
      }
      function choose(e, k) {
        const opts = [];
        for (let d = 0; d < 4; d++) { const [nr, nc] = cellOf(e.fr, e.fc, d); if (openAt(nr, nc)) opts.push(d); }
        if (!opts.length) { e.tr = e.fr; e.tc = e.fc; return; }
        let want = e.want;
        if (X.solo && Date.now() - (touch[k] || 0) > 4000) want = autop(k, opts, e);
        let d = want != null && opts.includes(want) ? want : (opts.includes(e.dir) ? e.dir : -1);
        if (d < 0) { e.tr = e.fr; e.tc = e.fc; return; }
        const [nr, nc] = cellOf(e.fr, e.fc, d);
        e.dir = d; e.tr = nr; e.tc = nc; e.t = 0;
      }
      function arrive(e, k) {
        e.fr = e.tr; e.fc = e.tc; e.t = 0;
        if (k === pacK) eatAt(e.fr, e.fc);
        choose(e, k);
      }
      function stepE(e, k, dt) {
        if (!isMov(e)) choose(e, k);
        if (!isMov(e)) return;
        let adv = spdOf(k) * dt;
        let guard = 0;
        while (adv > 0 && isMov(e) && guard++ < 8) {
          const need = 1 - e.t;
          if (adv >= need) { adv -= need; arrive(e, k); } else { e.t += adv; adv = 0; }
        }
      }
      function eatAt(r, cc) {
        const i = idx(r, cc);
        if (dots.has(i)) {
          dots.delete(i); sc[pacK] += 10; totalEaten++; eaten.push(i); eatenAll.add(i); mzDirty = true;
        } else if (pellets.has(i)) {
          pellets.delete(i); sc[pacK] += 50; totalEaten++; pw = PWMAX; eaten.push(i); eatenAll.add(i); mzDirty = true;
          fx.push({ t: 'ring', x: (cc + 0.5) * CS, y: (r + 0.5) * CS, life: 14, max: 14, R: CS * 1.6 });
          X.event(`⚡ ${nm(pacK)} grabbed a power pellet — hunt the ghost for 8 seconds!`);
        }
        if (dotsLeft() === 0) endRound('clear');
      }
      function catchCheck() {
        const [px, py] = epos(E[pacK]), [gx, gy] = epos(E[ghoK]);
        let dx = px - gx;
        if (dx > MW / 2) dx -= MW; if (dx < -MW / 2) dx += MW;
        const dy = py - gy;
        if (dx * dx + dy * dy < 0.36) endRound(pw > 0 ? 'gobble' : 'catch');
      }
      // ---- guest state ----
      let gS = null, RP = { h: { x: 0, y: 0 }, g: { x: 0, y: 0 } }, ovlTxt = '';
      function cleanIdxArr(a) {
        if (!Array.isArray(a)) return [];
        const out = [];
        for (let j = 0; j < a.length && out.length < CELLS; j++) { const v = Number(a[j]) | 0; if (v >= 0 && v < CELLS) out.push(v); }
        return out;
      }
      function cleanPS(d) {
        if (!d || typeof d !== 'object' || !Array.isArray(d.s) || d.s.length < 15) return null;
        const s = d.s, n = (v, a, b) => { const x = Number(v); return Number.isFinite(x) ? clamp(x, a, b) : a; };
        const d4 = v => [0, 1, 2, 3].includes(Number(v)) ? Number(v) : 0;
        return {
          r: clamp(N(d.r, 1) | 0, 1, 9),
          h: [n(s[0], -2, MW + 2), n(s[1], -2, MH + 2), d4(s[2]), n(s[3], 0, 1) | 0],
          g: [n(s[4], -2, MW + 2), n(s[5], -2, MH + 2), d4(s[6]), n(s[7], 0, 1) | 0],
          pw: n(s[8], 0, PWMAX), scH: n(s[9], 0, 99999) | 0, scG: n(s[10], 0, 99999) | 0,
          dn: n(s[11], 0, CELLS) | 0, tl: n(s[12], 0, 999) | 0, cd: n(s[13], 0, CDF) | 0, ov: n(s[14], 0, 1) | 0
        };
      }
      function applyEaten(list) {
        for (const i of list) {
          if (dots.has(i)) { dots.delete(i); mzDirty = true; }
          else if (pellets.has(i)) { pellets.delete(i); mzDirty = true; }
        }
      }
      function regen(r) {
        round = r; pacK = r % 2 === 1 ? 'h' : 'g'; ghoK = other(pacK);
        maze = genMaze(roundSeed(r));
        dots = new Set(maze.dots); pellets = new Set(maze.pellets);
        const spawn = k => (k === pacK ? maze.pac : maze.gho);
        E = { h: mkE(spawn('h')[0], spawn('h')[1], 3), g: mkE(spawn('g')[0], spawn('g')[1], 2) };
        RP = { h: { x: E.h.fc, y: E.h.fr }, g: { x: E.g.fc, y: E.g.fr } };
        eaten = []; eatenAll = new Set(); pw = 0; mzDirty = true;
        buildPads();
      }
      // ---- rounds (host-driven) ----
      function beginRound(r) {
        regen(r);
        phase = 'cd'; cd = CDF; startAt = 0; pz = 0; over = false;
        ovl.classList.add('hide');
        if (!X.solo) X.send({ t: 'pnew', r });
        paintHud(true);
      }
      function endRound(kind) {
        if (phase !== 'play') return;
        phase = 'over'; ovAt = Date.now() + 2600;
        nextRound = round < ROUNDS ? round + 1 : 0;
        let line = '', oline = '';
        if (kind === 'catch') {
          sc[ghoK] += 150;
          line = `👻 ${nm(ghoK)} caught ${nm(pacK)}! +150`;
          oline = `${line} ${trig('sunk', pacK)}`;
        } else if (kind === 'gobble') {
          sc[pacK] += 150;
          line = `⚡ ${nm(pacK)} gobbled ${nm(ghoK)}! +150`;
          oline = `${line} ${moment(ghoK, 12)}`;
        } else if (kind === 'clear') {
          sc[pacK] += 100;
          line = `🟡 ${nm(pacK)} cleared the maze! +100 bonus`;
          oline = line;
        } else {
          line = `⏱ Time’s up — ${nm(pacK)} banks the dots.`;
          oline = line;
        }
        const npk = nextRound ? other(pacK) : null;
        ovlTxt = nextRound
          ? `${line} · Round ${nextRound}: roles swap — ${nm(npk)} is 🟡 Pac, ${nm(other(npk))} is the 👻.`
          : `${line} · Match over — ${nm('h')} ${sc.h} · ${sc.g} ${nm('g')}.`;
        ovl.innerHTML = esc(ovlTxt);
        ovl.classList.remove('hide');
        if (X.isHost) { X.send({ t: 'povl', tx: String(ovlTxt).slice(0, 240), nx: nextRound }); X.event(oline); }
        paintHud(true);
      }
      function finishMatch() {
        if (matchDone) return;
        matchDone = true; over = true;
        const w = sc.h === sc.g ? 'draw' : sc.h > sc.g ? 'h' : 'g';
        X.event(`🏁 Ghost Chase: ${nm('h')} ${sc.h} · ${sc.g} ${nm('g')} — ${w === 'draw' ? 'dead even!' : nm(w) + ' takes the match!'}`);
        if (!X.solo) X.send({ t: 'pfin' });
        setTimeout(() => X.end(w), 700);
      }
      const nowMs = () => Date.now();
      const elapsed = () => (startAt ? (pz || nowMs()) - startAt : 0);
      function tickPause() {
        if (X.paused()) { if (!pz) pz = nowMs(); }
        else if (pz) { if (startAt) startAt += nowMs() - pz; if (ovAt) ovAt += nowMs() - pz; pz = 0; }
      }
      const tleft = () => (phase === 'play' ? Math.max(0, Math.ceil(DUR - elapsed() / 1000)) : DUR);
      // ---- packets ----
      function packState() {
        const [hx, hy] = epos(E.h), [gx, gy] = epos(E.g);
        const p = {
          t: 'ps', r: round,
          s: [r2(hx), r2(hy), E.h.dir | 0, isMov(E.h) ? 1 : 0, r2(gx), r2(gy), E.g.dir | 0, isMov(E.g) ? 1 : 0,
            r2(pw), sc.h | 0, sc.g | 0, dotsLeft() | 0, tleft() | 0, cd | 0, phase === 'over' ? 1 : 0]
        };
        if (eaten.length) { p.de = eaten.slice(); eaten = []; }
        if (bc % 30 === 0) p.ea = Array.from(eatenAll);
        return p;
      }
      function onPeer(d) {
        if (!d || typeof d !== 'object') return;
        if (X.isHost) {
          if (d.t === 'pi') { const v = Number(d.d); if ([0, 1, 2, 3].includes(v)) applyWant(E.g, v); }
          return;
        }
        if (d.t === 'pnew') { regen(clamp(N(d.r, 1) | 0, 1, 9)); phase = 'cd'; ovl.classList.add('hide'); paintHud(true); return; }
        if (d.t === 'povl') {
          ovlTxt = typeof d.tx === 'string' ? d.tx.slice(0, 240) : '';
          ovl.innerHTML = esc(ovlTxt || 'Round over — swapping roles…');
          ovl.classList.remove('hide');
          return;
        }
        if (d.t === 'pfin') { over = true; return; }
        if (d.t === 'ps') {
          const s = cleanPS(d);
          if (!s) return;
          if (s.r !== round) { regen(s.r); phase = s.cd > 0 ? 'cd' : 'play'; ovl.classList.add('hide'); }
          gS = s;
          if (s.ov) { if (!ovlTxt) { ovl.innerHTML = esc('Round over — swapping roles…'); ovl.classList.remove('hide'); } }
          else if (s.cd > 0) ovl.classList.add('hide');
          if (d.de) applyEaten(cleanIdxArr(d.de));
          if (d.ea) {
            const keep = new Set(cleanIdxArr(d.ea));
            maze = maze || genMaze(roundSeed(round));
            dots = new Set(maze.dots); pellets = new Set(maze.pellets); mzDirty = true;
            applyEaten(Array.from(keep));
          }
          paintHud();
        }
      }
      // ---- controls ----
      const pad = (ent, emoj) => `<div class="ppad"><b>${emoj} ${esc(nm(ent))}</b><div class="pgrid">
        <i></i><button class="pbtn" data-ent="${ent}" data-d="0">▲</button><i></i>
        <button class="pbtn" data-ent="${ent}" data-d="3">◀</button><button class="pbtn" data-ent="${ent}" data-d="2">▼</button><button class="pbtn" data-ent="${ent}" data-d="1">▶</button>
      </div></div>`;
      function buildPads() {
        if (X.solo) ctl.innerHTML = pad(pacK, '🟡') + pad(ghoK, '👻');
        else ctl.innerHTML = pad(X.me, X.me === pacK ? '🟡' : '👻');
        msgEl.textContent = X.solo
          ? 'Left pad / left half = 🟡 Pac, right = 👻 Ghost — an untouched side drives itself. ⚡ flips the hunt.'
          : 'Swipe the maze or tap the pad to steer. Eat dots, dodge the ghost, grab ⚡ to turn the tables.';
      }
      function setLocal(ent, d) {
        if (over) return;
        touch[ent] = Date.now();
        if (X.solo || X.isHost) applyWant(E[ent], d);
        if (!X.solo && !X.isHost) X.send({ t: 'pi', d });
      }
      ctl.addEventListener('pointerdown', e => {
        const b = e.target.closest('.pbtn');
        if (!b) return;
        const ent = b.dataset.ent, d = Number(b.dataset.d);
        if (![0, 1, 2, 3].includes(d) || !(X.solo ? ['h', 'g'] : [X.me]).includes(ent)) return;
        setLocal(ent, d);
      });
      let swp = null;
      c.addEventListener('pointerdown', e => {
        try { c.setPointerCapture(e.pointerId); } catch (_) {}
        const r = c.getBoundingClientRect();
        const ent = X.solo ? (e.clientX - r.left < r.width / 2 ? pacK : ghoK) : X.me;
        swp = { x: e.clientX, y: e.clientY, ent };
      });
      c.addEventListener('pointermove', e => {
        if (!swp) return;
        const dx = e.clientX - swp.x, dy = e.clientY - swp.y;
        if (Math.hypot(dx, dy) > 20) {
          const d = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0);
          setLocal(swp.ent, d);
          swp.x = e.clientX; swp.y = e.clientY;
        }
      });
      const swpEnd = () => { swp = null; };
      c.addEventListener('pointerup', swpEnd); c.addEventListener('pointercancel', swpEnd);
      // ---- drawing ----
      const fx = [];
      function paintMaze() {
        mzDirty = false;
        mzx.fillStyle = '#04040f'; mzx.fillRect(0, 0, CW, CH);
        const ext = Math.max(1, CS * 0.14);
        mzx.fillStyle = '#2121ce';
        for (let r = 0; r < MH; r++) for (let cc = 0; cc < MW; cc++) if (maze.wall[idx(r, cc)])
          mzx.fillRect(cc * CS - ext, r * CS - ext, CS + 2 * ext, CS + 2 * ext);
        mzx.strokeStyle = '#7b7bff'; mzx.lineWidth = 1.8; mzx.beginPath();
        for (let r = 0; r < MH; r++) for (let cc = 0; cc < MW; cc++) {
          if (!maze.wall[idx(r, cc)]) continue;
          const x = cc * CS, y = r * CS;
          if (openIn(maze.wall, r - 1, cc)) { mzx.moveTo(x, y); mzx.lineTo(x + CS, y); }
          if (openIn(maze.wall, r + 1, cc)) { mzx.moveTo(x, y + CS); mzx.lineTo(x + CS, y + CS); }
          if (openIn(maze.wall, r, cc - 1)) { mzx.moveTo(x, y); mzx.lineTo(x, y + CS); }
          if (openIn(maze.wall, r, cc + 1)) { mzx.moveTo(x + CS, y); mzx.lineTo(x + CS, y + CS); }
        }
        mzx.stroke();
        mzx.fillStyle = '#f7e3c2';
        for (const i of dots) { const r = (i / MW) | 0, cc = i % MW; mzx.beginPath(); mzx.arc((cc + 0.5) * CS, (r + 0.5) * CS, Math.max(1.6, CS * 0.14), 0, 7); mzx.fill(); }
      }
      function drawPac(x, y, dir, moving, t) {
        const r = CS * 0.47;
        const ph = moving ? Math.abs(Math.sin(t / 70)) : 0.12;
        const open = 0.14 + ph * 0.52;
        const A = dir === 0 ? -Math.PI / 2 : dir === 1 ? 0 : dir === 2 ? Math.PI / 2 : Math.PI;
        ctx.fillStyle = '#ffe12b';
        ctx.beginPath(); ctx.moveTo(x, y);
        ctx.arc(x, y, r, A + open * Math.PI, A - open * Math.PI + Math.PI * 2);
        ctx.closePath(); ctx.fill();
      }
      function drawGhost(x, y, t, fright, ldx, ldy) {
        const r = CS * 0.47, bot = y + r * 0.78;
        ctx.fillStyle = fright ? '#2a2ad6' : '#ff3b4b';
        ctx.beginPath();
        ctx.arc(x, y - r * 0.22, r, Math.PI, 0);
        ctx.lineTo(x + r, bot);
        const n = 3, w = (2 * r) / n, ph = Math.floor(t / 130) % 2;
        for (let i = 0; i < n; i++) {
          const x0 = x + r - i * w, x1 = x0 - w;
          if ((i + ph) % 2) ctx.quadraticCurveTo((x0 + x1) / 2, bot - r * 0.34, x1, bot);
          else ctx.quadraticCurveTo((x0 + x1) / 2, bot + r * 0.26, x1, bot);
        }
        ctx.closePath(); ctx.fill();
        const ex = r * 0.4, ey = y - r * 0.38;
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.ellipse(x - ex, ey, r * 0.26, r * 0.33, 0, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.ellipse(x + ex, ey, r * 0.26, r * 0.33, 0, 0, 7); ctx.fill();
        if (fright) {
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.beginPath();
          for (let i = 0; i <= 4; i++) { const mx = x - r * 0.5 + i * r * 0.25, my = y + r * 0.2 + (i % 2 ? 2.4 : -2.4); if (i) ctx.lineTo(mx, my); else ctx.moveTo(mx, my); }
          ctx.stroke();
        } else {
          ctx.fillStyle = '#23238a';
          ctx.beginPath(); ctx.arc(x - ex + ldx, ey + ldy, r * 0.13, 0, 7); ctx.fill();
          ctx.beginPath(); ctx.arc(x + ex + ldx, ey + ldy, r * 0.13, 0, 7); ctx.fill();
        }
      }
      function drawEnt(k, x, y, dir, moving, t, ldx, ldy) {
        if (k === pacK) drawPac(x, y, dir, moving, t);
        else drawGhost(x, y, t, pw > 0, ldx, ldy);
      }
      function draw() {
        const w = CW, h = CH, t = performance.now();
        let Vh, Vg, vpw, vsc, vdn, vtl, vcd, vov;
        if (X.isHost || X.solo) {
          const [hx, hy] = epos(E.h), [gx, gy] = epos(E.g);
          Vh = { x: hx, y: hy, d: E.h.dir, m: isMov(E.h) }; Vg = { x: gx, y: gy, d: E.g.dir, m: isMov(E.g) };
          vpw = pw; vsc = sc; vdn = dotsLeft(); vtl = tleft(); vcd = phase === 'cd' ? cd : 0; vov = phase === 'over';
        } else {
          if (!gS || !maze) { ctx.fillStyle = '#04040f'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#9fb0ff'; ctx.font = 'bold 15px -apple-system'; ctx.textAlign = 'center'; ctx.fillText('Syncing with the maze…', w / 2, h / 2); return; }
          const wd = (a, b) => { let d = a - b; if (d > MW / 2) d -= MW; if (d < -MW / 2) d += MW; return d; };
          for (const k of ['h', 'g']) {
            const q = gS[k][0] < 0 ? gS[k][0] + MW : gS[k][0] >= MW ? gS[k][0] - MW : gS[k][0];
            RP[k].x = (((RP[k].x + wd(q, RP[k].x) * 0.45) % MW) + MW) % MW;
            RP[k].y += (gS[k][1] - RP[k].y) * 0.45;
          }
          Vh = { x: RP.h.x, y: RP.h.y, d: gS.h[2], m: gS.h[3] }; Vg = { x: RP.g.x, y: RP.g.y, d: gS.g[2], m: gS.g[3] };
          vpw = gS.pw; vsc = { h: gS.scH, g: gS.scG }; vdn = gS.dn; vtl = gS.tl; vcd = gS.cd; vov = gS.ov;
        }
        if (mzDirty) paintMaze();
        ctx.fillStyle = '#04040f'; ctx.fillRect(0, 0, w, h);
        ctx.drawImage(mz, 0, 0, w, h);
        for (const i of pellets) {
          const r = (i / MW) | 0, cc = i % MW;
          const pul = 0.75 + Math.sin(t / 160 + i) * 0.25;
          ctx.fillStyle = '#fff'; ctx.shadowColor = '#ffe9a8'; ctx.shadowBlur = 9 * pul;
          ctx.beginPath(); ctx.arc((cc + 0.5) * CS, (r + 0.5) * CS, CS * 0.24 * pul + 1.4, 0, 7); ctx.fill();
          ctx.shadowBlur = 0;
        }
        let ldx = 0, ldy = 0;
        { let ddx = Vh.x - Vg.x; if (ddx > MW / 2) ddx -= MW; if (ddx < -MW / 2) ddx += MW; const ddy = Vh.y - Vg.y, L = Math.hypot(ddx, ddy) || 1; ldx = ddx / L * CS * 0.14; ldy = ddy / L * CS * 0.14; }
        for (const [k, V] of [['g', Vg], ['h', Vh]]) {
          const draw1 = x => drawEnt(k, (x + 0.5) * CS, (V.y + 0.5) * CS, V.d, V.m, t, ldx, ldy);
          draw1(V.x);
          if (V.x < 1.3) draw1(V.x + MW);
          if (V.x > MW - 1.3) draw1(V.x - MW);
        }
        for (const p of fx) {
          p.life--;
          if (p.t === 'ring') {
            const q = 1 - p.life / p.max, a = clamp(p.life / p.max, 0, 1);
            ctx.globalAlpha = a; ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.arc(p.x, p.y, p.R * (0.3 + q), 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
          } else {
            ctx.globalAlpha = clamp(p.life / 30, 0, 1); ctx.fillStyle = p.col;
            ctx.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2); ctx.globalAlpha = 1;
          }
        }
        for (let i = fx.length - 1; i >= 0; i--) if (fx[i].life <= 0) fx.splice(i, 1);
        if (fx.length > 60) fx.splice(0, fx.length - 60);
        if (vcd > 0 && !vov) {
          ctx.fillStyle = 'rgba(4,4,16,.45)'; ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#fff'; ctx.font = 'bold 46px -apple-system'; ctx.textAlign = 'center';
          ctx.fillText(String(Math.max(1, Math.ceil(vcd / 60))), w / 2, h / 2 + 16);
          ctx.font = 'bold 13px -apple-system'; ctx.fillText(pacK === 'h' ? `${nm('h')} is 🟡 Pac — ${nm('g')} is the 👻` : `${nm('g')} is 🟡 Pac — ${nm('h')} is the 👻`, w / 2, h / 2 + 44);
        }
        if (vov && !ovlTxt && (X.isHost || X.solo)) { ovl.innerHTML = esc('Round over…'); ovl.classList.remove('hide'); }
      }
      // ---- HUD ----
      let hudStr = '';
      function paintHud(force) {
        if (!maze) { hud.textContent = 'Generating the maze…'; return; }
        let vsc, vpw2, vdn, vtl, vr;
        if (X.isHost || X.solo) { vsc = sc; vpw2 = pw > 0 ? ' ⚡' + Math.ceil(pw) : ''; vdn = dotsLeft(); vtl = tleft(); vr = round; }
        else if (gS) { vsc = { h: gS.scH, g: gS.scG }; vpw2 = gS.pw > 0 ? ' ⚡' + Math.ceil(gS.pw) : ''; vdn = gS.dn; vtl = gS.tl; vr = round; }
        else return;
        const s = `<span class="${pacK === 'h' ? 'on' : ''}">${pacK === 'h' ? '🟡' : '👻'} ${esc(nm('h'))} ${vsc.h}</span><span>• ${vdn} ⏱${vtl}s R${vr}/${ROUNDS}${vpw2}</span><span class="${pacK === 'g' ? 'on' : ''}">${vsc.g} ${esc(nm('g'))} ${pacK === 'g' ? '🟡' : '👻'}</span>`;
        if (force || s !== hudStr) { hud.innerHTML = s; hudStr = s; }
      }
      // ---- main loop ----
      function update() {
        tickPause();
        if (over || X.paused()) return;
        if (!X.isHost && !X.solo) return; // guest: packets drive state
        if (phase === 'cd') { if (--cd <= 0) { phase = 'play'; startAt = nowMs(); } }
        else if (phase === 'play') {
          const dt = 1 / 60;
          stepE(E.h, 'h', dt); stepE(E.g, 'g', dt);
          if (pw > 0) {
            pw = Math.max(0, pw - dt);
            if (pw === 0) { sc[pacK] += 50; X.event(`⏱ ${nm(ghoK)} escaped the hunt — +50 to ${nm(pacK)}.`); }
          }
          catchCheck();
          if (phase === 'play' && startAt && elapsed() >= DUR * 1000) endRound('time');
        }
        if (!X.solo) { bc++; if (bc % 4 === 0) X.send(packState()); }
      }
      let id = 0, alive = true, last = performance.now(), acc = 0;
      const loopf = now => {
        if (!alive) return;
        acc += Math.min(100, now - last); last = now;
        let n = 0;
        while (acc >= 16.67 && n < 5) { update(); acc -= 16.67; n++; }
        draw();
        id = requestAnimationFrame(loopf);
      };
      id = requestAnimationFrame(loopf);
      const iv = setInterval(() => { // deadline + round-flow watchdog (works while rAF is throttled)
        if (!alive) return;
        tickPause();
        if (over || X.paused() || !X.isHost) return;
        if (phase === 'play' && startAt && elapsed() >= DUR * 1000) endRound('time');
        if (phase === 'over' && nowMs() >= ovAt) { if (nextRound) beginRound(nextRound); else finishMatch(); }
        paintHud();
      }, 500);
      // ---- boot ----
      if (X.isHost || X.solo) beginRound(1);
      else msgEl.textContent = 'Connecting to the maze…';
      paintHud(true);
      window.__hmPac = () => (alive ? { r: round, ph: phase, sc: { h: sc.h, g: sc.g }, dots: dotsLeft(), et: totalEaten, pw, h: epos(E.h), g: epos(E.g), pel: Array.from(pellets) } : null);
      return {
        onPeer,
        destroy() {
          alive = false;
          cancelAnimationFrame(id); clearInterval(iv);
          window.removeEventListener('resize', size);
          if (styleEl.parentNode) styleEl.parentNode.removeChild(styleEl);
          try { delete window.__hmPac; } catch (e) { window.__hmPac = null; }
        }
      };
    },
    mark: () => '👻',
  };

  window.HM_GAMES10 = { pac: pacgame };
})();
