// Hot Moves wave 6 — four turn-based duels in one file.
// arch 🏹 Archery Arrow · bowl 🎳 Ten-Pin Duel · e8 🃏 Crazy Eights · gaunt ⚡ Gauntlet Rush
// Vanilla JS, no dependencies, CSP-safe. All game randomness runs through a seeded mulberry PRNG
// keyed off the game id, so the host and both phones agree on every wind, deck, pin scatter and
// challenge parameter. Every dynamic string passes through esc(). Spice only via H().moment / H().trig.
(function () {
  const H = () => window.HM;
  const players = ['h', 'g'];

  // ---------- shared helpers ----------
  const mulberry = seed => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const seedOf = g => { let s = 0; const id = String((g && g.id) || 'hm'); for (let i = 0; i < id.length; i++) s = (Math.imul(s, 31) + id.charCodeAt(i)) | 0; return s || 20260129; };
  const fmt = (g, q, c, ch) => (g.format === 'quick' ? q : g.format === 'challenge' ? ch : c);
  const winr = (h, g) => (h === g ? 'draw' : h > g ? 'h' : 'g');
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const q3 = v => Math.round(v * 1000) / 1000;
  const numf = (v, lo, hi) => { const n = +v; return Number.isFinite(n) ? clamp(q3(n), lo, hi) : null; };
  const pop = n => { let c = 0; while (n) { n &= n - 1; c++; } return c; };
  const hud = vals => `<div class="hmd-hud">${players.map(k => `<span>${H().esc(H().nm(k))} <b>${vals[k]}</b></span>`).join('')}</div>`;

  const CSS = `<style>
.hmd-hud{display:flex;justify-content:space-between;gap:8px;font-size:13px;font-weight:700;color:var(--mut);margin:0}
.hmd-sub{color:var(--mut);margin:0;font-size:14px}
.hmd-legend{color:var(--mut);margin:0;font-size:12px}
.hmd-windrow{display:flex;justify-content:center;gap:10px;align-items:center;font-weight:700;font-size:15px;margin:0}
.hmd-badge{display:inline-block;background:var(--acc);color:#1a0b10;border-radius:8px;padding:2px 8px;font:800 12px -apple-system,system-ui}
.hmd-archwrap{position:relative;width:min(100%,340px);margin:0 auto;touch-action:none;border-radius:14px;overflow:hidden;box-shadow:0 10px 30px -10px #000}
.hmd-archwrap svg{display:block;width:100%;height:auto}
.hmd-bowlwrap{position:relative;width:min(100%,300px);margin:0 auto;touch-action:none;border-radius:14px;overflow:hidden;box-shadow:0 10px 30px -10px #000}
.hmd-bowlwrap svg{display:block;width:100%;height:auto}
.hmd-frames{display:flex;gap:5px;justify-content:center;flex-wrap:wrap}
.hmd-fr{display:flex;flex-direction:column;align-items:center;min-width:36px;padding:3px 5px;background:var(--card);border:1px solid var(--line);border-radius:10px;font-size:11px;color:var(--mut)}
.hmd-fr b{font-size:14px;color:var(--txt)}
.hmd-fr.cur{border-color:var(--acc)}
.hmd-felt{background:radial-gradient(120% 100% at 50% 0%,#1f8a4c,#0f5232 78%);border-radius:18px;padding:14px 8px;display:flex;flex-direction:column;gap:10px}
.hmd-ehand{display:flex;justify-content:center;gap:4px;flex-wrap:wrap}
.hmd-cards{display:flex;gap:6px;overflow-x:auto;padding:8px 2px;-webkit-overflow-scrolling:touch}
.hmd-card{flex:none;width:54px;height:80px;border-radius:9px;border:2px solid #fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;background:#fffdf6;font:700 20px -apple-system,system-ui;color:#1a0b10;box-shadow:0 4px 10px -4px #000;padding:0;appearance:none}
.hmd-card span{font-size:22px;line-height:1}
.hmd-card:disabled{opacity:.4}
.hmd-card.play{outline:3px solid #ffd23f;transform:translateY(-5px)}
.hmd-card.sh{color:#e0243c}.hmd-card.sd{color:#c7930a}.hmd-card.sc{color:#157a3a}.hmd-card.ss{color:#1f5fd1}
.hmd-back{width:26px;height:38px;border-radius:5px;border-width:1px;background:repeating-linear-gradient(45deg,#3a1030 0 5px,#57154a 5px 10px);border-color:#ff8ab0}
.hmd-piles{display:flex;justify-content:center;align-items:center;gap:16px;flex-wrap:wrap}
.hmd-suit{font-weight:800;font-size:17px}
.hmd-suit.sh{color:#ff6a8a}.hmd-suit.sd{color:#ffd23f}.hmd-suit.sc{color:#5ee08a}.hmd-suit.ss{color:#6aa8ff}
.hmd-dotrow{display:flex;gap:8px;justify-content:center;margin:2px 0}
.hmd-dot{width:14px;height:14px;border-radius:50%;background:var(--card);border:1px solid var(--line)}
.hmd-dot.dh{background:#ff335f;border-color:#ff335f}.hmd-dot.dg{background:#ffd23f;border-color:#ffd23f}
.hmd-dot.cur{animation:pulse 1.2s infinite}
.hmd-heat{display:flex;justify-content:center;gap:16px;font-size:13px;font-weight:700;color:var(--mut)}
.hmd-track{position:relative;height:26px;border-radius:13px;background:rgba(0,0,0,.35);border:1px solid var(--line);overflow:hidden;margin:8px 0}
.hmd-fill{position:absolute;inset:0;transform:scaleX(0);transform-origin:left;background:linear-gradient(90deg,var(--acc),var(--acc2))}
@keyframes hmd-fill{from{transform:scaleX(0)}to{transform:scaleX(1)}}
.hmd-zone{position:absolute;top:0;bottom:0;background:rgba(15,138,60,.4);border-left:2px solid #0f8a3c;border-right:2px solid #0f8a3c}
.hmd-green{position:absolute;inset:0;background:#0f8a3c;opacity:0}
.hmd-bigmsg{position:absolute;inset:0;display:grid;place-items:center;font:800 34px -apple-system,system-ui;color:#fff;text-shadow:0 2px 8px #000}
.hmd-pairs{position:relative;height:110px;border-radius:16px;background:var(--card);border:1px solid var(--line);overflow:hidden;margin:8px 0}
.hmd-pair{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:16px;font-size:52px;opacity:0}
@keyframes hmd-l0{0%{opacity:1}12.5%{opacity:0}100%{opacity:0}}
@keyframes hmd-l1{0%{opacity:0}12.5%{opacity:1}25%{opacity:0}100%{opacity:0}}
@keyframes hmd-l2{0%{opacity:0}25%{opacity:1}37.5%{opacity:0}100%{opacity:0}}
@keyframes hmd-l3{0%{opacity:0}37.5%{opacity:1}50%{opacity:0}100%{opacity:0}}
@keyframes hmd-l4{0%{opacity:0}50%{opacity:1}62.5%{opacity:0}100%{opacity:0}}
@keyframes hmd-l5{0%{opacity:0}62.5%{opacity:1}75%{opacity:0}100%{opacity:0}}
@keyframes hmd-l6{0%{opacity:0}75%{opacity:1}87.5%{opacity:0}100%{opacity:0}}
@keyframes hmd-l7{0%{opacity:0}87.5%{opacity:1}100%{opacity:1}}
.hmd-pad{appearance:none;border:1px solid var(--line);background:var(--card);color:var(--txt);border-radius:22px;min-height:110px;width:100%;font:800 28px -apple-system,system-ui;touch-action:none}
.hmd-pad:active{background:var(--acc);color:#1a0b10}
.hmd-gauntbtns{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}
</style>`;

  // ---------- 🏹 ARCHERY ARROW ----------
  // Drag up on the range to draw the bow; release fires. Wind is seeded per arrow and grows with distance.
  // Rings: straw 5 · blue 10 · red 25 · 🔥 hot ring 40 (moment for the shooter to give) · gold bull 50 (10s command).
  // Miss the board = bust. Final arrow counts double. Quick 3 / classic 5 / challenge 7 arrows each.
  const archLayout = (g, d) => {
    const ch = g.format === 'challenge';
    return { tx: 74, ty: Math.max(30, (ch ? 74 : 76) - d * (ch ? 2.6 : 2.2)), R: Math.max(6.5, (ch ? 11.5 : 13) - d * (ch ? 0.6 : 0.55)) };
  };
  function archShot(g, d, wind, dx, dy) {
    const { tx, ty, R } = archLayout(g, d);
    const hyp = Math.hypot(dx, -dy) || 1e-4;
    const mag = Math.min(1.15, hyp), ux = dx / hyp, uy = -dy / hyp;
    const v = 78 * mag;
    let x = 50, y = 88, vx = ux * v, vy = -uy * v; // negative vy = up the screen (svg y grows down)
    const path = [[50, 88]];
    let entered = false, land = null, minDc = Infinity, missed = false;
    for (let s = 0; s < 260; s++) {
      const dt = 0.02;
      vx += wind * 1.15 * dt; vy += 60 * dt;
      x += vx * dt; y += vy * dt;
      if (s % 3 === 0 && path.length < 90) path.push([Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
      const dc = Math.hypot(x - tx, y - ty);
      if (dc <= R) {
        entered = true;
        if (dc < minDc) { minDc = dc; land = { x, y }; }
      } else if (entered) break; // passed through the face — sticks at closest approach
      if (y >= 93 || x <= 1 || x >= 99 || y <= 1) { missed = !entered; break; }
    }
    const res = entered && land ? { x: land.x, y: land.y, dc: minDc } : { x: clamp(x, 1, 99), y: clamp(y, 1, 93), dc: Infinity };
    void missed;
    const f = res.dc / R;
    const pts = f <= 0.2 ? 50 : f <= 0.42 ? 40 : f <= 0.65 ? 25 : f <= 0.85 ? 10 : f <= 1 ? 5 : 0;
    return { x: Math.round(res.x * 10) / 10, y: Math.round(res.y * 10) / 10, pts, path: path.slice(0, 90) };
  }
  const arch = {
    name: 'Archery Arrow', emoji: '🏹',
    desc: 'Drag & release to loose an arrow. Mind the wind — the 🔥 ring pays out.',
    init(g) {
      const r = mulberry(seedOf(g) ^ 0x7ec1);
      g.limit = fmt(g, 3, 5, 7);
      g.arrows = { h: 0, g: 0 }; g.score = { h: 0, g: 0 };
      g.shots = []; g.lp = null; g.event = null;
      const ch = g.format === 'challenge';
      g.winds = Array.from({ length: 2 * g.limit }, (_, i) => {
        const max = (ch ? 5 : 3.5) + i * (ch ? 0.55 : 0.4);
        return Math.round((r() - 0.5) * 2 * max * 10) / 10;
      });
    },
    move(g, from, m) {
      if (m.k !== 'throw' || g.winner) return false;
      const dx = numf(m.dx, -1, 1), dy = numf(m.dy, -1, 0);
      if (dx == null || dy == null || dy >= -0.0001) return false;
      const d = g.shots.length;
      const shot = archShot(g, d, g.winds[d] || 0, dx, dy);
      const foe = H().other(from);
      const last = g.arrows[from] === g.limit - 1;
      const pts = shot.pts * (last ? 2 : 1);
      g.score[from] += pts;
      g.shots.push({ x: shot.x, y: shot.y, by: from, pts, last: !!last });
      g.lp = shot.path;
      const { moment, trig } = H();
      if (shot.pts === 50) g.event = `🎯 BULLSEYE! ${moment(foe, 10)}`;
      else if (shot.pts === 40) g.event = `🔥 Hot ring! ${moment(foe)}`;
      else if (shot.pts === 0) g.event = `Off the board! ${trig('bust', from)}`;
      else g.event = null;
      g.arrows[from]++;
      if (players.every(k => g.arrows[k] === g.limit)) g.winner = winr(g.score.h, g.score.g);
      else g.turn = foe;
      return true;
    },
    render(g, mine) {
      const { esc, nm } = H();
      const d = Math.min(g.shots.length, g.winds.length - 1);
      const L = archLayout(g, d), w = g.winds[d] || 0;
      const lastShot = g.shots.at(-1);
      const actor = g.turn;
      const finalArrow = !g.winner && g.arrows[actor] === g.limit - 1;
      const stuck = g.shots.map(s => {
        const col = s.by === 'h' ? '#ff335f' : '#ffd23f';
        const gy = s.y > 91 ? 91 : s.y;
        return `<line x1="${s.x}" y1="${gy + 3.6}" x2="${s.x}" y2="${gy - 3.6}" stroke="${col}" stroke-width="1.3"/><path d="M${s.x} ${gy - 3.6} l1.4 2.4 h-2.8 Z" fill="${col}"/>`;
      }).join('');
      const traj = g.lp && g.lp.length > 1 ? `<polyline points="${g.lp.map(p => p.join(',')).join(' ')}" fill="none" stroke="${lastShot && lastShot.by === 'h' ? '#ff8fa3' : '#ffe6a3'}" stroke-width="0.8" stroke-dasharray="2 2" opacity="0.7"/>` : '';
      const flagPts = w < 0 ? '26,10 19,12.5 26,15' : '26,10 33,12.5 26,15';
      const flap = Math.round((1.9 - Math.min(1.4, Math.abs(w) * 0.22)) * 10) / 10;
      const amp = Math.round(3 + Math.abs(w) * 1.2);
      const sky = `<defs><linearGradient id="hmasky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9d7ef"/><stop offset="0.75" stop-color="#dcefF8"/><stop offset="1" stop-color="#eef7fc"/></linearGradient></defs><rect width="100" height="100" fill="url(#hmasky)"/>`;
      const sunClouds = `<circle cx="13" cy="11" r="5" fill="#fff2c0" opacity="0.9"/><g fill="#ffffff" opacity="0.85"><ellipse cx="52" cy="12" rx="7" ry="3"/><ellipse cx="58" cy="10.5" rx="5" ry="2.6"/><ellipse cx="46.5" cy="10.5" rx="4" ry="2.2"/></g>`;
      const grass = `<rect y="90" width="100" height="10" fill="#6fae4a"/><rect y="90" width="100" height="1.6" fill="#578f39"/>`;
      const stand = `<g stroke="#8a5a2b" stroke-width="1.6" fill="none"><line x1="${L.tx - 7}" y1="96" x2="${L.tx - 3.5}" y2="${L.ty + L.R * 0.7}"/><line x1="${L.tx + 7}" y1="96" x2="${L.tx + 3.5}" y2="${L.ty + L.R * 0.7}"/><line x1="${L.tx - 5.5}" y1="${L.ty + L.R * 0.55}" x2="${L.tx + 5.5}" y2="${L.ty + L.R * 0.55}"/></g>`;
      const rings = `<circle cx="${L.tx}" cy="${L.ty}" r="${L.R}" fill="#e9d8a8" stroke="#c9b078" stroke-width="0.4"/>` +
        `<circle cx="${L.tx}" cy="${L.ty}" r="${(L.R * 0.85).toFixed(1)}" fill="#3f6fb5"/>` +
        `<circle cx="${L.tx}" cy="${L.ty}" r="${(L.R * 0.65).toFixed(1)}" fill="#d94f3d"/>` +
        `<circle cx="${L.tx}" cy="${L.ty}" r="${(L.R * 0.42).toFixed(1)}" fill="#ff8a2a"/>` +
        `<circle cx="${L.tx}" cy="${L.ty}" r="${(L.R * 0.2).toFixed(1)}" fill="#ffd23f"/>` +
        `<circle cx="${L.tx}" cy="${L.ty}" r="${(L.R * 0.05).toFixed(1)}" fill="#c0392b"/>`;
      const pennant = `<line x1="26" y1="34" x2="26" y2="10" stroke="#6b4a2a" stroke-width="1"/><polygon points="${flagPts}" fill="#ff5a4a"><animateTransform attributeName="transform" type="rotate" values="-${amp} 26 12.5;${amp} 26 12.5;-${amp} 26 12.5" dur="${flap}s" repeatCount="indefinite"/></polygon>`;
      const svg = `<svg viewBox="0 0 100 100" role="img" aria-label="Archery range with target, wind pennant and stuck arrows">${sky}${sunClouds}${pennant}${grass}${stand}${rings}${traj}${stuck}</svg>`;
      const windArrows = (w === 0 ? '' : (w < 0 ? '←' : '→').repeat(Math.max(1, Math.ceil(Math.abs(w) / 1.6))));
      return `${CSS}${hud({ h: g.score.h + ' 🏹' + (g.limit - g.arrows.h), g: g.score.g + ' 🏹' + (g.limit - g.arrows.g) })}
        ${g.event ? `<p class="notice big2">${esc(g.event)}</p>` : ''}
        <p class="hmd-windrow">Shot ${Math.min(g.shots.length + (mine && !g.winner ? 1 : 0), 2 * g.limit)}/${2 * g.limit} · distance ${18 + d * 6} m · wind ${windArrows} ${Math.abs(w).toFixed(1)}</p>
        <div class="hmd-archwrap" ${mine && !g.winner ? 'data-swipe="arch"' : ''}>${svg}</div>
        ${finalArrow && mine ? `<p class="hmd-sub"><span class="hmd-badge">⚡ FINAL ARROW — double points!</span></p>` : ''}
        ${mine && !g.winner ? `<p class="hmd-sub">Drag up toward the target and release to shoot.</p>` : !g.winner ? `<p class="hmd-sub">${esc(nm(actor))} is drawing the bow…</p>` : ''}
        <p class="hmd-legend">Rings: straw 5 · blue 10 · red 25 · <b>🔥 40</b> · gold bull 50${lastShot ? ` · last arrow: ${lastShot.pts} pts${lastShot.last ? ' ×2' : ''}` : ''}</p>`;
    },
    mark: () => '🏹',
  };

  // ---------- 🎳 TEN-PIN DUEL ----------
  // Swipe up the lane to roll; the curvature of the swipe becomes spin (hook). The pin sim is fully
  // deterministic from the seed + throw params and is replayed in the render. Real 10-pin scoring
  // with strike/spare carryover. Strike → sunk twist for the opponent; gutter → bust for the bowler.
  const BPINS = [[50, 12], [44.8, 15.4], [55.2, 15.4], [39.6, 18.8], [50, 18.8], [60.4, 18.8], [34.4, 22.2], [44.8, 22.2], [55.2, 22.2], [65.6, 22.2]];
  function bowlSim(stand, dx, pw, cv, ch, r) {
    const pins = BPINS.map((p, i) => ({ i, x: p[0], y: p[1], vx: 0, vy: 0, up: !!((stand >> i) & 1), gone: false }));
    let st = stand;
    let x = clamp(50 + dx * 38, 18, 82), y = 112, vx = dx * 14, vy = -(46 + pw * 46);
    const hk = ch ? 46 : 26;
    const path = [[Math.round(x * 10) / 10, 112]];
    let gutter = false;
    for (let s = 0; s < 260; s++) {
      const dt = 0.02;
      const prog = clamp((112 - y) / 95, 0, 1);
      if (!gutter) vx += cv * hk * prog * prog * dt;
      x += vx * dt; y += vy * dt;
      if (!gutter && (x < 16 || x > 84)) { gutter = true; vx = 0; x = clamp(x, 12, 88); }
      if (s % 4 === 0 && path.length < 80) path.push([Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
      if (!gutter) for (const p of pins) {
        if (!p.up || p.gone) continue;
        const dd = Math.hypot(x - p.x, y - p.y);
        if (dd < 6.8) {
          p.up = false; st &= ~(1 << p.i);
          const nx = (p.x - x) / (dd || 1), ny = (p.y - y) / (dd || 1);
          const jit = (r() - 0.5) * 0.6, ca = Math.cos(jit), sa = Math.sin(jit);
          const bx = vx * 0.72 + nx * 9, by = vy * 0.72 + ny * 9;
          p.vx = bx * ca - by * sa; p.vy = bx * sa + by * ca;
          vx *= 0.93; vy *= 0.93;
        }
      }
      for (const p of pins) {
        if (p.up || p.gone) continue;
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (Math.hypot(p.vx, p.vy) > 0.05) { p.vx *= 0.965; p.vy *= 0.965; }
        if (p.y < 4 || p.y > 32 || p.x < 26 || p.x > 74) { p.gone = true; continue; }
        for (const q of pins) {
          if (!q.up || q.gone) continue;
          const dd = Math.hypot(p.x - q.x, p.y - q.y);
          if (dd < 5.2 && dd > 0.001) {
            q.up = false; st &= ~(1 << q.i);
            const nx = (q.x - p.x) / dd, ny = (q.y - p.y) / dd;
            const jit = (r() - 0.5) * 0.8, ca = Math.cos(jit), sa = Math.sin(jit);
            const bx = p.vx * 0.66 + nx * 7, by = p.vy * 0.66 + ny * 7;
            q.vx = bx * ca - by * sa; q.vy = bx * sa + by * ca;
          }
        }
      }
      if (y < 0) break;
    }
    const knocked = pins.filter(p => !p.up).map(p => ({ i: p.i, x: Math.round(clamp(p.x, 24, 76) * 10) / 10, y: Math.round(clamp(p.y, 3, 32) * 10) / 10, g: p.gone }));
    return { path: path.slice(0, 80), knocked, stand: st, gutter };
  }
  function bowlScore(fr) {
    const all = []; fr.forEach(f => f.forEach(x => all.push(x)));
    let p = 0, cum = 0; const cums = [];
    for (let i = 0; i < fr.length; i++) {
      const f = fr[i] || [];
      if (!f.length) { cums.push(cum); continue; }
      const a = f[0], b = f[1];
      let sc;
      if (a === 10) { sc = 10 + (all[p + 1] || 0) + (all[p + 2] || 0); p += 1; }
      else if (b != null && a + b === 10) { sc = 10 + (all[p + 2] || 0); p += 2; }
      else { sc = a + (b || 0); p += 2; }
      cum += sc; cums.push(cum);
    }
    return cums;
  }
  const bowl = {
    name: 'Ten-Pin Duel', emoji: '🎳',
    desc: 'Swipe up the lane to roll. Curve the swipe for spin. Strikes get spicy.',
    init(g) {
      g.limit = fmt(g, 3, 5, 5);
      g.frames = { h: [], g: [] };
      g.frame = 0; g.firstBy = g.turn; g.by = g.turn; g.rollN = 0; g.stand = 1023; g.plays = 0;
      g.last = null; g.fell = []; g.event = null;
    },
    move(g, from, m) {
      if (m.k !== 'roll' || g.winner) return false;
      const dx = numf(m.dx, -0.6, 0.6), pw = numf(m.pw, 0.05, 1), cv = numf(m.cv, -0.5, 0.5);
      if (dx == null || pw == null || cv == null) return false;
      const r = mulberry(seedOf(g) ^ Math.imul(g.plays + 1, 2654435761));
      const before = g.stand;
      const sim = bowlSim(before, dx, pw, cv, g.format === 'challenge', r);
      g.plays++;
      g.stand = sim.stand;
      const knocked = pop(before) - pop(sim.stand);
      if (!g.frames[from][g.frame]) g.frames[from][g.frame] = [];
      g.frames[from][g.frame].push(knocked);
      g.last = { path: sim.path, knocked: sim.knocked, stand: sim.stand, gutter: sim.gutter, by: from };
      g.fell = (g.fell || []).concat(sim.knocked);
      const foe = H().other(from);
      const { nm, trig } = H();
      if (g.rollN === 0 && knocked === 10) g.event = `STRIKE! ${nm(from)} clears the deck! ${trig('sunk', foe)}`;
      else if (knocked === 0 && sim.gutter) g.event = `Gutter ball! ${trig('bust', from)}`;
      else if (knocked === 0) g.event = `${nm(from)} left every pin standing. Ouch.`;
      else if (g.rollN === 1 && sim.stand === 0) g.event = `Spare! ${nm(from)} cleans up.`;
      else g.event = null;
      const done = (g.rollN === 0 && sim.stand === 0) || g.rollN === 1;
      if (!done) { g.rollN = 1; return true; }
      g.rollN = 0; g.stand = 1023; g.last = null; g.fell = []; // fresh rack for the next bowler
      if (g.by === g.firstBy) { // frame leader done — second bowler takes the same frame
        g.by = H().other(g.firstBy); g.turn = g.by; return true;
      }
      if (g.frame + 1 >= g.limit) {
        const sh = bowlScore(g.frames.h).at(-1) || 0, sg = bowlScore(g.frames.g).at(-1) || 0;
        g.winner = winr(sh, sg);
      } else { g.frame++; g.by = g.firstBy; g.turn = g.firstBy; }
      return true;
    },
    render(g, mine) {
      const { esc, nm } = H();
      const cums = { h: bowlScore(g.frames.h), g: bowlScore(g.frames.g) };
      const strip = k => `<div class="hmd-frames">${Array.from({ length: g.limit }, (_, i) => {
        const f = g.frames[k][i];
        const mark = !f || !f.length ? '·' : f[0] === 10 ? 'X' : (f[1] != null && f[0] + f[1] === 10 ? `${f[0]} /` : `${f[0]}${f[1] != null ? ' ' + f[1] : ''}`);
        const cur = !g.winner && k === g.by && i === g.frame;
        return `<span class="hmd-fr ${cur ? 'cur' : ''}"><b>${mark}</b><span>${cums[k][i] != null ? cums[k][i] : ''}</span></span>`;
      }).join('')}</div>`;
      const last = g.last;
      const pinEls = BPINS.map((p, i) => {
        const up = !!((g.stand >> i) & 1);
        if (up) return `<g transform="translate(${p[0]},${p[1]})"><circle cy="-2.4" r="1.5" fill="#fff"/><rect x="-1.3" y="-1" width="2.6" height="4" rx="1.1" fill="#fff"/><rect x="-1.3" y="0.6" width="2.6" height="0.7" fill="#d43a3a"/></g>`;
        const k = (g.fell || []).find(x => x.i === i);
        if (!k) return '';
        if (k.g) return `<g transform="translate(${k.x},${k.y}) rotate(90)" opacity="0.35"><rect x="-1.3" y="-1" width="2.6" height="4" rx="1.1" fill="#fff"/></g>`;
        return `<g transform="translate(${k.x},${k.y}) rotate(72)" opacity="0.55"><circle cy="-2.4" r="1.5" fill="#fff"/><rect x="-1.3" y="-1" width="2.6" height="4" rx="1.1" fill="#fff"/><rect x="-1.3" y="0.6" width="2.6" height="0.7" fill="#d43a3a"/></g>`;
      }).join('');
      const ball = last ? `<g><circle r="3.4" fill="${last.by === 'h' ? '#ff335f' : '#ffd23f'}" stroke="#7a1024" stroke-width="0.5"><animateMotion dur="1.5s" fill="freeze" path="${last.path.map((pt, i) => (i ? 'L' : 'M') + pt[0] + ' ' + pt[1]).join(' ')}"/></circle><circle r="1" cx="-1" cy="-1" fill="#ffffff" opacity="0.55"/></g>` : '';
      const oil = g.format === 'challenge' ? `<rect x="14" y="30" width="72" height="46" fill="#ffffff" opacity="0.05"/>` : '';
      const svg = `<svg viewBox="0 0 100 130" role="img" aria-label="Bowling lane with pins and ball">
        <defs><linearGradient id="hmblane" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9a45e"/><stop offset="0.6" stop-color="#b97e3c"/><stop offset="1" stop-color="#9a622c"/></linearGradient></defs>
        <rect width="100" height="130" fill="#160b12"/>
        <rect x="0" y="4" width="14" height="108" fill="#221019"/><rect x="86" y="4" width="14" height="108" fill="#221019"/>
        <rect x="14" y="4" width="72" height="108" fill="url(#hmblane)"/>
        ${oil}
        <rect x="14" y="4" width="72" height="26" fill="#3a2313" opacity="0.55"/>
        ${[0, 1, 2, 3, 4, 5, 6].map(i => `<path d="M${28 + i * 7.3} 84 L${31 + i * 7.3} 78 L${34 + i * 7.3} 84 Z" fill="#5a3018"/>`).join('')}
        <rect x="14" y="110" width="72" height="2" fill="#e8d9b8" opacity="0.8"/>
        <rect x="0" y="112" width="100" height="18" fill="#6e4220"/>
        ${[8, 16, 24, 32].map(y => `<circle cx="7" cy="${y}" r="1.1" fill="#ff8ab0" opacity="0.8"/><circle cx="93" cy="${y + 40}" r="1.1" fill="#ff8ab0" opacity="0.8"/>`).join('')}
        <g opacity="0.14" transform="translate(0,60) scale(1,-1)">${BPINS.map((p, i) => ((g.stand >> i) & 1) ? `<g transform="translate(${p[0]},${p[1]})"><circle cy="-2.4" r="1.5" fill="#fff"/><rect x="-1.3" y="-1" width="2.6" height="4" rx="1.1" fill="#fff"/></g>` : '').join('')}</g>
        ${pinEls}${ball}
      </svg>`;
      return `${CSS}${hud({ h: (cums.h.at(-1) || 0), g: (cums.g.at(-1) || 0) })}
        ${g.event ? `<p class="notice big2">${esc(g.event)}</p>` : ''}
        <p class="hmd-sub">${esc(nm('h'))} frames</p>${strip('h')}<p class="hmd-sub">${esc(nm('g'))} frames</p>${strip('g')}
        <div class="hmd-bowlwrap" ${mine && !g.winner ? 'data-hbowl="1"' : ''}>${svg}</div>
        ${mine && !g.winner ? `<p class="hmd-sub">Drag up the lane to roll — curve your swipe to spin the ball.</p>` : !g.winner ? `<p class="hmd-sub">${esc(nm(g.by))} is stepping up to bowl…</p>` : ''}`;
    },
    mark: () => '🎳',
  };

  // 🎳 custom drag input: angle + power from the swipe, spin from the swipe's curvature.
  let bowlDrag = null;
  document.addEventListener('pointerdown', e => {
    const el = e.target.closest ? e.target.closest('[data-hbowl]') : null;
    if (!el) return;
    bowlDrag = { x: e.clientX, y: e.clientY, mx: e.clientX, my: e.clientY, el };
    e.preventDefault();
  });
  document.addEventListener('pointermove', e => { if (bowlDrag) { bowlDrag.mx = e.clientX; bowlDrag.my = e.clientY; } });
  document.addEventListener('pointerup', e => {
    if (!bowlDrag) return;
    const d = bowlDrag; bowlDrag = null;
    if (!window.__hm) return;
    const r = d.el.getBoundingClientRect();
    const dx = (e.clientX - d.x) / r.width, dy = (e.clientY - d.y) / r.height;
    if (dy > -0.05) return; // must swipe up the lane
    const ex = e.clientX - d.x, ey = e.clientY - d.y;
    const len = Math.hypot(ex, ey) || 1;
    // signed perpendicular deviation of the mid-swipe sample from the straight chord → spin
    const dev = ((d.mx - d.x) * ey - (d.my - d.y) * ex) / len;
    const cv = clamp(dev / r.width, -0.5, 0.5);
    window.__hm.doAct({ a: 'mv', k: 'roll', dx: q3(clamp(dx, -0.6, 0.6)), pw: q3(clamp(-dy, 0.05, 1)), cv: q3(cv) });
  });

  // ---------- 🃏 CRAZY EIGHTS ----------
  // Hidden hands: g.hands = {h:[…], g:[…]}; view(g,k) strips the opponent's hand and the draw pile to
  // counts. Solo play hands the phone over each turn via secretTurn. 8 = wild + pick a suit, 2 = foe
  // draws 2 (+2 dare at heat), J = skip, Q = foe draws 1. First empty hand wins (any last card, not
  // just wilds). "One card left" is called. If the draw pile runs dry with discards unreshufflable
  // (≤1 card) and nothing playable, the turn passes — and if both players get stuck in succession,
  // the game ends on the lowest hand count (tie → draw), so a match can never deadloop.
  const SUITS = { h: '♥', d: '♦', c: '♣', s: '♠' };
  const e8Rank = c => c.slice(0, -1);
  const e8Suit = c => c[c.length - 1];
  function e8DrawOne(g) {
    if (!g.draw.length) {
      if (g.disc.length <= 1) return null;
      const top = g.disc.pop();
      const r = mulberry((seedOf(g) ^ (g.salt | 0) ^ Math.imul(g.resh + 1, 0x5bd1e8)) | 0);
      const pile = g.disc;
      for (let i = pile.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [pile[i], pile[j]] = [pile[j], pile[i]]; }
      g.draw = pile; // shuffled discards become the new draw pile
      g.disc = [top];
      g.resh++;
    }
    return g.draw.pop() || null;
  }
  function e8ForceDraw(g, k, n) {
    let got = 0;
    for (let i = 0; i < n; i++) { const c = e8DrawOne(g); if (!c) break; g.hands[k].push(c); got++; }
    return got;
  }
  const e8 = {
    name: 'Crazy Eights', emoji: '🃏',
    desc: 'Match suit or rank. 2s and Queens make them draw, 8s go wild. First empty hand wins.',
    secretTurn: g => g.pend8 || g.turn,
    init(g) {
      g.salt = H().rnd(0x7fffffff); // host-only salt: the guest cannot rebuild the deal from the public game id
      const r = mulberry(seedOf(g) ^ g.salt ^ 0xdec1a);
      const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
      const deck = [];
      for (const s of ['h', 'd', 'c', 's']) for (const rk of ranks) deck.push(rk + s);
      for (let i = deck.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [deck[i], deck[j]] = [deck[j], deck[i]]; }
      const n = fmt(g, 6, 7, 8);
      g.hands = { h: deck.splice(-n), g: deck.splice(-n) };
      let top = deck.pop();
      while (top && e8Rank(top) === '8') { deck.unshift(top); top = deck.pop(); }
      g.draw = deck; g.disc = [top]; g.suit = e8Suit(top);
      g.pend8 = null; g.drew = 0; g.event = null; g.resh = 0; g.stuckFor = null;
    },
    move(g, from, m) {
      if (g.winner) return false;
      const foe = H().other(from);
      const { nm, trig } = H();
      const lvl = (H().S && H().S.lvl) || 0;
      if (m.k === 'suit') {
        if (g.pend8 !== from || !['h', 'd', 'c', 's'].includes(m.val)) return false;
        g.suit = m.val; g.pend8 = null; g.drew = 0; g.stuckFor = null;
        g.event = `${nm(from)} calls ${SUITS[m.val]} as the wild suit.`;
        g.turn = foe;
        return true;
      }
      if (from !== g.turn || g.pend8) return false;
      if (m.k === 'draw') {
        if (g.drew) return false;
        const c = e8DrawOne(g);
        if (!c) {
          // Pile dry and discards can't be reshuffled. If both players get stuck in succession,
          // resolve on the lowest hand count (closest to going out) — the game must always end.
          if (g.stuckFor === foe) {
            const hh = g.hands.h.length, gg = g.hands.g.length;
            g.winner = hh === gg ? 'draw' : (hh < gg ? 'h' : 'g');
            g.event = `No cards left and nothing playable — lowest hand wins! (${nm('h')} ${hh} · ${nm('g')} ${gg})`;
            return true;
          }
          g.stuckFor = from;
          g.event = 'No cards left to draw — the turn passes.';
          g.turn = foe;
          return true;
        }
        g.stuckFor = null;
        g.hands[from].push(c); g.drew = 1;
        g.event = `${nm(from)} draws a card — play it or pass.`;
        return true;
      }
      if (m.k === 'pass') {
        if (!g.drew) return false;
        g.drew = 0; g.stuckFor = null; g.turn = foe; g.event = `${nm(from)} keeps the card and passes.`;
        return true;
      }
      if (m.k === 'play') {
        const i = m.i | 0;
        const card = g.hands[from] && g.hands[from][i];
        if (!card) return false;
        const top = g.disc[g.disc.length - 1];
        const rank = e8Rank(card), suit = e8Suit(card);
        if (rank !== '8' && suit !== g.suit && rank !== e8Rank(top)) return false;
        g.hands[from].splice(i, 1);
        g.disc.push(card);
        g.stuckFor = null;
        const ev = [];
        if (rank === '8') {
          if (g.hands[from].length) { g.pend8 = from; ev.push(`${nm(from)} plays a wild 8 — pick a suit!`); }
        } else {
          g.suit = suit;
          if (rank === '2') {
            const got = e8ForceDraw(g, foe, 2);
            ev.push(`+2! ${nm(foe)} draws ${got === 2 ? 'two cards' : got === 1 ? 'one — the pile ran dry' : 'nothing — the pile ran dry'}.` + (lvl >= 2 ? ` ${trig('bust', foe)}` : ''));
          } else if (rank === 'Q') {
            const got = e8ForceDraw(g, foe, 1);
            ev.push(`Queen! ${nm(foe)} draws ${got ? 'one' : 'nothing — the pile ran dry'}.`);
          } else if (rank === 'J') {
            ev.push(`Skip! ${nm(foe)} misses a turn.`);
          }
        }
        if (!g.hands[from].length) { // any last card wins — not just wilds
          g.winner = from; g.pend8 = null;
          g.event = `${nm(from)} played their last card! 🃏`;
          return true;
        }
        if (g.hands[from].length === 1) ev.push(`🔔 ${nm(from)} has ONE card left!`);
        g.event = ev.join(' ') || null;
        if (!g.pend8 && rank !== 'J') { g.turn = foe; g.drew = 0; }
        else g.drew = 0;
        return true;
      }
      return false;
    },
    view(g, k) {
      const foe = H().other(k);
      if (Array.isArray(g.hands && g.hands[foe])) g.hands[foe] = g.hands[foe].map(() => null);
      if (Array.isArray(g.draw)) g.draw = g.draw.map(() => null);
      delete g.salt;
    },
    render(g, mine) {
      const { esc, nm, me } = H();
      const foe = H().other(me);
      const myHand = (g.hands[me] || []).map(c => c).filter(c => c);
      const foeCount = (g.hands[foe] || []).length;
      const top = g.disc[g.disc.length - 1];
      const topRank = top ? e8Rank(top) : '';
      const topSuit = top ? e8Suit(top) : 'h';
      const picking = g.pend8 && g.pend8 === me;
      const canAct = mine && !g.winner;
      const playable = c => e8Rank(c) === '8' || e8Suit(c) === g.suit || (top && e8Rank(c) === topRank);
      const cards = myHand.map((c, i) => {
        const rk = e8Rank(c), su = e8Suit(c);
        const ok = !g.winner && !g.pend8 && playable(c);
        return `<button class="hmd-card s${su} ${ok ? 'play' : ''}" ${ok && canAct ? `data-a="mv" data-k="play" data-i="${i}"` : 'disabled'}><b>${esc(rk)}</b><span>${SUITS[su]}</span></button>`;
      }).join('');
      const backs = '<i class="hmd-card hmd-back"></i>'.repeat(Math.min(foeCount, 21)) + (foeCount > 21 ? `<span class="hmd-sub">+${foeCount - 21}</span>` : '');
      const suitPick = picking ? `<div class="seg">${Object.entries(SUITS).map(([k, gl]) => `<button class="chip" data-a="mv" data-k="suit" data-val="${k}">${gl} ${k === 'h' ? 'Hearts' : k === 'd' ? 'Diamonds' : k === 'c' ? 'Clubs' : 'Spades'}</button>`).join('')}</div>` : '';
      const dry = !g.draw.length && g.disc.length <= 1;
      return `${CSS}
        ${g.event ? `<p class="notice big2">${esc(g.event)}</p>` : ''}
        <p class="hmd-sub">${esc(nm(foe))} · ${foeCount} card${foeCount === 1 ? '' : 's'}</p>
        <div class="hmd-ehand">${backs}</div>
        <div class="hmd-felt">
          <div class="hmd-piles">
            <div class="hmd-card s${topSuit}" style="outline:3px solid #ffd23f"><b>${esc(topRank)}</b><span>${SUITS[topSuit]}</span></div>
            <div style="text-align:center"><span class="hmd-suit s${g.suit}">Suit: ${SUITS[g.suit]}</span><br>
            ${canAct && !g.pend8 && !g.drew ? `<button class="chip" data-a="mv" data-k="draw">${dry ? 'Pass · pile is dry' : `Draw · ${g.draw.length} left`}</button>` : `<span class="hmd-legend">${dry ? 'pile is dry' : `${g.draw.length} in the pile`}</span>`}</div>
          </div>
          ${suitPick}
          ${canAct && g.drew && !g.pend8 ? '<button class="chip" data-a="mv" data-k="pass">Pass turn</button>' : ''}
          <div class="hmd-cards">${cards || '<span class="hmd-legend">No cards in hand</span>'}</div>
        </div>
        ${picking ? `<p class="hmd-sub">You played a wild — pick the next suit.</p>` : canAct && !g.drew ? `<p class="hmd-sub">Your hand — tap a glowing card to play, or draw.</p>` : canAct ? `<p class="hmd-sub">You drew — play a card or pass.</p>` : ''}
        <p class="hmd-legend">If the pile runs dry with nothing playable, the turn passes — if you're both stuck, the lowest hand wins.</p>`;
    },
    mark: () => '🃏',
  };

  // ---------- ⚡ GAUNTLET RUSH ----------
  // Best-of micro duels (quick 5 / classic 7 / challenge 7, harder). Each round is one seeded
  // 10-second micro challenge: the challenger sets a score, the opponent must beat it (ties go to
  // the challenger). Every loss steps the loser up the heat strip and fires a bust dare at Hot+,
  // and the loser sets the next round's score.
  const GAUNT_NAMES = ['⚡ Green light', '🎯 Stop the bar', '💪 Tap sprint', '⏱️ Hold 3s', '🏁 GO tap', '👀 Pair match', '🎲 Higher or lower'];
  function gauntParams(g, round) {
    const r = mulberry(seedOf(g) ^ Math.imul(round + 1, 2654435761) ^ 0x9a17);
    const ch = g.format === 'challenge';
    const micro = round % 7;
    const p = { micro, dur: 10 };
    if (micro === 0) p.T = q3(0.32 + r() * 0.38);
    else if (micro === 1) { p.dur = ch ? 4.5 : 6; p.T = q3(0.22 + r() * 0.56); p.w = q3(ch ? 0.035 + r() * 0.02 : 0.05 + r() * 0.035); }
    else if (micro === 4) p.T = q3(0.3 + r() * 0.45);
    else if (micro === 5) {
      const pool = ['🍒', '🍋', '🍇', '🍑', '🍉', '🌶️', '🍓', '🥝', '🍍', '🥭', '💣', '🍎'];
      p.pairs = Array.from({ length: 8 }, () => {
        const a = pool[(r() * pool.length) | 0];
        let b = a; while (b === a) b = pool[(r() * pool.length) | 0];
        return { a, b };
      });
      const n = ch ? 1 : 2, mw = [];
      while (mw.length < n) { const i = 1 + ((r() * 7) | 0); if (!mw.includes(i)) mw.push(i); }
      mw.forEach(i => { p.pairs[i].b = p.pairs[i].a; });
    } else if (micro === 6) {
      p.seq = Array.from({ length: 10 }, () => 1 + ((r() * 13) | 0));
    }
    return p;
  }
  const gaunt = {
    name: 'Gauntlet Rush', emoji: '⚡',
    desc: 'Micro-duel gauntlet — set a score, watch them try to beat it. Losers heat up.',
    init(g) {
      g.totR = fmt(g, 5, 7, 7);
      g.need = fmt(g, 3, 4, 4);
      g.wins = { h: 0, g: 0 }; g.heat = { h: 0, g: 0 };
      g.round = 0; g.rounds = []; g.dare = null; g.first = null; g.second = false;
      g.event = null;
      g.p = gauntParams(g, 0);
      g.attempt = { p: g.turn, t0: Date.now(), closed: false, taps: 0, gi: 0, n: null, d: '' };
    },
    move(g, from, m) {
      if (g.winner) return false;
      const A = g.attempt, P = g.p;
      if (!A || A.closed || from !== g.turn) return false;
      const close = (n, d) => {
        A.closed = true; A.n = n; A.d = d;
        const { nm, trig } = H();
        const lvl = (H().S && H().S.lvl) || 0;
        if (!g.second) {
          g.first = { p: from, n, d };
          g.second = true;
          const foe = H().other(from);
          g.turn = foe;
          g.attempt = { p: foe, t0: Date.now(), closed: false, taps: 0, gi: 0, n: null, d: '' };
          g.event = `${nm(from)} set the bar: ${d}. ${nm(foe)}, beat it!`;
        } else {
          const winner = n > g.first.n ? from : g.first.p;
          const loser = H().other(winner);
          g.rounds.push({ w: winner, s1: g.first.d, s2: d });
          g.wins[winner]++;
          g.heat[loser] = Math.min(9, g.heat[loser] + 1);
          g.dare = loser;
          g.event = `Round ${g.round + 1}: ${nm(winner)} takes it! (${g.first.d} vs ${d})` + (lvl >= 2 ? ` 😈 ${trig('bust', loser)}` : '');
          if (g.wins[winner] >= g.need) { g.winner = winner; return; }
          g.round++;
          g.p = gauntParams(g, g.round);
          g.first = null; g.second = false;
          g.turn = loser;
          g.attempt = { p: loser, t0: Date.now(), closed: false, taps: 0, gi: 0, n: null, d: '' };
        }
      };
      if (m.k === 'hold' && P.micro === 3) {
        const ms = Math.round(+m.ms);
        if (!Number.isFinite(ms) || ms < 1 || ms > 20000) return false;
        const off = Math.abs(ms - 3000);
        close(Math.max(0, 1000 - Math.round(off / 12)), `${(ms / 1000).toFixed(2)}s hold`);
        return true;
      }
      if (m.k === 'guess' && P.micro === 6) {
        if (!['hi', 'lo'].includes(m.val)) return false;
        const cur = P.seq[A.gi], nxt = P.seq[A.gi + 1];
        if (nxt == null) return false;
        const ok = m.val === 'hi' ? nxt > cur : nxt < cur;
        if (ok) {
          A.gi++;
          if (A.gi >= P.seq.length - 1) close(A.gi, `perfect run — ${A.gi} in a row`);
          return true;
        }
        close(A.gi, `streak of ${A.gi}`);
        return true;
      }
      if (m.k === 'done' && (P.micro === 2 || P.micro === 5)) {
        close(P.micro === 2 ? A.taps : 0, P.micro === 2 ? `${A.taps} taps` : 'no match tapped');
        return true;
      }
      if (m.k === 'tap' && [0, 1, 2, 4, 5].includes(P.micro)) {
        const f = numf(m.f, 0, 1.05);
        if (f == null) return false;
        if (P.micro === 2) {
          if (f < 1) { A.taps++; return true; }
          close(A.taps, `${A.taps} taps`);
          return true;
        }
        if (P.micro === 0 || P.micro === 4) {
          if (f < P.T - 0.004) { close(-999, P.micro === 0 ? 'False start! 🚫' : 'Jumped the gun! 🚫'); return true; }
          const ms = Math.max(0, Math.round((f - P.T) * P.dur * 1000));
          close(1000 - Math.min(999, ms), `${(ms / 1000).toFixed(2)}s ${P.micro === 0 ? 'reaction' : 'after GO'}`);
          return true;
        }
        if (P.micro === 1) {
          const dd = Math.abs(f - P.T);
          if (dd <= P.w) close(2000 - Math.round(dd * 10000), `🎯 ${(dd * 100).toFixed(1)}% off centre`);
          else close(Math.max(0, 1000 - Math.round(dd * 10000)), `missed by ${(dd * 100).toFixed(0)}%`);
          return true;
        }
        // micro 5: pair match
        const idx = Math.min(7, Math.floor(f * 8));
        const pr = P.pairs[idx];
        if (pr.a === pr.b) close(1000 - idx * 40, `spotted the pair! 👀`);
        else close(0, 'tapped a mismatch ❌');
        return true;
      }
      return false;
    },
    readMove(a, app) {
      if (a.k !== 'tap') return;
      const S = window.__hm && window.__hm.S;
      const P = S && S.g && S.g.p, A = S && S.g && S.g.attempt;
      if (!P || !A || A.closed) return;
      if (P.micro === 2) { a.f = q3(clamp((Date.now() - A.t0) / (P.dur * 1000), 0, 1.05)); return; }
      const el = app.querySelector('[data-t0]');
      if (!el) return;
      const t0 = +(el.dataset.t0 || 0), dur = +(el.dataset.dur || 10);
      if (!t0) return;
      a.f = q3(clamp((Date.now() - t0) / (dur * 1000), 0, 1.05));
    },
    render(g, mine) {
      const { esc, nm, me } = H();
      const A = g.attempt, P = g.p;
      const dots = Array.from({ length: g.totR }, (_, i) => {
        const r = g.rounds[i];
        const cls = r ? (r.w === 'h' ? 'dh' : 'dg') : i === g.round && !g.winner ? 'cur' : '';
        return `<span class="hmd-dot ${cls}"></span>`;
      }).join('');
      const heatRow = `<div class="hmd-heat">${players.map(k => `<span>${esc(nm(k))} ${'🔥'.repeat(Math.min(g.heat[k], 5)) || '·'}</span>`).join('')}</div>`;
      const acting = mine && !g.winner && A && !A.closed;
      let challenge = '';
      if (acting) {
        const now = Date.now();
        const neg = -clamp((now - (P.micro === 2 ? A.t0 : now)) / 1000, 0, P.dur);
        const delay = P.micro === 2 ? `${neg}s` : '0s';
        const t0Attr = P.micro === 2 ? A.t0 : now;
        const track = `<div class="hmd-track" data-t0="${t0Attr}" data-dur="${P.dur}"><i class="hmd-fill" style="animation:hmd-fill ${P.dur}s linear ${delay} forwards"></i></div>`;
        const tapBtn = `<button class="btn" data-a="mv" data-k="tap" style="touch-action:none">TAP!</button>`;
        if (P.micro === 0) {
          challenge = `<p class="hmd-sub">Watch the bar — TAP the moment it turns green.</p>
            <div class="hmd-track" data-t0="${t0Attr}" data-dur="${P.dur}"><i class="hmd-fill" style="animation:hmd-fill ${P.dur}s linear ${delay} forwards"></i><i class="hmd-green" style="animation:hmd-gagreen ${P.dur}s step-end ${delay} forwards"></i></div>
            <style>@keyframes hmd-gagreen{0%{opacity:0}${Math.round(P.T * 100)}%{opacity:1}100%{opacity:1}}</style>
            ${tapBtn}`;
        } else if (P.micro === 1) {
          challenge = `<p class="hmd-sub">Stop the bar inside the green zone — closer to the centre is better.</p>
            <div class="hmd-track" data-t0="${now}" data-dur="${P.dur}"><i class="hmd-zone" style="left:${(P.T - P.w) * 100}%;width:${P.w * 200}%"></i><i class="hmd-fill" style="animation:hmd-fill ${P.dur}s linear forwards"></i></div>${tapBtn}`;
        } else if (P.micro === 2) {
          challenge = `<p class="hmd-sub">Tap like crazy for 10 seconds — your last tap ends it.</p>${track}
            <button class="hmd-pad" data-a="mv" data-k="tap">TAP TAP TAP!</button>
            <p class="hmd-sub">Taps so far: <b>${A.taps}</b></p>
            <button class="btn ghost" data-a="mv" data-k="done">Finish</button>`;
        } else if (P.micro === 3) {
          challenge = `<p class="hmd-sub">Press and hold for exactly 3 seconds, then release.</p>
            <button class="hmd-pad" data-hhold="1">HOLD…</button>`;
        } else if (P.micro === 4) {
          challenge = `<p class="hmd-sub">Wait for GO — then tap as fast as you can. Early taps lose the attempt.</p>
            <div style="position:relative;height:90px" data-t0="${now}" data-dur="${P.dur}">
              <div class="hmd-bigmsg" style="animation:hmd-waitk ${P.dur}s step-end forwards">${esc(nm(me))}, steady…</div>
              <div class="hmd-bigmsg" style="animation:hmd-gok ${P.dur}s step-end forwards">GO!</div>
            </div>${tapBtn}
            <style>@keyframes hmd-waitk{0%{opacity:1}${Math.round(P.T * 100)}%{opacity:0}100%{opacity:0}}@keyframes hmd-gok{0%{opacity:0}${Math.round(P.T * 100)}%{opacity:1}100%{opacity:1}}</style>`;
        } else if (P.micro === 5) {
          const layers = P.pairs.map((pr, i) => `<div class="hmd-pair" style="animation:hmd-l${i} ${P.dur}s step-end forwards"><span>${pr.a}</span><span>${pr.b}</span></div>`).join('');
          challenge = `<p class="hmd-sub">Tap when the two emoji MATCH. Wrong tap ends the attempt.</p>
            <div class="hmd-pairs" data-t0="${now}" data-dur="${P.dur}">${layers}</div><div class="hmd-gauntbtns">${tapBtn}<button class="btn ghost" data-a="mv" data-k="done">No match coming</button></div>`;
        } else {
          const cur = P.seq[A.gi];
          challenge = `<p class="hmd-sub">Higher or lower than ${cur}? Build the longest streak you can.</p>
            <div class="symrow"><span>${cur}</span></div>
            <div class="hmd-gauntbtns"><button class="btn" data-a="mv" data-k="guess" data-val="hi">⬆️ Higher</button><button class="btn ghost" data-a="mv" data-k="guess" data-val="lo">⬇️ Lower</button></div>
            <p class="hmd-sub">Streak: <b>${A.gi}</b></p>`;
        }
      }
      const status = g.winner ? '' : acting
        ? `${g.second ? `Beat ${esc(nm(g.first.p))}'s <b>${esc(g.first.d)}</b> to take the round` : 'Set the score to beat'} · ${GAUNT_NAMES[P.micro]}`
        : `<p class="hmd-sub">${esc(nm(g.turn))} is playing ${GAUNT_NAMES[P.micro]}…</p>`;
      return `${CSS}
        ${g.event ? `<p class="notice big2">${esc(g.event)}</p>` : ''}
        <div class="hmd-dotrow">${dots}</div>${heatRow}
        ${g.dare && !g.winner ? `<p class="hmd-sub">😈 ${esc(nm(g.dare))}'s next dare gets spicier.</p>` : ''}
        ${acting ? `<p class="hmd-sub">${status}</p>${challenge}` : status}`;
    },
    mark: () => '⚡',
  };

  // ⚡ custom hold input for the "hold exactly 3s" micro.
  let gauntHold = 0, gauntHolding = false;
  document.addEventListener('pointerdown', e => {
    const el = e.target.closest ? e.target.closest('[data-hhold]') : null;
    if (!el) return;
    gauntHolding = true; gauntHold = Date.now();
    e.preventDefault();
  });
  document.addEventListener('pointerup', () => {
    if (!gauntHolding) return;
    gauntHolding = false;
    if (!window.__hm) return;
    const ms = Math.round(clamp(Date.now() - gauntHold, 1, 20000));
    window.__hm.doAct({ a: 'mv', k: 'hold', ms });
  });

  window.HM_GAMES6 = { arch, bowl, e8, gaunt };
})();
