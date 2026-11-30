// Hot Moves: classic 2-player games with spicy stakes. The host (or the only phone, in solo mode) owns the state.
// Every dynamic string shown to players passes through esc().
(function () {
  const $app = document.getElementById('app');
  const $banner = document.getElementById('banner');
  const rnd = n => { const b = new Uint32Array(1); crypto.getRandomValues(b); return b[0] % n; };
  const token = () => { const b = new Uint8Array(12); crypto.getRandomValues(b); return Array.from(b, x => x.toString(16).padStart(2, '0')).join(''); };
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const other = k => (k === 'h' ? 'g' : 'h');
  const FAMILY = () => !!window.HM_FAMILY;
  const storeKey = k => (FAMILY() ? 'fam-' + k : k);
  const clone = o => JSON.parse(JSON.stringify(o));
  const num = v => (Number.isFinite(+v) ? +v : 0);

  let S = null, me = 'h', mode = null, bus = null, skew = 0, net = 'offline';
  let matchFormat = 'classic', category = 'all', sessionPlan = 'quick';
  const playlists = { quick: ['darts','ring','golf'], classic: ['arch','gaunt','e8','bowl','whunt'] };
  const groupOf = (id, G) => G.category || CATEGORY[id] || (['quiz','draw','charades'].includes(id) ? 'party' : ['darts','golf','pool','pong','hockey'].includes(id) ? 'skill' : G.rt ? 'arcade' : 'table');
  const neutral = () => !!(S && (S.noStakes || S.g?.quiet));
  let sound = false;
  function theme() {
    let selected;
    try { selected = localStorage.getItem('hm-style'); } catch (_) {}
    document.body.classList.toggle('print-edition', selected === 'print' || new URLSearchParams(location.search).get('theme') === 'print');
  }
  theme();
  // v6: food play starts excluded on every phone; either player can turn it back on. Photos are never a setup exclusion.
  const freshDraft = () => ({ nos: FAMILY() ? [] : HMCards.defaultOff(), quiet: FAMILY() });
  const setupTags = () => TAGS.filter(([k]) => !HMCards.hiddenTags().includes(k));
  let lastHolder = null, draft = freshDraft(), joinTimer = null, soloPeek = null;
  const joinCode = new URLSearchParams(location.search).get('join');

  const TIE = [
    ['Tie! Hold hands and kiss for the whole timer.', 'Tie! Swap one compliment each — make it count.'],
    ['Tie! Kiss for the whole timer. First to pull away picks nothing next round.', 'Tie! Both remove one item of clothing.'],
    ['Tie! Undress each other by one item — at the same time.', 'Tie! Five-minute make-out, starting now.'],
    ['Tie! You both win — take it to the bedroom for the whole timer.', 'Tie! Each of you gives one command; the other follows.'],
  ];
  TIE.push(...(window.TIE_X || []));
  const nm = k => (S && S.players[k].name) || (k === 'h' ? 'Player 1' : 'Player 2');
  const fill = (t, active) => t.replace(/\{P\}/g, () => nm(other(active))).replace(/\{M\}/g, () => nm(active));
  const nos = () => new Set([...(S.players.h.nos || []), ...(S.players.g.nos || [])]);
  // Per-category shuffle bag (cards-engine.js). The bag is part of the saved session, so a reload
  // continues the same night without repeats until every eligible card in that category was dealt.
  function pick(key, list, n) {
    const banned = nos();
    S.bags = S.bags && typeof S.bags === 'object' ? S.bags : {};
    return HMCards.draw(S.bags, key, list, n, rnd, c => !c.tags.some(t => banned.has(t)));
  }
  // A dealt card as the UI and state carry it. Every field has a safe default.
  // Every content field passes through (id, kind, both, alt, when, contact, n, voucher, pose, and for media
  // mode, frame, who, tone, dur); text fields are filled with names. A pose card draws a two-person pose.
  const COUPLE = p => p.kind === 'couple' && !(p.tags || []).some(t => nos().has(t) || (t === 'penetration' && S.lvl < CROWN));
  function dealt(x, who, extra) {
    const c = { ...x, t: fill(x.t, who), sec: 0, r: x.r ? fill(x.r, who) : null, n: x.n || 1, kind: x.kind || 'dare',
      alt: x.alt ? fill(x.alt, who) : null, both: x.both === true, tags: x.tags || [], when: x.when || null, contact: x.contact || null, ...extra };
    if ((c.pose || c.kind === 'pose') && window.PoseCards) { const i = PoseCards.pick(rnd, null, COUPLE); if (Number.isInteger(i)) c.poseIdx = i; else if (c.kind === 'pose') return null; }
    return c;
  }
  const secs = (s, L) => (L >= 3 ? Math.max(s || 0, s ? 60 : 0) : s || 30);
  const tieCard = L => {
    const legacy = (TIE[L] || []).map((t, i) => (typeof t === 'string' ? { t, tags: (TIE_TAGS[L] || [])[i] || [] } : t));
    const [c] = pick('tie' + L, window.TIE_CARDS?.[L]?.length ? TIE_CARDS[L] : legacy, 1);
    return { t: c ? c.t : TIE[0][0], sec: c?.sec || 60, id: c?.id || 'tie0', kind: 'request', both: true, alt: c?.alt || null, tags: c?.tags || [] };
  };
  const sexOf = k => (S && S.players[k] && S.players[k].sex) || null;
  const pairSex = k => { const a = sexOf(k), b = sexOf(other(k)); return a && b && a !== b ? a : null; };
  // Game-event toasts (HM_TOASTS[family][level]). {M} is always the player who pays: for a bad event pass the
  // unlucky player, for a good event (flip, combo, capture, score) pass the achiever's partner. Tagged and
  // shuffle-bagged; physical ones are owed at the next pause, so a live board never waits on them.
  function toast(fam, payer) {
    if (!S || neutral() || !['h', 'g'].includes(payer)) return '';
    const deck = window.HM_TOASTS?.[fam]?.[Math.min(S.lvl, (HM_TOASTS[fam].length || 1) - 1)];
    if (!deck?.length) return '';
    const [c] = pick('toast-' + fam + '-' + S.lvl, deck, 1);
    return c ? fill(c.t, payer) : '';
  }
  const TRIG_FAMILY = { bust: 'crash', sunk: 'kill' };
  function trig(kind, active) {
    if (neutral() || (S?.phase === 'play' && GAMES[S.gameId]?.rt)) return '';
    if (TRIG_FAMILY[kind] && window.HM_TOASTS?.[TRIG_FAMILY[kind]]) { const t = toast(TRIG_FAMILY[kind], active); if (t) return t; }
    const ban = nos(), sx = pairSex(active), G = window.SEXED && SEXED[kind] && SEXED[kind][S.lvl];
    if (sx && G && G[sx] && !G[sx][1].some(x => ban.has(x)) && rnd(3)) return fill(G[sx][0], active);
    for (let L = S.lvl; L >= 0; L--) if (!(TRIGGERS[kind + 'Tags'][L] || []).some(x => ban.has(x))) return fill(TRIGGERS[kind][L], active);
    return fill(TRIGGERS[kind][0], active);
  }

  // ================= GAMES =================
  const LINES3 = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  const GAMES = {
    ttt: {
      name: 'Tic-Tac-Toe', emoji: '❌', desc: 'Three in a row.',
      init: g => { g.b = Array(9).fill(null); },
      move(g, from, m) {
        const i = m.i | 0; if (g.b[i] || i < 0 || i > 8) return false;
        g.b[i] = from;
        if (LINES3.some(l => l.every(x => g.b[x] === from))) g.winner = from;
        else if (g.b.every(Boolean)) g.winner = 'draw';
        else g.turn = other(from);
        return true;
      },
      render: (g, mine) => `<div class="board ttt">${g.b.map((c, i) => `<button class="cell" ${!c && mine ? `data-a="mv" data-i="${i}"` : 'disabled'}>${c ? (c === 'h' ? '❌' : '⭕') : ''}</button>`).join('')}</div>`,
      mark: k => (k === 'h' ? '❌' : '⭕'),
    },
    c4: {
      name: 'Connect Four', emoji: '🔴', desc: 'Drop discs, line up four.',
      init: g => { g.b = Array(42).fill(null); g.lastI = -1; },
      move(g, from, m) {
        const c = m.i | 0; if (c < 0 || c > 6) return false;
        let r = 5; while (r >= 0 && g.b[r * 7 + c]) r--;
        if (r < 0) return false;
        g.b[r * 7 + c] = from; g.lastI = r * 7 + c;
        const at = (rr, cc) => (rr >= 0 && rr < 6 && cc >= 0 && cc < 7 ? g.b[rr * 7 + cc] : null);
        const win = [[0, 1], [1, 0], [1, 1], [1, -1]].some(([dr, dc]) => {
          let n = 1;
          for (let k = 1; at(r + dr * k, c + dc * k) === from; k++) n++;
          for (let k = 1; at(r - dr * k, c - dc * k) === from; k++) n++;
          return n >= 4;
        });
        if (win) g.winner = from; else if (g.b.every(Boolean)) g.winner = 'draw'; else g.turn = other(from);
        return true;
      },
      render: (g, mine) => `<div class="board c4">${g.b.map((x, i) => `<button class="cell ${x ? 'd' + x : ''} ${i === g.lastI ? 'drop' : ''}" ${mine ? `data-a="mv" data-i="${i % 7}"` : 'disabled'}></button>`).join('')}</div><p class="muted small">Tap a column to drop.</p>`,
      mark: k => (k === 'h' ? '🔴' : '🟡'),
    },
    dots: {
      name: 'Dots & Boxes', emoji: '🔲', desc: 'Close a box, go again.',
      init: g => { g.lines = {}; g.box = Array(9).fill(null); g.score = { h: 0, g: 0 }; },
      move(g, from, m) {
        const id = String(m.l || '');
        if (!/^[hv]-\d-\d$/.test(id) || g.lines[id]) return false;
        const [t, r, c] = [id[0], +id[2], +id[4]];
        if ((t === 'h' && (r > 3 || c > 2)) || (t === 'v' && (r > 2 || c > 3))) return false;
        g.lines[id] = from;
        let made = 0;
        for (let br = 0; br < 3; br++) for (let bc = 0; bc < 3; bc++) {
          const k = br * 3 + bc;
          if (g.box[k]) continue;
          if (g.lines[`h-${br}-${bc}`] && g.lines[`h-${br + 1}-${bc}`] && g.lines[`v-${br}-${bc}`] && g.lines[`v-${br}-${bc + 1}`]) { g.box[k] = from; g.score[from]++; made++; }
        }
        if (g.box.every(Boolean)) g.winner = g.score.h > g.score.g ? 'h' : 'g';
        else if (!made) g.turn = other(from);
        return true;
      },
      render(g, mine) {
        let h = '<div class="board dots">';
        for (let R = 0; R < 7; R++) for (let C = 0; C < 7; C++) {
          if (R % 2 === 0 && C % 2 === 0) h += '<i class="dot"></i>';
          else if (R % 2 === 0) { const id = `h-${R / 2}-${(C - 1) / 2}`; h += `<button class="ln hz ${g.lines[id] ? 'on l' + g.lines[id] : ''}" ${!g.lines[id] && mine ? `data-a="mv" data-l="${id}"` : 'disabled'}></button>`; }
          else if (C % 2 === 0) { const id = `v-${(R - 1) / 2}-${C / 2}`; h += `<button class="ln vt ${g.lines[id] ? 'on l' + g.lines[id] : ''}" ${!g.lines[id] && mine ? `data-a="mv" data-l="${id}"` : 'disabled'}></button>`; }
          else { const o = g.box[((R - 1) / 2) * 3 + (C - 1) / 2]; h += `<i class="bx ${o ? 'b' + o : ''}">${o ? esc([...nm(o)][0]) : ''}</i>`; }
        }
        return h + `</div><p class="muted small">${esc(nm('h'))} ${g.score.h} · ${g.score.g} ${esc(nm('g'))}</p>`;
      },
      mark: k => (k === 'h' ? '🟥' : '🟨'),
    },
    memo: {
      name: 'Memory Match', emoji: '🃏', desc: 'Find pairs — each pair earns a moment.',
      init: g => { const faces = FAMILY() ? ['🎲', '🎯', '⚽', '🎨', '🎈', '🧩'] : ['💋', '🔥', '🍓', '🌙', '🫦', '🍷']; g.cards = shuffle([...faces, ...faces]); g.taken = {}; g.open = []; g.score = { h: 0, g: 0 }; g.moment = null; },
      move(g, from, m) {
        if (m.flipback) { if (g.open.length !== 2) return false; g.open = []; g.turn = other(from); return true; }
        const i = m.i | 0;
        if (g.open.length >= 2 || g.taken[i] || g.open.includes(i) || i < 0 || i > 11) return false;
        g.open.push(i); g.moment = null;
        if (g.open.length === 2) {
          const [a, b] = g.open;
          if (g.cards[a] === g.cards[b]) {
            g.taken[a] = g.taken[b] = from; g.score[from]++; g.open = [];
            g.moment = `${nm(from)} found ${g.cards[a]}! ${moment(other(from), 10)}`;
            if (Object.keys(g.taken).length === 12) g.winner = g.score.h === g.score.g ? 'draw' : (g.score.h > g.score.g ? 'h' : 'g');
          }
        }
        return true;
      },
      render(g, mine) {
        const peek = g.open.length === 2;
        return `${g.moment ? `<p class="notice">${esc(g.moment)}</p>` : ''}<div class="board memo">${g.cards.map((c, i) => {
          const up = g.taken[i] || g.open.includes(i);
          return `<button class="cell card2 ${up ? 'up' : ''} ${g.taken[i] ? 't' + g.taken[i] : ''}" ${!up && mine && !peek ? `data-a="mv" data-i="${i}"` : 'disabled'}>${up ? c : '🕯️'}</button>`;
        }).join('')}</div>
        ${peek ? (mine ? `<button class="btn ghost" data-a="mv" data-flipback="1">No match — flip back</button>` : `<p class="muted">No match…</p>`) : ''}
        <p class="muted small">${esc(nm('h'))} ${g.score.h} · ${g.score.g} ${esc(nm('g'))}</p>`;
      },
      mark: () => '🃏',
    },
    rps: {
      name: 'Rock Paper Scissors', emoji: '✂️', desc: 'Secret picks, first to 2.', simul: true,
      init: g => { g.p = { h: null, g: null }; g.wins = { h: 0, g: 0 }; g.last = null; },
      move(g, from, m) {
        const p = m.p; if (!['r', 'p', 's'].includes(p) || g.p[from]) return false;
        g.p[from] = p;
        if (g.p.h && g.p.g) {
          const beats = { r: 's', p: 'r', s: 'p' };
          const w = g.p.h === g.p.g ? 'draw' : beats[g.p.h] === g.p.g ? 'h' : 'g';
          if (w !== 'draw') g.wins[w]++;
          g.last = { h: g.p.h, g: g.p.g, w }; g.p = { h: null, g: null };
          if (g.wins.h >= 2) g.winner = 'h'; else if (g.wins.g >= 2) g.winner = 'g';
        }
        return true;
      },
      render(g) {
        const E = { r: '🪨', p: '📄', s: '✂️' };
        const last = g.last ? `<div class="reveal"><div class="flip"><b>${esc(nm('h'))}</b><span class="huge">${E[g.last.h]}</span></div><div class="flip"><b>${esc(nm('g'))}</b><span class="huge">${E[g.last.g]}</span></div></div><p class="muted">${g.last.w === 'draw' ? 'Draw — again!' : esc(nm(g.last.w)) + ' takes it'}</p>` : '';
        const mineP = g.p[me];
        return `${last}<p class="muted small">${esc(nm('h'))} ${g.wins.h} · ${g.wins.g} ${esc(nm('g'))} — first to 2</p>
          ${g.winner ? '' : mineP ? `<div class="spin"></div><p class="muted">Locked in ${E[mineP]} — waiting…</p>` : `<div class="rps">${['r', 'p', 's'].map(p => `<button class="opt huge" data-a="mv" data-p="${p}" data-as="${me}">${E[p]}</button>`).join('')}</div>`}`;
      },
      mark: () => '✂️',
    },
    pig: {
      name: 'Pig (dice)', emoji: '🎲', desc: 'Push your luck to 25. A 1 loses the turn.',
      init: g => { g.tot = { h: 0, g: 0 }; g.cur = 0; g.roll = null; },
      move(g, from, m) {
        if (m.k === 'roll') {
          const d = 1 + rnd(6); g.roll = d;
          if (d === 1) { g.cur = 0; g.turn = other(from); g.bust = from; g.event = trig('bust', from); }
          else { g.cur += d; g.bust = null; g.event = null; if (g.tot[from] + g.cur >= 25) { g.tot[from] += g.cur; g.cur = 0; g.winner = from; } }
          return true;
        }
        if (m.k === 'hold') {
          if (!g.cur) return false;
          g.tot[from] += g.cur; g.cur = 0; g.roll = null; g.bust = null; g.event = null;
          if (g.tot[from] >= 25) g.winner = from; else g.turn = other(from);
          return true;
        }
        return false;
      },
      render(g, mine) {
        const F = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
        return `<div class="pig"><div><b>${esc(nm('h'))}</b><span>${g.tot.h}</span></div><div><b>${esc(nm('g'))}</b><span>${g.tot.g}</span></div></div>
          <div class="die">${g.roll ? F[g.roll] : '🎲'}</div>
          <p class="muted">${g.bust ? esc(nm(g.bust)) + ' rolled a 1 — bust! 🐷' : 'This turn: <b>' + num(g.cur) + '</b>'}</p>${g.event ? `<p class="notice big2">${esc(g.event)}</p>` : ''}
          ${mine ? `<button class="btn" data-a="mv" data-k="roll">Roll</button><button class="btn ghost" data-a="mv" data-k="hold" ${g.cur ? '' : 'disabled'}>Hold (+${g.cur})</button>` : ''}`;
      },
      mark: () => '🎲',
    },
    ship: {
      name: FAMILY() ? 'Battleship' : 'Strip Battleship', emoji: '🚢', desc: FAMILY() ? 'Sink their fleet before they sink yours.' : 'Sink their fleet. Every sunk ship costs something.',
      init(g) {
        const place = () => {
          const occ = new Set(), ships = [];
          for (const len of [3, 2, 2]) {
            for (let tries = 0; tries < 200; tries++) {
              const hz = rnd(2), r = rnd(hz ? 5 : 6 - len), c = rnd(hz ? 6 - len : 5);
              const cells = Array.from({ length: len }, (_, k) => (hz ? r * 5 + c + k : (r + k) * 5 + c));
              if (cells.every(x => !occ.has(x))) { cells.forEach(x => occ.add(x)); ships.push(cells); break; }
            }
          }
          return ships;
        };
        g.ships = { h: place(), g: place() }; g.shots = { h: {}, g: {} }; g.sunk = { h: [], g: [] }; g.event = null;
      },
      move(g, from, m) {
        const i = m.i | 0, foe = other(from);
        if (i < 0 || i > 24 || g.shots[from][i]) return false;
        const ship = g.ships[foe].findIndex(s => s.includes(i));
        g.shots[from][i] = ship >= 0 ? 'x' : 'o';
        g.lastRes = g.lastRes || {}; g.lastRes[from] = ship >= 0 ? 'x' : 'o';
        g.event = null;
        if (ship >= 0 && g.ships[foe][ship].every(x => g.shots[from][x]) && !g.sunk[foe].includes(ship)) {
          g.sunk[foe].push(ship);
          g.event = 'Sunk! ' + trig('sunk', foe);
          if (g.sunk[foe].length === 3) g.winner = from;
        }
        if (!g.winner) g.turn = foe;
        return true;
      },
      view(g, k) {
        const foe = other(k); const vis = new Set(Object.keys(g.shots[k]).map(Number));
        void vis; g.ships[foe] = g.ships[foe].map((s, si) => (g.sunk[foe].includes(si) ? s : []));
      },
      render(g, mine) {
        const foe = other(me);
        const own = new Set(g.ships[me].flat());
        const sunkFoe = new Set(g.sunk[foe].flatMap(si => g.ships[foe][si]));
        const theirs = Array.from({ length: 25 }, (_, i) => { const s = g.shots[me][i]; return `<button class="cell sea ${s === 'x' ? (sunkFoe.has(i) ? 'sunk' : 'hit') : s === 'o' ? 'miss' : ''}" ${!s && mine ? `data-a="mv" data-i="${i}"` : 'disabled'}>${s === 'x' ? '💥' : s === 'o' ? '·' : ''}</button>`; }).join('');
        const mineB = Array.from({ length: 25 }, (_, i) => { const s = g.shots[foe][i]; return `<i class="cell sea sm ${own.has(i) ? 'ship' : ''} ${s === 'x' ? 'hit' : s === 'o' ? 'miss' : ''}">${s === 'x' ? '💥' : s === 'o' ? '·' : ''}</i>`; }).join('');
        const lr = g.lastRes && g.lastRes[me];
        return `${g.event ? `<p class="notice big2">${esc(g.event)}</p>` : ''}${lr && !g.event ? `<p class="muted small">Your last shot: ${lr === 'x' ? 'HIT 💥' : 'miss 🌊'}</p>` : ''}<p class="lbl">Their waters ${'🚢'.repeat(3 - g.sunk[foe].length)}</p><div class="board sea5">${theirs}</div>
          <p class="lbl">Your fleet ${'🚢'.repeat(3 - g.sunk[me].length)}</p><div class="board sea5 small5">${mineB}</div>`;
      },
      mark: () => '🚢',
    },
  };

  // ---- One catalog. Every id is unique; a second registration of an id is rejected with a warning,
  // so script order never decides which game wins. Overlapping families keep one default; the other
  // build stays only as a named variant when it plays differently. Retired ids resolve through ALIASES.
  const SOURCES = [
    ['HM_GAMES', 'rtgames.js'], ['HM_GAMES2', 'games2.js'], ['HM_GAMES3', 'games3.js'], ['HM_GAMES4', 'worms.js'], ['HM_GAMES5', 'arcade.js'],
    ['HM_TABLE_GAMES', 'table-games.js'], ['HM_GAMES6', 'duel-games.js'], ['HM_GAMES7', 'bomber.js'], ['HM_GAMES8', 'tetris.js'],
    ['HM_GAMES9', 'match3.js'], ['HM_GAMES10', 'pac.js'], ['HM_GAMES11', 'arcade2.js'], ['HM_GAMES12', 'words.js'], ['HM_TWIST', 'twist.js'],
    ['HM_SPORTS', 'sports.js'], ['HM_WORD_CARDS', 'word-cards.js'], ['HM_MICRO', 'micro-arena.js'],
  ];
  // Renames applied before registration (source global → { old id: new id }). Empty today: every
  // colliding id is either retired below or kept once.
  const RENAME = {};
  // Builds that overlap a default and play the same way are not registered at all.
  // Two Keys (the co-op, one-phone-per-role title) was retired at the owner's request.
  const RETIRED = { HM_SPORTS: ['archery'], HM_MICRO: ['slice', 'tank'], HM_WORD_CARDS: ['cards', 'words'], HM_GAMES2: ['keys'] };
  // Named variants: still playable, labelled as the alternative take on a family default.
  const VARIANTS = { basket: ['hoops', 'Turn-based shots'], bowling: ['bowl', 'Slider aim'], relay: ['gaunt', 'Live relay'] };
  // Retired or renamed ids (old saves, old playlists, old links) → current id.
  const ALIASES = { archery: 'arch', slice: 'fruit', cards: 'e8', words: 'whunt' };
  const CATEGORY = { arch: 'skill', bowl: 'skill', hoops: 'skill', e8: 'table', whunt: 'party', wordle: 'party', gaunt: 'arcade', twist: 'party' };
  const resolveId = id => { let k = id, n = 0; while (k && !Object.hasOwn(GAMES, k) && Object.hasOwn(ALIASES, k) && n++ < 5) k = ALIASES[k]; return k; };
  const DUPES = [];
  function register(id, G, src) {
    if (!G || typeof G !== 'object' || !/^[a-z0-9-]{2,20}$/i.test(id)) { console.warn(`[hm] invalid game "${id}" from ${src} rejected`); return false; }
    if (Object.hasOwn(GAMES, id)) { DUPES.push(`${id}:${src}`); console.warn(`[hm] duplicate game id "${id}" from ${src} rejected; keeping ${GAMES[id].src}`); return false; }
    G.src = src; GAMES[id] = G; return true;
  }
  Object.values(GAMES).forEach(G => { G.src = 'game.js'; });
  for (const [key, file] of SOURCES) {
    const mod = window[key]; if (!mod) continue;
    for (const [id0, G] of Object.entries(mod)) {
      if ((RETIRED[key] || []).includes(id0)) continue;
      if (FAMILY() && id0 === 'twist') continue;
      register((RENAME[key] || {})[id0] || id0, G, file);
    }
  }
  for (const [id, [base, label]] of Object.entries(VARIANTS)) if (GAMES[id] && GAMES[base]) { GAMES[id].variantOf = base; GAMES[id].variant = label; }
  const ORDER = ['arch', 'bowl', 'golf', 'darts', 'hoops', 'fruit', 'tank', 'e8', 'whunt', 'wordle', 'gaunt', 'bomb', 'tet', 'match', 'pac', 'cross', 'jump',
    'worms', 'lane', 'hill', 'flight', 'snake', 'g2048', 'stack', 'ring', 'ludo', 'pool', 'hockey', 'quick', 'draw', 'charades', 'twist', 'quiz', 'pong', 'chess',
    'ship', 'c4', 'dots', 'memo', 'rps', 'pig', 'ttt', 'relay', 'basket', 'bowling'];
  const FORMATS = { quick: 'Quick', classic: 'Classic', challenge: 'Challenge' };
  const OC_FORMATTED = ['arch', 'bowl', 'e8', 'gaunt', 'bomb', 'tank', 'tet', 'match', 'pac', 'cross', 'jump', 'hoops', 'fruit', 'whunt', 'wordle'];
  const FORMATTED = new Set(['worms', 'lane', 'hill', 'flight', 'darts', 'golf', 'ring', ...OC_FORMATTED, ...Object.keys(GAMES).filter(id => GAMES[id].formats)].filter(id => GAMES[id]));
  const SPECIAL = {
    mix: { label: 'Dare', icon: '🔥' },
    act: { label: 'Dare', icon: '🔥' },
    touch: { label: 'Touch dare', icon: '✦' },
    next: { label: 'Next-game rule', icon: '↻' },
    wild: { label: 'Wild draw', icon: '🃏' },
    request: { label: 'Partner request', icon: '💌', chip: 'Partner request' },
    pose: { label: 'Pose dare', icon: '🪷', chip: 'Pose dare' },
    photo: { label: 'Photo prompt', icon: '📸' },
    video: { label: 'Video prompt', icon: '🎬' },
  };
  const CROWN = LEVELS.length - 1, PRIZE_COST = 4, DOUBLE_COST = 4, MATCH_HEAT = 4;
  const heatReady = () => HMCards.heatReady('moves', S);
  const canOfferHeat = () => S.phase === 'menu' && !S.forfeit && heatReady();
  function offerHeat() {
    S.stakes = { h: null, g: null, id: token() };
    S.phase = 'stakes';
  }
  function applyHeatMigration(s) {
    if (!s.heatResetPending) return;
    s.lvl = 0; s.rules = []; s.ruleOk = null; s.pending = null;
    s.wild = null; s.wildPose = null;
    if (['stakes', 'rules'].includes(s.phase)) { s.phase = 'menu'; s.stakes = null; }
    delete s.heatResetPending;
  }
  const balance = k => Math.max(0, Number(S.players[k].points) || 0);
  const addPoints = (k, n) => { S.players[k].points = balance(k) + n; };
  const byMedia = kind => kind === 'photo' || kind === 'video';
  const mediaReady = kind => !S.noStakes && !nos().has('photos') && !nos().has(kind);
  const requests = () => Object.keys(SPECIAL).filter(kind => (!byMedia(kind) || mediaReady(kind)) && (kind !== 'request' || window.HM_REQUESTS?.[S.lvl]?.length)
    && (kind !== 'pose' || (S.lvl >= CROWN - 1 && window.PoseCards && Number.isInteger(PoseCards.pick(() => 0, null, COUPLE)))));
  const PHOTO_POSE = p => p.kind !== 'couple' && !(p.tags || []).some(t => t !== 'photos' && t !== 'photo' && nos().has(t));
  const poseReady = F => !!(F && !F.tie && F.swapLimit !== 1 && !F.request && !F.rewardBy && !S.timer && !neutral()
    && (F.lv ?? S.lvl) >= 2 && mediaReady('photo') && !nos().has('strip')
    && S.players[F.for]?.name?.trim().toLowerCase() === 'anna'
    && S.players[F.by]?.name?.trim().toLowerCase() === 'ruan'
    && !byMedia(F.kind));
  function moment(doer, sec) {
    if (neutral() || (S?.phase === 'play' && GAMES[S.gameId]?.rt)) return '';
    const L = S.lvl, acts = DECK.dice.act[L].filter(x => !(nos().has('oral') && /suck|lick/i.test(x)));
    const tsx = pairSex(other(doer)), GP = window.SEXED && SEXED.places[L] && tsx ? SEXED.places[L][tsx] : null;
    const places = GP || DECK.dice.place[L];
    return `${nm(doer)}: ${acts[rnd(acts.length)].toLowerCase()} ${fill(places[rnd(places.length)], doer)} for ${sec || (L >= 3 ? 20 : 10)} seconds.`;
  }
  function milestone(g, who, label, tag) {
    if (g.quiet || S.noStakes || !['h','g'].includes(who) || (tag && (S.lvl < 2 || nos().has(tag)))) return;
    g.bonus = { who, label, tag: tag || null };
  }
  window.HM = { action: a => doAct(a), milestone, toast: (fam, payer) => toast(fam, payer), quiet: neutral, get clockOffset() { return skew; }, rnd, esc, other, fill, trig: (k, a) => trig(k, a), moment, nm: k => nm(k), get S() { return S; }, get me() { return me; }, get mode() { return mode; }, get GAMES() { return GAMES; } };

  // ================= STATE =================
  const newPlayer = () => ({ name: '', ready: false, nos: [], wins: 0, points: 0, sex: null, mercy: 0 });
  function freshState() {
    return { v: 1, phase: 'lobby', lvl: 0, cap: FAMILY() ? 0 : CROWN, heatPoints: 0, chooser: 'h', gameId: null, g: null, result: null, forfeit: null,
      players: { h: newPlayer(), g: newPlayer() }, timer: null, paused: false, pausedLeft: 0, stakes: null,
      noStakes: false, playlist: null, guestTok: null, played: 0, bags: {}, notice: '', cuddled: false, history: [], rules: [], ruleLog: [],
      pending: null, ruleOk: null, night: { on: 0 }, schema: HMCards.SCHEMA };
  }

  // ================= GAME NIGHT =================
  // A scripted three-act evening: fixed lineup, every forfeit paid, one champion crowned.
  // S.night.on is false for ordinary nights, so every gate below is inert in free play.
  const ACT_HEATS = () => window.HM_NIGHT.heats;
  function buildNightPlan(counts) {
    const ids = [...new Set([...ORDER, ...Object.keys(GAMES)])].filter(id => GAMES[id] && !(GAMES[id].duoOnly && mode === 'solo'));
    const byCat = {};
    ids.forEach(id => { const c = groupOf(id, GAMES[id]); (byCat[c] = byCat[c] || []).push(id); });
    for (const c of Object.keys(byCat)) byCat[c] = shuffle(byCat[c]);
    const cats = shuffle(Object.keys(byCat));
    const plan = [], used = new Set();
    counts.forEach((n, act) => {
      // a Twist & Touch interlude opens acts II and III — right after each heat-rises vote,
      // so the new heat starts with your hands already where the story put them.
      if (act > 0 && Object.hasOwn(GAMES, 'twist') && !(GAMES.twist.duoOnly && mode === 'solo')) plan.push({ id: 'twist', act, inter: 1 });
      for (let i = 0; i < n; i++) {
        let id = null;
        for (let c = 0; c < cats.length && !id; c++) {
          const list = byCat[cats[(i + c) % cats.length]];
          while (list.length && used.has(list[0])) list.shift();
          if (list.length) id = list.shift();
        }
        if (!id) id = ids.find(x => !used.has(x));
        used.add(id);
        plan.push({ id, act, fmt: act === 2 && FORMATTED.has(id) ? 'quick' : null });
      }
    });
    return plan;
  }
  const nightItem = () => S.night.on && S.night.plan ? S.night.plan[S.night.idx] : null;
  function nightMeter() {
    const N = S.night, A = window.HM_NIGHT.acts, cur = N.cur || nightItem();
    const act = cur ? cur.act : Math.min(2, N.plan.filter(p => p).length - 1);
    return `<div class="meter"><b>${FAMILY() ? '🎉' : '🌙'} ${A[act].emoji} Act ${act + 1} · ${A[act].title}</b><b>${esc(nm('h'))} ${N.score.h}–${N.score.g} ${esc(nm('g'))}</b></div>`;
  }
  function nightNext() { S.night.stage = 'next'; S.phase = 'interlude'; }
  function dealSudden() {
    const N = S.night;
    N.sudden = (N.sudden || 0) + 1;
    const pool = (window.HM_NIGHT.sudden || []).filter(id => GAMES[id] && !(GAMES[id].duoOnly && mode === 'solo'));
    const id = pool.length ? pool[(N.sudden - 1) % pool.length] : Object.keys(GAMES)[0];
    N.plan.push({ id, act: 2, fmt: FORMATTED.has(id) ? 'quick' : null, sudden: 1 });
    nightNext();
  }
  function startChampion(w) {
    const N = S.night, L = other(w);
    N.champion = 1; N.champ = w; N.stage = 'prize';
    const choices = S.noStakes ? [] : dealForfeit(L, S.lvl, 4);
    if (!choices.length) { N.stage = 'crown'; S.phase = 'final'; return; }
    S.forfeit = { by: w, for: L, choices, chosen: null, champion: 1, lv: null, hat: false, bonus: S.g?.bonus?.who === L ? S.g.bonus : null };
    S.chooser = L;
    S.notice = `🏆 ${nm(w)} is tonight’s champion — and picks the final prize.`;
    S.phase = 'result';
  }
  function nightAdvance() {
    const N = S.night;
    if (N.champion) { N.stage = 'crown'; S.phase = 'final'; return; }
    if (N.idx >= N.plan.length) {
      const { h, g } = N.score;
      if (h === g) { dealSudden(); return; }
      startChampion(h > g ? 'h' : 'g'); return;
    }
    const item = N.plan[N.idx];
    const prevAct = N.plan[N.idx - 1] ? N.plan[N.idx - 1].act : -1;
    const isLast = N.idx === N.plan.length - 1;
    if (!S.noStakes && item.act > prevAct) {
      // act break consent vote — and when the act break IS the finale (quick nights), the vote
      // offers the night's top heat directly so every length still covers the full ladder.
      const to = isLast ? N.cap : Math.min(ACT_HEATS()[item.act] ?? 3, N.cap);
      N.stage = 'actbreak';
      S.stakes = { h: null, g: null, id: token(), night: { to, back: 'next', finale: isLast && to > S.lvl ? 1 : 0 } };
      S.phase = 'stakes'; S.notice = '';
      return;
    }
    // before the last regular game, the night itself offers its top heat — no pause-menu
    // spelunking: Mild → Hot → Wild through the acts, 🔞 XXX at the finale, all by mutual consent.
    if (!S.noStakes && !item.sudden && isLast && S.lvl < N.cap) {
      N.stage = 'actbreak';
      S.stakes = { h: null, g: null, id: token(), night: { to: N.cap, back: 'next', finale: 1 } };
      S.phase = 'stakes'; S.notice = '';
      return;
    }
    nightNext();
  }

  function dealForfeit(loser, lv, n, filt, pool = '') {
    const L = lv == null ? S.lvl : lv;
    const sx = pairSex(loser), GX = sx && window.SEXED && SEXED.forfeits[L] ? SEXED.forfeits[L][sx] : [];
    const all = FORFEITS[L].concat(GX, GX, EVENING.dares[L]); // gendered cards weighted x2 when both genders are set
    const list = all.filter(x => !x.tags?.includes('photos') && (!filt || filt(x)));
    const seen = new Set();
    let out = pick('ff' + L + (sx || '') + (filt ? ':' + pool : ''), list, (n || 3) + 2).filter(x => !seen.has(x.t) && seen.add(x.t)).slice(0, n || 3);
    return out.map(x => dealt(x, loser, { sec: x.r && !x.sec ? 0 : secs(x.sec, L), night: /(?:rest of the night|all night)/i.test(x.t) }));
  }
  function addStreakChoices(loser, choices) {
    const seen = new Set(choices.map(card => card.t));
    const levels = shuffle(LEVELS.map((_, level) => level).filter(level => level !== S.lvl));
    const extras = [];
    for (const level of levels.concat(levels, levels)) {
      const [card] = dealForfeit(loser, level, 1, option => !seen.has(fill(option.t, loser)), 'streak');
      if (!card) continue;
      extras.push({ ...card, streakLevel: level });
      seen.add(card.t);
      if (extras.length === 3) break;
    }
    return choices.concat(extras);
  }

  function specialCard(F) {
    const kind = F.kind, level = F.lv ?? S.lvl;
    if (kind === 'mix') {
      for (const variant of shuffle(['touch','request','next','wild', ...(level >= CROWN - 1 ? ['pose'] : [])])) {
        const card = specialCard({ ...F, kind: variant });
        if (card) return card;
      }
      return null;
    }
    if (byMedia(kind)) {
      if (!mediaReady(kind)) return null;
      const [card] = pick('media-' + kind + level, window.HM_MEDIA[kind][level], 1);
      if (!card) return null;
      const idea = dealt(card, F.for, { sec: 0, kind: 'media' });
      if (kind === 'photo' && window.PoseCards) {
        const i = PoseCards.pick(rnd, F.chosen?.poseIdx, PHOTO_POSE);
        if (Number.isInteger(i)) idea.poseIdx = i;
      }
      return idea;
    }
    if (kind === 'next') {
      const [card] = pick('next-request-' + level, EVENING.dares[level].filter(x => x.r), 1);
      return card && dealt(card, F.for, { sec: 0, kind: 'rule' });
    }
    if (kind === 'pose') {
      if (!window.PoseCards || level < CROWN - 1) return null;
      const i = PoseCards.pick(rnd, null, COUPLE);
      if (!Number.isInteger(i)) return null;
      const P = PoseCards.all()[i];
      return { t: `Pose dare: ${P.name}. Get into it together and hold it for sixty seconds — then keep going only if you both want to.`, sec: 60, kind: 'pose', both: true,
        alt: P.clothed, poseIdx: i, id: 'pose-' + P.slug, tags: P.tags || [], contact: (P.tags || []).includes('penetration') ? 'sex' : 'intimate', when: 'now' };
    }
    if (kind === 'request') {
      const list = window.HM_REQUESTS?.[level] || [];
      const [card] = pick('partner-request-' + level, list, 1);
      return card ? dealt(card, F.for, { sec: card.sec || 0, kind: 'request' }) : null;
    }
    if (kind === 'wild') {
      const [card] = pick('wild-request-' + level, EVENING.wilds.slice(0, level + 1), 1);
      return card ? dealt(card, F.for, { sec: card.sec || 0, kind: 'request', both: true }) : null;
    }
    return dealForfeit(F.for, level, 1, x => !x.r, 'touch')[0];
  }
  function redeal(F) {
    if (Object.hasOwn(SPECIAL, F.kind)) return specialCard(F) || F.chosen;
    const different = x => fill(x.t, F.for) !== F.chosen.t;
    const [c] = F.swapLimit === 1 ? dealForfeit(F.for, F.lv, 1, different, 'streak-swap') : dealForfeit(F.for, F.lv);
    if (c && F.chosen.streakLevel != null) c.streakLevel = F.chosen.streakLevel;
    if (c && F.dbl) c.sec *= 2;
    return c || F.chosen;
  }
  // Every newly dealt card gets a deal id. Confirmations, the softer toggle and rule activation are keyed
  // to it, so a stale tap, a replayed message or a reload can never confirm or activate a different card.
  const needsBoth = (F, c) => !!c && (c.both === true || !!F.tie || F.swapLimit === 1);
  function setChosen(F, card) {
    F.chosen = card || null; F.soft = false; F.deal = token().slice(0, 10);
    F.ok = needsBoth(F, card) ? { h: false, g: false } : null;
    if (S.timer) S.timer = null;
    return F;
  }
  const spendSwap = F => { F.swapsUsed = (F.swapsUsed || 0) + 1; };
  const canSwap = (F, actor) => F.champion ? false : F.swapLimit === 1
    ? actor === F.for && !F.ok?.[F.for]
    : F.tie || actor === F.for || S.paused;
  function swapButton(F, cls = 'link', actor = '') {
    const label = F.swapLimit === 1 ? 'Random swap' : 'Swap forfeit';
    return `<button class="btn ${cls}" data-a="swap" ${actor ? `data-as="${actor}"` : ''} ${HMCards.swapsLeft(F) ? '' : 'disabled'}>${HMCards.swapLabel(F, label)}</button>`;
  }
  const consented = F => !F?.ok || (F.ok.h && F.ok.g);
  function activeRules() { return (S.rules || []).filter(r => r && r.t); }
  function beginGame(p) {
    if (p.k !== 'practice' && !S.noStakes) {
      for (const rule of activeRules().filter(r => r.pending)) {
        rule.pending = false; rule.at = S.played; rule.until = S.played + 1;
      }
    }
    if (p.k === 'next' && S.playlist) S.playlist.next++;
    S.wild = null; S.gameId = p.id; S.g = { turn: S.chooser, winner: null, id: token().slice(0, 8),
      quiet: S.noStakes || p.k === 'practice', format: FORMATTED.has(p.id) && Object.hasOwn(FORMATS, p.val) ? p.val : 'classic' }; GAMES[p.id].init(S.g);
    S.phase = 'play'; S.notice = '';
  }
  function leaveForfeit() {
    S.forfeit = null; S.timer = null; S.paused = false;
    Object.values(S.players).forEach(pl => { if (pl.mercyNext) { pl.mercy = 1; pl.mercyNext = 0; } });
    if (S.night && S.night.on) return nightAdvance();
    S.phase = 'menu';
    applyHeatMigration(S);
  }
  function endGame() {
    applyHeatMigration(S);
    const w = S.g.winner; S.played++;
    S.rules = (S.rules || []).filter(r => r.pending || r.night || (r.until != null ? r.until > S.played : r.at >= S.played));
    S.history.push({ id: S.gameId, w });
    if (S.night?.on) {
      if (w !== 'draw') S.night.score[w]++;
      S.night.recap = S.night.recap || [];
      S.night.recap.push(`${GAMES[S.gameId]?.emoji || '🎮'} ${w === 'draw' ? '🤝' : esc(nm(w))}`);
    }
    for (const k of ['h', 'g']) addPoints(k, w === 'draw' ? 2 : w === k ? 3 : 1);
    if (neutral()) {
      if (w !== 'draw') S.players[w].wins++;
      S.chooser = w === 'draw' ? other(S.chooser) : other(w);
      S.wild = null; S.forfeit = null; S.timer = null;
      if (S.night?.on) return nightAdvance();
      S.phase = 'menu'; S.notice = 'Match complete';
      return;
    }
    S.heatPoints += MATCH_HEAT;
    if (w === 'draw') {
      S.notice = '';
      S.forfeit = setChosen({ tie: true }, tieCard(S.lvl));
      S.chooser = rnd(2) ? 'h' : 'g';
      S.streak = null;
    } else {
      S.players[w].wins++;
      const L = other(w);
      S.streak = S.streak && S.streak.k === w ? { k: w, n: S.streak.n + 1 } : { k: w, n: 1 };
      const hat = S.streak.n >= 3 && S.streak.n % 3 === 0;
      const baseChoices = dealForfeit(L, S.lvl, 4);
      const choices = hat ? addStreakChoices(L, baseChoices) : baseChoices;
      S.forfeit = { by: w, for: L, choices, chosen: null, hat, lv: null, bonus: S.g.bonus?.who === L ? S.g.bonus : null };
      if (hat) S.forfeit.swapLimit = 1;
      S.chooser = L;
      const added = choices.length - baseChoices.length;
      S.notice = hat ? `🎩 Hat trick! ${nm(w)} won ${S.streak.n} in a row. ${added ? added + ' bonus choices from other heat levels.' : 'One random swap for the losing player.'}`
        : S.streak.n === 2 ? `🔥 ${nm(w)} has two wins in a row.` : '';
      if (hat && S.night?.on) S.night.hats = (S.night.hats || 0) + 1;
      if (S.night?.on) S.notice += (S.notice ? ' ' : '') + `${FAMILY() ? '🎉' : '🌙'} ${nm(w)} leads the night ${S.night.score[w]}–${S.night.score[L]}.`;
      if (!S.night?.on && S.streak.n >= 2 && !S.players[L].mercy) { S.players[L].mercyNext = 1; S.notice += (S.notice ? ' ' : '') + `🛡️ ${nm(L)} earns a Mercy shield for next time.`; }
    }
    if (S.played % 3 === 0) {
      const [card] = pick('intermission-' + S.lvl, WILDS[S.lvl].concat(EVENING.wilds[S.lvl]), 1);
      S.wild = card ? fill(card.t, w === 'draw' ? S.chooser : w) : null;
      S.wildPose = card && card.pose && window.PoseCards ? PoseCards.pick(rnd, null, COUPLE) : null;
    } else S.wild = null;
    S.phase = 'result'; S.timer = null;
  }

  const NONIDEMPOTENT = ['soft', 'start', 'playlist', 'bonus', 'pointsPrize', 'pointsHeat', 'stakesLater', 'double', 'poseOpen', 'poseVote', 'poseNext', 'poseBack', 'backplay', 'endRule', 'choose', 'maxdare', 'specialVote', 'skip', 'done', 'swap', 'cool', 'cuddle', 'finish', 'menu', 'mv', 'go',
    'nightStart', 'nightGo', 'nightShuffle', 'nightAgain', 'nightFree', 'nightQuit', 'nightHeat'];
  function act(from, a) {
    if (!S || (S.paused && !['resume', 'swap', 'cool', 'cuddle', 'skip', 'rtEnd', 'backplay', 'endRule', 'nightQuit', 'nightHeat'].includes(a.a))) return;
    if (a.sv != null && a.sv !== S.v && NONIDEMPOTENT.includes(a.a) && !(a.a === 'mv' && S.gameId && GAMES[S.gameId].simul)) return;
    const P = S.players[from], F = S.forfeit;
    if ((F?.poseOffer || F?.pose != null) && ['choose','maxdare','bonus','specialVote','timer','double','mercy'].includes(a.a)) return;
    switch (a.a) {
      case 'setup':
        if (S.phase !== 'setup' || P.ready) return;
        P.name = String(a.name || '').trim().slice(0, 20) || (from === 'h' ? 'Player 1' : 'Player 2');
        P.sex = a.sex === 'm' || a.sex === 'f' ? a.sex : null; P.nos = (Array.isArray(a.nos) ? a.nos : []).filter(x => !HMCards.hiddenTags().includes(x) && TAGS.some(t => t[0] === x));
        P.noStakes = a.quiet === true; P.ready = true;
        if (S.players.h.ready && S.players.g.ready) {
          S.noStakes = S.players.h.noStakes || S.players.g.noStakes;
          S.cap = S.noStakes ? 0 : CROWN; S.lvl = 0; S.chooser = rnd(2) ? 'h' : 'g'; S.phase = 'menu';
        }
        break;
      case 'pointsPrize':
        if (S.phase !== 'menu' || balance(from) < PRIZE_COST) return;
        if (a.val === 'pick') {
          addPoints(from, -PRIZE_COST);
          S.chooser = from; S.notice = `${nm(from)} used ${PRIZE_COST} points to choose the next game.`;
        } else if (a.val === 'wild' && !S.noStakes) {
          S.forfeit = { by: from, for: other(from), rewardBy: from, request: { kind: 'wild', level: S.lvl } };
          S.phase = 'result';
        } else return;
        break;
      case 'pointsHeat':
        if (!canOfferHeat()) return;
        offerHeat();
        break;
      case 'stakesLater': {
        if (S.phase !== 'stakes' || a.deal !== S.stakes?.id) return;
        const back = S.stakes?.night?.back;
        S.stakes = null; S.notice = 'Stakes vote set aside.';
        if (S.night?.on) { if (back === 'play') S.phase = 'play'; else nightNext(); }
        else S.phase = 'menu';
        break;
      }
      case 'nightStart': {
        if (S.phase !== 'menu' || from !== S.chooser || (S.night && S.night.on)) return;
        const counts = window.HM_NIGHT.counts[a.val] || window.HM_NIGHT.counts.standard;
        S.night = { on: 1, counts, plan: buildNightPlan(counts), idx: 0, score: { h: 0, g: 0 }, stage: 'map', shuffles: 0,
          cap: S.noStakes ? 0 : CROWN, sudden: 0, champion: 0, champ: null, recap: [], hats: 0, paid: 0, cur: null };
        S.phase = 'interlude';
        S.notice = FAMILY() ? '🎉 Family Game Night: every game counts — the highest score takes the crown.' : '🌙 Game Night: every forfeit is paid in full — and the winner takes the crown.';
        break;
      }
      case 'nightShuffle': {
        const N = S.night;
        if (S.phase !== 'interlude' || !N?.on || N.stage !== 'map' || N.shuffles) return;
        N.plan = buildNightPlan(N.counts); N.shuffles = 1;
        break;
      }
      case 'nightGo': {
        const N = S.night;
        if (S.phase !== 'interlude' || !N?.on) return;
        const item = N.plan[N.idx];
        if (!item || !Object.hasOwn(GAMES, item.id)) return;
        N.cur = item;
        const pending = { id: item.id, k: null, val: item.fmt || null };
        N.idx++;
        if (!S.noStakes) {
          const rule = HMCards.takeHeatRule(S, nos(), rnd);
          if (rule) S.rules = [...activeRules().filter(r => !r.pending), { ...rule, id: token() }];
          if (activeRules().length) {
            S.pending = pending; S.ruleOk = { h: false, g: false, id: token() }; S.phase = 'rules'; S.notice = ''; break;
          }
        }
        beginGame(pending); break;
      }
      case 'nightAgain': {
        const N = S.night;
        if (S.phase !== 'final' || !N?.on) return;
        const counts = N.counts || window.HM_NIGHT.counts.standard;
        S.night = { on: 1, counts, plan: buildNightPlan(counts), idx: 0, score: { h: 0, g: 0 }, stage: 'map', shuffles: 0,
          cap: N.cap, sudden: 0, champion: 0, champ: null, recap: [], hats: 0, paid: 0, cur: null };
        S.lvl = 0; S.forfeit = null; S.timer = null; S.streak = null; S.rules = []; S.wild = null; S.wildPose = null; S.cuddled = false;
        S.chooser = rnd(2) ? 'h' : 'g';
        S.phase = 'interlude'; S.notice = FAMILY() ? 'A fresh night is dealt 🎉' : 'A fresh night is dealt 🌙';
        break;
      }
      case 'nightFree':
        if (!S.night?.on) return;
        S.night = { on: 0 }; S.forfeit = null; S.timer = null; S.stakes = null; S.cuddled = false;
        S.phase = 'menu'; S.notice = 'Back to free play.';
        break;
      case 'nightQuit':
        if (!S.night?.on) return;
        S.night = { on: 0 }; S.forfeit = null; S.timer = null; S.stakes = null; S.paused = false; S.g = null; S.gameId = null; S.cuddled = false;
        S.phase = 'menu'; S.notice = 'Game Night abandoned — no crown. Back to free play.';
        break;
      case 'nightHeat': {
        const N = S.night;
        // The night sets its own pace: no heat-points economy here, just mutual consent.
        if (!N?.on || !S.paused || S.phase !== 'play' || S.lvl >= N.cap) return;
        S.paused = false; S.pausedLeft = 0;
        S.stakes = { h: null, g: null, id: token(), night: { to: Math.min(S.lvl + 1, N.cap), back: 'play' } };
        S.phase = 'stakes'; S.notice = '';
        break;
      }
      case 'playlist':
        if (S.phase !== 'menu' || from !== S.chooser) return;
        if (a.val === 'clear') { S.playlist = null; break; }
        if (!Object.hasOwn(playlists, a.val)) return;
        S.playlist = { name: a.val, next: 0 };
        break;
      case 'start': {
        a.id = resolveId(a.id);
        if (S.phase !== 'menu' || from !== S.chooser || !Object.hasOwn(GAMES, a.id) || (GAMES[a.id].duoOnly && mode === 'solo')) return;
        if (a.k === 'next') {
          const list = S.playlist && playlists[S.playlist.name];
          if (!list || list[S.playlist.next] !== a.id) return;
        }
        const pending = { id: a.id, k: a.k || null, val: a.val || null };
        if (!S.noStakes && a.k !== 'practice') {
          const rule = HMCards.takeHeatRule(S, nos(), rnd);
          if (rule) S.rules = [...activeRules().filter(r => !r.pending), { ...rule, id: token() }];
          if (activeRules().length) {
            S.pending = pending; S.ruleOk = { h: false, g: false, id: token() }; S.phase = 'rules'; S.notice = ''; break;
          }
        }
        beginGame(pending); break;
      }
      case 'ruleOk': {
        if (S.phase !== 'rules' || !S.pending) return;
        if (activeRules().some(r => r.pending) && a.deal !== S.ruleOk?.id) return;
        if (a.val === 'drop') {
          // Either player can end any carried rule here; it never comes back and costs nothing.
          const before = S.rules.length;
          S.rules = S.rules.filter(r => r.id !== a.rid);
          if (S.rules.length === before) return;
          S.notice = 'Rule ended. No points change.';
        } else if (a.val === 'back') {
          if (from !== S.chooser) return;
          if (S.night?.on) nightNext(); else S.phase = 'menu';
          S.pending = null; S.ruleOk = null; break;
        } else if (a.val !== 'keep' || S.ruleOk[from]) return; else S.ruleOk[from] = true;
        if (!activeRules().length || (S.ruleOk.h && S.ruleOk.g)) { const p = S.pending; S.pending = null; S.ruleOk = null; beginGame(p); }
        break;
      }
      case 'endRule':
        if (!inGame() || S.phase === 'rules' || !S.rules?.some(r => r.id === a.rid && !r.pending)) return;
        S.rules = S.rules.filter(r => r.id !== a.rid); S.notice = 'Rule ended. No points change.'; break;
      case 'mv': {
        if (S.phase !== 'play' || S.paused || S.g.winner || (a.gid && a.gid !== S.g.id) || GAMES[S.gameId].rt) return;
        const G = GAMES[S.gameId];
        if (!G.simul && from !== S.g.turn) return;
        if (!G.move(S.g, from, a)) return;
        break;
      }
      case 'rtEnd':
        if (S.phase !== 'play' || !GAMES[S.gameId].rt || S.g.winner || from !== 'h') return;
        S.g.winner = ['h', 'g', 'draw'].includes(a.w) ? a.w : 'draw';
        if (['lane','hill','tank'].includes(S.gameId) && a.points) S.g.racePoints = { h: Math.max(0, a.points.h | 0), g: Math.max(0, a.points.g | 0) };
        break;
      case 'go':
        if (S.phase === 'play' && S.g.winner) { endGame(); break; }
        return;
      case 'backplay':
        if (S.phase !== 'play' || !S.paused || (S.night && S.night.on)) return;
        S.g = null; S.gameId = null; S.timer = null; S.paused = false; S.phase = 'menu'; break;
      case 'bonus':
        if (S.phase !== 'result' || !F?.bonus || F.swapLimit === 1 || F.dbl || F.request || from !== F.by) return;
        if (F.bonus.tag && (S.lvl < 2 || nos().has(F.bonus.tag))) return;
        F.request = { kind: 'bonus', level: S.lvl };
        break;
      case 'poseOpen':
        if (!['result','forfeit'].includes(S.phase) || !poseReady(F) || from !== F.for || F.poseOffer === 'vote' || F.pose != null) return;
        F.poseOffer = mode === 'solo' && lastHolder !== F.for && S.phase === 'result' ? 'ask' : 'vote';
        break;
      case 'poseVote':
        if (F?.poseOffer !== 'vote' || from !== F.by || !poseReady(F)) return;
        delete F.poseOffer;
        if (a.val === 'yes') F.pose = Number.isInteger(F.lastPose) ? F.lastPose : PoseCards.pick(rnd, null, PHOTO_POSE);
        else S.notice = 'Photo alternative passed.';
        break;
      case 'poseNext':
      case 'poseBack':
        if (a.a === 'poseBack' && F?.poseOffer === 'ask' && from === F.for) { delete F.poseOffer; break; }
        if (!F || from !== F.for || F.pose == null || !poseReady(F)) return;
        if (a.a === 'poseBack') { F.lastPose = F.pose; delete F.pose; }
        else {
          if (!HMCards.swapsLeft(F)) return;
          const next = PoseCards.pick(rnd, F.pose, PHOTO_POSE);
          if (!Number.isInteger(next) || next === F.pose) return;
          F.pose = next; F.lastPose = next; spendSwap(F);
        }
        break;
      case 'maxdare': {
        if (S.paused || S.phase !== 'result' || !F || F.tie || F.swapLimit === 1 || from !== F.by || F.request || F.dbl) return;
        const kind = a.val;
        if (!requests().includes(kind)) return;
        F.request = { kind, level: S.lvl };
        break;
      }
      case 'specialVote': {
        if (S.paused || S.phase !== 'result' || !F?.request || from !== F.for) return;
        const { kind, level } = F.request;
        F.request = null;
        if (a.val !== 'yes') {
          if (F.rewardBy) { leaveForfeit(); S.notice = 'Reward passed. Your points stayed in the bank.'; }
          else S.notice = 'Choose another forfeit or skip the stakes.';
          break;
        }
        const card = kind === 'bonus'
          ? F.bonus?.tag === 'strip'
            ? (!nos().has('strip') && level >= 2 ? { t: 'If you both want to, remove one item you choose. You can skip.' , sec: 0 } : null)
            : dealForfeit(F.for, level, 1, x => !x.r)[0]
          : specialCard({ for: F.for, kind, lv: level });
        if (!card) { if (F.rewardBy) leaveForfeit(); S.notice = 'No matching prompt is available at this heat.'; break; }
        if (F.rewardBy) {
          if (balance(F.rewardBy) < PRIZE_COST) { leaveForfeit(); return; }
          addPoints(F.rewardBy, -PRIZE_COST);
        }
        F.kind = kind === 'bonus' ? null : kind; F.lv = level; setChosen(F, card); F.choices = null; S.phase = 'forfeit';
        break;
      }
      case 'skip':
        if (S.night?.on) return;
        if (!F || !['result', 'forfeit'].includes(S.phase) || (F.swapLimit === 1 && !S.paused)) return;
        leaveForfeit(); S.notice = 'Forfeit skipped. Ready for the next game?'; break;
      case 'mercy':
        if (S.night?.on || S.phase !== 'result' || !F || F.tie || F.swapLimit === 1 || from !== F.for || F.chosen || F.request || F.dbl || !S.players[from].mercy) return;
        S.players[from].mercy = 0; leaveForfeit(); S.notice = `🛡️ ${nm(from)} used the Mercy shield.`;
        break;
      case 'double':
        if (S.night?.on || S.phase !== 'result' || !F || F.tie || F.swapLimit === 1 || from !== F.for || F.chosen || F.request || F.dbl
          || balance(from) < DOUBLE_COST) return;
        addPoints(from, -DOUBLE_COST);
        S.phase = 'dice'; S.dd = { h: null, g: null, rolls: 0 }; S.notice = ''; break;
      case 'roll':
        if (S.phase !== 'dice' || S.dd[from] != null) return;
        S.dd[from] = 1 + rnd(6);
        if (S.dd.h != null && S.dd.g != null) {
          const L = F.for, Wn = F.by;
          if (S.dd[L] === S.dd[Wn]) { S.notice = `Both rolled ${S.dd.h} — roll again!`; S.dd = { h: null, g: null, rolls: S.dd.rolls + 1 }; break; }
          if (S.dd[L] > S.dd[Wn]) {
            S.notice = `🎲 ${nm(L)} rolled ${S.dd[L]} vs ${S.dd[Wn]} — escaped the forfeit! 😅`;
            S.dd = null; leaveForfeit();
          } else {
            const lv = S.lvl;
            S.notice = `🎲 ${nm(L)} rolled ${S.dd[L]} vs ${S.dd[Wn]} — DOUBLE! Same heat, double time.`;
            F.dbl = true; F.lv = lv; F.choices = F.choices.map(c => ({ ...c, sec: c.sec * 2 }));
            S.dd = null; S.phase = 'result';
          }
        }
        break;
      case 'choose': {
        const card = F?.choices?.[a.i | 0];
        if (S.phase !== 'result' || !F || F.tie || from !== F.by || F.chosen || F.request || !card) return;
        F.lv = card.streakLevel ?? F.lv;
        setChosen(F, card);
        if (F.swapLimit === 1) F.ok[F.by] = true;
        F.choices = null; S.phase = 'forfeit'; break;
      }
      case 'timer': {
        const c = F && F.chosen; if (!c || S.timer || S.paused || !consented(F) || (a.deal && a.deal !== F.deal)) return;
        S.timer = { end: Date.now() + 1000 * c.sec, sec: c.sec }; break;
      }
      case 'swap': {
        if (!F?.chosen || !['forfeit','result'].includes(S.phase) || !canSwap(F, from)
          || F.poseOffer || F.pose != null || !HMCards.swapsLeft(F)) return;
        const original = F.chosen;
        for (let i = 0; i < 8; i++) {
          const card = F.tie ? tieCard(S.lvl) : redeal(F);
          if (card && (card.t !== original.t || card.poseIdx !== original.poseIdx)) {
            spendSwap(F); setChosen(F, card); S.paused = false; S.notice = ''; break;
          }
        }
        if (F.chosen === original) S.notice = 'No different eligible forfeit. You can still skip.';
        break;
      }
      case 'soft':
        if (!F?.chosen || !['forfeit', 'result'].includes(S.phase) || a.deal !== F.deal || F.pose != null || F.swapLimit === 1) return;
        F.soft = !F.soft; S.timer = null;
        if (F.ok) F.ok = { h: false, g: false };   // a different act needs a fresh yes from both
        break;
      case 'confirm':
        if (!F?.ok || !['forfeit', 'result'].includes(S.phase) || a.deal !== F.deal || F.ok[from]) return;
        F.ok[from] = true; break;
      case 'done':
        if (F?.poseOffer) return;
        if (S.phase === 'forfeit' || (S.phase === 'result' && F && (F.tie || F.pose != null))) {
          if (F.pose != null && from !== F.for) return;
          if (F.pose == null && (!consented(F) || (a.deal && a.deal !== F.deal))) return;
          S.timer = null; S.notice = '';
          if (S.night?.on && (F.chosen || F.pose != null)) S.night.paid++;
          const rid = 'r' + (F.deal || token().slice(0, 10));
          S.ruleLog = Array.isArray(S.ruleLog) ? S.ruleLog : [];
          if (F.pose == null && F.chosen && F.chosen.r && !S.ruleLog.includes(rid)) {
            S.rules = S.rules || [];
            S.rules.push({ id: rid, t: F.soft ? HMCards.softer({ kind: 'rule' }) : F.chosen.r, night: !!F.chosen.night, at: S.played, until: S.played + (F.chosen.n || 1), by: F.by || null });
            S.ruleLog = S.ruleLog.concat(rid).slice(-120);
          }
          leaveForfeit();
        } else return;
        break;
      case 'stake':
        if (S.phase !== 'stakes' || a.deal !== S.stakes.id || S.stakes[from]) return;
        S.stakes[from] = a.val === 'up' ? 'up' : 'stay';
        if (S.stakes.h && S.stakes.g) {
          if (S.stakes.night) {
            const up = S.stakes.h === 'up' && S.stakes.g === 'up';
            const to = S.stakes.night.to, back = S.stakes.night.back;
            if (up && S.lvl < to) S.lvl = Math.min(to, S.night.cap);
            S.notice = up && S.lvl >= to ? `Stakes raised to ${LEVELS[S.lvl].name} ${LEVELS[S.lvl].emoji}` : 'Stakes stay where they are — the story continues.';
            S.stakes = null;
            if (back === 'play') S.phase = 'play';
            else nightNext();
            break;
          }
          const up = S.stakes.h === 'up' && S.stakes.g === 'up' && heatReady();
          if (up) S.lvl++;
          S.notice = up ? `Stakes raised to ${LEVELS[S.lvl].name} ${LEVELS[S.lvl].emoji}` : `Stakes stay at ${LEVELS[S.lvl].name}`;
          S.phase = 'menu'; S.stakes = null;
        }
        break;
      case 'pause': if (S.paused) return; S.paused = true; if (S.gameId === 'words' && S.g?.started) S.g.wordPause = Date.now(); if (S.timer) S.pausedLeft = Math.max(0, S.timer.end - Date.now()); break;
      case 'resume': if (!S.paused) return; S.paused = false; if (S.g?.wordPause) { S.g.started += Date.now() - S.g.wordPause; delete S.g.wordPause; } if (S.timer) S.timer.end = Date.now() + S.pausedLeft; break;
      case 'cool':
        S.paused = false; S.lvl = Math.max(0, S.lvl - 1); S.rules = []; S.wild = null; S.wildPose = null; S.notice = 'Stakes lowered a notch 🧊';
        if (F) { delete F.pose; delete F.poseOffer; }
        // Game Night: cooling lowers the heat but never dismisses the owed forfeit.
        if (F && ['result','forfeit','dice'].includes(S.phase) && !(S.night && S.night.on)) leaveForfeit();
        S.timer = null;
        if (S.phase === 'stakes') { if (S.night?.on && S.stakes?.night?.back === 'play') { S.stakes = null; S.phase = 'play'; } else { if (S.night?.on) nightNext(); else S.phase = 'menu'; S.stakes = null; } }
        if (S.phase === 'rules') { if (S.night?.on) nightNext(); else S.phase = 'menu'; S.pending = null; S.ruleOk = null; }
        break;
      case 'cuddle': S.paused = false; S.cuddled = true; S.phase = 'final'; S.forfeit = null; S.timer = null; S.rules = []; break;
      case 'finish': if (S.phase !== 'menu') return; S.phase = 'final'; break;
      case 'menu': if (S.phase !== 'final') return; if (S.night?.on) S.night = { on: 0 }; S.phase = 'menu'; S.cuddled = false; break;
      default: return;
    }
    S.v++;
    commit();
  }

  function viewForGuest() {
    const s = clone(S);
    s.guestTok = null; s.cap = null; s.bags = {}; s.ruleLog = [];
    s.players.h.ceil = null; s.players.h.nos = [];
    delete s.players.h.media; delete s.players.g.media; delete s.players.h.noStakes; delete s.players.g.noStakes; if (s.g) delete s.g.arena;
    if (s.g && GAMES[s.gameId] && GAMES[s.gameId].view) GAMES[s.gameId].view(s.g, 'g');
    if (s.g && s.gameId === 'rps' && !(s.g.p.h && s.g.p.g)) s.g.p.h = s.g.p.h ? 'x' : null;
    if (s.forfeit) {
      s.forfeit.poseAllowed = poseReady(S.forfeit);
      if (s.forfeit.for !== 'g' && s.forfeit.pose != null) {
        delete s.forfeit.pose;
        s.forfeit.poseWaiting = true;
      }
      delete s.forfeit.lastPose;
    }
    if (s.forfeit?.kind === 'photo' && s.forfeit.for !== 'g' && s.forfeit.chosen) delete s.forfeit.chosen.poseIdx;
    if (s.forfeit && !s.forfeit.tie && !s.forfeit.chosen) {
      s.forfeit.special = requests();
      if (s.forfeit.by === 'h') s.forfeit.choices = null;
    }
    if (s.stakes && !(s.stakes.h && s.stakes.g)) s.stakes.h = null;
    return s;
  }
  function pushState() { if (bus && bus.isHost) bus.send('state', { s: viewForGuest(), now: Date.now() }); }
  function save(k, v) { try { localStorage.setItem(storeKey(k), JSON.stringify(v)); } catch (e) {} }
  function load(k) {
    try {
      const s = JSON.parse(localStorage.getItem(storeKey(k)));
      if (s?.players) migrateSave(s);
      if (s?.players) {
        s.cap = s.noStakes ? 0 : CROWN;
        if (!Number.isInteger(s.heatPoints)) {
          s.heatPoints = 0; s.heatResetPending = true;
          if (s.phase !== 'forfeit' || !s.forfeit?.chosen) {
            if (['result', 'dice'].includes(s.phase)) {
              s.phase = 'menu'; s.forfeit = null; s.dd = null; s.timer = null; s.paused = false;
            }
            applyHeatMigration(s);
          }
        }
        if (s.forfeit && !s.forfeit.tie && !s.forfeit.chosen && !s.forfeit.request) delete s.forfeit.special;
      }
      return s;
    } catch (_) { return null; }
  }
  // Saved-state schema migration (v6). Old ceilings become Max, media opt-outs become on, food stays as
  // saved, retired game ids resolve through ALIASES, and old rules get stable ids without reactivating.
  function migrateSave(s) {
    ['h', 'g'].forEach(k => HMCards.migratePlayer(s.players[k]));
    s.cap = s.noStakes ? 0 : CROWN;
    if (s.gameId) { s.gameId = resolveId(s.gameId); if (!GAMES[s.gameId]) { s.gameId = null; s.g = null; if (s.phase === 'play') s.phase = 'menu'; } }
    if (Array.isArray(s.history)) s.history = s.history.map(h => (h && h.id ? { ...h, id: resolveId(h.id) } : h));
    if (s.pending?.id) s.pending.id = resolveId(s.pending.id);
    if (s.playlist && !playlists[s.playlist.name]) s.playlist = null;
    s.rules = (Array.isArray(s.rules) ? s.rules : []).filter(r => r && r.t).map((r, i) => (r.id ? r : { ...r, id: 'rl' + (s.v || 0) + '-' + i }));
    s.ruleLog = Array.isArray(s.ruleLog) ? s.ruleLog : s.rules.map(r => r.id);
    if (s.phase === 'rules' && !s.rules.length) { s.phase = 'menu'; s.pending = null; }
    if (s.used && !s.bags) s.bags = {};          // old index bags cannot map to card ids; start fresh bags
    delete s.used;
    s.schema = HMCards.SCHEMA;
    return s;
  }
  function commit() {
    if (mode === 'duo' && bus && bus.isHost) { save('hm-state', S); pushState(); }
    if (mode === 'solo') save('hm-solo', S);
    render();
  }
  function doAct(a) {
    if (S) { a.sv = S.v; if (a.a === 'mv' && S.g) a.gid = S.g.id; }
    if (mode === 'solo') return act(a.as || soloWho(), a);
    if (bus.isHost) return act('h', a);
    if (!bus.send('act', a)) flash('Reconnecting — try again in a sec');
  }

  // ================= SOLO =================
  function soloWho() {
    if (!S) return 'h';
    if (S.phase === 'setup') return !S.players.h.ready ? 'h' : 'g';
    if (S.phase === 'stakes') return S.stakes.h == null ? 'h' : 'g';
    if (S.phase === 'menu') return S.chooser;
    if (S.phase === 'rules') return S.ruleOk && S.ruleOk.h && !S.ruleOk.g ? 'g' : S.ruleOk && !S.ruleOk.h && S.ruleOk.g ? 'h' : S.chooser;
    if (S.phase === 'dice') return S.dd.h == null ? 'h' : 'g';
    if (S.forfeit?.poseOffer) return S.forfeit.poseOffer === 'ask' ? S.forfeit.for : S.forfeit.by;
    if (S.forfeit?.pose != null) return S.forfeit.for;
    if (S.phase === 'result' && S.forfeit && !S.forfeit.tie) return S.forfeit.request ? S.forfeit.for : S.forfeit.by;
    if (S.phase === 'forfeit' && S.forfeit && !S.forfeit.tie) return S.forfeit.for;
    if (S.phase === 'play' && S.g) {
      if (GAMES[S.gameId]?.secretTurn) return GAMES[S.gameId].secretTurn(S.g);
      if (S.gameId === 'rps') return S.g.p.h == null ? 'h' : 'g';
      if (S.gameId === 'quiz') return S.g.reveal || S.g.ans == null ? S.g.subj : other(S.g.subj);
      return S.g.turn;
    }
    return 'h';
  }
  function soloSecret() {
    if (S.forfeit?.poseOffer || S.forfeit?.pose != null) return true;
    return S.phase === 'setup' || S.phase === 'stakes' ||
      (S.phase === 'result' && S.forfeit && !S.forfeit.tie && !S.forfeit.chosen) ||
      (S.phase === 'play' && (GAMES[S.gameId]?.secretTurn || S.gameId === 'rps' || S.gameId === 'ship' || (S.gameId === 'quiz' && !S.g.reveal)) && !S.g.winner);
  }

  // ================= RENDER =================
  const inGame = () => S && ['menu', 'rules', 'play', 'result', 'forfeit', 'stakes', 'dice', 'interlude'].includes(S.phase);
  function shell(inner, cls) {
    document.body.dataset.heat = S && !FAMILY() && !['lobby', 'setup'].includes(S.phase) ? LEVELS[S.lvl].hue : 'mild';
    const rules = inGame() ? `<div class="rules" id="activeRules">${ruleBadges()}</div>` : '';
    const night = S && S.night && S.night.on && inGame();
    const top = inGame() ? (night ? nightMeter()
      : `<div class="meter">${S.noStakes ? '<b>Game only</b>' : ''}<b>${esc(nm('h'))} ${S.players.h.wins}–${S.players.g.wins} ${esc(nm('g'))}</b></div>`) : '';
    const heat = inGame() && !S.noStakes ? (night
      ? `<div class="heat-progress night-heat"><span>${LEVELS[S.lvl].emoji} ${LEVELS[S.lvl].name}</span><span>no skips tonight · ${window.HM_NIGHT.rules}</span></div>`
      : HMCards.heatReadout('moves', S.heatPoints ?? 0, S.lvl, LEVELS)) : '';
    const foot = inGame() && S.phase !== 'menu' ? `<footer><button class="pausebtn" data-a="pause">🕊️ Pause</button></footer>` : '';
    $app.innerHTML = `<header>${top}${heat}${rules}</header><main class="${cls || ''}">${inner}</main>${foot}<div id="ovl">${S && S.paused ? pauseOverlay() : ''}</div>`;
    tick();
  }
  function ruleBadges() {
    if (S.phase === 'rules' || (S.phase === 'play' && (S.g?.quiet || GAMES[S.gameId]?.rt))) return '';
    return activeRules().filter(r => !r.pending).map(r => `<span>${esc(r.t)}${r.night ? ' · all night' :
      ' · ' + ((r.until || r.at + 1) - S.played > 1 ? ((r.until || r.at + 1) - S.played) + ' games' : 'this game')}</span>`).join('');
  }
  function pauseOverlay() {
    const night = S.night && S.night.on;
    return `<div class="overlay"><div class="sheet"><h2>Paused 🕊️</h2><p class="muted">${night ? 'The night waits right here.' : 'No explanation needed.'}</p>
      <button class="btn" data-a="resume">Resume</button>
      ${S.phase === 'rules' ? '' : activeRules().filter(r => !r.pending).map(r => `<button class="btn ghost end-rule" data-a="endRule" data-rid="${esc(r.id)}">End rule <small>${esc(r.t)}</small></button>`).join('')}
      ${night ? '' : S.forfeit && ['forfeit', 'result'].includes(S.phase) ? '<button class="btn ghost" data-a="skip">Skip forfeit</button>' : ''}
      ${S.forfeit?.chosen && !S.forfeit.poseOffer && S.forfeit.pose == null && !S.forfeit.poseWaiting && canSwap(S.forfeit, me)
        ? swapButton(S.forfeit, 'ghost', S.forfeit.swapLimit === 1 ? S.forfeit.for : '') : ''}
      ${night && S.phase === 'play' && S.lvl < S.night.cap ? `<button class="btn ghost" data-a="nightHeat">Vote for ${esc(LEVELS[Math.min(S.night.cap, S.lvl + 1)].name)} stakes</button>` : ''}
      ${S.lvl > 0 || S.forfeit?.lv > S.lvl || S.forfeit?.request || S.rules?.length ? `<button class="btn ghost" data-a="cool">Lower the stakes</button>` : ''}
      ${S.phase === 'play' && !night ? '<button class="btn ghost" data-a="backplay">End match and return to games</button>' : ''}
      <button class="btn ghost" data-a="cuddle">${FAMILY() ? 'End for today' : 'End with a cuddle'}</button>
      ${night ? '<button class="btn ghost" data-a="nightQuit">Abandon the night · no crown</button>' : ''}</div></div>`;
  }
  let rt = null;
  function rtLive() { return S && S.phase === 'play' && S.g && GAMES[S.gameId] && GAMES[S.gameId].rt && !S.g.winner; }
  function render() {
    document.body.classList.toggle('offline', mode === 'duo' && !!S && S.phase !== 'lobby' && !(bus && bus.open));
    if (rt && !(rtLive() && rt.gid === S.g.id)) { try { rt.destroy(); } catch (e) {} rt = null; }
    document.body.classList.toggle('rtmode', !!rt);
    if (rt) {
      const overlay = document.getElementById('ovl');
      if (overlay) overlay.innerHTML = S.paused ? pauseOverlay() : '';
      return;
    }
    if (!S) return landing();
    if (mode === 'solo') {
      me = soloWho();
      if (soloPeek && soloPeek.v === S.v) { me = soloPeek.me; return play(true); }
      soloPeek = null;
      if (!soloSecret()) lastHolder = null;
      else if (lastHolder !== me) return handoff(me);
    }
    ({ lobby, setup, menu, rules, play, result, forfeit: result, stakes, final, dice, interlude }[S.phase] || (() => shell('…')))();
  }
  function handoff(who) {
    shell(`<div class="center"><div class="big">🙈</div><h2>Hand the phone to ${esc(nm(who))}</h2><p class="muted">Secret move — no peeking.</p>
      <button class="btn" data-local="holder" data-who="${who}">I’m ${esc(nm(who))} — show me</button></div>`);
  }
  function landing() {
    document.body.dataset.heat = FAMILY() ? 'mild' : 'flirty';
    const rd = !joinCode && load('hm-state'), rs = !joinCode && load('hm-solo');
    if (FAMILY()) {
      $app.innerHTML = `<main class="center landing arcade-landing"><div class="marquee-art" aria-hidden="true"><div class="marquee-grid"></div><i></i><i></i></div><h1>Family Game Night</h1>
        <p class="tag">${Object.keys(GAMES).length} two-player games for everyone.</p>
        ${joinCode ? `<p class="invite">You’re invited to play.</p>` : ''}
        ${joinCode ? `<button class="btn" data-local="join">Join the game</button>`
          : `<button class="btn" data-local="host">Start · two phones</button><button class="btn ghost" data-local="solo">Play on one phone</button>
            ${rd && rd.phase !== 'lobby' ? `<button class="btn link" data-local="resumeDuo">Resume our two-phone game</button>` : ''}
            ${rs ? `<button class="btn link" data-local="resumeSolo">Resume our one-phone game</button>` : ''}`}
        ${joinCode ? '' : (rd || rs ? '<button class="btn link" data-local="clear_saves">Clear saved family games</button>' : '')}
        <p class="fine">All ages. No accounts. Nothing is stored online.</p></main>`;
      return;
    }
    $app.innerHTML = `<main class="center landing arcade-landing"><div class="marquee-art" aria-hidden="true"><div class="marquee-grid"></div><i></i><i></i></div><h1>Hot Moves</h1>
      <p class="tag">${Object.keys(GAMES).length} two-player games with optional forfeits.</p>
      ${joinCode ? `<p class="invite">You’ve been challenged 😏</p>` : ''}
      ${joinCode ? `<button class="btn" data-local="join">Accept the challenge</button>`
        : `<button class="btn" data-local="host">Start · two phones</button><button class="btn ghost" data-local="solo">Play on one phone</button>
          ${rd && rd.phase !== 'lobby' ? `<button class="btn link" data-local="resumeDuo">Resume our two-phone game</button>` : ''}
          ${rs ? `<button class="btn link" data-local="resumeSolo">Resume our one-phone game</button>` : ''}`}
      ${joinCode ? '' : `<a class="btn link" href="sb/">Open Slow Burn</a>
      ${rd || rs ? '<button class="btn link" data-local="clear_saves">Clear saved Hot Moves nights</button>' : ''}`}
      <p class="fine">For adults 18+. No accounts. Photo and video prompts use your own camera outside the game.</p></main>`;
  }
  function lobby() {
    if (!bus || !bus.isHost) return shell(`<div class="center"><div class="spin"></div><h2>Joining…</h2><p class="muted" id="netmsg">${netText()}</p>
      <div class="${joinTimer === 'late' ? '' : 'hide'}"><p class="muted">Taking a while? Some Wi-Fi blocks phone-to-phone play.</p><button class="btn ghost" data-local="solo2">Play on one phone instead</button></div></div>`);
    shell(`<div class="center"><h2>${FAMILY() ? 'Invite the other player' : 'Challenge your partner'}</h2><p class="muted">Send the link and keep this screen open.</p>
      <button class="btn" data-local="share">Share link ${FAMILY() ? '🔗' : '💌'}</button><button class="btn ghost" data-local="copy">Copy link</button>
      <p class="muted" id="netmsg">${netText()}</p></div>`);
  }
  function setup() {
    const P = S.players[me];
    if (P.ready) return shell(`<div class="center"><div class="big">✅</div><h2>You’re ready</h2><p class="muted">Waiting for ${esc(S.players[other(me)].name || (FAMILY() ? 'the other player' : 'your partner'))}…</p></div>`);
    if (FAMILY()) return shell(`<div class="form"><h2>Who’s playing?</h2><p class="muted">Only this phone shows it.</p>
      <label class="lbl" for="nm">Your name</label><input id="nm" maxlength="20" autocomplete="off" autocapitalize="words" value="${esc(draft.name || '')}" placeholder="Your name">
      <p class="fine">Family Game Night is all ages — games only, no forfeits or dares. Play pass-and-play on one phone, or invite a second phone with the link.</p>
      <button class="btn" data-local="ready">I’m ready</button></div>`);
    shell(`<div class="form"><h2>Your private setup</h2><p class="muted">Only you see this.</p>
      <p class="lbl">Who’s playing on this phone?</p>
      <div class="seg"><button class="chip ${draft.name === 'Ruan' && draft.sex === 'm' ? 'sel' : ''}" data-local="who" data-n="Ruan" data-s="m">♂ Ruan</button><button class="chip ${draft.name === 'Anna' && draft.sex === 'f' ? 'sel' : ''}" data-local="who" data-n="Anna" data-s="f">♀ Anna</button></div>
      <label class="lbl" for="nm">Your name</label><input id="nm" maxlength="20" autocomplete="off" autocapitalize="words" value="${esc(draft.name || '')}" placeholder="Your name">
      <p class="lbl">Off the table <span class="muted">(tap to exclude)</span></p>
      <div class="tags">${setupTags().map(([k, l]) => `<button class="chip ${draft.nos.includes(k) ? 'no' : ''}" data-local="no" data-v="${k}">${draft.nos.includes(k) ? '🚫 ' : ''}${esc(l)}</button>`).join('')}</div>
      <p class="lbl">Stakes this night</p>
      <button class="chip ${draft.quiet ? 'sel' : ''}" data-local="quiet" aria-pressed="${!!draft.quiet}">Play without forfeits</button>
      <p class="fine">If either player chooses this, the whole night is game-only.</p>
      <p class="fine">Start at Mild. Complete matches to unlock higher stakes together. Regular forfeits share three swaps. A hat trick gives the losing player one random swap.</p>
      <button class="btn" data-local="ready">I’m ready</button>
      <p class="fine">You both decide when stakes rise. Either player can skip a forfeit.</p></div>`);
  }
  function menu() {
    const mine = mode === 'solo' || me === S.chooser;
    const ids = [...new Set([...ORDER, ...Object.keys(GAMES)])].filter(id => GAMES[id]);
    const groups = [['all','All'],['arcade','Arcade'],['skill','Skill'],['table','Table'],['party','Party']];
    const next = S.playlist ? playlists[S.playlist.name]?.[S.playlist.next] : null;
    const last = S.history?.at(-1)?.id;
    const start = (id, kind, label, style = 'chip') => `<button class="${style}" data-a="start" data-id="${id}" data-k="${kind}" data-as="${S.chooser}">${esc(label)}</button>`;
    shell(`<div class="center night-menu">
      ${S.wild ? `<div class="card wild"><p class="kicker">Wild card</p>${esc(S.wild)}${Number.isInteger(S.wildPose) && window.PoseCards ? PoseCards.render(S.wildPose) : ''}</div>` : ''}${S.notice ? `<p class="notice">${esc(S.notice)}</p>` : ''}
      <h2>${mine ? `${esc(nm(S.chooser))}, pick a game` : `${esc(nm(S.chooser))} is picking a game…`}</h2>
      ${mine ? `<section class="night-path night-launch"><div><h3>${FAMILY() ? '🎉 Family Game Night' : '🌙 Game Night'}</h3><p>${S.noStakes ? 'A three-act evening of games with a champion crowned at the end.' : 'A three-act evening: every forfeit is paid in full, and one champion is crowned at the end.'}</p></div>
        <div class="seg">
          <button class="chip hot" data-a="nightStart" data-val="quick">Quick · 4 games</button>
          <button class="chip hot" data-a="nightStart" data-val="standard">Standard · 6 games</button>
          <button class="chip hot" data-a="nightStart" data-val="long">Long · 9 games</button>
          <button class="chip hot" data-a="nightStart" data-val="marathon">Marathon · 20 games</button>
        </div>
        ${S.noStakes ? '' : `<p class="fine">The full ladder is in play — the story climbs Mild → Hot → Wild through the acts, and the last game is automatically offered at 🔞 XXX. Every rise needs you both; either of you can abandon the night from pause — no crown, no hard feelings.</p>`}
      </section>` : ''}
      ${mine ? `<section class="night-path"><div><h3>Start a night</h3><p>${S.noStakes ? 'Game-only session' : 'Pick a short game lineup or browse freely.'}</p></div>
        ${S.playlist
          ? (next ? start(next,'next','Next · ' + GAMES[next].name,'btn') : '<b>Lineup complete</b>') + '<button class="chip" data-a="playlist" data-val="clear">Clear lineup</button>'
          : '<div class="seg"><button class="chip hot" data-a="playlist" data-val="quick">Quick · 3 games</button><button class="chip" data-a="playlist" data-val="classic">Full · 5 games</button></div>'}
      </section>` : ''}
      ${mine ? `<div class="menu-tools">${last && GAMES[last] ? start(last,'rematch','Rematch') : ''}<button class="chip" data-a="practice" data-as="${S.chooser}">Practice darts</button><button class="chip" data-local="sound" aria-pressed="${sound}">${sound ? 'Mute sound' : 'Turn on sound'}</button><button class="chip" data-local="theme">${document.body.classList.contains('print-edition') ? 'Marquee art' : 'Print style'}</button></div>
        <label class="format-choice">Match format <select id="match-format">${Object.entries(FORMATS).map(([k, label]) => `<option value="${k}" ${k === matchFormat ? 'selected' : ''}>${label}</option>`).join('')}</select></label>` : ''}
      ${canOfferHeat() ? `<button class="chip hot" data-a="pointsHeat" data-as="${me}">Vote for ${esc(LEVELS[S.lvl + 1].name)} stakes</button>` : ''}
      <details class="night-path prize-bank" aria-label="Points and rewards">
        <summary>Points and rewards · ${esc(nm('h'))} ${balance('h')} · ${esc(nm('g'))} ${balance('g')}</summary><p>Win +3 · Draw +2 each · Finish +1</p>
        ${(mode === 'solo' ? ['h','g'] : [me]).map(k => `<div class="prize-player">
          <b>${esc(nm(k))} · ${balance(k)} pts</b><div class="seg">
            <button class="chip" data-a="pointsPrize" data-val="pick" data-as="${k}" ${balance(k)<PRIZE_COST?'disabled':''}>${PRIZE_COST} pts · Pick next game</button>
            ${S.noStakes ? '' : `<button class="chip" data-a="pointsPrize" data-val="wild" data-as="${k}" ${balance(k)<PRIZE_COST?'disabled':''}>${PRIZE_COST} pts · Wild draw</button>
`}
          </div></div>`).join('')}
      </details>
      <div class="library-title"><h3>Game library</h3><span>${ids.length} games</span></div>
      <div class="library-filters" aria-label="Game category">${groups.map(([k,label])=>`<button class="chip ${category===k?'sel':''}" data-local="category" data-v="${k}" aria-pressed="${category===k}">${label}</button>`).join('')}</div>
      <div class="games">${ids.filter(id=>category==='all'||category===groupOf(id,GAMES[id])).map(id => {
        const G=GAMES[id], off=G.duoOnly&&mode==='solo';
        return `<button class="gcard ${G.rt ? 'live' : ''}" data-theme="${groupOf(id,G)}" ${mine&&!off?`data-a="start" data-id="${id}" data-as="${S.chooser}"`:'disabled'}><span>${G.emoji}</span><b>${esc(G.name)}</b><small>${esc(off?'Needs two phones':G.desc)}</small>${G.variantOf ? `<em class="variant">VARIANT · ${esc(G.variant)}</em>` : FORMATTED.has(id)?'<em>FORMATS</em>':G.rt?'<em>LIVE</em>':''}</button>`;
      }).join('')}</div>
      <button class="btn link" data-a="finish">Finish for tonight</button></div>`);
  }
  function interlude() {
    const N = S.night;
    if (!window.HM_NIGHT) return shell('…');
    if (N.stage === 'map') {
      const games = Object.fromEntries(N.plan.map(p => [p.id, { name: GAMES[p.id].name, emoji: GAMES[p.id].emoji }]));
      return shell(`<div class="center night-intro">${HM_NIGHT.map(N.plan, games, N.shuffles)}
        <p class="fine">${HM_NIGHT.rules}${!FAMILY() && N.cap >= CROWN ? ' · the last game is offered at 🔞 XXX automatically.' : ''}</p></div>`, 'pop');
    }
    const item = N.plan[N.idx];
    if (!item) return shell('…');
    const changed = N.idx > 0 && N.plan[N.idx - 1].act < item.act;
    shell(`<div class="center night-intro">
      ${S.notice ? `<p class="notice">${esc(S.notice)}</p>` : ''}
      ${HM_NIGHT.intro({ act: item.act, actChanged: changed && !item.sudden, sudden: !!item.sudden,
        gameEmoji: GAMES[item.id].emoji, gameName: esc(GAMES[item.id].name), num: N.idx + 1, total: N.plan.length })}
      <p class="fine">${esc(nm('h'))} ${N.score.h}–${N.score.g} ${esc(nm('g'))}${FAMILY() ? ' · every game counts toward the crown' : ' · softer versions stay one tap away'}</p></div>`, 'pop');
  }
  function nightFinal() {
    const N = S.night;
    const crowned = !S.cuddled && N.champion;
    shell(`<div class="center night-final">${HM_NIGHT.crown({
      cuddled: !crowned,
      champ: crowned ? esc(nm(N.champ)) : '', loser: crowned ? esc(nm(other(N.champ))) : '',
      h: N.score.h, g: N.score.g, hats: N.hats || 0, paid: N.paid || 0,
      prizeDone: !!crowned, games: N.recap || [],
    })}</div>`, 'pop');
  }
  function play(peek) {
    const G = GAMES[S.gameId], g = S.g;
    if (G.rt && !g.winner) {
      shell(`<div class="center rtwrap"><p class="kicker">${G.emoji} ${esc(G.name)}${FORMATS[g.format] ? ' · ' + FORMATS[g.format] : ''}</p><div id="rtmount"></div></div>`);
      const ctx = {
        me: mode === 'solo' ? 'h' : me, solo: mode === 'solo', isHost: mode === 'solo' || (bus && bus.isHost), g: clone(g), lvl: S.lvl,
        send: d => { if (mode === 'duo' && bus) bus.send('rt', Object.assign({ gid: g.id }, d)); },
        paused: () => !!(S && (S.paused || (mode === 'duo' && !bus?.open))),
        checkpoint: state => {
          if (S?.g?.id !== g.id || !(mode === 'solo' || bus?.isHost)) return;
          S.g.arena = clone(state);
          save(mode === 'solo' ? 'hm-solo' : 'hm-state', S);
        },
        milestone: (k,label,tag) => { if (S?.g?.id === g.id && (mode === 'solo' || bus?.isHost)) milestone(S.g,k,label,tag); },
        event: t => { bigToast(t); if (mode === 'duo' && bus) bus.send('rt', { gid: g.id, ev: String(t) }); },
        end: (w, points) => { if (S?.g?.id !== g.id || S.phase !== 'play') return; if (mode === 'solo' || bus?.isHost) act('h', { a: 'rtEnd', w, points }); },
      };
      rt = G.mount(document.getElementById('rtmount'), ctx); rt.gid = g.id; document.body.classList.add('rtmode');
      return;
    }
    const mine = !peek && !g.winner && !S.paused && (G.simul ? true : (mode === 'solo' || me === g.turn));
    let status;
    if (g.winner) status = g.winner === 'draw' ? 'It’s a draw!' : `${esc(nm(g.winner))} wins! 🏆`;
    else if (G.simul) status = S.gameId === 'golf' || S.gameId === 'words' ? G.name : 'Pick in secret';
    else status = mode === 'solo' ? `${esc(nm(g.turn))}’s turn ${G.mark(g.turn)}` : (me === g.turn ? `Your turn ${G.mark(me)}` : `${esc(nm(g.turn))}’s turn…`);
    shell(`<div class="center"><p class="kicker">${G.emoji} ${esc(G.name)}</p><h2>${status}</h2>${G.rt ? `<div class="big">${g.winner === 'draw' ? '🤝' : '🏆'}</div>` : g.winner ? G.render(g, false).replace(/data-a="mv"/g, 'disabled').replace(/data-swipe="[a-z]+"/g, '') : G.render(g, mine)}
      ${g.racePoints ? `<p class="race-result">${esc(nm('h'))} <b>${g.racePoints.h}</b> · <b>${g.racePoints.g}</b> ${esc(nm('g'))} · ${S.gameId === 'tank' ? 'rounds won' : 'race pts'}</p>` : ''}
      ${peek ? `<button class="btn" data-local="peekdone">Seen it — pass the phone</button>` : g.winner ? `<button class="btn" data-a="go">${g.winner === 'draw' ? 'Tie card' : 'Forfeit time 😈'}</button>` : ''}</div>`);
  }
  function result() {
    const F = S.forfeit;
    const head = S.notice ? `<p class="notice">${esc(S.notice)}</p>` : '';
    const streak = F.swapLimit === 1;
    const skip = streak || (S.night && S.night.on) ? '' : '<button class="btn link" data-a="skip">Skip forfeit</button>';
    const recipient = mode === 'solo' || me === F.for;
    const offer = recipient && (mode === 'solo' || bus?.isHost ? poseReady(F) : F.poseAllowed)
      ? `<button class="btn ghost pose-trigger" data-a="poseOpen" data-as="${F.for}">Offer a nude-photo alternative</button>`
      : '';
    if (F.poseOffer === 'ask') return shell(`<div class="center"><h2>Offer a photo alternative?</h2>
      <button class="btn" data-a="poseOpen" data-as="${F.for}">Ask ${esc(nm(F.by))}</button>
      <button class="btn ghost" data-a="poseBack" data-as="${F.for}">Keep the dare</button></div>`);
    if (F.poseOffer === 'vote') {
      const canVote = mode === 'solo' || me === F.by;
      return shell(`<div class="center"><h2>Photo alternative</h2>
        <p class="muted">${canVote ? esc(nm(F.for)) + ' offered a private photo. Accept to show them a pose.' : 'Waiting for your partner to answer.'}</p>
        ${canVote ? `<button class="btn" data-a="poseVote" data-val="yes" data-as="${F.by}">Accept alternative</button>
          <button class="btn ghost" data-a="poseVote" data-val="no" data-as="${F.by}">Keep the dare</button>` : ''}${skip}</div>`);
    }
    if (F.pose != null && recipient) return shell(`<div class="center pose-screen"><h2>Your photo pose</h2>
      ${PoseCards.render(F.pose)}<p class="fine">Use your own camera if you both agree on what to show and whether to send or keep it.</p>
      <button class="btn" data-a="done" data-as="${F.for}">Finish forfeit</button>
      <div class="pose-actions"><button class="btn link" data-a="poseNext" data-as="${F.for}" ${HMCards.swapsLeft(F) ? '' : 'disabled'}>${HMCards.swapLabel(F, 'Another pose')}</button>
      <button class="btn link" data-a="poseBack" data-as="${F.for}">Back to the dare</button>${skip}</div></div>`, 'pop');
    if (F.poseWaiting || F.pose != null) return shell(`<div class="center"><h2>Your partner is viewing a pose</h2>${skip}</div>`);
    if (F.request) {
      const { kind, level } = F.request, label = kind === 'bonus' ? F.bonus.label + ' challenge' : SPECIAL[kind].label;
      const mine = mode === 'solo' || me === F.for;
      return shell(`<div class="center"><p class="kicker">${SPECIAL[kind]?.icon || '✦'} Optional challenge</p>
        <h2>${esc(label)} · ${LEVELS[level].name}</h2>
        ${mine ? `<p class="muted">Only reveal this prompt if you want to see it.</p>
          <button class="btn" data-a="specialVote" data-val="yes">Reveal prompt</button>
          <button class="btn ghost" data-a="specialVote" data-val="no">Choose something else</button>` : `<p class="muted">Waiting for ${esc(nm(F.for))}.</p>`}
        ${skip}</div>`);
    }
    if (F.tie || F.chosen) {
      const doer = F.tie ? null : F.for, c = F.chosen, media = HMCards.isMedia(c) || byMedia(F.kind);
      const text = F.soft ? HMCards.softer(c) : c.t;
      const ready = consented(F), deal = esc(F.deal || '');
      const confirmRow = streak ? (!ready ? `<div class="consent" role="group" aria-label="Agree to the forfeit">
          ${(mode === 'solo' ? [F.by, F.for] : [me]).filter(k => !F.ok[k]).map(k =>
            `<button class="btn" data-a="confirm" data-deal="${deal}" data-as="${k}">${k === F.for ? 'Agree' : 'Approve redraw'}</button>`).join('')}
          ${mode !== 'solo' && F.ok[me] ? '<p class="fine">Waiting for your partner.</p>' : ''}</div>` : '') :
        F.ok ? `<div class="consent" role="group" aria-label="Both players confirm">
          <p class="fine">Both of you confirm before any timer or rule starts. Either of you can skip.</p>
          ${(mode === 'solo' ? ['h', 'g'] : [me]).map(k => F.ok[k]
            ? `<span class="chip sel">✓ ${esc(nm(k))} is in</span>`
            : `<button class="btn ghost" data-a="confirm" data-deal="${deal}" data-as="${k}">${mode === 'solo' ? esc(nm(k)) + ': I’m in' : 'I’m in'}</button>`).join('')}
          ${mode !== 'solo' && F.ok[me] && !F.ok[other(me)] ? `<p class="muted small">Waiting for ${esc(nm(other(me)))}…</p>` : ''}</div>` : '';
      return shell(`<div class="center">${head}<p class="kicker">${F.champion ? '👑 The Champion’s Prize — paid in full' : LEVELS[F.lv ?? S.lvl].emoji} ${F.champion ? '' : c.streakLevel != null ? LEVELS[c.streakLevel].name + ' bonus forfeit' : F.tie ? 'Tie card' : SPECIAL[F.kind]?.label || 'Forfeit'}</p>
        <h2>${F.tie ? 'Both of you' : `${esc(nm(doer))}, ${esc(nm(F.by))} chose this for you`}</h2>
        ${cardMeta(F, c)}
        <div class="card ${F.soft ? 'soft' : ''}" data-card-kind="${esc(c.kind || 'dare')}">${esc(text)}</div>
        ${Number.isInteger(c.poseIdx) && window.PoseCards && !F.soft && (F.kind !== 'photo' || recipient) ? PoseCards.render(c.poseIdx) : ''}
        ${streak ? '' : `<button class="btn link soft-toggle" data-a="soft" data-deal="${deal}" aria-pressed="${!!F.soft}">${F.soft ? 'Back to the original' : media ? 'No-camera version' : 'Softer version'}</button>`}
        ${confirmRow}${ready ? timerHtml(c) : ''}
        ${media ? '<p class="fine">Optional. The person in the frame chooses how much shows and whether anything is kept or sent. The app never opens a camera.</p>' : ''}
        <div class="forfeit-actions">${!streak || ready ? `<button class="btn" data-a="done" data-deal="${deal}" ${ready ? '' : 'disabled'}>Done ✓</button>` : ''}${offer}${skip}
        ${streak ? ((mode === 'solo' || me === doer) && !F.ok[doer] && HMCards.swapsLeft(F) ? swapButton(F, 'ghost', doer) : '') :
          (F.champion ? '<span class="fine">Champion’s Prize · no swaps</span>' :
          (F.tie || mode === 'solo' || me === doer ? swapButton(F, 'link', doer) : `<span class="fine">${HMCards.swapsLeft(F)} swaps left</span>`))}</div></div>`, 'pop');
    }
    const mercyBtn = !streak && !(S.night && S.night.on) && S.players[F.for].mercy && !F.dbl ? `<button class="btn ghost" data-a="mercy" data-as="${F.for}">🛡️ ${esc(nm(F.for))}: use Mercy shield</button>` : '';
    const diceBalance = balance(F.for);
    const dblBtn = mercyBtn + (!F.dbl && !streak && !(S.night && S.night.on) ? `<button class="btn ghost dbl" data-a="double" data-as="${F.for}" ${diceBalance < DOUBLE_COST ? 'disabled' : ''}>🎲 Double or nothing · ${DOUBLE_COST} pts</button>
      <p class="fine">${diceBalance < DOUBLE_COST ? `${esc(nm(F.for))} has ${diceBalance} of ${DOUBLE_COST} points.` : 'Win to skip the forfeit. Lose and the winner’s original choices get double time.'}</p>` : '');
    if (mode !== 'solo' && me !== F.by) return shell(`<div class="center">${head}<div class="big">${F.champion ? '👑' : '😈'}</div><h2>${esc(nm(F.by))} ${F.champion ? 'won the crown' : 'won'}</h2><p class="muted">…and is choosing ${F.champion ? 'the final prize' : 'your forfeit'}.</p>${offer}${dblBtn}${skip}</div>`);
    const offers = mode === 'duo' && me === 'g' ? F.special || ['mix'] : requests();
    const request = (kind, label) => `<button class="chip" data-a="maxdare" data-val="${kind}" data-as="${F.by}">${label}</button>`;
    const options = F.choices.map((card, i) => {
      const level = card.streakLevel;
      const label = level == null ? '' : `<small>${LEVELS[level].emoji} ${LEVELS[level].name}</small>`;
      return `<button class="opt" data-a="choose" data-i="${i}" data-as="${F.by}">${label}${esc(card.t)}</button>`;
    });
    const firstExtra = F.choices.findIndex(card => card.streakLevel != null);
    shell(`<div class="center">${head}<p class="kicker">${F.champion ? '👑 Champion’s Prize · no swaps, no skips' : `You won 🏆${F.dbl ? ' · DOUBLE' : ''} · +3 pts`}</p><h2>${F.champion ? `Pick ${esc(nm(F.for))}’s final prize` : `Pick ${esc(nm(F.for))}’s forfeit`}</h2>
      ${firstExtra === -1 ? options.join('') : `${options.slice(0, firstExtra).join('')}
        <section class="streak-choices" aria-label="Hat-trick bonus choices">
          <p class="kicker">Hat-trick bonus choices</p><p class="fine">Your partner can agree to your choice or ask for one random redraw.</p>
          ${options.slice(firstExtra).join('')}
        </section>`}
      ${!streak && !F.champion && (!F.dbl || offer) ? `<details class="request-picker"><summary>Make a request</summary>
        <div class="seg">${F.dbl ? '' : request('mix','Dare') +
          (offers.includes('photo') ? request('photo','Photo with pose art') : '') +
          (offers.includes('video') ? request('video','Video') : '') +
          (F.bonus ? `<button class="chip" data-a="bonus">${esc(F.bonus.label)} bonus</button>` : '')}</div>${offer}</details>` : ''}
      ${mode === 'solo' ? dblBtn : ''}${skip}</div>`, 'pop');
  }
  const CONTACT = { oral: 'oral', strip: 'undressing', feet: 'feet', kissing: 'kissing', penetration: 'sex', toys: 'toys', restraint: 'restraint', food: 'food', role: 'roleplay', public: 'outside the bedroom', 'supported-pose': 'supported pose' };
  function cardMeta(F, c) {
    const kind = { rule: 'Next-game rule', dare: 'Dare', media: 'Camera prompt', pose: 'Pose', request: F.tie ? 'Tie card' : 'Request' }[c.kind] || 'Dare';
    const who = F.tie || c.both || c.kind === 'request' ? 'Both of you' : nm(F.for);
    const contact = (c.tags || []).map(t => CONTACT[t]).filter(Boolean);
    const touch = c.contact && !contact.length ? c.contact : contact.length ? contact.join(', ') : c.kind === 'media' ? 'camera, no touch needed' : c.kind === 'rule' ? 'light touch' : 'touch';
    const when = c.r ? `next ${c.n > 1 ? c.n + ' games' : 'game'}${c.night ? ', all night' : ''}` : c.when === 'pause' ? 'at the next pause' : c.sec ? `now · ${c.sec}s` : 'now';
    return `<p class="card-meta"><span>${esc(kind)}</span><span>${esc(who)}</span><span>${esc(touch)}</span><span>${esc(when)}</span></p>`;
  }
  function rules() {
    const list = activeRules(), p = S.pending, G = p && GAMES[p.id];
    const live = !!G?.rt, ok = S.ruleOk || { h: false, g: false };
    const newRule = list.find(r => r.pending), deal = esc(ok.id);
    const voters = mode === 'solo' ? ['h', 'g'] : [me];
    shell(`<div class="center"><p class="kicker">${newRule ? esc(LEVELS[newRule.heatLevel].name) + ' house rule' : 'Carried rules'}</p><h2>Rules for ${esc(G ? G.name : 'the next game')}</h2>
      <p class="muted">${live ? 'Live game: do anything physical now, as an intermission. The board starts after you both confirm and never waits on a rule mid-race.' : 'Both of you confirm before the match starts. Either of you can end a rule. Ending one costs nothing.'}</p>
      ${S.notice ? `<p class="notice">${esc(S.notice)}</p>` : ''}
      <ul class="rule-list">${list.map(r => `<li data-rule="${esc(r.id)}"><span>${esc(r.t)}</span><small>${r.pending ? 'optional · this game' : r.night ? 'all night' : ((r.until || r.at + 1) - S.played > 1 ? ((r.until || r.at + 1) - S.played) + ' games' : 'this game')}</small>
        <button class="chip" data-a="ruleOk" data-val="drop" data-deal="${deal}" data-rid="${esc(r.id)}" data-as="${me}">${r.pending ? 'Skip rule' : 'End rule'}</button></li>`).join('')}</ul>
      ${voters.map(k => ok[k] ? `<p class="chip sel">✓ ${esc(nm(k))} confirmed</p>` : `<button class="btn" data-a="ruleOk" data-val="keep" data-deal="${deal}" data-as="${k}">${mode === 'solo' ? esc(nm(k)) + ': keep them' : 'Keep them and start'}</button>`).join('')}
      ${mode !== 'solo' && ok[me] ? `<p class="muted small">Waiting for ${esc(nm(other(me)))}…</p>` : ''}
      ${mode === 'solo' || me === S.chooser ? `<button class="btn link" data-a="ruleOk" data-val="back" data-deal="${deal}" data-as="${S.chooser}">Back to the games</button>` : ''}</div>`);
  }
  function dice() {
    const F = S.forfeit, dd = S.dd, D = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
    const mineRolled = dd[me] != null;
    shell(`<div class="center"><p class="kicker">🎲 Double or nothing</p><h2>${esc(nm(F.for))} vs ${esc(nm(F.by))}</h2>
      ${S.notice ? `<p class="notice">${esc(S.notice)}</p>` : ''}
      <div class="pig"><div><b>${esc(nm('h'))}</b><span class="die sm">${dd.h ? D[dd.h] : '❔'}</span></div><div><b>${esc(nm('g'))}</b><span class="die sm">${dd.g ? D[dd.g] : '❔'}</span></div></div>
      <p class="muted">${esc(nm(F.for))} needs to roll <b>higher</b> to escape. Lose and the time doubles at the same heat.</p>
      ${mineRolled ? '<p class="muted">Waiting for the other roll…</p>' : `<button class="btn" data-a="roll" data-as="${me}">Roll 🎲</button>`}</div>`, 'pop');
  }
  function stakes() {
    const mine = S.stakes[me], deal = esc(S.stakes.id);
    const night = S.stakes.night;
    const later = `<button class="btn link" data-a="stakesLater" data-deal="${deal}">${night ? 'Continue the night' : 'Back to games'}</button>`;
    if (mine) return shell(`<div class="center"><div class="spin"></div><h2>Vote locked 🔒</h2><p class="muted">Stakes only rise if you both say so.</p>${later}</div>`);
    if (night) {
      const to = LEVELS[Math.min(LEVELS.length - 1, night.to)];
      if (night.finale) {
        return shell(`<div class="center">${HM_NIGHT.finale(to.name, to.emoji, LEVELS[S.lvl].name, LEVELS[S.lvl].emoji)}
          <button class="btn" data-a="stake" data-val="up" data-deal="${deal}" data-as="${me}">Play the finale at ${esc(to.name)} ${to.emoji}</button>
          <button class="btn ghost" data-a="stake" data-val="stay" data-deal="${deal}" data-as="${me}">Keep it at ${esc(LEVELS[S.lvl].name)}</button>${later}</div>`);
      }
      const act = night.back === 'next' ? (night.to >= ACT_HEATS()[2] ? 2 : 1) : null;
      return shell(`<div class="center">${HM_NIGHT.vote(act, to.name, to.emoji)}
        <button class="btn" data-a="stake" data-val="up" data-deal="${deal}" data-as="${me}">Play at ${esc(to.name)} ${to.emoji}</button>
        <button class="btn ghost" data-a="stake" data-val="stay" data-deal="${deal}" data-as="${me}">Keep them where they are</button>${later}</div>`);
    }
    const nx = LEVELS[Math.min(LEVELS.length - 1, S.lvl + 1)];
    shell(`<div class="center"><p class="kicker">Secret vote</p><div class="big">🌡️</div><h2>Raise the stakes?</h2>
      <p class="muted">Next game’s forfeits would be <b>${esc(nx.name)} ${nx.emoji}</b>. You unlocked it with ${S.heatPoints} heat points. Both players must agree.</p>
      <button class="btn" data-a="stake" data-val="up" data-deal="${deal}" data-as="${me}">Raise them 🔥</button>
      <button class="btn ghost" data-a="stake" data-val="stay" data-deal="${deal}" data-as="${me}">Keep them here</button>${later}</div>`);
  }
  function final() {
    if (S.night && S.night.on) return nightFinal();
    const h = S.players.h.wins, g = S.players.g.wins;
    const champ = h === g ? 'It’s a tie — everybody wins tonight.' : `${esc(nm(h > g ? 'h' : 'g'))} is tonight’s champion 🏆`;
    shell(`<div class="center"><p class="kicker">${S.cuddled ? 'Winding down' : 'Final score'}</p><div class="big">${S.cuddled ? '💛' : '🏆'}</div>
      <h1>${esc(nm('h'))} ${h} – ${g} ${esc(nm('g'))}</h1><p class="muted">${champ}</p>
      ${S.cuddled ? `<div class="card">${esc(DECK.cuddle)}</div>` : FAMILY() ? `<div class="card"><p class="kicker">Champion</p>${esc(h === g ? 'A tie — everyone wins. Pick the next game together.' : `${nm(h > g ? 'h' : 'g')} takes the bragging rights — and picks the next game.`)}</div>` : `<div class="card"><p class="kicker">Champion’s prize</p>${esc(h === g ? 'You each get to ask for one thing — anything on tonight’s menu.' : `${nm(h > g ? 'g' : 'h')} grants ${nm(h > g ? 'h' : 'g')} one wish for the rest of the night.`)}</div>`}
      <button class="btn ghost" data-a="menu">Back to the games</button><p class="fine">Nothing is stored online.</p></div>`, 'pop');
  }
  function timerHtml(c) {
    if (!c || !c.sec) return '';
    if (!S.timer) return `<button class="btn ghost" data-a="timer" data-deal="${esc(S.forfeit?.deal || '')}">Start ${c.sec}s timer ⏱️</button>`;
    return `<div class="timer" id="timer" data-end="${num(S.timer.end)}" data-sec="${num(S.timer.sec)}"><div class="ring"><span id="tleft">${num(c.sec)}</span></div></div>`;
  }
  let tickT = null, actx = null, chimed = null;
  function tick() {
    clearTimeout(tickT);
    const el = document.getElementById('timer'); if (!el) return;
    const sec = +el.dataset.sec;
    const left = S.paused ? Math.ceil(S.pausedLeft / 1000) : Math.max(0, Math.ceil((+el.dataset.end - (Date.now() + skew)) / 1000));
    document.getElementById('tleft').textContent = left || '⏰';
    el.style.setProperty('--p', Math.min(360, (1 - left / sec) * 360) + 'deg');
    if (left > 0 && !S.paused) tickT = setTimeout(tick, 250);
    else if (!left && S.timer && chimed !== S.timer.end) { chimed = S.timer.end; el.classList.add('over'); chime(); if (S.phase === 'play' && GAMES[S.gameId] && GAMES[S.gameId].onTimeUp) doAct({ a: 'mv', k: 'timeup' }); }
  }
  function chime() {
    if (!sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      [660, 880].forEach((f, i) => { const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + i * 0.18; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.2, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5); o.connect(g).connect(actx.destination); o.start(t); o.stop(t + 0.55); });
    } catch (e) {}
  }

  // ================= NETWORK =================
  function netText() {
    return { waiting: 'Waiting for your partner to open the link…', connected: 'Connected 💞', reconnecting: 'Reconnecting…', nohost: 'Looking for the game… keep the other phone open on Hot Moves.', denied: 'This invite has already been claimed. Ask your partner to start a new room if you changed browsers.' }[net] || 'Connecting…';
  }
  function onStatus(s) {
    net = s;
    const show = (s === 'reconnecting' || s === 'nohost') && S && S.phase !== 'lobby';
    $banner.textContent = 'Reconnecting… keep both screens on';
    $banner.classList.toggle('show', !!show);
    const m = document.getElementById('netmsg'); if (m) m.textContent = netText();
    document.body.classList.toggle('offline', mode === 'duo' && !!S && S.phase !== 'lobby' && s !== 'connected');
    if (s === 'connected' && bus && bus.isHost && S && S.phase === 'lobby') { S.phase = 'setup'; S.v++; commit(); }
  }
  function onHello(d) {
    if (!S.guestTok) { S.guestTok = token(); save('hm-state', S); }
    else if (d.tok !== S.guestTok) return false;
    setTimeout(() => { if (S.phase === 'lobby') { S.phase = 'setup'; S.v++; save('hm-state', S); } pushState(); render(); }, 50);
    return { tok: S.guestTok };
  }
  // Strip markup characters from every string the partner phone sends (defence in depth; CSP already blocks scripts).
  function scrub(v, d) {
    if (d > 8) return null;
    if (typeof v === 'string') return v.replace(/[<>"`]/g, '');
    if (Array.isArray(v)) return v.map(x => scrub(x, d + 1));
    if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v)) o[k] = scrub(v[k], d + 1); return o; }
    return typeof v === 'number' && !Number.isFinite(v) ? 0 : v;
  }
  function cleanState(s) {
    s = scrub(s, 0);
    const PH = ['lobby', 'setup', 'menu', 'rules', 'play', 'result', 'forfeit', 'stakes', 'final', 'dice', 'interlude'];
    if (!PH.includes(s.phase)) s.phase = 'lobby';
    if (s.night && s.night.on) {
      s.night.score = { h: num(s.night.score && s.night.score.h), g: num(s.night.score && s.night.score.g) };
      s.night.idx = Math.max(0, num(s.night.idx) | 0);
      s.night.cap = Math.max(0, Math.min(LEVELS.length - 1, num(s.night.cap) || LEVELS.length - 2));
      if (!Array.isArray(s.night.plan) || !s.night.plan.every(p => p && Object.hasOwn(GAMES, p.id))) { s.night = { on: 0 }; if (s.phase === 'interlude') s.phase = 'menu'; }
    }
    ['v', 'played', 'pausedLeft'].forEach(k => { s[k] = num(s[k]); });
    s.lvl = Math.max(0, Math.min(LEVELS.length - 1, num(s.lvl) | 0));
    if (!Array.isArray(s.rules)) s.rules = [];
    if (s.gameId) s.gameId = resolveId(s.gameId);
    if (s.gameId && !GAMES[s.gameId]) { s.gameId = null; s.g = null; if (s.phase === 'play') s.phase = 'menu'; }
    if (s.timer) s.timer = { end: num(s.timer.end), sec: num(s.timer.sec) };
    if (s.players) ['h', 'g'].forEach(k => { if (s.players[k]) s.players[k].wins = num(s.players[k].wins); });
    if (s.forfeit && s.forfeit.chosen) s.forfeit.chosen.sec = num(s.forfeit.chosen.sec);
    return s;
  }
  function onMessage(t, d) {
    if (t === 'rt' && d) {
      if (d.ev && rt && S?.g?.id === d.gid) { bigToast(String(d.ev)); return; }
      if (rt && S && S.g && d.gid === S.g.id) { try { rt.onPeer(d); } catch (e) {} }
      return;
    }
    if (bus.isHost) { if (t === 'act' && d) act('g', d); return; }
    if (t === 'welcome' && d && d.tok) localStorage.setItem(storeKey('hm-tok-' + joinCode), d.tok);
    if (t === 'state' && d && d.s) { S = cleanState(d.s); skew = (+d.now || Date.now()) - Date.now(); clearTimeout(joinTimer); joinTimer = null; document.body.classList.remove('offline'); render(); }
  }
  async function startDuo(asHost, resume) {
    try { if (typeof Peer === 'undefined') await window.HM_SIGNAL(); }
    catch (_) { flash('Could not connect to the invite service. Try again or play on one phone.'); return; }
    mode = 'duo'; me = asHost ? 'h' : 'g';
    if (asHost) {
      if (!resume) { localStorage.removeItem(storeKey('hm-state')); localStorage.removeItem(storeKey('hm-code')); }
      S = (resume && load('hm-state')) || freshState();
    } else {
      S = { phase: 'lobby', v: 0 };
      joinTimer = setTimeout(() => { joinTimer = 'late'; if (S && S.phase === 'lobby') render(); }, 15000);
    }
    bus = createBus({ onMessage, onStatus, onHello, getHello: () => ({ tok: localStorage.getItem(storeKey('hm-tok-' + joinCode)) || '' }), joinCode: asHost ? null : joinCode });
    render();
  }

  // ================= INPUT =================
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-a],[data-local]'); if (!b || b.disabled) return;
    wake();
    if (actx && actx.state !== 'running') actx.resume().catch(() => {});
    if (b.dataset.local) return local(b.dataset.local, b);
    const a = { a: b.dataset.a };
    ['i'].forEach(k => { if (b.dataset[k] != null) a[k] = +b.dataset[k]; });
    ['val', 'id', 'l', 'p', 'k', 'deal', 'rid', 'cap'].forEach(k => { if (b.dataset[k] != null) a[k] = b.dataset[k]; });
    if (b.dataset.flipback) a.flipback = true;
    if (b.dataset.as && mode === 'solo') a.as = b.dataset.as;
    if (a.a === 'playlist' || a.a === 'bonus') a.as = soloWho();
    if (a.a === 'practice') { a.a='start'; a.k='practice'; a.id='darts'; }
    if (a.a === 'start') a.val = matchFormat;
    if (a.a === 'mv' && S?.gameId && GAMES[S.gameId].readMove) GAMES[S.gameId].readMove(a, $app);
    const peekable = mode === 'solo' && a.a === 'mv' && S && (S.gameId === 'ship' || S.gameId === 'rps');
    const holder = me, v0 = S && S.v;
    doAct(a);
    if (peekable && S.v !== v0 && !S.g.winner) { soloPeek = { v: S.v, me: holder }; lastHolder = holder; render(); }
  });
  let swipe = null;
  document.addEventListener('pointerdown', e => { const f = e.target.closest('[data-swipe]'); if (f) { swipe = { x: e.clientX, y: e.clientY, f }; e.preventDefault(); } });
  document.addEventListener('pointerup', e => {
    if (!swipe) return;
    const { f, x: startX, y: startY } = swipe;
    swipe = null;
    if (!f.isConnected) return;
    const r = f.getBoundingClientRect();
    const dx = (e.clientX - startX) / r.width, dy = (e.clientY - startY) / r.height;
    if (dy >= -0.05) return;
    const round = value => Math.round(value * 1000) / 1000;
    const move = { a: 'mv', k: 'throw', dx: round(dx), dy: round(dy) };
    if (f.dataset.swipe === 'pong') {
      move.x = round((e.clientX - r.left) / r.width);
      move.y = round((e.clientY - r.top) / r.height);
    }
    doAct(move);
  });
  document.addEventListener('pointercancel', () => { swipe = null; });
  document.addEventListener('change', e => { if (e.target.id === 'match-format') matchFormat = e.target.value; });
  document.addEventListener('input', e => { if (e.target.id === 'nm') draft.name = e.target.value; });
  function local(L, b) {
    const adult = document.getElementById('adult');
    if (['host', 'join', 'solo'].includes(L) && adult && !adult.checked) { const lab = adult.closest('label'); lab.classList.add('shake'); setTimeout(() => lab.classList.remove('shake'), 500); return; }
    try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
    switch (L) {
      case 'category': category = b.dataset.v; render(); document.querySelector(`[data-local="category"][data-v="${category}"]`)?.focus(); return;
      case 'theme': {
        const on = document.body.classList.toggle('print-edition');
        localStorage.setItem('hm-style',on ? 'print' : 'marquee'); return render();
      }
      case 'sound': sound = !sound; if (sound) { actx?.resume().catch(() => {}); chime(); } return render();
      case 'quiet': draft.quiet = !draft.quiet; return render();
      case 'clear_saves':
        if (!confirm('Clear saved Hot Moves nights on this device?')) return;
        Object.keys(localStorage).filter(k => k.startsWith(FAMILY() ? 'fam-' : 'hm-')).forEach(k => localStorage.removeItem(k)); return render();
      case 'host': return startDuo(true, false);
      case 'resumeDuo': return startDuo(true, true);
      case 'join': return startDuo(false);
      case 'solo': case 'solo2':
        if (bus) { bus.close(); bus = null; }
        mode = 'solo'; S = freshState(); S.phase = 'setup'; lastHolder = null; localStorage.removeItem(storeKey('hm-solo'));
        if (L === 'solo2') history.replaceState(null, '', location.pathname);
        return render();
      case 'resumeSolo': mode = 'solo'; S = load('hm-solo'); lastHolder = null; return render();
      case 'holder': lastHolder = b.dataset.who; return render();
      case 'peekdone': soloPeek = null; lastHolder = null; return render();
      case 'share': if (navigator.share) navigator.share({ title: 'Hot Moves', text: 'I challenge you 😏', url: bus.inviteUrl }).catch(() => {}); else copy(bus.inviteUrl); return;
      case 'copy': return copy(bus.inviteUrl);
      case 'who': draft.name = b.dataset.n; draft.sex = b.dataset.s; return render();
      case 'sex': draft.sex = b.dataset.s; return render();
      case 'no': { const v = b.dataset.v; draft.nos = draft.nos.includes(v) ? draft.nos.filter(x => x !== v) : draft.nos.concat(v); return render(); }
      case 'ready': {
        const el = document.getElementById('nm'); const name = (el.value || '').trim();
        if (!name) { el.focus(); flash('Add your name first'); return; }
        doAct({ a: 'setup', name, sex: draft.sex, nos: draft.nos, quiet: FAMILY() || draft.quiet, as: me }); draft = freshDraft(); return;
      }
    }
  }
  function copy(t) { if (navigator.clipboard) navigator.clipboard.writeText(t).then(() => flash('Link copied 📋'), () => prompt('Copy this link', t)); else prompt('Copy this link', t); }
  function bigToast(t) { document.querySelectorAll('.bigtoast').forEach(x => x.remove()); const f = document.createElement('div'); f.className = 'bigtoast'; f.textContent = t; document.body.appendChild(f); setTimeout(() => f.remove(), 3200); }
  function flash(t) { const f = document.createElement('div'); f.className = 'toast'; f.textContent = t; document.body.appendChild(f); setTimeout(() => f.remove(), 2200); }
  let lock = null;
  async function wake() { try { if ('wakeLock' in navigator && !lock && document.visibilityState === 'visible') { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } } catch (e) {} }
  document.addEventListener('visibilitychange', () => { document.body.classList.toggle('covered', document.visibilityState !== 'visible'); if (document.visibilityState === 'visible') { wake(); tick(); } });
  window.addEventListener('pagehide', () => document.body.classList.add('covered'));
  window.addEventListener('pageshow', () => document.body.classList.remove('covered'));

  window.__hm = { get S() { return S; }, get me() { return me; }, GAMES, doAct: x => doAct(x), render: () => render(), deal: (k, L) => dealForfeit(k, L), get rt() { return rt; },
    ALIASES, DUPES, resolveId, special: (kind, lv, who) => specialCard({ kind, lv, for: who || 'g' }), toast: (f, k) => toast(f, k), register: (id, G, src) => register(id, G, src || 'test'), migrate: s => migrateSave(s), load: k => load(k),
    nightBuild: c => buildNightPlan(c), nightState: () => clone(S && S.night) }; // test hooks
  setInterval(() => {
    const G = S?.phase === 'play' && GAMES[S.gameId];
    if (G?.tick && S.g && !S.g.winner && !S.paused) G.tick(S.g);
  }, 160);
  render();
})();
