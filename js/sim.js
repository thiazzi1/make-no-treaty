// The battle itself. No drawing here, so it can also run without a screen for balance tests.
if (typeof require !== 'undefined' && typeof UNITS === 'undefined') Object.assign(globalThis, require('./data.js'));
const LANES = 5, W = 1000, MUSTER_MAX = 14;
const PROT = { bags:.6, wall:.6, crate:.5, car:.55, rock:.55, log:.45, tree:.45, reeds:.4, pillar:.6, drums:.45 };
const pick = (w, r) => { let s = 0, k; for (k in w) s += w[k]; r *= s; for (k in w) if ((r -= w[k]) <= 0) return k; return k; };

class Battle {
  // planes are kept apart from units, so nothing on the ground can see, block or hurt one.
  // left/right: { units:[ids], mods:{}, rate, weights? , extraReserve }
  constructor(o) {
    this.o = o; this.type = o.type || 'field'; this.time = o.time || 100; this.limit = this.time; this.t = 0; this.rnd = o.rnd || Math.random;
    this.ground = o.ground || {}; this.units = []; this.planes = []; this.shots = []; this.ev = []; this.bar = 50; this.over = null; this.gold = 0; this.uid = 1; this.wallMax = this.wall = o.wall || 0;
    this.wallX = this.type === 'siege' ? 900 : this.type === 'defend' ? 105 : null;
    this.side = [o.left, o.right].map(s => ({ mods:{}, rate:1, ...s, muster:1.2, kills:0, lost:0, dealt:{}, stopped:{}, felled:{}, sentBy:{}, charges:0, sent:0, next:null, wait:1, left:{}, apart:{}, hold:{} })); this.side.forEach(s => s.units.forEach(id => { if (UNITS[id].apart) { s.apart[id] = UNITS[id].muster * .5; s.hold[id] = 1; } }));
    this.side.forEach(s => s.units.forEach(id => { if (s.limits && s.limits[id]) s.left[id] = s.limits[id]; else if (UNITS[id].reserve && !(s.plenty && UNITS[id].reserve > 1 && !UNITS[id].strict)) s.left[id] = UNITS[id].reserve + (s.mods.guides && UNITS[id].f === 'tluwa' ? 3 : 0); })); this.side.forEach(s => s.full = { ...s.left });
    this.cover = [];
    const kinds = o.cover || ['wall','log','rock'];
    for (let l = 0; l < LANES; l++) {
      const row = [], n = 3 + (l % 2), a = this.type === 'defend' ? 190 : 150, b = this.type === 'siege' ? 780 : 850;
      for (let i = 0; i < n; i++) { const k = kinds[Math.floor(this.rnd() * kinds.length)]; row.push({ x: a + (b - a) * (i + .5 + (this.rnd() - .5) * .5) / n, kind:k, p:PROT[k], hp:k === 'drums' ? 90 : 1e9 }); }
      this.cover.push(row);
    }
    this.bossAt = this.type === 'boss' ? 22 : null;
    this.flags = this.type === 'flags' ? [-1, -1, -1, -1, -1] : null; // -1 nobody, 0 ours, 1 theirs
    this.convoy = this.type === 'convoy' ? { total:o.trucks, sent:0, stopped:0, away:0, need:o.need, next:7 } : null;
    this.slideAt = this.ground.avalanche ? 15 : null; this.slide = null;
    if (this.type === 'boss' || this.convoy || o.endless) this.limit = 0; if (o.endless) { this.base = this.side[1].rate; this.wave = 0; }
  }
  chargeNeed(s) { if (this.o.chargeAt) return this.o.chargeAt; return this.side[s].mods.phones ? 15 : 20; }
  cost(s, id) { return UNITS[id].muster; }
  meter(s, id) { const S = this.side[s]; return UNITS[id].apart ? S.apart[id] || 0 : S.muster; } // how far along this unit's clock is
  few(s, id) { const d = UNITS[id]; return d.reserve === 1 || !!d.strict || !!(d.big && this.side[s].left[id] !== undefined); } // too scarce for a Full Charge
  ready(s, id) { const S = this.side[s]; return this.meter(s, id) >= this.cost(s, id) && (S.left[id] === undefined || S.left[id] > 0); }
  spawn(s, id, lane, free) {
    if (UNITS[id].flyby) { const d = UNITS[id], p = { n:this.uid++, id, d, side:s, dir:s ? -1 : 1, lane, x:s ? W + 240 : -240, y:0, hp:1, max:1, cd:0, atk:9, walk:0, move:1, age:0, done:new Set(), tick:0, rkt:90 }; this.planes.push(p); this.ev.push({ e:'spawn', u:p, free }); return p; }
    const d = UNITS[id], m = this.side[s].mods, hp = d.hp * (m.plates && d.f === 'chesterton' ? 1.25 : 1) * (d.boss ? this.o.bossHp || 1 : 1) * (m.plates && d.f === 'odinist' && !d.vehicle ? 1.25 : 1);
    const x = s === 0 ? (this.type === 'defend' ? 118 : -14) : (this.type === 'siege' ? 885 : this.ground.tunnel && d.demon && this.rnd() < .6 ? 420 + this.rnd() * 260 : W + 14);
    const u = { n:this.uid++, id, d, side:s, dir:s ? -1 : 1, lane, x, y:(this.rnd() - .5), hp, max:hp, cd:.2 + this.rnd() * .4, atk:9, slowT:0, slow:0, supT:0, sup:0, dread:0, move:0, walk:this.rnd() * 6, cov:null, age:0, leapT:1.5, hopT:9, stag:0 };
    if (s && x < W && this.type !== 'siege') this.ev.push({ e:'burrow', u }); this.units.push(u); this.ev.push({ e:'spawn', u, free }); return u;
  }
  deploy(s, id, lane) {
    if (this.over || !this.ready(s, id)) return false;
    const S = this.side[s]; if (UNITS[id].apart) S.apart[id] = 0; else S.muster = 0; S.sent++; S.sentBy[id] = (S.sentBy[id] || 0) + 1; if (S.left[id] !== undefined) S.left[id]--;
    this.spawn(s, id, lane); return true;
  }
  charge(s, id) {
    const S = this.side[s]; if (this.over || S.kills < this.chargeNeed(s) || this.few(s, id)) return false;
    S.kills = 0; S.charges++; for (let l = 0; l < LANES; l++) this.spawn(s, id, l, true); this.ev.push({ e:'charge', side:s, id }); return true;
  }
  hurt(u, dmg, src, o = {}) {
    if (u.hp <= 0) return;
    const d = u.d, sm = src ? this.side[src.side].mods : {};
    if (o.ranged && !o.pierce) { if (u.cov) dmg *= 1 - Math.min(.82, u.cov.p + (d.coverBonus || 0) + (this.side[u.side].mods.sandbags ? .12 : 0)); if (d.shield) dmg *= 1 - d.shield; }
    if (d.armour && !(src && src.d.ap) && !o.ap) dmg *= 1 - d.armour * (o.ranged ? (sm.apr && src.d.f === 'odinist' ? .5 : 1) : .55);
    if (u.weakT > 0) dmg *= 1.45;
    if (u.cov && u.cov.kind === 'drums' && o.ranged) { u.cov.hp -= dmg * 1.6; if (u.cov.hp <= 0) this.burst(u.cov, u.lane); }
    if (src && src.d.brother && this.pair(src)) dmg *= sm.oaths ? 1.25 : 1.12;
    if (d.demon) {
      if (!(src && (src.d.armourless || src.d.demonBonus))) dmg *= 1 - d.resist * (1 - .95 * (u.hal || 0));
      if (src && src.d.demonBonus) dmg *= src.d.demonBonus;
      if (sm.blessed && src.d.f === 'chesterton' && o.ranged) dmg *= 1.4;
      if (d.big && src && src.d.bigBonus) dmg *= src.d.bigBonus / src.d.demonBonus;
    }
    if (sm.barbs && src.d.f === 'tluwa') dmg *= 1.25;
    if (src) { const D = this.side[src.side].dealt; D[src.id] = (D[src.id] || 0) + Math.min(dmg, u.hp); }
    u.hp -= dmg; u.hitT = .12;
    if (src && src.d.suppress) { u.supT = .5; u.sup = d.big ? .2 : src.d.suppress; }
    if (src && src.d.weaken && (d.big || d.demon)) u.weakT = 3.5;
    if (src && src.d.slow) { u.slowT = 1.8; u.slow = d.boss ? .25 : src.d.slow; }
    this.ev.push({ e:'hit', u, dmg, ranged:o.ranged, cov:!!u.cov && o.ranged });
    if (u.hp <= 0) this.kill(u, src);
  }
  // one pass down one lane: cannon for everybody in it, and a rocket every so often
  fly_(p, dt) {
    const d = p.d; p.age += dt; p.x += p.dir * d.speed * dt; p.walk += dt * 60; const at = p.x + p.dir * 200; if (at < -30 || at > W + 30) { if ((p.x - W / 2) * p.dir > W / 2 + 260) p.gone = true; return; }
    for (const v of [...this.units]) if (v.side !== p.side && v.lane === p.lane && v.hp > 0 && !p.done.has(v.n) && (at - v.x) * p.dir >= 0) { p.done.add(v.n); this.hurt(v, v.d.big ? d.dmgBig : d.dmg, p, {}); }
    if ((p.tick -= d.speed * dt) <= 0) { p.tick = 34; this.ev.push({ e:'strafe', x:at, lane:p.lane, dir:p.dir }); } if ((p.rkt -= d.speed * dt) <= 0) { p.rkt = 215; this.blast(at + p.dir * 40, p.lane, d.blast, d.rocket / .65, p); }
  }
  pair(u) { return this.units.some(v => v !== u && v.side === u.side && v.lane === u.lane && v.d.brother && v.hp > 0 && Math.abs(v.x - u.x) < 150); }
  burst(c, lane) { if (c.gone) return; c.gone = 1; this.cover[lane] = this.cover[lane].filter(x => x !== c); this.ev.push({ e:'boom', x:c.x, lane, big:1 }); for (const v of [...this.units]) if (v.lane === lane && v.hp > 0 && Math.abs(v.x - c.x) < 80) this.hurt(v, 75, null, { ap:1 }); }
  blast(x, lane, r, dmg, src, main) { const k = this.side[src.side].mods.shells ? 1.25 : 1; this.ev.push({ e:'boom', x, lane, r:r * k, k:src.d.shot }); for (const v of [...this.units]) if (v.side !== src.side && v.lane === lane && v.hp > 0 && Math.abs(v.x - x) < r * k) this.hurt(v, dmg * k * (v === main ? 1 : .65), src, {}); for (const c of [...this.cover[lane]]) if (c.kind === 'drums' && Math.abs(c.x - x) < r) this.burst(c, lane); }
  kill(u, src) {
    if (u.dying) return; u.dying = 1;
    if (u.d.passive && this.convoy) { this.convoy.stopped++; if (this.convoy.stopped >= this.convoy.need) this.end(true, 'convoy'); }
    if (src && src.d.frenzy && src.hp > 0 && this.side[src.side].mods.fury) src.hp = Math.min(src.max, src.hp + 35);
    u.hp = 0; const s = 1 - u.side; this.side[u.side].lost++; this.side[s].felled[u.id] = (this.side[s].felled[u.id] || 0) + 1; if (src) { const T = this.side[src.side].stopped; T[src.id] = (T[src.id] || 0) + 1; src.k = (src.k || 0) + 1; if (!src.side && !src.d.vehicle && !src.d.flyby && src.k > (this.star ? this.star.k : 0)) this.star = { id:src.id, k:src.k }; }
    if (!(src && src.d.flyby)) this.side[s].kills = Math.min(this.chargeNeed(s), this.side[s].kills + (u.d.big ? 4 : 1)); // a plane earns nobody a Full Charge
    if (u.d.avenge && !this.over && this.rnd() < u.d.avenge) { this.ev.push({ e:'avenge', side:u.side, lane:u.lane }); this.spawn(u.side, 'strafe', u.lane, true); }
    if (s === 0) this.gold += u.d.bounty; this.ev.push({ e:'die', u, src, gold:s === 0 ? u.d.bounty : 0 });
    if (u.d.boss) this.end(true, 'boss');
  }
  end(win, why) { if (!this.over) { this.over = { win, why }; this.ev.push({ e:'end', win }); } }
  hitWall(u, dmg) { const D = this.side[u.side].dealt; D[u.id] = (D[u.id] || 0) + dmg; this.wall = Math.max(0, this.wall - dmg * (u.d.big ? 1.6 : 1)); this.ev.push({ e:'wall', u }); if (!this.wall) this.end(this.type === 'siege', 'wall'); }
  step(dt) {
    if (this.over) return;
    this.t += dt;
    if (this.limit) { this.time -= dt; if (this.time <= 0) { this.time = 0; return this.end(this.type === 'defend' ? true : this.type === 'siege' ? false : this.bar > 50, 'time'); } }
    if (this.o.endless) { this.side[1].rate = this.base * (1 + this.t / 100); if (this.t > (this.wave + 1) * 45) { this.wave++; const R = this.side[1].units.filter(id => !UNITS[id].flyby).sort((a, b) => UNITS[b].muster - UNITS[a].muster), n = Math.min(4, 1 + Math.floor(this.wave / 3)); for (let i = 0; i < n; i++) this.spawn(1, R[i % 2], Math.floor(this.rnd() * LANES), true); const S0 = this.side[0]; for (const u in S0.left) S0.left[u] = Math.max(S0.left[u], S0.full[u]); this.ev.push({ e:'wave', n:this.wave }); } }
    this.side.forEach((S, i) => { const up = dt * S.rate * (S.mods.drill ? 1.12 : 1); S.muster = Math.min(MUSTER_MAX, S.muster + up); for (const id in S.apart) S.apart[id] = Math.min(UNITS[id].muster, S.apart[id] + up); if (S.ai) this.think(i, dt); });
    if (this.bossAt !== null && this.t > this.bossAt) { this.bossAt = null; this.boss = this.spawn(1, this.o.boss || 'guliat', 2, true); this.ev.push({ e:'boss' }); }
    if (this.flags) { for (let l = 0; l < LANES; l++) { const n = [0, 0]; for (const u of this.units) if (u.lane === l && u.hp > 0 && Math.abs(u.x - W / 2) < 60) n[u.side]++; const o = n[0] && !n[1] ? 0 : n[1] && !n[0] ? 1 : this.flags[l]; if (o !== this.flags[l]) { this.flags[l] = o; this.ev.push({ e:'flag', lane:l, side:o }); } }
      const k = this.flags.filter(f => f === 0).length - this.flags.filter(f => f === 1).length; this.bar = Math.max(0, Math.min(100, this.bar + k * dt * .75)); if (this.bar <= 0) return this.end(false, 'bar'); if (this.bar >= 100) return this.end(true, 'bar'); }
    if (this.convoy) { const c = this.convoy; if (c.sent < c.total && (c.next -= dt) <= 0) { c.next = 9.5; c.sent++; let l; do l = Math.floor(this.rnd() * LANES); while (l === c.last); c.last = l; this.spawn(1, 'truck', l, true); this.ev.push({ e:'truck', lane:l }); } }
    if (this.slideAt !== null && this.t > this.slideAt) { if (!this.slide) { this.slide = { lane:Math.floor(this.rnd() * LANES), at:this.t + 4 }; this.ev.push({ e:'rumble', lane:this.slide.lane }); } else if (this.t > this.slide.at) { const l = this.slide.lane; this.ev.push({ e:'slide', lane:l }); for (const u of [...this.units]) if (u.lane === l && u.x > 230 && u.x < 770) this.hurt(u, u.d.big ? 260 : 220, null, { ap:1 }); this.slide = null; this.slideAt = this.t + 15 + this.rnd() * 6; } }
    const U = this.units, chants = U.filter(u => u.d.chant && u.hp > 0), priests = U.filter(u => u.d.pray && u.hp > 0), scary = U.filter(u => u.d.dread && u.hp > 0);
    for (const u of U) {
      u.hal = 0; u.safe = 0; u.dread = 0; u.glad = 0; u.hasty = chants.some(p => p !== u && p.side === u.side && Math.abs(p.lane - u.lane) <= 1 && Math.abs(p.x - u.x) < p.d.chant);
      for (const p of priests) if (Math.abs(p.lane - u.lane) <= 1 && Math.abs(p.x - u.x) < p.d.pray * (this.side[p.side].mods.litany ? 1.3 : 1)) { const k = Math.min(1, p.age / (this.side[p.side].mods.litany ? 3 : 5)); if (p.side === u.side) u.safe = Math.max(u.safe, k); else if (u.d.demon && k > u.hal) { u.hal = k; u.by = p; } }
      if (!u.d.demon) for (const s of scary) {
        const near = Math.abs(s.x - u.x) < s.d.dread * (s.side === u.side ? .5 : 1) && Math.abs(s.lane - u.lane) <= (s.d.big && s.side !== u.side ? 1 : 0);
        if (near && s.side === u.side && s.d.f === 'blackroot' && (u.d.f === 'odinist' || u.d.f === 'blackroot')) { u.glad = 1; continue; } // their own side feels wonderful
        if (near) u.dread = Math.max(u.dread, (s.side === u.side ? .3 : s.d.big ? .6 : .4) * (u.d.brave ? 1 - u.d.brave : 1));
      }
      u.dread *= 1 - u.safe;
      // Prayer is not a switch: sometimes a demon falters, and nobody can say when.
      if (u.hal > .6 && !u.stag && this.rnd() < dt * (this.side[u.by.side].mods.litany ? .16 : .08)) { u.stag = u.d.big ? .8 : 1.5; this.ev.push({ e:'rebuke', u }); }
    }
    for (const u of U) if (u.hp > 0) this.act(u, dt);
    this.fly(dt); for (const p of this.planes) this.fly_(p, dt); this.planes = this.planes.filter(p => !p.gone);
    this.units = U.filter(u => u.hp > 0 && !u.gone).concat(this.units.slice(U.length));
  }
  front(u) { let best = null, bd = 1e9; for (const v of this.units) if (v.side !== u.side && v.lane === u.lane && v.hp > 0 && !v.gone) { const k = (v.x - u.x) * u.dir; if (k > -26 && k < bd) { bd = k; best = v; } } return [best, bd]; }
  act(u, dt) {
    const d = u.d, m = this.side[u.side].mods; u.age += dt; u.atk += dt; u.hitT = Math.max(0, (u.hitT || 0) - dt); u.move = 0;
    if (u.slowT > 0) u.slowT -= dt; if (u.weakT > 0) u.weakT -= dt; if (u.supT > 0) u.supT -= dt;
    if (d.decay && u.age > 4) { u.hp -= d.decay * dt; if (u.hp <= 0) return this.kill(u, null); }
    if (u.stag > 0) { u.stag = Math.max(0, u.stag - dt); return; }
    let sp = d.speed * (u.slowT > 0 ? 1 - u.slow : 1) * (u.supT > 0 ? 1 - u.sup : 1) * (1 - u.dread * .35) * (u.hasty ? 1.25 : 1) * (u.glad ? 1.2 : 1);
    const G = this.ground; if (G.mud && G.mud.includes(u.lane) && d.f !== 'tluwa') sp *= .6; if (G.snow && !d.snowshoes && !d.demon && !(m.skis && d.f === 'odinist')) sp *= d.vehicle ? .92 : .8;
    const wild = d.frenzy && u.hp < u.max / 2; if (wild) sp *= 1.35;
    if (d.surge) { u.surgeT = (u.surgeT ?? 2) - dt; if (u.surgeT < -1.1) u.surgeT = 2.4 + this.rnd() * 2; sp *= u.surgeT < 0 ? 2.6 : .62; }
    if (d.burst) { u.surgeT = (u.surgeT ?? 6) - dt; if (u.surgeT < -.7) u.surgeT = 5 + this.rnd() * 3; if (u.surgeT < 0) sp *= 3.6; if (u.hp < u.max / 2 && this.side[1 - u.side].mods.slingshot && !u.slung) { u.slung = 1; u.stag = 4; this.ev.push({ e:'sling', u }); } }
    const sight = !d.shot || !G.fog || d.fogsight ? 1 : (m.optics && u.id === 'sworn') ? 1 : .55, range = d.range * sight * (m.optics && u.id === 'sworn' ? 1.15 : 1);
    const haste = (u.glad ? 1.3 : 1) * (wild ? 1.35 : 1) * (d.surge && u.surgeT < 0 ? 1.4 : 1) * (1 - u.dread * .6) * (m.bench && d.f === 'chesterton' ? 1.15 : 1) * (u.slowT > 0 ? .85 : 1);
    u.cd -= dt * haste;
    const [t, dist] = this.front(u), reach = 20 + (t && t.d.big ? 14 : 0) + (d.big ? 8 : 0), touching = t && dist <= Math.max(reach, d.shot ? 0 : Math.min(range, 60));
    u.cov = d.kind === 'M' ? this.cover[u.lane].find(c => Math.abs(c.x - (u.x + u.dir * 20)) < 14) || null : null;
    const goWall = this.wallX !== null && ((this.type === 'siege' && u.side === 0) || (this.type === 'defend' && u.side === 1)), wd = goWall ? (this.wallX - u.x) * u.dir : 1e9;
    const go = (v, lim = 1e9) => { const s = Math.min(v * dt, Math.max(0, lim)); u.x += u.dir * s; u.move = s > .01 ? v / 60 : 0; u.walk += s * .115; };
    if (d.passive) { go(sp); return this.exit(u); }
    if (d.nade) { u.nadeT = (u.nadeT ?? .5) - dt; if (t && dist < d.nade.range && dist > 38 && u.nadeT <= 0) { u.nadeT = d.nade.every; this.shots.push({ k:'grenade', x:u.x, x0:u.x, lane:u.lane, y:u.y, tx:t.x + (t.move ? t.dir * 18 : 0), v:330, src:u, dir:u.dir, r:d.nade.r, dm:d.nade.dmg }); this.ev.push({ e:'throw', u }); } }
    if (d.unarmed && (touching || goWall && wd < 40)) { if (!touching) u.gone = true; return; } // nothing he can do but sit there and be shot at
    if (d.push && t && dist <= reach + 4) { // leans on them until they move
      const k = t.d.boss ? 0 : t.d.big ? .3 : 1, end = t.side ? (this.type === 'siege' ? 880 : W - 8) : (this.type === 'defend' ? 120 : 8), room = Math.max(0, (end - t.x) * u.dir), s = Math.min(room, d.push * k * dt * (u.slowT > 0 ? 1 - u.slow : 1));
      for (const v of this.units) if (v.side !== u.side && v.lane === u.lane && v.hp > 0 && !v.d.boss && (v.x - u.x) * u.dir > -26 && (v.x - t.x) * u.dir < 12) { v.x += u.dir * s; v.shoved = .15; }
      u.x += u.dir * s; u.move = s ? .4 : 0; u.walk += s * .115; if ((u.ramT = (u.ramT ?? 0) - dt) <= 0) { u.ramT = .7; this.ev.push({ e:'melee', u, t }); this.hurt(t, d.crush, u); } if (u.cd <= 0 && t.hp > 0) this.fire(u, t); return;
    }
    if (d.ram && t && dist < 30 && !u.rammed) { u.rammed = 1; this.ev.push({ e:'melee', u, t }); this.hurt(t, d.ram, u); }
    if (d.pray || d.chant) { // stays with the others, near the front but never leading if he can help it
      let lead = -1e9; for (const v of this.units) if (v.side === u.side && v !== u && v.lane === u.lane && v.hp > 0) lead = Math.max(lead, (v.x - u.x) * u.dir);
      if (t && dist < 150) return; if (lead > -1e8 && lead < 34 && t && dist < 420) return; if (wd < 90) return; go(sp); return this.exit(u);
    }
    if (d.hops) { u.hopT -= dt; if (u.hopT <= 0 && !touching) { u.hopT = 5 + this.rnd() * 3; let bl = u.lane, bs = -1; for (const l of [u.lane - 1, u.lane, u.lane + 1]) if (l >= 0 && l < LANES) { const s = this.units.filter(v => v.side !== u.side && v.lane === l && v.hp > 0).length + this.rnd() * 1.5; if (s > bs) { bs = s; bl = l; } } if (bl !== u.lane) { u.from = u.lane; u.hop = 1; u.lane = bl; } } if (u.hop > 0) u.hop = Math.max(0, u.hop - dt * 1.6); }
    if (d.leap && t && dist > 70 && dist < 190 && (u.leapT -= dt) <= 0) { u.leapT = 3; u.x += u.dir * (dist - 34); u.jump = .35; u.cd = .1; this.ev.push({ e:'leap', u }); }
    if (u.jump > 0) u.jump -= dt;
    if (d.throwDmg && !u.thrown && t && dist < d.throwRange) { u.thrown = 1; u.atk = 0; this.shoot(u, t, d.throwDmg, 'javelin'); }
    if (m.grenades && u.id === 'soldier' && !u.nade && t && dist < 170 && dist > 40) { u.nade = 1; this.shots.push({ k:'grenade', x:u.x, x0:u.x, lane:u.lane, y:u.y, tx:t.x + t.dir * 14, v:300, src:u, dir:u.dir }); this.ev.push({ e:'throw', u }); }
    if (touching && !(d.shot && !d.dmg)) {
      if (d.vehicle && d.shot && !t.d.big && u.cd > .1) return; // guns still work at arm's length
      if (u.cd <= 0) {
        if (d.shot && (d.rate < .3 || d.shot === 'shotgun' || d.vehicle || d.boss)) this.fire(u, t);
        else {
          let dm = d.lob || d.shot === 'rocket' ? 9 : d.shot ? Math.max(7, Math.min(16, d.dmg * .8)) * (m.bayonets && d.f === 'chesterton' ? 2 : 1) : d.dmg;
          u.cd = d.shot ? .8 : d.rate; u.atk = 0; this.ev.push({ e:'melee', u, t });
          if (d.splash) { for (const v of [...this.units]) if (v.side !== u.side && v.lane === u.lane && Math.abs(v.x - u.x) < d.splash) this.hurt(v, dm * (v === t ? 1 : .6), u); } else this.hurt(t, dm, u);
        }
      }
      return;
    }
    const inR = t && d.shot && dist <= range && !(d.minRange && dist < d.minRange);
    if (d.kind === 'M' && inR) {
      const c = u.cov ? null : this.cover[u.lane].map(c => (c.x - u.dir * 20 - u.x) * u.dir).filter(k => k > 2 && k < 130 && k < dist - 80).sort((a, b) => a - b)[0];
      if (c !== undefined && c !== null) return go(sp * 1.15, c); if (u.cd <= 0) this.fire(u, t); return;
    }
    if (inR && u.cd <= 0) this.fire(u, t);
    if (goWall && wd < (d.shot ? Math.min(range * .55, 170) : 34) && !(t && dist < wd)) { if (u.cd <= 0 && d.dmg) { u.cd = Math.max(d.rate, .13); u.atk = 0; if (d.shot) this.ev.push({ e:'fire', u, k:d.shot, wall:1 }); this.hitWall(u, d.dmg * (d.shot ? .55 : 1)); } return; }
    go(sp * (inR && d.kind === 'A' ? .5 : 1), t ? dist - reach + 1 : 1e9); this.exit(u);
  }
  exit(u) {
    if (u.dir > 0 ? u.x < W + 20 : u.x > -20) return;
    if (u.d.boss) { u.x = W + 14; u.lane = Math.floor(this.rnd() * LANES); } else u.gone = true;
    if (u.d.passive && this.convoy) { this.convoy.away++; this.ev.push({ e:'away', u }); if (this.convoy.away > this.convoy.total - this.convoy.need) this.end(false, 'convoy'); return; }
    if (this.type === 'siege' || this.type === 'defend' || this.convoy) return;
    const v = (u.d.breach || 5) * (this.flags ? .5 : 1); this.bar = Math.max(0, Math.min(100, this.bar + (u.side ? -v : v))); this.ev.push({ e:'cross', u });
    if (this.bar <= 0) this.end(false, 'bar'); else if (this.bar >= 100 && this.type !== 'boss') this.end(true, 'bar');
  }
  fire(u, t) { u.cd = u.d.rate * (.9 + this.rnd() * .2); u.atk = 0; this.shoot(u, t, u.d.dmg, u.d.shot); this.ev.push({ e:'fire', u, k:u.d.shot }); }
  shoot(u, t, dmg, k) {
    const acc = u.d.acc * (u.glad ? .85 : 1) * (1 - u.dread * .7) * (u.d.kind === 'A' && u.move ? .92 : 1), v = { rifle:1700, mg:1700, pistol:1500, rail:4200, arrow:470, bolt:620, javelin:430, shotgun:1500, rocket:620, shell:1500, cannon:1500, mortar:330, bottle:300 }[k];
    if (u.d.lob) { this.shots.push({ k:'grenade', look:k, x:u.x, x0:u.x, lane:u.lane, y:u.y, tx:t.x + (t.move ? t.dir * 22 : 0) + (this.rnd() - .5) * 44, v, src:u, dir:u.dir, r:u.d.blast, dm:dmg }); return; }
    this.shots.push({ k, x:u.x + u.dir * 18, x0:u.x, lane:u.lane, y:u.y, t, hit:this.rnd() < acc * (this.side[u.side].mods.optics && u.id === 'sworn' ? 1.12 : 1), dmg, v, src:u, dir:u.dir, pierce:u.d.pierce && k !== 'javelin' ? u.d.pierce : 0, done:[], tx:t.x });
  }
  fly(dt) {
    for (const s of this.shots) {
      const px = s.x; s.x += s.dir * s.v * dt;
      if (s.k === 'grenade') { if ((s.x - s.tx) * s.dir >= 0) { s.dead = 1; this.blast(s.tx, s.lane, s.r || 62, s.dm || 36, s.src); } continue; }
      if (s.pierce) { for (const v of [...this.units]) if (v.side !== s.src.side && v.lane === s.lane && v.hp > 0 && !s.done.includes(v.n) && (v.x - px) * s.dir >= -8 && (v.x - s.x) * s.dir <= 0) { s.done.push(v.n); this.hurt(v, s.dmg, s.src, { ranged:1, pierce:1 }); if (s.done.length >= s.pierce) { s.dead = 1; break; } } }
      else if (s.t.hp > 0 && !s.t.gone) { if ((s.x - s.t.x) * s.dir >= 0 && !s.past) { if (s.src.d.blast) { this.blast(s.t.x + (s.hit ? 0 : 40 * s.dir), s.lane, s.src.d.blast, s.dmg, s.src, s.t); s.dead = 1; } else if (s.hit) { this.hurt(s.t, s.dmg, s.src, { ranged:1 }); s.dead = 1; } else { s.past = 1; s.life = .25; if (s.t.cov) this.ev.push({ e:'miss', u:s.t }); } } }
      if (s.past && (s.life -= dt) < 0) s.dead = 1; if (s.x < -60 || s.x > W + 60 || (s.x - s.x0) * s.dir > 900) s.dead = 1;
    }
    this.shots = this.shots.filter(s => !s.dead);
  }
  // The opponent (and the test player). It plays by the same rules you do.
  think(i, dt) {
    const S = this.side[i], n = this.chargeNeed(i);
    if (S.kills >= n) { const c = S.units.filter(id => UNITS[id].muster < 5.5 && UNITS[id].kind === 'A' && UNITS[id].reserve !== 1 && !UNITS[id].unarmed); if (c.length) this.charge(i, c[0]); }
    for (const id in S.apart) if (this.ready(i, id) && (S.hold[id] -= dt) <= 0) { S.hold[id] = .15 + this.rnd() * (S.lag ?? .9); this.deploy(i, id, this.lane(i, UNITS[id])); }
    if (!S.next) {
      const w = {}; for (const id of S.units) if (S.left[id] !== 0 && !UNITS[id].apart) w[id] = (S.weights && S.weights[id]) || 1;
      if (!Object.keys(w).length) return;
      const foes = this.units.filter(u => u.side !== i);
      if (w.gunner) w.gunner *= 1.4; const steel = foes.filter(u => u.d.armour >= .3 || u.d.boss).length, tough = foes.some(u => u.d.big);
      for (const id in w) { const d = UNITS[id]; if (d.ap && d.blast && !d.vehicle && !d.lob && !d.flyby) w[id] *= steel > this.units.filter(u => u.side === i && u.id === id).length ? 7 : .45; if (d.vehicle && S.left[id] !== undefined) w[id] *= tough ? 6 : .5; if (d.vehicle && S.left[id] === undefined && (this.t < 16 || this.units.filter(u => u.side === i && u.d.vehicle && !u.d.passive).length > 1)) w[id] = .001; if (d.chant) w[id] *= this.units.some(u => u.side === i && u.d.chant) ? .01 : 1; }
      if (w.courier || w.strafe) { const c = [0,0,0,0,0]; foes.forEach(u => c[u.lane] += u.d.muster * Math.min(1, u.hp / u.max)); const m = Math.max(...c); if (w.courier) w.courier *= this.wallX !== null || this.type === 'boss' || this.convoy ? .02 : c.some(x => !x) ? 1 : .12; if (w.strafe) w.strafe *= m > 8 ? 6 : m > 5 ? 1.5 : .01; }
      if (w.efrail) w.efrail *= tough ? 3 : foes.length > 4 ? 1 : .4;
      if (w.chaplain) w.chaplain = foes.some(u => u.d.demon) && this.units.filter(u => u.side === i && u.d.pray).length < 2 ? 3 : .02;
      if (w.hunter) w.hunter *= foes.some(u => u.d.big) ? 6 : .4; if (w.railgun) w.railgun *= foes.some(u => u.d.big) ? 9 : .1;
      if (w.greater && (this.t < 22 || this.units.some(u => u.id === 'greater'))) w.greater = .001; if (w.brgreater && (this.t < 20 || this.units.some(u => u.id === 'brgreater'))) w.brgreater = .001; if (w.lesser && this.t < 14) w.lesser = .001; if (w.demoniac && this.t < 7) w.demoniac *= .1;
      if (w.bolter) { const c = [0,0,0,0,0]; foes.forEach(u => c[u.lane]++); if (Math.max(...c) > 3) w.bolter *= 3; }
      S.next = pick(w, this.rnd()); S.wait = .15 + this.rnd() * (S.lag ?? .9);
    }
    if (!this.ready(i, S.next) || (S.wait -= dt) > 0) return;
    this.deploy(i, S.next, this.lane(i, UNITS[S.next])); S.next = null;
  }
  lane(i, d) { // the lane the computer would send this to
    let best = 0, bs = -1e9;
    for (let l = 0; l < LANES; l++) {
      let mine = 0, foe = 0, adv = 0, marks = 0, priest = 0, big = 0;
      for (const u of this.units) { if (u.lane !== l) continue; const p = u.d.muster * (u.hp / u.max); if (u.side === i) mine += p; else { foe += p; adv = Math.max(adv, u.dir > 0 ? u.x / W : 1 - u.x / W); if (u.d.kind === 'M') marks++; if (u.d.pray) priest++; if (u.d.big) big++; } }
      if (d.flyby || d.unarmed) { const s = d.flyby ? foe * (1 + adv) : (foe ? -4 - foe : 2) + this.rnd() * 2; if (s > bs) { bs = s; best = l; } continue; }
      let s = (foe - mine) * (.45 + adv) + adv * 2 + this.rnd() * 3.2; if (!foe) s += mine ? .3 : 1.6;
      if (d.demon) s += marks * .5 - priest * 1.6; if (d.pray || d.bigBonus || d.armourless || d.ap) s += big * 9; if (this.convoy && i === 0) s += this.units.some(u => u.d.passive && u.lane === l && u.x > 350) ? 5 : 0; if (this.flags && this.flags[l] !== i) s += 1.4; if (this.slide && this.slide.lane === l) s -= 4; if (d.brother && mine && mine < 9) s += 1; if (d.kind === 'M' && mine && foe) s += .8;
      if (s > bs) { bs = s; best = l; }
    }
    return best;
  }
}
if (typeof module !== 'undefined') module.exports = { Battle, LANES, W };
