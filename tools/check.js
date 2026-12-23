// node tools/check.js   Quick sanity check: can each campaign actually be walked from start to finish?
const fs = require('fs'), vm = require('vm'); let bad = 0; const no = m => { bad++; console.log('PROBLEM: ' + m); };
require('../js/sim.js'); const src = fs.readFileSync(__dirname + '/../js/screens.js', 'utf8');
const line = s => { const m = src.split('\n').find(l => l.startsWith(s)); if (!m) no('missing ' + s); return m; };
for (const c in CAMPAIGNS) { const C = CAMPAIGNS[c], owned = ['home'], x = vm.createContext({ REG:C.regions, has:k => owned.includes(k) }); vm.runInContext(line('const alarm =') + '\n' + line('const canFight =') + '\nthis.canFight = canFight; this.alarm = alarm;', x);
  while (owned.length <= C.order.length) { const open = C.order.filter(x.canFight); if (!open.length) { no(`${c}: stuck after ${owned.join(', ')}`); break; } owned.push(open[0]); }
  if (!owned.includes(C.final)) no(`${c}: the final battle is never reached`);
  for (const k of C.order) { const q = C.regions[k]; for (const f of ['name','type','brief','by','fresh','tip','rate','foe','scene','reward']) if (q[f] === undefined) no(`${k} has no ${f}`); if (k !== C.final && !q.tale) no(`${k} has no aftermath`); for (const u of Object.keys(q.foe)) if (!UNITS[u]) no(`${k}: unknown unit ${u}`); } }
console.log(bad ? `${bad} problems` : 'All good'); process.exit(bad ? 1 : 0);
