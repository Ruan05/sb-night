// Three original score duels. The host resolves the same shot model used for the on-screen replay.
(function () {
  const H = () => window.HM;
  const pair = () => ({ h: 0, g: 0 });
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const integer = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
  const spot = (cls, x, y) => `<i class="${cls}" style="--x:${x}%;--y:${y}%"></i>`;
  const finish = (g, h, n) => { g.winner = h === n ? 'draw' : h > n ? 'h' : 'g'; };
  const boardScore = (score, unit = '') => `<div class="sport-score">${['h','g'].map(k => `<span><b>${score[k]}${unit}</b> ${H().esc(H().nm(k))}</span>`).join('')}</div>`;
  const sliders = (aim, power, label = 'Aim') => `<div class="sport-input"><label>${label}<input class="shot-aim" type="range" min="0" max="100" value="${aim}"></label><label>Power<input class="shot-power" type="range" min="0" max="100" value="${power}"></label></div>`;

  function readMove(a, app) {
    a.aim = Number(app.querySelector('.shot-aim')?.value);
    a.power = Number(app.querySelector('.shot-power')?.value);
  }

  function projectile(g, a, from, hoops) {
    const num = g.at[from];
    // Both players face the same positions and wind, in the same order.
    const wave = Math.sin((g.seed % 97 + num * 37) * 0.6);
    const range = 59 + (num % 3) * 6;
    const wind = Math.round(wave * (g.format === 'challenge' ? 9 : 5));
    const target = hoops ? { x: 80, y: 40 } : { x: range + 14, y: 48 };
    const angle = (15 + a.aim * 0.56) * Math.PI / 180;
    const speed = (29 + a.power * 0.75) * (hoops ? 0.94 : 1);
    const points = [];
    let edge = Infinity, down = false, priorY = 85, priorX = 11;
    for (let i = 0; i < 101; i++) {
      const t = i / 65;
      const x = 11 + speed * Math.cos(angle) * t + (hoops ? 0 : wind * t * t * 0.38);
      const y = 85 - speed * Math.sin(angle) * t + (hoops ? 69 : 39) * t * t * 0.5;
      if (i % 3 === 0 && x < 101 && y < 101) points.push([Math.round(x), Math.round(y)]);
      const dy = -speed * Math.sin(angle) + (hoops ? 69 : 39) * t;
      if (hoops && dy > 0 && priorY < target.y && y >= target.y && !down) {
        const crossing = priorX + (x - priorX) * (target.y - priorY) / (y - priorY);
        edge = Math.abs(crossing - target.x); down = true;
      }
      if (!hoops) edge = Math.min(edge, Math.hypot(x - target.x, y - target.y));
      if (y > 101 || x > 110) break;
      priorY = y; priorX = x;
    }
    const value = hoops ? (edge <= 3.6 ? (num % 3 === 2 ? 3 : 2) : 0) : edge <= 2 ? 10 : edge <= 5 ? 8 : edge <= 9 ? 5 : 0;
    return { value, points, target, clean: hoops ? edge <= 1.8 : edge <= 2 };
  }

  function aimDuel(hoops) {
    return {
      name: hoops ? 'Rimlight Shootout' : 'Moonline Archery',
      emoji: hoops ? '🏀' : '🏹', desc: hoops ? 'Arc shots over the court and string together swishes.' : 'Read the wind, aim and land your final arrow for double points.',
      category: 'skill', formats: true,
      init(g) {
        g.seed = H().rnd(10000); g.at = pair(); g.score = pair(); g.streak = pair(); g.last = null;
        g.count = g.format === 'quick' ? 3 : 5;
      },
      readMove,
      move(g, from, a) {
        if (a.k !== 'launch' || !integer(a.aim, 0, 100) || !integer(a.power, 0, 100)) return false;
        const shot = projectile(g, a, from, hoops);
        const final = ++g.at[from] === g.count;
        const score = shot.value * (final && !hoops ? 2 : 1);
        g.score[from] += score; g.last = { ...shot, score, by: from };
        g.streak[from] = shot.clean ? g.streak[from] + 1 : 0;
        if (hoops && g.streak[from] === 3) H().milestone(g, H().other(from), 'Three swishes', 'strip');
        if (!hoops && !shot.value) H().milestone(g, from, 'Wide arrow');
        if (!hoops && final && shot.clean) H().milestone(g, H().other(from), 'Double-point bullseye');
        if (g.at.h === g.count && g.at.g === g.count) finish(g, g.score.h, g.score.g);
        else g.turn = H().other(from);
        return true;
      },
      render(g, mine) {
        const shot = projectile(g, { aim: 48, power: 78 }, g.turn, hoops);
        const target = shot.target;
        const num = g.at[g.turn];
        const wind = Math.round(Math.sin((g.seed % 97 + num * 37) * 0.6) * (g.format === 'challenge' ? 9 : 5));
        // Live aim: the opening arc previews the default slider values; the input listener
        // below repaints it as you drag, so the sliders aim like a sight instead of blind.
        const def = hoops ? { aim: 62, power: 99 } : { aim: 43, power: 82 };
        const preview = projectile(g, def, g.turn, hoops);
        const aimDots = preview.points.filter((_, i) => i % 2 === 0).map(([x, y]) => spot('aim-dot', x, y)).join('');
        const land = preview.points.at(-1);
        return `${boardScore(g.score)}
          <div class="sport-scene ${hoops ? 'court' : 'range'}" role="img" aria-label="${hoops ? 'Basketball court and live shot preview' : 'Archery range and live shot preview'}" data-seed="${g.seed}" data-num="${num}" data-fmt="${g.format}" data-hoops="${hoops ? 1 : 0}">
          <div class="sport-ground"></div>${spot('sport-muzzle', 11, 85)}${spot(hoops ? 'sport-rim' : 'sport-bull', target.x, target.y)}
          ${(g.last?.points || []).map(([x,y],i) => `<i class="arc-dot" style="--x:${x}%;--y:${y}%;--delay:${i*18}ms"></i>`).join('')}
          <span class="aim-live">${aimDots}${land ? spot('aim-land', land[0], land[1]) : ''}</span></div>
          <div class="sport-meta"><span>Shot ${Math.min(g.count, num+1)}/${g.count}</span><span>${hoops ? (num % 3 === 2 ? '3-point ball' : '2-point ball') : `Wind ${wind < 0 ? '←' : '→'} ${Math.abs(wind)}`}</span></div>
          ${g.last ? `<p class="shot-result">${g.last.score ? '+' + g.last.score : 'Miss'}${g.last.clean ? (hoops ? ' · Swish' : ' · Bullseye') : ''}</p>` : ''}
          ${mine ? sliders(def.aim, def.power, 'Launch angle') + '<button class="btn" data-a="mv" data-k="launch">Release shot</button>' : ''}`;
      },
      mark: () => hoops ? '🏀' : '🏹',
    };
  }

  const pinRows = [[50,31],[44,25],[56,25],[38,19],[50,19],[62,19],[32,13],[44,13],[56,13],[68,13]];
  const newBowler = () => ({ frames: [], now: [], pins: pinRows.map((_, i) => i) });
  function bowlingScore(frames) {
    const balls = frames.flat();
    let cursor = 0, total = 0;
    for (let i = 0; i < frames.length; i++) {
      const f = frames[i], hits = f[0] + (f[1] || 0);
      total += i === frames.length - 1 && f.length > 2
        ? hits + f[2]
        : hits + (f[0] === 10 ? (balls[cursor+1] || 0) + (balls[cursor+2] || 0) : hits === 10 ? balls[cursor+2] || 0 : 0);
      cursor += f.length;
    }
    return total;
  }
  const bowling = {
    name: window.HM_FAMILY ? 'Tenpin Lanes' : 'Velvet Lanes', emoji: '🎳', desc: 'Slide Line onto the pocket just off centre, add Power for carry. Strike, spare and gutter scoring over frames.',
    category: 'skill', formats: true,
    init(g) { g.b = { h: newBowler(), g: newBowler() }; g.count = g.format === 'quick' ? 3 : g.format === 'challenge' ? 10 : 5; g.roll = null; },
    readMove,
    move(g, from, a) {
      if (a.k !== 'bowl' || !integer(a.aim, 0, 100) || !integer(a.power, 0, 100)) return false;
      const p = g.b[from], foe = H().other(from), lastFrame = p.frames.length === g.count - 1;
      // Ball line: the aim slider steers, power adds drift, and the carry window grows smoothly
      // with power (5–10) — no cliff that turns any strong roll into a strike. Pins fall two
      // ways: struck directly, or toppled by a neighbour (pin action, radius 9). A strong roll
      // into the pocket (|x-50| ≤ 4 at power ≥ 70) sweeps the rack, like real carry.
      p.aim = a.aim; p.power = a.power;
      const x = 50 + (a.aim - 50) * 1.12 + (a.power - 65) * 0.28;
      const gutter = x < 24 || x > 76;
      const carry = 5 + a.power * 0.05;
      const line = i => Math.abs(pinRows[i][0] - x - (31 - pinRows[i][1]) * (a.aim - 50) / 120);
      const direct = gutter ? [] : p.pins.filter(i => line(i) < carry);
      // pin action: only a solidly struck pin (well inside the carry window) drives through
      // the rack and topples its neighbours; a graze just deflects.
      const solid = direct.filter(i => line(i) < carry * 0.55);
      const chain = gutter ? [] : solid.flatMap(i => p.pins.filter(j => !direct.includes(j)
        && Math.hypot(pinRows[j][0] - pinRows[i][0], pinRows[j][1] - pinRows[i][1]) < 9));
      const pocket = !gutter && Math.abs(x - 50) <= 3 && a.power >= 70;
      const hit = pocket ? p.pins.slice() : [...new Set(direct.concat(chain))];
      p.pins = p.pins.filter(i => !hit.includes(i)); p.now.push(hit.length);
      const [first, second] = p.now;
      g.roll = { x: clamp(Math.round(x), 8, 92), hit: hit.length, gutter, down: hit };
      if (hit.length === 10) H().milestone(g, foe, 'Strike', 'strip');
      if (gutter) H().milestone(g, from, 'Gutter ball', 'strip');
      const done = lastFrame
        ? p.now.length === 3 || (p.now.length === 2 && first !== 10 && first + second !== 10)
        : first === 10 || p.now.length === 2;
      if (!done) { if (!p.pins.length) p.pins = newBowler().pins; return true; }
      // The final frame already contains all bonus deliveries.
      p.frames.push(p.now); p.now = []; p.pins = newBowler().pins;
      if (p.frames.length === g.count && g.b[foe].frames.length === g.count) finish(g, bowlingScore(g.b.h.frames), bowlingScore(g.b.g.frames));
      else g.turn = foe;
      return true;
    },
    render(g, mine) {
      const p = g.b[g.turn], score = { h: bowlingScore(g.b.h.frames), g: bowlingScore(g.b.g.frames) };
      return `${boardScore(score)}<div class="sport-scene alley" role="img" aria-label="Bowling lane with ten pins">
        <div class="lane-wood"></div>${pinRows.map(([x,y],i) => spot(p.pins.includes(i) ? 'sport-pin' : 'sport-pin down', x,y)).join('')}
        ${g.roll ? `<i class="bowling-ball" style="--x:${g.roll.x}%;--y:${g.roll.gutter ? 37 : 25}%"></i>` : ''}</div>
        <div class="sport-meta"><span>Frame ${Math.min(g.count,p.frames.length+1)}/${g.count}</span><span>${g.roll ? g.roll.gutter ? 'Gutter' : g.roll.hit === 10 ? 'Strike!' : g.roll.hit + ' pins' : 'First roll'}</span></div>
        ${mine ? sliders(p.aim ?? 50, p.power ?? 45, 'Line') + '<button class="btn" data-a="mv" data-k="bowl">Roll</button>' : ''}`;
    },
    mark: () => '🎳',
  };

  // Live aim repaint: dragging the angle/power sliders redraws the preview arc and landing
  // marker instantly, using the same projectile model that will score the shot.
  document.addEventListener('input', event => {
    const input = event.target.closest('.sport-input');
    const scene = document.querySelector('.sport-scene[data-seed]');
    if (!input || !scene || !window.HM) return;
    const aim = Number(input.parentElement.querySelector('.shot-aim')?.value);
    const power = Number(input.parentElement.querySelector('.shot-power')?.value);
    if (!Number.isInteger(aim) || !Number.isInteger(power)) return;
    const live = scene.querySelector('.aim-live');
    if (!live) return;
    const fake = { seed: +scene.dataset.seed, at: { h: +scene.dataset.num, g: +scene.dataset.num }, format: scene.dataset.fmt };
    const preview = projectile(fake, { aim, power }, 'h', scene.dataset.hoops === '1');
    live.innerHTML = preview.points.filter((_, i) => i % 2 === 0).map(([x, y]) => spot('aim-dot', x, y)).join('')
      + (preview.points.length ? spot('aim-land', preview.points.at(-1)[0], preview.points.at(-1)[1]) : '');
  });

  window.HM_SPORTS = { archery: aimDuel(false), basket: aimDuel(true), bowling };
})();
