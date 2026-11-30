// The library downloads on the first session action rather than on the invitation or landing screen.
(function () {
  try {
    if (new URLSearchParams(location.search).get('theme') === 'print' || localStorage.getItem('hm-style') === 'print') document.body.classList.add('print-edition');
  } catch (_) {}
  document.body.dataset.heat = 'flirty';
  const app = document.getElementById('app');
  const join = new URLSearchParams(location.search).has('join');
  const engines = ['content','cards-engine','forfeits','sexed','rtgames','games2','games3','worms','arcade','camera-prompts','evening-deck','pose-cards',
    'table-games','duel-games','bomber','tetris','match3','pac','arcade2','words',
    'sports','word-bank','word-cards','micro-arena','net','night','twist','game'];
  const hadSession = key => { try { return !!JSON.parse(localStorage.getItem(key)); } catch (_) { return false; } };
  const play = document.createElement('template');
  play.innerHTML = `<main class="center landing arcade-landing">
    <div class="marquee-art" aria-hidden="true"><div class="marquee-grid"></div><i></i><i></i></div><h1>Hot Moves</h1>
    <p class="tag">A two-player arcade for a night in.</p>
    ${join ? '<button class="btn" data-local="join">Join your partner</button>'
     : `<button class="btn" data-local="host">Start · two phones</button><button class="btn ghost" data-local="solo">Play on one phone</button>
       ${hadSession('hm-state') ? '<button class="btn link" data-local="resumeDuo">Resume on two phones</button>' : ''}
       ${hadSession('hm-solo') ? '<button class="btn link" data-local="resumeSolo">Resume on one phone</button>' : ''}
       <a class="btn link" href="sb/">Open Slow Burn</a>
       ${hadSession('hm-state') || hadSession('hm-solo') ? '<button class="btn link" data-local="clear_saves">Clear saved Hot Moves nights</button>' : ''}`}
    <p class="fine">Adults 18+ · Optional stakes</p><p id="boot-status" role="status"></p></main>`;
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
  async function begin(event) {
    const action = event.target.closest('[data-local]')?.dataset.local;
    if (!action || loading) return;
    const status = document.getElementById('boot-status');
    if (status) status.textContent = 'Opening the arcade…';
    loading = true;
    app.setAttribute('aria-busy','true');
    document.querySelectorAll('.arcade-landing button').forEach(b => { b.disabled = true; });
    try {
      if (['host','join','resumeDuo'].includes(action)) await window.HM_SIGNAL();
      await Promise.all(engines.slice(0,-1).map(file => add(file + '.js?v=7')));
      await add('game.js?v=7.n1');
      app.removeEventListener('click',begin);
      app.querySelector(`[data-local="${action}"]`)?.click();
    } catch (error) {
      const status = document.getElementById('boot-status');
      if (status) status.textContent = 'Could not open the arcade. Check your connection or reload and try again.';
      document.querySelectorAll('.arcade-landing button').forEach(b => { b.disabled=false; });
    } finally {
      app.removeAttribute('aria-busy');
      loading = false;
    }
  }
  app.addEventListener('click',begin);
})();
