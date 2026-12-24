// Duels between two devices. One player's device runs the battle and tells the other what happened, fifteen times a second.
// The two are introduced by the free PeerJS service (peerjs.com), then talk directly. Nothing is sent anywhere until somebody chooses to play online.
const net = (() => {
  const V_ = 3, F = ['n','id','side','lane','x','y','hp','max','atk','hitT','move','walk','stag','jump','hop','from','glad','dread','weakT','cov','age'], S = ['bar','time','t','wall'];
  let peer = null, conn = null, setup = null, known = new Map(), last = null, heard = 0, beat = null, evs = [], shots = [], since = 0, want = [0, 0], score = [0, 0], quiet = false;
  const me = { live:false, host:false, side:0, after, cmd, bye, leave, host_, lobby, wake };
  const num = v => Math.round(v * 100) / 100, say = m => { if (conn && conn.open) conn.send(m); };
  const lib = () => window.Peer ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/peerjs.min.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
  const page = html => { Sound.music('shop-requisitions'); show('skirmish'); $('skirmish').scrollTop = 0; $('skBody').onclick = null; $('skBody').innerHTML = html + '<div class="row"><span></span><button id="skNo" class="plain">Leave</button></div>'; $('skNo').onclick = () => { leave(); show('title'); }; };
  const gone = t => { if (!me.host || me.live) return lost(t); conn = null; clearInterval(beat); const w = document.querySelector('.wait'); if (w) w.textContent = 'They left. Still waiting…'; }; // a duel stays on the list until the battle starts
  const lost = t => { const was = conn || peer; leave(); if (was) { cancelAnimationFrame(raf); B = null; show('title'); dialog(`<h2>Nobody there</h2><p>${t}</p>`, [['Right', () => {}]]); } };
  function leave() { me.live = me.host = false; clearInterval(beat); for (const c of watchers) try { if (c.open && c !== conn) c.send({ t:'bye' }); } catch {} stop(); const c = conn, p = peer; conn = peer = null; try { if (c) { if (c.open) c.send({ t:'bye' }); setTimeout(() => c.close(), 200); } if (p) setTimeout(() => p.destroy(), 400); } catch {} }
  function wire(c) {
    conn = c; heard = Date.now(); quiet = false; c.on('data', m => { if (conn !== c) return; heard = Date.now(); if (quiet) { quiet = false; $('hint').classList.remove('on'); } try { got(m); } catch (e) { console.warn(e); } }); c.on('close', () => conn === c && gone('The other player has gone. It may have been something you said.'));
    clearInterval(beat); beat = setInterval(() => { say({ t:'hi' }); const q = Date.now() - heard; if (q > 45000) lost('The connection dropped and did not come back.'); else if (q > 4000 && screen === 'battle' && !quiet) { quiet = true; hint('Waiting for the other side…', 40000); } }, 1500);
  }
  const wrong = m => lost(typeof m === 'string' ? m : 'The connection could not be made. Some mobile networks block it, so try on wifi.');
  // ---------- meeting: every open duel sits in one of a few numbered places, and the list knocks on all of them ----------
  const SLOTS = 6, ID = i => `mnt-duel-v${V_}-${i}`, esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
  const whoami = () => { try { return JSON.parse(localStorage.getItem('nt-who')) || {}; } catch { return {}; } }, setName = n => { try { localStorage.setItem('nt-who', JSON.stringify({ ...whoami(), name:n })); } catch {} }; // shared with Not Themselves
  const myName = () => String(whoami().name || '').slice(0, 12) || 'Somebody';
  let timer = null, watchers = new Set();
  function stop() { clearInterval(timer); timer = null; watchers = new Set(); }
  function lobby(note) {
    leave(); page(`<h2>Online duels</h2><p class="from">${note || 'Join somebody who is waiting, or start one and wait for them.'}</p><label class="nameL">Your name<input id="netName" maxlength="12" autocomplete="off" autocapitalize="words" value="${esc(whoami().name || '')}"></label><b>Open duels</b><div id="netList"></div><div class="row"><button id="netNew">Start a new duel</button></div><p class="tip">You will be connected to each other directly, with an introduction from peerjs.com. Wifi works best.</p>`); $('skNo').textContent = 'Back';
    $('netName').oninput = e => setName(e.target.value.trim()); const named = f => { if (!whoami().name) { $('netName').focus(); $('netName').classList.add('ask'); return; } Sound.start(); f(); };
    $('netNew').onclick = () => named(() => { leave(); SK.players = 'net'; skirmish(); }); browse(named);
  }
  // an old page can't see new duels, so say so rather than show an empty list
  const stale = () => fetch('js/net.js', { cache:'no-store' }).then(r => r.text()).then(t => { const m = /V_ = (\d+)/.exec(t); if (m && +m[1] > V_ && $('netList')) { $('netList').innerHTML = '<p>There\'s a new version of the game. You need it to see everybody\'s duels.</p><button id="netFresh">Get the new version</button>'; $('netFresh').onclick = () => location.reload(); return true; } }).catch(() => {});
  async function browse(named) {
    if (await stale()) return; if (!$('netList')) return;
    const found = new Map(), wait = {}, state = Array(SLOTS).fill(''); let off = false, p = null; const here = () => p === peer && !conn && $('netList');
    const draw = () => { const el = $('netList'); if (!el || conn) return; el.innerHTML = [...found].map(([i, x]) => `<button class="open" data-s="${i}" ${x.busy ? 'disabled' : ''}><img src="${icon(FACTIONS[x.me].roster[0])}" alt=""><span><b>${esc(x.name)}'s duel</b>${FACTIONS[x.me].name}. ${SKNAME[x.scene]}, ${KINDS[x.kind].toLowerCase()}.</span><i>${x.busy ? 'Fighting' : 'Join'}</i></button>`).join('') || `<p class="tip">${off ? 'The introduction service could not be reached. Check your connection.' : state.every(Boolean) ? state.includes('b') ? 'There may be a duel that this network can\'t reach. If somebody is waiting for you, try wifi, or give it a minute.' : 'Nobody is waiting right now. Start one and it will appear here for everyone else.' : 'Looking for duels…'}</p>`;
      el.onclick = e => { const b = e.target.closest('[data-s]'), x = b && found.get(+b.dataset.s); if (x) named(() => { if (!x.c.open) return lobby('That duel has just closed.'); stop(); me.host = false; me.side = 1; score = [0, 0]; wire(x.c); say({ t:'join', name:myName() }); page('<h2>Online duel</h2><p class="from">Joining…</p>'); }); }; };
    draw(); try { await lib(); } catch { off = true; return draw(); } if (peer || conn || !$('netList')) return; p = peer = new Peer(window.NETOPT || {});
    const knock = i => { if (!here() || p.destroyed || p.disconnected || found.has(i) || wait[i]) return; const c = p.connect(ID(i), { reliable:true }); if (!c) return; wait[i] = c; const end = s => { clearTimeout(to); if (wait[i] === c) delete wait[i]; if (found.get(i)?.c === c) found.delete(i); state[i] = s; draw(); }, to = setTimeout(() => { if (!found.has(i)) { end('b'); try { c.close(); } catch {} } }, 11000);
      c.on('data', m => { if (conn || !m) return; if (m.t === 'bye') return end('x'); if (m.t === 'info' && FACTIONS[m.me] && SKNAME[m.scene] && KINDS[m.kind]) { clearTimeout(to); delete wait[i]; state[i] = 'x'; const old = found.get(i), x = { c, name:String(m.name).slice(0, 12), me:m.me, scene:m.scene, kind:m.kind, busy:!!m.busy }; found.set(i, x); if (!old || old.busy !== x.busy) draw(); } }); c.on('close', () => { if (conn !== c) end('x'); }); wait['e' + i] = end; };
    p.on('open', () => { if (here()) for (let i = 0; i < SLOTS; i++) knock(i); });
    p.on('error', e => { if (!here()) return; const m = /duel-v\d+-(\d+)/.exec(e.message || ''); if (e.type === 'peer-unavailable') { if (m && wait[m[1]]) { const c = wait[m[1]]; wait['e' + m[1]]('x'); try { c.close(); } catch {} } } else { off = true; draw(); } });
    clearInterval(timer); timer = setInterval(() => { if (!here()) return; if (p.disconnected && !p.destroyed) return wake(); for (let i = 0; i < SLOTS; i++) knock(i); }, 4000);
  }
  async function host_() {
    leave(); setup = { me:SK.me, foe:null, kind:SK.kind, scene:SK.scene }; score = [0, 0]; page('<h2>Online duel</h2><p class="from">Putting your duel on the list…</p>'); const mark = setup; try { await lib(); } catch { return wrong(); } if (setup !== mark || peer) return; let n = 0;
    const info = () => ({ t:'info', name:myName(), me:setup.me, kind:setup.kind, scene:setup.scene, busy:!!conn }), tell = () => { for (const c of watchers) try { if (c.open && c !== conn) c.send(info()); } catch {} };
    const claim = () => { const p = peer = new Peer(ID(n), window.NETOPT || {}); let up = false;
      p.on('open', () => { if (p !== peer || up) return; up = true; me.host = true; me.side = 0; page(`<h2>Your duel is open</h2><p class="from">${FACTIONS[setup.me].name}, on the left. ${SKNAME[setup.scene]}, ${KINDS[setup.kind].toLowerCase()}.</p><p>It's on the list under “Online duel” on the title screen. Anyone can tap to join, and they choose their own army.</p><b class="wait" role="status">Waiting for somebody…</b><p class="tip">Keep this page open while you wait.</p>`); });
      p.on('error', e => { if (p !== peer) return; if (!up && e.type === 'unavailable-id') { try { p.destroy(); } catch {} if (++n < SLOTS) claim(); else wrong('Six duels are already open. Join one of those, or try again in a minute.'); } else if (!up) wrong(); });
      p.on('connection', c => { c.on('open', () => { if (p !== peer || watchers.size > 30) return c.close(); watchers.add(c); c.send(info()); }); c.on('close', () => watchers.delete(c));
        c.on('data', m => { if (p !== peer || !m || m.t !== 'join' || conn === c) return; if (conn && Date.now() - heard < 5000) return c.send({ t:'full' }); const old = conn; me.live = false; wire(c); if (old) old.close(); say({ t:'hello', v:V_, me:setup.me, kind:setup.kind, scene:setup.scene }); const w = document.querySelector('.wait'); if (w) w.textContent = `${String(m.name || 'Somebody').slice(0, 12)} is here, choosing an army…`; Sound.sfx('unit-ready'); tell(); }); }); };
    claim(); clearInterval(timer); timer = setInterval(() => { if (!me.host) return; if (peer && peer.disconnected) wake(); tell(); }, 1500);
  }
  function choose() {
    page(`<h2>Online duel</h2><p class="from">${FACTIONS[setup.me].name} are waiting on the left. ${SKNAME[setup.scene]}, ${KINDS[setup.kind].toLowerCase()}.</p><b>Your army</b><div class="pick">${Object.keys(FACTIONS).map(f => `<button data-f="${f}">${FACTIONS[f].name}</button>`).join('')}</div>`);
    $('skBody').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; Sound.start(); Sound.sfx('select-unit'); say({ t:'army', f:b.dataset.f }); page('<h2>Online duel</h2><p class="from">Getting everybody into position…</p>'); };
  }
  // ---------- talking ----------
  function got(m) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'bye') return gone('The other player has gone home.'); if (m.t === 'full') return lobby('Somebody else got there first.');
    if (me.host) { if (m.t === 'army' && FACTIONS[m.f]) { setup.foe = m.f; start(); } if (m.t === 'send' && me.live && B && !B.over && V.P && UNITS[m.id] && B.side[1].units.includes(m.id) && m.l >= 0 && m.l < LANES) { V.P[1].sel = m.id; duel.send(1, m.l | 0, 1); } if (m.t === 'charge' && me.live && B && !B.over && B.side[1].units.includes(m.id)) B.charge(1, m.id); if (m.t === 'again') { want[1] = 1; both(); } }
    else { if (m.t === 'hello') { if (m.v !== V_) return lost('One of you has an older version. Both of you should reload the page.'); if (!FACTIONS[m.me] || !SKNAME[m.scene] || !KINDS[m.kind]) return; setup = { me:m.me, kind:m.kind, scene:m.scene }; choose(); } if (m.t === 'start' && FACTIONS[m.foe]) { setup.foe = m.foe; begin(+m.seed); } if (m.t === 's') { last = m; inbox.push(m); if (inbox.length > 40) inbox.shift(); } if (m.t === 'again') { want[0] = 1; } }
  }
  function start() { const seed = Math.floor(Math.random() * 1e9); say({ t:'start', foe:setup.foe, seed }); begin(seed); }
  function both() { if (want[0] && want[1]) start(); }
  let inbox = [];
  function begin(seed) {
    want = [0, 0]; known = new Map(); evs = []; shots = []; inbox = []; since = 0; me.live = true; $('veil').hidden = true; const side = f => ({ units:FACTIONS[f].roster, mods:{}, plenty:1, rate:1.15 * EVEN[f] });
    fight({ duel:1, type:setup.kind, time:120, scene:setup.scene, ground:SKGROUND[setup.scene], cover:SKCOVER[setup.scene] || ['wall','log','rock'], rnd:rng(seed), left:side(setup.me), right:side(setup.foe) }, { tip:`You are on the ${me.side ? 'right' : 'left'}. ${setup.kind === 'flags' ? 'Hold more flags than they do.' : 'Get your people off the far edge.'}`, track:THEME[me.side ? setup.foe : setup.me], quit:() => { leave(); show('title'); }, done:over }); if (!me.host) B.step = follow;
  }
  function over(b) {
    const w = b.over.win ? 0 : 1, mine = w === me.side; score[w]++; Sound.sfx(mine ? 'cheer' : 'medal-1'); honour('duel'); takeHonours(); const box = wait => dialog(`<h2>${mine ? 'You win' : 'They win'}</h2><p>${mine ? 'Try not to go on about it.' : 'You could say the connection was bad.'} ${score[0] + score[1] > 1 ? `That makes it ${score[me.side]} to ${score[1 - me.side]}.` : ''}</p><div class="sums"><span>You stopped</span><b>${b.side[1 - me.side].lost}</b><span>They stopped</span><b>${b.side[me.side].lost}</b></div>${wait ? '<p class="tip" role="status">Waiting for the other side to get their breath back.</p>' : ''}`, [...(wait ? [] : [['Rematch', () => { say({ t:'again' }); want[me.side] = 1; box(1); if (me.host) both(); }]]), ['Leave', () => { leave(); show('title'); }]]); box();
  }
  function wake() { try { if (peer && peer.disconnected && !peer.destroyed) peer.reconnect(); } catch {} } // phones cut the line when you switch apps
  function bye() { say({ t:'bye' }); for (const c of watchers) try { if (c !== conn) c.send({ t:'bye' }); } catch {} }
  function cmd(t, d) { say({ t, ...d }); }
  // ---------- the device running the battle ----------
  const pack = u => F.map(k => k === 'cov' ? (u.cov ? 1 : 0) : typeof u[k] === 'number' ? num(u[k]) : u[k] === undefined ? 0 : u[k]);
  function after() {
    if (!me.host) return; for (const q of B.shots) if (!q.sent_) { q.sent_ = 1; shots.push([q.k, num(q.x), num(q.x0), q.lane, num(q.y), num(q.tx), q.dir, Math.round(q.v), q.look || 0, q.r ? num(q.r) : 0]); }
    for (const e of B.ev) { const o = {}; for (const k in e) { const v = e[k]; if (v && typeof v === 'object' && v.d) o[k] = e.e === 'spawn' || e.e === 'burrow' ? { a:pack(v) } : { n:v.n }; else if (typeof v !== 'object') o[k] = typeof v === 'number' ? num(v) : v; } evs.push(o); }
    since++; if (since < 4 && !B.over) return; since = 0;
    say({ t:'s', b:S.map(k => num(B[k])), f:B.flags, o:B.over ? { win:!!B.over.win, why:String(B.over.why || '') } : null, u:B.units.map(pack), p:B.planes.map(pack), h:shots, e:evs, s:B.side.map(x => ({ m:num(x.muster), k:x.kills, l:x.left, a:x.apart, lost:x.lost, sent:x.sent })) }); evs = []; shots = [];
  }
  // ---------- the device watching it ----------
  function unit(a) {
    if (!Array.isArray(a) || !UNITS[a[1]]) return null; let u = known.get(a[0]); const o = {}; F.forEach((k, i) => o[k] = k === 'id' ? a[i] : +a[i] || 0); o.lane = Math.max(0, Math.min(LANES - 1, o.lane | 0)); o.side = o.side ? 1 : 0;
    if (!u) { u = { ...o, d:UNITS[o.id], dir:o.side ? -1 : 1, tx:o.x, v:0 }; known.set(o.n, u); if (known.size > 400) known.delete(known.keys().next().value); return u; }
    const x = u.x, walk = u.walk, atk = u.atk; u.v = Math.max(-400, Math.min(400, (o.x - u.tx) * 15)); Object.assign(u, o); u.tx = o.x; u.x = Math.abs(o.x - x) > 90 ? o.x : x; u.walk = walk; u.atk = o.atk < atk ? o.atk : atk; return u;
  }
  function follow(dt) {
    this.t += dt; const L = inbox.splice(0);
    for (const m of L) { if (!Array.isArray(m.b)) continue; S.forEach((k, i) => this[k] = +m.b[i] || 0); if (this.flags && Array.isArray(m.f)) this.flags = m.f.slice(0, LANES).map(Number); this.units = (m.u || []).map(unit).filter(Boolean); for (const a of m.p || []) { const old = Array.isArray(a) && this.planes.find(p => p.n === a[0]); if (old) old.x += (+a[4] - old.x) * .35; else { const p = unit(a); if (p && p.d.flyby) this.planes.push(p); } }
      (m.s || []).slice(0, 2).forEach((q, i) => { const Z = this.side[i]; Z.muster = +q.m || 0; Z.kills = +q.k || 0; for (const k in Z.left) if (q.l && k in q.l) Z.left[k] = +q.l[k]; for (const k in Z.apart) if (q.a && k in q.a) Z.apart[k] = +q.a[k] || 0; Z.lost = +q.lost || 0; if (i === 1 && q.sent > Z.sent && V.P) V.P[1].queue = null; Z.sent = +q.sent || 0; });
      for (const h of m.h || []) if (typeof h[0] === 'string') this.shots.push({ k:h[0], x:+h[1], x0:+h[2], lane:h[3] | 0, y:+h[4], tx:+h[5], dir:h[6] < 0 ? -1 : 1, v:+h[7] || 600, look:h[8] || '', r:+h[9] || 0 });
      for (const e of m.e || []) { if (!e || typeof e.e !== 'string') continue; const o = {}; let ok = true; for (const k in e) { const v = e[k]; if (v && typeof v === 'object') { o[k] = v.a ? unit(v.a) : known.get(v.n); if (!o[k] && k === 'u') ok = false; } else o[k] = v; } if (o.lane !== undefined) o.lane = Math.max(0, Math.min(LANES - 1, o.lane | 0)); if (o.e === 'charge' && !UNITS[o.id]) ok = false; if (o.e === 'melee' && !o.t) ok = false; if (ok && !(/^(hit|die|spawn|fire|melee|miss|wall|cross|throw|leap|rebuke|burrow|sling)$/.test(o.e) && !o.u)) { if (o.e === 'die') o.u.hp = 0; this.ev.push(o); } }
      if (m.o) this.over = { win:!!m.o.win, why:'' }; }
    for (const u of this.units) { u.tx += u.v * dt; const go = (u.tx - u.x) * Math.min(1, dt * 11); u.x += go; if (u.move > .01) u.walk += Math.abs(go) * .115; u.atk += dt; u.hitT = Math.max(0, u.hitT - dt); u.jump = Math.max(0, u.jump - dt); u.stag = Math.max(0, u.stag - dt); u.age += dt; }
    for (const p of this.planes) { p.x += p.dir * p.d.speed * dt; p.walk += dt * 60; } this.planes = this.planes.filter(p => (p.x - W / 2) * p.dir < W / 2 + 280);
    for (const q of this.shots) q.x += q.dir * q.v * dt; this.shots = this.shots.filter(q => q.x > -40 && q.x < 1040 && (q.k === 'bolt' || (q.tx - q.x) * q.dir > -8));
  }
  return me;
})();
document.addEventListener('visibilitychange', () => { if (!document.hidden) net.wake(); });
addEventListener('pagehide', () => net.bye());
