// An original shedding-card game and shared-board word race.
(function () {
  const H = () => window.HM;
  const opposite = k => k === 'h' ? 'g' : 'h';
  const caps = ['coral', 'gold', 'mint', 'plum'];
  const kinds = ['1','2','3','4','5','6','7','8','+2'];
  const tone = card => caps[Math.floor(card / kinds.length)];
  const rank = card => kinds[card % kinds.length];
  const count = hand => Array.isArray(hand) ? hand.length : hand;
  function shuffled(seq) {
    for (let i = seq.length - 1; i > 0; i--) {
      const j = H().rnd(i + 1); [seq[i], seq[j]] = [seq[j], seq[i]];
    }
    return seq;
  }
  function draw(g, from, n) {
    for (let i = 0; i < n; i++) {
      if (!g.deck.length && g.discard.length > 1) g.deck = shuffled(g.discard.splice(0,g.discard.length - 1));
      if (!g.deck.length) return;
      g.hands[from].push(g.deck.pop());
    }
  }
  const cards = {
    name: 'Switch Eight', emoji: '🂨', desc: 'Shed your cards by matching color or number. Eights change the color.',
    category: 'table',
    init(g) {
      g.deck = shuffled(Array.from({ length: 36 }, (_, i) => i));
      const start = g.deck.findIndex(c => !['8', '+2'].includes(rank(c)));
      g.discard = g.deck.splice(start, 1);
      g.tone = tone(g.discard[0]); g.hands = { h: [], g: [] }; g.drawn = false; g.turns = 0;
      draw(g, 'h', 5); draw(g, 'g', 5);
    },
    secretTurn: g => g.turn,
    view(g) { delete g.deck; g.hands.h = count(g.hands.h); },
    move(g, from, a) {
      const foe = opposite(from), cards = g.hands[from];
      if (a.k === 'take' && !g.drawn) { draw(g, from, 1); g.drawn = true; return true; }
      if (a.k === 'pass' && g.drawn) { g.turn = foe; g.drawn = false; }
      else if (a.k === 'card' && Number.isInteger(a.i) && cards.includes(a.i)) {
        const card = a.i, value = rank(card);
        if (value !== '8' && tone(card) !== g.tone && value !== rank(g.discard.at(-1))) return false;
        if (value === '8' && !caps.includes(a.val)) return false;
        cards.splice(cards.indexOf(card), 1); g.discard.push(card);
        g.tone = value === '8' ? a.val : tone(card);
        if (value === '+2') { draw(g, foe, 2); H().milestone(g, foe, 'Draw two'); }
        else g.turn = foe;
        if (value === '8') H().milestone(g, foe, 'Wild eight');
        g.drawn = false;
        if (!cards.length) g.winner = from;
      } else return false;
      if (++g.turns >= 100 && !g.winner) g.winner = cards.length === g.hands[foe].length ? 'draw' : cards.length < g.hands[foe].length ? from : foe;
      return true;
    },
    render(g, mine) {
      const me = H().mode === 'solo' ? g.turn : H().me, hand = g.hands[me], top = g.discard.at(-1);
      return `<div class="sport-score"><span>${H().esc(H().nm('h'))} <b>${count(g.hands.h)}</b></span><span>${H().esc(H().nm('g'))} <b>${count(g.hands.g)}</b></span></div>
        <div class="card-table"><span class="switch-card ${g.tone}"><strong>${rank(top)}</strong><small>${g.tone}</small></span></div>
        ${mine && Array.isArray(hand) ? `<div class="card-hand">${hand.map(c => {
          const v = rank(c), match = tone(c) === g.tone || v === rank(top);
          return v === '8' ? `<div class="wild-eight"><b>Wild 8</b><div>${caps.map(color => `<button data-a="mv" data-k="card" data-i="${c}" data-val="${color}" class="${color}">${color}</button>`).join('')}</div></div>`
            : `<button ${match ? 'data-a="mv" data-k="card" data-i="' + c + '"' : 'disabled'} class="switch-card ${tone(c)}"><strong>${v}</strong><small>${tone(c)}</small></button>`;
        }).join('')}</div><button class="btn ghost" data-a="mv" data-k="${g.drawn ? 'pass' : 'take'}">${g.drawn ? 'Pass' : 'Draw a card'}</button>` : ''}`;
    },
    mark: () => '🂨',
  };

  const boards = ['STARLINEC OVE RUSH'.replaceAll(' ',''), 'HEATROSES PIL TONE'.replaceAll(' ',''), 'GLOW AIMS TEND RACY'.replaceAll(' ',''), 'KISSLUSTTEASELIP'];
  const bonusWords = new Set(['ROSE','HEAT','TEASE','RACY','KISS','LOVE','LUST','LIPS','TEAS','SEAL']);
  let tray = [];
  function adjacent(a, b) { return Math.abs(a % 4 - b % 4) <= 1 && Math.abs((a >> 2) - (b >> 2)) <= 1 && a !== b; }
  const words = {
    name: 'Afterword', emoji: '🔠', desc: 'Race the same 4 × 4 board. Trace or tap neighbouring letters and bank words.',
    category: 'party', formats: true, simul: true,
    init(g) {
      g.board = H().S.lvl >= 2 && !g.quiet ? 3 : H().rnd(3); g.score = { h: 0, g: 0 }; g.found = { h: [], g: [] };
      g.lock = { h: false, g: false }; g.duration = g.format === 'quick' ? 30 : 45;
      g.solo = H().mode === 'solo'; g.started = g.solo ? 0 : Date.now(); g.startingPlayer = g.turn;
    },
    secretTurn(g) { return g.solo && g.lock[g.startingPlayer] ? opposite(g.startingPlayer) : g.startingPlayer; },
    view(g) { if (!g.winner) g.found.h = []; },
    move(g, from, a) {
      if (g.lock[from] || (g.solo && from !== this.secretTurn(g))) return false;
      if (a.k === 'ready' && g.solo && !g.started) { g.started = Date.now(); return true; }
      if (!g.started) return false;
      const elapsed = Date.now() - g.started;
      if (a.k === 'bank' || elapsed >= g.duration * 1000) {
        g.lock[from] = true;
        if (g.lock.h && g.lock.g) g.winner = g.score.h === g.score.g ? 'draw' : g.score.h > g.score.g ? 'h' : 'g';
        else if (g.solo) g.started = 0;
        return true;
      }
      if (a.k !== 'letterpath' || !Array.isArray(a.path) || a.path.length < 3 || a.path.length > 12 ||
          !a.path.every((i, n) => Number.isInteger(i) && i >= 0 && i < 16 && (!n || adjacent(a.path[n-1], i))) ||
          new Set(a.path).size !== a.path.length) return false;
      const word = a.path.map(i => boards[g.board][i]).join('');
      if (!window.HM_WORDS[g.board].has(word) || g.found[from].includes(word)) return false;
      g.found[from].push(word); g.score[from] += Math.max(1, (word.length - 2) ** 2);
      if (bonusWords.has(word)) H().milestone(g, opposite(from), 'Hidden word');
      return true;
    },
    render(g, mine) {
      const me = H().mode === 'solo' ? this.secretTurn(g) : H().me;
      const can = mine && !g.lock[me];
      return `<div class="sport-score"><span>${H().esc(H().nm('h'))} <b>${g.score.h}</b></span><span id="word-clock">${g.duration}s</span><span>${H().esc(H().nm('g'))} <b>${g.score.g}</b></span></div>
        <div class="word-board" data-word-board="${g.id}">${[...boards[g.board]].map((letter, i) => `<button class="word-tile" data-tile="${i}" ${can ? '' : 'disabled'}>${letter}</button>`).join('')}</div>
        ${can ? '<p class="word-entry"><b id="word-spelling"></b><button class="chip" data-word-clear>Clear</button><button class="chip hot" data-word-submit>Submit word</button></p><button class="btn ghost" data-a="mv" data-k="bank">Bank score</button>' : ''}
        <p class="fine">${can ? 'Use 3 or more connected letters. Each tile can be used once per word.' : g.winner ? 'Final scores' : 'Score banked. Waiting for your partner.'}</p>
        <p class="found-words">${g.found[me].map(H().esc).join(' · ')}</p>`;
    },
    mark: () => '🔠',
  };

  let tilePointer = null, trayBoard = null;
  function pickTile(el) {
    if (!el || el.disabled) return;
    const board = el.closest('[data-word-board]');
    if (!board) return;
    if (board !== trayBoard) { tray.length = 0; trayBoard = board; }
    const i = +el.dataset.tile;
    if (tray.includes(i) || (tray.length && !adjacent(tray.at(-1), i))) return;
    tray.push(i); el.classList.add('selected');
    document.getElementById('word-spelling').textContent += el.textContent;
  }
  function clear() {
    for (const el of document.querySelectorAll('.word-tile.selected')) el.classList.remove('selected');
    const value = document.getElementById('word-spelling');
    if (value) value.textContent = '';
    tray.length = 0;
  }
  document.addEventListener('click', e => {
    if (e.target.closest('[data-word-clear]')) clear();
    else if (e.target.closest('[data-word-submit]')) {
      if (tray.length < 3) return;
      const old = document.querySelector('[data-word-board]');
      H().action({ a: 'mv', k: 'letterpath', path: tray.slice() });
      clear();
      if (H().mode === 'solo' && old?.isConnected) document.getElementById('word-spelling').textContent = 'Try another word';
    } else if (e.detail === 0) pickTile(e.target.closest('[data-tile]'));
  });
  document.addEventListener('pointerdown', e => {
    if (e.target.closest('[data-tile]')) { tilePointer = e.pointerId; pickTile(e.target.closest('[data-tile]')); }
  });
  document.addEventListener('pointermove', e => {
    if (tilePointer === e.pointerId) pickTile(document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-tile]'));
  });
  for (const type of ['pointercancel','pointerup']) document.addEventListener(type,e => { if (tilePointer === e.pointerId) tilePointer = null; });

  let banked = null;
  words.tick = function (g) {
    const clock = document.getElementById('word-clock');
    if (!clock || H().S.paused || document.visibilityState === 'hidden') return;
    if (!g.started) { H().action({ a:'mv', k:'ready' }); return; }
    const me = H().mode === 'solo' ? this.secretTurn(g) : H().me;
    const ms = Math.max(0,g.duration * 1000 - (Date.now() + H().clockOffset - g.started));
    clock.textContent = Math.ceil(ms / 1000) + 's';
    const key = g.id + me;
    if (!ms && !g.lock[me] && banked !== key) {
      banked = key;
      H().action({ a: 'mv', k: 'bank' });
    }
  };
  window.HM_WORD_CARDS = { cards, words };
})();
