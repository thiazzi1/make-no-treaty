// The rules. One device (the host) runs this for everybody. It never touches the screen, so it can also be tested on its own.
const RULES = { speed:172, sight:330, beastSight:390, darkSight:125, reach:74, killReach:78, cool:24, sab:28, boiler:45, bellWait:15, meet:45, voteAfter:4, jobs:6, max:10, looks:16, gate:120, raidFirst:32, raidGap:42, raidLen:34, shot:.24, nade:13, help:30, arrestAfter:20, face:15, faceCool:35, hiss:.36 };
const PERKS = { deputy:['The Deputy','You can make one arrest. Get it right and the Fleshwalker is gone. Get it wrong and you lose your badge and your vote.'], nurse:['The Nurse','Once a round, you can bring somebody round, if you reach them within half a minute.'], watch:['The Night Watchman','Your lantern is better than most. You see further, and the dark hardly bothers you.'] };
// Things to call out while walking about. People get the first six; the computer villagers use the rest.
const CRIES = ['Follow me','Help!','Hello','Keep away from me','Stick together','It wasn\'t me','Coming','Evening','All right?','Mind the goat','Have you seen my torch?','Lovely night for it','Fine. I\'ll go','Is that you?','On my way'], MINE = 6;
const FOES = [{ hp:1, time:15, hit:4 },{ hp:2, time:13, hit:5 },{ hp:2, time:8.5, hit:6 },{ hp:6, time:10, hit:11 }]; // levy, warrior, demoniac, fleshwalker: shots to stop, seconds to reach the wall, damage
const FOLK = ['Dennis','Barbara','Colin','Maureen','Keith','Graham','Pat','Trevor','Wendy','Derek','Norman','Janet','Clive','Hazel','Malcolm','Jean'];
const dist2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
// A look is figure.coat.hat.hatcolour.skin.carrying, where 0 means "as the figure comes". Checked here because it arrives from other people's devices.
const LOOKN = [16, 13, 12, 11, 8, 8], cleanLook = l => { const a = String(l ?? '').split('.'), o = LOOKN.map((n, i) => { const v = parseInt(a[i], 10); return v >= 0 && v < n ? v : 0; }); while (o.length > 1 && !o[o.length - 1]) o.pop(); return o.join('.'); };
class Game {
  constructor(o = {}) { this.rnd = o.rnd || Math.random; this.size = o.size || 8; this.beasts = o.beasts || 0; this.seats = []; this.phase = 'lobby'; this.t = 0; this.rosV = 1; this.round = 0; this.raids = 0; this.opt = { meet:RULES.meet, raids:1, jobs:RULES.jobs, perks:1, faces:1, who:0, ...(o.opt || {}) }; this.clearRound(); }
  save() { const { rnd, ev, ...o } = this; return JSON.parse(JSON.stringify(o)); }
  static load(o) { const g = Object.assign(new Game(), o); g.ev = []; g.rosV = (g.rosV || 0) + 1; return g; } // another player's device can pick up exactly where this one stopped
  clearRound() { this.bodies = []; this.sabo = null; this.sabWait = 0; this.bellT = RULES.bellWait; this.log = []; this.ev = []; this.meet = null; this.out = null; this.over = null; this.clock = 0; this.done = 0; this.need = 1; this.valves = [0, 0]; this.raid = null; this.raidT = RULES.raidFirst; this.awards = []; this.fell = 0; this.tale = []; this.cat = null; }
  record(t) { this.tale.push([Math.round(this.clock), t]); } // what really happened, shown when the round is over
  where(r) { return r === 'path' ? 'in an alley' : `in the ${Town.roomName(r).replace(/^The /, '')}`; }
  pick(a) { return a[Math.floor(this.rnd() * a.length)]; }
  shuffle(a) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  // ---------- seats ----------
  freeLook(want, self) { // people can look however they like, but not exactly like somebody else
    const used = this.seats.filter(s => s !== self).map(s => s.look); if (want === -1) { const figs = used.map(l => parseInt(l, 10)); return String(this.pick([...Array(RULES.looks).keys()].filter(i => !figs.includes(i)))); }
    let l = cleanLook(want); for (let k = 1; used.includes(l) && k < LOOKN[1]; k++) { const a = l.split('.'); a[1] = (+(a[1] || 0) + 1) % LOOKN[1]; l = cleanLook(a.join('.')); } return l; }
  freeName(n) { n = String(n || 'Somebody').replace(/[<>&"]/g, '').trim().slice(0, 12) || 'Somebody'; let m = n, k = 2; while (this.seats.some(s => s.name.toLowerCase() === m.toLowerCase())) m = n.slice(0, 10) + ' ' + k++; return m; }
  humans() { return this.seats.filter(s => s.token && !s.gone).length; }
  sit(token, name, look) { // returns the seat number, or -1 if there is no room
    const same = String(name || '').trim().slice(0, 12).toLowerCase(); let back = this.seats.findIndex(s => s.token && s.token === token); if (back < 0 && same) back = this.seats.findIndex(s => s.token && s.bot && s.name.toLowerCase() === same); if (back >= 0) { Object.assign(this.seats[back], { token, bot:false }); this.rosV++; return back; }
    if (this.phase === 'lobby') { if (this.seats.length >= RULES.max) return -1; const L = this.freeLook(look); this.seats.push(this.blank({ token, name:this.freeName(name), look:L, bot:false })); this.size = Math.max(this.size, this.seats.length); this.rosV++; return this.seats.length - 1; }
    // a game is under way: take over from one of the computer villagers
    const i = this.room(); if (i < 0) return -1; const s = this.seats[i]; s.token = token; s.bot = false; const n = this.freeName(name); if (s.alive) this.note(`${n} has taken over from ${s.name}.`); s.name = n; s.tp++; this.rosV++; return i;
  }
  room() { // the best place for somebody new: a living computer villager, then somebody who left, then a ghost until the next round
    if (this.phase === 'lobby') return this.seats.length < RULES.max ? this.seats.length : -1; const f = t => this.seats.findIndex(t); for (const t of [s => !s.token && s.alive && !s.beast, s => !s.token && s.alive, s => s.token && s.bot && s.gone && s.alive, s => !s.token && !s.known, s => !s.token || s.bot && s.gone]) { const i = f(t); if (i >= 0) return i; } return -1; }
  leave(i) { const s = this.seats[i]; if (!s) return; if (this.phase === 'lobby') { this.seats.splice(i, 1); this.rosV++; return true; } s.bot = true; this.wake(s); this.rosV++; return false; }
  blank(o) { return { beast:false, alive:true, x:0, y:0, f:1, m:0, jobs:[], cool:0, form:0, face:-1, faceT:0, faceC:20, hole:-1, bells:1, shotAt:-9, shotN:0, nadeAt:-99, lastSay:-9, cry:null, perk:null, used:false, badge:true, st:{ jobs:0, kills:0, right:0, wrong:0, said:0, dist:0, fell:0 }, tp:0, ai:null, wins:0, games:0, ...o }; }
  // ---------- a round ----------
  start() {
    this.clearRound(); this.seats = this.seats.filter(s => s.token && !(s.bot && s.gone)); while (this.seats.length < Math.max(4, this.size)) { const n = this.pick(FOLK.filter(n => !this.seats.some(s => s.name.toLowerCase() === n.toLowerCase()))); this.seats.push(this.blank({ token:null, name:n, look:this.freeLook(-1), bot:true })); }
    const n = this.seats.length, k = Math.min(this.beasts || (n >= 9 ? 2 : 1), n >= 7 ? 2 : 1), L = this.draw(); this.cool = k > 1 ? { 7:75, 8:72, 9:78, 10:50 }[n] || 50 : { 4:64, 5:64, 6:35, 7:24, 8:14, 9:20, 10:18 }[n] || 26; this.seats.forEach((s, i) => Object.assign(s, this.blank({ token:s.token, name:s.name, look:s.look, bot:s.bot, tp:s.tp, beast:L.indexOf(i) < k, cool:20, known:true, wins:s.wins || 0, games:s.games || 0 })));
    if (this.opt.perks) { const V = this.shuffle(this.seats.filter(s => !s.beast)), P = this.shuffle(Object.keys(PERKS)); for (let i = 0; i < (n >= 8 ? 3 : n >= 6 ? 2 : 1); i++) if (V[i]) V[i].perk = P[i]; }
    const ids = Object.keys(Town.JOBS); this.seats.forEach(s => { s.jobs = this.dealJobs(ids); this.wake(s); }); this.need = this.seats.filter(s => !s.beast).length * this.opt.jobs; this.done = 0; this.gather(); this.round++; this.rosV++; this.phase = 'show'; this.t = 6;
  }
  draw() { // who might be a Fleshwalker, most likely first: real people more often than computers, and seldom the same person twice running
    const real = s => s.token && !s.bot, any = this.seats.some(real); return this.seats.map((s, i) => [i, Math.pow(this.rnd(), 1 / ((real(s) ? this.opt.who ? 1e3 : 2.2 : 1) * (s.beast && !(any && this.opt.who && !real(s)) ? .3 : 1)))]).sort((a, b) => b[1] - a[1]).map(e => e[0]); }
  dealJobs(ids) { const L = this.shuffle(ids), far = L.filter(id => Town.JOBS[id][4]).slice(0, 1), J = [...far, ...L.filter(id => !Town.JOBS[id][4])].slice(0, this.opt.jobs); return this.shuffle(J).map(id => ({ id, done:false, st:0 })); }
  wake(s) { s.ai = { goal:null, wait:0, look:this.rnd() * .3, seen:{}, saw:{}, sus:this.seats.map(() => this.rnd() * .12), with:{}, ready:0, say:[], vote:0, wrong:{} , brain:.6 + this.rnd() * .4 }; }
  gather() { const L = this.seats.filter(s => s.alive); this.seats.forEach(s => { const i = L.indexOf(s), a = i / Math.max(1, L.length) * Math.PI * 2; if (i >= 0) { s.x = Town.BELL[0] + Math.cos(a) * 125; s.y = Town.BELL[1] - 70 + Math.sin(a) * 90; if (!Town.free(s.x, s.y)) { s.x = Town.BELL[0]; s.y = Town.BELL[1] + 30; } } s.hole = -1; s.form = 0; if (s.face >= 0) { s.face = -1; s.faceC = RULES.faceCool; } s.m = 0; s.tp++; }); }
  note(t) { this.log.push({ i:-1, t }); }
  emit(e) { this.ev.push(e); }
  alive(b) { return this.seats.filter(s => s.alive && (b === undefined || s.beast === b)); }
  sight(s) { const w = s.perk === 'watch'; return s.beast ? RULES.beastSight : w ? (this.sabo && this.sabo.k === 'lights' ? 270 : 420) : this.sabo && this.sabo.k === 'lights' ? RULES.darkSight : RULES.sight; }
  canSee(s, q) { return q.hole < 0 && Town.sees(s.x, s.y, q.x, q.y, this.sight(s)); }
  step(dt) {
    this.clock += dt; if (this.phase === 'lobby' || this.phase === 'over') return;
    if (this.phase === 'show') { if ((this.t -= dt) <= 0) this.phase = 'play'; return; }
    if (this.phase === 'meet') return this.stepMeet(dt);
    if (this.phase === 'out') { if ((this.t -= dt) <= 0) { this.out = null; if (!this.check()) { this.phase = 'play'; this.bellT = RULES.bellWait; this.seats.forEach(s => { if (s.beast) s.cool = Math.max(s.cool, 18); if (s.ai) { s.ai.goal = null; s.ai.cat = undefined; s.ai.with = {}; s.ai.ready = 0; } }); } } return; }
    this.bellT = Math.max(0, this.bellT - dt); this.sabWait = Math.max(0, this.sabWait - dt); this.valves = this.valves.map(v => Math.max(0, v - dt));
    if (this.sabo && this.sabo.k === 'boiler' && (this.sabo.t -= dt) <= 0) return this.finish('beasts', 'The boiler went up, and took the canteen with it.');
    this.stepRaid(dt); if (this.phase !== 'play') return; this.stepCat(dt);
    for (const s of this.seats) { s.form = Math.max(0, s.form - dt); if (s.beast && s.alive && s.hole < 0) s.cool = Math.max(0, s.cool - dt); s.faceC = Math.max(0, s.faceC - dt); if (s.face >= 0 && (s.faceT -= dt) <= 0) this.unface(s); }
    for (const s of this.seats) { if (s.bot && this.phase === 'play') this.think(s, dt); } if (this.phase === 'play') this.check();
  }
  check() {
    if (this.over) return true; const b = this.alive(true).length, v = this.alive(false).length;
    if (!b) return this.finish('village', 'Every Fleshwalker has been found.'); if (b >= v) return this.finish('beasts', 'There are not enough villagers left to stop them.'); if (this.done >= this.need) return this.finish('village', 'All the jobs are done, and the sun is coming up.'); return false;
  }
  finish(who, why) { this.over = { who, why }; this.phase = 'over'; this.seats.forEach(s => { s.games++; if ((who === 'beasts') === s.beast) s.wins++; }); this.awards = this.judge(); this.emit({ e:'over', who }); return true; }
  judge() { // a few prizes, one each, real people first
    const S = this.seats, out = [], had = new Set(), P = (t, f, d, min = 1) => { const L = S.map((s, i) => [f(s), i, s.token ? 1 : 0]).filter(e => e[0] >= min && !had.has(e[1])).sort((a, b) => b[2] - a[2] || b[0] - a[0]); if (L[0]) { had.add(L[0][1]); out.push([L[0][1], t, d(L[0][0])]); } }, n = (k, a, b = a + 's') => `${k} ${k === 1 ? a : b}`;
    P('By the Book', s => s.perk === 'deputy' && s.used && s.badge ? 1 : 0, () => 'Arrested the right person, first time.'); P('Bedside Manner', s => s.perk === 'nurse' && s.used ? 1 : 0, () => 'Brought somebody back from the brink.');
    P('Worst Neighbour', s => s.st.kills, k => `Got through ${n(k, 'person', 'people')}.`); P('Best on the Wall', s => s.shotN, k => `Stopped ${n(k, 'raider')}.`, 4); P('Nose for It', s => s.beast ? 0 : s.st.right, k => `Voted for a Fleshwalker ${k === 1 ? 'when it counted' : k + ' times'}.`);
    P('Appalling Judge of Character', s => s.beast ? 0 : s.st.wrong, k => `Voted for ${n(k, 'innocent person', 'innocent people')}.`); P('First Out', s => s.st.fell === 1 ? 1 : 0, () => 'Hardly had time to put the kettle on.'); P('Employee of the Month', s => s.beast ? 0 : s.st.jobs, k => `Finished ${n(k, 'job')}.`, 3); P('Could Not Be Stopped', s => s.st.said, k => `Spoke ${n(k, 'time')}.`, 4); P('Stretched Their Legs', s => s.st.dist / 60, k => `Walked ${Math.round(k * 10) / 10 > 99 ? 'a very long way' : Math.round(k * 1.4) + ' metres'}.`, 40); return out.slice(0, 5); }
  // ---------- raids on the wall ----------
  stepRaid(dt) {
    if (!this.raid) { if (this.opt.raids && !(this.sabo && this.sabo.k === 'boiler') && (this.raidT -= dt * (this.opt.raids === 2 ? 1.8 : 1)) <= 0) { const n = this.alive().length; this.raid = { g:Math.floor(this.rnd() * 2), hp:RULES.gate, t:0, f:[], n:0, total:Math.round(9 + n * 2 + this.seats.filter(s => s.token && !s.bot && s.alive).length * 5), next:4 }; this.raids++; this.emit({ e:'raid', g:this.raid.g }); this.seats.forEach(s => { if (s.ai && s.ai.goal && !/tell|chase|burrow|fix/.test(s.ai.goal.k)) s.ai.goal = null; }); } return; }
    const R = this.raid; R.t += dt;
    if (R.n < R.total && (R.next -= dt) <= 0) { const p = R.n / R.total, r = this.rnd(), k = R.n === R.total - 1 ? 3 : p < .3 ? (r < .8 ? 0 : 1) : p < .65 ? (r < .45 ? 0 : r < .8 ? 1 : 2) : (r < .25 ? 0 : r < .6 ? 1 : r < .93 ? 2 : 3); R.f.push({ n:++R.n, k, x:.1 + this.rnd() * .8, d:1, hp:FOES[k].hp, w:0 }); R.next = this.rnd() < .4 ? .15 : RULES.raidLen / R.total * (.8 + this.rnd() * 1.6); }
    for (const f of R.f) { if (f.d > 0) f.d = Math.max(0, f.d - dt / FOES[f.k].time); else if ((f.w -= dt) <= 0) { f.w = 1.3; R.hp -= FOES[f.k].hit; this.emit({ e:'gate', g:R.g }); } }
    if (R.hp <= 0) { // they get in, wreck a few things and leave
      const L = []; this.seats.forEach(s => { if (!s.beast) s.jobs.forEach(j => j.done && L.push(j)); }); const lost = this.shuffle(L).slice(0, 3); lost.forEach(j => { j.done = false; this.done--; }); this.endRaid(); this.record('Raiders got over the wall.'); this.emit({ e:'raidend', win:0, n:lost.length }); return; }
    if (R.n >= R.total && !R.f.length) { this.done = Math.min(this.need, this.done + 2); this.endRaid(); this.record('The village saw off a raid.'); this.emit({ e:'raidend', win:1 }); }
  }
  endRaid() { this.raid = null; this.raidT = RULES.raidGap + this.rnd() * 20; }
  atGate(s, r = 120) { return this.raid && Math.hypot(s.x - Town.GATES[this.raid.g][1], s.y - Town.GATES[this.raid.g][2]) < r; }
  shoot(s, n) { if (!this.atGate(s, 170) || this.clock - (s.shotAt || -9) < RULES.shot * .7) return; s.shotAt = this.clock; const R = this.raid, i = R.f.findIndex(f => f.n === n); this.emit({ e:'shot', x:s.x, y:s.y, i:this.seats.indexOf(s) }); if (i >= 0 && --R.f[i].hp <= 0) { R.f.splice(i, 1); s.shotN = (s.shotN || 0) + 1; } }
  nade(s, x, d) { if (!this.atGate(s, 170) || this.clock - s.nadeAt < RULES.nade) return; s.nadeAt = this.clock; x = Math.max(0, Math.min(1, +x || 0)); d = Math.max(0, Math.min(1, +d || 0)); const R = this.raid; this.emit({ e:'nade', x, d, sx:s.x, sy:s.y }); R.f = R.f.filter(f => { if (Math.abs(f.x - x) < .19 && Math.abs(f.d - d) < .2) f.hp -= 3; if (f.hp <= 0) s.shotN++; return f.hp > 0; }); }
  arrest(s, v) { if (s.perk !== 'deputy' || s.used || !v || !v.alive || v === s || v.hole >= 0 || this.clock < RULES.arrestAfter || dist2(s, v) > RULES.killReach * 1.5) return; s.used = true; const by = this.seats.indexOf(s), i = this.seats.indexOf(v); this.record(`${s.name} arrested ${v.name}, ${v.beast ? 'and was right' : 'and was wrong'}.`); this.seats.forEach(q => { if (q.ai) q.ai.sus[i] = 0; }); if (v.beast) { v.alive = false; v.known = false; v.face = -1; v.m = 0; v.st.fell = ++this.fell; } else s.badge = false; this.emit({ e:'arrest', by, i, ok:v.beast ? 1 : 0 }); if (this.phase === 'play') this.check(); }
  help(s) { if (s.perk !== 'nurse' || s.used) return; const k = this.bodies.findIndex(b => Math.hypot(b.x - s.x, b.y - s.y) < 110 && this.clock - b.t < RULES.help && !this.seats[b.i].beast); if (k < 0) return; const b = this.bodies.splice(k, 1)[0], v = this.seats[b.i]; s.used = true; this.record(`${s.name} brought ${v.name} round.`); Object.assign(v, { alive:true, x:b.x, y:b.y, form:0, hole:-1 }); v.tp++; if (v.bot) { if (!v.ai) this.wake(v); v.ai.saw[v.killer] = { what:'change', room:Town.roomAt(b.x, b.y) }; v.ai.goal = null; } this.emit({ e:'help', i:b.i, by:this.seats.indexOf(s), x:b.x, y:b.y }); }
  // Gerald the cat. He wanders about, and he can usually tell when somebody isn't themselves. Usually.
  stepCat(dt) {
    const c = this.cat || (this.cat = { x:36 * 40, y:23 * 40, f:1, m:0, h:-9, wait:3, next:9, to:null, run:0 }); c.run = Math.max(0, c.run - dt); c.m = 0;
    if (c.to) { const o = c.x, l = (c.run ? 210 : 74) * dt, [x, y] = Town.step(c.x, c.y, c.to.x, c.to.y, l); c.stuck = Math.hypot(x - c.x, y - c.y) < l * .25 ? (c.stuck || 0) + dt : 0; c.m = 1; if (Math.abs(x - o) > .2) c.f = x > o ? 1 : -1; c.x = x; c.y = y; if (c.stuck > 1 || Math.hypot(c.to.x - x, c.to.y - y) < 46) { c.to = null; c.wait = 3 + this.rnd() * 6; } } else if ((c.wait -= dt) <= 0) c.to = this.spot();
    if ((c.next -= dt) > 0) return; c.next = 1; const s = this.seats.filter(q => q.alive && q.hole < 0 && dist2(q, c) < 105 && Town.sees(q.x, q.y, c.x, c.y, 200)).sort((a, b) => dist2(a, c) - dist2(b, c))[0]; if (!s) return; c.next = 6 + this.rnd() * 3; if (this.rnd() > (s.beast ? RULES.hiss : RULES.hiss / 6)) return;
    c.h = this.clock; c.run = 3.2; c.f = s.x > c.x ? 1 : -1; c.to = null; c.wait = 1; c.next = 14; this.record(`Gerald hissed at ${s.name}${s.beast ? '' : ', for no reason'}.`); this.emit({ e:'hiss', x:Math.round(c.x), y:Math.round(c.y) }); const n = this.as(s); for (const q of this.seats) if (q !== s && q.alive && q.ai && !q.beast && Town.sees(q.x, q.y, c.x, c.y, this.sight(q))) q.ai.cat = n;
  }
  // ---------- things people do ----------
  act(i, a) {
    const s = this.seats[i]; if (!s || !a) return; const near = (x, y, r = RULES.reach) => Math.hypot(s.x - x, s.y - y) <= r;
    if (a.k === 'say') return this.say(s, a); if (a.k === 'vote') return this.vote(s, a.to); if (a.k === 'look') { if (this.phase === 'lobby') { s.look = this.freeLook(a.v, s); this.rosV++; } return; }
    if (this.phase !== 'play') return;
    if (a.k === 'pos') { if (s.hole >= 0 || a.tp !== s.tp) return; const x = +a.x, y = +a.y; if (!(x > 0 && y > 0)) return; if (s.alive && (Town.solid(x, y) || Math.hypot(x - s.x, y - s.y) > 260)) { s.tp++; return; } s.st.dist += Math.min(60, Math.hypot(x - s.x, y - s.y)); s.x = x; s.y = y; s.f = a.f < 0 ? -1 : 1; s.m = a.m ? 1 : 0; return; }
    if (a.k === 'job') { const j = s.jobs.find(j => j.id === a.id && !j.done), J = j && Town.jobAt(j.id, j.st); if (j && near(J[1], J[2], 110) && !s.beast) { if (Town.JOBS[j.id][4] && !j.st) { j.st = 1; this.emit({ e:'job', i }); return; } j.done = true; this.done++; s.st.jobs++; this.emit({ e:'job', i }); } return; }
    if (a.k === 'fix') return this.fix(s, a.v | 0);
    if (!s.alive) return; if (a.k === 'cry') { const n = a.n | 0; if (n >= 0 && n < MINE) this.cry(s, n); return; }
    if (a.k === 'shoot') return this.shoot(s, a.n | 0); if (a.k === 'nade') return this.nade(s, a.x, a.d); if (a.k === 'arrest') return this.arrest(s, this.seats[a.to]); if (a.k === 'help') return this.help(s);
    if (a.k === 'report') { const b = this.bodies.find(b => near(b.x, b.y, 110)); if (b) this.call(s, b); }
    if (a.k === 'bell' && s.bells && !this.bellT && !(this.sabo && this.sabo.k === 'boiler') && near(...Town.BELL, 130)) { s.bells--; this.call(s, null); }
    if (!s.beast) return;
    if (a.k === 'kill') this.kill(s, this.seats[a.to]);
    if (a.k === 'dig') { if (s.hole >= 0) { this.dig(s, -1); } else { const h = Town.HOLES.findIndex(h => near(h.x, h.y)); if (h >= 0) this.dig(s, h); } }
    if (a.k === 'tunnel' && s.hole >= 0) { s.hole = Town.HOLES[s.hole].to; s.x = Town.HOLES[s.hole].x; s.y = Town.HOLES[s.hole].y; }
    if (a.k === 'sab') this.sabotage(a.w); if (a.k === 'face') this.borrow(s, a.to | 0);
  }
  cry(s, n) { if (s.hole >= 0 || s.cry && this.clock - s.cry[1] < 1.5) return; s.cry = [n, this.clock]; if (n < MINE) this.called(s, n); }
  // a Fleshwalker can look like somebody else for a little while. Anybody watching sees it happen.
  borrow(s, j) { const q = this.seats[j]; if (!this.opt.faces || !s.beast || !s.alive || s.hole >= 0 || s.face >= 0 || s.faceC > 0 || !q || q === s || q.beast || !q.known) return; this.witness(s, 'turn into somebody else'); s.face = j; s.faceT = RULES.face; this.emit({ e:'face', x:s.x, y:s.y }); }
  unface(s) { s.face = -1; s.faceC = RULES.faceCool; if (s.hole < 0) { this.witness(s, 'stop being somebody else'); this.emit({ e:'face', x:s.x, y:s.y }); } }
  as(s) { return s.face >= 0 ? s.face : this.seats.indexOf(s); } // who they appear to be
  dig(s, h) { const at = h >= 0 ? h : s.hole, H = Town.HOLES[at]; if (h >= 0) this.witness(s, 'go down a hole'); s.hole = h; s.x = H.x; s.y = H.y; if (h < 0) { s.tp++; this.witness(s, 'climb out of the ground'); } this.emit({ e:'dig', x:H.x, y:H.y }); }
  kill(s, v) {
    if (!v || !v.alive || v.beast || s.cool > 0 || s.hole >= 0 || dist2(s, v) > RULES.killReach * 1.5 || !Town.sees(s.x, s.y, v.x, v.y)) return false;
    v.alive = false; v.killer = this.seats.indexOf(s); s.st.kills++; v.st.fell = ++this.fell; v.m = 0; this.bodies.push({ i:this.seats.indexOf(v), x:v.x, y:v.y, f:v.f, t:this.clock }); s.x = v.x; s.y = v.y; s.tp++; s.cool = s.token && !s.bot ? Math.max(20, Math.min(45, this.cool)) : this.cool; s.form = 1.5; { const w = this.seats.filter(q => q !== s && q !== v && q.alive && !q.beast && this.canSee(q, s)).length, r = Town.roomAt(v.x, v.y); this.record(`${s.name}${s.face >= 0 ? `, looking like ${this.seats[s.face].name},` : ''} killed ${v.name} ${this.where(r)}. ${w ? `${['','One person','Two people','Three people','Four people'][w] || 'Everybody'} saw.` : 'Nobody saw.'}`); } this.witness(s, 'change'); this.emit({ e:'kill', i:this.seats.indexOf(v), by:this.seats.indexOf(s), x:v.x, y:v.y }); if (v.ai) v.ai.goal = null; return true;
  }
  witness(s, what) { const n = this.as(s); for (const q of this.seats) if (q !== s && q !== this.seats[n] && q.alive && q.ai && !q.beast && this.canSee(q, s)) q.ai.saw[n] = { what, room:Town.roomAt(s.x, s.y) }; }
  sabotage(k) { if (this.sabo || this.sabWait > 0 || !Town.FIX[k] || (k === 'boiler' && this.raid)) return; this.sabo = { k, t:k === 'boiler' ? RULES.boiler : 0 }; this.valves = [0, 0]; this.emit({ e:'sab', k }); this.seats.forEach(s => { if (s.ai && s.ai.goal && s.ai.goal.k !== 'tell') s.ai.goal = null; }); }
  fix(s, v) { const S = this.sabo; if (!S) return; const F = Town.FIX[S.k], q = F[v]; if (!q || Math.hypot(s.x - q[1], s.y - q[2]) > 110) return; if (S.k === 'boiler') { this.valves[v] = 14; this.emit({ e:'valve' }); if (!(this.valves[0] && this.valves[1])) return; } this.sabo = null; this.sabWait = RULES.sab; this.emit({ e:'fixed' }); }
  // ---------- meetings ----------
  call(s, body) {
    if (this.phase !== 'play') return; this.phase = 'meet'; this.t = this.opt.meet; this.log = []; this.record(body ? `${s.name} found ${this.seats[body.i].name}.` : `${s.name} rang the bell.`); this.meet = { by:this.seats.indexOf(s), body:body ? body.i : -1, room:body ? Town.roomAt(body.x, body.y) : '', votes:{}, accused:{}, claims:[], age:body ? this.clock - body.t : 0 };
    if (this.raid) { this.endRaid(); this.raidT = 14; } else this.raidT = Math.max(this.raidT, 14);
    this.emit({ e:'meet', body:!!body }); if (this.sabo && this.sabo.k !== 'boiler') { } if (this.sabo) { this.sabo = null; this.sabWait = 12; }
    this.seats.forEach(q => { q.last = Town.roomAt(q.x, q.y); }); const fresh = this.seats.filter(q => !q.alive && q.known); fresh.forEach(q => q.known = false); this.meet.dead = fresh.map(q => this.seats.indexOf(q)); this.bodies = []; this.gather(); this.prepare(s, body);
  }
  quiet() { return !this.seats.some(s => s.token && !s.bot && s.alive); } // nobody real is still alive, so don't dawdle
  stepMeet(dt) {
    this.t -= dt; const age = this.opt.meet - this.t;
    for (const s of this.alive()) { if (!s.bot || !s.ai) continue; const q = s.ai.say; if (q.length && age >= q[0].at) { const c = q.shift(); this.speak(s, c); } if (this.meet.votes[this.seats.indexOf(s)] === undefined && age >= s.ai.vote) this.vote(s, this.choose(s)); if (this.phase !== 'meet') return; }
    if (this.t <= 0) this.tally();
  }
  vote(s, to) { const i = this.seats.indexOf(s), M = this.meet; if (this.phase !== 'meet' || !s.alive || !s.badge || M.votes[i] !== undefined || this.opt.meet - this.t < RULES.voteAfter) return; to = Math.round(+to); if (to !== -1 && !(this.seats[to] && this.seats[to].alive)) return; M.votes[i] = to; this.emit({ e:'vote' }); if (this.alive().every(q => !q.badge || M.votes[this.seats.indexOf(q)] !== undefined)) this.tally(); }
  tally() {
    const n = {}; for (const v of Object.values(this.meet.votes)) n[v] = (n[v] || 0) + 1; let best = -1, top = n[-1] || 0, tie = false; for (const k in n) if (+k >= 0) { if (n[k] > top) { best = +k; top = n[k]; tie = false; } else if (n[k] === top) tie = true; }
    for (const i in this.meet.votes) { const v = this.meet.votes[i]; if (v >= 0) this.seats[i].st[this.seats[v].beast ? 'right' : 'wrong']++; }
    if (tie) best = -1; if (best >= 0) { const s = this.seats[best]; s.alive = false; s.known = false; s.voted = true; s.st.fell = ++this.fell; if (!s.beast) for (const c of this.meet.claims) if (c.who === best && c.kind === 'saw') this.seats.forEach(q => q.ai && (q.ai.wrong[c.by] = 1)); }
    this.out = { who:best, tie, beast:best >= 0 && this.seats[best].beast, votes:this.meet.votes, left:this.alive(true).length }; this.record(best < 0 ? 'The village voted for nobody.' : `The village sent ${this.seats[best].name} out, and was ${this.seats[best].beast ? 'right' : 'wrong'}.`); this.phase = 'out'; this.t = 4.5; this.emit({ e:'out', who:best });
  }
  say(s, a) { // a person speaking: either a button (claim) or typed words
    if (this.phase !== 'meet' && this.phase !== 'lobby') return; const now = this.clock; if (Math.abs(now - s.lastSay) < .5) return; s.lastSay = now; s.st.said++; const i = this.seats.indexOf(s), who = this.seats[a.who], N = who && who.name;
    if (this.phase === 'meet' && a.q === 'where') { this.put(s, 'Where was everyone?'); if (s.alive) this.asked(); return; }
    if (this.phase === 'meet' && who && (a.q === 'saw' || a.q === 'sus' || a.q === 'ok')) { this.put(s, { saw:`I saw ${N} do it.`, sus:`I don't trust ${N}.`, ok:`${N} was with me.` }[a.q]); if (s.alive) this.heard(i, a.q, a.who); return; }
    const t = String(a.t || '').replace(/\s+/g, ' ').trim().slice(0, 140); if (!t) return; this.put(s, t); if (this.phase !== 'meet' || !s.alive) return; const l = ' ' + t.toLowerCase() + ' ';
    if (/where (was|were|is|are)|where'?s? every/.test(l)) this.asked(); this.seats.forEach((q, j) => { if (j === i || !q.alive || !new RegExp('\\b' + q.name.toLowerCase().replace(/[^a-z0-9 ]/g, '.') + '\\b').test(l)) return; if (/safe|clear|with me|innocent|not (him|her|them)|wasn'?t|isn'?t|trust/.test(l) && !/don'?t trust/.test(l)) this.heard(i, 'ok', j); else if (/saw|seen|watched|caught|chang|hole|burrow|kill/.test(l)) this.heard(i, 'saw', j); else if (/sus|vote|think|it'?s|it was|did it|dodgy|liar|lying|don'?t trust|beast|monster|fleshw/.test(l)) this.heard(i, 'sus', j); });
  }
  put(s, t) { this.log.push({ i:this.seats.indexOf(s), t, g:s.alive || this.phase === 'lobby' ? 0 : 1 }); if (this.log.length > 60) this.log.shift(); this.emit({ e:'say', g:s.alive ? 0 : 1 }); }
  // ---------- what somebody is allowed to know ----------
  view(i) {
    const s = this.seats[i], P = this.phase, dead = s && !s.alive, all = P === 'over', v = { p:P, t:Math.max(0, Math.round(this.t * 10) / 10), i, n:this.round, d:Math.round(this.done / this.need * 1000) / 1000, size:this.size, beasts:this.beasts, h:this.heir ?? -1, o:this.seats.findIndex(q => q.token && q.token === this.host) }; if (!s) return v;
    if (P !== 'lobby') { v.role = s.beast ? 1 : 0; v.al = s.alive ? 1 : 0; v.jobs = s.jobs.map(j => [j.id, j.done ? 1 : 0, j.st]); v.tp = s.tp; v.at = [Math.round(s.x), Math.round(s.y)]; v.bells = s.bells; v.pk = s.perk ? [s.perk, s.used ? 1 : 0, s.perk === 'nurse' ? this.bodies.filter(b => this.clock - b.t < RULES.help && !this.seats[b.i].beast).map(b => b.i) : this.clock < RULES.arrestAfter ? 1 : 0] : null; v.bg = s.badge ? 1 : 0; v.nd = Math.max(0, Math.ceil(RULES.nade - (this.clock - s.nadeAt))); v.see = this.sight(s); v.bellT = Math.ceil(this.bellT); v.sab = this.sabo ? [this.sabo.k, Math.ceil(this.sabo.t), this.valves.map(x => x > 0 ? 1 : 0)] : null;
      v.r = this.raid ? { g:this.raid.g, hp:Math.max(0, Math.round(this.raid.hp / RULES.gate * 100)), left:this.raid.total - this.raid.n + this.raid.f.length, f:this.raid.f.map(f => [f.n, f.k, Math.round(f.x * 100) / 100, Math.round(f.d * 1000) / 1000, f.hp]) } : null;
      v.q = this.seats.map((q, j) => (q.alive ? q.hole < 0 || j === i : dead) ? [j, Math.round(q.x), Math.round(q.y), q.f, q.m, q.form > 0 ? 1 : 0, q.alive ? 1 : 0, ...(q.face >= 0 ? [q.face] : [])] : null).filter(Boolean); if (this.cat) { const c = this.cat; v.ct = [Math.round(c.x), Math.round(c.y), c.f, c.m, this.clock - c.h < 1.6 ? 1 : 0, c.run > 0 ? 1 : 0]; } v.b = this.bodies.map(b => [b.i, Math.round(b.x), Math.round(b.y), b.f]);
      v.cr = this.seats.map((q, j) => q.cry && q.alive && this.clock - q.cry[1] < 3.6 ? [j, q.cry[0]] : null).filter(Boolean); v.kn = this.seats.map((q, j) => q.known ? 1 : 0); if (s.beast || dead || all) v.bs = this.seats.map((q, j) => j).filter(j => this.seats[j].beast && (s.beast || dead || all)); if (s.beast) { v.cool = Math.ceil(s.cool); v.hole = s.hole; v.sw = Math.ceil(this.sabWait); v.fc = this.opt.faces ? [s.face, Math.ceil(s.faceT), Math.ceil(s.faceC)] : null; } }
    if (P === 'meet') { const M = this.meet; v.m = { by:M.by, body:M.body, room:M.room, dead:M.dead, v:Object.keys(M.votes).map(Number), mine:M.votes[i] ?? null, open:this.opt.meet - this.t >= RULES.voteAfter ? 1 : 0 }; }
    if (P === 'meet' || P === 'lobby') v.log = this.log.filter(l => !l.g || dead).slice(-40).map(l => [l.i, l.t, l.g || 0]); if (P === 'out') v.out = this.out; if (all) { v.over = this.over; v.aw = this.awards; v.tl = this.tale.slice(-24); v.pks = this.seats.map(s => s.perk); } return v;
  }
  roster() { return { t:'r', v:this.rosV, s:this.seats.map(s => [s.name, s.look, s.token ? 1 : 0, s.token && s.bot ? 1 : 0, s.wins || 0, s.games || 0]) }; }
}
if (typeof module !== 'undefined') { global.Game = Game; global.RULES = RULES; global.FOLK = FOLK; global.dist2 = dist2; global.cleanLook = cleanLook; global.PERKS = PERKS; module.exports = { Game, RULES }; }
