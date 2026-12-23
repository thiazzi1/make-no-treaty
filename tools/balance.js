// node tools/balance.js [runs]  Plays every region many times with a computer player, to check difficulty.
const { Battle } = require('../js/sim.js');
const R = +process.argv[2] || 200, plan = {
  nakushal:[['militia','soldier'],{}], uraq:[['militia','soldier'],{sandbags:1}], westwood:[['militia','soldier','chaplain'],{}],
  marshes:[['militia','soldier','chaplain','marcher','javelin'],{sandbags:1}], tlaqambara:[['militia','soldier','gunner','chaplain','marcher','javelin'],{sandbags:1}],
  wall:[['militia','soldier','gunner','chaplain','marcher','javelin'],{sandbags:1,plates:1}], terraces:[['militia','soldier','gunner','chaplain','marcher','javelin'],{sandbags:1,plates:1,blessed:1}],
  qarum:[['militia','soldier','gunner','chaplain','marcher','javelin','veteran'],{sandbags:1,plates:1,blessed:1}], ushkal:[['militia','soldier','gunner','chaplain','marcher','javelin','hunter'],{sandbags:1,plates:1,blessed:1,grenades:1}],
  qarumbat:[['militia','soldier','gunner','chaplain','marcher','javelin','hunter','veteran'],{sandbags:1,plates:1,blessed:1,grenades:1,drill:1}], sanctuary:[['militia','soldier','gunner','chaplain','railgun','marcher','javelin','hunter','veteran'],{sandbags:1,plates:1,blessed:1,grenades:1,drill:1,litany:1}] };
for (const id in plan) { const r = REGIONS[id], out = [];
  for (const d of [.8, 1, 1.2]) { let w = 0, t = 0, g = 0, b = 0;
    for (let i = 0; i < R; i++) { const x = new Battle({ ...r, left:{ units:plan[id][0], mods:plan[id][1], ai:1, lag:.7, rate:PLAYER_RATE }, right:{ units:Object.keys(r.foe), weights:r.foe, rate:r.rate * d, ai:1 } });
      while (!x.over && x.t < 400) { x.step(1/30); x.ev.length = 0; } if (x.over && x.over.win) w++; t += x.t; g += x.gold; b += r.wall ? x.wall / r.wall * 100 : x.bar; }
    out.push(`${(w/R*100).toFixed(0).padStart(3)}% ${(t/R).toFixed(0)}s g${(g/R).toFixed(0)} b${(b/R).toFixed(0)}`); }
  console.log(id.padEnd(11), out.join(' | ')); }
