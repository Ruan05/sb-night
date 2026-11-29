// Twist & Touch (`twist`): a Twister-style spin interlude played on each other. Not a duel —
// a co-op breather with no winner, which makes it the between-games palate cleanser: in free
// play it ends on a tie card, and Game Night drops one in right after each heat-rises vote.
// All wording is anatomy-neutral and level-gated, matching the rest of the app's decks.
(function () {
  const H = () => window.HM;
  const PARTS = [
    // 0 · Mild — clothed and sweet
    ['shoulder', 'hand', 'cheek', 'upper arm', 'knee', 'hair', 'upper back', 'chin', 'the back of their hand', 'waist, over the shirt'],
    // 1 · Flirty — warmer
    ['neck', 'waist', 'hip', 'lower back', 'ear', 'collarbone', 'jawline', 'the small of their back', 'thigh, over clothes', 'wrist, then trace up'],
    // 2 · Hot — bold but clothed-adjacent
    ['hip, thumb under the waistband', 'stomach, under the hem', 'inner wrist and hold', 'thigh, halfway up', 'behind, give it a squeeze', 'chest, over the shirt', 'the back of their neck — pull them close', 'behind the knee', 'ribcage, skin to skin', 'hip bone, and stay there'],
    // 3 · Wild — shameless
    ['inner thigh, high', 'chest — under the shirt', 'behind, under the waistband', 'the inside of the thigh, thumb drawing circles', 'hip — and pull them onto your lap', 'stomach — and slide lower slowly', 'the side of their chest, nails lightly', 'lower back — and press them against you', 'the back of their thigh, and hold on', 'wherever their hand was a second ago'],
    // 4 · XXX — explicit, but still anatomy-neutral wording
    ['inner thigh — and let it wander', 'between the legs, over clothes — for now', 'chest, skin to skin, and stay', 'hip — slide it anywhere from there', 'behind — both hands, and squeeze', 'the inside of the thigh, then higher', 'lower stomach — fingertips under the waistband', 'chest — and lean in for a kiss while you hold it', 'the front of the thigh, and trace slowly upward', 'anywhere they guide your hand'],
  ];
  const FLOURISH = [
    'Hold it for 20 seconds.', 'Keep it there for the next spin.', 'While you hold it, look them in the eyes.', 'And lean in for a kiss.', 'And whisper what you want next.', 'Hold it — and pull them a little closer.', 'Keep it there until the timer ends.',
  ];

  window.HM_TWIST = {
    twist: {
      name: 'Twist & Touch', emoji: '🌀', desc: 'Spin and tangle: left or right hand, on a named part of your partner. No winner — just closeness.',
      simul: true, category: 'party',
      init(g) {
        g.round = 0; g.limit = g.format === 'quick' ? 3 : g.format === 'challenge' ? 8 : 5;
        g.cur = null; g.done = false;
      },
      move(g, from, m) {
        if (m.k !== 'spin' || g.done) return false;
        const { rnd, nm } = H();
        const L = Math.min(H().S.lvl, PARTS.length - 1);
        const parts = PARTS[L].concat(L > 0 ? PARTS[L - 1] : []);
        const hand = () => (rnd(2) ? 'RIGHT' : 'LEFT') + ' hand';
        const part = () => parts[rnd(parts.length)];
        g.cur = {
          h: { hand: hand(), part: part() },
          g: { hand: hand(), part: part() },
          extra: FLOURISH[rnd(FLOURISH.length)],
        };
        g.round++;
        if (g.round >= g.limit) { g.done = true; g.winner = 'draw'; }
        return true;
      },
      render(g, mine) {
        const { esc, nm } = H();
        if (!g.cur) return `<div class="center"><div class="big">🌀</div><h2>Twist & Touch</h2>
          <p class="muted">Each spin tells you both where to put a hand on your partner. Stay tangled — every round holds a new pose at tonight’s heat.</p>
          ${mine ? '<button class="btn" data-a="mv" data-k="spin">Spin 🌀</button>' : ''}</div>`;
        const row = (k, o) => `<div class="card twist-card"><b>${esc(nm(k))}</b><span>${o.hand} on <b>${esc(nm(k === 'h' ? 'g' : 'h'))}’s ${esc(o.part)}</b></span></div>`;
        return `<div class="center"><p class="kicker">Spin ${g.round}/${g.limit} · 🌀</p>
          ${row('h', g.cur.h)}${row('g', g.cur.g)}
          <p class="notice">${esc(g.cur.extra)}</p>
          ${g.done ? `<p class="muted">Tangled beautifully 💞 — that’s the whole game.</p>` : (mine ? '<button class="btn" data-a="mv" data-k="spin">Spin again 🌀</button>' : '<p class="muted">Waiting for a spin…</p>')}</div>`;
      },
      mark: () => '🌀',
    },
  };
})();
