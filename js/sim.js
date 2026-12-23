// The battle itself. No drawing here, so it can also run without a screen for balance tests.
if (typeof require !== 'undefined' && typeof UNITS === 'undefined') Object.assign(globalThis, require('./data.js'));
const LANES = 5, W = 1000, MUSTER_MAX = 13;
const PROT = { bags:.6, wall:.6, crate:.5, car:.55, rock:.55, log:.45, tree:.45, reeds:.4, pillar:.6 };
const pick = (w, r) => { let s = 0, k; for (k in w) s += w[k]; r *= s; for (k in w) if ((r -= w[k]) <= 0) return k; return k; };

class Battle {
  // left/right: { units:[ids], mods:{}, rate, weights? , extraReserve }
  constructor(o) {
    this.o = o; this.type = o.type || 'field'; this.time = o.time || 100; this.limit = this.time; this.t = 0; this.rnd = o.rnd || Math.random;
    this.units = []; this.shots = []; this.ev = []; this.bar = 50; this.over = null; this.gold = 0; this.uid = 1; this.wallMax = this.wall = o.wall || 0;
    this.wallX = this.type === 'siege' ? 900 : this.type === 'defend' ? 105 : null;
    this.side = [o.left, o.right].map(s => ({ mods:{}, rate:1, ...s, muster:1.2, kills:0, lost:0, next:null, wait:1, left:{} }));
    this.side.forEach(s => s.units.forEach(id => { if (UNITS[id].reserve && !(s.plenty && UNITS[id].reserve > 1)) s.left[id] = UNITS[id].reserve + (s.mods.guides && UNITS[id].f === 'tluwa' ? 3 : 0); }));
    this.cover = [];
    const kinds = o.cover || ['wall','log','rock'];
    for (let l = 0; l < LANES; l++) {
      const row = [], n = 3 + (l % 2), a = this.type === 'defend' ? 190 : 150, b = this.type === 'siege' ? 780 : 850;
      for (let i = 0; i < n; i++) { const k = kinds[Math.floor(this.rnd() * kinds.length)]; row.push({ x: a + (b - a) * (i + .5 + (this.rnd() - .5) * .5) / n, kind:k, p:PROT[k] }); }
      this.cover.push(row);
    }
    this.bossAt = this.type === 'boss' ? 22 : null;
  }
  chargeNeed(s) { return this.side[s].mods.phones ? 15 : 20; }
  cost(s, id) { return UNITS[id].muster; }
  ready(s, id) { const S = this.side[s]; return S.muster >= this.cost(s, id) && (S.left[id] === undefined || S.left[id] > 0); }
  spawn(s, id, lane, free) {
    const d = UNITS[id], m = this.side[s].mods, hp = d.hp * (m.plates && d.f === 'chesterton' ? 1.25 : 1) * (d.boss ? (this.side[s].rate > 1 ? 1.15 : 1) : 1);
    const x = s === 0 ? (this.type === 'defend' ? 118 : -14) : (this.type === 'siege' ? 885 : W + 14);
    const u = { n:this.uid++, id, d, side:s, dir:s ? -1 : 1, lane, x, y:(this.rnd() - .5), hp, max:hp, cd:.2 + this.rnd() * .4, atk:9, slowT:0, slow:0, supT:0, sup:0, dread:0, move:0, walk:this.rnd() * 6, cov:null, age:0, leapT:1.5, hopT:9, stag:0 };
    this.units.push(u); this.ev.push({ e:'spawn', u, free }); return u;
  }
  deploy(s, id, lane) {
    if (this.over || !this.ready(s, id)) return false;
    const S = this.side[s]; S.muster = 0; if (S.left[id] !== undefined) S.left[id]--;
    this.spawn(s, id, lane); return true;
  }
  charge(s, id) {
    const S = this.side[s]; if (this.over || S.kills < this.chargeNeed(s) || UNITS[id].reserve === 1) return false;
    S.kills = 0; for (let l = 0; l < LANES; l++) this.spawn(s, id, l, true); this.ev.push({ e:'charge', side:s, id }); return true;
  }
  hurt(u, dmg, src, o = {}) {
    if (u.hp <= 0) return;
    const d = u.d, sm = src ? this.side[src.side].mods : {};
    if (o.ranged && !o.pierce) { if (u.cov) dmg *= 1 - Math.min(.82, u.cov.p + (d.coverBonus || 0) + (this.side[u.side].mods.sandbags ? .12 : 0)); if (d.shield) dmg *= 1 - d.shield; }
    if (d.demon) {
      if (!(src && (src.d.armourless || src.d.demonBonus))) dmg *= 1 - d.resist * (u.hal ? .2 : 1);
      if (src && src.d.demonBonus) dmg *= src.d.demonBonus;
      if (sm.blessed && src.d.f === 'chesterton' && o.ranged) dmg *= 1.4;
      if (d.big && src && src.d.bigBonus) dmg *= src.d.bigBonus / src.d.demonBonus;
    }
    if (sm.barbs && src.d.f === 'tluwa') dmg *= 1.25;
    u.hp -= dmg; u.hitT = .12;
    if (src && src.d.suppress) { u.supT = .5; u.sup = d.big ? .2 : src.d.suppress; }
    if (src && src.d.slow) { u.slowT = 1.8; u.slow = d.boss ? .25 : src.d.slow; }
    this.ev.push({ e:'hit', u, dmg, ranged:o.ranged, cov:!!u.cov && o.ranged });
    if (u.hp <= 0) this.kill(u, src);
  }
  kill(u, src) {
    u.hp = 0; const s = 1 - u.side; this.side[u.side].lost++;
    this.side[s].kills = Math.min(this.chargeNeed(s), this.side[s].kills + (u.d.big ? 4 : 1));
    if (s === 0) this.gold += u.d.bounty; this.ev.push({ e:'die', u, gold:s === 0 ? u.d.bounty : 0 });
    if (u.d.boss) this.end(true, 'boss');
  }
  end(win, why) { if (!this.over) { this.over = { win, why }; this.ev.push({ e:'end', win }); } }
  hitWall(u, dmg) { this.wall = Math.max(0, this.wall - dmg * (u.d.big ? 1.6 : 1)); this.ev.push({ e:'wall', u }); if (!this.wall) this.end(this.type === 'siege', 'wall'); }
  step(dt) {
    if (this.over) return;
    this.t += dt;
    if (this.limit) { this.time -= dt; if (this.time <= 0) { this.time = 0; return this.end(this.type === 'defend' ? true : this.type === 'siege' ? false : this.bar > 50, 'time'); } }
    this.side.forEach((S, i) => { S.muster = Math.min(MUSTER_MAX, S.muster + dt * S.rate * (S.mods.drill ? 1.12 : 1)); if (S.ai) this.think(i, dt); });
    if (this.bossAt !== null && this.t > this.bossAt) { this.bossAt = null; this.boss = this.spawn(1, 'guliat', 2, true); this.ev.push({ e:'boss' }); }
    const U = this.units, priests = U.filter(u => u.d.pray && u.hp > 0), scary = U.filter(u => u.d.dread && u.hp > 0);
    for (const u of U) {
      u.hal = false; u.safe = false; u.dread = 0;
      for (const p of priests) if (Math.abs(p.lane - u.lane) <= 1 && Math.abs(p.x - u.x) < p.d.pray * (this.side[p.side].mods.litany ? 1.3 : 1)) { if (p.side === u.side) u.safe = true; else if (u.d.demon) { u.hal = true; u.by = p; } }
      if (!u.d.demon) for (const s of scary) {
        const near = Math.abs(s.x - u.x) < s.d.dread * (s.side === u.side ? .5 : 1) && Math.abs(s.lane - u.lane) <= (s.d.big && s.side !== u.side ? 1 : 0);
        if (near) u.dread = Math.max(u.dread, (s.side === u.side ? .3 : s.d.big ? .6 : .4) * (u.d.brave ? 1 - u.d.brave : 1));
      }
      if (u.safe) u.dread = 0;
      // Prayer is not a switch: sometimes a demon falters, and nobody can say when.
      if (u.hal && !u.stag && this.rnd() < dt * (this.side[u.by.side].mods.litany ? .16 : .08)) { u.stag = u.d.big ? .8 : 1.5; this.ev.push({ e:'rebuke', u }); }
    }
    for (const u of U) if (u.hp > 0) this.act(u, dt);
    this.fly(dt);
    this.units = U.filter(u => u.hp > 0 && !u.gone).concat(this.units.slice(U.length));
  }
  front(u) { let best = null, bd = 1e9; for (const v of this.units) if (v.side !== u.side && v.lane === u.lane && v.hp > 0 && !v.gone) { const k = (v.x - u.x) * u.dir; if (k > -26 && k < bd) { bd = k; best = v; } } return [best, bd]; }
  act(u, dt) {
    const d = u.d, m = this.side[u.side].mods; u.age += dt; u.atk += dt; u.hitT = Math.max(0, (u.hitT || 0) - dt); u.move = 0;
    if (u.slowT > 0) u.slowT -= dt; if (u.supT > 0) u.supT -= dt;
    if (d.decay && u.age > 4) { u.hp -= d.decay * dt; if (u.hp <= 0) return this.kill(u, null); }
    if (u.stag > 0) { u.stag = Math.max(0, u.stag - dt); return; }
    let sp = d.speed * (u.slowT > 0 ? 1 - u.slow : 1) * (u.supT > 0 ? 1 - u.sup : 1) * (1 - u.dread * .35);
    const haste = (1 - u.dread * .6) * (m.bench && d.f === 'chesterton' ? 1.15 : 1) * (u.slowT > 0 ? .85 : 1);
    u.cd -= dt * haste;
    const [t, dist] = this.front(u), reach = 20 + (t && t.d.big ? 14 : 0) + (d.big ? 8 : 0), touching = t && dist <= Math.max(reach, d.shot ? 0 : Math.min(d.range, 60));
    u.cov = d.kind === 'M' ? this.cover[u.lane].find(c => Math.abs(c.x - (u.x + u.dir * 20)) < 14) || null : null;
    const goWall = this.wallX !== null && ((this.type === 'siege' && u.side === 0) || (this.type === 'defend' && u.side === 1)), wd = goWall ? (this.wallX - u.x) * u.dir : 1e9;
    const go = (v, lim = 1e9) => { const s = Math.min(v * dt, Math.max(0, lim)); u.x += u.dir * s; u.move = s > .01 ? v / 60 : 0; u.walk += s * .115; };
    if (d.pray) { // stays with the others, near the front but never leading if he can help it
      let lead = -1e9; for (const v of this.units) if (v.side === u.side && v !== u && v.lane === u.lane && v.hp > 0) lead = Math.max(lead, (v.x - u.x) * u.dir);
      if (t && dist < 150) return; if (lead > -1e8 && lead < 34 && t && dist < 420) return; if (wd < 90) return; go(sp); return this.exit(u);
    }
    if (d.boss) { u.hopT -= dt; if (u.hopT <= 0 && !touching) { u.hopT = 5 + this.rnd() * 3; let bl = u.lane, bs = -1; for (const l of [u.lane - 1, u.lane, u.lane + 1]) if (l >= 0 && l < LANES) { const s = this.units.filter(v => v.side !== u.side && v.lane === l && v.hp > 0).length + this.rnd() * 1.5; if (s > bs) { bs = s; bl = l; } } if (bl !== u.lane) { u.from = u.lane; u.hop = 1; u.lane = bl; } } if (u.hop > 0) u.hop = Math.max(0, u.hop - dt * 1.6); }
    if (d.leap && t && dist > 70 && dist < 190 && (u.leapT -= dt) <= 0) { u.leapT = 3; u.x += u.dir * (dist - 34); u.jump = .35; u.cd = .1; this.ev.push({ e:'leap', u }); }
    if (u.jump > 0) u.jump -= dt;
    if (d.throwDmg && !u.thrown && t && dist < d.throwRange) { u.thrown = 1; u.atk = 0; this.shoot(u, t, d.throwDmg, 'javelin'); }
    if (m.grenades && u.id === 'soldier' && !u.nade && t && dist < 170 && dist > 40) { u.nade = 1; this.shots.push({ k:'grenade', x:u.x, x0:u.x, lane:u.lane, y:u.y, tx:t.x + t.dir * 14, v:300, src:u, dir:u.dir }); this.ev.push({ e:'throw', u }); }
    if (touching && !(d.shot && !d.dmg)) {
      if (u.cd <= 0) {
        if (d.shot && d.rate < .3) this.fire(u, t);
        else {
          let dm = d.shot ? Math.max(7, Math.min(16, d.dmg * .8)) * (m.bayonets && d.f === 'chesterton' ? 2 : 1) : d.dmg;
          u.cd = d.shot ? .8 : d.rate; u.atk = 0; this.ev.push({ e:'melee', u, t });
          if (d.splash) { for (const v of [...this.units]) if (v.side !== u.side && v.lane === u.lane && Math.abs(v.x - u.x) < d.splash) this.hurt(v, dm * (v === t ? 1 : .6), u); } else this.hurt(t, dm, u);
        }
      }
      return;
    }
    const inR = t && d.shot && dist <= d.range;
    if (d.kind === 'M' && inR) {
      const c = u.cov ? null : this.cover[u.lane].map(c => (c.x - u.dir * 20 - u.x) * u.dir).filter(k => k > 2 && k < 130 && k < dist - 80).sort((a, b) => a - b)[0];
      if (c !== undefined && c !== null) return go(sp * 1.15, c); if (u.cd <= 0) this.fire(u, t); return;
    }
    if (inR && u.cd <= 0) this.fire(u, t);
    if (goWall && wd < (d.shot ? Math.min(d.range * .55, 170) : 34) && !(t && dist < wd)) { if (u.cd <= 0) { u.cd = Math.max(d.rate, .13); u.atk = 0; if (d.shot) this.ev.push({ e:'fire', u, k:d.shot, wall:1 }); this.hitWall(u, d.dmg * (d.shot ? .55 : 1)); } return; }
    go(sp * (inR && d.kind === 'A' ? .5 : 1), t ? dist - reach + 1 : 1e9); this.exit(u);
  }
  exit(u) {
    if (u.dir > 0 ? u.x < W + 20 : u.x > -20) return;
    if (u.d.boss) { u.x = W + 14; u.lane = Math.floor(this.rnd() * LANES); } else u.gone = true;
    if (this.type === 'siege' || this.type === 'defend') return;
    const v = u.d.breach || 5; this.bar = Math.max(0, Math.min(100, this.bar + (u.side ? -v : v))); this.ev.push({ e:'cross', u });
    if (this.bar <= 0) this.end(false, 'bar'); else if (this.bar >= 100 && this.type !== 'boss') this.end(true, 'bar');
  }
  fire(u, t) { u.cd = u.d.rate * (.9 + this.rnd() * .2); u.atk = 0; this.shoot(u, t, u.d.dmg, u.d.shot); this.ev.push({ e:'fire', u, k:u.d.shot }); }
  shoot(u, t, dmg, k) {
    const acc = u.d.acc * (1 - u.dread * .7) * (u.d.kind === 'A' && u.move ? .92 : 1), v = { rifle:1700, mg:1700, rail:4200, arrow:470, bolt:620, javelin:430 }[k];
    this.shots.push({ k, x:u.x + u.dir * 18, x0:u.x, lane:u.lane, y:u.y, t, hit:this.rnd() < acc, dmg, v, src:u, dir:u.dir, pierce:u.d.pierce && k !== 'javelin' ? u.d.pierce : 0, done:[], tx:t.x });
  }
  fly(dt) {
    for (const s of this.shots) {
      const px = s.x; s.x += s.dir * s.v * dt;
      if (s.k === 'grenade') { if ((s.x - s.tx) * s.dir >= 0) { s.dead = 1; this.ev.push({ e:'boom', x:s.tx, lane:s.lane }); for (const v of [...this.units]) if (v.side !== s.src.side && v.lane === s.lane && Math.abs(v.x - s.tx) < 62) this.hurt(v, 36, s.src, {}); } continue; }
      if (s.pierce) { for (const v of [...this.units]) if (v.side !== s.src.side && v.lane === s.lane && v.hp > 0 && !s.done.includes(v.n) && (v.x - px) * s.dir >= -8 && (v.x - s.x) * s.dir <= 0) { s.done.push(v.n); this.hurt(v, s.dmg, s.src, { ranged:1, pierce:1 }); if (s.done.length >= s.pierce) { s.dead = 1; break; } } }
      else if (s.t.hp > 0 && !s.t.gone) { if ((s.x - s.t.x) * s.dir >= 0 && !s.past) { if (s.hit) { this.hurt(s.t, s.dmg, s.src, { ranged:1 }); s.dead = 1; } else { s.past = 1; s.life = .25; if (s.t.cov) this.ev.push({ e:'miss', u:s.t }); } } }
      if (s.past && (s.life -= dt) < 0) s.dead = 1; if (s.x < -60 || s.x > W + 60 || (s.x - s.x0) * s.dir > 900) s.dead = 1;
    }
    this.shots = this.shots.filter(s => !s.dead);
  }
  // The opponent (and the test player). It plays by the same rules you do.
  think(i, dt) {
    const S = this.side[i], n = this.chargeNeed(i);
    if (S.kills >= n) { const c = S.units.filter(id => UNITS[id].muster < 5.5 && UNITS[id].kind === 'A' && UNITS[id].reserve !== 1); if (c.length) this.charge(i, c[0]); }
    if (!S.next) {
      const w = {}; for (const id of S.units) if (S.left[id] !== 0) w[id] = (S.weights && S.weights[id]) || 1;
      if (!Object.keys(w).length) return;
      const foes = this.units.filter(u => u.side !== i);
      if (w.gunner) w.gunner *= 1.4;
      if (w.chaplain) w.chaplain = foes.some(u => u.d.demon) && this.units.filter(u => u.side === i && u.d.pray).length < 2 ? 3 : .02;
      if (w.hunter) w.hunter *= foes.some(u => u.d.big) ? 6 : .4; if (w.railgun) w.railgun *= foes.some(u => u.d.big) ? 9 : .1;
      if (w.greater && (this.t < 22 || this.units.some(u => u.id === 'greater'))) w.greater = .001; if (w.lesser && this.t < 14) w.lesser = .001; if (w.demoniac && this.t < 7) w.demoniac *= .1;
      if (w.bolter) { const c = [0,0,0,0,0]; foes.forEach(u => c[u.lane]++); if (Math.max(...c) > 3) w.bolter *= 3; }
      S.next = pick(w, this.rnd()); S.wait = .15 + this.rnd() * (S.lag ?? .9);
    }
    if (!this.ready(i, S.next) || (S.wait -= dt) > 0) return;
    const d = UNITS[S.next]; let best = 0, bs = -1e9;
    for (let l = 0; l < LANES; l++) {
      let mine = 0, foe = 0, adv = 0, marks = 0, priest = 0, big = 0;
      for (const u of this.units) { if (u.lane !== l) continue; const p = u.d.muster * (u.hp / u.max); if (u.side === i) mine += p; else { foe += p; adv = Math.max(adv, u.dir > 0 ? u.x / W : 1 - u.x / W); if (u.d.kind === 'M') marks++; if (u.d.pray) priest++; if (u.d.big) big++; } }
      let s = (foe - mine) * (.45 + adv) + adv * 2 + this.rnd() * 3.2; if (!foe) s += mine ? .3 : 1.6;
      if (d.demon) s += marks * .5 - priest * 1.6; if (d.pray || d.bigBonus || d.armourless) s += big * 9; if (d.kind === 'M' && mine && foe) s += .8;
      if (s > bs) { bs = s; best = l; }
    }
    this.deploy(i, S.next, best); S.next = null;
  }
}
if (typeof module !== 'undefined') module.exports = { Battle, LANES, W };
