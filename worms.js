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
    baz: { e: '🚀', l: 'Bazooka', n: -1, R: 0.075, D: 50, wind: 1, aim: 1 },
    gren: { e: '💣', l: 'Grenade', n: -1, R: 0.07, D: 50, fuse: 360, aim: 1 },
    clus: { e: '🧨', l: 'Cluster', n: 2, R: 0.06, D: 35, split: 1, aim: 1 },
    shot: { e: '🔫', l: 'Shotgun', n: -1, R: 0.025, D: 25, aim: 1 },
    air: { e: '✈️', l: 'Airstrike', n: 1, R: 0.055, D: 30, tap: 1 },
    tele: { e: '🌀', l: 'Teleport', n: 1, tap: 1 },
    love: { e: '💋', l: 'Love Bomb', n: 2, R: 0.045, D: 25, split: 1, love: 1, aim: 1 },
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
    const P = [], booms = [], hurt = {}, frames = [], deaths = [];
    const add = (o) => P.push(Object.assign({ fuse: 1e9, age: 0 }, o));
    if (act.k === 'fire') {
      const wp = WP[act.w], [vx, vy] = launch(act.w, act.ang, act.pow);
      add({ k: act.w, x: me.x, y: me.y - 0.04, vx, vy, R: wp.R, D: wp.D, wind: wp.wind, fuse: wp.fuse || 1e9, split: wp.split, love: wp.love, own: 1 });
    } else if (act.k === 'air') {
      for (let j = 0; j < 4; j++) add({ k: 'air', x: clamp(act.x + (j - 1.5) * 0.035, 0, 1), y: -0.05 - j * 0.04, vx: Wd.wind * 0.0001, vy: 0.004, R: WP.air.R, D: WP.air.D });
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
      if (p.split) for (let j = 0; j < 4; j++) add({ k: p.love ? 'lovelet' : 'let', x: p.x, y: p.y - 0.01, vx: (j - 1.5) * 0.0035 + (rand() - 0.5) * 0.002, vy: -0.008 - rand() * 0.004, R: p.love ? 0.03 : 0.035, D: p.love ? 15 : 20, love: p.love, fuse: 1e9 });
    }
    for (let s = 0; s < 2400; s++) {
      for (const p of P.slice()) {
        stepProj(p, Wd.wind); p.age++; p.fuse--;
        let gone = p.x < -0.05 || p.x > 1.05 || p.y > 1.05 || (p.y >= wat && p.y < gAt(T, p.x));
        let hitW = false;
        if (p.k !== 'gren') for (const o of flat) if (o.w.alive && !(o.w === me && p.own && p.age < 12) && (o.w.x - p.x) ** 2 + (o.w.y - 0.015 - p.y) ** 2 < 0.0004) hitW = true;
        const hitT = p.y >= gAt(T, p.x) && p.x >= 0 && p.x <= 1;
        if (!gone && (hitT || hitW)) {
          if (p.k === 'gren') { p.y = gAt(T, p.x) - 0.002; p.vy = -Math.abs(p.vy) * 0.45; p.vx *= 0.7; }
          else { explode(p); gone = true; }
        }
        if (!gone && p.fuse <= 0) { explode(p); gone = true; }
        if (gone) P.splice(P.indexOf(p), 1);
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
      if (s % SAMPLE === 0) frames.push([P.map(p => [r3(p.x), r3(p.y), p.love ? 1 : 0]), moving ? flat.map(o => [r3(o.w.x), r3(o.w.y)]) : 0]);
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
    return { T, worms, frames, booms, hurt: Object.values(hurt), fallen, deaths };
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
    };
  }
  function cleanAnim(d) {
    const pt = a => [clamp(N(a && a[0], 0), -0.2, 1.2), clamp(N(a && a[1], 0), -1, 1.5)];
    const frames = (Array.isArray(d.frames) ? d.frames : []).slice(0, 800).map(f => [
      (Array.isArray(f && f[0]) ? f[0] : []).slice(0, 12).map(p => [...pt(p), N(p && p[2], 0) ? 1 : 0]),
      Array.isArray(f && f[1]) ? f[1].slice(0, PER * 2).map(pt) : 0]);
    const booms = (Array.isArray(d.booms) ? d.booms : []).slice(0, 40).map(b => [N(b && b[0], 0) | 0, ...pt([b && b[1], b && b[2]]), clamp(N(b && b[3], 0.05), 0, 0.1), N(b && b[4], 0) ? 1 : 0]);
    const hurt = (Array.isArray(d.hurt) ? d.hurt : []).slice(0, 6).map(h => [h && h[0] === 'g' ? 'g' : 'h', clamp(N(h && h[1], 0) | 0, 0, PER - 1), Number(h && h[2]) | 0, 0]);
    return { frames, booms, hurt, seq: N(d.seq, 0) | 0, W: cleanW(d.W) };
  }
  const wiggle = {
    name: 'Wiggle Wars', emoji: '🪱', desc: 'Three worms, seven weapons and destructible ground. Challenge brings gusts and rising water.', rt: true,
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
      const windRange = challenge ? 40 : 20;
      let W = null;
      if (X.isHost) {
        const rand = mulberry(N(X.g.seed, 1));
        const t = wTerrain(rand, challenge);
        const spots = [0.12, 0.26, 0.42, 0.58, 0.74, 0.88].map(x => x + (rand() - 0.5) * 0.04);
        if (rand() < 0.5) spots.reverse();
        const mk = x => ({ x: r4(x), y: r4(gAt(t, x)), hp: quick ? 65 : 100, alive: true });
        const ammo = {}; for (const kk of KK) { ammo[kk] = {}; for (const w of WK) ammo[kk][w] = WP[w].n; }
        W = { t: t.map(r4), worms: { h: [spots[0], spots[2], spots[4]].map(mk), g: [spots[1], spots[3], spots[5]].map(mk) }, ammo, turn: X.g.turn === 'g' ? 'g' : 'h', wi: { h: 0, g: 0 }, wind: Math.round((rand() - 0.5) * windRange), wpn: 'baz', steps: 0, sg: 0, msg: 'Drag back from anywhere to aim, release to fire.', wat: WAT, shots: 0, sd: 0, seq: 0, fb: 0, lws: { h: 0, g: 0 } }; W.ro = { h: -1, g: -1 }; W.ro[W.turn] = 0;
      }
      const TURN = quick ? 18000 : 30000;
      let anim = null, pend = null, aim = null, over = false, dl = Date.now() + TURN, pz = 0, shake = 0, parts = [], floats = [];
      const wat = () => (W ? N(W.wat, WAT) : WAT);
      const tleft = () => Math.max(0, Math.ceil((dl - (pz || Date.now())) / 1000));
      // Toast queue so stacked events don't overlap (host side; X.event mirrors to the guest).
      const evQ = []; let evT = 0;
      const pump = () => { evT = 0; if (!evQ.length || !alive) return; X.event(evQ.shift()); if (evQ.length) evT = setTimeout(pump, 2300); };
      const toast = t => { evQ.push(t); if (!evT) pump(); };
      const pack = () => ({ t: W.t.map(r4), worms: { h: W.worms.h.map(w => ({ x: r4(w.x), y: r4(w.y), hp: w.hp | 0, alive: !!w.alive })), g: W.worms.g.map(w => ({ x: r4(w.x), y: r4(w.y), hp: w.hp | 0, alive: !!w.alive })) }, ammo: W.ammo, turn: W.turn, wi: W.wi, wind: W.wind, wpn: W.wpn, steps: W.steps, sg: W.sg, wat: r4(wat()), shots: W.shots, sd: W.sd, seq: W.seq, tleft: tleft(), msg: W.msg });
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
          W.wpn = a.w; W.msg = WP[a.w].tap ? 'Tap the map to pick a target.' : ''; sync(); paintHud(); return;
        }
        if (a.k === 'walk') {
          if (W.steps >= 12) return; const w = cur(); const nx = clamp(w.x + (N(a.d, 1) > 0 ? 0.012 : -0.012), 0.02, 0.98), ng = gAt(W.t, nx);
          if (ng > w.y - 0.03) {
            const drop = ng - w.y; w.x = r4(nx); w.y = r4(ng); W.steps++;
            if (drop > 0.09) { const dmg = Math.round((drop - 0.09) * 220); w.hp -= dmg; W.msg = `Ouch, −${dmg} fall`; }
            if (w.y >= wat() || w.hp <= 0) { w.alive = false; w.hp = 0; reportDeaths([[k, W.wi[k], w.y >= wat() ? 'd' : 'k']]); if (won()) return; nextTurn(); }
          }
          sync(); paintHud(); return;
        }
        if (a.k === 'jump') { if (W.steps > 9) return; W.steps += 3; runSim({ k: 'jump', d: N(a.d, 1) > 0 ? 1 : -1 }, false); return; }
        if (a.k === 'tap') {
          const x = clamp(N(a.x, 0.5), 0.02, 0.98), wp = W.wpn;
          if (!WP[wp].tap || ammoOf(k, wp) === 0) return;
          W.ammo[k][wp]--;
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
        for (const [kk, i, dmg, love] of sim.hurt) if (love) toast(`💋 Love bomb! ${H().moment(kk, 15)}`);
        const deaths = sim.deaths.slice();
        if (endTurn) {
          W.shots = (W.shots | 0) + 1;
          if (W.shots > (quick ? 5 : challenge ? 7 : 10)) { // sudden death: the water rises every shot
            W.wat = Math.max(0.2, wat() - 0.02);
            if (!W.sd) { W.sd = 1; X.event('🌊 Sudden death — the water is rising!'); }
            for (const kk of KK) W.worms[kk].forEach((w, i) => { if (w.alive && w.y >= W.wat) { w.alive = false; w.hp = 0; deaths.push([kk, i, 'd']); } });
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
      function boomFx(b) {
        const [, x, y, R, love] = b, pr = mulberry(Math.round(x * 1e4) * 7919 + Math.round(y * 1e4));
        for (let j = 0; j < 26; j++) { const a = pr() * 6.283, s = 0.6 + pr() * 2.8; parts.push({ x: x * Wpx, y: y * Hpx, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1.2, life: 30 + pr() * 25, col: love ? (j % 2 ? '#ff5fa2' : '#ffd1e6') : (j % 3 ? '#ffb43c' : j % 2 ? '#ff5a1f' : '#6b2a1a'), heart: love && j % 4 === 0 }); }
        shake = Math.max(shake, 4 + R * 120);
        if (anim) carve(anim.T, x, y, R);
      }
      function drawWorm(x, y, col, active, hpv, name, t, lift) {
        ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = active ? 14 : 0;
        ctx.beginPath(); ctx.ellipse(x, y - 9, 6, 9, 0, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - 2, y - 13, 2.2, 0, 7); ctx.arc(x + 2.5, y - 13, 2.2, 0, 7); ctx.fill();
        ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(x - 2, y - 13, 1, 0, 7); ctx.arc(x + 2.5, y - 13, 1, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(x - 13, y - 27, 26, 4); ctx.fillStyle = col; ctx.fillRect(x - 13, y - 27, 26 * clamp(hpv, 0, 100) / 100, 4);
        ctx.font = 'bold 9px -apple-system,system-ui'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
        const lx = clamp(x, 26, Wpx - 26); ctx.fillText(`${name.split(' ').pop()} ${hpv}`, lx, y - 30 - lift);
        if (active) { ctx.fillText('▼', x, y - 41 + Math.sin(t / 150) * 3); }
      }
      function draw() {
        const w = Wpx, h = Hpx, t = performance.now();
        ctx.save();
        if (shake > 0.3) { ctx.translate(Math.sin(t * 0.09) * shake, Math.cos(t * 0.11) * shake); shake *= 0.88; } else shake = 0;
        const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1d0835'); g.addColorStop(1, '#8a1f5c'); ctx.fillStyle = g; ctx.fillRect(-20, -20, w + 40, h + 40);
        if (!W) { ctx.restore(); return; }
        const T = anim ? anim.T : W.t;
        ctx.fillStyle = '#4a1a3a'; ctx.beginPath(); ctx.moveTo(0, h);
        T.forEach((y, i) => ctx.lineTo((i / WN) * w, y * h)); ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#ff7ab0'; ctx.lineWidth = 3; ctx.beginPath(); T.forEach((y, i) => (i ? ctx.lineTo((i / WN) * w, y * h) : ctx.moveTo(0, y * h))); ctx.stroke();
        // worms
        const fi = anim ? Math.min(Math.floor(anim.i), anim.frames.length - 1) : -1;
        let wpos = null; if (anim) { for (let j = fi; j >= 0; j--) if (anim.frames[j] && anim.frames[j][1]) { wpos = anim.frames[j][1]; break; } }
        let n = 0; const drawn = [];
        for (const k of KK) W.worms[k].forEach((wm, i) => {
          const p = wpos && wpos[n] ? wpos[n] : [wm.x, wm.y]; n++;
          const x = p[0] * w, y = p[1] * h;
          if (!wm.alive) { ctx.font = '16px serif'; ctx.textAlign = 'center'; ctx.fillText('🪦', x, Math.min(p[1], wat()) * h - 2); return; }
          const lift = drawn.some(q => Math.abs(q[0] - x) < 44 && Math.abs(q[1] - y) < 14) ? 11 : 0; drawn.push([x, y - lift]);
          drawWorm(x, y, k === 'h' ? '#ff4d6d' : '#ffd23f', W.turn === k && W.wi[k] === i && !anim && !over, Number(wm.hp) | 0, wname(k, i), t, lift);
        });
        // water
        ctx.fillStyle = 'rgba(40,120,255,.55)'; const tt = t / 600; ctx.beginPath(); ctx.moveTo(0, h); for (let x = 0; x <= w; x += 8) ctx.lineTo(x, wat() * h + Math.sin(x / 20 + tt) * 3); ctx.lineTo(w, h); ctx.fill();
        // projectiles
        if (anim) {
          const f = anim.frames[fi];
          if (f && anim.i < anim.frames.length) for (const p of f[0]) { ctx.fillStyle = p[2] ? '#ff5fa2' : '#fff'; ctx.shadowColor = p[2] ? '#ff5fa2' : '#ffde59'; ctx.shadowBlur = 12; ctx.beginPath(); ctx.arc(p[0] * w, p[1] * h, 4, 0, 7); ctx.fill(); ctx.shadowBlur = 0; }
        }
        // particles
        for (const p of parts) { p.x += p.vx; p.y += p.vy; p.vy += 0.12; p.life--; ctx.globalAlpha = clamp(p.life / 30, 0, 1); ctx.fillStyle = p.col; if (p.heart) { ctx.font = '10px serif'; ctx.fillText('💗', p.x, p.y); } else ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3); }
        ctx.globalAlpha = 1; parts = parts.filter(p => p.life > 0);
        for (const fl of floats) { fl.life--; ctx.globalAlpha = clamp(fl.life / 40, 0, 1); ctx.font = 'bold 13px -apple-system'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 3; ctx.strokeText(fl.s, fl.x, fl.y - (90 - fl.life) * 0.3); ctx.fillText(fl.s, fl.x, fl.y - (90 - fl.life) * 0.3); }
        ctx.globalAlpha = 1; floats = floats.filter(f => f.life > 0);
        // wind arrow
        const wind = N(W.wind, 0);
        ctx.strokeStyle = '#9fe3ff'; ctx.fillStyle = '#9fe3ff'; ctx.lineWidth = 3; const cx = w / 2, L = wind * 4;
        ctx.font = 'bold 10px -apple-system'; ctx.textAlign = 'center'; ctx.fillText('WIND', cx, 12);
        if (wind) { ctx.beginPath(); ctx.moveTo(cx - L, 20); ctx.lineTo(cx + L, 20); ctx.stroke(); ctx.beginPath(); ctx.moveTo(cx + L + Math.sign(L) * 6, 20); ctx.lineTo(cx + L, 15); ctx.lineTo(cx + L, 25); ctx.fill(); }
        else ctx.fillText('calm', cx, 24);
        // aim + trajectory preview (first 25% of the path)
        if (aim && W && myTurn() && WP[W.wpn].aim) {
          const wm = cur(), v = aimVec();
          if (v.len > 0.01) {
            const [vx, vy] = launch(W.wpn, v.ang, v.pow), p = { k: W.wpn, x: wm.x, y: wm.y - 0.04, vx, vy, wind: WP[W.wpn].wind }, path = [];
            for (let s = 0; s < 900; s++) { stepProj(p, wind); if (p.x < 0 || p.x > 1 || p.y > 1 || p.y >= gAt(W.t, p.x)) break; path.push([p.x, p.y]); }
            const show = W.wpn === 'baz' || W.wpn === 'gren' ? Math.ceil(path.length * 0.25) : Math.min(path.length, 20);
            ctx.fillStyle = 'rgba(255,255,255,.85)';
            for (let s = 0; s < show; s += 4) { ctx.beginPath(); ctx.arc(path[s][0] * w, path[s][1] * h, 2, 0, 7); ctx.fill(); }
            ctx.fillStyle = `hsl(${120 - v.pow * 120},90%,55%)`; ctx.fillRect(8, h - 12, (w - 16) * v.pow, 5);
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
