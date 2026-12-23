// Ranks (from medals), commendations (for doing something notable) and raids (they want it back).
const RANKS = {
  chesterton:[[0,'Volunteer'],[4,'Corporal, acting'],[9,'Sergeant of the Allotments'],[15,'Deputy'],[21,'Deputy, with keys'],[27,"The Sheriff's right hand"],[33,'Defender of the Realm, such as it is']],
  odinist:[[0,'Junior'],[4,'Sworn Brother'],[9,'Keeper of the Good Socks'],[16,'Shield-Captain'],[23,'Hersir'],[30,'Elder'],[36,'Elder, with the comfortable chair']],
};
const medalsOf = g => Object.values(g.stars).reduce((a, n) => a + n, 0);
const rankOf = g => { const L = RANKS[CAMPAIGNS[g.camp].f], n = medalsOf(g); let i = 0; while (L[i + 1] && n >= L[i + 1][0]) i++; return { i, name:L[i][1], next:L[i + 1] && L[i + 1][1], need:L[i + 1] && L[i + 1][0] - n }; };
const rankLine = () => { const r = rankOf(G); return `<p class="rank"><b>${r.name}</b>${r.next ? `${r.need} more ${r.need === 1 ? 'medal' : 'medals'} to ${r.next}` : 'There is nobody left to promote you'}</p>`; };

const HONOURS = {
  island:['Island It Is','Win a battle for Chesterton.'], villain:['Not the Good Guys','Win a battle for the Brotherhood.'],
  none:['Everyone Home for Tea','Win a battle without losing anybody.'], loads:['Lessons Learned: Loads','Lose five battles.'],
  horn:['Subtlety Itself','Use three Full Charges in one battle, and win.'], close:['Cautious Optimism','Win with your wall below a fifth.'],
  sweep:['Get Off My Lawn','Hold 95% of the ground at the end of a battle.'], budget:['Under Budget','Win a campaign battle using only your cheapest unit.'],
  harvest:['Harvest Festival','Stop ten enemies with one Tractor.'], monster:['The Bigger They Are','Stop a Greater Fleshwalker.'],
  sling:['Almost Certainly No Use','Beat the champion with a slingshot in your pocket.'], save:['Magnificent','Buy something that needed saving up for.'],
  raids:['This Is Why We Have a Fence','See off three raids.'], shoal:['Peace, of a Sort','Finish The Shoal.'], brother:['You Should Feel Bad','Finish The Brotherhood.'],
  medals:['Full Drawer','Win every medal in one campaign.'], daily:['Same Time Tomorrow','Play today\'s battle three days running.'], top:['Top of the Parish','Score 1,500 in today\'s battle.'],
  stand:['Somebody Write That Down','Last three minutes in a Last Stand.'], read:['Well Read','Meet everyone in the almanac.'],
};
let won = store.get('mnt2-honours') || {}; const fresh_ = []; // earned in the battle just finished
function honour(id) { if (won[id]) return; won[id] = Date.now(); fresh_.push(id); store.set('mnt2-honours', won); }
function takeHonours() { const L = fresh_.splice(0); return L; }
const honourTags = L => L.map(h => `<span class="hon"><i></i><span><b>${HONOURS[h][0]}</b>${HONOURS[h][1]}</span></span>`).join('');
function judge(b, camp, k) { // k is a region for campaign battles
  const S = b.side[0], win = b.over.win; if (S.felled.greater) honour('monster'); if ((S.stopped.tractor || 0) >= 10) honour('harvest'); if (!b.convoy && !b.wallMax && b.bar >= 95) honour('sweep');
  if (win) { if (!S.lost && S.sent > 2) honour('none'); if (S.charges >= 3) honour('horn'); if (b.type === 'defend' && b.wall < b.wallMax / 5) honour('close'); }
  if (camp) { const c = CAMPAIGNS[camp]; if (win) { honour(camp === 'ngaruqal' ? 'island' : 'villain'); if (Object.keys(S.sentBy).every(u => u === c.start[0]) && !S.charges) honour('budget'); if (k === 'sanctuary' && G.ups.slingshot) honour('sling'); if (k === c.final) honour(camp === 'ngaruqal' ? 'shoal' : 'brother'); if (medalsOf(G) >= c.order.length * 3) honour('medals'); } else { won.lost_ = (won.lost_ || 0) + 1; store.set('mnt2-honours', won); if (won.lost_ >= 5) honour('loads'); } }
  if (Object.keys(FACTIONS).every(f => [...FACTIONS[f].roster, ...(FACTIONS[f].also || [])].every(u => seen.units[u]))) honour('read');
}
const honoursPage = () => { const ids = Object.keys(HONOURS), n = ids.filter(h => won[h]).length; return `<h3>${n} of ${ids.length} commendations</h3><div class="grid">${ids.map(h => `<div class="entry hon ${won[h] ? '' : 'lock'}"><i></i><div><b>${HONOURS[h][0]}</b><p>${HONOURS[h][1]}</p></div></div>`).join('')}</div>`; };

