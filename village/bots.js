// The computer villagers: what they do, what they notice, what they say and how they vote. They only know what they have seen or been told.
const LINES = {
  found:["I found {v}. {r}. I'm not going back in there.","{v}'s dead. In the {r}. I only went in for a sit down.","It's {v}. {r}. Don't all go and look."],
  bell:["I rang it. I've got a feeling, and it isn't lunch.","Sorry. I rang the bell. Bear with me."],
  saw:["It was {x}! I saw {x} {w}, in the {r}!","{x}. I watched {x} {w}. I'd like to sit down now.","I'm telling you, {x} is not {x}. I saw it {w}."],
  near:["{x} was near the {r}. I'm just saying.","I saw {x} coming out of the {r}. Very casual. Too casual.","What was {x} doing in the {r}?"],
  ok:["{x} was with me the whole time.","It isn't {x}. We were together.","{x}'s fine. {x} held my torch."],
  where:["I was in the {r}, {j}.","{r}. Ask anyone. Well, ask someone who was there.","Me? {r}. I'd only just got there."],
  none:["I didn't see a thing. I never do.","Could it be nobody? Could we vote for that?","I'd rather not accuse anyone before tea.","Has anyone counted us lately?","I had my eyes shut for most of it."],
  denied:["Me? I've lived here for years!","That's ridiculous. I was in the {r}.","If I was a monster, would I have joined the choir?","Well, that's hurtful."],
  agree:["I thought that about {x} as well.","Now you mention it, {x} has been odd.","{x} didn't finish a biscuit earlier. I noticed."],
};
Object.assign(Game.prototype, {
  tell(kind, o = {}) { const J = o.j && Town.JOBS[o.j][1] === o.r ? { tune:'tuning the radio', type:'setting the headline', chairs:'putting chairs away', candles:'lighting the candles', pills:'sorting the medicines', cord:'starting the generator', nuts:'tightening the nuts', boots:'counting boots', tea:'pouring tea', carrots:'digging up carrots', water:'filling a bucket', nails:'mending the fence' }[o.j] : 'minding my own business'; return this.pick(LINES[kind]).replace(/\{x\}/g, o.x || '').replace(/\{v\}/g, o.v || '').replace(/\{r\}/g, o.r ? Town.roomName(o.r) : 'street').replace(/\{w\}/g, o.w || 'change').replace(/\{j\}/g, J).replace(/([a-z]) The /g, '$1 the ').replace(/the the/g, 'the'); },
  // ---------- walking about ----------
  think(s, dt) {
    const A = s.ai, n = this.seats.indexOf(s); if ((A.look -= dt) <= 0) { A.look = .22 + this.rnd() * .1; if (s.alive) this.notice(s, n); if (this.phase !== 'play') return; }
    if (s.hole >= 0) { if ((A.wait -= dt) <= 0) { const seen = this.seats.some(q => q.alive && !q.beast && Town.sees(s.x, s.y, q.x, q.y, 300)); if (!seen || this.rnd() < .02) this.dig(s, -1); else { this.act(n, { k:'tunnel' }); A.wait = 1.5; } } return; }
    if (s.beast && s.alive) this.hunt(s, A, n, dt); if (this.phase !== 'play') return;
    if (!A.goal) this.decide(s, A, n); const g = A.goal; s.m = 0; if (!g) return;
    if (g.k === 'chase') { const q = this.seats[g.who]; if (!q.alive || (g.left -= dt) <= 0) { A.goal = null; return; } g.x = q.x; g.y = q.y; if (dist2(s, q) < 46) return; }
    if (Math.hypot(g.x - s.x, g.y - s.y) > (g.near || 14)) { const o = s.x, l = RULES.speed * (s.beast && g.k === 'chase' ? 1 : .93) * dt, [x, y] = Town.step(s.x, s.y, g.x, g.y, l); g.stuck = (Math.hypot(x - s.x, y - s.y) < l * .25 ? (g.stuck || 0) + dt : 0); s.m = 1; if (Math.abs(x - o) > .3) s.f = x > o ? 1 : -1; s.x = x; s.y = y; if (g.stuck > 1.2) A.goal = null; return; }
    if (g.k === 'wall') { if (!this.raid) { A.goal = null; return; } s.f = this.raid.g ? 1 : -1; if ((g.next -= dt) <= 0) { g.next = 1.1 + this.rnd() * .9; const f = this.raid.f.filter(f => f.d < .75).sort((a, b) => a.d - b.d)[Math.floor(this.rnd() * 1.6)] || this.raid.f[0]; if (f) this.shoot(s, this.rnd() < .6 ? f.n : 0); } return; }
    if (g.wait > 0) { g.wait -= dt; return; }
    A.goal = null; if (g.k === 'job') this.act(n, { k:'job', id:g.id }); if (g.k === 'fix') this.fix(s, g.v); if (g.k === 'tell') { const b = this.bodies.find(b => dist2(b, s) < 110); if (b) this.act(n, { k:'report' }); else { this.act(n, { k:'bell' }); if (this.phase === 'play') A.goal = { k:'wander', ...this.spot(), wait:1 }; } }
  },
  spot() { const J = this.pick(Object.values(Town.JOBS)); return { x:J[2], y:J[3], near:40 }; },
  decide(s, A, n) {
    if (s.alive && this.sabo) { // the nearest few go and deal with it
      const F = Town.FIX[this.sabo.k]; for (let v = 0; v < F.length; v++) { if (this.sabo.k === 'boiler' && this.valves[v]) continue; const mine = Town.dist(s.x, s.y, F[v][1], F[v][2]), closer = this.seats.filter(q => q !== s && q.alive && q.bot && !q.beast && Town.dist(q.x, q.y, F[v][1], F[v][2]) < mine).length; if (closer < (this.sabo.k === 'boiler' ? 2 : 1) && (!s.beast || this.rnd() < .1)) { A.goal = { k:'fix', v, x:F[v][1], y:F[v][2], near:34, wait:this.sabo.k === 'boiler' ? 1.5 : 4 + this.rnd() * 3 }; return; } }
    }
    if (s.alive && this.raid && !(s.beast && this.rnd() < .7)) { const T = Town.GATES[this.raid.g], going = this.seats.filter(q => q !== s && q.alive && (q.ai && q.ai.goal && q.ai.goal.k === 'wall' || !q.bot && this.atGate(q))).length, nearer = this.seats.filter(q => q !== s && q.alive && q.bot && !q.beast && !(q.ai.goal && q.ai.goal.k === 'wall') && Town.dist(q.x, q.y, T[1], T[2]) < Town.dist(s.x, s.y, T[1], T[2])).length, want = Math.max(2, Math.round(this.alive().length * .42)); if (going + nearer < want) { A.goal = { k:'wall', x:T[1] + (this.rnd() - .5) * 26, y:T[2] + (this.rnd() - .5) * 130, near:18, wait:1, next:.5 }; return; } }
    const todo = s.jobs.filter(j => !j.done && !(s.beast && j.fake)); if (todo.length && this.rnd() < .9) { const L = todo.map(j => [j, Town.dist(s.x, s.y, Town.JOBS[j.id][2], Town.JOBS[j.id][3]) * (.6 + this.rnd() * .8)]).sort((a, b) => a[1] - b[1]), j = L[0][0], J = Town.JOBS[j.id]; if (s.beast) j.fake = true; A.goal = { k:s.beast ? 'pretend' : 'job', id:j.id, x:J[2], y:J[3], near:26, wait:(s.alive ? 7 : 15) + this.rnd() * 7 }; A.job = j.id; return; }
    if (s.beast) s.jobs.forEach(j => j.fake = false); A.goal = { k:'wander', ...this.spot(), wait:1 + this.rnd() * 5 };
  },
  notice(s, n) {
    const A = s.ai; for (let j = 0; j < this.seats.length; j++) { const q = this.seats[j]; if (j === n || !q.alive || !this.canSee(s, q)) continue; A.seen[j] = { t:this.clock, room:Town.roomAt(q.x, q.y) }; A.with[j] = (A.with[j] || 0) + .27; }
    const b = this.bodies.find(b => Town.sees(s.x, s.y, b.x, b.y, Math.min(260, this.sight(s)))); if (b && (!s.beast || (s.cool < this.cool - 9 && this.rnd() < .05) || this.alive(false).filter(q => this.canSee(s, q)).length)) { if (dist2(s, b) < 85) return this.act(n, { k:'report' }); A.goal = { k:'tell', x:b.x, y:b.y, near:70 }; return; }
    if (!s.beast && Object.keys(A.saw).some(j => this.seats[j].alive) && s.bells && !this.bellT && (!A.goal || A.goal.k !== 'tell')) A.goal = { k:'tell', x:Town.BELL[0], y:Town.BELL[1], near:60 };
  },
  hunt(s, A, n, dt) {
    if (s.cool > 0) { A.ready = 0; if (this.sabo === null && this.sabWait <= 0 && this.clock > 25 && s.cool < 9 && this.rnd() < dt * .05) this.sabotage(this.pick(['lights','lights','radio','boiler'])); return; }
    A.ready += dt; const sight = this.sabo && this.sabo.k === 'lights' ? RULES.darkSight : 320, prey = this.alive(false).filter(q => q.hole < 0 && Town.sees(s.x, s.y, q.x, q.y, 380)).sort((a, b) => dist2(s, a) - dist2(s, b));
    const q = prey[0]; if (q) { const others = this.alive(false).filter(o => o !== q && Town.sees(o.x, o.y, q.x, q.y, sight)).length; if (!others || (A.ready > 45 && others === 1)) { if (dist2(s, q) < RULES.killReach - 8) { if (this.rnd() < dt * 2.2 && this.kill(s, q)) { const h = Town.HOLES.findIndex(h => dist2(h, s) < 200); if (h >= 0 && this.rnd() < .6) A.goal = { k:'burrow', x:Town.HOLES[h].x, y:Town.HOLES[h].y, near:20 }; else { const L = [this.spot(), this.spot(), this.spot()].sort((a, b) => Town.dist(s.x, s.y, b.x, b.y) - Town.dist(s.x, s.y, a.x, a.y)); A.goal = { k:'wander', ...L[0], wait:3 }; } } } else if (!A.goal || A.goal.k !== 'chase') A.goal = { k:'chase', who:this.seats.indexOf(q), left:7 }; } }
    else if (A.goal && A.goal.k === 'pretend' && A.goal.wait > 2) A.goal.wait = 2;
    if (!this.sabo && this.sabWait <= 0 && this.clock > 25 && this.rnd() < dt * .035) this.sabotage(this.pick(['lights','lights','radio','boiler']));
  },
  // ---------- talking ----------
  prepare(by, body) {
    const M = this.meet; this.seats.forEach((s, n) => { if (!s.ai) return; const A = s.ai; A.say = []; A.vote = RULES.voteAfter + this.rnd() * .3; if (!s.alive || !s.bot) return; const saying = [], other = j => this.seats[j] && this.seats[j].alive && j !== n; A.accused = 0;
      if (s === by) saying.push(body ? { txt:this.tell('found', { v:this.seats[body.i].name, r:M.room }) } : { txt:this.tell('bell') });
      if (!s.beast) {
        for (const j in A.wrong) A.sus[j] += .5; A.wrong = {}; const caught = Object.keys(A.saw).map(Number).filter(other); for (const j in A.saw) A.sus[j] = 1; A.sus = A.sus.map((v, j) => v >= 1 ? v : v * .8 + this.rnd() * .12);
        if (body) for (const j in A.seen) if (other(+j)) { const e = A.seen[j], ago = this.clock - e.t; if (e.room === M.room && ago < M.age + 18) A.sus[j] += .42; if ((A.with[j] || 0) > 9 && ago < 14) A.sus[j] = Math.max(0, A.sus[j] - .3); }
        if (caught.length) { const j = caught[0]; saying.push({ kind:'saw', who:j, txt:this.tell('saw', { x:this.seats[j].name, w:A.saw[j].what, r:A.saw[j].room }) }); }
        else { const top = A.sus.map((v, j) => [v, j]).filter(e => other(e[1])).sort((a, b) => b[0] - a[0])[0], pal = Object.keys(A.with).map(Number).filter(j => other(j) && A.with[j] > 12).sort((a, b) => A.with[b] - A.with[a])[0]; if (top && top[0] > .36 && body) saying.push({ kind:'sus', who:top[1], txt:this.tell('near', { x:this.seats[top[1]].name, r:M.room }) }); else if (pal !== undefined && this.rnd() < .5) saying.push({ kind:'ok', who:pal, txt:this.tell('ok', { x:this.seats[pal].name }) }); else if (this.rnd() < .55) saying.push({ txt:this.rnd() < .5 ? this.tell('none') : this.tell('where', { r:s.last, j:A.job }) }); }
      } else { A.sus = this.seats.map((q, j) => q.beast ? 0 : this.rnd() * .4); const L = this.alive(false).filter(q => q !== s), q = this.pick(L); if (q && this.rnd() < .5) { A.sus[this.seats.indexOf(q)] = .6; saying.push({ kind:'sus', who:this.seats.indexOf(q), txt:this.tell('near', { x:q.name, r:body ? M.room : q.last }) }); } else saying.push({ txt:this.tell('where', { r:this.pick(['radio','clarion','hall','sick','stores','canteen','allot'].filter(r => r !== M.room)), j:A.job }) }); }
      let at = s === by ? .3 : .6 + this.rnd() * 2.2; for (const c of saying) { A.say.push({ ...c, at }); at += .5 + this.rnd() * .6; } });
  },
  speak(s, c) { if (c.who !== undefined && !this.seats[c.who].alive) return; this.put(s, c.txt); if (c.kind) this.heard(this.seats.indexOf(s), c.kind, c.who); },
  asked() { const age = RULES.meet - this.t; this.shuffle(this.alive().filter(s => s.bot)).slice(0, 4).forEach((s, i) => { s.ai.say.push({ at:age + .5 + i * .6, txt:this.tell('where', { r:s.beast && s.last === this.meet.room ? 'canteen' : s.last, j:s.ai.job }) }); }); },
  heard(by, kind, who) { // everyone listening makes up their own mind
    const M = this.meet, age = RULES.meet - this.t; M.claims.push({ by, kind, who }); if (kind !== 'ok') M.accused[who] = (M.accused[who] || 0) + 1; const T = this.seats[who], real = !this.seats[by].bot;
    for (const s of this.alive()) { const n = this.seats.indexOf(s), A = s.ai; if (!s.bot || n === by || !A) continue;
      if (n === who) { if (kind !== 'ok' && !A.accused++) { A.say.push({ at:age + .5 + this.rnd() * .7, txt:this.tell('denied', { r:s.beast && s.last === M.room ? 'canteen' : s.last }) }); A.sus[by] = Math.min(.95, A.sus[by] + (s.beast ? .5 : .3)); } continue; }
      if (s.beast && T.beast) continue; const trust = Math.max(0, 1 - A.sus[by] * 1.2), know = (A.with[who] || 0) > 14 ? .45 : 1; const add = { saw:.52, sus:.2, ok:-.22 }[kind] * trust * know * (real ? 1.1 : 1); if (A.sus[who] < 1) A.sus[who] = Math.max(0, Math.min(.98, A.sus[who] + add));
      if (kind === 'sus' && A.sus[who] > .45 && !A.agreed && this.rnd() < .22) { A.agreed = 1; A.say.push({ at:age + .6 + this.rnd() * 1.2, txt:this.tell('agree', { x:T.name }) }); } }
    for (const s of this.alive()) { const n = this.seats.indexOf(s); if (s.bot && s.ai && M.votes[n] !== undefined) M.votes[n] = this.choose(s); } // they vote at once, but can still be talked round until the last real person has voted
  },
  choose(s) {
    const n = this.seats.indexOf(s), A = s.ai; A.agreed = 0; const L = A.sus.map((v, j) => [v + (this.meet.accused[j] || 0) * (s.beast ? .12 : .03), j]).filter(e => e[1] !== n && this.seats[e[1]] && this.seats[e[1]].alive && !(s.beast && this.seats[e[1]].beast)).sort((a, b) => b[0] - a[0]);
    const few = this.alive().length <= 4; return L.length && L[0][0] > (s.beast ? .5 : few ? .34 : .46) ? L[0][1] : -1;
  },
});
