// Shared card engine for Hot Moves and Slow Burn (v6).
// - norm(): card metadata with safe defaults (tags, kind, alt, both, n, id).
// - draw(): a shuffle bag per category key. Nothing repeats until the bag is empty. The bag lives in
//   the session state the caller passes in, so a reload of a saved night continues the same bag.
// - migrate(): the owner's v6 decisions for old saves (ceiling → Max, media opt-out → on, food as saved).
(function () {
  const KINDS = ['rule', 'dare', 'media', 'pose', 'request', 'wild', 'tie', 'toast'];
  const FIELDS = ['id', 'tags', 'kind', 'alt', 'both', 'n', 'sec', 'r', 'when', 'contact', 'who', 'lv', 'g'];
  const MEDIA_TAGS = ['photos', 'media:photo', 'media:video', 'media:message'];
  const hash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
  const SOFTER = {
    dare: 'Softer version: hold each other close and kiss slowly for the same time, clothes on.',
    rule: 'Softer version: for the same stretch, keep one hand resting on each other between turns.',
    media: 'No camera: describe out loud the shot you would have taken, in as much detail as you like.',
    pose: 'Softer version: hold the same shape fully clothed for thirty seconds and just breathe together.',
    request: 'Softer version: trade a long hug and one honest compliment instead.',
    wild: 'Softer version: a slow, close hug for the same time, then back to the game.',
    tie: 'Softer version: hold hands and trade one compliment each.',
    toast: 'Softer version: a high five and a smile.',
  };
  function kindOf(c, tags) {
    if (KINDS.includes(c.kind)) return c.kind;
    if (c.r) return 'rule';
    if (tags.some(t => MEDIA_TAGS.includes(t))) return 'media';
    return 'dare';
  }
  function norm(c) {
    if (typeof c === 'string') c = { t: c };
    else if (c instanceof String) { const x = { t: c.toString() }; for (const k of FIELDS) if (c[k] != null) x[k] = c[k]; c = x; }
    if (!c || typeof c !== 'object' || typeof c.t !== 'string' || !c.t.trim()) return null;
    const tags = Array.isArray(c.tags) ? c.tags.filter(t => typeof t === 'string') : [];
    const kind = kindOf(c, tags);
    const n = Number.isFinite(+c.n) && +c.n >= 1 ? Math.min(12, Math.floor(+c.n)) : 1;
    const sec = Number.isFinite(+c.sec) ? Math.max(0, Math.min(900, +c.sec)) : 0;
    const alt = typeof c.alt === 'string' && c.alt.trim() ? c.alt.trim() : null;
    const id = typeof c.id === 'string' && /^[\w:-]{1,40}$/.test(c.id) ? c.id : kind[0] + hash(c.t + '|' + (c.r || ''));
    return Object.assign({}, c, { id, t: c.t, tags, kind, alt, both: c.both === true, n, sec });
  }
  const softer = c => (c && (c.alt || SOFTER[c.kind] || SOFTER.dare)) || SOFTER.dare;
  const isMedia = c => !!c && (c.kind === 'media' || (c.tags || []).some(t => MEDIA_TAGS.includes(t)));

  // store: an object inside the saved session (for example S.bags). rnd(n): 0..n-1. ok(card): eligibility.
  function draw(store, key, list, n, rnd, ok) {
    n = Math.max(1, n | 0);
    const seen = new Set(), cards = [];
    for (const raw of list || []) {
      const c = norm(raw);
      if (!c || seen.has(c.id) || (ok && !ok(c))) continue;
      seen.add(c.id); cards.push(c);
    }
    if (!cards.length) return [];
    const byId = new Map(cards.map(c => [c.id, c]));
    const shuffled = ids => { const a = ids.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    let bag = store[key];
    if (!bag || !Array.isArray(bag.left)) bag = { left: shuffled([...byId.keys()]), round: 1 };
    // Cards added to the deck since the bag was made join it; excluded or removed cards drop out.
    const known = new Set([...(bag.left || []), ...(bag.out || [])]);
    const fresh = [...byId.keys()].filter(id => !known.has(id));
    let left = bag.left.filter(id => byId.has(id)).concat(shuffled(fresh));
    let out = (bag.out || []).filter(id => byId.has(id));
    const take = [];
    while (take.length < Math.min(n, byId.size)) {
      if (!left.length) {
        // Bag exhausted: refill with everything except what this draw already took.
        left = shuffled([...byId.keys()].filter(id => !take.includes(id)));
        out = take.slice(); bag.round = (bag.round || 1) + 1;
        if (!left.length) break;
      }
      const id = left.shift(); take.push(id); out.push(id);
    }
    store[key] = { left, out: out.slice(-400), round: bag.round || 1 };
    return take.map(id => byId.get(id));
  }

  // v6 owner decisions for old saves. tagsKnown: the TAGS list. Returns the same object.
  const hiddenTags = () => (Array.isArray(window.TAG_SETUP_HIDDEN) ? window.TAG_SETUP_HIDDEN : ['photos', 'photo', 'video']);
  const defaultOff = () => (Array.isArray(window.TAG_DEFAULT_OFF) ? window.TAG_DEFAULT_OFF.slice() : ['food']);
  function migratePlayer(P) {
    if (!P || typeof P !== 'object') return P;
    delete P.ceil;                                   // no per-player ceiling any more: always Max
    if (Array.isArray(P.nos)) P.nos = P.nos.filter(t => !hiddenTags().includes(t)); // media opt-out → on
    else P.nos = [];
    delete P.media;                                  // old opt-in lists: media is always offered now
    return P;                                        // food stays exactly as saved
  }
  const HEAT_TARGETS = {
    moves: [0, 4, 8, 16, 24],
    burn: [0, 2, 5, 8, 12],
  };
  const heatTarget = (app, level) => HEAT_TARGETS[app][level + 1];
  const heatReady = (app, state) => !state.noStakes && state.heatPoints >= heatTarget(app, state.lvl);
  function heatReadout(app, points, level, levels) {
    const goal = heatTarget(app, level), current = levels[level], next = levels[level + 1];
    const status = !next ? 'Top heat reached' : points >= goal ? next.name + ' unlocked' : points + ' / ' + goal + ' pts to ' + next.name;
    const previous = HEAT_TARGETS[app][level];
    return `<div class="heat-progress"><span class="heat-current">${current.emoji} ${current.name}</span>
      <span class="heat-next">${status}</span>
      ${next ? `<progress aria-label="Heat progress toward ${next.name}" max="${goal - previous}" value="${Math.min(goal - previous, Math.max(0, points - previous))}"></progress>` : ''}
    </div>`;
  }

  function takeHeatRule(state, banned, rnd) {
    if (state.noStakes || !state.lvl || state.heatRuleLevels?.includes(state.lvl)) return null;
    const pool = (window.EVENING?.heatRules[state.lvl] || []).filter(rule => !(rule.tags || []).some(tag => banned.has(tag)));
    if (!pool.length) return null;
    state.heatRuleLevels = [...(state.heatRuleLevels || []), state.lvl];
    return { ...pool[rnd(pool.length)], heatLevel: state.lvl, pending: true };
  }

  const SWAP_LIMIT = 3;
  const swapsLeft = round => {
    const limit = round?.swapLimit === 1 ? 1 : SWAP_LIMIT;
    const used = Number.isInteger(round?.swapsUsed) ? Math.max(0, round.swapsUsed) : 0;
    return Math.max(0, limit - used);
  };
  const swapLabel = (round, label) => swapsLeft(round) ? `${label} · ${swapsLeft(round)} left` : 'No swaps left';
  window.HMCards = { heatReady, heatReadout, takeHeatRule, swapsLeft, swapLabel, KINDS, norm, draw, softer, isMedia, hash, migratePlayer, hiddenTags, defaultOff, SCHEMA: 6 };
})();
