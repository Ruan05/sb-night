// Hot Moves v3, part 2: games inspired by the original top-10 lists, all built from scratch:
// Chess, Hot Charades (Heads Up-style), Who Knows Me? (Psych/Paired-style), Cup Pong (GamePigeon-style),
// Draw & Guess (skribbl/Gartic-style, real-time). Two Keys (co-op) is retired but kept in the file.
(function () {
  const H = () => window.HM;
  const G2 = {};

  // ---------------- word & question banks (by level 0-4) ----------------
  const WORDS = [
    ['First kiss', 'Slow dance', 'Holding hands', 'Love letter', 'Candlelit dinner', 'Wedding vows', 'Bubble bath', 'Breakfast in bed', 'Cuddle', 'Wink',
      'Forehead kiss', 'Picnic date', 'Butterfly kiss', 'Hand massage', 'Eye contact', 'Sweetheart', 'Slow hug', 'Whisper in the ear', 'Tucking hair back', 'Blowing a kiss',
      'Eskimo kiss', 'Footsie under the table', 'Slow song', 'Cheek blush', 'Sharing dessert', 'Warm blanket', 'Holding gaze', 'Good-morning stretch', 'Slow wink back', 'Almost-kiss',
      'Snowball fight', 'Falling asleep on a shoulder', 'Surprise gift', 'Dancing in socks', 'Sharing headphones', 'Drawing hearts on a fogged window', 'Movie-night cuddle pile', 'Rainy day indoors', 'Feeding each other dessert', 'Handwritten note under a pillow', 'Piggyback ride', 'Spin hug', 'Cheek-to-cheek selfie', 'Warming cold hands', 'Star-gazing on a blanket', 'One umbrella for two', 'Goodnight forehead kiss', 'Tucking them in', 'Two straws one milkshake', 'Secret handshake'],
    ['Lap dance', 'Skinny dipping', 'Hickey', 'Strip tease', 'Lingerie', 'Kiss on the neck', 'Booty call', 'Make-out session', 'Sexy selfie', 'Spanking',
      'Ear nibble', 'Pillow talk', 'Love bite', 'Bite your lip', 'Come-hither look', 'Sitting on their lap', 'Hair pull', 'Naughty text', 'Slow grind clothed', 'Tickle fight',
      'Neck kiss from behind', 'Sensual massage', 'Bedroom eyes', 'Under-the-table touch', 'Whispered secret', 'Dance in the kitchen', 'Kiss in the rain', 'Trail of kisses', 'Hand on thigh', 'Striptease playlist',
      'Spin the bottle', 'Seven minutes in heaven', 'Truth or dare kiss', 'Stealing a hoodie', 'Mirror kiss', 'Ice cube down the shirt', 'Secret handshake with a kiss at the end', 'Chocolate strawberry feeding', 'Hand bra', 'Counting hickies', 'Naughty text under the table', 'Kissing booth', 'Slow-motion wink', 'Bedroom door click', 'Pinch and run', 'Bra unhook one-handed', 'Love letter left in a pocket', 'Slow dance in the kitchen at 2am', 'Whispered bet', 'Over-the-shoulder look'],
    ['Blindfold', 'Handcuffs', 'Shower sex', 'Massage oil', 'Dirty talk', 'Quickie', 'Mile-high club', 'Walk of shame', 'Body shots', 'Moaning',
      'Against the wall', 'Ice cube trail', 'Strip poker', 'Role play', 'Chocolate body paint', 'Chair lap dance', 'Belt off slowly', 'Zipper pull', 'Bite the shoulder', 'Silent tease',
      'Camera timer', 'Sensual dance', 'Toy shopping', 'Neck bite', 'Ripping shirt', 'Desk bend', 'Clothes on the floor', 'Mirror watching', 'Cold hands, warm body', 'Countdown to touch',
      'Ripping a shirt open', 'Body-paint brush', 'Cold shower together', 'Champagne on a collarbone', 'Handcuff click', 'Key dropped on purpose', 'Chair dance', 'Towel drop', 'Doorframe push kiss', 'Whispered safe word', 'Feather tease', 'Massage from behind', 'Kiss countdown from ten', 'Bra toss', 'Pillow bite', 'Bed jump', 'Sheet reveal', 'Morning-after grin', 'Neck whisper shiver', 'Slow strip playlist'],
    ['Doggy style', 'Cowgirl', 'Sixty-nine', 'Vibrator', 'Edging', 'Morning sex', 'Car sex', 'Role play nurse', 'Kama Sutra', 'Orgasm',
      'Tied to the bed', 'Rough pull', 'Blindfolded tease', 'Strip command', 'Orgasm control', 'Spank bench', 'Bed ropes', 'Screaming their name', 'Pin down', 'Slow torture',
      'Countdown release', 'Toy belt', 'Wall pin', 'Forbidden touch', 'Whispered command', 'On your knees', 'Tease and deny', 'Hands pinned above the head', 'Sensory overload', 'Touch only where told',
      'Hands pinned overhead', 'Over-the-knee position', 'Belt folded slowly', 'Silk blindfold tie', 'Collar on', 'Leash tug', 'Crawl over', 'On-your-knees pose', 'Spank and soothe', 'Rope coils on the bed', 'Biting the pillow', 'Scratching down the back', 'Whispered command obeyed', 'Mirror kneel', 'Worship trail', 'Ice trail down the chest', 'Toy remote handover', 'Edging pause, hands up', 'Begging practice', 'Naughty corner stand'],
    ['Deep throat', 'Reverse cowgirl', 'Multiple orgasms', 'Face sitting', 'Nipple clamps', 'Begging', 'Screaming orgasm', 'Body worship', 'Sex swing', 'Tantric sex',
      'Edging game', 'Oral command', 'Tie and tease', 'Suction toy', 'Cream play', 'Oral finish', 'All-night session', 'Worship ritual', 'Toy duel', 'Pin and growl',
      'Slow ruin', 'Every inch', 'No-hands rule', 'Toes curling', 'Name what you want', 'Ride and hold', 'Slide-in tease', 'Come here, now', 'Grip the sheets', 'Finish together',
      'All-night relay', 'Switch on command', 'Hold the moan', 'Eye-contact finish', 'Hands-free finish', 'Ride to the countdown', 'Sixty-nine standoff', 'Oral warm-up', 'Toy finale', 'Mirror finish', 'Tie-down tease', 'Worship both sides', 'Suction tease', 'Edge and release', 'Body-slide massage', 'Whispered countdown climax', 'Finish on command', 'The last round', 'Nothing but a robe', 'Aftercare blanket'],
  ];
  const QUIZ = [
    [
      ['What’s {S}’s ideal date night?', ['Fancy dinner', 'Movie on the couch', 'Adventure outside', 'Cooking together']],
      ['What does {S} notice first about {O}?', ['Eyes', 'Smile', 'Body', 'Voice']],
      ['{S}’s favourite way to be comforted?', ['Long hug', 'Words', 'Food', 'Space, then a hug']],
      ['Which would {S} rather get?', ['A surprise trip', 'A love letter', 'A massage', 'A gift']],
      ['When does {S} feel most loved?', ['Quality time', 'Touch', 'Compliments', 'Help with things']],
    ],
    [
      ['Where does {S} love being kissed most?', ['Neck', 'Lips', 'Ears', 'Collarbone']],
      ['What outfit of {O}’s drives {S} wild?', ['Something formal', 'Gym clothes', 'Underwear', 'Nothing at all']],
      ['{S}’s favourite time for romance?', ['Morning', 'Afternoon', 'Late night', 'Any time, always']],
      ['What gets {S} in the mood fastest?', ['Kissing', 'Dirty talk', 'Massage', 'A look across the room']],
      ['{S} would rather…', ['Be seduced', 'Do the seducing', 'Be surprised', 'Plan it together']],
    ],
    [
      ['{S}’s favourite position?', ['On top', 'Underneath', 'From behind', 'Side by side']],
      ['How loud is {S} in bed?', ['Silent', 'Soft sounds', 'Pretty loud', 'Neighbours know']],
      ['Which would {S} try first?', ['Blindfold', 'Handcuffs', 'Role play', 'Mirror']],
      ['{S}’s favourite foreplay?', ['Kissing', 'Oral', 'Hands', 'Teasing for ages']],
      ['Best location in the house for {S}?', ['Bed', 'Shower', 'Couch', 'Kitchen counter']],
    ],
    [
      ['{S} prefers it…', ['Slow & sensual', 'Fast & rough', 'Playful', 'Depends on the night']],
      ['How many rounds would {S} want tonight?', ['One perfect one', 'Two', 'Three+', 'Until sunrise']],
      ['{S}’s secret wish?', ['Being dominated', 'Dominating', 'Somewhere risky', 'A toy']],
      ['What does {S} love {O} doing with their mouth?', ['Kissing everywhere', 'Oral', 'Whispering', 'Biting']],
      ['{S}’s favourite toy idea?', ['Vibrator', 'Restraints', 'Blindfold', 'No toys needed']],
    ],
    [
      ['Where would {S} want {O} to finish?', ['Their choice', 'Inside', 'On my body', 'In my mouth']],
      ['What would {S} beg for?', ['More oral', 'Harder', 'Slower', 'Never stop']],
      ['{S}’s wildest yes?', ['Anal play', 'Filming ourselves', 'Light bondage', 'Public risk']],
      ['{S}’s favourite thing to hear in bed?', ['My name', 'Commands', 'Begging', 'How good I feel']],
      ['How does {S} want tonight to end?', ['Exhausted', 'Cuddled', 'Ready for round 2', 'All of the above']],
    ],
  ];

  // ======================= CHESS =======================
  const KN = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
  const DI = [[-1, -1], [-1, 1], [1, -1], [1, 1]], OR = [[-1, 0], [1, 0], [0, -1], [0, 1]], AL = DI.concat(OR);
  const colOf = k => (k === 'h' ? 'w' : 'b');
  const VAL = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 0 };
  function attacked(b, sq, by) {
    const r = sq >> 3, c = sq & 7;
    const at = (rr, cc) => (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 ? b[rr * 8 + cc] : undefined);
    const pd = by === 'w' ? 1 : -1;
    for (const dc of [-1, 1]) { const p = at(r + pd, c + dc); if (p && p.c === by && p.t === 'P') return true; }
    for (const [dr, dc] of KN) { const p = at(r + dr, c + dc); if (p && p.c === by && p.t === 'N') return true; }
    for (const [dr, dc] of AL) { const p = at(r + dr, c + dc); if (p && p.c === by && p.t === 'K') return true; }
    for (const [dr, dc] of AL) {
      for (let k = 1; k < 8; k++) {
        const p = at(r + dr * k, c + dc * k); if (p === undefined) break; if (!p) continue;
        if (p.c === by && (p.t === 'Q' || (p.t === 'R' && (dr === 0 || dc === 0)) || (p.t === 'B' && dr !== 0 && dc !== 0))) return true;
        break;
      }
    }
    return false;
  }
  function pseudo(st, i) {
    const b = st.b, p = b[i], r = i >> 3, c = i & 7, out = [];
    const at = (rr, cc) => (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 ? b[rr * 8 + cc] : undefined);
    const add = (rr, cc) => out.push(rr * 8 + cc);
    if (p.t === 'P') {
      const d = p.c === 'w' ? -1 : 1, start = p.c === 'w' ? 6 : 1;
      if (at(r + d, c) === null) { add(r + d, c); if (r === start && at(r + 2 * d, c) === null) add(r + 2 * d, c); }
      for (const dc of [-1, 1]) { const q = at(r + d, c + dc); if ((q && q.c !== p.c) || (q === null && st.ep === (r + d) * 8 + c + dc)) add(r + d, c + dc); }
    } else if (p.t === 'N' || p.t === 'K') {
      for (const [dr, dc] of p.t === 'N' ? KN : AL) { const q = at(r + dr, c + dc); if (q === null || (q && q.c !== p.c)) add(r + dr, c + dc); }
      if (p.t === 'K') {
        const row = p.c === 'w' ? 7 : 0, foe = p.c === 'w' ? 'b' : 'w';
        if (r === row && c === 4 && !attacked(b, i, foe)) {
          if (st.cast[p.c + 'K'] && !b[row * 8 + 5] && !b[row * 8 + 6] && b[row * 8 + 7] && b[row * 8 + 7].t === 'R' && !attacked(b, row * 8 + 5, foe) && !attacked(b, row * 8 + 6, foe)) add(row, 6);
          if (st.cast[p.c + 'Q'] && !b[row * 8 + 3] && !b[row * 8 + 2] && !b[row * 8 + 1] && b[row * 8] && b[row * 8].t === 'R' && !attacked(b, row * 8 + 3, foe) && !attacked(b, row * 8 + 2, foe)) add(row, 2);
        }
      }
    } else {
      for (const [dr, dc] of p.t === 'B' ? DI : p.t === 'R' ? OR : AL) {
        for (let k = 1; k < 8; k++) { const q = at(r + dr * k, c + dc * k); if (q === undefined) break; if (q === null) { add(r + dr * k, c + dc * k); continue; } if (q.c !== p.c) add(r + dr * k, c + dc * k); break; }
      }
    }
    return out;
  }
  function apply(st, from, to) {
    const b = st.b.map(x => (x ? { ...x } : null)), p = b[from];
    let cap = b[to], ep = -1;
    const cast = { ...st.cast };
    if (p.t === 'P' && to === st.ep && !cap) { const vi = to + (p.c === 'w' ? 8 : -8); cap = b[vi]; b[vi] = null; }
    if (p.t === 'P' && Math.abs(to - from) === 16) ep = (from + to) / 2;
    if (p.t === 'K' && Math.abs(to - from) === 2) { const row = from & ~7; if (to > from) { b[row + 5] = b[row + 7]; b[row + 7] = null; } else { b[row + 3] = b[row]; b[row] = null; } }
    b[to] = p; b[from] = null;
    if (p.t === 'P' && (to >> 3 === 0 || to >> 3 === 7)) b[to] = { c: p.c, t: 'Q' };
    if (p.t === 'K') { cast[p.c + 'K'] = false; cast[p.c + 'Q'] = false; }
    for (const [sq, key] of [[63, 'wK'], [56, 'wQ'], [7, 'bK'], [0, 'bQ']]) if (from === sq || to === sq) cast[key] = false;
    return { b, ep, cast, cap };
  }
  function legal(st, color) {
    const out = [];
    st.b.forEach((p, i) => {
      if (!p || p.c !== color) return;
      for (const to of pseudo(st, i)) {
        const n = apply(st, i, to); const k = n.b.findIndex(x => x && x.c === color && x.t === 'K');
        if (!attacked(n.b, k, color === 'w' ? 'b' : 'w')) out.push([i, to]);
      }
    });
    return out;
  }
  const GLY = { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟' };
  G2.chess = {
    name: 'Speed Chess', emoji: '♟️', desc: window.HM_FAMILY ? '40 moves each, then material decides.' : '40 moves each, then material decides. Lose your queen = pay.',
    init(g) {
      const back = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
      g.b = Array(64).fill(null);
      back.forEach((t, c) => { g.b[c] = { c: 'b', t }; g.b[56 + c] = { c: 'w', t }; g.b[8 + c] = { c: 'b', t: 'P' }; g.b[48 + c] = { c: 'w', t: 'P' }; });
      g.cast = { wK: true, wQ: true, bK: true, bQ: true }; g.ep = -1; g.sel = -1; g.ply = 0; g.last = []; g.event = null; g.check = false;
      g.turn = 'h'; // white starts
    },
    move(g, from, m) {
      const { trig, nm, other } = H(); const col = colOf(from);
      if (m.k === 'sel') { const i = m.i | 0; if (!g.b[i] || g.b[i].c !== col) return false; g.sel = i; return true; }
      if (m.k !== 'to' || g.sel < 0) return false;
      const to = m.i | 0;
      if (!legal(g, col).some(([a, b]) => a === g.sel && b === to)) return false;
      const n = apply(g, g.sel, to);
      g.event = null;
      if (n.cap && n.cap.t === 'Q') g.event = `Queen taken! ${trig('sunk', other(from))}`;
      else if (n.cap && n.cap.t === 'R') g.event = `Rook taken! ${H().moment(other(from), 10)}`;
      g.b = n.b; g.ep = n.ep; g.cast = n.cast; g.last = [g.sel, to]; g.sel = -1; g.ply++;
      const foe = other(from), fc = colOf(foe);
      const king = g.b.findIndex(x => x && x.c === fc && x.t === 'K');
      g.check = attacked(g.b, king, col);
      if (!legal(g, fc).length) { g.winner = g.check ? from : 'draw'; return true; }
      if (g.ply >= 80) {
        const mat = c => g.b.reduce((s, x) => s + (x && x.c === c ? VAL[x.t] : 0), 0);
        const a = mat('w'), b = mat('b'); g.winner = a === b ? 'draw' : a > b ? 'h' : 'g';
        g.event = `Move limit — material ${a}–${b}`; return true;
      }
      g.turn = foe;
      if (g.check) g.event = g.event || `Check on ${nm(foe)}!`;
      return true;
    },
    render(g, mine) {
      const { esc } = H(); const me = H().mode === 'solo' ? g.turn : H().me;
      const flip = H().mode !== 'solo' && H().me === 'g';
      const targets = mine && g.sel >= 0 ? legal(g, colOf(me)).filter(([a]) => a === g.sel).map(([, b]) => b) : [];
      let html = '<div class="chess">';
      for (let k = 0; k < 64; k++) {
        const i = flip ? 63 - k : k, p = g.b[i], r = i >> 3, c = i & 7;
        const cls = ['sq', (r + c) % 2 ? 'dk' : 'lt', g.sel === i ? 'sel' : '', g.last.includes(i) ? 'lst' : '', targets.includes(i) ? 'tgt' : ''].join(' ');
        const own = p && p.c === colOf(me);
        const act = mine ? (targets.includes(i) ? `data-a="mv" data-k="to" data-i="${i}"` : own ? `data-a="mv" data-k="sel" data-i="${i}"` : '') : '';
        html += `<button class="${cls}" ${act || 'disabled'}>${p ? `<span class="pc ${p.c}">${GLY[p.t]}</span>` : ''}</button>`;
      }
      html += '</div>';
      return `${g.event ? `<p class="notice big2">${esc(g.event)}</p>` : ''}${html}<p class="muted small">Move ${Math.floor(g.ply / 2) + 1}/40 · ${H().nm('h')} ⚪ vs ⚫ ${H().nm('g')}</p>`;
    },
    mark: k => (k === 'h' ? '⚪' : '⚫'),
  };

  // ======================= HOT CHARADES (Heads Up-style) =======================
  G2.charades = {
    name: window.HM_FAMILY ? 'Charades' : 'Hot Charades', emoji: '🎭', desc: window.HM_FAMILY ? 'Act out the word, no talking. 45 s each, most guessed wins.' : 'Act out spicy words, no talking. 45 s each, most guessed wins.', formats: true,
    init(g) { g.round = 0; g.actor = g.turn; g.word = null; g.score = { h: 0, g: 0 }; g.used = []; g.end = 0; g.state = 'ready'; },
    nextWord(g) {
      const L = H().S.lvl, list = BANK_WORDS[L].concat(L > 0 ? BANK_WORDS[L - 1] : []);
      const left = list.filter(w => !g.used.includes(w)); const pool = left.length ? left : list;
      g.word = pool[H().rnd(pool.length)]; g.used.push(g.word);
      g.style = CHARADES_STYLES[H().rnd(CHARADES_STYLES.length)];
    },
    move(g, from, m) {
      const S = H().S;
      if (m.k === 'begin' && g.state === 'ready' && from === g.actor) { g.state = 'live'; g.end = Date.now() + 45000; S.timer = { end: g.end, sec: 45 }; this.nextWord(g); return true; }
      if (g.state !== 'live') return false;
      if ((m.k === 'timeup' && Date.now() >= g.end - 500) || Date.now() > g.end + 1500) {
        S.timer = null;
        // one turn each; challenge runs two turns each for a longer, swingier match
        const turns = g.format === 'challenge' ? 4 : 2;
        g.round++;
        if (g.round >= turns) { g.state = 'done'; g.winner = g.score.h === g.score.g ? 'draw' : g.score.h > g.score.g ? 'h' : 'g'; }
        else { g.actor = H().other(g.actor); g.turn = g.actor; g.state = 'ready'; g.word = null; }
        return true;
      }
      if (from !== g.actor) return false;
      if (m.k === 'got') { g.score[g.actor]++; this.nextWord(g); return true; }
      if (m.k === 'skip') { this.nextWord(g); return true; }
      return false;
    },
    onTimeUp: true,
    view(g, k) { if (g.actor !== k) g.word = g.word ? '•••' : null; },
    render(g, mine) {
      const { esc, nm } = H(); const solo = H().mode === 'solo';
      const actor = nm(g.actor), isActor = solo || H().me === g.actor;
      const sc = `<p class="muted small">${esc(nm('h'))} ${g.score.h} · ${g.score.g} ${esc(nm('g'))}</p>`;
      if (g.state === 'ready') return `${sc}<div class="big">🎭</div><p>${esc(actor)} acts, the other guesses out loud. Every word gets its own twist — one-word clues, humming, no hands…</p>${isActor ? `<button class="btn" data-a="mv" data-k="begin">Start 45 s</button>` : `<p class="muted">Waiting for ${esc(actor)} to start…</p>`}`;
      if (isActor) return `${sc}<p class="kicker">${esc(g.style || 'Act it — total silence')}</p><div class="timer" id="timer" data-end="${H().S.timer ? H().S.timer.end : 0}" data-sec="45"><div class="ring"><span id="tleft">45</span></div></div>
        <div class="card huge2">${esc(g.word || '')}</div>${solo ? '<p class="muted small">Hold the phone so only the actor can see it.</p>' : ''}
        <div class="seg"><button class="btn" data-a="mv" data-k="got">Got it ✓</button><button class="btn ghost" data-a="mv" data-k="skip">Skip</button></div>`;
      return `${sc}<p class="kicker">${esc(g.style || 'Act it — total silence')}</p><div class="timer" id="timer" data-end="${H().S.timer ? H().S.timer.end : 0}" data-sec="45"><div class="ring"><span id="tleft">45</span></div></div><div class="big">👀</div><h3>Guess what ${esc(actor)} is acting!</h3><p class="muted">Shout it out — they tap when you get it.</p>`;
    },
    mark: () => '🎭',
  };

  // ======================= WHO KNOWS ME? (Psych/Paired-style) =======================
  G2.quiz = {
    name: 'Who Knows Me?', emoji: window.HM_FAMILY ? '❓' : '💞', desc: window.HM_FAMILY ? 'Answer about yourself in secret; the other player guesses. 6 questions.' : 'Answer about yourself in secret; your partner guesses. 6 questions.', simul: true,
    init(g) { g.n = 0; g.subj = g.turn; g.q = null; g.ans = null; g.guess = null; g.score = { h: 0, g: 0 }; g.used = []; this.newQ(g); },
    newQ(g) {
      const L = H().S.lvl, pool = BANK_QUIZ[L].concat(L > 0 ? BANK_QUIZ[L - 1] : []);
      let i = H().rnd(pool.length), tries = 0; while (g.used.includes(pool[i][0]) && tries++ < 20) i = H().rnd(pool.length);
      g.used.push(pool[i][0]); g.q = pool[i]; g.ans = null; g.guess = null; g.reveal = false;
    },
    move(g, from, m) {
      const { other } = H();
      if (m.k === 'ans' && from === g.subj && g.ans == null) { g.ans = m.i | 0; }
      else if (m.k === 'guess' && from !== g.subj && g.guess == null) { g.guess = m.i | 0; }
      else if (m.k === 'next' && g.reveal) {
        g.n++;
        if (g.n >= 6) { g.winner = g.score.h === g.score.g ? 'draw' : g.score.h > g.score.g ? 'h' : 'g'; return true; }
        g.subj = other(g.subj); g.turn = g.subj; this.newQ(g); return true;
      } else return false;
      if (g.ans != null && g.guess != null && !g.reveal) {
        g.reveal = true;
        if (g.ans === g.guess) { g.score[other(g.subj)] += 2; g.event = 'Nailed it! +2'; } else { g.score[g.subj] += 1; g.event = `Wrong! ${H().moment(other(g.subj), 10)}`; }
      }
      return true;
    },
    view(g, k) { if (!g.reveal) { if (g.subj !== k) g.ans = g.ans == null ? null : -1; else g.guess = g.guess == null ? null : -1; } },
    render(g) {
      const { esc, nm, other } = H(); const solo = H().mode === 'solo';
      const me = solo ? (g.ans == null ? g.subj : other(g.subj)) : H().me;
      const q = g.q[0].replace(/\{S\}/g, () => nm(g.subj)).replace(/\{O\}/g, () => nm(other(g.subj)));
      const sc = `<p class="muted small">Q ${Math.min(6, g.n + 1)}/6 · ${esc(nm('h'))} ${g.score.h} · ${g.score.g} ${esc(nm('g'))}</p>`;
      if (g.reveal) return `${sc}<h3>${esc(q)}</h3><div class="reveal"><div class="flip"><b>${esc(nm(g.subj))} said</b><span>${esc(g.q[1][g.ans])}</span></div><div class="flip"><b>${esc(nm(other(g.subj)))} guessed</b><span>${esc(g.q[1][g.guess])}</span></div></div>
        ${g.event ? `<p class="notice big2">${esc(g.event)}</p>` : ''}${g.winner ? '' : `<button class="btn" data-a="mv" data-k="next">Next question</button>`}`;
      const isSubj = me === g.subj, done = isSubj ? g.ans != null : g.guess != null;
      if (done) return `${sc}<div class="spin"></div><p class="muted">Locked in 🔒 — waiting for ${esc(nm(other(me)))}…</p>`;
      return `${sc}<p class="kicker">${isSubj ? 'Answer honestly — secret' : `Guess ${esc(nm(g.subj))}’s answer`}</p><h3>${esc(q)}</h3>
        ${g.q[1].map((o, i) => `<button class="opt" data-a="mv" data-k="${isSubj ? 'ans' : 'guess'}" data-i="${i}" data-as="${me}">${esc(o)}</button>`).join('')}`;
    },
    mark: () => '💞',
  };

  // ======================= BEER PONG =======================
  // Per-word acting twists for Hot Charades — every word gets its own rule.
  const CHARADES_STYLES = [
    'Act it — total silence', 'One spoken word only', 'Sound effects allowed', 'No hands — face and body only', 'Hum or whistle it', 'Slow motion',
    'Mime with an invisible prop', 'Whisper it — no volume allowed', 'Statue: one frozen pose, no motion', 'Rewind: act it backwards from the end',
  ];
  // Per-word drawing constraints for Draw & Guess — skribbl-style handicaps.
  const DRAW_STYLES = [
    'Freehand', 'One continuous line — don’t lift', 'Non-dominant hand', 'Shapes only — no details', 'Max ten strokes',
    'Tiny canvas: only the top-left quarter', 'Fat marker: thick strokes only', 'Dot-to-dot: dots first, connect last', 'No curves — straight lines only',
  ];
  // Drawable-only bank for Draw & Guess: every entry is a concrete object or scene you can
  // actually sketch — charades keeps the abstract, actable WORDS bank above.
  const DRAWWORDS = [
    ['Heart', 'Kiss', 'Wedding ring', 'Rose', 'Teddy bear', 'Champagne glasses', 'Love letter', 'Ice cream cone', 'Sunset', 'Butterfly',
      'Umbrella for two', 'Balloon', 'Cupid', 'Birthday cake', 'Candle', 'Sleepy cat', 'Shooting star', 'Rainbow', 'Daisy', 'Moon and stars',
      'Holding hands', 'Present with a bow', 'Strawberry', 'Heart-shaped pizza',
      'Fireplace with socks drying', 'Sleeping dog', 'Heart-shaped lock', 'Cupid’s arrow', 'Bouquet of roses', 'Swan pair with heart necks', 'Cup of cocoa', 'Snowman couple', 'Two rings stacked', 'Pizza slice for two', 'Roller skates for two', 'Sun and moon together', 'Beach towel spread for two', 'Hand turkey', 'Origami heart', 'Ferris wheel'],
    ['Lipstick', 'High heels', 'Bra', 'Perfume bottle', 'Mirror selfie', 'Dress on the floor', 'Lips', 'Kiss mark on a neck', 'Garter', 'Cocktail glass',
      'Miniskirt', 'Feather', 'Zipper', 'Bed with a heart on it', 'Necklace', 'Blowing a kiss', 'Phone showing a flirty text', 'Silk glove', 'Bitten lip', 'Wink',
      'Two glasses of wine', 'Slow-dancing stick figures', 'Heart-key locket', 'Rose between teeth',
      'Lipstick heart on a mirror', 'High heel dangling', 'Champagne cork popping', 'Wink emoji', 'Roses by a pillow', 'Candle beside a bed', 'Two chairs pushed close', 'Garter band', 'Ice cream with two spoons', 'Record player and a slow song', 'Miniskirt on a hanger', 'Perfume cloud', 'Kiss-shaped lipstick mark', 'Do-not-disturb sign', 'Keycard in a hand', 'Silk sheet rippling'],
    ['Shower head with steam', 'Handcuffs', 'Candlelit bathtub', 'Dice', 'Chocolate strawberries', 'Ice cube', 'Whipped-cream can', 'Massage-oil bottle', 'Silk sheets', 'Blindfold',
      'Feather boa', 'Champagne in bed', 'Bedroom door left open', 'Bathrobe on the floor', 'Chocolate body paint', 'Necktie on the bedpost', 'Heart on fire', 'Bubble bath', 'Bra on a lamp', 'Salted rim cocktail',
      'Belt hanging on the door', 'Two toothbrushes', 'Room-service tray', 'Smeared lipstick',
      'Bra on a doorknob', 'Belt on the floor', 'Cuffs on a bedpost', 'Steamy mirror with a heart', 'Ice cube on a collarbone', 'Bath with a rubber duck', 'Chocolate fountain', 'Strawberry mid-dip', 'Blindfold on a pillow', 'Candle-wax dots', 'Whipped-cream swirl', 'A very big bed', 'Necktie on the door handle', 'Silk rope coiled', 'Headboard with a heart above it', 'Two phones buzzing at once'],
    ['Whip', 'Silk rope', 'Mask', 'Two stick figures in bed', 'Chain', 'Cherry on top', 'Honey pot', 'Corset', 'Cuffs on a headboard', 'Riding crop',
      'Candle wax drips', 'Paddle', 'Bed ropes', 'Zorro mask and a rose', 'Locked cuffs and one key', 'Stockings on the floor', 'Handcuffed to the bedpost', 'Zipper dress halfway', 'Spank-heart (a handprint shaped like a heart)', 'Velvet curtain bed',
      'Fifty-shades necktie', 'Mirror on the ceiling', 'Bare shoulders', 'Ice cube on a collarbone',
      'Cuffs and one key', 'Mask with a kiss mark', 'Corset laces halfway', 'Flogger silhouette', 'Bed with four scarves at the corners', 'Candle trio', 'Stockings on a chair', 'Paddle and a heart', 'Rose with thorns', 'Chain from a bracelet to the headboard', 'Silk blindfold on a hook', 'Chair with straps', 'Heart-shaped pillow with a bite mark', 'Champagne tower', 'Feather on bare shoulders', 'Silhouette in a blindfold'],
    ['Sex swing', 'The cowgirl (stick figures welcome)', 'Tied to the bedpost', 'Body shot off a belly', 'Riding (two figures)', 'Sixty-nine as stick figures', 'Edging: a clock that never strikes', 'Collar and leash', 'Lipstick note on the mirror', 'Chair with heels draped on it',
      'Bed with motion lines', 'Silk and skin', 'The walk-of-shame outfit', 'Nude silhouette in a doorway', 'Heart-shaped whip mark', 'Two bodies, one blanket', 'Roses on a naked back', 'Suction toy on the nightstand', 'Begging on your knees (stick figures)', 'The finishing pose',
      'Blindfold and a rose trail', 'Handprints on fogged glass',
      'Mirror above a bed', 'Two silhouettes merged', 'Kneeling silhouette', 'Riding silhouette', 'Blindfolded figure', 'Tied-to-the-post figure', 'Rose on a bare back', 'Rope pattern (shibari-lite)', 'Silk sheet over two shapes', 'Lipstick trail down a mirror', 'Chair, heels and nothing else', 'Body-slide pose', 'Champagne tower for two', 'Candle trio beside a bed', 'Stockings on a chair back', 'Do-not-disturb in lipstick', 'Heart on a fogged shower door', 'The morning-after bed'],
  ];
  const LEGACY_CUPS = [[0.5, 0.12], [0.41, 0.2], [0.59, 0.2], [0.32, 0.28], [0.5, 0.28], [0.68, 0.28]];
  const PONG_CUPS = [[0.5, 0.19], [0.33, 0.32], [0.67, 0.32], [0.22, 0.46], [0.78, 0.46]];
  const pongRules = format => format === 'challenge' ? { cups: 5, shots: 8, radius: 0.072 } :
    { cups: 3, shots: format === 'quick' ? 4 : 6, radius: 0.094 };
  const remaining = cups => cups.filter(Boolean).length;
  const trackShots = g => g.attempts || (g.attempts = { h: 0, g: 0 });
  // Drag feedback, visual only: a ghost ball and a dashed arc follow the finger while you aim.
  // Nothing is committed until the global swipe handler fires the throw on release.
  document.addEventListener('pointerdown', event => {
    const field = event.target.closest ? event.target.closest('[data-swipe="pong"]') : null;
    if (!field || event.button !== 0) return;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'pong-arc'); svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('preserveAspectRatio', 'none');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    svg.appendChild(path);
    const ghost = document.createElement('i');
    ghost.className = 'pghost';
    field.append(svg, ghost);
    const place = ev => {
      const r = field.getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width));
      const y = Math.max(0, Math.min(1, (ev.clientY - r.top) / r.height));
      ghost.style.setProperty('--x', x); ghost.style.setProperty('--y', y);
      const apex = Math.max(3, Math.min(y, 92 - (92 - y) * 0.45) - 7);
      path.setAttribute('d', `M50 92 Q ${(50 + x * 100) / 2} ${apex} ${x * 100} ${y * 100}`);
    };
    place(event);
    const move = ev => place(ev);
    const stop = () => {
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', stop);
      document.removeEventListener('pointercancel', stop);
      svg.remove(); ghost.remove();
    };
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', stop);
    document.addEventListener('pointercancel', stop);
  });
  G2.pong = {
    name: window.HM_FAMILY ? 'Cup Pong' : 'Beer Pong', emoji: '🥤', desc: 'Drag from the ball and let go — it lands where you release. Sink their three cups in six throws.', formats: true,
    init(g) {
      const { cups } = pongRules(g.format);
      g.cups = { h: Array(cups).fill(1), g: Array(cups).fill(1) };
      trackShots(g); g.last = null; g.event = null;
    },
    move(g, from, m) {
      if (m.k !== 'throw' || !Number.isFinite(m.x) || !Number.isFinite(m.y)) return false;
      const { other, moment } = H();
      const foe = other(from), cups = g.cups[foe], attempts = trackShots(g);
      const rules = pongRules(g.format), positions = cups.length === 6 ? LEGACY_CUPS : PONG_CUPS;
      const x = Math.max(0, Math.min(1, m.x)), y = Math.max(0, Math.min(1, m.y));
      if (attempts[from] >= rules.shots) return false;
      const hit = positions.findIndex(([cx, cy], i) => cups[i] && (x - cx) ** 2 + (y - cy) ** 2 < rules.radius ** 2);
      g.last = { x, y, hit: hit >= 0, by: from };
      // the view switches racks right after a throw, so each rack keeps its own last-landing mark.
      g.marks = g.marks || {}; g.marks[foe] = { x, y, hit: hit >= 0 };
      attempts[from]++;
      if (hit >= 0) cups[hit] = 0;
      g.event = hit >= 0 ? ('Cup sunk! ' + moment(foe, 10)).trim() : 'Miss';
      const ownLeft = remaining(g.cups[from]), foeLeft = remaining(cups);
      if (attempts[from] === attempts[foe] && (!ownLeft || !foeLeft || attempts[from] === rules.shots)) {
        g.winner = ownLeft === foeLeft ? 'draw' : ownLeft > foeLeft ? from : foe;
      } else {
        g.turn = foe;
      }
      return true;
    },
    render(g, mine) {
      const { esc, nm, other } = H();
      const target = g.last && g.winner ? other(g.last.by) : other(g.turn);
      const positions = g.cups[target].length === 6 ? LEGACY_CUPS : PONG_CUPS;
      const cups = g.cups[target].map((a, i) => a ? `<i class="cup" style="--x:${positions[i][0]};--y:${positions[i][1]}"></i>` : '').join('');
      const mark = g.marks && g.marks[target];
      const markEl = mark ? `<i class="pmark ${mark.hit ? 'hit' : ''}" style="--x:${Math.max(0, Math.min(1, mark.x))};--y:${Math.max(0, Math.min(1, mark.y))}"></i>` : '';
      const ball = g.last && g.last.by === other(target)
        ? `<i class="pball ${g.last.hit ? 'in' : ''}" style="--x:${Math.max(0, Math.min(1, g.last.x))};--y:${Math.max(0, Math.min(1, g.last.y))};--apex:${Math.max(3, Math.min(g.last.y, 92 - (92 - g.last.y) * 0.45) - 7).toFixed(1)}"></i>` : '';
      const { shots } = pongRules(g.format);
      const attempts = g.attempts || { h: 0, g: 0 };
      const score = ['h', 'g'].map(k => `<span>${esc(nm(k))}<b>${g.cups[other(k)].length - remaining(g.cups[other(k)])}/${g.cups[other(k)].length} cups</b><small>${attempts[k]} / ${shots} throws</small></span>`).join('');
      return `<div class="pong-score">${score}</div>
        ${g.event ? `<p class="notice" role="status">${esc(g.event)}</p>` : ''}
        <div class="pongfield" ${mine ? 'data-swipe="pong"' : ''}>${cups}${markEl}${ball}<i class="pstart">${mine ? '⚪' : ''}</i><span class="plab">${esc(nm(target))}’s cups</span></div>
        ${mine ? `<p class="muted small">Press the ball, drag up and let go — the ball lands where you release. Aim inside ${esc(nm(target))}’s cups.</p>` : ''}`;
    },
    mark: () => '🥤',
  };

  // ======================= TWO KEYS (co-op, two phones) =======================
  const SYM = ['💋', '🔥', '🍒', '🌙', '⭐', '🍑', '💎', '🔔'];
  G2.keys = {
    name: 'Two Keys (co-op)', emoji: '🗝️', desc: 'One phone shows symbols, the other a legend. Challenge swaps roles after each lock.', duoOnly: true, simul: true, formats:true,
    init(g) {
      const { rnd } = H();
      const digits = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]; for (let i = 9; i > 0; i--) { const j = rnd(i + 1); [digits[i], digits[j]] = [digits[j], digits[i]]; }
      g.legend = SYM.map((s, i) => [s, digits[i]]);
      g.locks = [0, 1, 2].map(() => [0, 1, 2, 3].map(() => rnd(8)));
      g.lock = 0; g.entry = ''; g.state = 'ready'; g.end = 0; g.wrong = 0; g.see = g.turn; g.type = H().other(g.turn);
    },
    onTimeUp: true,
    move(g, from, m) {
      const S = H().S;
      if (m.k === 'begin' && g.state === 'ready') { g.state = 'live'; g.end = Date.now() + 120000; S.timer = { end: g.end, sec: 120 }; return true; }
      if (g.state !== 'live') return false;
      if (m.k === 'timeup' && Date.now() >= g.end - 500) { g.state = 'fail'; S.timer = null; g.winner = 'draw'; g.coop = 'fail'; g.event = 'Time is up. Try another lock run.'; return true; }
      if (from !== g.type) return false;
      if (m.k === 'digit' && g.entry.length < 4) { g.entry += String((m.i | 0) % 10); }
      else if (m.k === 'clear') g.entry = '';
      else if (m.k === 'enter' && g.entry.length === 4) {
        const want = g.locks[g.lock].map(s => g.legend[s][1]).join('');
        if (g.entry === want) {
          g.lock++; g.entry = ''; g.event = `🔓 Lock ${g.lock} open!`;
          if (g.lock >= 3) { g.state = 'win'; S.timer = null; g.winner = 'draw'; g.coop = 'win'; g.event = 'All 3 locks open — teamwork! 💞'; }
          else if (g.format === 'challenge') {
            [g.type,g.see] = [g.see,g.type];
            const digits = [...g.legend.map(v => v[1]), 8, 9].slice(0,8);
            for (let i=digits.length-1;i>0;i--) { const j=H().rnd(i+1); [digits[i],digits[j]]=[digits[j],digits[i]]; }
            g.legend = SYM.map((symbol,i) => [symbol,digits[i]]);
            g.event += ' Switch roles.';
          }
        } else { g.entry = ''; g.wrong++; g.end -= 8000; if (S.timer) S.timer.end = g.end; g.event = 'Wrong code — minus 8 seconds!'; }
      } else return false;
      return true;
    },
    view(g, k) { if (k === g.type) g.locks = g.locks.map(() => []); else g.legend = []; },
    render(g) {
      const { esc, nm } = H(); const me = H().me;
      const sees = me === g.see;
      const head = `${g.event ? `<p class="notice big2">${esc(g.event)}</p>` : ''}<p class="muted small">Lock ${Math.min(3, g.lock + 1)}/3 · wrong codes cost 8 s</p>`;
      if (g.state === 'ready') return `${head}<div class="big">🗝️</div><p><b>${esc(nm(g.see))}</b> sees the symbols. <b>${esc(nm(g.type))}</b> has the legend & keypad. Talk it through — fast!</p><button class="btn" data-a="mv" data-k="begin">Start the clock</button>`;
      const ring = `<div class="timer" id="timer" data-end="${H().S.timer ? H().S.timer.end : 0}" data-sec="120"><div class="ring"><span id="tleft">120</span></div></div>`;
      if (sees) return `${head}${ring}<div class="symrow">${(g.locks[g.lock] || []).map(s => `<span>${SYM[s]}</span>`).join('')}</div><p class="muted">Describe these to ${esc(nm(g.type))} — in order.</p>`;
      return `${head}${ring}<div class="legend">${g.legend.map(([s, d]) => `<span>${s} = <b>${d}</b></span>`).join('')}</div>
        <div class="entry">${esc(g.entry.padEnd(4, '·'))}</div>
        <div class="keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => `<button class="key" data-a="mv" data-k="digit" data-i="${d}">${d}</button>`).join('')}<button class="key" data-a="mv" data-k="clear">⌫</button><button class="key" data-a="mv" data-k="digit" data-i="0">0</button><button class="key ok" data-a="mv" data-k="enter">✓</button></div>`;
    },
    mark: () => '🗝️',
  };

  // ======================= DRAW & GUESS (skribbl-style, real-time) =======================
  G2.draw = {
    name: 'Draw & Guess', emoji: '🎨', desc: window.HM_FAMILY ? 'Sketch the prompt — objects, scenes, stick figures — while the other player races to guess. 2 rounds each, 60 s.' : 'Sketch concrete spicy doodles — objects, scenes, stick figures — while your partner races to guess. 2 rounds each, 60 s.', rt: true, formats: true,
    init(g) { g.seed = H().rnd(1e9); },
    mount(el, X) {
      const { esc, nm, other, rnd } = H();
      el.innerHTML = `<div class="rthud" id="dhud"></div><div class="word" id="dword"></div><div class="rtbox" id="dbox"></div>
        <div class="guessrow" id="dgr"><input id="dguess" placeholder="Type your guess…" autocomplete="off" autocapitalize="off"><button class="btn" id="dsend">Guess</button></div>
        <div class="seg" id="dtools"><button class="chip" id="dundo">Undo</button><button class="chip" id="dclear">Clear</button><button class="chip" id="dskip">Skip word</button></div>`;
      const hud = el.querySelector('#dhud'), wordEl = el.querySelector('#dword');
      const cv = document.createElement('canvas'); cv.className = 'rtc drawc'; el.querySelector('#dbox').appendChild(cv);
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      // the canvas gets nearly the whole screen: drawing on a phone needs room, and the chrome
      // below it is compact. Old sizing reserved ~330px and left a sliver to draw on.
      const W = Math.min(el.clientWidth || 340, 440), Hh = Math.max(200, Math.min(W * 1.15, window.innerHeight - 240));
      cv.style.width = W + 'px'; cv.style.height = Hh + 'px'; cv.width = W * dpr; cv.height = Hh * dpr;
      const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const R = { round: 0, drawer: X.g.turn, word: null, end: 0, score: { h: 0, g: 0 }, msg: '', used: [] };
      const strokes = []; let cur = null, outBuf = [];
      const L = H().S.lvl;
      const isDrawer = () => X.solo || R.drawer === X.me;
      // finger-friendly: thicker line, quadratic smoothing through midpoints.
      function drawStroke(s) {
        if (!s.length) return;
        if (s.length === 1) { ctx.fillStyle = '#1a0b10'; ctx.beginPath(); ctx.arc(s[0][0] * W, s[0][1] * Hh, 2.4, 0, 7); ctx.fill(); return; }
        ctx.strokeStyle = '#1a0b10'; ctx.lineWidth = 5.5; ctx.beginPath();
        ctx.moveTo(s[0][0] * W, s[0][1] * Hh);
        for (let i = 1; i < s.length - 1; i++) ctx.quadraticCurveTo(s[i][0] * W, s[i][1] * Hh, (s[i][0] + s[i + 1][0]) / 2 * W, (s[i][1] + s[i + 1][1]) / 2 * Hh);
        ctx.lineTo(s[s.length - 1][0] * W, s[s.length - 1][1] * Hh);
        ctx.stroke();
      }
      function paintAll() {
        ctx.fillStyle = '#fff8f2'; ctx.fillRect(0, 0, W, Hh);
        for (const s of strokes) drawStroke(s);
      }
      function hudPaint() {
        const tl = Math.max(0, Math.ceil((R.end - Date.now()) / 1000));
        const roundsTotal = X.g.format === 'challenge' ? 6 : X.g.format === 'quick' ? 2 : 4;
        hud.innerHTML = `<span class="on">🔴 ${esc(nm('h'))} ${R.score.h}</span><span>Round ${Math.min(roundsTotal, R.round + 1)}/${roundsTotal} · ⏱ ${R.end ? tl : '—'}s</span><span class="on">${R.score.g} ${esc(nm('g'))} 🟡</span>`;
        const d = isDrawer();
        wordEl.innerHTML = R.word
          ? `${R.style ? `<p class="kicker">${esc(R.style)}</p>` : ''}${d ? (X.solo ? `<button class="chip" id="dpeek">👀 ${esc(nm(R.drawer))}: hold to see the word</button>` : `Draw: <b>${esc(R.word)}</b>`) : `${esc(nm(R.drawer))} is drawing…`}`
          : esc(R.msg || 'Get ready…');
        el.querySelector('#dgr').style.display = !d || X.solo ? 'flex' : 'none';
        el.querySelector('#dtools').style.display = d ? 'flex' : 'none';
        const pk = el.querySelector('#dpeek');
        if (pk) { const show = () => { pk.textContent = R.word; }, hide = () => { pk.textContent = `👀 ${nm(R.drawer)}: hold to see the word`; }; pk.onpointerdown = show; pk.onpointerup = hide; pk.onpointerleave = hide; }
      }
      function newWord() {
        // the drawable bank, not the charades bank — every word here is something you can sketch
        const list = BANK_DRAWS[L].concat(L > 0 ? BANK_DRAWS[L - 1] : []);
        const left = list.filter(w => !R.used.includes(w)); const pool = left.length ? left : list;
        R.word = pool[rnd(pool.length)]; R.used.push(R.word);
        R.style = DRAW_STYLES[rnd(DRAW_STYLES.length)];
      }
      const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      function broadcast(extra) {
        if (!X.isHost) return;
        const forGuest = { t: 'dg', round: R.round, drawer: R.drawer, end: R.end, score: R.score, msg: R.msg, style: R.style, word: R.drawer === 'g' ? R.word : (R.word ? '?' : null), ...extra };
        X.send(forGuest);
      }
      function startRound() {
        if (!X.isHost) return;
        if (R.round >= (X.g.format === 'challenge' ? 6 : X.g.format === 'quick' ? 2 : 4)) { const w = R.score.h === R.score.g ? 'draw' : R.score.h > R.score.g ? 'h' : 'g'; X.end(w); return; }
        R.drawer = R.round % 2 === 0 ? X.g.turn : other(X.g.turn);
        strokes.length = 0; paintAll(); newWord(); R.end = Date.now() + 60000; R.msg = '';
        broadcast({ clear: 1 }); hudPaint();
      }
      function finishRound(guessed) {
        if (!X.isHost) return;
        const tl = Math.max(0, Math.ceil((R.end - Date.now()) / 1000));
        if (guessed) { const pts = 1 + Math.round(tl / 15); R.score[other(R.drawer)] += pts; R.score[R.drawer] += 1; R.msg = `✅ “${R.word}” guessed! +${pts}`; X.event(`🎨 Got it: ${R.word}!`); }
        else { R.msg = `⏰ It was “${R.word}”`; X.event(`🎨 Time! It was “${R.word}”. ${H().moment(R.drawer, 10)}`); }
        R.word = null; R.end = 0; R.round++;
        broadcast(); hudPaint();
        setTimeout(startRound, 2500);
      }
      function guess(text) {
        if (X.isHost) { if (R.word && norm(text) && norm(text) === norm(R.word)) finishRound(true); else if (R.word) X.event(`❌ “${text}”`); }
        else X.send({ t: 'gs', text });
      }
      const pos = e => { const r = cv.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * 1000) / 1000, Math.round((e.clientY - r.top) / r.height * 1000) / 1000]; };
      cv.addEventListener('pointerdown', e => { if (!isDrawer() || !R.word) return; cv.setPointerCapture(e.pointerId); cur = [pos(e)]; strokes.push(cur); outBuf.push({ n: 1, p: cur[0] }); paintAll(); });
      // coalesced events: fingers report at high rate — take every sample so curves stay smooth
      cv.addEventListener('pointermove', e => {
        if (!cur) return;
        for (const ev of (e.getCoalescedEvents ? e.getCoalescedEvents() : [e])) { const p = pos(ev); cur.push(p); outBuf.push({ p }); }
        paintAll();
      });
      cv.addEventListener('pointerup', () => { cur = null; });
      const flush = setInterval(() => { if (outBuf.length) { X.send({ t: 'st', b: outBuf }); outBuf = []; } }, 60);
      el.querySelector('#dundo').onclick = () => { if (strokes.length) { strokes.pop(); paintAll(); X.send({ t: 'undo' }); } };
      el.querySelector('#dclear').onclick = () => { strokes.length = 0; paintAll(); X.send({ t: 'clr' }); };
      el.querySelector('#dskip').onclick = () => { if (X.isHost) { newWord(); R.end -= 10000; broadcast(); hudPaint(); } else X.send({ t: 'skip' }); };
      const inp = el.querySelector('#dguess');
      const send = () => { const v = inp.value.trim(); if (v) { guess(v); inp.value = ''; } };
      el.querySelector('#dsend').onclick = send; inp.addEventListener('keydown', e => { if (e.key === 'Enter') send(); });
      function onPeer(d) {
        if (d.t === 'st' && Array.isArray(d.b)) { for (const s of d.b) { const p = [+s.p[0] || 0, +s.p[1] || 0]; if (s.n) { cur = [p]; strokes.push(cur); } else if (strokes.length) strokes[strokes.length - 1].push(p); } cur = null; paintAll(); return; }
        if (d.t === 'clr') { strokes.length = 0; paintAll(); return; }
        if (d.t === 'undo') { if (strokes.length) { strokes.pop(); paintAll(); } return; }
        if (X.isHost) {
          if (d.t === 'gs') guess(String(d.text || '').slice(0, 40));
          if (d.t === 'skip' && R.drawer === 'g') { newWord(); R.end -= 10000; broadcast(); hudPaint(); }
          return;
        }
        if (d.t === 'dg') {
          R.round = +d.round | 0; R.drawer = d.drawer === 'g' ? 'g' : 'h'; R.end = +d.end || 0; R.score = { h: +d.score.h | 0, g: +d.score.g | 0 }; R.msg = String(d.msg || ''); R.style = String(d.style || ''); R.word = d.word == null ? null : String(d.word);
          if (d.clear) { strokes.length = 0; paintAll(); }
          hudPaint();
        }
      }
      paintAll(); hudPaint();
      const tick = setInterval(() => { hudPaint(); if (X.isHost && R.word && R.end && Date.now() > R.end) finishRound(false); }, 500);
      const t0 = setTimeout(startRound, 1200);
      return { onPeer, destroy() { clearInterval(flush); clearInterval(tick); clearTimeout(t0); } };
    },
    mark: () => '🎨',
  };

  // Family Game Night: one big all-ages bank per game, chosen at load (family-content.js runs first).
  // Declared after the adult banks so the adult fallbacks are already initialised here.
  const FAMILY_BANKS = !!window.HM_FAMILY;
  const BANK_WORDS = FAMILY_BANKS && Array.isArray(window.HM_FAMILY_WORDS) ? window.HM_FAMILY_WORDS : WORDS;
  const BANK_DRAWS = FAMILY_BANKS && Array.isArray(window.HM_FAMILY_DRAWS) ? window.HM_FAMILY_DRAWS : DRAWWORDS;
  const BANK_QUIZ = FAMILY_BANKS && Array.isArray(window.HM_FAMILY_QUIZ) ? window.HM_FAMILY_QUIZ : QUIZ;

  // Test hook: the variation banks, so probes can prove their size and uniqueness.
  window.__hmVariation = {
    words: BANK_WORDS.map(l => l.slice()), draws: BANK_DRAWS.map(l => l.slice()),
    charadeStyles: CHARADES_STYLES.slice(), drawStyles: DRAW_STYLES.slice(),
  };

  window.HM_GAMES2 = G2;
})();
