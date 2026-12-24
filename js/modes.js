// Today's battle (the same for everyone, every day) and the Last Stand (survive as long as you can).
const PLAY_URL = 'https://thiazzi1.github.io/make-no-treaty/', DAY0 = Date.UTC(2026, 11, 23);
const TWISTS = {
  fog:['Thick fog','Nobody can shoot far.'], mud:['Everything is mud','Every lane is a bog.'], snow:['Deep snow','Everyone on foot is slow.'], rush:['Everybody out','Both sides muster much faster.'],
  few:['Short-handed','Each side has only three kinds of unit.'], horn:['Itchy trumpet','A Full Charge takes only eight stops.'], big:['Big day','Each side starts with its largest unit already walking.'], drums:['Careless storage','All the cover is fuel drums.'], slide:['Loose mountain','Avalanches, and plenty of them.'], none:['Fair fight','No tricks today.'],
};
// How strong the enemy is on each of the first 400 days, worked out in advance so that every day is winnable and nobody's phone has to do it.
const DAYK = [.5,.62,.75,.87,1,1.15,1.32,1.55], DAYS = '1771424440455047456365001527571426730743400232434651336360424432267445173245444421230215157504340323551643431745513352753022647403441314367434533104567166173733203414563657633546465525156537325075525224572777653042444125613177621123447544302457301476152303764462215636455144464476677732226207453563037574546334733137274324750566136452210034471660724350514342267757742232234243340432431567346454235575';
const dayNow = () => { const d = new Date(); return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - DAY0) / 864e5) + 1; };
const heavy = f => FACTIONS[f].roster.filter(u => !UNITS[u].flyby).sort((a, b) => UNITS[b].muster - UNITS[a].muster)[0];
const weigh = id => { const d = UNITS[id]; return d.price > 1500 ? .4 : d.muster > 12 ? .8 : d.muster > 7 ? 1.3 : d.muster > 4 ? 2.4 : 5; };
const force = (f, ai, k = 1, list = FACTIONS[f].roster) => ({ units:list, weights:Object.fromEntries(list.map(u => [u, weigh(u)])), mods:{}, plenty:1, rate:1.15 * EVEN[f] * (ai ? .85 : 1) * k, ai });
function today(n = dayNow()) {
  const r = rng(n * 7919 + 17), pickOf = a => a[Math.floor(r() * a.length)]; for (let i = 0; i < 4; i++) r();
  // the Federation and USPS-A arrived on the third day
  const F = Object.keys(FACTIONS).slice(0, n < 3 ? 9 : 99), me = pickOf(F); let foe; do foe = pickOf(F); while (foe === me); const type = pickOf(['field','field','flags','siege','defend']), tw = pickOf(Object.keys(TWISTS));
  const scene = tw === 'snow' ? pickOf(['bavaria','mountain','banff']) : tw === 'slide' ? 'avalanche' : tw === 'fog' ? pickOf(['border','forest','marsh','blackwood']) : pickOf(Object.keys(SKNAME));
  const three = f => { const R = [...FACTIONS[f].roster].sort((a, b) => UNITS[a].muster - UNITS[b].muster); return [R[0], R[1 + Math.floor(r() * (R.length - 2))], R[R.length - 1]]; };
  const ground = { ...(SKGROUND[scene] || {}) }; if (tw === 'fog') ground.fog = 1; if (tw === 'mud') ground.mud = [0, 1, 2, 3, 4]; if (tw === 'slide') ground.avalanche = 1;
  return { n, me, foe, type, tw, scene, ground, cover:tw === 'drums' ? ['drums'] : SKCOVER[scene] || ['wall','log','rock'], mine:tw === 'few' ? three(me) : undefined, theirs:tw === 'few' ? three(foe) : undefined, k:tw === 'rush' ? 1.7 : 1, ek:DAYK[DAYS[n - 1] ?? 4] };
}
const dailyLog = () => { const d = store.get('mnt2-daily') || {}; return d.n === dayNow() ? d : { n:dayNow(), best:0, tries:0, streak:d.n === dayNow() - 1 && d.tries ? d.streak || 1 : 0 }; };
function dailyStrip() { const t = today(), d = dailyLog(); return `<button id="today"><span class="vs"><img src="${icon(FACTIONS[t.me].roster[0])}" alt=""><img class="flip" src="${icon(FACTIONS[t.foe].roster[0])}" alt=""></span><span><b>Today's battle, no. ${t.n}</b>${FACTIONS[t.me].name} v ${FACTIONS[t.foe].name}. ${TWISTS[t.tw][0]}.${d.tries ? ` <em>Best ${d.best.toLocaleString('en-GB')}</em>` : ''}</span></button>`; }
function dailyPage() {
  const t = today(), d = dailyLog(); Sound.music('shop-requisitions'); show('skirmish'); $('skirmish').scrollTop = 0;
  $('skBody').innerHTML = `<h2>Today's battle</h2><p class="from">Number ${t.n}. The same for everyone until midnight.</p><div class="sides big"><div><small>You lead</small><b>${FACTIONS[t.me].name}</b>${foes({ foe:Object.fromEntries((t.mine || FACTIONS[t.me].roster).map(u => [u, 1])) })}</div><div><small>Against</small><b>${FACTIONS[t.foe].name}</b>${foes({ foe:Object.fromEntries((t.theirs || FACTIONS[t.foe].roster).map(u => [u, 1])) })}</div></div><div class="fresh"><b>${TWISTS[t.tw][0]}</b><p>${TWISTS[t.tw][1]} ${TYPE[t.type]}, ${SKNAME[t.scene]}.</p></div><p class="tip">${d.tries ? `Your best today is ${d.best.toLocaleString('en-GB')}, in ${d.tries} ${d.tries === 1 ? 'try' : 'tries'}.${d.streak > 1 ? ` ${d.streak} days in a row.` : ''}` : 'Try as often as you like. Your best score counts.'}</p><div class="row"><button id="skGo">Begin</button><button id="skNo" class="plain">Back</button></div>`;
  $('skBody').onclick = null; $('skGo').onclick = dailyFight; $('skNo').onclick = () => show('title');
}
function dailyFight() {
  const t = today(); fight({ type:t.type, time:t.type === 'siege' ? 130 : t.type === 'defend' ? 90 : 110, wall:t.type === 'siege' ? 1500 : t.type === 'defend' ? 2600 : 0, scene:t.scene, ground:t.ground, cover:t.cover, chargeAt:t.tw === 'horn' ? 8 : 0, rnd:rng(t.n * 104729), left:force(t.me, 0, t.k, t.mine), right:force(t.foe, 1, t.k * t.ek, t.theirs) }, { tip:`${TWISTS[t.tw][0]}. ${TWISTS[t.tw][1]}`, track:THEME[t.me], quit:() => show('title'), done:b => dailyDone(t, b) });
  if (t.tw === 'big') { B.spawn(0, heavy(t.me), 1, true); B.spawn(1, heavy(t.foe), 3, true); }
}
function dailyDone(t, b) {
  const win = b.over.win, held = t.type === 'siege' ? Math.round(100 - b.wall / b.wallMax * 100) : t.type === 'defend' ? Math.round(b.wall / b.wallMax * 100) : Math.round(b.bar), stop = b.side[1].lost * 20, ground = held * 5, spare = win && t.type !== 'defend' ? Math.ceil(b.time) * 8 : 0, prize = win ? 500 : 0, score = stop + ground + spare + prize;
  const d = dailyLog(), rec = score > d.best; if (!d.tries) d.streak = (d.streak || 0) + 1; d.tries++; d.best = Math.max(d.best, score); store.set('mnt2-daily', d); if (win) Sound.sfx('cheer'); judge(b); if (score >= 1500) honour('top'); if (d.streak >= 3) honour('daily'); const H = takeHonours();
  const N = x => x.toLocaleString('en-GB'), msg = `Make No Treaty, battle no. ${t.n}\n${FACTIONS[t.me].name} v ${FACTIONS[t.foe].name}. ${TWISTS[t.tw][0]}.\n${N(d.best)} points in ${d.tries} ${d.tries === 1 ? 'try' : 'tries'}.\n${PLAY_URL}#today`;
  const box = () => dialog(`<h2>${N(score)}${rec && d.tries > 1 ? ', a new best' : ''}</h2><p>${win ? 'Won.' : 'Lost, but it still counts.'} Best today: ${N(d.best)}.</p>${H.length ? `<div class="finds">${honourTags(H)}</div>` : ''}<div class="sums"><span>${b.side[1].lost} stopped</span><b>${N(stop)}</b><span>${{ siege:'Damage to their wall', defend:'Wall left standing' }[t.type] || 'Ground held'}, ${held}%</span><b>${N(ground)}</b>${spare ? `<span>Time to spare</span><b>${N(spare)}</b>` : ''}<span>Victory</span><b>${N(prize)}</b></div>`, [['Try again', dailyFight], ['Share my best', () => share(msg, box)], ['Done', () => show('title')]]); box();
}
function share(msg, back) {
  const shown = t => dialog(`<h2>Share</h2><p>${t}</p><textarea id="shareText" rows="5" readonly>${msg}</textarea>`, [['Done', back]]);
  if (navigator.share && matchMedia('(pointer:coarse)').matches) return navigator.share({ text:msg }).then(back, back); (navigator.clipboard ? navigator.clipboard.writeText(msg) : Promise.reject()).then(() => shown('Copied. Paste it wherever you like.'), () => shown('Select this and copy it.'));
}
// ---------- last stand ----------
const LS = { me:'chesterton', foe:'carnazial' }, mins = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
function standPage(keep) {
  Sound.music('shop-requisitions'); show('skirmish'); const y = keep ? $('skirmish').scrollTop : 0, best = store.get('mnt2-stand') || {}, row = k => `<div class="pick">${Object.keys(FACTIONS).map(x => `<button data-k="${k}" data-v="${x}" aria-pressed="${LS[k] === x}">${FACTIONS[x].name}</button>`).join('')}</div>`;
  $('skBody').innerHTML = `<h2>Last Stand</h2><p class="from">Hold one wall for as long as you can. They keep getting faster.</p><b>You hold it with</b>${row('me')}<b>They bring</b>${row('foe')}<p class="tip">${best[LS.me] ? `Your record with ${FACTIONS[LS.me].name} is ${mins(best[LS.me].t)}, with ${best[LS.me].n} stopped.` : 'No record with this side yet.'}</p><div class="row"><button id="skGo">Begin</button><button id="skNo" class="plain">Back</button></div>`; $('skirmish').scrollTop = y;
  $('skBody').onclick = e => { const b = e.target.closest('[data-k]'); if (b) { LS[b.dataset.k] = b.dataset.v; Sound.sfx('select-unit'); standPage(1); } }; $('skGo').onclick = standFight; $('skNo').onclick = () => show('title');
}
function standFight() {
  const scene = { chesterton:'night', carnazial:'capital', tluwa:'marsh', odinist:'steading', kinfolk:'harbour', blackroot:'blackwood', locals:'town', usa:'highway', canada:'banff', federation:'harbour', uspsa:'highway' }[LS.me];
  fight({ type:'defend', endless:1, wall:2400, scene, cover:SKCOVER[scene] || ['bags','log'], left:force(LS.me, 0, 1.1), right:force(LS.foe, 1, .8) }, { tip:'Hold the wall. Something large arrives every 45 seconds.', track:'siege-night-on-the-wall', quit:() => show('title'), done:b => {
    const best = store.get('mnt2-stand') || {}, old = best[LS.me], rec = !old || b.t > old.t; if (rec) { best[LS.me] = { t:b.t, n:b.side[1].lost }; store.set('mnt2-stand', best); Sound.sfx('cheer'); } judge(b); if (b.t >= 180) honour('stand'); const H = takeHonours();
    const msg = `Make No Treaty, Last Stand\n${FACTIONS[LS.me].name} held out against ${FACTIONS[LS.foe].name} for ${mins(b.t)}, stopping ${b.side[1].lost}.\n${PLAY_URL}`, box = () => dialog(`<h2>${mins(b.t)}</h2><p>${rec ? 'A new record. Somebody should write that down.' : `Your record is ${mins(old.t)}.`}</p>${H.length ? `<div class="finds">${honourTags(H)}</div>` : ''}<div class="sums"><span>Enemies stopped</span><b>${b.side[1].lost}</b><span>Your losses</span><b>${b.side[0].lost}</b></div>`, [['Again', standFight], ['Share it', () => share(msg, box)], ['Change sides', () => standPage()], ['Menu', () => show('title')]]); box(); } });
}