// ---------- raids ----------
const RAIDS = {
  ngaruqal:[["Quartermaster's notes","Somebody's been at the fence at {p}. Could be badgers. We don't have badgers. A minute of noise ought to do it."],["Deputy's report","Torches on the road to {p}, about forty of them, all in step. Badgers don't walk in step."],['The Clarion, stop press',"RAID AT {P}. Residents are asked to stay indoors, and to stop coming out to look."],["Sheriff's briefing","They want {p} back, and I can't say I blame 'em. But we only just got the roof on. Hold that fence one minute and they'll lose heart."]],
  cascadia:[["Assessor's report to the elders","Some former residents of {p} have returned. They appear to be under the impression that it is still theirs."],['Stores ledger, annotated',"{p}: one fence, breached. One set of garden furniture, reclaimed by its previous owners. Kindly prevent any further reclaiming."],['Letter home, unsent',"Hey Mom. They came back to {p} tonight. One of them kept shouting that he just wanted his dog. I hope he gets it. We have to hold the fence though."],['Report to the elders',"Headlights at {p}, nine pairs. The brothers were at supper. The brothers are no longer at supper."]],
};
const RAIDWON = { ngaruqal:"The fence held. The Quartermaster would like to know who left the gate open, and everyone is looking at their shoes.", cascadia:"They have gone back up the valley. Somebody left a dog, who is friendly with everyone and won't say whose side he is on." };
const RAIDRATE = { nakushal:2.5, westwood:.5, uraq:2.1, marshes:1.5, tlaqambara:1.1, terraces:2.4, qarum:.9, ushkal:1.15, qarumbat:1.15, twisp:1.3, leavenworth:1.65, coulee:1.5, snoqualmie:1.5, osoyoos:1.65, kelowna:2, spokane:1.5, nelson:1.8, vancouver:1.5, revelstoke:2.1 };
const raidable = () => C.order.filter(k => has(k) && RAIDRATE[k]);
function raidMaybe() { // after every second win or so, somewhere we hold gets a visit
  G.wins = (G.wins || 0) + 1; const L = raidable(); if (G.raid && has(G.raid.at) && G.wins < G.raid.until) return; G.raid = null;
  if (L.length < 3 || G.wins % 2) return; const at = L[Math.floor(Math.random() * L.length)]; G.raid = { at, n:Math.floor(Math.random() * 4), until:G.wins + 2 };
}
const raidPay = k => Math.round((90 + REG[k].reward * .5) / 10) * 10;
function raidBrief() {
  const k = G.raid.at, q = REG[k], [by, t] = RAIDS[G.camp][G.raid.n % 4]; Sound.sfx('page-turn'); show('brief');
  $('notice').innerHTML = `<h2>Raid on ${q.name}</h2><p class="from">Hold the fence, 60 seconds</p><div class="doc ${paperKind(by)}">${paperTop(by)}<p>${t.replace('{p}', q.name).replace('{P}', q.name.toUpperCase())}</p></div><div class="sides"><div><small>Against you</small>${foes(q)}</div></div><p class="tip">Worth ${raidPay(k)} gold. If it goes badly you lose nothing but the evening.</p><div class="row"><button id="bGo">Turn out the guard</button><button id="bNo" class="plain">Not yet</button></div>`;
  $('brief').scrollTop = 0; $('bGo').onclick = () => raidFight(k); $('bNo').onclick = () => { Sound.sfx('tap'); show('map'); };
}
function raidFight(k) {
  const q = REG[k], ahead = Math.max(0, C.order.filter(has).length - C.order.indexOf(k) - 3); found.length = 0;
  fight({ type:'defend', time:60, wall:1500, scene:q.scene, ground:q.ground, cover:q.cover, left:{ units:G.units, mods:G.ups, rate:PLAYER_RATE }, right:{ units:Object.keys(q.foe), weights:q.foe, rate:RAIDRATE[k] * (1 + ahead * .05) * DIFF[G.diff].rate, ai:1 } }, { gold:1, tip:'Hold the fence for one minute.', track:'siege-night-on-the-wall', quit:() => show('map'), done:b => {
    const win = b.over.win, pay = Math.round(win ? b.gold * .4 + raidPay(k) : b.gold * .4); G.gold += pay; if (win) { G.raid = null; won.raids_ = (won.raids_ || 0) + 1; store.set('mnt2-honours', won); if (won.raids_ >= 3) honour('raids'); Sound.sfx('cheer'); } judge(b); save(); const H = takeHonours();
    dialog(`<h2>${win ? 'Seen off' : 'They got in'}</h2><p>${win ? RAIDWON[G.camp] : 'They took what they came for and went home. No ground lost. You can try again while they are still in the area.'}</p>${H.length ? `<div class="finds">${honourTags(H)}</div>` : ''}<div class="sums"><span>Enemies stopped</span><b>${b.side[1].lost}</b><span>${win ? 'Gold earned' : 'Gold saved'}</span><b>${pay}</b></div>`, win ? [['Back to the map', () => show('map')], ['Visit the shop', () => show('shop')]] : [['Try again', () => raidFight(k)], ['Back to the map', () => show('map')]]); } });
}
