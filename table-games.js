// Original, host-scored games. Boards use CSS and native controls for touch and keyboard play.
(function () {
  const H = () => window.HM;
  const players = ['h', 'g'];
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const counts = (format, quick, classic, challenge) => format === 'quick' ? quick : format === 'challenge' ? challenge : classic;
  const win = (h, g) => h === g ? 'draw' : h > g ? 'h' : 'g';
  const scores = (g, values) => `<div class="rthud">${players.map(k => `<span>${H().esc(H().nm(k))} <b>${values[k]}</b></span>`).join('')}</div>`;
  const dot = (cls, x, y) => `<i class="${cls}" style="--x:${x}%;--y:${y}%"></i>`;
  const exactInt = (value, lo, hi) => Number.isInteger(value) && value >= lo && value <= hi;

  const darts = {
    name: 'Neon Darts', emoji: '🎯', desc: 'Time the drifting sight on a quick two-axis sweep — the bull is small and the clock is honest.',
    init(g) {
      g.throws = { h: 0, g: 0 }; g.score = { h: 0, g: 0 };
      g.limit = counts(g.format, 3, 5, 5); g.shots = [];
      g.reverse = H().rnd(2);
    },
    readMove(a, app) {
      if (a.k !== 'throw') return;
      const board = app.querySelector('.dartboard'), sight = board?.querySelector('.dart-sight');
      if (!sight) return;
      const r = board.getBoundingClientRect(), p = sight.getBoundingClientRect();
      a.x = clamp(Math.round(100 * (p.left + p.width / 2 - r.left) / r.width), 0, 100);
      a.y = clamp(Math.round(100 * (p.top + p.height / 2 - r.top) / r.height), 0, 100);
    },
    move(g, from, a) {
      if (a.k !== 'throw' || !exactInt(a.x, 0, 100) || !exactInt(a.y, 0, 100)) return false;
      const d = Math.hypot(a.x - 50, a.y - 50), bull = g.format === 'challenge' ? 3 : 4;
      const score = d <= bull ? 50 : d <= 11 ? 30 : d <= 18 ? 20 : d <= 32 ? 10 : 0;
      if (d <= bull) H().milestone(g, H().other(from), 'Bullseye');
      else if (Math.abs(d - 30) <= 3) H().milestone(g, H().other(from), 'Fire ring');
      g.shots.push({ x: a.x, y: a.y, by: from, score }); g.score[from] += score; g.throws[from]++;
      if (players.every(k => g.throws[k] === g.limit)) g.winner = win(g.score.h, g.score.g);
      else g.turn = H().other(from);
      return true;
    },
    render(g, mine) {
      const last = g.shots.at(-1), fast = g.format === 'challenge';
      return `${scores(g, g.score)}<div class="table-board dartboard" ${mine ? 'data-dart-flick' : ''} role="img" aria-label="Dartboard with moving sight and previous throw">
        ${g.shots.slice(-6).map(s => dot('table-dot dart-' + s.by, s.x, s.y)).join('')}
        ${mine ? `<span class="dart-sweep" style="--speed:${fast ? 600 : 950}ms;--dir:${(g.shots.length + g.reverse) % 2 ? 'alternate-reverse' : 'alternate'}"><span class="dart-sight"></span></span>` : ''}
        </div><p>${last ? `Last dart · ${last.score} points · ` : ''}${g.shots.length}/${2 * g.limit} throws</p>
        ${mine ? '<button class="btn" data-a="mv" data-k="throw">Throw dart</button>' : ''}`;
    },
    mark: () => '🎯',
  };

  const holes = [
    { start: [20, 76], cup: [74, 24], sand: [54, 61, 13], wall: [47, 50, 30, 4] },
    { start: [16, 28], cup: [83, 72], sand: [57, 52, 15], wall: [46, 48, 4, 28] },
    { start: [20, 84], cup: [68, 18], sand: [70, 65, 13], wall: [44, 51, 26, 4] },
    { start: [17, 50], cup: [85, 50], sand: [61, 73, 14], wall: [48, 50, 6, 34] },
  ];
  function putt(x, y, degrees, power, hole, challenge) {
    let vx = Math.cos(degrees * Math.PI / 180) * power / 12;
    let vy = -Math.sin(degrees * Math.PI / 180) * power / 12;
    const [sx, sy, sr] = hole.sand, [wx, wy, ww, wh] = hole.wall;
    const path = [];
    const blocked = (a, b) => challenge && Math.abs(a - wx) <= ww / 2 + 1 && Math.abs(b - wy) <= wh / 2 + 1;
    for (let step = 0; step < 95 && Math.hypot(vx, vy) >= 0.16; step++) {
      if (x + vx < 4 || x + vx > 96 || blocked(x + vx, y)) vx *= -0.7; else x += vx;
      if (y + vy < 4 || y + vy > 96 || blocked(x, y + vy)) vy *= -0.7; else y += vy;
      if (step % 4 === 0) path.push([Math.round(x), Math.round(y)]);
      if (Math.hypot(x - hole.cup[0], y - hole.cup[1]) <= 2.8 && Math.hypot(vx, vy) < 2.3) return { x: hole.cup[0], y: hole.cup[1], path, sunk: true };
      const drag = Math.hypot(x - sx, y - sy) <= sr ? 0.82 : 0.944;
      vx *= drag; vy *= drag;
    }
    return { x, y, path, sunk: false };
  }
  const makeBall = hole => ({ x: hole.start[0], y: hole.start[1], strokes: 0, done: false, path: [] });
  const golf = {
    name: window.HM_FAMILY ? 'Mini Golf' : 'After Dark Mini Golf', emoji: '⛳', desc: 'Read the green yourself: aim, judge power, bank off edges, dodge sand and the wall.', simul: true,
    init(g) {
      g.offset = H().rnd(holes.length); g.hole = 0; g.limit = counts(g.format, 1, 3, 4);
      g.cards = { h: [], g: [] }; this.reset(g);
    },
    course(g) { return holes[(g.hole + g.offset) % holes.length]; },
    reset(g) { g.balls = { h: makeBall(this.course(g)), g: makeBall(this.course(g)) }; },
    readMove(a, app) {
      const { S, mode, me } = H();
      a.hole = S.g.hole;
      a.stroke = S.g.balls[mode === 'solo' ? S.g.turn : me].strokes;
      a.angle = Number(app.querySelector('#golf-angle')?.value);
      a.power = Number(app.querySelector('#golf-power')?.value);
    },
    move(g, from, a) {
      if (a.hole !== g.hole || a.stroke !== g.balls[from].strokes || (H().mode === 'solo' && from !== g.turn) || g.balls[from].done || a.k !== 'putt' || !exactInt(a.angle, 0, 359) || !exactInt(a.power, 10, 96)) return false;
      const ball = g.balls[from], foe = H().other(from);
      ball.aim = a.angle; ball.pow = a.power; // sliders remember the last shot — no free pre-aim
      Object.assign(ball, putt(ball.x, ball.y, a.angle, a.power, this.course(g), g.format !== 'quick'));
      ball.strokes++;
      ball.done = ball.sunk || ball.strokes === 6;
      if (ball.sunk && ball.strokes === 1) H().milestone(g, foe, 'Hole-in-one');
      if (ball.strokes === 4) H().milestone(g, from, 'Over par', 'strip');
      if (!g.balls[foe].done) g.turn = foe;
      if (!players.every(k => g.balls[k].done)) return true;
      for (const k of players) g.cards[k].push(g.balls[k].sunk ? g.balls[k].strokes : 8);
      if (g.hole + 1 === g.limit) {
        const total = k => g.cards[k].reduce((sum, n) => sum + n, 0);
        g.winner = win(total('g'), total('h'));
      } else { g.hole++; this.reset(g); }
      return true;
    },
    render(g, mine) {
      const k = H().mode === 'solo' ? g.turn : H().me;
      const hole = this.course(g), ball = g.balls[k];
      mine = mine && !ball.done;
      const totals = Object.fromEntries(players.map(k => [k, g.cards[k].reduce((sum, n) => sum + n, 0)]));
      const [sx, sy, sr] = hole.sand, [wx, wy, ww, wh] = hole.wall;
      // No cup-pointing default: the angle slider opens on the last shot's line (0° to start),
      // so reading the green — not pressing Putt — is the game.
      const angle = ball.aim ?? 0;
      return `${scores(g, totals)}<p>Hole ${g.hole + 1}/${g.limit} · ${ball.strokes}/6 strokes this hole</p>
        <div class="table-board golf-board" role="img" aria-label="Mini golf green, balls, cup and hazards">
        <i class="golf-sand" style="--x:${sx}%;--y:${sy}%;--size:${2 * sr}%"></i>
        ${g.format !== 'quick' ? `<i class="golf-wall" style="--x:${wx}%;--y:${wy}%;--w:${ww}%;--h:${wh}%"></i>` : ''}
        ${dot('golf-cup', ...hole.cup)}
        ${players.map(k => g.balls[k].path.map(p => dot('golf-trail dart-' + k, ...p)).join('') + dot('table-dot dart-' + k, g.balls[k].x, g.balls[k].y)).join('')}
        ${mine ? `<i class="golf-aim" style="--x:${ball.x}%;--y:${ball.y}%;--angle:${-angle}deg"></i>` : ''}</div>
        ${mine ? `<div class="golf-controls"><label>Aim <input id="golf-angle" type="range" min="0" max="359" value="${angle}"></label>
          <label>Power <input id="golf-power" type="range" min="10" max="96" value="${ball.pow ?? 45}"></label></div>
          <button class="btn" data-a="mv" data-k="putt">Putt</button>` : ''}`;
    },
    mark: () => '⛳',
  };
  document.addEventListener('input', e => {
    if (e.target.id === 'golf-angle') document.querySelector('.golf-aim')?.style.setProperty('--angle', `${-e.target.value}deg`);
  });

  const stances = { shove: ['Shove', 'beats Feint'], brace: ['Brace', 'beats Shove'], feint: ['Feint', 'beats Brace'] };
  const beats = { shove: 'feint', brace: 'shove', feint: 'brace' };
  const ring = {
    name: 'Ring Out', emoji: '🤼', desc: window.HM_FAMILY ? 'Secretly shove, brace or feint. Outread the other player and push them over the rope.' : 'Secretly shove, brace or feint. Outread your partner and push them over the rope.',
    simul: true,
    init(g) { g.picks = { h: null, g: null }; g.edge = 0; g.round = 0; g.last = null; },
    secretTurn: g => g.picks.h == null ? 'h' : 'g',
    move(g, from, a) {
      if (!Object.hasOwn(stances, a.k) || g.picks[from]) return false;
      g.picks[from] = a.k;
      if (!g.picks.h || !g.picks.g) return true;
      const { h, g: guest } = g.picks, lead = h === guest ? 'draw' : beats[h] === guest ? 'h' : 'g';
      g.round++;
      const push = g.format === 'challenge' && g.last?.lead === lead ? 2 : 1;
      g.edge += lead === 'draw' ? 0 : lead === 'h' ? push : -push;
      g.last = { h, g: guest, lead }; g.picks = { h: null, g: null };
      if (Math.abs(g.edge) >= counts(g.format, 2, 3, 4) || g.round >= counts(g.format, 5, 9, 12)) g.winner = win(g.edge, 0);
      return true;
    },
    view(g) { if (g.picks.h) g.picks.h = true; },
    render(g, mine) {
      const { me, nm, esc } = H(), limit = counts(g.format, 2, 3, 4);
      const pos = clamp(50 + 37 * g.edge / limit, 13, 87);
      return `<div class="ring-names"><span>🔴 ${esc(nm('h'))}</span><span>${esc(nm('g'))} 🟡</span></div>
        <div class="ring-strip" role="meter" aria-label="Ring position" aria-valuemin="${-limit}" aria-valuemax="${limit}" aria-valuenow="${clamp(g.edge, -limit, limit)}">
          ${dot('ring-fighter dart-h', pos - 4, 50)}${dot('ring-fighter dart-g', pos + 4, 50)}
        </div><p>Round ${g.round}/${counts(g.format, 5, 9, 12)}${g.last ? ` · ${stances[g.last.h][0]} vs ${stances[g.last.g][0]}` : ''}</p>
        ${mine && !g.picks[me] ? `<div class="seg">${Object.entries(stances).map(([k, [label, hint]]) => `<button class="chip" data-a="mv" data-k="${k}">${label} <small>${hint}</small></button>`).join('')}</div>` : mine ? `<p>Move locked. Waiting for ${window.HM_FAMILY ? 'the other player' : 'your partner'}.</p>` : ''}`;
    },
    mark: () => '🤼',
  };
  let flick = null;
  document.addEventListener('pointerdown', e => {
    const board = e.target.closest('[data-dart-flick]');
    if (!board) return;
    flick = { id: e.pointerId, board, x:e.clientX, y:e.clientY };
    board.setPointerCapture(e.pointerId);
  });
  document.addEventListener('pointercancel', e => { if (flick?.id === e.pointerId) flick = null; });
  document.addEventListener('pointerup', e => {
    const f = flick;
    if (f?.id !== e.pointerId) return;
    flick = null;
    const r = f.board.getBoundingClientRect(), dx=e.clientX-f.x, dy=e.clientY-f.y;
    if (!f.board.isConnected || dy > -r.height * .08) return;
    const x = Math.round(clamp((e.clientX - r.left + dx * .18) / r.width * 100,0,100));
    const y = Math.round(clamp((e.clientY - r.top + dy * .25) / r.height * 100,0,100));
    H().action({ a:'mv', k:'throw', x, y });
  });

  window.HM_TABLE_GAMES = { darts, golf, ring };
})();
