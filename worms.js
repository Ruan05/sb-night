// Hot Moves: Wiggle Wars (Worms-style artillery, original build). Loaded before game.js.
(function () {
  const H = () => window.HM;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mulberry = seed => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const N = (v, d) => { const n = Number(v); return Number.isFinite(n) ? n : d; };
  const r3 = v => Math.round(v * 1e3) / 1e3, r4 = v => Math.round(v * 1e4) / 1e4;
  // ======================= WIGGLE WARS (Worms-style artillery) =======================
  const WN = 240, WAT = 0.93, WGR = 0.00045, SAMPLE = 4, KK = ['h', 'g'], PER = 3;
  // Weapons: R crater radius, D max damage, n starting ammo (-1 = unlimited)
  const WP = {
    baz: { e: '🚀', l: 'Bazooka', n: -1, R: 0.09, D: 50, wind: 1, aim: 1 },
    gren: { e: '💣', l: 'Grenade', n: -1, R: 0.082, D: 50, fuse: 360, aim: 1 },
    clus: { e: '🎆', l: 'Cluster', n: 2, R: 0.07, D: 35, split: 1, aim: 1 },
    shot: { e: '🔫', l: 'Shotgun', n: -1, R: 0.025, D: 25, aim: 1 },
    uzi: { e: '💨', l: 'Uzi burst', n: 2, burst: 1, aim: 1 },
    air: { e: '✈️', l: 'Airstrike', n: 1, R: 0.055, D: 30, tap: 1 },
    sheep: { e: '🐑', l: 'Sheep', n: 1, R: 0.085, D: 60, sheep: 1, aim: 1 },
    tele: { e: '🌀', l: 'Teleport', n: 1, tap: 1 },
    dyn: { e: '🧨', l: 'Dynamite', n: 1, R: 0.095, D: 70, fuse: 240, drop: 1, tap: 1 },
    mine: { e: '⚫', l: 'Mine', n: 2, tap: 1, mine: 1 },
    love: { e: '💋', l: 'Love Bomb', n: 2, R: 0.055, D: 25, split: 1, love: 1, aim: 1 },
  };
  const WK = Object.keys(WP), isW = w => WK.includes(w);
  const NAMES = ['Sir Wiggles', 'Captain Tease', 'Lil Squirm', 'Saucy Noodle', 'Wriggly Bits', 'Mr Wobble', 'Slinky Minx', 'Hot Noodle', 'Booty Worm', 'Nibbles', 'Spicy Spaghetti', 'Lady Slither'];
  function wTerrain(rand, challenge) {
    const ph = [rand() * 6, rand() * 6, rand() * 6], t = [];
    for (let i = 0; i < WN; i++) { const x = i / WN; t.push(0.55 + (challenge ? Math.sin(x * 25) * 0.08 : 0) + Math.sin(x * 6 + ph[0]) * 0.1 + Math.sin(x * 13 + ph[1]) * 0.05 + Math.sin(x * 29 + ph[2]) * 0.02 + (x < 0.04 || x > 0.96 ? 0.3 : 0)); }
    return t;
  }
  const gAt = (T, x) => T[clamp(Math.floor(x * WN), 0, WN - 1)];
  function carve(T, bx, by, R) {
    for (let i = 0; i < WN; i++) { const dx = (i + 0.5) / WN - bx; if (Math.abs(dx) < R) { const low = by + Math.sqrt(R * R - dx * dx); if (T[i] < low) T[i] = Math.min(1.2, low); } }
  }
  // Launch velocity for an aimed shot (shared by the host sim and the aiming preview).
  const launch = (wpn, ang, pow) => (wpn === 'shot' ? [Math.cos(ang) * 0.02, Math.sin(ang) * 0.02] : [Math.cos(ang) * pow * 0.03, Math.sin(ang) * pow * 0.03]);
  function stepProj(p, wind) { if (p.k !== 'shot') p.vy += WGR; if (p.wind) p.vx += wind * 0.00002; p.x += p.vx; p.y += p.vy; }
  // Host-only simulation: projectiles + worm physics (knockback slide, fall damage, drowning). Never mutates Wd.
  function wSim(Wd, act, rand) {
    const T = Wd.t.slice(), worms = JSON.parse(JSON.stringify(Wd.worms)), wat = N(Wd.wat, WAT);
    const k = Wd.turn, me = worms[k][Wd.wi[k]];
    const flat = []; KK.forEach(kk => worms[kk].forEach((w, i) => flat.push({ w, kk, i })));
    flat.forEach(o => { o.w.vx = 0; o.w.vy = 0; o.w.air = 0; o.w.top = o.w.y; });
    const mines = (Array.isArray(Wd.mines) ? Wd.mines : []).map(m => ({ x: N(m[0], 0.5), y: N(m[1], 0.6), arm: N(m[2], 0) | 0 }));
    const barrels = (Array.isArray(Wd.barrels) ? Wd.barrels : []).map(b => ({ x: N(b[0], 0.5), y: N(b[1], 0.6) }));
    const P = [], booms = [], hurt = {}, frames = [], deaths = [];
    const add = (o) => P.push(Object.assign({ fuse: 1e9, age: 0 }, o));
    if (act.k === 'fire') {
      const wp = WP[act.w];
      if (wp.burst) { // uzi: a flat burst of pellets
        for (let j = 0; j < 8; j++) add({ k: 'uzi', x: me.x, y: me.y - 0.04, vx: Math.cos(act.ang) * 0.052 + (rand() - 0.5) * 0.005, vy: Math.sin(act.ang) * 0.052 + (rand() - 0.5) * 0.007, R: 0.013, D: 3, fuse: 1e9, own: 1, delay: j * 4 });
      } else {
        const [vx, vy] = launch(act.w, act.ang, act.pow);
        add({ k: act.w, x: me.x, y: me.y - 0.04, vx, vy, R: wp.R, D: wp.D, wind: wp.wind, fuse: wp.fuse || (wp.sheep ? 480 : 1e9), split: wp.split, love: wp.love, sheep: wp.sheep, own: 1 });
      }
    } else if (act.k === 'air') {
      for (let j = 0; j < 4; j++) add({ k: 'air', x: clamp(act.x + (j - 1.5) * 0.035, 0, 1), y: -0.05 - j * 0.04, vx: Wd.wind * 0.0001, vy: 0.004, R: WP.air.R, D: WP.air.D });
    } else if (act.k === 'dyn') { // dropped at the worm's feet: big blast, so it sprints away
      add({ k: 'dyn', x: me.x, y: me.y - 0.02, vx: 0, vy: 0.001, R: WP.dyn.R, D: WP.dyn.D, fuse: WP.dyn.fuse, own: 1 });
    } else if (act.k === 'minedet') { // a worm stepped on an armed mine
      const mx = clamp(N(act.x, 0.5), 0.02, 0.98);
      for (let mi = mines.length - 1; mi >= 0; mi--) if (Math.abs(mines[mi].x - mx) < 0.01) mines.splice(mi, 1);
      add({ k: 'boom', x: mx, y: gAt(T, mx), vx: 0, vy: 0, R: 0.055, D: 45, fuse: 1 });
    } else if (act.k === 'jump') { me.air = 1; me.top = me.y; me.vx = act.d * 0.0035; me.vy = -0.008; }
    function explode(p) {
      booms.push([frames.length, r3(p.x), r3(p.y), p.R, p.love ? 1 : 0]);
      carve(T, p.x, p.y, p.R);
      const DR = p.R * 1.6;
      for (const o of flat) {
        const w = o.w; if (!w.alive) continue;
        const dx = w.x - p.x, d = Math.hypot(dx, w.y - 0.015 - p.y); if (d >= DR) continue;
        const dmg = Math.max(1, Math.round(p.D * (1 - d / DR))); w.hp -= dmg;
        const key = o.kk + o.i; hurt[key] = hurt[key] || [o.kk, o.i, 0, 0]; hurt[key][2] += dmg; if (p.love) hurt[key][3] = 1;
        const f = (DR - d) / DR * p.D / 50; w.air = 1; w.top = Math.min(w.top, w.y);
        w.vx += Math.sign(dx || 1) * 0.006 * f; w.vy -= 0.006 * f;
      }
      // barrels chain-detonate; armed mines get triggered
      for (let bi = barrels.length - 1; bi >= 0; bi--) {
        const b = barrels[bi];
        if (Math.hypot(b.x - p.x, b.y - p.y) < p.R * 2.1) { barrels.splice(bi, 1); add({ k: 'boom', x: b.x, y: b.y - 0.01, vx: 0, vy: 0, R: 0.075, D: 45, fuse: 18, own: 1 }); }
      }
      for (let mi = mines.length - 1; mi >= 0; mi--) {
        const m = mines[mi];
        if (m.arm <= 0 && Math.hypot(m.x - p.x, m.y - p.y) < p.R * 1.9) { mines.splice(mi, 1); add({ k: 'boom', x: m.x, y: m.y, vx: 0, vy: 0, R: 0.055, D: 45, fuse: 25, own: 1 }); }
      }
      if (p.split) for (let j = 0; j < 4; j++) add({ k: p.love ? 'lovelet' : 'let', x: p.x, y: p.y - 0.01, vx: (j - 1.5) * 0.0035 + (rand() - 0.5) * 0.002, vy: -0.008 - rand() * 0.004, R: p.love ? 0.03 : 0.035, D: p.love ? 15 : 20, love: p.love, fuse: 1e9 });
    }
    for (let s = 0; s < 2400; s++) {
      for (const p of P.slice()) {
        if (p.delay > 0) { p.delay--; continue; }
        stepProj(p, Wd.wind); p.age++; p.fuse--;
        let gone = p.x < -0.05 || p.x > 1.05 || p.y > 1.05 || (p.y >= wat && p.y < gAt(T, p.x));
        let hitW = false;
        if (p.k !== 'gren' && p.k !== 'dyn') for (const o of flat) if (o.w.alive && !(o.w === me && p.own && p.age < 12) && (o.w.x - p.x) ** 2 + (o.w.y - 0.015 - p.y) ** 2 < 0.0004) hitW = true;
        const hitT = p.y >= gAt(T, p.x) && p.x >= 0 && p.x <= 1;
        if (!gone && (hitT || hitW)) {
          if (p.k === 'gren') { p.y = gAt(T, p.x) - 0.002; p.vy = -Math.abs(p.vy) * 0.45; p.vx *= 0.7; }
          else if (p.k === 'sheep') {
            if (hitW || ++p.b > 4) { explode(p); gone = true; }
            else { p.y = gAt(T, p.x) - 0.002; p.vy = -Math.abs(p.vy) * 0.5 - 0.002; p.vx *= 0.92; }
          }
          else if (p.k === 'dyn') { p.y = gAt(T, p.x) - 0.002; p.vx = 0; p.vy = 0; }
          else { explode(p); gone = true; }
        }
        if (!gone && p.fuse <= 0) { explode(p); gone = true; }
        if (gone) P.splice(P.indexOf(p), 1);
      }
      // dynamite auto-retreat: the dropper sprints away from the blast
      const dynP = P.find(q => q.k === 'dyn' && q.own);
      if (dynP && me.alive) { me.vx = Math.sign(me.x - dynP.x || 1) * 0.0055; me.vy = Math.min(me.vy, 0.0005); }
      // armed mines go off when a worm crawls over them
      for (let mi = mines.length - 1; mi >= 0; mi--) {
        const m = mines[mi]; if (m.arm > 0) continue;
        for (const o of flat) {
          const w = o.w; if (!w.alive) continue;
          if ((w.x - m.x) ** 2 + (w.y - m.y) ** 2 < 0.0009) { mines.splice(mi, 1); add({ k: 'boom', x: m.x, y: m.y, vx: 0, vy: 0, R: 0.055, D: 45, fuse: 8, own: 1 }); break; }
        }
      }
      // worm physics
      let moving = false;
      for (const { w } of flat) {
        if (!w.alive) continue;
        const gy = gAt(T, w.x);
        if (!w.air && gy > w.y + 0.004) { w.air = 1; w.top = w.y; }
        if (w.air) {
          w.vy += WGR; w.x = clamp(w.x + w.vx, 0.01, 0.99); w.y += w.vy; w.top = Math.min(w.top, w.y);
          if (w.x <= 0.01 || w.x >= 0.99) w.vx = -w.vx * 0.3;
          const g2 = gAt(T, w.x);
          if (w.y >= g2) {
            const drop = g2 - w.top; w.y = g2; w.air = 0; w.vy = 0; w.vx *= 0.6;
            if (drop > 0.09) { const dmg = Math.round((drop - 0.09) * 220); if (dmg > 0) { w.hp -= dmg; w.fall = (w.fall | 0) + dmg; } }
          }
          moving = true;
        } else if (Math.abs(w.vx) > 0.0003) { // slide along the ground
          const nx = clamp(w.x + w.vx, 0.01, 0.99), ng = gAt(T, nx);
          if (ng < w.y - 0.02) w.vx = 0; else { w.x = nx; if (ng > w.y + 0.004) { w.air = 1; w.top = w.y; } else w.y = ng; }
          w.vx *= 0.9; moving = true;
        } else { w.vx = 0; w.y = gy; }
        if (w.y >= wat) { w.alive = false; w.hp = 0; w.drown = 1; w.air = 0; }
      }
      if (dynP && me.alive) moving = true; // keep the sim alive while the fuse burns
      if (s % SAMPLE === 0) frames.push([P.map(p => [r3(p.x), r3(p.y), p.love ? 1 : 0, p.k === 'sheep' ? 's' : p.k === 'dyn' ? 'd' : p.k === 'boom' ? 'b' : p.k === 'uzi' ? 'u' : p.k === 'air' ? 'a' : 0]), moving ? flat.map(o => [r3(o.w.x), r3(o.w.y)]) : 0]);
      if (!P.length && !moving && s > 2) break;
    }
    for (const o of flat) {
      const w = o.w;
      if (w.alive) { w.y = gAt(T, w.x); if (w.y >= wat) { w.alive = false; w.drown = 1; } else if (w.hp <= 0) w.alive = false; }
      if (!w.alive && Wd.worms[o.kk][o.i].alive) deaths.push([o.kk, o.i, w.drown ? 'd' : 'k']);
      if (!w.alive) w.hp = 0;
      w.hp = Math.max(0, Math.round(w.hp)); delete w.vx; delete w.vy; delete w.air; delete w.top; delete w.drown;
    }
    const fallen = flat.filter(o => o.w.fall).map(o => [o.kk, o.i, o.w.fall]); flat.forEach(o => delete o.w.fall);
    return { T, worms, frames, booms, hurt: Object.values(hurt), fallen, deaths, mines: mines.map(m => [r3(m.x), r3(m.y), m.arm | 0]), barrels: barrels.map(b => [r3(b.x), r3(gAt(T, b.x))]) };
  }
  // Coerce a peer-supplied state into numbers/booleans only (names never come from the wire).
  function cleanW(d) {
    if (!d || typeof d !== 'object' || !Array.isArray(d.t) || !d.worms) return null;
    const worms = {};
    for (const kk of KK) {
      const a = Array.isArray(d.worms[kk]) ? d.worms[kk] : [];
      worms[kk] = Array.from({ length: PER }, (_, i) => { const w = a[i] || {}; return { x: clamp(N(w.x, 0.5), 0, 1), y: clamp(N(w.y, 0.5), -1, 1.5), hp: clamp(Number(w.hp) | 0, 0, 999), alive: !!w.alive }; });
    }
    const ammo = {};
    for (const kk of KK) { ammo[kk] = {}; for (const w of WK) ammo[kk][w] = clamp(N(d.ammo && d.ammo[kk] && d.ammo[kk][w], WP[w].n) | 0, -1, 9); }
    return {
      t: Array.from({ length: WN }, (_, i) => clamp(N(d.t[i], 0.6), 0, 1.2)), worms, ammo,
      turn: d.turn === 'g' ? 'g' : 'h', wi: { h: clamp(N(d.wi && d.wi.h, 0) | 0, 0, PER - 1), g: clamp(N(d.wi && d.wi.g, 0) | 0, 0, PER - 1) },
      wind: clamp(N(d.wind, 0), -20, 20), wpn: isW(d.wpn) ? d.wpn : 'baz', steps: clamp(N(d.steps, 0) | 0, 0, 99), sg: clamp(N(d.sg, 0) | 0, 0, 2),
      wat: clamp(N(d.wat, WAT), 0.1, 1.2), shots: N(d.shots, 0) | 0, sd: N(d.sd, 0) ? 1 : 0, seq: N(d.seq, 0) | 0, tleft: clamp(N(d.tleft, 30), 0, 60),
      msg: typeof d.msg === 'string' ? d.msg.slice(0, 80) : '',
      mines: (Array.isArray(d.mines) ? d.mines : []).slice(0, 12).map(m => [clamp(N(m && m[0], 0.5), 0, 1), clamp(N(m && m[1], 0.6), 0, 1.2), clamp(N(m && m[2], 0) | 0, 0, 9)]),
      barrels: (Array.isArray(d.barrels) ? d.barrels : []).slice(0, 10).map(b => [clamp(N(b && b[0], 0.5), 0, 1), clamp(N(b && b[1], 0.6), 0, 1.2)]),
      crates: (Array.isArray(d.crates) ? d.crates : []).slice(0, 4).map(c => [clamp(N(c && c[0], 0.5), 0, 1), c && c[1] === 'h' ? 'h' : c && c[1] === 'l' ? 'l' : 'a']),
    };
  }
  function cleanAnim(d) {
    const pt = a => [clamp(N(a && a[0], 0), -0.2, 1.2), clamp(N(a && a[1], 0), -1, 1.5)];
    const frames = (Array.isArray(d.frames) ? d.frames : []).slice(0, 800).map(f => [
      (Array.isArray(f && f[0]) ? f[0] : []).slice(0, 12).map(p => [...pt(p), N(p && p[2], 0) ? 1 : 0, ['s', 'd', 'b', 'u', 'a'].includes(p && p[3]) ? p[3] : 0]),
      Array.isArray(f && f[1]) ? f[1].slice(0, PER * 2).map(pt) : 0]);
    const booms = (Array.isArray(d.booms) ? d.booms : []).slice(0, 40).map(b => [N(b && b[0], 0) | 0, ...pt([b && b[1], b && b[2]]), clamp(N(b && b[3], 0.05), 0, 0.1), N(b && b[4], 0) ? 1 : 0]);
    const hurt = (Array.isArray(d.hurt) ? d.hurt : []).slice(0, 6).map(h => [h && h[0] === 'g' ? 'g' : 'h', clamp(N(h && h[1], 0) | 0, 0, PER - 1), Number(h && h[2]) | 0, 0]);
    return { frames, booms, hurt, seq: N(d.seq, 0) | 0, W: cleanW(d.W) };
  }
  const wiggle = {
    name: 'Wiggle Wars', emoji: '🪱', desc: 'Three worms, eleven weapons, mines, explosive barrels and supply crates on destructible ground. Challenge brings gusts and rising water.', rt: true,
    init(g) { g.seed = H().rnd(1e9); },
    mount(el, X) {
      const { esc, nm, other, trig, rnd } = H();
      el.innerHTML = `<div class="rthud" id="whud"></div><div id="wturn" style="text-align:center;font-weight:800;font-size:14px;margin:4px 0"></div><div class="rtbox" id="wbox"></div>
        <div id="wpns" style="display:flex;gap:6px;overflow-x:auto;padding:6px 2px;-webkit-overflow-scrolling:touch;scrollbar-width:none">${WK.map(w => `<button class="chip" data-w="${w}" style="flex:0 0 auto;min-height:38px;padding:6px 10px;font-size:13px">${WP[w].e} ${WP[w].l}<b data-n></b></button>`).join('')}</div>
        <div class="seg wctl" id="wctl"><button class="chip" data-m="l">◀ Walk</button><button class="chip" data-m="jl">↖ Jump</button><button class="chip" data-m="jr">Jump ↗</button><button class="chip" data-m="r">Walk ▶</button></div><p class="muted small" id="wmsg"></p>`;
      const hud = el.querySelector('#whud'), msgEl = el.querySelector('#wmsg'), ctlEl = el.querySelector('#wctl'), wpEl = el.querySelector('#wpns'), turnEl = el.querySelector('#wturn');
      const c = document.createElement('canvas'); c.className = 'rtc'; c.style.touchAction = 'none'; el.querySelector('#wbox').appendChild(c);
      const ctx = c.getContext('2d');
      let Wpx = 340, Hpx = 272;
      function size() { // fit the whole map on the phone screen
        const dpr = Math.min(3, window.devicePixelRatio || 1);
        Wpx = Math.min(el.clientWidth || 340, 560); Hpx = Wpx * 0.8;
        const lim = Math.max(200, window.innerHeight - 360); if (Hpx > lim) { Hpx = lim; Wpx = Hpx / 0.8; }
        c.style.width = Wpx + 'px'; c.style.height = Hpx + 'px'; c.width = Wpx * dpr; c.height = Hpx * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      size(); window.addEventListener('resize', size);
      // Names are derived locally from the shared seed, never read from the wire.
      const nr = mulberry(N(X.g.seed, 1) ^ 0x5eed), pool = NAMES.slice();
      for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(nr() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
      const WNAME = { h: pool.slice(0, PER), g: pool.slice(PER, PER * 2) };
      const wname = (kk, i) => WNAME[kk][i] || 'Worm';
      const quick = X.g.format === 'quick', challenge = X.g.format === 'challenge';
      const windRange = challenge ? 24 : 12;
      let W = null;
      if (X.isHost) {
        const rand = mulberry(N(X.g.seed, 1));
        const t = wTerrain(rand, challenge);
        const spots = [0.12, 0.26, 0.42, 0.58, 0.74, 0.88].map(x => x + (rand() - 0.5) * 0.04);
        if (rand() < 0.5) spots.reverse();
        const mk = x => ({ x: r4(x), y: r4(gAt(t, x)), hp: quick ? 65 : 100, alive: true });
        const ammo = {}; for (const kk of KK) { ammo[kk] = {}; for (const w of WK) ammo[kk][w] = WP[w].n; }
        const barrels = []; for (let i = 0; i < 3; i++) { const bx = 0.08 + rand() * 0.84; barrels.push([r4(bx), r4(gAt(t, bx))]); }
        W = { t: t.map(r4), worms: { h: [spots[0], spots[2], spots[4]].map(mk), g: [spots[1], spots[3], spots[5]].map(mk) }, ammo, mines: [], barrels, crates: [], turn: X.g.turn === 'g' ? 'g' : 'h', wi: { h: 0, g: 0 }, wind: Math.round((rand() - 0.5) * windRange), wpn: 'baz', steps: 0, sg: 0, msg: 'Drag back anywhere to aim — the dots trace the full flight, ✕ marks the impact. Release to fire.', wat: WAT, shots: 0, sd: 0, seq: 0, fb: 0, lws: { h: 0, g: 0 } }; W.ro = { h: -1, g: -1 }; W.ro[W.turn] = 0;
      }
      const TURN = quick ? 25000 : 45000;
      let anim = null, pend = null, aim = null, over = false, dl = Date.now() + TURN, pz = 0, shake = 0, parts = [], floats = [];
      const wat = () => (W ? N(W.wat, WAT) : WAT);
      const tleft = () => Math.max(0, Math.ceil((dl - (pz || Date.now())) / 1000));
      // Toast queue so stacked events don't overlap (host side; X.event mirrors to the guest).
      const evQ = []; let evT = 0;
      const pump = () => { evT = 0; if (!evQ.length || !alive) return; X.event(evQ.shift()); if (evQ.length) evT = setTimeout(pump, 2300); };
      const toast = t => { evQ.push(t); if (!evT) pump(); };
      const pack = () => ({ t: W.t.map(r4), worms: { h: W.worms.h.map(w => ({ x: r4(w.x), y: r4(w.y), hp: w.hp | 0, alive: !!w.alive })), g: W.worms.g.map(w => ({ x: r4(w.x), y: r4(w.y), hp: w.hp | 0, alive: !!w.alive })) }, ammo: W.ammo, turn: W.turn, wi: W.wi, wind: W.wind, wpn: W.wpn, steps: W.steps, sg: W.sg, wat: r4(wat()), shots: W.shots, sd: W.sd, seq: W.seq, tleft: tleft(), msg: W.msg, mines: (W.mines || []).map(m => [r4(m[0]), r4(m[1]), m[2] | 0]), barrels: (W.barrels || []).map(b => [r4(b[0]), r4(b[1])]), crates: (W.crates || []).map(c => [r4(c[0]), c[1] === 'h' || c[1] === 'l' ? c[1] : 'a']) });
      const sync = () => { if (X.isHost && W) { W.seq = (W.seq | 0) + 1; X.send({ t: 'ww', W: pack() }); } };
      const setW = nw => { if (!nw) return; W = nw; dl = Date.now() + N(W.tleft, 30) * 1000; };
      sync(); const rs = setInterval(() => { if (!anim) sync(); }, 3000);
      const myTurn = () => W && !anim && !over && !X.paused() && (X.solo || W.turn === X.me);
      const cur = () => W.worms[W.turn][W.wi[W.turn]];
      const ammoOf = (kk, w) => N(W.ammo && W.ammo[kk] && W.ammo[kk][w], WP[w].n);
      const aliveN = kk => W.worms[kk].filter(w => w.alive).length;
      function won() {
        const hl = aliveN('h') > 0, gl = aliveN('g') > 0;
        if (hl && gl) return false;
        over = true; sync(); paintHud(); X.end(!hl && !gl ? 'draw' : hl ? 'h' : 'g'); return true;
      }
      function nextTurn() {
        const k = other(W.turn);
        const al = W.worms[k].map((w, i) => (w.alive ? i : -1)).filter(i => i >= 0);
        if (!al.length) return;
        W.ro = W.ro || { h: -1, g: -1 }; // each side cycles through its living worms
        const nx = al.find(i => i > W.ro[k]); W.wi[k] = nx != null ? nx : al[0]; W.ro[k] = W.wi[k];
        W.turn = k; W.steps = 0; W.sg = 0; W.wind = Math.round((rnd(1000) / 1000 - 0.5) * windRange); dl = Date.now() + TURN;
        if (ammoOf(k, W.wpn) === 0 || WP[W.wpn].tap) W.wpn = 'baz';
      }
      // Worm deaths/drownings and the XXX twists (host only).
      function reportDeaths(deaths) {
        const before = { h: aliveN('h'), g: aliveN('g') };
        for (const [kk, i, how] of deaths) before[kk]++; // counts before this batch
        for (const [kk, i, how] of deaths) {
          const n = wname(kk, i);
          if (how === 'd') toast(`🌊 ${n} drowned! ${H().moment(kk, 20)}`);
          else toast(`💀 ${nm(kk)}’s ${n} got blown up! ${trig('sunk', kk)}`);
          if (!W.fb && kk !== W.turn) { W.fb = 1; const a = W.turn; if (ammoOf(a, 'love') >= 0) W.ammo[a].love = Math.min(9, ammoOf(a, 'love') + 1); toast(`🩸 First blood to ${nm(a)}! Bonus: +1 💋 Love Bomb`); }
        }
        for (const kk of KK) if (aliveN(kk) === 1 && before[kk] > 1 && !W.lws[kk]) { W.lws[kk] = 1; toast(`🪱 Last worm standing! ${nm(kk)} pays up: ${trig('sunk', kk)}`); }
      }
      function runSim(a, endTurn) {
        const sim = wSim(W, a, mulberry(rnd(1e9)));
        const pkt = { t: 'wanim', seq: W.seq | 0, frames: sim.frames, booms: sim.booms, hurt: sim.hurt.map(h => [h[0], h[1], h[2]]) };
        X.send(pkt);
        startAnim(pkt, () => resolve(sim, endTurn));
      }
      function act(a) {
        if (!X.isHost) { X.send({ t: 'wa', a }); return; }
        if (anim || !W || over || !a) return;
        const k = W.turn;
        if (a.k === 'wpn') {
          if (!isW(a.w) || W.sg || ammoOf(k, a.w) === 0) return;
          W.wpn = a.w; W.msg = (a.w === 'mine' || a.w === 'dyn') ? 'Tap anywhere to drop it at your worm’s feet.' : WP[a.w].tap ? 'Tap the map to pick a target.' : ''; sync(); paintHud(); return;
        }
        if (a.k === 'walk') {
          if (W.steps >= 12) return; const w = cur(); const nx = clamp(w.x + (N(a.d, 1) > 0 ? 0.012 : -0.012), 0.02, 0.98), ng = gAt(W.t, nx);
          if (ng > w.y - 0.03) {
            const drop = ng - w.y; w.x = r4(nx); w.y = r4(ng); W.steps++;
            if (drop > 0.09) { const dmg = Math.round((drop - 0.09) * 220); w.hp -= dmg; W.msg = `Ouch, −${dmg} fall`; }
            // armed mines go off underfoot
            for (let mi = 0; mi < (W.mines || []).length; mi++) {
              const m = W.mines[mi];
              if (m[2] <= 0 && Math.abs(m[0] - w.x) < 0.025 && Math.abs(m[1] - w.y) < 0.05) {
                W.mines.splice(mi, 1);
                toast(`⚫ ${nm(k)} stepped on a mine!`);
                runSim({ k: 'minedet', x: m[0] }, true);
                return;
              }
            }
            // supply crates
            for (let ci = 0; ci < (W.crates || []).length; ci++) {
              const cr = W.crates[ci];
              if (Math.abs(cr[0] - w.x) < 0.02) {
                W.crates.splice(ci, 1); ci--;
                if (cr[1] === 'h') { w.hp = Math.min(100, Math.max(1, (w.hp | 0) + 25)); W.msg = '📦 +25 HP!'; toast(`📦 ${wname(k, W.wi[k])} grabbed a health crate! +25 HP`); }
                else if (cr[1] === 'l') { if (ammoOf(k, 'love') >= 0) W.ammo[k].love = Math.min(9, ammoOf(k, 'love') + 1); W.msg = '📦 💋 Love Bomb +1'; toast(`💋 ${nm(k)}’s crate: +1 Love Bomb! ${H().moment(other(k), 15)}`); }
                else { const pool = ['sheep', 'dyn', 'uzi', 'mine', 'clus', 'air'], wp2 = pool[rnd(pool.length)]; if (ammoOf(k, wp2) >= 0) W.ammo[k][wp2] = Math.min(9, ammoOf(k, wp2) + 1); W.msg = `📦 ${WP[wp2].l} +1`; toast(`📦 ${nm(k)} found ${WP[wp2].e} ${WP[wp2].l} in the crate!`); }
              }
            }
            if (w.y >= wat() || w.hp <= 0) { w.alive = false; w.hp = 0; reportDeaths([[k, W.wi[k], w.y >= wat() ? 'd' : 'k']]); if (won()) return; nextTurn(); }
          }
          sync(); paintHud(); return;
        }
        if (a.k === 'jump') { if (W.steps > 9) return; W.steps += 3; runSim({ k: 'jump', d: N(a.d, 1) > 0 ? 1 : -1 }, false); return; }
        if (a.k === 'tap') {
          const x = clamp(N(a.x, 0.5), 0.02, 0.98), wp = W.wpn;
          if (!WP[wp].tap || ammoOf(k, wp) === 0) return;
          W.ammo[k][wp]--;
          if (wp === 'mine') { const c = cur(); W.mines.push([r4(c.x), r4(gAt(W.t, c.x)), 3]); W.wpn = 'baz'; W.msg = '⚫ Planted! It arms after 2 turns.'; sync(); paintHud(); nextTurn(); sync(); return; }
          if (wp === 'dyn') { W.wpn = 'baz'; W.msg = '🧨 Run away!'; runSim({ k: 'dyn' }, true); return; }
          if (wp === 'tele') { const w = cur(); w.x = r4(x); w.y = r4(gAt(W.t, x)); W.wpn = 'baz'; W.msg = '🌀 Poof!'; if (w.y >= wat()) { w.alive = false; w.hp = 0; reportDeaths([[k, W.wi[k], 'd']]); if (won()) return; nextTurn(); } sync(); paintHud(); return; }
          runSim({ k: 'air', x }, true); return;
        }
        if (a.k === 'fire') {
          const wp = W.wpn; if (!WP[wp].aim || ammoOf(k, wp) === 0) return;
          if (ammoOf(k, wp) > 0) W.ammo[k][wp]--;
          const ang = N(a.ang, 0), pow = clamp(N(a.pow, 0), 0.1, 1);
          let end = true; if (wp === 'shot') { W.sg = (W.sg | 0) + 1; end = W.sg >= 2; }
          runSim({ k: 'fire', w: wp, ang, pow }, end);
        }
      }
      function resolve(sim, endTurn) {
        W.t = sim.T.map(r4); W.worms = { h: sim.worms.h.map(w => ({ ...w, x: r4(w.x), y: r4(w.y) })), g: sim.worms.g.map(w => ({ ...w, x: r4(w.x), y: r4(w.y) })) };
        W.mines = sim.mines || W.mines || []; W.barrels = sim.barrels || W.barrels || [];
        for (const [kk, i, dmg, love] of sim.hurt) if (love) toast(`💋 Love bomb! ${H().moment(kk, 15)}`);
        const deaths = sim.deaths.slice();
        if (endTurn) {
          W.shots = (W.shots | 0) + 1;
          if (W.shots > (quick ? 5 : challenge ? 7 : 10)) { // sudden death: the water rises every shot
            W.wat = Math.max(0.2, wat() - 0.02);
            if (!W.sd) { W.sd = 1; X.event('🌊 Sudden death — the water is rising!'); }
            for (const kk of KK) W.worms[kk].forEach((w, i) => { if (w.alive && w.y >= W.wat) { w.alive = false; w.hp = 0; deaths.push([kk, i, 'd']); } });
          }
          for (const m of (W.mines || [])) if (m[2] > 0) m[2]--; // mines arm a couple of turns after planting
          if ((W.shots | 0) % 2 === 0 && (W.crates || []).length < 2) { // supply drop, every other turn
            const r = rnd(1000) / 1000, cx = r4(0.15 + r * 0.7);
            W.crates = (W.crates || []).concat([[cx, r < 0.45 ? 'h' : r < 0.85 ? 'a' : 'l']]);
            toast('📦 A supply crate parachuted in — walk into it!');
          }
        }
        reportDeaths(deaths);
        if (won()) return;
        const dealt = sim.hurt.reduce((s, h) => s + h[2], 0);
        W.msg = deaths.length ? '' : dealt ? `Boom! −${dealt}` : sim.booms.length ? 'Boom!' : endTurn ? 'Missed!' : '';
        if (!cur().alive) endTurn = true;
        if (endTurn) nextTurn(); else if (W.sg === 1) W.msg = '🔫 One more shot!';
        sync(); paintHud();
      }
      function startAnim(pkt, done) {
        const T = W ? W.t.slice() : [];
        anim = { frames: pkt.frames, booms: pkt.booms, hurt: pkt.hurt, i: 0, sp: 0.5, bi: 0, T, wpos: null, done };
        aim = null; paintHud();
      }
      function onPeer(d) {
        if (!d || typeof d !== 'object') return;
        if (X.isHost) { if (d.t === 'wa' && d.a && typeof d.a === 'object' && W && W.turn === 'g') act({ k: String(d.a.k), w: String(d.a.w), d: N(d.a.d, 1), x: N(d.a.x, 0.5), ang: N(d.a.ang, 0), pow: N(d.a.pow, 0.5) }); return; }
        if (d.t === 'ww') { const nw = cleanW(d.W); if (!nw) return; if (anim) pend = nw; else { setW(nw); paintHud(); } }
        if (d.t === 'wanim' && Array.isArray(d.frames)) {
          const p = cleanAnim(d); pend = null;
          startAnim(p, () => {
            if (W && anim && anim.wpos) { /* final worm spots arrive with the next 'ww' */ }
            if (pend && (pend.seq | 0) > p.seq) setW(pend);
            pend = null; paintHud();
          });
        }
      }
      const tm = setInterval(() => { // turn timer
        if (!W || over) return;
        if (X.paused()) { if (!pz) pz = Date.now(); return; } if (pz) { dl += Date.now() - pz; pz = 0; }
        if (X.isHost && !anim && Date.now() >= dl) { const tp = W.turn; aim = null; W.msg = 'Too slow!'; nextTurn(); sync(); X.event('⏱ Too slow! ' + H().moment(tp, 10)); }
        paintHud();
      }, 1000);
      ctlEl.addEventListener('click', e => {
        const b = e.target.closest('[data-m]'); if (!b || !myTurn()) return;
        const v = b.dataset.m;
        if (v === 'l' || v === 'r') act({ k: 'walk', d: v === 'r' ? 1 : -1 }); else act({ k: 'jump', d: v === 'jr' ? 1 : -1 });
      });
      wpEl.addEventListener('click', e => { const b = e.target.closest('[data-w]'); if (b && myTurn()) act({ k: 'wpn', w: b.dataset.w }); });
      const pt = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
      const aimVec = () => { const dx = aim.s[0] - aim.e[0], dy = (aim.s[1] - aim.e[1]) * 0.8, len = Math.hypot(dx, dy); return { ang: Math.atan2(dy, dx), pow: clamp(len / 0.45, 0.1, 1), len }; };
      c.addEventListener('pointerdown', e => { if (!myTurn()) return; try { c.setPointerCapture(e.pointerId); } catch (_) {} aim = { s: pt(e), e: pt(e) }; });
      c.addEventListener('pointermove', e => { if (aim) aim.e = pt(e); });
      const up = () => {
        if (!aim) return; const v = aimVec(), tapX = aim.s[0]; aim = null;
        if (!myTurn()) return;
        if (WP[W.wpn].tap) { if (v.len < 0.03) act({ k: 'tap', x: r3(tapX) }); return; }
        if (v.len < 0.03) return;
        act({ k: 'fire', ang: r4(v.ang), pow: r3(v.pow) });
      };
      c.addEventListener('pointerup', up); c.addEventListener('pointercancel', () => { aim = null; });
      function paintHud() {
        if (!W) { hud.textContent = 'Digging in…'; return; }
        const hp = k => W.worms[k].map(w => (w.alive ? (Number(w.hp) | 0) : '☠')).join('·');
        const wind = Number(W.wind) | 0;
        hud.innerHTML = `<span class="${W.turn === 'h' ? 'on' : ''}">🔴 ${esc(nm('h'))} ${hp('h')}</span><span>💨 ${wind > 0 ? '→' : wind < 0 ? '←' : '·'}${Math.abs(wind)} · ⏱ ${anim ? '…' : tleft() + 's'}</span><span class="${W.turn === 'g' ? 'on' : ''}">${hp('g')} ${esc(nm('g'))} 🟡</span>`;
        const cw = W.worms[W.turn][W.wi[W.turn]];
        turnEl.innerHTML = over ? '' : `${W.turn === 'h' ? '🔴' : '🟡'} ${esc(nm(W.turn))}’s turn · ${esc(wname(W.turn, W.wi[W.turn]))} (${cw && cw.alive ? Number(cw.hp) | 0 : 0} HP)`;
        const wp = WP[W.wpn] || WP.baz;
        msgEl.textContent = anim ? '…' : (myTurn() ? `${X.solo ? nm(W.turn) + '’s' : 'Your'} turn: ${wp.e} ${wp.l}${wp.tap ? ' (tap the map)' : ''} · walk ${Math.max(0, 12 - W.steps)} left` : `${nm(W.turn)} is aiming…`) + (W.msg ? ' · ' + W.msg : '');
        wpEl.querySelectorAll('[data-w]').forEach(b => {
          const w = b.dataset.w, n = ammoOf(W.turn, w);
          b.classList.toggle('sel', w === W.wpn); b.disabled = !myTurn() || n === 0 || (W.sg > 0 && w !== 'shot');
          b.querySelector('[data-n]').textContent = n < 0 ? '' : ' ×' + (n | 0); b.style.opacity = n === 0 ? 0.4 : 1;
        });
        ctlEl.querySelectorAll('[data-m]').forEach(b => { b.disabled = !myTurn(); });
      }
      // ---- cosmetic effects (deterministic from boom coords; no game randomness on clients) ----
      const hsh = i => { let h = Math.imul((i | 0) + 0x9e3779b9, 0x85ebca6b) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35) >>> 0; h ^= h >>> 16; return h / 4294967296; };
      let skyG = null, skyW = 0, skyH = 0;
      const skyGrad = () => { if (!skyG || skyW !== Wpx || skyH !== Hpx) { skyG = ctx.createLinearGradient(0, 0, 0, Hpx); skyG.addColorStop(0, '#63b5f0'); skyG.addColorStop(1, '#a8dcff'); skyW = Wpx; skyH = Hpx; } return skyG; };
      const CLOUDS = [[0.12, 0.10, 0.0055, 1], [0.5, 0.17, 0.004, 0.8], [0.82, 0.06, 0.007, 0.65]];
      function drawCloud(x, yb, s) { // puffy cartoon cloud with a flat bottom
        ctx.fillStyle = 'rgba(255,255,255,.94)'; ctx.beginPath();
        ctx.arc(x - 22 * s, yb - 10 * s, 8 * s, 0, 7); ctx.arc(x - 9 * s, yb - 14 * s, 11 * s, 0, 7);
        ctx.arc(x + 5 * s, yb - 13 * s, 10 * s, 0, 7); ctx.arc(x + 19 * s, yb - 9 * s, 7 * s, 0, 7); ctx.fill();
        ctx.fillRect(x - 27 * s, yb - 7 * s, 54 * s, 5.5 * s);
      }
      function drawHills(wl, amp, col, ph) { // distant light-green hills strip along the horizon
        ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-6, wl + 6);
        for (let x = -6; x <= Wpx + 6; x += 14) ctx.lineTo(x, wl - amp - Math.sin(x / 55 + ph * 2.4) * amp * 0.55 - Math.sin(x / 21 + ph) * amp * 0.3);
        ctx.lineTo(Wpx + 6, wl + 6); ctx.closePath(); ctx.fill();
      }
      const crateSeen = new Map(); // crate key -> first-seen time (cosmetic parachute fade)
      function boomFx(b) {
        const [, x, y, R, love] = b, px = x * Wpx, py = y * Hpx, pr = mulberry(Math.round(x * 1e4) * 7919 + Math.round(y * 1e4));
        if (parts.length > 90) parts.splice(0, parts.length - 90);
        if (love) {
          parts.push({ t: 'ring', x: px, y: py, life: 12, max: 12, R: Math.max(16, R * Wpx * 2), love: 1 });
          for (let j = 0; j < 10; j++) { const a = pr() * 6.283, s = 0.5 + pr() * 1.8; parts.push({ t: 'h', x: px, y: py, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1, life: 34 + pr() * 26, col: j % 2 ? '#ff5fa2' : '#ffd1e6', heart: j % 3 === 0 }); }
        } else {
          parts.push({ t: 'ring', x: px, y: py, life: 12, max: 12, R: Math.max(20, R * Wpx * 2.4) });
          for (let j = 0; j < 5; j++) parts.push({ t: 'sm', x: px + (pr() - 0.5) * 10, y: py - 2 - pr() * 5, vx: (pr() - 0.5) * 0.6, vy: -0.45 - pr() * 0.4, life: 34 + pr() * 18, r: 4 + pr() * 3 });
          for (let j = 0; j < 7; j++) { const a = pr() * 6.283, s = 1.1 + pr() * 2.2; parts.push({ t: 'cl', x: px, y: py, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 2.1, life: 30 + pr() * 22, r: 1.4 + pr() * 1.7, col: j % 2 ? '#8a5a2b' : '#6e441f' }); }
        }
        shake = Math.max(shake, 4 + R * 120);
        if (anim) carve(anim.T, x, y, R);
      }
      function drawWorm(x, y, team, active, hpv, name, t, lift) {
        const tcol = team === 'h' ? '#e2455a' : '#e8b93c', ph = (name.length % 7) * 1.7;
        const wx = x + Math.sin(t / 270 + ph) * 1.1; // idle wiggle
        ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.beginPath(); ctx.ellipse(x, y - 0.5, 6, 1.8, 0, 0, 7); ctx.fill(); // ground shadow
        ctx.fillStyle = '#f2a0c0'; ctx.strokeStyle = '#8d4a63'; ctx.lineWidth = 1.1; // pink cartoon body
        ctx.beginPath(); ctx.ellipse(wx, y - 8.5, 6, 8.6, 0, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = tcol; ctx.beginPath(); ctx.ellipse(wx, y - 14.6, 6.3, 2, 0, 0, 7); ctx.fill(); // team band
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(wx - 2.4, y - 10.4, 2.5, 0, 7); ctx.arc(wx + 2.5, y - 10.4, 2.5, 0, 7); ctx.fill(); // big eyes
        ctx.fillStyle = '#161616'; ctx.beginPath(); ctx.arc(wx - 2, y - 10.2, 1.05, 0, 7); ctx.arc(wx + 2.9, y - 10.2, 1.05, 0, 7); ctx.fill(); // pupils
        ctx.strokeStyle = '#5a2b3a'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(wx - 4.5, y - 13.9); ctx.lineTo(wx - 1.2, y - 13.3); ctx.moveTo(wx + 1.4, y - 13.3); ctx.lineTo(wx + 4.7, y - 13.9); ctx.stroke(); // brows
        ctx.beginPath(); ctx.arc(wx + 0.3, y - 6.8, 1.7, 0.4, Math.PI - 0.4); ctx.stroke(); // little smile
        ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(x - 13, y - 27, 26, 4); ctx.fillStyle = tcol; ctx.fillRect(x - 13, y - 27, 26 * clamp(hpv, 0, 100) / 100, 4);
        ctx.font = 'bold 9px -apple-system,system-ui'; ctx.textAlign = 'center';
        const lx = clamp(x, 26, Wpx - 26), label = `${name.split(' ').pop()} ${hpv}`;
        ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 2.5; ctx.strokeText(label, lx, y - 30 - lift);
        ctx.fillStyle = tcol; ctx.fillText(label, lx, y - 30 - lift);
        if (active) { ctx.fillStyle = '#fff'; ctx.fillText('▼', x, y - 41 + Math.sin(t / 150) * 3); }
      }
      function draw() {
        const w = Wpx, h = Hpx, t = performance.now();
        ctx.save();
        if (shake > 0.3) { ctx.translate(Math.sin(t * 0.09) * shake, Math.cos(t * 0.11) * shake); shake *= 0.88; } else shake = 0;
        ctx.fillStyle = skyGrad(); ctx.fillRect(-20, -20, w + 40, h + 40); // bright comic sky
        if (!W) { ctx.restore(); return; }
        const T = anim ? anim.T : W.t;
        for (const [bx, by, sp, sc] of CLOUDS) { const cw2 = 120 * sc, x = ((bx * w + t * sp) % (w + cw2)) - cw2 / 2; drawCloud(x, by * h, sc); }
        const wl = wat() * h;
        drawHills(wl, 13, '#b9e6a5', 0); drawHills(wl, 7, '#95d181', 2.1); // distant hills strip at the horizon
        // dirt body with deterministic speckles + stones (hash of column index, never per-frame random)
        ctx.fillStyle = '#b06a2e'; ctx.beginPath(); ctx.moveTo(0, h + 8);
        T.forEach((y, i) => ctx.lineTo((i / WN) * w, y * h)); ctx.lineTo(w, h + 8); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#8f5423';
        for (let i = 0; i < WN; i += 2) {
          const x = ((i + 0.5) / WN) * w, sy = T[i] * h, r1 = hsh(i), r2 = hsh(i ^ 0x555), r3 = hsh(i + 1013);
          if (r1 < 0.7) ctx.fillRect(x + (r2 - 0.5) * (w / WN) * 2.4, sy + 13 + r3 * Math.max(4, h - sy - 20), 2, 2);
          if (r2 < 0.45) ctx.fillRect(x + (r3 - 0.5) * (w / WN) * 2.4, sy + 22 + r1 * Math.max(4, h - sy - 30), 2.5, 1.8);
        }
        ctx.fillStyle = '#a89880';
        for (let i = 3; i < WN; i += 11) { const x = ((i + 0.5) / WN) * w, sy = T[i] * h, r1 = hsh(i * 7 + 3), r2 = hsh(i * 13 + 5); if (r1 < 0.8) ctx.fillRect(x + (r2 - 0.5) * 9, sy + 17 + r1 * Math.max(4, h - sy - 34), 4, 3); }
        // bright grass cap following the surface (carved craters keep the same cap)
        const cap = clamp(h * 0.028, 6, 9);
        ctx.fillStyle = '#58c24a'; ctx.beginPath(); ctx.moveTo(0, T[0] * h);
        T.forEach((y, i) => ctx.lineTo((i / WN) * w, y * h));
        for (let i = WN - 1; i >= 0; i--) ctx.lineTo((i / WN) * w, T[i] * h + cap);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#3f9436'; ctx.lineWidth = 1.5; ctx.beginPath();
        T.forEach((y, i) => (i ? ctx.lineTo((i / WN) * w, y * h) : ctx.moveTo(0, y * h))); ctx.stroke();
        // barrels, mines, supply crates
        for (const b of (W.barrels || [])) {
          const x = b[0] * w, y = b[1] * h;
          ctx.fillStyle = '#d0342c'; ctx.fillRect(x - 4.5, y - 12, 9, 12); ctx.fillStyle = '#ffd23f'; ctx.fillRect(x - 4.5, y - 8, 9, 2.6);
          ctx.strokeStyle = '#5a1512'; ctx.lineWidth = 1; ctx.strokeRect(x - 4.5, y - 12, 9, 12);
          ctx.fillStyle = '#fff'; ctx.font = '7px -apple-system'; ctx.textAlign = 'center'; ctx.fillText('☠', x, y - 3);
        }
        for (const m of (W.mines || [])) {
          const x = m[0] * w, y = m[1] * h, armed = m[2] <= 0;
          ctx.fillStyle = '#3a3a44'; ctx.beginPath(); ctx.arc(x, y, 5.5, Math.PI, 0); ctx.closePath(); ctx.fill(); // dark disc
          ctx.strokeStyle = '#3a3a44'; ctx.lineWidth = 1.4; ctx.beginPath();
          ctx.moveTo(x - 4, y - 3.5); ctx.lineTo(x - 6, y - 6); ctx.moveTo(x, y - 5.5); ctx.lineTo(x, y - 8); ctx.moveTo(x + 4, y - 3.5); ctx.lineTo(x + 6, y - 6); ctx.stroke(); // prongs
          if (armed) { ctx.fillStyle = Math.floor(t / 280) % 2 ? '#ff3b30' : '#8c2b27'; ctx.beginPath(); ctx.arc(x, y - 6, 1.8, 0, 7); ctx.fill(); } // blinking light
          else { ctx.fillStyle = '#fff'; ctx.font = 'bold 8px -apple-system'; ctx.textAlign = 'center'; ctx.fillText(String(m[2]), x, y - 10); }
        }
        for (const cr of (W.crates || [])) {
          const x = cr[0] * w, y = gAt(T, cr[0]) * h, key = cr[0] + '|' + cr[1];
          if (!crateSeen.has(key)) crateSeen.set(key, t);
          const age = (t - crateSeen.get(key)) / 1000;
          if (age < 2.5) { // parachute fades out shortly after the drop
            ctx.globalAlpha = clamp(1 - age / 2.5, 0, 1);
            ctx.fillStyle = '#eef4ff'; ctx.beginPath(); ctx.arc(x, y - 34, 15, Math.PI, 0); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = 'rgba(60,90,140,.7)'; ctx.lineWidth = 1; ctx.beginPath();
            ctx.moveTo(x - 15, y - 34); ctx.lineTo(x - 6, y - 15); ctx.moveTo(x + 15, y - 34); ctx.lineTo(x + 6, y - 15); ctx.stroke();
            ctx.globalAlpha = 1;
          }
          ctx.fillStyle = '#c99a52'; ctx.fillRect(x - 8, y - 15, 16, 15); // wooden crate
          ctx.fillStyle = '#a87a3c'; ctx.fillRect(x - 8, y - 15, 16, 3); ctx.fillRect(x - 8, y - 5, 16, 3);
          ctx.strokeStyle = '#6e4a20'; ctx.lineWidth = 1; ctx.strokeRect(x - 8, y - 15, 16, 15);
          ctx.fillStyle = '#8b8f96'; ctx.fillRect(x - 8, y - 15, 3, 3); ctx.fillRect(x + 5, y - 15, 3, 3); ctx.fillRect(x - 8, y - 3, 3, 3); ctx.fillRect(x + 5, y - 3, 3, 3); // metal corners
          const bob = Math.sin(t / 300 + x) * 1.5, bx = x, by = y - 19 + bob;
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(bx, by, 5, 0, 7); ctx.fill(); // badge
          if (cr[1] === 'h') { ctx.fillStyle = '#e0342f'; ctx.fillRect(bx - 1.4, by - 3.5, 2.8, 7); ctx.fillRect(bx - 3.5, by - 1.5, 7, 2.8); } // health cross
          else if (cr[1] === 'l') { ctx.fillStyle = '#ff5fa2'; ctx.beginPath(); ctx.arc(bx - 1.8, by - 1, 1.9, 0, 7); ctx.arc(bx + 1.8, by - 1, 1.9, 0, 7); ctx.moveTo(bx - 3.6, by - 0.4); ctx.lineTo(bx, by + 4.4); ctx.lineTo(bx + 3.6, by - 0.4); ctx.closePath(); ctx.fill(); } // heart
          else { ctx.fillStyle = '#6b7280'; ctx.fillRect(bx - 1, by - 4.5, 2, 6.5); ctx.beginPath(); ctx.arc(bx, by - 2, 2.6, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(bx, by - 3, 1.2, 0, 7); ctx.fill(); } // wrench
        }
        // worms
        const fi = anim ? Math.min(Math.floor(anim.i), anim.frames.length - 1) : -1;
        let wpos = null; if (anim) { for (let j = fi; j >= 0; j--) if (anim.frames[j] && anim.frames[j][1]) { wpos = anim.frames[j][1]; break; } }
        let n = 0; const drawn = [];
        for (const k of KK) W.worms[k].forEach((wm, i) => {
          const p = wpos && wpos[n] ? wpos[n] : [wm.x, wm.y]; n++;
          const x = p[0] * w, y = p[1] * h;
          if (!wm.alive) { ctx.font = '16px serif'; ctx.textAlign = 'center'; ctx.fillText('🪦', x, Math.min(p[1], wat()) * h - 2); return; }
          const lift = drawn.some(q => Math.abs(q[0] - x) < 44 && Math.abs(q[1] - y) < 14) ? 11 : 0; drawn.push([x, y - lift]);
          drawWorm(x, y, k, W.turn === k && W.wi[k] === i && !anim && !over, Number(wm.hp) | 0, wname(k, i), t, lift);
        });
        // water: bright blue sea, single sampled sine path, lighter crest + sparkle glints
        const tt = t / 600;
        ctx.fillStyle = 'rgba(46,127,214,.72)'; ctx.beginPath(); ctx.moveTo(0, h + 8);
        for (let x = 0; x <= w; x += 8) ctx.lineTo(x, wl + Math.sin(x / 20 + tt) * 3);
        ctx.lineTo(w, h + 8); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(222,243,255,.9)'; ctx.lineWidth = 1.6; ctx.beginPath();
        for (let x = 0; x <= w; x += 8) (x ? ctx.lineTo(x, wl + Math.sin(x / 20 + tt) * 3) : ctx.moveTo(0, wl + Math.sin(tt) * 3)); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.8)';
        for (let j = 0; j < 6; j++) { if (Math.sin(t / 380 + j * 2.13) < 0.55) continue; const gx = (hsh(j * 31 + 7) * w + t * 0.012 * (1 + hsh(j))) % w; ctx.fillRect(gx, wl + 4 + hsh(j * 17) * 10, 4, 1.4); }
        // projectiles in flight
        if (anim) {
          const f = anim.frames[fi];
          if (f && anim.i < anim.frames.length) for (const p of f[0]) {
            const x = p[0] * w, y = p[1] * h;
            if (p[3] === 's') { // cartoon sheep: white woolly body, black face/legs, tiny ear
              ctx.fillStyle = '#fff'; ctx.beginPath();
              ctx.arc(x - 5, y - 4, 4, 0, 7); ctx.arc(x, y - 6, 5, 0, 7); ctx.arc(x + 5, y - 4, 4, 0, 7); ctx.arc(x, y - 3, 5.5, 0, 7); ctx.fill();
              ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(x + 6.5, y - 4.5, 2.6, 0, 7); ctx.fill();
              ctx.beginPath(); ctx.ellipse(x + 4.6, y - 7.6, 2.2, 1.1, -0.6, 0, 7); ctx.fill();
              ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + 7.3, y - 5.1, 0.8, 0, 7); ctx.fill();
              ctx.strokeStyle = '#222'; ctx.lineWidth = 1.4; ctx.beginPath();
              ctx.moveTo(x - 4, y - 1); ctx.lineTo(x - 4, y + 2); ctx.moveTo(x + 3, y - 1); ctx.lineTo(x + 3, y + 2); ctx.stroke();
            }
            else if (p[3] === 'd') { // dynamite: red stick, curly fuse, flickering spark
              ctx.fillStyle = '#d0342c'; ctx.fillRect(x - 2.2, y - 10, 4.4, 10);
              ctx.strokeStyle = '#7a1a15'; ctx.lineWidth = 1; ctx.strokeRect(x - 2.2, y - 10, 4.4, 10);
              ctx.fillStyle = '#fff'; ctx.fillRect(x - 2.2, y - 6.6, 4.4, 1.6);
              ctx.strokeStyle = '#8a6a3a'; ctx.beginPath(); ctx.moveTo(x, y - 10); ctx.quadraticCurveTo(x + 2, y - 13, x + 0.5, y - 14.5); ctx.stroke();
              const sf = Math.floor(t / 60) % 2;
              ctx.fillStyle = sf ? '#fff' : '#ffd23f'; ctx.beginPath(); ctx.arc(x + 0.5, y - 15, 1.5 + sf * 0.8, 0, 7); ctx.fill();
            }
            else if (p[3] === 'b') { // boom flash: cartoon fireball rings
              const fl = 1 + Math.sin(t / 45) * 0.12;
              ctx.fillStyle = '#ff7a1a'; ctx.beginPath(); ctx.arc(x, y, 7.5 * fl, 0, 7); ctx.fill();
              ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(x, y, 5 * fl, 0, 7); ctx.fill();
              ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 2.6 * fl, 0, 7); ctx.fill();
            }
            else if (p[3] === 'u') { // uzi tracer streaks
              ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 8, y + 2.5); ctx.stroke();
              ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x - 1, y + 1.5); ctx.lineTo(x - 6, y + 3.2); ctx.stroke();
            }
            else if (p[3] === 'a') { // airstrike bomb: small gray teardrop with fins
              ctx.fillStyle = '#5a6472'; ctx.beginPath(); ctx.moveTo(x, y - 5.5); ctx.quadraticCurveTo(x + 3, y, x, y + 4); ctx.quadraticCurveTo(x - 3, y, x, y - 5.5); ctx.fill();
              ctx.fillStyle = '#2e3238'; ctx.beginPath(); ctx.moveTo(x, y - 5.5); ctx.lineTo(x - 2.4, y - 3); ctx.lineTo(x + 2.4, y - 3); ctx.closePath(); ctx.fill();
            }
            else if (p[2]) { // love payload: pink glow orb (hearts burst on impact)
              ctx.fillStyle = '#ff5fa2'; ctx.shadowColor = '#ff5fa2'; ctx.shadowBlur = 12; ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
            }
            else { // classic grenade: dark green sphere + lever
              ctx.fillStyle = '#3f6b2a'; ctx.beginPath(); ctx.arc(x, y, 3.6, 0, 7); ctx.fill();
              ctx.strokeStyle = '#28471c'; ctx.lineWidth = 1; ctx.stroke();
              ctx.fillStyle = '#9aa0a6'; ctx.fillRect(x - 1.3, y - 5.8, 2.6, 2.4);
            }
          }
        }
        // particles: cartoon fireball rings, gray smoke, brown dirt clods, love hearts
        for (const p of parts) {
          p.life--;
          if (p.t === 'ring') {
            const q = 1 - p.life / p.max, a = clamp(p.life / p.max, 0, 1), r = p.R * (0.25 + 0.85 * q);
            ctx.globalAlpha = a * 0.95;
            ctx.fillStyle = p.love ? '#ff9ec6' : '#ff7a1a'; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill();
            ctx.fillStyle = p.love ? '#ffc9de' : '#ffd23f'; ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.66, 0, 7); ctx.fill();
            ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.33, 0, 7); ctx.fill();
          } else if (p.t === 'sm') {
            p.x += p.vx; p.y += p.vy; p.vy -= 0.004;
            ctx.globalAlpha = clamp(p.life / 46, 0, 1) * 0.65; ctx.fillStyle = '#9aa0a6';
            ctx.beginPath(); ctx.arc(p.x, p.y, p.r + (46 - p.life) * 0.09, 0, 7); ctx.fill();
          } else if (p.t === 'cl') {
            p.x += p.vx; p.y += p.vy; p.vy += 0.12;
            ctx.globalAlpha = clamp(p.life / 30, 0, 1); ctx.fillStyle = p.col;
            ctx.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
          } else { // love bits (hearts kept for the love bomb)
            p.x += p.vx; p.y += p.vy; p.vy += 0.1;
            ctx.globalAlpha = clamp(p.life / 30, 0, 1);
            if (p.heart) { ctx.font = '10px serif'; ctx.textAlign = 'center'; ctx.fillText('💗', p.x, p.y); }
            else { ctx.fillStyle = p.col; ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3); }
          }
        }
        ctx.globalAlpha = 1; parts = parts.filter(p => p.life > 0);
        for (const fl of floats) { fl.life--; ctx.globalAlpha = clamp(fl.life / 40, 0, 1); ctx.font = 'bold 13px -apple-system'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 3; ctx.strokeText(fl.s, fl.x, fl.y - (90 - fl.life) * 0.3); ctx.fillText(fl.s, fl.x, fl.y - (90 - fl.life) * 0.3); }
        ctx.globalAlpha = 1; floats = floats.filter(f => f.life > 0);
        // wind arrow (white on blue)
        const wind = N(W.wind, 0), cx = w / 2;
        ctx.font = 'bold 10px -apple-system'; ctx.textAlign = 'center';
        ctx.strokeStyle = 'rgba(23,94,160,.85)'; ctx.lineWidth = 2.5; ctx.strokeText('WIND', cx, 13);
        ctx.fillStyle = '#fff'; ctx.fillText('WIND', cx, 13);
        if (wind) {
          const L = wind * 4;
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx - L, 21); ctx.lineTo(cx + L, 21); ctx.stroke();
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(cx + L + Math.sign(L) * 7, 21); ctx.lineTo(cx + L, 15.5); ctx.lineTo(cx + L, 26.5); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.4; ctx.beginPath();
          ctx.moveTo(cx - L * 0.55, 26); ctx.lineTo(cx - L * 0.55 + Math.sign(L) * 5, 26); ctx.stroke();
        } else { ctx.strokeStyle = 'rgba(23,94,160,.85)'; ctx.lineWidth = 2.5; ctx.strokeText('calm', cx, 24); ctx.fillStyle = '#fff'; ctx.fillText('calm', cx, 24); }
        // aim + trajectory preview: the whole flight to first impact, wind included, with an
        // impact marker — aiming blind was the single biggest difficulty. Bouncy payloads
        // (grenade, cluster, sheep) still keep their post-impact uncertainty: the preview
        // stops at the first touch, so bounces and splits stay a genuine read.
        if (aim && W && myTurn() && WP[W.wpn].aim) {
          const wm = cur(), v = aimVec();
          if (v.len > 0.01) {
            const [vx, vy] = launch(W.wpn, v.ang, v.pow), p = { k: W.wpn, x: wm.x, y: wm.y - 0.04, vx, vy, wind: WP[W.wpn].wind }, path = [];
            for (let s = 0; s < 900; s++) { stepProj(p, wind); if (p.x < 0 || p.x > 1 || p.y > 1 || p.y >= gAt(W.t, p.x)) break; path.push([p.x, p.y]); }
            ctx.fillStyle = 'rgba(255,255,255,.85)';
            for (let s = 0; s < path.length; s += 4) { ctx.beginPath(); ctx.arc(path[s][0] * w, path[s][1] * h, 2, 0, 7); ctx.fill(); }
            const end = path.at(-1);
            if (end) {
              ctx.strokeStyle = 'rgba(255,90,90,.95)'; ctx.lineWidth = 2.2;
              ctx.beginPath();
              ctx.moveTo(end[0] * w - 5, end[1] * h - 5); ctx.lineTo(end[0] * w + 5, end[1] * h + 5);
              ctx.moveTo(end[0] * w + 5, end[1] * h - 5); ctx.lineTo(end[0] * w - 5, end[1] * h + 5);
              ctx.stroke();
            }
            ctx.fillStyle = `hsl(${120 - v.pow * 120},90%,55%)`; ctx.fillRect(8, h - 12, (w - 16) * v.pow, 5);
            ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.font = '700 11px -apple-system,system-ui'; ctx.textAlign = 'center';
            ctx.fillText(`${Math.round(v.ang * 180 / Math.PI)}° · ${Math.round(v.pow * 100)}%`, aim.s[0] * w, aim.s[1] * h - 14);
          }
        }
        ctx.restore();
      }
      let id = 0, alive = true, last = performance.now(), acc = 0;
      const tick = () => {
        if (!anim) return;
        anim.i += anim.sp;
        while (anim.bi < anim.booms.length && anim.booms[anim.bi][0] <= anim.i) boomFx(anim.booms[anim.bi++]);
        if (anim.i >= anim.frames.length && !anim.fl) {
          anim.fl = 1; let wpos = null; for (let j = anim.frames.length - 1; j >= 0; j--) if (anim.frames[j] && anim.frames[j][1]) { wpos = anim.frames[j][1]; break; }
          for (const [kk, i, dmg] of anim.hurt) { const wm = W.worms[kk] && W.worms[kk][i]; if (!wm) continue; const p = wpos ? wpos[(kk === 'h' ? 0 : PER) + i] : [wm.x, wm.y]; if (p) floats.push({ x: p[0] * Wpx, y: p[1] * Hpx - 40, s: '−' + (Number(dmg) | 0), life: 90 }); }
        }
        if (anim.i >= anim.frames.length + 30 * anim.sp) { const d = anim.done; anim = null; d(); }
      };
      const loopf = now => { if (!alive) return; acc += Math.min(100, now - last); last = now; while (acc >= 16.67) { tick(); acc -= 16.67; } draw(); id = requestAnimationFrame(loopf); };
      id = requestAnimationFrame(loopf); paintHud();
      return { onPeer, destroy() { alive = false; cancelAnimationFrame(id); clearInterval(rs); clearInterval(tm); clearTimeout(evT); evQ.length = 0; window.removeEventListener('resize', size); } };
    },
    mark: () => '🪱',
  };

  window.HM_GAMES4 = { worms: wiggle };
})();
