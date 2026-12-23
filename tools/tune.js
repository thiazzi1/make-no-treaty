// Finds the enemy strength at which the test player wins a region a chosen share of the time.
const { Battle } = require('../js/sim.js'); const src=require('fs').readFileSync(__dirname+'/balance.js','utf8'); const plan=eval('('+src.match(/plan = (\{[\s\S]*?\});/)[1]+')');
const goal={nakushal:.93,uraq:.82,westwood:.82,marshes:.78,tlaqambara:.72,wall:.68,terraces:.72,qarum:.68,ushkal:.62,qarumbat:.58,sanctuary:.55};
for(const id in plan){const r=REGIONS[id];const run=(q,n)=>{let w=0,t=0,g=0;for(let i=0;i<n;i++){const x=new Battle({...r,left:{units:plan[id][0],mods:plan[id][1],ai:1,lag:.7,rate:PLAYER_RATE},right:{units:Object.keys(r.foe),weights:r.foe,rate:q,ai:1}});while(!x.over&&x.t<400){x.step(1/30);x.ev.length=0}if(x.over&&x.over.win)w++;t+=x.t;g+=x.gold}return[w/n,t/n,g/n]};
let a=.35,b=1.5;for(let k=0;k<7;k++){const m=(a+b)/2;run(m,70)[0]>goal[id]?a=m:b=m}const q=(a+b)/2;console.log(id.padEnd(11),'rate',q.toFixed(2),'was',r.rate,run(q,100).map(v=>v.toFixed(2)).join(' '))}
