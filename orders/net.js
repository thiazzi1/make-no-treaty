// Finding and joining games. There is no server and no code to type: every open game sits in one of a few numbered
// places on the free PeerJS service, and the title screen simply knocks on all of them and lists whoever answers.
const Net = (() => {
  const VER = 5, SLOTS = 6, ID = i => `no-treaty-orders-v${VER}-${i}`, opt = () => window.NETOPT || {};
  let peer = null, mode = '', conns = new Map(), slot = -1, link = null, heard = 0, hooks = {}, timers = [], retry = 0, me = null, epoch = 0;
  const token = (() => { let t; try { t = sessionStorage.getItem('lo-token'); if (!t) { const [last, at] = (localStorage.getItem('lo-last') || '').split('|'), ago = Date.now() - at; if (last && ago > 4500 && ago < 1e7) t = last; } } catch {} /* closed the page and opened it again: still the same person, unless that page is still open */ t = t || Math.random().toString(36).slice(2) + Date.now().toString(36); try { sessionStorage.setItem('lo-token', t); } catch {} return t; })();
  setInterval(() => { if (mode === 'host' || mode === 'guest') try { localStorage.setItem('lo-last', token + '|' + Date.now()); } catch {} }, 2000);
  const lib = () => window.Peer ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/peerjs.min.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
  const send = (c, m) => { try { if (c && c.open) c.send(m); } catch {} };
  function close() { epoch++; timers.forEach(clearInterval); timers = []; const p = peer; if (link) send(link, { t:'bye' }); for (const x of conns.values()) send(x.c, { t:'bye' }); peer = null; link = null; mode = ''; slot = -1; conns = new Map(); if (p) setTimeout(() => { try { p.destroy(); } catch {} }, 250); }
  // ---------- looking for games ----------
  async function browse(h) {
    close(); const E = epoch; hooks = h; mode = 'browse'; const found = new Map(), state = Array(SLOTS).fill(''), tell = () => mode === 'browse' && E === epoch && h.list([...found.entries()].map(([i, x]) => ({ slot:i, ...x.info })), state.every(s => s), state.includes('b'));
    try { await lib(); } catch { return E === epoch && h.off(); } if (E !== epoch) return; const p = peer = new Peer(opt()), wait = {};
    const knock = i => { if (E !== epoch || mode !== 'browse' || p.destroyed || p.disconnected || found.has(i) || wait[i]) return; const c = p.connect(ID(i), { reliable:true }); if (!c) return; wait[i] = c; const end = () => { if (wait[i] === c) delete wait[i]; if (found.get(i)?.c === c) found.delete(i); state[i] = 'x'; tell(); }; const to = setTimeout(() => { if (!found.has(i)) { end(); state[i] = 'b'; tell(); try { c.close(); } catch {} } }, 11000);
      c.on('data', m => { if (E !== epoch) return; if (mode === 'browse') { if (m && m.t === 'info') { clearTimeout(to); delete wait[i]; state[i] = 'x'; found.set(i, { c, info:{ name:String(m.name).slice(0, 14), n:m.n | 0, size:m.size | 0, ship:String(m.ship || '').slice(0, 24), at:String(m.at || '').slice(0, 24), playing:!!m.playing, full:!!m.full, who:(Array.isArray(m.who) ? m.who : []).slice(0, 6).map(w => [String(w && w[0] || '').slice(0, 12), String(w && w[1] || '').slice(0, 12)]) } }); tell(); } if (m && m.t === 'bye') end(); } else if (link === c) fromHost(m); });
      c.on('close', () => { clearTimeout(to); if (link === c) dropped(E); else end(); }); };
    p.on('open', () => { if (E === epoch) { h.ready && h.ready(); for (let i = 0; i < SLOTS; i++) knock(i); } });
    p.on('error', e => { if (E !== epoch) return; const m = /v\d+-(\d+)/.exec(e.message || ''); if (e.type === 'peer-unavailable' && m) { const i = +m[1]; if (link && slot === i) return; const c = wait[i]; delete wait[i]; state[i] = 'x'; try { c && c.close(); } catch {} tell(); } else if (mode === 'browse' && e.type !== 'peer-unavailable') h.off(); });
    timers.push(setInterval(() => { if (mode !== 'browse') return; if (p.disconnected && !p.destroyed) { try { p.reconnect(); } catch {} return; } for (let i = 0; i < SLOTS; i++) knock(i); }, 4000));
    browse.take = i => found.get(i)?.c;
  }
  // ---------- joining one ----------
  function join(i, who, h) {
    const c = browse.take && browse.take(i); if (!c || !c.open) return false; hooks = h; mode = 'guest'; left = false; again = 0; slot = i; link = c; me = who; heard = Date.now(); retry = 0; heirs = false; hello(); beat(); return true;
  }
  let said = 0; const hello = () => { said = Date.now(); say(); }, say = () => send(link, me.watch ? { t:'watch' } : { t:'join', token, name:me.name, look:me.look });
  function beat() { const E = epoch; timers.push(setInterval(() => { if (E !== epoch) return; const q = Date.now() - heard; send(link, { t:'hi' }); if (q > 90000) { hooks.lost('The game stopped answering.'); return; } hooks.quiet(q > 4500); if ((left || q > 15000) && hooks.heir()) takeOver(E); if (left || q > 10000) dropped(E); }, 1500)); }
  // If the person running the game goes, the player holding the spare copy claims the same place, and everyone else finds it there.
  let left = false, heirs = false, claiming = null;
  function takeOver(E) {
    if (claiming || E !== epoch) return; const s = slot, p = claiming = new Peer(ID(s), opt()); let up = false; const off = () => { if (claiming === p) claiming = null; try { p.destroy(); } catch {} };
    p.on('open', () => { if (E !== epoch || !left && Date.now() - heard < 6000) return off(); up = true; claiming = null; const old = peer, h = hooks.promote(); epoch++; timers.forEach(clearInterval); timers = []; link = null; left = false; conns = new Map(); mode = 'host'; hooks = h; peer = p; slot = s; setTimeout(() => { try { old.destroy(); } catch {} }, 300); serve(p, h, epoch); h.up(s); });
    p.on('error', () => { if (!up) off(); });
  }
  function fromHost(m) { heard = Date.now(); if (!m) return; if (m.t === 'info') { if (Date.now() - said > 2500) hello(); return; } /* they think we're only looking, so say again who we are */ if (m.t === 'bye') { left = true; link = null; if (hooks.heirs()) { hooks.quiet(true); return; } hooks.lost('The person running the game has gone, and there was nobody else to take over.'); return; }
    left = false; if (m.t === 'full') { hooks.lost('That game is full.'); return; } hooks.msg(m); }
  let again = 0;
  function dropped(E) { // keep trying the same place: our seat is kept for us
    if (E !== epoch || mode !== 'guest' || Date.now() - again < 3000) return; again = Date.now(); const p = peer; if (!p || p.destroyed) return; if (p.disconnected) { try { p.reconnect(); } catch {} } const c = p.connect(ID(slot), { reliable:true }); if (!c) return; c.on('open', () => { if (E !== epoch || link && link !== c && link.open && Date.now() - heard < 3000) return c.close(); const o = link; link = c; hello(); if (o && o !== c) try { o.close(); } catch {} }); c.on('data', m => { if (link === c && E === epoch) fromHost(m); }); c.on('close', () => { if (link === c) dropped(E); });
  }
  const toHost = m => send(link, m);
  // ---------- running one ----------
  async function host(h) {
    close(); const E = epoch; hooks = h; mode = 'host'; try { await lib(); } catch { return E === epoch && h.off(); } if (E !== epoch) return; let i = 0;
    const claim = () => { const p = peer = new Peer(ID(i), opt()); let up = false; p.on('open', () => { if (E !== epoch || up) return; up = true; slot = i; serve(p, h, E); h.up(i); });
      p.on('error', e => { if (E !== epoch) return; if (!up && e.type === 'unavailable-id') { try { p.destroy(); } catch {} if (++i < SLOTS) claim(); else h.off('There are already six games running. Join one of those, or try again in a minute.'); } else if (!up) h.off(); });
    };
    claim(); }
  function serve(p, h, E) { // look after everybody who connects to us
      p.on('connection', c => { if (E !== epoch) return c.close(); const x = { c, seat:-1, heard:Date.now() }; c.on('open', () => { if (E !== epoch || conns.size > 40) return c.close(); conns.set(c.peer + c.connectionId, x); send(c, h.info()); });
        c.on('data', m => { if (E !== epoch || !m) return; x.heard = Date.now(); if (m.t === 'watch') { x.watch = true; send(c, { t:'in', i:-1 }); h.sync(); if (h.watched) h.watched(); } else if (m.t === 'join') { x.token = String(m.token || '').slice(0, 40); const s = h.join(String(m.token || '').slice(0, 40), m.name, String(m.look ?? '').slice(0, 30)); if (s < 0) return send(c, { t:'full' }); for (const y of conns.values()) if (y !== x && y.seat === s) y.seat = -1; x.seat = s; x.away = false; send(c, { t:'in', i:s }); h.sync(); } else if (m.t === 'bye') gone(); else if (x.seat >= 0) { if (x.away) { x.away = false; h.back(x.seat); } if (m.t === 'a') h.act(x.seat, m.a); } });
        const gone = () => { if (E !== epoch) return; conns.delete(c.peer + c.connectionId); if (x.seat >= 0) { const s = x.seat; x.seat = -1; h.left(s); } }; c.on('close', gone); });
    p.on('error', e => { if (E === epoch && peer === p && slot >= 0 && e.type === 'unavailable-id') h.usurped(); });
    timers.push(setInterval(() => { if (peer && peer.disconnected && !peer.destroyed) { try { peer.reconnect(); } catch {} } for (const [k, x] of conns) { const q = Date.now() - x.heard; if (x.seat >= 0 && q > 7000 && !x.away) { x.away = true; h.left(x.seat, true); } if (x.seat >= 0 && q > 180000 || x.seat < 0 && !x.c.open) conns.delete(k); else if (x.watch && q > 60000) { conns.delete(k); try { x.c.close(); } catch {} } else send(x.c, x.seat < 0 && !x.watch ? h.info() : { t:'hi' }); } }, 1500));
  }
  // w is what a television gets: it watches, and has no seat
  const each = (f, w) => { for (const x of conns.values()) if ((x.seat >= 0 || x.watch && w) && x.c.open && !(x.c.dataChannel && x.c.dataChannel.bufferedAmount > 60000)) { const m = x.seat >= 0 ? f(x.seat) : w(); if (m) send(x.c, m); } };
  const spare = () => { const L = [...conns.values()].filter(x => x.seat >= 0 && !x.away && x.c.open).map(x => x.seat); return L.length ? Math.min(...L) : -1; }; // who should hold the copy
  const reseat = f => { for (const x of conns.values()) if (x.seat >= 0) x.seat = f(x.token); }; // seat numbers can change between rounds
  document.addEventListener('visibilitychange', () => { if (!document.hidden && peer && peer.disconnected && !peer.destroyed) { try { peer.reconnect(); } catch {} } }); addEventListener('pagehide', () => { if (link) send(link, { t:'bye' }); for (const x of conns.values()) send(x.c, { t:'bye' }); });
  return { VER, browse, join, host, close, toHost, each, reseat, spare, token, get mode() { return mode; }, get slot() { return slot; } };
})();
