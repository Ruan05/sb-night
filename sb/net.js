// Two-phone message bus over PeerJS (WebRTC data channel). The host is authoritative.
// Handshake: the guest sends {t:'hello', d:{tok}}. The host's onHello(d) returns a reply object to admit the guest, or false to refuse.
window.createBus = function ({ onMessage, onStatus, onHello, getHello, joinCode }) {
  const isHost = !joinCode;
  let code = joinCode;
  if (isHost) {
    code = localStorage.getItem('sb-code');
    if (!code) {
      const b = new Uint8Array(8); crypto.getRandomValues(b);
      code = 'sb-' + Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
      localStorage.setItem('sb-code', code);
    }
  }
  let peer, conn, lastSeen = 0, backoff = 500, timer, dead = false;
  const status = s => onStatus && onStatus(s);

  function makePeer() {
    peer = new Peer(isHost ? code : undefined, { debug: 0 });
    peer.on('open', () => { backoff = 500; if (isHost) status(conn && conn.open ? 'connected' : 'waiting'); else dial(); });
    peer.on('connection', c => {
      if (!isHost) return;
      // Pending connection: it must pass the hello/token check before it replaces the current partner link.
      c.on('data', m => {
        if (c === conn || !m || m.t !== 'hello') return;
        const reply = onHello(m.d || {}, !!(conn && conn.open && Date.now() - lastSeen < 5000));
        if (!reply) { try { c.send({ t: 'denied' }); } catch (e) {} setTimeout(() => c.close(), 300); return; }
        adopt(c);
        send('welcome', reply);
      });
    });
    peer.on('disconnected', () => { if (dead) return; try { peer.reconnect(); } catch (e) { retry(); } });
    peer.on('close', retry);
    peer.on('error', e => { status(e.type === 'peer-unavailable' ? 'nohost' : 'reconnecting'); retry(); });
  }
  function dial() {
    const c = peer.connect(code, { reliable: true, serialization: 'json' });
    c.on('open', () => { adopt(c); c.send({ t: 'hello', d: getHello ? getHello() : {} }); });
  }
  function adopt(c) {
    if (conn && conn !== c) { try { conn.close(); } catch (e) {} }
    conn = c; lastSeen = Date.now(); status('connected');
    c.on('data', m => {
      if (conn !== c) return;
      lastSeen = Date.now();
      if (!m || !m.t) return;
      if (m.t === 'ping') return send('pong', m.d);
      if (m.t === 'denied') { dead = true; status('denied'); return; }
      onMessage(m.t, m.d);
    });
    c.on('close', () => { if (conn === c) { status('reconnecting'); if (!isHost) retry(); } });
    c.on('error', () => { if (conn === c) status('reconnecting'); });
  }
  function retry() {
    if (dead) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!peer || peer.destroyed) makePeer();
      else if (peer.disconnected) { try { peer.reconnect(); } catch (e) { peer.destroy(); makePeer(); } }
      else if (!isHost && !(conn && conn.open)) dial();
      backoff = Math.min(backoff * 2, 8000);
    }, backoff);
  }
  function send(t, d) {
    if (conn && conn.open) { try { conn.send({ t, d }); return true; } catch (e) {} }
    return false;
  }
  const heartbeat = setInterval(() => {
    if (!conn || !conn.open) return;
    send('ping', Date.now());
    if (Date.now() - lastSeen > 7000) { status('reconnecting'); try { conn.close(); } catch (e) {} if (!isHost) retry(); }
  }, 2000);
  const wake = () => {
    if (document.visibilityState !== 'visible' || dead) return;
    if (!conn || !conn.open || (peer && (peer.disconnected || peer.destroyed))) { backoff = 300; retry(); }
  };
  document.addEventListener('visibilitychange', wake);
  window.addEventListener('pageshow', wake);
  window.addEventListener('online', wake);
  makePeer();
  return {
    send, isHost, code,
    get open() { return !!(conn && conn.open); },
    inviteUrl: location.origin + location.pathname + '?join=' + code,
    close() {
      dead = true; clearTimeout(timer); clearInterval(heartbeat);
      document.removeEventListener('visibilitychange', wake);
      window.removeEventListener('pageshow', wake);
      window.removeEventListener('online', wake);
      try { peer.destroy(); } catch (_) {}
    },
  };
};
