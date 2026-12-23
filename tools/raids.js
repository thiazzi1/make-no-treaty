// node tools/raids.js   Finds a fair enemy strength for a raid on each region, played by the hesitant bot with the army you would have a couple of battles later.
const { Battle } = require('../js/sim.js');
const ARMY = { ngaruqal:[[1,['chaplain','sandbags']],[3,['gunner','marcher','javelin']],[5,['plates','hunter']],[7,['blessed','grenades']],[9,['railgun','drill']]], cascadia:[[1,['rocket']],[3,['plates','berserker']],[5,['oaths','drill']],[7,['rider','optics']],[9,['apr','tank']]] };
const RAID = { type:'defend', time:60, wall:1500 };
for (const c in CAMPAIGNS) { const C = CAMPAIGNS[c]; C.order.forEach((k, j) => { const q = C.regions[k]; if (q.type === 'boss' || q.at || q.after && typeof q.after === 'string') return;
  const units = [...C.start], mods = {}; for (const [n, L] of ARMY[c]) if (n <= j + 2) for (const x of L) UNITS[x] ? units.push(x) : mods[x] = 1;
  const go = (r, n) => { let w = 0; for (let i = 0; i < n; i++) { const x = new Battle({ ...RAID, scene:q.scene, ground:q.ground, cover:q.cover, left:{ units, mods, ai:1, lag:2.2, rate:PLAYER_RATE }, right:{ units:Object.keys(q.foe), weights:q.foe, rate:r, ai:1 } }); while (!x.over && x.t < 200) { x.step(1/30); x.ev.length = 0; } w += x.over && x.over.win ? 1 : 0; } return w / n; };
  let a = .2, z = 3; for (let s = 0; s < 7; s++) { const m = (a + z) / 2; go(m, 50) > .82 ? a = m : z = m; } console.log(`${k}: raid:${((a + z) / 2).toFixed(2)}`, `check ${Math.round(go((a + z) / 2, 80) * 100)}%`, `own rate ${q.rate}`); }); }
