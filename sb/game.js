// Slow Burn: game engine plus renderer. The host (or the only phone, in solo mode) owns the state.
// Every string shown to players passes through esc(), and the card text is static.
(function () {
  const $app = document.getElementById('app');
  const $banner = document.getElementById('banner');
  const TYPES = ['truth', 'dare', 'wyr', 'dice', 'send'];
  const LABEL = { truth: 'Truth', dare: 'Dare', wyr: 'Would you rather', dice: 'Dice', send: 'Send a dare', yes: 'From your Yes list', wild: 'Wild Card', media: 'Camera request' };
  const TOP = LEVELS.length - 1;
  const HEAT_RETRY = 2;
  const heatReady = () => HMCards.heatReady('burn', S);
  function offerHeat(returnTo) {
    S.heat = { h: null, g: null, id: token(), returnTo };
    S.heatOffered = S.heatPoints;
    S.phase = 'heat';
  }
  function applyHeatMigration(s) {
    if (!s.heatResetPending) return;
    s.lvl = 0; s.rules = []; s.setOk = null;
    delete s.heatResetPending;
  }
  const eligibleMatches = level => S.matches.filter(match => DECK.match.slice(0, level + 1).some(deck => deck.some(card => card.t === match)));
  const WILD_EVERY = 4, MAX_RULES = 5;
  const FALLBACK = { truth: { t: 'What do you want {P} to do to you next?' }, dare: { t: 'Kiss {P} however you like.', sec: 30 }, wild: { t: 'Wild Card! Kiss for the whole timer.', sec: 30 } };
  const rnd = n => { const b = new Uint32Array(1); crypto.getRandomValues(b); return b[0] % n; };
  const token = () => { const b = new Uint8Array(12); crypto.getRandomValues(b); return Array.from(b, x => x.toString(16).padStart(2, '0')).join(''); };
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const other = k => (k === 'h' ? 'g' : 'h');
  const clone = o => JSON.parse(JSON.stringify(o));
  const NONIDEMPOTENT = ['soft', 'go', 'done', 'pass', 'mediaVote', 'swap', 'cool', 'cuddle', 'again', 'more', 'choose', 'double', 'skip', 'heatAsk'];

  let S = null, me = 'h', mode = null, bus = null, skew = 0, net = 'offline';
  const mediaKinds = () => ['photo','video'].filter(kind => !S.noStakes && !nos().has('photos') && !nos().has(kind));
  const nightMedia = kind => kind === 'photo' ? 'Photo prompt' : 'Video prompt';
  const TALK = [
    'What small moment from this week would you keep?',
    'Name somewhere you would like to spend an unplanned afternoon together.',
    'What is one thing we do together that always makes you laugh?',
    'What would make the next ordinary Tuesday feel special?',
    'What have you been curious to learn or try lately?',
    'What is a detail you remember from one of our first days together?',
  ].map(t => ({ t }));
  let sound = false;
  document.body.classList.toggle('print-edition', new URLSearchParams(location.search).get('theme') === 'print');
  // v6: food starts excluded on every phone; photos are never a setup exclusion (camera rounds stay optional per card).
  const freshDraft = () => ({ nos: HMCards.defaultOff() });
  const setupTags = () => TAGS.filter(([k]) => !HMCards.hiddenTags().includes(k));
  let lastHolder = null, draft = freshDraft(), joinTimer = null;
  const params = new URLSearchParams(location.search);
  const joinCode = params.get('join');

  // ---------- state ----------
  const newPlayer = () => ({ name: '', ready: false, ceil: TOP, nos: [], sex: null });
  const setsFor = len => len === 2 ? 5 : 6;
  const LENGTHS = [[2, 'Quickie'], [3, 'Full'], [4, 'Custom'], [5, 'Extended']];
  const lengthOptions = () => `<p class="lbl">Rounds per set after warm-up</p><div class="seg">${LENGTHS.map(([n, label]) =>
    `<button class="chip ${S.len === n ? 'sel' : ''}" data-a="len" data-len="${n}">${label} · ${n}</button>`).join('')}</div>`;
  function freshState(len) {
    return {
      v: 1, phase: 'lobby', len: len || 3, sets: setsFor(len), set: 0, lvl: 0, cap: TOP,
      plan: [], round: 0, turn: 'h', players: { h: newPlayer(), g: newPlayer() },
      card: null, score: 0, heatPoints: 0, heatOffered: -HEAT_RETRY, mediaDraws: 0, matches: [], matchedLvls: [], bags: {}, ruleLog: [], setOk: null, schema: HMCards.SCHEMA, paused: false, pausedLeft: 0,
      noStakes: false, timer: null, notice: '', finale: null, cuddled: false, heat: null, splash: '', guestTok: null,
      rules: [], played: 0, lastWild: 0,
    };
  }
  const nos = () => new Set([...(S.players.h.nos || []), ...(S.players.g.nos || [])]);
  const nm = k => (S && S.players[k].name) || (k === 'h' ? 'Player 1' : 'Player 2');
  const fill = (t, active) => t.replace(/\{P\}/g, () => nm(other(active))).replace(/\{M\}/g, () => nm(active));
  const secs = (s, L) => (s && L >= 3 ? Math.max(s, 120) : s || 0);
  const sexOf = k => (S && S.players[k] && S.players[k].sex) || null;
  // The doer's sex, but only when both players picked one and they differ.
  const pairSex = k => { const a = sexOf(k), b = sexOf(other(k)); return a && b && a !== b ? a : null; };
  const mkRule = (x, active) => (x.r ? { t: fill(x.r, active), n: Math.max(1, x.n | 0) } : null);

  // Per-category shuffle bag (../cards-engine.js), saved with the night so a reload continues it.
  function pick(key, list, n) {
    const banned = nos();
    S.bags = S.bags && typeof S.bags === 'object' ? S.bags : {};
    const cards = (list || []).map(x => (x && !x.t && Array.isArray(x.o) ? Object.assign({}, x, { t: x.o.join(' / ') }) : x));
    return HMCards.draw(S.bags, key, cards, n, rnd, c => (key.startsWith('camera:') || !c.tags.includes('photos')) && !c.tags.some(t => banned.has(t)));
  }
  // Metadata the round screen needs: the softer alternative and whether both must confirm first.
  const meta = (card, x, active, both) => {
    card.alt = x && x.alt ? fill(x.alt, active) : null; card.kind = (x && x.kind) || 'dare';
    card.both = !!(both || (x && x.both === true));
    card.ok = card.both ? { h: false, g: false } : null; card.soft = false;
    return card;
  };
  const consented = c => !c || !c.ok || (c.ok.h && c.ok.g);

  // Pick n cards of a kind, mixing in the anatomy-specific layer (keyed by the doer's sex) from Hot up.
  function pickMixed(kind, L, doer, n) {
    const sx = pairSex(doer), G = sx && SEXED[kind] && SEXED[kind][L] && SEXED[kind][L][sx];
    const odds = L >= 4 ? 3 : 2; // XXX: 2 in 3 gendered, Hot/Wild: 1 in 2
    const out = [];
    for (let i = 0; i < n; i++) {
      if (G && G.length && rnd(odds) !== 0) {
        const [x] = pick(kind + L + sx, G, 1);
        if (x) { out.push(Object.assign({ g: 1 }, x)); continue; }
      }
      const added = kind === 'dare' ? EVENING.dares[L] : [];
      const [x] = pick(kind + L, DECK[kind][L].concat(added), 1);
      if (x) out.push(x);
    }
    return out;
  }
  const sendChoice = (x, sender) => {
    const active = x.g ? other(sender) : sender; // gendered send cards are written for the doer
    return { t: fill(x.t, active), sec: secs(x.sec, x.lv), rule: mkRule(x, active), g: x.g ? 1 : 0, alt: x.alt ? fill(x.alt, active) : null, both: x.both === true };
  };

  function dealCard(type, lvlOver, turnOver) {
    const L = lvlOver != null ? lvlOver : S.lvl, t = turnOver || S.turn;
    const card = { type, lvl: L, turn: t, id: token().slice(0, 8) };
    if (type === 'media') {
      const options = mediaKinds();
      if (!options.length) return dealCard('dare', L, t);
      card.kind = options[(S.mediaDraws || 0) % options.length];
      S.mediaDraws = (S.mediaDraws || 0) + 1;
      card.approvals = { h: false, g: false };
    } else if (type === 'truth') {
      const [x = FALLBACK.truth] = pick(S.noStakes ? 'talk' : 'truth' + L, S.noStakes ? TALK : DECK.truth[L].concat(EVENING.truth[L].map(t => ({ t }))), 1);
      card.text = fill(x.t, t); card.sec = 0;
    } else if (type === 'dare') {
      const [x = FALLBACK.dare] = pickMixed('dare', L, t, 1);
      card.text = fill(x.t, t); card.sec = secs(x.sec, L); card.rule = mkRule(x, t); card.g = x.g ? 1 : 0; meta(card, x, t);
    } else if (type === 'wild') {
      const [x = FALLBACK.wild] = pick('wild' + L, DECK.wild[L].concat(EVENING.wilds.slice(0,L+1)), 1);
      card.text = x.t; card.sec = secs(x.sec, L); card.rule = mkRule(x, t); meta(card, x, t, true);
    } else if (type === 'wyr') {
      const [x = { o: ['Kiss now', 'Kiss later'] }] = pick('wyr' + L, DECK.wyr[L].concat([EVENING.choices[L]]).map(o => ({ o: [o[0], o[1]], tags: o[2] || [] })), 1);
      card.opts = x.o; card.picks = { h: null, g: null };
    } else if (type === 'dice') {
      const tsx = pairSex(other(t)), GP = tsx && SEXED.places[L] ? SEXED.places[L][tsx] : null;
      const acts = DECK.dice.act[L].filter(act => !nos().has('oral') || !/suck|lick/i.test(act)), base = DECK.dice.place[L];
      const useG = GP && rnd(L >= 4 ? 3 : 2) !== 0;
      const places = (useG ? GP : base).filter(place => !nos().has('feet') || !/foot|feet|toe/i.test(place));
      const pl = places.length ? places : ['{P}’s shoulder'];
      card.act = acts.length ? acts[rnd(acts.length)] : 'Stroke'; card.place = fill(pl[rnd(pl.length)], t); card.sec = secs(DECK.dice.sec[L], L); card.g = useG ? 1 : 0;
      card.text = `${card.act} ${card.place}`;
    } else if (type === 'send') {
      card.choices = sendChoices(L, t);
      card.chosen = null;
    } else if (type === 'yes') {
      const matches = eligibleMatches(L);
      if (!matches.length) return dealCard('truth', L, t);
      const m = matches[rnd(matches.length)];
      card.text = `“${m}” — you both said yes. Start it right now if you can — or seal the plan with a kiss and pick the day.`;
      card.sec = [60, 60, 90, 120, 150][L];
    } else if (type === 'match') {
      card.items = pick('match' + L, DECK.match[L], 4).map(x => x.t);
      card.votes = { h: {}, g: {} }; card.revealed = false; card.hits = [];
    }
    S.card = card; S.timer = null; S.notice = '';
  }

  function sendChoices(L, sender) {
    const base = pickMixed('send', L, other(sender), 3).map(x => sendChoice(Object.assign({ lv: L }, x), sender));
    const [extra] = pick('send-variety:' + L, EVENING.dares[L], 1);
    if (extra) base.push(sendChoice({ ...extra, lv: L, g: 1 }, sender));
    return base;
  }

  // ---------- house rules ----------
  // A rule badge lasts r.left more rounds. A round ends whenever the next card is dealt.
  function tickRules() {
    S.rules = (S.rules || []).map(r => Object.assign({}, r, { left: r.left - 1 })).filter(r => r.left > 0);
  }
  // Rules carry a stable id derived from the card deal; a replayed or reloaded 'done' can never add it twice.
  function addRule(rule, cid) {
    if (!rule) return;
    const id = 'r' + (cid || token().slice(0, 6));
    S.ruleLog = Array.isArray(S.ruleLog) ? S.ruleLog : [];
    if (S.ruleLog.includes(id)) return;
    S.ruleLog = S.ruleLog.concat(id).slice(-120);
    S.rules = (S.rules || []).concat({ id, t: rule.t, left: rule.n }).slice(-MAX_RULES);
  }

  function startSet(splash) {
    const n = S.set === 0 ? 1 : S.len;
    S.plan = S.noStakes ? Array(n).fill('truth') : shuffle(TYPES).slice(0, n);
    if (!S.noStakes && S.set > 0 && !S.plan.some(x => x === 'dare' || x === 'dice' || x === 'send')) S.plan[n - 1] = 'dare';
    if (S.lvl >= 1 && eligibleMatches(S.lvl).length && rnd(2)) {
      const extra = S.plan.findIndex(type => type === 'truth' || type === 'wyr');
      if (extra >= 0) S.plan[extra] = 'yes';
    }
    if (S.set % 2 === 1 && mediaKinds().length) {
      const idx = S.plan.findIndex(type => type === 'truth' || type === 'wyr');
      S.plan[idx >= 0 ? idx : 0] = 'media';
    }
    S.swapsUsed = 0; S.round = 0; S.card = null; S.heat = null; S.splash = splash || 'new';
    const rule = HMCards.takeHeatRule(S, nos(), rnd);
    if (rule) S.rules = (S.rules || []).filter(r => !r.pending).concat({ ...rule, id: token(), left: Math.min(2, n) }).slice(-MAX_RULES);
    S.setOk = (S.rules || []).length ? { h: false, g: false, id: token() } : null;
    S.phase = 'set';
  }
  function nextRound(rule, cid, earnedHeat = 0) {
    S.swapsUsed = 0;
    if (S.phase === 'round') tickRules();
    addRule(rule, cid);
    applyHeatMigration(S);
    if (!S.noStakes && earnedHeat > 0) {
      S.heatPoints += earnedHeat;
      if (heatReady() && S.heatPoints - S.heatOffered >= HEAT_RETRY) {
        S.card = null; S.timer = null;
        offerHeat('round');
        return;
      }
    }
    advanceRound();
  }
  function advanceRound() {
    // Wild Card: after every 4th played round, an event for both players.
    if (!S.noStakes && S.played > 0 && S.played % WILD_EVERY === 0 && S.lastWild !== S.played) {
      S.lastWild = S.played; dealCard('wild'); S.phase = 'round'; return;
    }
    if (S.round >= S.plan.length) return endSet();
    S.turn = other(S.turn);
    dealCard(S.plan[S.round]); S.round++; S.played++;
    S.phase = 'round';
  }
  function endSet() {
    if (S.set >= S.sets - 1) return finish();
    S.set++;
    startSet(S.lvl === TOP ? 'max' : 'stay');
  }
  function finish() {
    S.phase = 'final'; S.card = null; S.timer = null; S.paused = false;
    if (!S.cuddled) {
      const matches = eligibleMatches(S.lvl);
      S.finale = matches.length ? matches[rnd(matches.length)] : null;
    }
  }

  // ---------- reducer (host / solo only) ----------
  function act(from, a) {
    if (!S) return;
    if (a.sv != null && a.sv !== S.v && NONIDEMPOTENT.includes(a.a)) return; // stale or double tap
    const P = S.players[from], c = S.card;
    const doer = c ? (c.type === 'send' && c.chosen ? other(c.turn) : c.turn) : null;
    switch (a.a) {
      case 'setup':
        if (S.phase !== 'setup' || P.ready) return;
        P.name = String(a.name || '').trim().slice(0, 20) || (from === 'h' ? 'Player 1' : 'Player 2');
        P.sex = a.sex === 'm' || a.sex === 'f' ? a.sex : null;
        P.nos = (Array.isArray(a.nos) ? a.nos : []).filter(x => !HMCards.hiddenTags().includes(x) && TAGS.some(t => t[0] === x));
        P.noStakes = a.quiet === true; P.ready = true;
        if (S.players.h.ready && S.players.g.ready) {
          S.noStakes = S.players.h.noStakes || S.players.g.noStakes;
          S.cap = S.noStakes ? 0 : TOP;
          S.turn = rnd(2) ? 'h' : 'g'; S.set = 0; S.lvl = 0; startSet('new');
        }
        break;
      case 'len':
        if (from !== 'h' || !['lobby', 'setup'].includes(S.phase) || !LENGTHS.some(([n]) => n === a.len)) return;
        S.len = a.len; S.sets = setsFor(S.len); break;
      case 'go':
        if (S.paused) return;
        if (S.phase === 'set') {
          if (S.setOk && (S.rules || []).length && !(S.setOk.h && S.setOk.g)) return;
          S.setOk = null;
          for (const rule of S.rules || []) rule.pending = false;
          if (!S.noStakes && !S.matchedLvls.includes(S.lvl)) { S.matchedLvls.push(S.lvl); dealCard('match'); S.phase = 'match'; }
          else nextRound();
        } else if (S.phase === 'match' && c.revealed) nextRound();
        else if (S.phase === 'round' && c.type === 'wyr' && c.picks.h != null && c.picks.g != null) nextRound(null, null, Number(c.picks.h === c.picks.g));
        else return;
        break;
      case 'vote':
        if (S.phase !== 'match' || c.revealed || !['y', 'm', 'n'].includes(a.val) || !(a.i in c.items)) return;
        c.votes[from][a.i] = a.val;
        if (c.items.every((_, i) => c.votes.h[i] && c.votes.g[i])) {
          c.revealed = true;
          // A match = both said yes. Maybe and no stay private.
          c.hits = c.items.filter((t, i) => c.votes.h[i] === 'y' && c.votes.g[i] === 'y');
          S.score += c.hits.length * 3;
          c.hits.forEach(t => { if (!S.matches.includes(t)) S.matches.push(t); });
          c.votes = { h: {}, g: {} }; // never keep the raw ballots
        }
        break;
      case 'pick':
        if (S.phase !== 'round' || !c || c.type !== 'wyr' || c.picks[from] != null) return;
        c.picks[from] = a.val ? 1 : 0;
        if (c.picks.h != null && c.picks.g != null && c.picks.h === c.picks.g) S.score += 2;
        break;
      case 'choose':
        if (!c || c.type !== 'send' || from !== c.turn || c.chosen || !c.choices[a.i | 0]) return;
        c.chosen = c.choices[a.i | 0]; c.choices = null; meta(c, c.chosen, other(c.turn)); c.alt = c.chosen.alt; break;
      case 'soft':
        if (S.paused || S.phase !== 'round' || !c || a.cid !== c.id || ['wyr', 'match', 'media', 'truth'].includes(c.type) || (c.type === 'send' && !c.chosen)) return;
        c.soft = !c.soft; S.timer = null; if (c.ok) c.ok = { h: false, g: false }; break;
      case 'confirm':
        if (S.paused || S.phase !== 'round' || !c?.ok || a.cid !== c.id || c.ok[from]) return;
        c.ok[from] = true; break;
      case 'setOk':
        if (S.paused || S.phase !== 'set' || !S.setOk || S.setOk[from]) return;
        if (S.rules.some(r => r.pending) && a.cid !== S.setOk.id) return;
        S.setOk[from] = true; break;
      case 'endRule':
        if (!['set', 'round', 'match'].includes(S.phase)) return;
        if (!(S.rules || []).some(r => r.id === a.rid)) return;
        S.rules = S.rules.filter(r => r.id !== a.rid); S.notice = 'Rule ended. No points change.'; break;
      case 'mediaVote': {
        if (S.paused || S.phase !== 'round' || c?.type !== 'media' || c.text || c.approvals[from]) return;
        if (a.val !== 'yes' || !mediaKinds().includes(c.kind)) { nextRound(); break; }
        c.approvals[from] = true;
        if (c.approvals.h && c.approvals.g) {
          const [prompt] = pick('camera:' + c.kind + ':' + c.lvl, window.HM_MEDIA[c.kind][c.lvl], 1);
          if (!prompt) { nextRound(); break; }
          c.text = fill(prompt.t,c.turn);
        }
        break;
      }
      case 'timer': {
        const sec = c && (c.sec || (c.chosen && c.chosen.sec));
        if (!sec || S.timer || S.paused || !consented(c) || (a.cid && a.cid !== c.id)) return;
        S.timer = { end: Date.now() + 1000 * sec, sec }; break;
      }
      case 'done':
        if (S.paused || S.phase !== 'round' || (c.type === 'media' && !c.text) || c.type === 'wyr' || (c.type === 'send' && !c.chosen) || !consented(c) || (a.cid && a.cid !== c.id)) return;
        S.score += c.type === 'truth' ? 1 : c.dbl ? 4 : 2;
        { const r = c.type === 'send' ? c.chosen.rule : c.rule; nextRound(r && c.soft ? { t: HMCards.softer({ kind: 'rule' }), n: r.n } : r, c.id, c.type === 'truth' ? 1 : 2); }
        break;
      case 'double': {
        // Double or nothing: the doer rolls against the partner. Win = skip; lose = next-level card, double time.
        const isDare = c && (c.type === 'dare' || (c.type === 'send' && c.chosen));
        if (S.paused || S.phase !== 'round' || !isDare || c.dbl || from !== doer || S.timer) return;
        const d = 1 + rnd(6), p = 1 + rnd(6);
        const msg = `🎲 ${nm(doer)} ${d} vs ${nm(other(doer))} ${p}`;
        if (d > p) { S.score += 1; nextRound(); S.notice = `${msg} — ${nm(doer)} wins and skips that one! 😅`; break; }
        const L2 = S.lvl;
        dealCard('dare', L2, doer);
        const n = S.card;
        n.dbl = 1; n.roll = [d, p];
        if (n.sec) n.sec *= 2;
        if (n.rule) n.rule.n *= 2;
        S.notice = `${msg} — lost! ${LEVELS[L2].name} card, double time 😈`;
        break;
      }
      case 'skip':
        if (S.phase !== 'round' || !c) return;
        S.paused = false; nextRound(); break;
      case 'pass':
      case 'swap': {
        const round = S.phase === 'round', match = S.phase === 'match' && c && !c.revealed;
        const allowed = a.a === 'swap' ? round || match : round && !S.paused && from === doer && !['wyr','media'].includes(c?.type);
        if (!allowed || !c || !HMCards.swapsLeft(S) || (a.cid && a.cid !== c.id)) return;
        S.swapsUsed = (S.swapsUsed || 0) + 1;
        S.paused = false;
        if (c.type === 'send' && c.chosen && !c.dbl) {
          dealCard('send', c.lvl, c.turn);
        } else {
          dealCard(c.dbl ? 'dare' : c.type, c.lvl, c.dbl ? doer : c.turn);
          if (c.dbl) {
            S.card.dbl = c.dbl; S.card.roll = c.roll;
            if (S.card.sec) S.card.sec *= 2;
            if (S.card.rule) S.card.rule.n *= 2;
          }
        }
        S.notice = 'Card swapped ✨'; break;
      }
      case 'heatAsk':
        if (S.paused || S.phase !== 'set' || !heatReady()) return;
        offerHeat('set');
        break;
      case 'heat': {
        if (S.paused || S.phase !== 'heat' || a.cid !== S.heat.id || S.heat[from] != null) return;
        if (!['up', 'stay'].includes(a.val)) return;
        S.heat[from] = a.val;
        if (S.heat.h && S.heat.g) {
          const up = S.heat.h === 'up' && S.heat.g === 'up' && heatReady();
          if (up) S.lvl++;
          else S.heatOffered = S.heatPoints + HEAT_RETRY;
          const returnTo = S.heat.returnTo;
          S.heat = null;
          if (returnTo === 'set') startSet(up ? 'up' : 'stay');
          else advanceRound();
          S.notice = up ? `${LEVELS[S.lvl].name} heat unlocked together` : `Staying at ${LEVELS[S.lvl].name}`;
        }
        break;
      }
      case 'pause':
        if (S.paused) return;
        S.paused = true;
        if (S.timer) { S.pausedLeft = Math.max(0, S.timer.end - Date.now()); }
        break;
      case 'resume':
        if (!S.paused) return;
        S.paused = false;
        if (S.timer) S.timer.end = Date.now() + S.pausedLeft;
        break;
      case 'cool':
        S.paused = false;
        S.rules = []; // cooling down also clears every house rule
        if (S.lvl === 0) { S.notice = 'House rules cleared 🧊'; break; }
        S.lvl--;
        S.heatOffered = S.heatPoints + HEAT_RETRY;
        if (S.phase === 'heat') {
          const returnTo = S.heat.returnTo;
          S.heat = null;
          if (returnTo === 'set') startSet('cool');
          else advanceRound();
        }
        else if (S.phase === 'set') S.splash = 'cool';
        else if (S.phase === 'match' && c && !c.revealed) dealCard('match');
        else if (S.phase === 'round' && c) nextRound();
        S.notice = 'Cooling down a notch 🧊';
        break;
      case 'cuddle': S.paused = false; S.cuddled = true; S.rules = []; S.finale = S.noStakes ? null : DECK.cuddle; finish(); break;
      case 'more':
        if (S.phase !== 'final') return;
        S.sets++; S.set = S.sets - 1; S.cuddled = false; S.finale = null; startSet('more'); break;
      case 'again': {
        if (S.phase !== 'final') return;
        const keep = S.players, len = S.len, tok = S.guestTok;
        S = freshState(len); S.players = keep; S.guestTok = tok;
        Object.values(S.players).forEach(p => { p.ready = false; });
        S.phase = 'setup'; lastHolder = null; break;
      }
      default: return;
    }
    S.v++;
    commit();
  }

  // What the guest's phone may see: none of the host's private choices.
  function viewForGuest() {
    const s = clone(S);
    s.guestTok = null; s.cap = null;
    s.players.h.ceil = null; s.players.h.nos = []; delete s.players.h.noStakes; delete s.players.g.noStakes; delete s.players.h.media; delete s.players.g.media;
    s.bags = {}; s.ruleLog = [];
    const c = s.card;
    if (c && c.type === 'match' && !c.revealed) c.votes.h = {};
    if (c && c.type === 'wyr' && (c.picks.h == null || c.picks.g == null)) c.picks.h = null;
    if (c && c.type === 'send' && !c.chosen && c.turn === 'h') c.choices = null;
    if (s.heat && !(s.heat.h && s.heat.g)) s.heat.h = null;
    return s;
  }
  function pushState() { if (bus && bus.isHost) bus.send('state', { s: viewForGuest(), now: Date.now() }); }

  function commit() {
    if (mode === 'duo' && bus && bus.isHost) { save('sb-state', S); pushState(); }
    if (mode === 'solo') save('sb-solo', S);
    render();
  }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function load(k) {
    try {
      const s = JSON.parse(localStorage.getItem(k));
      if (s?.players) {
        ['h', 'g'].forEach(k => HMCards.migratePlayer(s.players[k]));   // ceiling → Max, media → on, food as saved
        s.cap = s.noStakes ? 0 : TOP;
        if (!Number.isInteger(s.heatPoints)) {
          s.heatPoints = 0; s.heatOffered = -HEAT_RETRY; s.heatResetPending = true;
        }
        if (s.used && !s.bags) s.bags = {};
        delete s.used;
        s.rules = (Array.isArray(s.rules) ? s.rules : []).map((r, i) => (r && r.id ? r : { ...r, id: 'rl' + i }));
        s.ruleLog = Array.isArray(s.ruleLog) ? s.ruleLog : s.rules.map(r => r.id);
        s.schema = HMCards.SCHEMA;
        if (s.heatResetPending && !['round', 'match'].includes(s.phase)) {
          applyHeatMigration(s);
          s.heat = null;
          if (s.phase === 'heat') {
            s.phase = 'set'; s.paused = false; s.timer = null;
            s.splash = 'stay'; s.round = 0; s.card = null;
            s.plan = Array(s.set === 0 ? 1 : s.len).fill('truth');
          }
        }
      }
      return s;
    } catch (_) { return null; }
  }

  function doAct(a) {
    if (S) a.sv = S.v;
    if (mode === 'solo') return act(a.as || soloWho(), a);
    if (bus.isHost) return act('h', a);
    if (!bus.send('act', a)) flash('Reconnecting — try again in a sec');
  }

  // ---------- solo (pass and play) ----------
  function soloWho() {
    if (!S) return 'h';
    const c = S.card;
    if (S.phase === 'setup') return !S.players.h.ready ? 'h' : 'g';
    if (S.phase === 'match' && c && !c.revealed) return Object.keys(c.votes.h).length < c.items.length ? 'h' : 'g';
    if (S.phase === 'round' && c?.type === 'media' && !c.text) return c.approvals.h ? 'g' : 'h';
    if (S.phase === 'round' && c && c.type === 'wyr') return c.picks.h == null ? 'h' : 'g';
    if (S.phase === 'heat') return S.heat.h == null ? 'h' : 'g';
    if (S.phase === 'round' && c) return c.type === 'send' && c.chosen ? other(c.turn) : c.turn;
    return S.turn;
  }
  function soloSecret() {
    const c = S.card;
    return S.phase === 'setup' || S.phase === 'heat' ||
      (S.phase === 'match' && c && !c.revealed) ||
      (S.phase === 'round' && c && ((c.type === 'wyr' && (c.picks.h == null || c.picks.g == null)) || (c.type === 'send' && !c.chosen) || (c.type === 'media' && !c.text)));
  }

  // ---------- rendering ----------
  const inGame = () => S && ['set', 'match', 'round', 'heat'].includes(S.phase);
  function shell(inner, cls) {
    document.body.dataset.heat = S && !['lobby', 'setup'].includes(S.phase) ? LEVELS[S.lvl].hue : 'mild';
    const meter = inGame() ? `<div class="meter"><b>${S.score} session pts</b></div>` : '';
    const heat = inGame() && !S.noStakes ? HMCards.heatReadout('burn', S.heatPoints ?? 0, S.lvl, LEVELS) : '';
    const foot = inGame() ? `<footer><button class="pausebtn" data-a="pause">🕊️ Pause</button></footer>` : '';
    const active = inGame() && S.phase !== 'set' ? (S.rules || []).filter(r => !r.pending) : [];
    const rules = active.length ? `<div class="rules">${active.map(r => `<span class="badge">📌 ${esc(r.t)} <b>${r.left | 0}</b></span>`).join('')}</div>` : '';
    $app.innerHTML = `<header>${meter}${heat}${rules}</header><main class="${cls || ''}">${inner}</main>${foot}${S && S.paused ? pauseOverlay() : ''}`;
    tick();
  }
  function pauseOverlay() {
    return `<div class="overlay"><div class="sheet">
      <h2>Paused 🕊️</h2><p class="muted">No explanation needed. Pick what feels right.</p>
      <button class="btn" data-a="resume">Resume</button>
      ${['round', 'match'].includes(S.phase) ? (S.rules || []).filter(r => !r.pending).map(r => `<button class="btn ghost end-rule" data-a="endRule" data-rid="${esc(r.id)}">End rule <small>${esc(r.t)}</small></button>`).join('') : ''}
      ${(S.phase === 'round' || (S.phase === 'match' && !S.card?.revealed)) ? `<button class="btn ghost" data-a="swap" data-cid="${esc(S.card?.id)}" ${HMCards.swapsLeft(S) ? '' : 'disabled'}>${HMCards.swapLabel(S,'Swap card')}</button>` : ''}
      ${S.lvl > 0 ? `<button class="btn ghost" data-a="cool">Cool down a level</button>` : ''}
      <button class="btn ghost" data-a="cuddle">${S.noStakes ? 'Wind down' : 'End with a cuddle'}</button></div></div>`;
  }

  function render() {
    document.body.classList.toggle('offline', mode === 'duo' && !!S && S.phase !== 'lobby' && !(bus && bus.open));
    if (!S) return landing();
    if (mode === 'solo') {
      me = soloWho();
      if (!soloSecret()) lastHolder = null;
      else if (lastHolder !== me) return handoff(me);
    }
    ({ lobby, setup, set: setScreen, match, round, heat, final }[S.phase] || (() => shell('<p>…</p>')))();
  }
  function handoff(who) {
    shell(`<div class="center"><div class="big">🙈</div><h2>Hand the phone to ${esc(nm(who))}</h2>
      <p class="muted">This part is secret — no peeking.</p>
      <button class="btn" data-local="holder" data-who="${who}">I’m ${esc(nm(who))} — show me</button></div>`);
  }

  function landing() {
    document.body.dataset.heat = 'mild';
    const resumeDuo = !joinCode && load('sb-state'), resumeSolo = !joinCode && load('sb-solo');
    $app.innerHTML = `<main class="center landing">
      <div class="ember-cover" aria-hidden="true"><div></div><div></div><div></div></div><h1>Slow Burn</h1>
      <p class="tag">Questions, dares and a pace you choose together.</p>
      ${joinCode ? `<p class="invite">You’ve been invited to play 💌</p>` : ''}
      ${joinCode
        ? `<button class="btn" data-local="join">Join the game</button>`
        : `<button class="btn" data-local="host">Start · two phones</button>
           <button class="btn ghost" data-local="solo">Play on one phone</button>
           ${resumeDuo && resumeDuo.phase !== 'lobby' ? `<button class="btn link" data-local="resumeDuo">Resume our two-phone game</button>` : ''}
           ${resumeSolo ? `<button class="btn link" data-local="resumeSolo">Resume our one-phone game</button>` : ''}`}
      <p class="fine">This is a public game page. Saved nights stay in this browser.</p>
      ${joinCode ? '' : `<a class="btn link" href="../">Browse the Hot Moves arcade</a>`}
      ${!joinCode && (resumeDuo || resumeSolo) ? '<button class="btn link" data-local="clear_saves">Clear saved Slow Burn nights</button>' : ''}
    </main>`;
  }

  function lobby() {
    if (!bus || !bus.isHost) {
      return shell(`<div class="center"><div class="spin"></div><h2>Joining…</h2><p class="muted" id="netmsg">${netText()}</p>
        <div id="fallback" class="${joinTimer === 'late' ? '' : 'hide'}"><p class="muted">Taking a while? Some Wi-Fi networks block phone-to-phone play.</p>
        <button class="btn ghost" data-local="solo2">Play on one phone instead</button></div></div>`);
    }
    shell(`<div class="center">
      <h2>Invite your partner</h2>
      <p class="muted">Send them this link. Keep this screen open — you’ll both jump to setup when they join.</p>
      <button class="btn" data-local="share">Share link 💌</button>
      <button class="btn ghost" data-local="copy">Copy link</button>
      <p class="muted" id="netmsg">${netText()}</p>
      ${lengthOptions()}
    </div>`);
  }

  function setup() {
    const P = S.players[me];
    if (P.ready) return shell(`<div class="center"><div class="big">✅</div><h2>You’re ready</h2><p class="muted">Waiting for ${esc(S.players[other(me)].name || 'your partner')} to finish their private setup…</p></div>`);
    shell(`<div class="form">
      <h2>Your private setup</h2><p class="muted">Only you see this. Your partner never learns what you picked.</p>
      <p class="lbl">Who are you?</p>
      <div class="seg"><button class="chip ${draft.name === 'Ruan' && draft.sex === 'm' ? 'sel' : ''}" data-local="who" data-n="Ruan" data-s="m">♂ Ruan</button><button class="chip ${draft.name === 'Anna' && draft.sex === 'f' ? 'sel' : ''}" data-local="who" data-n="Anna" data-s="f">♀ Anna</button></div>
      <label class="lbl" for="nm">Your name</label><input id="nm" maxlength="20" autocomplete="off" autocapitalize="words" value="${esc(draft.name || '')}" placeholder="Your name">
      <p class="fine">Pick he/she on both phones to unlock the explicit him-and-her cards from Hot up.</p>
      <p class="lbl">Off the table tonight <span class="muted">(tap to exclude)</span></p>
      <div class="tags">${setupTags().map(([k, label]) => `<button class="chip ${draft.nos.includes(k) ? 'no' : ''}" data-local="no" data-v="${k}">${draft.nos.includes(k) ? '🚫 ' : ''}${esc(label)}</button>`).join('')}</div>
      <p class="lbl">Play style</p>
      <button class="chip ${draft.quiet ? 'sel' : ''}" data-local="quiet" aria-pressed="${!!draft.quiet}">Conversation only</button>
      <p class="fine">If either player chooses this, the night uses questions without dares or media.</p>
      <p class="fine">Start at Mild and earn heat points as you play. Each round has three shared swaps. Photo and video requests rotate through eligible sets. You both choose whether to reveal them.</p>
      ${mode === 'solo' && me === 'h' ? lengthOptions() : ''}
      <button class="btn" data-local="ready">I’m ready</button>
      <p class="fine">Heat only goes up when you <b>both</b> secretly vote for it. You can pause, swap any card or cool down at any time.</p>
    </div>`);
  }

  function setScreen() {
    const L = S.lvl;
    const msg = {
      new: ['Warm up. Eyes, hands, words.', 'Getting closer. A little teasing.', 'Clothes are optional from here.', 'No holding back.', 'Fully explicit. Only your hard nos still apply.'][L],
      up: 'You both wanted hotter. 😏', stay: 'Staying right here a little longer.', max: 'This is tonight’s top heat — make it count.', more: 'One more round at this heat.', cool: 'Cooling it down a notch. 🧊',
    }[S.splash];
    shell(`<div class="center stagecard"><p class="kicker">Set ${S.set+1} of ${S.sets}</p>
      <div class="big pulse">${S.noStakes ? '✧' : LEVELS[L].emoji}</div><h1>${S.noStakes ? 'Conversation' : LEVELS[L].name}</h1><p class="muted">${S.noStakes ? 'Take turns answering. Skip any question.' : esc(msg)}</p>
      ${S.notice ? `<p class="notice">${esc(S.notice)}</p>` : ''}
      ${rulesGate()}
      ${heatReady() ? `<button class="chip" data-a="heatAsk">Vote for ${esc(LEVELS[L + 1].name)} heat</button>` : ''}
      <button class="btn" data-a="go" ${S.setOk && (S.rules || []).length && !(S.setOk.h && S.setOk.g) ? 'disabled' : ''}>Let’s go</button></div>`, 'pop');
  }
  // Carried house rules: both confirm before the next set starts; either can end any rule at no cost.
  function rulesGate() {
    if (!S.setOk || !(S.rules || []).length) return '';
    const voters = mode === 'solo' ? ['h', 'g'] : [me];
    const newRule = S.rules.find(r => r.pending);
    return `<div class="rules-gate"><p class="lbl">${newRule ? esc(LEVELS[newRule.heatLevel].name) + ' house rule' : 'Carried house rules'}</p><ul class="rule-list">${S.rules.map(r => `<li data-rule="${esc(r.id)}"><span>${esc(r.t)}</span><small>${r.pending ? 'optional · ' : ''}${r.left | 0} round${r.left === 1 ? '' : 's'}</small>
      <button class="chip" data-a="endRule" data-rid="${esc(r.id)}">${r.pending ? 'Skip rule' : 'End rule'}</button></li>`).join('')}</ul>
      ${voters.map(k => S.setOk[k] ? `<span class="chip sel">✓ ${esc(nm(k))} is in</span>` : `<button class="btn ghost" data-a="setOk" data-cid="${esc(S.setOk.id)}" data-as="${k}">${mode === 'solo' ? esc(nm(k)) + ': keep them' : 'Keep them'}</button>`).join('')}</div>`;
  }

  function match() {
    const c = S.card;
    if (c.revealed) {
      return shell(`<div class="center"><p class="kicker">Match-up results</p>
        ${c.hits.length ? `<div class="big">💞</div><h2>It’s a match!</h2><ul class="hits">${c.hits.map(t => `<li>${esc(t)}</li>`).join('')}</ul><p class="muted">Added to your Yes list — it may come back later. 😉</p>`
          : `<div class="big">✨</div><h2>Nothing lined up this time</h2><p class="muted">That’s what the next one is for.</p>`}
        <button class="btn" data-a="go">Continue</button></div>`, 'pop');
    }
    const mine = c.votes[me];
    if (c.items.every((_, i) => mine[i])) return shell(`<div class="center"><div class="spin"></div><h2>Votes locked 🔒</h2><p class="muted">Waiting for ${esc(nm(other(me)))}… Only mutual yeses get revealed.</p></div>`);
    shell(`<div class="form"><p class="kicker">${LEVELS[c.lvl].emoji} Match-up · secret vote</p>
      <h2>Would you be into…</h2><p class="muted">Only ideas you <b>both</b> say yes to get revealed. Maybes and no’s stay private.</p>
      ${c.items.map((t, i) => `<div class="vote"><p>${esc(t)}</p><div class="yn">
        ${[['y', 'Yes 😍'], ['m', 'Maybe'], ['n', 'No']].map(([v, l]) => `<button class="chip ${mine[i] === v ? 'sel' : ''}" data-a="vote" data-i="${i}" data-val="${v}">${l}</button>`).join('')}
      </div></div>`).join('')}</div>`);
  }

  function heat() {
    const mine = S.heat[me];
    if (mine) return shell(`<div class="center"><div class="spin"></div><h2>Vote locked 🔒</h2><p class="muted">Heat only rises if you both say so. Nobody sees who voted what.</p></div>`);
    shell(`<div class="center"><p class="kicker">Secret vote</p><div class="big">🌡️</div><h2>Turn up the heat?</h2>
      <p class="muted">You earned enough heat points for <b>${LEVELS[S.lvl + 1].name} ${LEVELS[S.lvl + 1].emoji}</b>. Both players must agree.</p>
      <button class="btn" data-a="heat" data-val="up" data-cid="${esc(S.heat.id)}">Go one level up 🔥</button>
      <button class="btn ghost" data-a="heat" data-val="stay" data-cid="${esc(S.heat.id)}">Stay here a bit 🕯️</button></div>`);
  }

  function timerHtml(c) {
    const sec = c.sec || (c.chosen && c.chosen.sec);
    if (!sec) return '';
    if (!S.timer) return `<button class="btn ghost" data-a="timer">Start ${sec}s timer ⏱️</button>`;
    const end = S.paused ? Date.now() + skew + S.pausedLeft : S.timer.end;
    return `<div class="timer" id="timer" data-end="${end}" data-sec="${S.timer.sec}"><div class="ring"><span id="tleft">${sec}</span></div></div>`;
  }

  function round() {
    const c = S.card, t = c.turn;
    const doer = c.type === 'send' && c.chosen ? other(t) : t;
    const head = `<p class="kicker">${LEVELS[c.lvl].emoji} ${LABEL[c.type]}${c.type === 'wild' ? ' 🃏' : ` · ${S.round} of ${S.plan.length}`}${c.dbl ? ' · double time' : ''}</p>${S.notice ? `<p class="notice">${esc(S.notice)}</p>` : ''}`;
    const mine = mode === 'solo' || me === doer;
    const skip = '<button class="btn link" data-a="skip">Skip round</button>';
    if (c.type === 'media') {
      const vote = c.approvals[me];
      return shell(`<div class="center">${head}<h2>${nightMedia(c.kind)}</h2>
        ${c.text ? `<div class="card">${esc(c.text)}</div><p class="fine">Use your own camera if you both agree on what to make and whether to keep it.</p>
          <button class="btn" data-a="done">Done</button>`
          : vote ? '<p class="muted">Waiting for the other player to approve.</p>'
            : '<p class="muted">Both players approve before the idea is shown.</p><button class="btn" data-a="mediaVote" data-val="yes">Reveal together</button>'}
        ${skip}</div>`, 'pop');
    }
    const passBtn = mine ? `<button class="btn link" data-a="pass" data-cid="${esc(c.id)}" data-as="${doer}" ${HMCards.swapsLeft(S) ? '' : 'disabled'}>${HMCards.swapLabel(S,'Swap card')}</button>` : '';
    const canDouble = (c.type === 'dare' || (c.type === 'send' && c.chosen)) && !c.dbl && !S.timer;
    const dblBtn = canDouble && mine ? `<button class="btn ghost dbl" data-a="double" data-as="${doer}">🎲 Double or nothing</button><p class="fine dblhint">Roll against ${esc(nm(other(doer)))}: win and skip it, lose and draw a card at this heat for double time.</p>` : '';
    const rule = c.type === 'send' ? c.chosen && c.chosen.rule : c.rule;
    const ruleHtml = rule ? `<p class="rulenote">📌 House rule for ${rule.n | 0} round${rule.n > 1 ? 's' : ''}: ${esc(rule.t)}</p>` : '';
    if (c.type === 'wyr') {
      if (c.picks.h != null && c.picks.g != null) {
        const same = c.picks.h === c.picks.g;
        return shell(`<div class="center">${head}<h2>${same ? 'Same choice! +2 🔥' : 'Opposites attract 😏'}</h2>
          <div class="reveal"><div class="flip"><b>${esc(nm('h'))}</b><span>${esc(c.opts[c.picks.h])}</span></div><div class="flip"><b>${esc(nm('g'))}</b><span>${esc(c.opts[c.picks.g])}</span></div></div>
          <p class="muted">${same ? 'Great minds… now prove it.' : 'Make your case — the most convincing argument wins a kiss.'}</p><button class="btn" data-a="go">Next</button></div>`, 'pop');
      }
      if (c.picks[me] != null) return shell(`<div class="center">${head}<div class="spin"></div><h2>Locked in 🔒</h2><p class="muted">Revealing when ${esc(nm(other(me)))} picks…</p>${skip}</div>`);
      return shell(`<div class="center">${head}<h2>Would you rather…</h2>
        <button class="opt" data-a="pick" data-val="0">${esc(c.opts[0])}</button><p class="or">or</p>
        <button class="opt" data-a="pick" data-val="1">${esc(c.opts[1])}</button><p class="muted">Secret until you both pick.</p>${skip}</div>`);
    }
    if (c.type === 'send' && !c.chosen) {
      if (me !== t) return shell(`<div class="center">${head}<div class="big">😈</div><h2>${esc(nm(t))} is picking a dare for you…</h2>${skip}</div>`);
      return shell(`<div class="center">${head}<h2>Pick a dare for ${esc(nm(other(t)))}</h2><p class="muted">They’ll never see the other two.</p>
        ${c.choices.map((x, i) => `<button class="opt" data-a="choose" data-i="${i}">${esc(x.t)}</button>`).join('')}${skip}</div>`);
    }
    let title, body;
    if (c.type === 'truth') { title = `${esc(nm(t))}, tell the truth`; body = esc(c.text); }
    else if (c.type === 'dare') { title = `${esc(nm(t))}’s dare`; body = esc(c.text); }
    else if (c.type === 'wild') { title = 'Wild Card! Both of you 🃏'; body = esc(c.text); }
    else if (c.type === 'yes') { title = `${esc(nm(t))} — from your Yes list 💞`; body = esc(c.text); }
    else if (c.type === 'dice') { title = `${esc(nm(t))} rolled 🎲`; body = `<span class="dice"><i>${esc(c.act)}</i><i>${esc(c.place)}</i><i>${c.sec}s</i></span>${esc(c.text)}`; }
    else { title = `${esc(nm(doer))}, ${esc(nm(t))} picked this for you`; body = esc(c.chosen.t); }
    const canSoft = !['truth', 'wyr', 'match', 'media'].includes(c.type);
    const ready = consented(c), cid = esc(c.id);
    if (c.soft && canSoft) body = esc(HMCards.softer({ kind: c.type === 'wild' ? 'request' : 'dare', alt: c.alt }));
    const confirmRow = c.ok ? `<div class="consent"><p class="fine">Both of you confirm before any timer or rule starts. Either of you can skip.</p>
      ${(mode === 'solo' ? ['h', 'g'] : [me]).map(k => c.ok[k] ? `<span class="chip sel">✓ ${esc(nm(k))} is in</span>` : `<button class="btn ghost" data-a="confirm" data-cid="${cid}" data-as="${k}">${mode === 'solo' ? esc(nm(k)) + ': I’m in' : 'I’m in'}</button>`).join('')}</div>` : '';
    shell(`<div class="center">${head}<h2>${title}</h2><div class="card${c.type === 'wild' ? ' wildcard' : ''}${c.soft ? ' soft' : ''}">${body}</div>
      ${canSoft ? `<button class="btn link soft-toggle" data-a="soft" data-cid="${cid}" aria-pressed="${!!c.soft}">${c.soft ? 'Back to the original' : 'Softer version'}</button>` : ''}
      ${ruleHtml}${confirmRow}${ready ? timerHtml(c) : ''}
      <button class="btn" data-a="done" data-cid="${cid}" ${ready ? '' : 'disabled'}>${c.type === 'truth' ? 'Answered ✓' : 'Done ✓'}</button>${dblBtn}${passBtn}${skip}</div>`, 'pop');
  }

  function final() {
    shell(`<div class="center"><p class="kicker">${S.cuddled ? 'Winding down' : 'Game over'}</p><div class="big">${S.cuddled ? '💛' : '🌶️'}</div>
      <h1>${S.score} points</h1><p class="muted">You reached <b>${LEVELS[S.lvl].name}</b> ${LEVELS[S.lvl].emoji}</p>
      ${S.finale ? `<div class="card finale"><p class="kicker">${S.cuddled ? 'Last card' : 'Tonight’s wild card 🃏'}</p>${esc(S.finale)}</div>` : ''}
      ${S.matches.length ? `<h3>Your Yes list</h3><ul class="hits">${S.matches.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
      ${S.cuddled ? '' : `<button class="btn" data-a="more">Keep going at this heat</button>`}
      <button class="btn ghost" data-a="again">Play again</button>
      <button class="btn link" data-local="sound" aria-pressed="${sound}">${sound ? 'Mute timer chime' : 'Turn on timer chime'}</button>
      <a class="btn link" href="../">Back to Hot Moves</a>
      <p class="fine">Nothing from tonight is stored anywhere online.</p></div>`, 'pop');
  }

  // ---------- timer ----------
  let tickT = null;
  function tick() {
    clearTimeout(tickT);
    const el = document.getElementById('timer'); if (!el) return;
    const sec = +el.dataset.sec;
    const left = S.paused ? Math.ceil(S.pausedLeft / 1000) : Math.max(0, Math.ceil((+el.dataset.end - (Date.now() + skew)) / 1000));
    document.getElementById('tleft').textContent = left ? left : '⏰';
    el.style.setProperty('--p', Math.min(360, (1 - left / sec) * 360) + 'deg');
    if (left > 0 && !S.paused) tickT = setTimeout(tick, 250);
    else if (!left) { el.classList.add('over'); chime(); }
  }
  let actx = null, chimedFor = null;
  function chime() {
    if (!sound) return;
    if (!S.timer || chimedFor === S.timer.end) return; chimedFor = S.timer.end;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      [660, 880].forEach((f, i) => { const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0.0001, actx.currentTime + i * 0.18); g.gain.exponentialRampToValueAtTime(0.2, actx.currentTime + i * 0.18 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + i * 0.18 + 0.5); o.connect(g).connect(actx.destination); o.start(actx.currentTime + i * 0.18); o.stop(actx.currentTime + i * 0.18 + 0.55); });
    } catch (e) {}
  }

  // ---------- networking ----------
  function netText() {
    return { waiting: 'Waiting for your partner to open the link…', connected: 'Connected 💞', reconnecting: 'Reconnecting…', nohost: 'Looking for the game… keep the other phone open on Slow Burn.', denied: 'This invite has already been claimed. Ask your partner to start a new room if you changed browsers.', offline: 'Connecting…' }[net] || 'Connecting…';
  }
  function onStatus(s) {
    net = s;
    const show = (s === 'reconnecting' || s === 'nohost') && S && S.phase !== 'lobby';
    $banner.textContent = s === 'nohost' ? 'Looking for your partner’s phone… keep both screens on' : 'Reconnecting… keep both screens on';
    $banner.classList.toggle('show', !!show);
    const m = document.getElementById('netmsg'); if (m) m.textContent = netText();
    if (s === 'denied') { S = { phase: 'lobby', v: 0 }; }
    document.body.classList.toggle('offline', mode === 'duo' && !!S && S.phase !== 'lobby' && s !== 'connected');
    if (s === 'connected' && bus && bus.isHost && S && S.phase === 'lobby') { S.phase = 'setup'; S.v++; commit(); }
    else if (s === 'connected' && bus && !bus.isHost) { /* wait for state */ }
  }
  function onHello(d) {
    if (!S.guestTok) { S.guestTok = token(); save('sb-state', S); }
    else if (d.tok !== S.guestTok) return false;
    setTimeout(() => { if (S.phase === 'lobby') { S.phase = 'setup'; S.v++; save('sb-state', S); } pushState(); render(); }, 50);
    return { tok: S.guestTok };
  }
  // Defensive: normalise state received over the wire before it reaches the templates.
  function cleanState(s) {
    const num = v => (Number.isFinite(+v) ? +v : 0);
    const lv = v => Math.max(0, Math.min(TOP, num(v) | 0));
    const PH = ['lobby', 'setup', 'set', 'match', 'round', 'heat', 'final'];
    if (!PH.includes(s.phase)) s.phase = 'lobby';
    ['v', 'score', 'round', 'set', 'sets', 'len'].forEach(k => { s[k] = num(s[k]); });
    s.lvl = lv(s.lvl);
    if (!Array.isArray(s.plan)) s.plan = [];
    if (!Array.isArray(s.matches)) s.matches = [];
    if (!s.players || !s.players.h || !s.players.g) s.players = { h: {}, g: {} };
    ['h', 'g'].forEach(k => { const x = s.players[k].sex; s.players[k].sex = x === 'm' || x === 'f' ? x : null; });
    s.rules = Array.isArray(s.rules) ? s.rules.filter(r => r && typeof r.t === 'string').map(r => ({ id: String(r.id || ''), t: r.t, left: num(r.left), pending: r.pending === true, heatLevel: lv(r.heatLevel) })) : [];
    ['played', 'lastWild'].forEach(k => { s[k] = num(s[k]); });
    if (s.timer) s.timer = { end: num(s.timer.end), sec: num(s.timer.sec) };
    s.pausedLeft = num(s.pausedLeft);
    if (s.card) {
      if (!(s.card.type in LABEL) && s.card.type !== 'match') s.card = null;
      else {
        const c = s.card, rl = r => (r && typeof r.t === 'string' ? { t: r.t, n: num(r.n) } : null);
        c.lvl = lv(c.lvl); c.sec = num(c.sec); c.rule = rl(c.rule);
        if (c.chosen) { c.chosen.sec = num(c.chosen.sec); c.chosen.rule = rl(c.chosen.rule); }
      }
    }
    return s;
  }
  function onMessage(t, d) {
    if (bus.isHost) { if (t === 'act' && d) act('g', d); return; }
    if (t === 'welcome' && d && d.tok) localStorage.setItem('sb-tok-' + joinCode, d.tok);
    if (t === 'state' && d && d.s) {
      S = cleanState(d.s); skew = (+d.now || Date.now()) - Date.now(); clearTimeout(joinTimer); joinTimer = null;
      document.body.classList.remove('offline');
      render();
    }
  }
  function startDuo(asHost, resume) {
    mode = 'duo'; me = asHost ? 'h' : 'g';
    if (asHost) {
      if (!resume) { localStorage.removeItem('sb-state'); localStorage.removeItem('sb-code'); }
      S = (resume && load('sb-state')) || freshState(3);
      if (resume) S = Object.assign({ rules: [], played: 0, lastWild: 0 }, S);
    } else {
      S = { phase: 'lobby', v: 0 };
      joinTimer = setTimeout(() => { joinTimer = 'late'; if (S && S.phase === 'lobby') render(); }, 15000);
    }
    bus = createBus({
      onMessage, onStatus, onHello,
      getHello: () => ({ tok: localStorage.getItem('sb-tok-' + joinCode) || '' }),
      joinCode: asHost ? null : joinCode,
    });
    render();
  }

  // ---------- input ----------
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-a],[data-local]'); if (!b || b.disabled) return;
    wake();
    if (actx && actx.state !== 'running') actx.resume().catch(() => {});
    if (b.dataset.local) return local(b.dataset.local, b);
    const a = { a: b.dataset.a };
    if (b.dataset.i != null) a.i = +b.dataset.i;
    if (b.dataset.val != null) a.val = /^\d+$/.test(b.dataset.val) ? +b.dataset.val : b.dataset.val;
    if (b.dataset.len) a.len = +b.dataset.len;
    if (b.dataset.cid) a.cid = b.dataset.cid;
    if (b.dataset.rid) a.rid = b.dataset.rid;
    if (b.dataset.as && mode === 'solo') a.as = b.dataset.as;
    doAct(a);
  });

  function local(L, b) {
    const adult = document.getElementById('adult');
    if (['host', 'join', 'solo'].includes(L) && adult && !adult.checked) {
      const lab = adult.closest('label'); lab.classList.add('shake'); setTimeout(() => lab.classList.remove('shake'), 500); return;
    }
    try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
    switch (L) {
      case 'host': return startDuo(true, false);
      case 'resumeDuo': return startDuo(true, true);
      case 'join': return startDuo(false);
      case 'solo': case 'solo2':
        if (bus) { bus.close(); bus = null; }
        mode = 'solo'; S = freshState(3); S.phase = 'setup'; lastHolder = null; localStorage.removeItem('sb-solo');
        if (L === 'solo2') history.replaceState(null, '', location.pathname);
        return render();
      case 'resumeSolo': { const raw = load('sb-solo'); mode = 'solo'; S = raw ? cleanState(raw) : null; lastHolder = null; return render(); }
      case 'holder': lastHolder = b.dataset.who; return render();
      case 'share':
        if (navigator.share) navigator.share({ title: 'Slow Burn', text: 'Play with me tonight? 😏', url: bus.inviteUrl }).catch(() => {});
        else copy(bus.inviteUrl);
        return;
      case 'copy': return copy(bus.inviteUrl);
      case 'who': draft.name = b.dataset.n; draft.sex = b.dataset.s; return render();
      case 'sex': draft.sex = b.dataset.s; draft.name = (document.getElementById('nm') || {}).value; return render();
      case 'quiet': draft.quiet = !draft.quiet; return render();
      case 'sound': sound = !sound; if (sound) actx?.resume().catch(() => {}); return render();
      case 'clear_saves':
        if (!confirm('Clear saved Slow Burn nights on this device?')) return;
        Object.keys(localStorage).filter(k => k.startsWith('sb-')).forEach(k => localStorage.removeItem(k)); return render();
      case 'no': {
        const v = b.dataset.v; draft.name = (document.getElementById('nm') || {}).value;
        draft.nos = draft.nos.includes(v) ? draft.nos.filter(x => x !== v) : draft.nos.concat(v); return render();
      }
      case 'ready': {
        const el = document.getElementById('nm'); const name = (el.value || '').trim();
        if (!name) { el.focus(); flash('Add your name first'); return; }
        doAct({ a: 'setup', name, sex: draft.sex, nos: draft.nos, quiet: draft.quiet, as: me });
        draft = freshDraft();
        return;
      }
    }
  }
  document.addEventListener('input', e => { if (e.target.id === 'nm') draft.name = e.target.value; });
  function copy(t) {
    if (navigator.clipboard) navigator.clipboard.writeText(t).then(() => flash('Link copied 📋'), () => prompt('Copy this link', t));
    else prompt('Copy this link', t);
  }
  function flash(t) { const f = document.createElement('div'); f.className = 'toast'; f.textContent = t; document.body.appendChild(f); setTimeout(() => f.remove(), 2200); }

  // ---------- screen awake + privacy cover ----------
  let lock = null;
  async function wake() {
    try { if ('wakeLock' in navigator && !lock && document.visibilityState === 'visible') { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } } catch (e) {}
  }
  document.addEventListener('visibilitychange', () => {
    document.body.classList.toggle('covered', document.visibilityState !== 'visible');
    if (document.visibilityState === 'visible') { wake(); tick(); }
  });
  window.addEventListener('pagehide', () => document.body.classList.add('covered'));
  window.addEventListener('pageshow', () => document.body.classList.remove('covered'));

  window.__sb = { get S() { return S; }, get me() { return me; }, render: () => render(), doAct: a => doAct(a) }; // debug hook for testing
  render();
})();
