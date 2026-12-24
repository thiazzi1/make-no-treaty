// Two players, one screen. Left player: WASD, Space, Q. Right player: arrows, Enter, Shift. Or tap your own half.
const duel = (() => {
  const P = () => V.P, list = p => (p ? V.o.right : V.o.left).units;
  function cards() {
    const mine = net.live ? [net.side] : [0, 1]; V.sel = null; V.P = [0, 1].map(p => ({ sel:list(p)[0], lane:2, queue:null })); $('cards').classList.add('duel'); $('cards').classList.toggle('solo', net.live);
    $('cards').innerHTML = mine.map(p => `<div class="half" data-p="${p}">${list(p).map(id => `<button class="card${UNITS[id].apart ? ' apart' : ''}" data-u="${id}" title="${UNITS[id].name}"><div class="fill"></div><img ${p && !/^(van|strafe)$/.test(id) ? 'class="flip"' : ''} src="${icon(id)}" alt="">${B.side[p].left[id] !== undefined ? '<em></em>' : ''}<span>${UNITS[id].tag}</span></button>`).join('')}<button class="card act"><div class="fill"></div><span>Charge</span></button></div>`).join('');
    $('cards').querySelectorAll('.card').forEach(b => { b.oncontextmenu = e => e.preventDefault(); b.onpointerdown = e => { e.preventDefault(); const p = +b.parentNode.dataset.p; b.dataset.u ? pick(p, b.dataset.u) : charge(p); }; });
  }
  function pick(p, id) { P()[p].sel = id; P()[p].queue = null; Sound.sfx('select-unit', { v:.7, pan:p ? .6 : -.6 }); }
  function send(p, l) { if (B.over || V.paused) return; const q = P()[p]; q.lane = l; if (net.live && !net.host) { if (B.side[p].left[q.sel] === 0) return Sound.sfx('denied'); q.queue = { id:q.sel, lane:l }; Sound.sfx('tap', { v:.6 }); return net.cmd('send', { id:q.sel, l }); } if (B.side[p].left[q.sel] === 0) return Sound.sfx('denied', { pan:p ? .6 : -.6 }); q.queue = B.deploy(p, q.sel, l) ? null : { id:q.sel, lane:l }; if (q.queue) Sound.sfx('tap', { v:.6 }); }
  function charge(p) { if (B.over || V.paused) return; if (net.live && !net.host) { if (B.side[p].kills < B.chargeNeed(p)) return Sound.sfx('denied'); return net.cmd('charge', { id:P()[p].sel }); } if (!B.charge(p, P()[p].sel)) Sound.sfx('denied', { pan:p ? .6 : -.6 }); }
  function orders() { if (net.live && !net.host) return; P().forEach((q, p) => { if (q.queue && B.ready(p, q.queue.id)) { B.deploy(p, q.queue.id, q.queue.lane); q.queue = null; } }); }
  const tap = (x, l) => send(net.live ? net.side : x > V.w / 2 ? 1 : 0, l);
  function key(e) {
    const k = e.key.toLowerCase(), step = (p, d) => { const U = list(p), i = U.indexOf(P()[p].sel); pick(p, U[(i + d + U.length) % U.length]); }, lane = (p, d) => { const q = P()[p]; q.lane = Math.max(0, Math.min(LANES - 1, q.lane + d)); };
    if (net.live) { const p = net.side; if (k === 'w' || k === 'arrowup') lane(p, -1); else if (k === 's' || k === 'arrowdown') lane(p, 1); else if (k === 'a' || k === 'arrowleft') step(p, -1); else if (k === 'd' || k === 'arrowright') step(p, 1); else if (k === ' ' || k === 'enter') { if (!e.repeat) send(p, P()[p].lane); } else if (k === 'q' || e.code === 'ShiftRight') charge(p); else if (k === 'p' || k === 'escape') pause(); else return false; return true; }
    if (k === 'w') lane(0, -1); else if (k === 's') lane(0, 1); else if (k === 'a') step(0, -1); else if (k === 'd') step(0, 1); else if (k === ' ' || k === 'e') { if (!e.repeat) send(0, P()[0].lane); } else if (k === 'q') charge(0);
    else if (k === 'arrowup') lane(1, -1); else if (k === 'arrowdown') lane(1, 1); else if (k === 'arrowleft') step(1, -1); else if (k === 'arrowright') step(1, 1); else if (k === 'enter') { if (!e.repeat) send(1, P()[1].lane); } else if (e.code === 'ShiftRight' || k === '/') charge(1); else if (k === 'p' || k === 'escape') pause(); else return false; return true;
  }
  function draw(c) {
    const s = V.s; P().forEach((q, p) => { if (B.over || net.live && p !== net.side) return; const y = V.hz + V.lh * q.lane, ok = B.ready(p, q.sel), g = c.createLinearGradient(p ? V.w : 0, 0, V.w / 2, 0), a = ok ? .24 : .1, x = p ? V.w - 5 : 5, d = p ? -1 : 1; g.addColorStop(0, p ? `rgba(150,205,255,${a})` : `rgba(255,222,130,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(p ? V.w / 2 : 0, y, V.w / 2, V.lh);
      poly(c, [[x, y + V.lh * .32],[x + d * 15 * s, y + V.lh * .52],[x, y + V.lh * .72]], ok ? (p ? '#9fd4ff' : '#ffd65c') : 'rgba(240,236,223,.5)');
      if (q.queue) { const f = frame(q.queue.id, 's', 0, p, s * V.d); c.globalAlpha = .42; c.drawImage(f.c, (p ? V.w - 34 * s : 34 * s) - f.ax / V.d, Y(q.queue.lane) - f.ay / V.d, f.c.width / V.d, f.c.height / V.d); c.globalAlpha = 1; } });
  }
  function hud() {
    $('cards').querySelectorAll('.half').forEach(h => { const p = +h.dataset.p, S = B.side[p]; h.querySelectorAll('.card').forEach(b => { const id = b.dataset.u; if (!id) { b.firstChild.style.height = S.kills / B.chargeNeed(p) * 100 + '%'; b.classList.toggle('ready', S.kills >= B.chargeNeed(p)); return; } const n = S.left[id]; b.firstChild.style.height = Math.min(1, B.meter(p, id) / UNITS[id].muster) * 100 + '%'; b.classList.toggle('ready', B.ready(p, id)); b.classList.toggle('sel', id === P()[p].sel); b.classList.toggle('out', n === 0); if (n !== undefined) b.querySelector('em').textContent = n; }); });
  }
  const KEYS = 'Left player: W and S choose a lane, A and D a unit, Space sends, Q charges. Right player: arrow keys, Enter sends, right Shift charges. Or tap a card and then a lane on your own half.';
  let score = [0, 0];
  function begin(again) {
    if (!again) score = [0, 0]; const side = f => ({ units:FACTIONS[f].roster, mods:{}, plenty:1, rate:1.15 * EVEN[f] }), nm = [FACTIONS[SK.me].name, FACTIONS[SK.foe].name];
    fight({ duel:1, type:SK.kind, time:120, scene:SK.scene, ground:SKGROUND[SK.scene], cover:SKCOVER[SK.scene] || ['wall','log','rock'], left:side(SK.me), right:side(SK.foe) }, { tip:SK.kind === 'flags' ? 'Hold more flags than the other one.' : 'Get your people off the far edge to push the bar.', track:THEME[SK.me], quit:() => show('title'), done:b => { const w = b.over.win ? 0 : 1; score[w]++; Sound.sfx('cheer'); honour('duel'); takeHonours();
      dialog(`<h2>${w ? 'Right' : 'Left'} side wins</h2><p>${nm[w]} carried the day. ${score[0] + score[1] > 1 ? `That makes it ${score[0]} to ${score[1]}.` : 'Shake hands.'}</p><div class="sums"><span>Left stopped</span><b>${b.side[1].lost}</b><span>Right stopped</span><b>${b.side[0].lost}</b></div>`, [['Rematch', () => begin(1)], ['Swap sides', () => { [SK.me, SK.foe] = [SK.foe, SK.me]; score.reverse(); begin(1); }], ['Change armies', () => skirmish()], ['Menu', () => show('title')]]); } });
  }
  return { cards, orders, tap, send, key, draw, hud, begin, KEYS };
})();
