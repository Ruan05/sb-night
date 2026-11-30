// Game Night: the three-act journey mode. Copy and layout builders only — the engine lives in game.js.
// Every string that reaches the DOM is escaped by the caller (game.js) except static markup here.
// Family Game Night (window.HM_FAMILY) uses the same flow with all-ages copy and no stakes.
(function () {
  const FAM = () => !!window.HM_FAMILY;
  const ADULT_ACTS = [
    { title: 'The Warm-Up', emoji: '🕯️', story: 'Easy games, easy smiles. Winner picks the forfeit, loser pays it — no skipping tonight. The night is young.' },
    { title: 'The Turn', emoji: '🔥', story: 'The games sharpen and the forfeits warm up. Everything dared tonight gets paid in full.' },
    { title: 'The Finale', emoji: '🌶️', story: 'Last chances. The finale plays at Wild — and before the last game, the night itself offers to take it all the way to 🔞 XXX. Every win from here shapes who wears the crown.' },
  ];
  const FAMILY_ACTS = [
    { title: 'The Warm-Up', emoji: '🌱', story: 'Easy games, easy laughs. Every win counts toward the crown — the night is young.' },
    { title: 'The Turn', emoji: '🎉', story: 'The games sharpen and the scores tighten. Every point matters now.' },
    { title: 'The Finale', emoji: '🏆', story: 'Last chances. The scoreboard decides who wears the crown — and who picks the next game.' },
  ];
  const ACTS = () => (FAM() ? FAMILY_ACTS : ADULT_ACTS);
  const actHead = i => `<div class="night-act"><b>${ACTS()[i].emoji} Act ${i + 1} · ${ACTS()[i].title}</b><small>${FAM() ? ['Act one', 'Act two', 'Final act'][i] : ['Mild stakes', 'Hot stakes', 'Wild stakes'][i]}</small></div>`;

  window.HM_NIGHT = {
    get acts() { return ACTS(); },
    // Act heat targets: the story sets the pace; both players still consent at every act break.
    heats: [0, 2, 3],
    // Sudden death pool, cycled in order until one clean win.
    sudden: ['tank', 'darts', 'arch', 'rps'],
    counts: { quick: [2, 1, 1], standard: [2, 2, 2], long: [3, 3, 3], marathon: [6, 6, 8] },

    // Night map shown before the night starts. games: { id: { name, emoji } }.
    map(plan, games, shuffles) {
      let last = -1, rows = '';
      for (const item of plan) {
        if (item.act !== last) { rows += actHead(item.act); last = item.act; }
        const G = games[item.id] || {};
        rows += `<span class="night-game">${G.emoji || '🎮'} ${G.name || item.id}${item.sudden ? ' · sudden death' : item.inter ? ' · interlude' : ''}</span>`;
      }
      if (FAM()) return `<p class="kicker">🎉 Family Game Night · ${plan.length} games</p>
        <h1>Three acts, one crown</h1>
        <p class="muted">Just games — every win adds to your score, and the scoreboard decides who wears the crown. The lineup mixes arcade, table and party games so every act feels different.</p>
        <div class="night-map">${rows}</div>
        <div class="seg">
          <button class="btn" data-a="nightGo">Begin Act I ${ACTS()[0].emoji}</button>
          <button class="chip" data-a="nightShuffle" ${shuffles ? 'disabled' : ''}>${shuffles ? 'Lineup locked' : 'Reshuffle the lineup'}</button>
        </div>`;
      return `<p class="kicker">🌙 Game Night · ${plan.length} games</p>
        <h1>Three acts, one crown</h1>
        <p class="muted">No skipped forfeits, no mercy shields, no dice — every loss is paid. The scoreboard decides who wears the crown. The full ladder is in play: the story climbs Mild → Hot → Wild, and the last game is offered at 🔞 XXX. Every rise needs you both.</p>
        <div class="night-map">${rows}</div>
        <div class="seg">
          <button class="btn" data-a="nightGo">Begin Act I ${ACTS()[0].emoji}</button>
          <button class="chip" data-a="nightShuffle" ${shuffles ? 'disabled' : ''}>${shuffles ? 'Lineup locked' : 'Reshuffle the lineup'}</button>
        </div>`;
    },

    // Between games. shown acts: which act block to display; o.sudden marks a tie-break game.
    intro(o) {
      const A = ACTS()[o.act];
      return `${o.sudden
        ? `<p class="kicker">⚔️ Sudden death</p><h1>Level scores</h1><p class="muted">One game, winner takes the crown. A draw deals another.</p>`
        : o.actChanged
          ? `<p class="kicker">Act ${o.act + 1} of 3</p><h1>${A.emoji} ${A.title}</h1><p class="muted">${A.story}</p>`
          : ''}
        <p class="kicker">Up next · game ${o.num} of ${o.total}</p>
        <div class="big">${o.gameEmoji}</div><h2>${o.gameName}</h2>
        <button class="btn" data-a="nightGo">${o.sudden ? 'Fight for the crown' : 'Let’s go'}</button>`;
    },

    // Heat vote copy. act is null for a mid-night vote from pause. (Never shown in family mode.)
    vote(act, toName, toEmoji) {
      if (FAM()) return '';
      const A = act == null ? null : ACTS()[act];
      return `${A
        ? `<p class="kicker">Act ${act + 1} · ${A.title}</p><div class="big">${A.emoji}</div>
          <h2>Turn up the heat?</h2>
          <p class="muted">Act ${act + 1} plays at <b>${toName} ${toEmoji}</b> — the story’s default. Both players must agree; keep them lower and the story continues anyway.</p>`
        : `<p class="kicker">Secret vote</p><div class="big">🌡️</div>
          <h2>Turn up the heat?</h2>
          <p class="muted">Both players must agree to reach <b>${toName} ${toEmoji}</b>.</p>`}`;
    },

    // The automatic finale offer: the night itself proposes its top heat before the last game.
    finale(toName, toEmoji, curName, curEmoji) {
      if (FAM()) return '';
      return `<p class="kicker">The last game 🔞</p><div class="big">👑</div>
        <h2>Take the finale all the way?</h2>
        <p class="muted">One game left. Play it at <b>${toName} ${toEmoji}</b> — both must agree. Keep it at <b>${curName} ${curEmoji}</b> and the crown is decided as it stands.</p>`;
    },

    // Final screen. prizeDone: the Champion’s Prize was already paid; cuddled: night ended early.
    crown(o) {
      const recap = (o.games || []).map(g => `<span>${g}</span>`).join('');
      if (FAM()) return `${o.cuddled ? `<p class="kicker">Winding down</p><div class="big">💛</div>
        <h1>${o.h} – ${o.g}</h1><p class="muted">The night wound down early — no crown tonight. Great games anyway.</p>`
        : `<p class="kicker">Final score</p><div class="big">👑</div>
        <h1>${o.champ} is tonight’s champion</h1>
        <p class="muted">${o.h} – ${o.g} over ${o.loser}${o.hats ? ` · ${o.hats} hat trick${o.hats > 1 ? 's' : ''}` : ''}</p>
        ${o.prizeDone ? `<div class="card"><p class="kicker">Champion’s choice</p>The champion picks the next game — and gets the bragging rights. 👑</div>` : ''}`}
        ${recap ? `<div class="night-recap">${recap}</div>` : ''}
        <div class="seg"><button class="btn" data-a="nightAgain">Play another night</button><button class="chip" data-a="nightFree">Keep playing freely</button></div>
        <p class="fine">Nothing is stored online.</p>`;
      if (o.cuddled) return `<p class="kicker">Winding down</p><div class="big">💛</div>
        <h1>${o.h} – ${o.g}</h1><p class="muted">The night wound down early — no crown tonight. The cuddle wins.</p>
        ${recap ? `<div class="night-recap">${recap}</div>` : ''}
        <div class="seg"><button class="btn" data-a="nightAgain">Deal a fresh night</button><button class="chip" data-a="nightFree">Keep playing freely</button></div>`;
      return `<p class="kicker">Final score</p><div class="big">👑</div>
        <h1>${o.champ} is tonight’s champion</h1>
        <p class="muted">${o.h} – ${o.g} over ${o.loser}${o.hats ? ` · ${o.hats} hat trick${o.hats > 1 ? 's' : ''}` : ''}${o.paid ? ` · ${o.paid} forfeit${o.paid > 1 ? 's' : ''} paid in full` : ''}</p>
        ${o.prizeDone ? `<div class="card"><p class="kicker">Champion’s Prize</p>The crown came with its prize — claimed and paid. Good night. 👑</div>` : ''}
        ${recap ? `<div class="night-recap">${recap}</div>` : ''}
        <div class="seg"><button class="btn" data-a="nightAgain">Play another night</button><button class="chip" data-a="nightFree">Keep playing freely</button></div>
        <p class="fine">Nothing is stored online.</p>`;
    },

    // Small print on the map screen and the pause sheet.
    get rules() { return FAM() ? 'Every game counts — highest score takes the crown.' : 'Every forfeit is completed — softer versions stay one tap away.'; },
  };
})();
