// Family Game Night boot: the all-ages entry point. Sets the family flag BEFORE any engine loads,
// then downloads the shared game engines with the clean content pack (family-content.js) instead of
// the adult modules (content/forfeits/sexed/camera-prompts/evening-deck/pose-cards/twist are never fetched).
// The engine library downloads on the first session action rather than on the landing screen.
(function () {
  window.HM_FAMILY = true;
  try {
    if (new URLSearchParams(location.search).get('theme') === 'print' || localStorage.getItem('hm-style') === 'print') document.body.classList.add('print-edition');
  } catch (e) {}
  document.body.dataset.heat = 'mild';
  const app = document.getElementById('app');
  const join = new URLSearchParams(location.search).has('join');
  const engines = ['family-content', 'cards-engine', 'rtgames', 'games2', 'games3', 'worms', 'arcade',
    'table-games', 'duel-games', 'bomber', 'tetris', 'match3', 'pac', 'arcade2', 'words',
    'sports', 'word-bank', 'word-cards', 'micro-arena', 'net', 'night'];
  const hadSession = key => { try { return !!JSON.parse(localStorage.getItem(key)); } catch (e) { return false; } };
  const play = document.createElement('template');
  play.innerHTML = `<main class="center landing arcade-landing">
    <div class="marquee-art" aria-hidden="true"><div class="marquee-grid"></div><i></i><i></i></div><h1>Family Game Night</h1>
    <p class="tag">Two-player games for everyone.</p>
    ${join ? '<button class="btn" data-local="join">Join the game</button>'
     : `<button class="btn" data-local="host">Start · two phones</button><button class="btn ghost" data-local="solo">Play on one phone</button>
       ${hadSession('fam-hm-state') ? '<button class="btn link" data-local="resumeDuo">Resume on two phones</button>' : ''}
       ${hadSession('fam-hm-solo') ? '<button class="btn link" data-local="resumeSolo">Resume on one phone</button>' : ''}
       ${hadSession('fam-hm-state') || hadSession('fam-hm-solo') ? '<button class="btn link" data-local="clear_saves">Clear saved family games</button>' : ''}`}
    <p class="fine">All ages · No accounts · Nothing is stored online</p><p id="boot-status" role="status"></p></main>`;
  app.append(play.content);
  const add = (src, integrity) => new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.async = false; script.src = src;
    if (integrity) { script.integrity = integrity; script.crossOrigin = 'anonymous'; }
    script.onload = resolve;
    script.onerror = () => { script.remove(); reject(new Error('Could not load ' + src)); };
    document.body.appendChild(script);
  });
  let peer, loading = false;
  window.HM_SIGNAL = () => peer || (peer = add('https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js',
    'sha384-x0YgkOr/3UOZP2CRDxGW9e0Q+2Qjyr3uJrm4xU32Y7ZCNAo7Cc7bjhrZMi/dwczu').catch(error => { peer = null; throw error; }));
  // The shared word boards carry a few words that don't belong in an all-ages game (anatomy,
  // profanity, drugs). They are dropped from the dictionary before the engine loads, so they
  // can never be spelled for points. The letters themselves are just letters.
  const scrubBoards = () => {
    if (!Array.isArray(window.HM_WORDS)) return;
    const deny = new Set(['CLIT', 'ASS', 'ASSE', 'ASSI', 'ASSIS', 'PISS', 'LUST', 'RANDY', 'HEROIN', 'HEROINE', 'EROS', 'EROSE']);
    window.HM_WORDS = window.HM_WORDS.map(set => new Set([...set].filter(w => !deny.has(w))));
  };
  async function begin(event) {
    const action = event.target.closest('[data-local]')?.dataset.local;
    if (!action || loading) return;
    const status = document.getElementById('boot-status');
    if (status) status.textContent = 'Opening the games…';
    loading = true;
    app.setAttribute('aria-busy','true');
    document.querySelectorAll('.arcade-landing button').forEach(b => { b.disabled = true; });
    try {
      if (['host','join','resumeDuo'].includes(action)) await window.HM_SIGNAL();
      await Promise.all(engines.map(file => add('../' + file + '.js?v=7')));
      scrubBoards();
      await add('../game.js?v=7');
      app.removeEventListener('click',begin);
      app.querySelector(`[data-local="${action}"]`)?.click();
    } catch (error) {
      const status = document.getElementById('boot-status');
      if (status) status.textContent = 'Could not open the games. Check your connection or reload and try again.';
      document.querySelectorAll('.arcade-landing button').forEach(b => { b.disabled=false; });
    } finally {
      app.removeAttribute('aria-busy');
      loading = false;
    }
  }
  app.addEventListener('click',begin);
})();
