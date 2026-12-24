// The rules. One device (the host) runs this for everybody. It never touches the screen, so it can also be tested on its own.
const RULES = { speed:172, sight:330, beastSight:390, darkSight:125, reach:74, killReach:78, cool:24, sab:28, boiler:45, bellWait:15, meet:45, voteAfter:4, jobs:6, max:10, looks:16, gate:120, raidFirst:32, raidGap:42, raidLen:34, shot:.24 };
const FOES = [{ hp:1, time:15, hit:4 },{ hp:2, time:13, hit:5 },{ hp:2, time:8.5, hit:6 },{ hp:6, time:10, hit:11 }]; // levy, warrior, demoniac, fleshwalker: shots to stop, seconds to reach the wall, damage
const FOLK = ['Dennis','Barbara','Colin','Maureen','Keith','Graham','Pat','Trevor','Wendy','Derek','Norman','Janet','Clive','Hazel','Malcolm','Jean'];
const dist2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
// A look is figure.coat.hat.hatcolour.skin.carrying, where 0 means "as the figure comes". Checked here because it arrives from other people's devices.
const LOOKN = [16, 13, 12, 11, 8, 8], cleanLook = l => { const a = String(l ?? '').split('.'), o = LOOKN.map((n, i) => { const v = parseInt(a[i], 10); return v >= 0 && v < n ? v : 0; }); while (o.length > 1 && !o[o.length - 1]) o.pop(); return o.join('.'); };
class Game {
  constructor(o = {}) { this.rnd = o.rnd || Math.random; this.size = o.size || 8; this.beasts = o.beasts || 0; this.seats = []; this.phase = 'lobby'; this.t = 0; this.rosV = 1; this.round = 0; this.raids = 0; this.clearRound(); }
  clearRound() { this.bodies = []; this.sabo = null; this.sabWait = 0; this.bellT = RULES.bellWait; this.log = []; this.ev = []; this.meet = null; this.out = null; this.over = null; this.clock = 0; this.done = 0; this.need = 1; this.valves = [0, 0]; this.raid = null; this.raidT = RULES.raidFirst; }
  pick(a) { return a[Math.floor(this.rnd() * a.length)]; }
  shuffle(a) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  // ---------- seats ----------
  freeLook(want, self) { // people can look however they like, but not exactly like somebody else
    const used = this.seats.filter(s => s !== self).map(s => s.look); if (want === -1) { const figs = used.map(l => parseInt(l, 10)); return String(this.pick([...Array(RULES.looks).keys()].filter(i => !figs.includes(i)))); }
    let l = cleanLook(want); for (let k = 1; used.includes(l) && k < LOOKN[1]; k++) { const a = l.split('.'); a[1] = (+(a[1] || 0) + 1) % LOOKN[1]; l = cleanLook(a.join('.')); } return l; }
  freeName(n) { n = String(n || 'Somebody').replace(/[<>&"]/g, '').trim().slice(0, 12) || 'Somebody'; let m = n, k = 2; while (this.seats.some(s => s.name.toLowerCase() === m.toLowerCase())) m = n.slice(0, 10) + ' ' + k++; return m; }
  humans() { return this.seats.filter(s => s.token).length; }
  sit(token, name, look) { // returns the seat number, or -1 if there is no room
    const back = this.seats.findIndex(s => s.token && s.token === token); if (back >= 0) { this.seats[back].bot = false; this.rosV++; return back; }
    if (this.phase === 'lobby') { if (this.seats.length >= RULES.max) return -1; const L = this.freeLook(look); this.seats.push(this.blank({ token, name:this.freeName(name), look:L, bot:false })); this.size = Math.max(this.size, this.seats.length); this.rosV++; return this.seats.length - 1; }
    // a game is under way: take over from one of the computer villagers
    const L = this.seats.map((s, i) => i).filter(i => !this.seats[i].token && this.seats[i].alive), v = L.filter(i => !this.seats[i].beast), i = (v.length ? v : L)[0]; if (i === undefined) return -1;
    const s = this.seats[i]; s.token = token; s.bot = false; const n = this.freeName(name); this.note(`${n} has taken over from ${s.name}.`); s.name = n; s.tp++; this.rosV++; return i;
  }
  leave(i) { const s = this.seats[i]; if (!s) return; if (this.phase === 'lobby') { this.seats.splice(i, 1); this.rosV++; return true; } s.bot = true; this.wake(s); this.rosV++; return false; }
  blank(o) { return { beast:false, alive:true, x:0, y:0, f:1, m:0, jobs:[], cool:0, form:0, hole:-1, bells:1, shotAt:-9, shotN:0, tp:0, ai:null, ...o }; }
  // ---------- a round ----------
  start() {
    this.clearRound(); this.seats = this.seats.filter(s => s.token && !(s.bot && s.gone)); while (this.seats.length < Math.max(4, this.size)) { const n = this.pick(FOLK.filter(n => !this.seats.some(s => s.name.toLowerCase() === n.toLowerCase()))); this.seats.push(this.blank({ token:null, name:n, look:this.freeLook(-1), bot:true })); }
    const n = this.seats.length, k = Math.min(this.beasts || (n >= 9 ? 2 : 1), n >= 7 ? 2 : 1), L = this.shuffle(this.seats.map((_, i) => i)); this.cool = k > 1 ? { 7:75, 8:72, 9:78, 10:50 }[n] || 50 : { 4:64, 5:60, 6:36, 7:26, 8:17, 9:20, 10:18 }[n] || 26; this.seats.forEach((s, i) => Object.assign(s, this.blank({ token:s.token, name:s.name, look:s.look, bot:s.bot, tp:s.tp, beast:L.indexOf(i) < k, cool:20, known:true })));
    const ids = Object.keys(Town.JOBS); this.seats.forEach(s => { s.jobs = this.shuffle(ids).slice(0, RULES.jobs).map(id => ({ id, done:false })); this.wake(s); }); this.need = this.seats.filter(s => !s.beast).length * RULES.jobs; this.done = 0; this.gather(); this.round++; this.rosV++; this.phase = 'show'; this.t = 6;
  }
  wake(s) { s.ai = { goal:null, wait:0, look:this.rnd() * .3, seen:{}, saw:{}, sus:this.seats.map(() => this.rnd() * .12), with:{}, ready:0, say:[], vote:0, wrong:{} , brain:.6 + this.rnd() * .4 }; }
  gather() { const L = this.seats.filter(s => s.alive); this.seats.forEach(s => { const i = L.indexOf(s), a = i / Math.max(1, L.length) * Math.PI * 2; if (i >= 0) { s.x = Town.BELL[0] + Math.cos(a) * 125; s.y = Town.BELL[1] - 70 + Math.sin(a) * 90; if (!Town.free(s.x, s.y)) { s.x = Town.BELL[0]; s.y = Town.BELL[1] + 30; } } s.hole = -1; s.form = 0; s.m = 0; s.tp++; }); }
  note(t) { this.log.push({ i:-1, t }); }
  emit(e) { this.ev.push(e); }
  alive(b) { return this.seats.filter(s => s.alive && (b === undefined || s.beast === b)); }
  sight(s) { return s.beast ? RULES.beastSight : this.sabo && this.sabo.k === 'lights' ? RULES.darkSight : RULES.sight; }
  canSee(s, q) { return q.hole < 0 && Town.sees(s.x, s.y, q.x, q.y, this.sight(s)); }
  step(dt) {
    this.clock += dt; if (this.phase === 'lobby' || this.phase === 'over') return;
    if (this.phase === 'show') { if ((this.t -= dt) <= 0) this.phase = 'play'; return; }
    if (this.phase === 'meet') return this.stepMeet(dt);
    if (this.phase === 'out') { if ((this.t -= dt) <= 0) { this.out = null; if (!this.check()) { this.phase = 'play'; this.bellT = RULES.bellWait; this.seats.forEach(s => { if (s.beast) s.cool = Math.max(s.cool, 18); if (s.ai) { s.ai.goal = null; s.ai.with = {}; s.ai.ready = 0; } }); } } return; }
    this.bellT = Math.max(0, this.bellT - dt); this.sabWait = Math.max(0, this.sabWait - dt); this.valves = this.valves.map(v => Math.max(0, v - dt));
    if (this.sabo && this.sabo.k === 'boiler' && (this.sabo.t -= dt) <= 0) return this.finish('beasts', 'The boiler went up, and took the canteen with it.');
    this.stepRaid(dt); if (this.phase !== 'play') return;
    for (const s of this.seats) { s.form = Math.max(0, s.form - dt); if (s.beast && s.alive && s.hole < 0) s.cool = Math.max(0, s.cool - dt); }
    for (const s of this.seats) { if (s.bot && this.phase === 'play') this.think(s, dt); } if (this.phase === 'play') this.check();
  }
  check() {
    if (this.over) return true; const b = this.alive(true).length, v = this.alive(false).length;
    if (!b) return this.finish('village', 'Every Fleshwalker has been found.'); if (b >= v) return this.finish('beasts', 'There are not enough villagers left to stop them.'); if (this.done >= this.need) return this.finish('village', 'All the jobs are done, and the sun is coming up.'); return false;
  }
  finish(who, why) { this.over = { who, why }; this.phase = 'over'; this.emit({ e:'over', who }); return true; }
  // ---------- raids on the wall ----------
  stepRaid(dt) {
    if (!this.raid) { if (!(this.sabo && this.sabo.k === 'boiler') && (this.raidT -= dt) <= 0) { const n = this.alive().length; this.raid = { g:Math.floor(this.rnd() * 2), hp:RULES.gate, t:0, f:[], n:0, total:Math.round(9 + n * 2 + this.seats.filter(s => s.token && !s.bot && s.alive).length * 5), next:4 }; this.raids++; this.emit({ e:'raid', g:this.raid.g }); this.seats.forEach(s => { if (s.ai && s.ai.goal && !/tell|chase|burrow|fix/.test(s.ai.goal.k)) s.ai.goal = null; }); } return; }
    const R = this.raid; R.t += dt;
    if (R.n < R.total && (R.next -= dt) <= 0) { const p = R.n / R.total, r = this.rnd(), k = R.n === R.total - 1 ? 3 : p < .3 ? (r < .8 ? 0 : 1) : p < .65 ? (r < .45 ? 0 : r < .8 ? 1 : 2) : (r < .25 ? 0 : r < .6 ? 1 : r < .93 ? 2 : 3); R.f.push({ n:++R.n, k, x:.1 + this.rnd() * .8, d:1, hp:FOES[k].hp, w:0 }); R.next = this.rnd() < .4 ? .15 : RULES.raidLen / R.total * (.8 + this.rnd() * 1.6); }
    for (const f of R.f) { if (f.d > 0) f.d = Math.max(0, f.d - dt / FOES[f.k].time); else if ((f.w -= dt) <= 0) { f.w = 1.3; R.hp -= FOES[f.k].hit; this.emit({ e:'gate', g:R.g }); } }
    if (R.hp <= 0) { // they get in, wreck a few things and leave
      const L = []; this.seats.forEach(s => { if (!s.beast) s.jobs.forEach(j => j.done && L.push(j)); }); const lost = this.shuffle(L).slice(0, 3); lost.forEach(j => { j.done = false; this.done--; }); this.endRaid(); this.emit({ e:'raidend', win:0, n:lost.length }); return; }
    if (R.n >= R.total && !R.f.length) { this.done = Math.min(this.need, this.done + 2); this.endRaid(); this.emit({ e:'raidend', win:1 }); }
  }
  endRaid() { this.raid = null; this.raidT = RULES.raidGap + this.rnd() * 20; }
  atGate(s, r = 120) { return this.raid && Math.hypot(s.x - Town.GATES[this.raid.g][1], s.y - Town.GATES[this.raid.g][2]) < r; }
  shoot(s, n) { if (!this.atGate(s, 170) || this.clock - (s.shotAt || -9) < RULES.shot * .7) return; s.shotAt = this.clock; const R = this.raid, i = R.f.findIndex(f => f.n === n); this.emit({ e:'shot', x:s.x, y:s.y, i:this.seats.indexOf(s) }); if (i >= 0 && --R.f[i].hp <= 0) { R.f.splice(i, 1); s.shotN = (s.shotN || 0) + 1; } }
  // ---------- things people do ----------
  act(i, a) {
    const s = this.seats[i]; if (!s || !a) return; const near = (x, y, r = RULES.reach) => Math.hypot(s.x - x, s.y - y) <= r;
    if (a.k === 'say') return this.say(s, a); if (a.k === 'vote') return this.vote(s, a.to); if (a.k === 'look') { if (this.phase === 'lobby') { s.look = this.freeLook(a.v, s); this.rosV++; } return; }
    if (this.phase !== 'play') return;
    if (a.k === 'pos') { if (s.hole >= 0 || a.tp !== s.tp) return; const x = +a.x, y = +a.y; if (!(x > 0 && y > 0)) return; if (s.alive && (Town.solid(x, y) || Math.hypot(x - s.x, y - s.y) > 260)) { s.tp++; return; } s.x = x; s.y = y; s.f = a.f < 0 ? -1 : 1; s.m = a.m ? 1 : 0; return; }
    if (a.k === 'job') { const j = s.jobs.find(j => j.id === a.id && !j.done), J = Town.JOBS[a.id]; if (j && near(J[2], J[3], 110) && !s.beast) { j.done = true; this.done++; this.emit({ e:'job', i }); } return; }
    if (a.k === 'fix') return this.fix(s, a.v | 0);
    if (!s.alive) return;
    if (a.k === 'shoot') return this.shoot(s, a.n | 0);
    if (a.k === 'report') { const b = this.bodies.find(b => near(b.x, b.y, 110)); if (b) this.call(s, b); }
    if (a.k === 'bell' && s.bells && !this.bellT && !(this.sabo && this.sabo.k === 'boiler') && near(...Town.BELL, 130)) { s.bells--; this.call(s, null); }
    if (!s.beast) return;
    if (a.k === 'kill') this.kill(s, this.seats[a.to]);
    if (a.k === 'dig') { if (s.hole >= 0) { this.dig(s, -1); } else { const h = Town.HOLES.findIndex(h => near(h.x, h.y)); if (h >= 0) this.dig(s, h); } }
    if (a.k === 'tunnel' && s.hole >= 0) { s.hole = Town.HOLES[s.hole].to; s.x = Town.HOLES[s.hole].x; s.y = Town.HOLES[s.hole].y; }
    if (a.k === 'sab') this.sabotage(a.w);
  }
  dig(s, h) { const at = h >= 0 ? h : s.hole, H = Town.HOLES[at]; if (h >= 0) this.witness(s, 'go down a hole'); s.hole = h; s.x = H.x; s.y = H.y; if (h < 0) { s.tp++; this.witness(s, 'climb out of the ground'); } this.emit({ e:'dig', x:H.x, y:H.y }); }
  kill(s, v) {
    if (!v || !v.alive || v.beast || s.cool > 0 || s.hole >= 0 || dist2(s, v) > RULES.killReach * 1.5 || !Town.sees(s.x, s.y, v.x, v.y)) return false;
    v.alive = false; v.killer = this.seats.indexOf(s); v.m = 0; this.bodies.push({ i:this.seats.indexOf(v), x:v.x, y:v.y, f:v.f, t:this.clock }); s.x = v.x; s.y = v.y; s.tp++; s.cool = this.cool; s.form = 1.5; this.witness(s, 'change'); this.emit({ e:'kill', i:this.seats.indexOf(v), by:this.seats.indexOf(s), x:v.x, y:v.y }); if (v.ai) v.ai.goal = null; return true;
  }
  witness(s, what) { const n = this.seats.indexOf(s); for (const q of this.seats) if (q !== s && q.alive && q.ai && !q.beast && this.canSee(q, s)) q.ai.saw[n] = { what, room:Town.roomAt(s.x, s.y) }; }
  sabotage(k) { if (this.sabo || this.sabWait > 0 || !Town.FIX[k] || (k === 'boiler' && this.raid)) return; this.sabo = { k, t:k === 'boiler' ? RULES.boiler : 0 }; this.valves = [0, 0]; this.emit({ e:'sab', k }); this.seats.forEach(s => { if (s.ai && s.ai.goal && s.ai.goal.k !== 'tell') s.ai.goal = null; }); }
  fix(s, v) { const S = this.sabo; if (!S) return; const F = Town.FIX[S.k], q = F[v]; if (!q || Math.hypot(s.x - q[1], s.y - q[2]) > 110) return; if (S.k === 'boiler') { this.valves[v] = 14; this.emit({ e:'valve' }); if (!(this.valves[0] && this.valves[1])) return; } this.sabo = null; this.sabWait = RULES.sab; this.emit({ e:'fixed' }); }
  // ---------- meetings ----------
  call(s, body) {
    if (this.phase !== 'play') return; this.phase = 'meet'; this.t = RULES.meet; this.log = []; this.meet = { by:this.seats.indexOf(s), body:body ? body.i : -1, room:body ? Town.roomAt(body.x, body.y) : '', votes:{}, accused:{}, claims:[], age:body ? this.clock - body.t : 0 };
    if (this.raid) { this.endRaid(); this.raidT = 14; } else this.raidT = Math.max(this.raidT, 14);
    this.emit({ e:'meet', body:!!body }); if (this.sabo && this.sabo.k !== 'boiler') { } if (this.sabo) { this.sabo = null; this.sabWait = 12; }
    this.seats.forEach(q => { q.last = Town.roomAt(q.x, q.y); }); const fresh = this.seats.filter(q => !q.alive && q.known); fresh.forEach(q => q.known = false); this.meet.dead = fresh.map(q => this.seats.indexOf(q)); this.bodies = []; this.gather(); this.prepare(s, body);
  }
  quiet() { return !this.seats.some(s => s.token && !s.bot && s.alive); } // nobody real is still alive, so don't dawdle
  stepMeet(dt) {
    this.t -= dt; const age = RULES.meet - this.t;
    for (const s of this.alive()) { if (!s.bot || !s.ai) continue; const q = s.ai.say; if (q.length && age >= q[0].at) { const c = q.shift(); this.speak(s, c); } if (this.meet.votes[this.seats.indexOf(s)] === undefined && age >= s.ai.vote) this.vote(s, this.choose(s)); if (this.phase !== 'meet') return; }
    if (this.t <= 0) this.tally();
  }
  vote(s, to) { const i = this.seats.indexOf(s), M = this.meet; if (this.phase !== 'meet' || !s.alive || M.votes[i] !== undefined || RULES.meet - this.t < RULES.voteAfter) return; to = Math.round(+to); if (to !== -1 && !(this.seats[to] && this.seats[to].alive)) return; M.votes[i] = to; this.emit({ e:'vote' }); if (this.alive().every(q => M.votes[this.seats.indexOf(q)] !== undefined)) this.tally(); }
  tally() {
    const n = {}; for (const v of Object.values(this.meet.votes)) n[v] = (n[v] || 0) + 1; let best = -1, top = n[-1] || 0, tie = false; for (const k in n) if (+k >= 0) { if (n[k] > top) { best = +k; top = n[k]; tie = false; } else if (n[k] === top) tie = true; }
    if (tie) best = -1; if (best >= 0) { const s = this.seats[best]; s.alive = false; s.known = false; s.voted = true; if (!s.beast) for (const c of this.meet.claims) if (c.who === best && c.kind === 'saw') this.seats.forEach(q => q.ai && (q.ai.wrong[c.by] = 1)); }
    this.out = { who:best, tie, beast:best >= 0 && this.seats[best].beast, votes:this.meet.votes, left:this.alive(true).length }; this.phase = 'out'; this.t = 4.5; this.emit({ e:'out', who:best });
  }
  say(s, a) { // a person speaking: either a button (claim) or typed words
    if (this.phase !== 'meet' && this.phase !== 'lobby') return; const now = this.clock; if (s.lastSay && now - s.lastSay < .7) return; s.lastSay = now; const i = this.seats.indexOf(s), who = this.seats[a.who], N = who && who.name;
    if (this.phase === 'meet' && a.q === 'where') { this.put(s, 'Where was everyone?'); if (s.alive) this.asked(); return; }
    if (this.phase === 'meet' && who && (a.q === 'saw' || a.q === 'sus' || a.q === 'ok')) { this.put(s, { saw:`I saw ${N} do it.`, sus:`I don't trust ${N}.`, ok:`${N} was with me.` }[a.q]); if (s.alive) this.heard(i, a.q, a.who); return; }
    const t = String(a.t || '').replace(/\s+/g, ' ').trim().slice(0, 140); if (!t) return; this.put(s, t); if (this.phase !== 'meet' || !s.alive) return; const l = ' ' + t.toLowerCase() + ' ';
    if (/where (was|were|is|are)|where'?s? every/.test(l)) this.asked(); this.seats.forEach((q, j) => { if (j === i || !q.alive || !new RegExp('\\b' + q.name.toLowerCase().replace(/[^a-z0-9 ]/g, '.') + '\\b').test(l)) return; if (/safe|clear|with me|innocent|not (him|her|them)|wasn'?t|isn'?t|trust/.test(l) && !/don'?t trust/.test(l)) this.heard(i, 'ok', j); else if (/saw|seen|watched|caught|chang|hole|burrow|kill/.test(l)) this.heard(i, 'saw', j); else if (/sus|vote|think|it'?s|it was|did it|dodgy|liar|lying|don'?t trust|beast|monster|fleshw/.test(l)) this.heard(i, 'sus', j); });
  }
  put(s, t) { this.log.push({ i:this.seats.indexOf(s), t, g:s.alive || this.phase === 'lobby' ? 0 : 1 }); if (this.log.length > 60) this.log.shift(); this.emit({ e:'say', g:s.alive ? 0 : 1 }); }
  // ---------- what somebody is allowed to know ----------
  view(i) {
    const s = this.seats[i], P = this.phase, dead = s && !s.alive, all = P === 'over', v = { p:P, t:Math.max(0, Math.round(this.t * 10) / 10), i, n:this.round, d:Math.round(this.done / this.need * 1000) / 1000, size:this.size, beasts:this.beasts }; if (!s) return v;
    if (P !== 'lobby') { v.role = s.beast ? 1 : 0; v.al = s.alive ? 1 : 0; v.jobs = s.jobs.map(j => [j.id, j.done ? 1 : 0]); v.tp = s.tp; v.at = [Math.round(s.x), Math.round(s.y)]; v.bells = s.bells; v.bellT = Math.ceil(this.bellT); v.sab = this.sabo ? [this.sabo.k, Math.ceil(this.sabo.t), this.valves.map(x => x > 0 ? 1 : 0)] : null;
      v.r = this.raid ? { g:this.raid.g, hp:Math.max(0, Math.round(this.raid.hp / RULES.gate * 100)), left:this.raid.total - this.raid.n + this.raid.f.length, f:this.raid.f.map(f => [f.n, f.k, Math.round(f.x * 100) / 100, Math.round(f.d * 1000) / 1000, f.hp]) } : null;
      v.q = this.seats.map((q, j) => (q.alive ? q.hole < 0 || j === i : dead) ? [j, Math.round(q.x), Math.round(q.y), q.f, q.m, q.form > 0 ? 1 : 0, q.alive ? 1 : 0] : null).filter(Boolean); v.b = this.bodies.map(b => [b.i, Math.round(b.x), Math.round(b.y), b.f]);
      v.kn = this.seats.map((q, j) => q.known ? 1 : 0); if (s.beast || dead || all) v.bs = this.seats.map((q, j) => j).filter(j => this.seats[j].beast && (s.beast || dead || all)); if (s.beast) { v.cool = Math.ceil(s.cool); v.hole = s.hole; v.sw = Math.ceil(this.sabWait); } }
    if (P === 'meet') { const M = this.meet; v.m = { by:M.by, body:M.body, room:M.room, dead:M.dead, v:Object.keys(M.votes).map(Number), mine:M.votes[i] ?? null, open:RULES.meet - this.t >= RULES.voteAfter ? 1 : 0 }; }
    if (P === 'meet' || P === 'lobby') v.log = this.log.filter(l => !l.g || dead).slice(-40).map(l => [l.i, l.t, l.g || 0]); if (P === 'out') v.out = this.out; if (all) v.over = this.over; return v;
  }
  roster() { return { t:'r', v:this.rosV, s:this.seats.map(s => [s.name, s.look, s.token ? 1 : 0, s.token && s.bot ? 1 : 0]) }; }
}
if (typeof module !== 'undefined') { global.Game = Game; global.RULES = RULES; global.FOLK = FOLK; global.dist2 = dist2; global.cleanLook = cleanLook; module.exports = { Game, RULES }; }
