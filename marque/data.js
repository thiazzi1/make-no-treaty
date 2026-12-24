// Letters of Marque: everything you might want to tweak. Ports, ships, cargo, upgrades, oddities, people and words.
const ST = ['helm','radio','guns','board','engine','store'];
const STN = { helm:{ n:'Captain', r:'Bridge', c:'#c98f2d' }, radio:{ n:'Communications', r:'Radio room', c:'#3fae6a' }, guns:{ n:'Weapons', r:'Gun deck', c:'#d2502f' }, board:{ n:'Boarding', r:'Ready room', c:'#4d83b5' }, engine:{ n:'Engineer', r:'Engine room', c:'#d8b526' }, store:{ n:'Quartermaster', r:'Stores', c:'#a87c5a' } };
const STDO = { helm:'Steer, plot the course and decide what the ship is for.', radio:'Find other ships, work out what they are, and talk to them.', guns:'Shoot what needs shooting. Sink nothing you want to sell.', board:'Send your people over, and get them back.', engine:'Never enough power. Always something on fire.', store:'Pack the hold, price the cargo, guard the money.' };
const FLAGS = { // small differences in suppliers and paperwork
  us:{ n:'United States', e:'🇺🇸', good:'Cheaper ammunition and guns', bad:'Higher licence fees', gun:.8, fee:1.6 },
  au:{ n:'Australia', e:'🇦🇺', good:'Efficient engines, cheaper repairs', bad:'Unusual equipment costs more', fuel:.82, fix:.75, odd:1.25 },
  ca:{ n:'Canada', e:'🇨🇦', good:'Machinery wears out more slowly', bad:'Less money to start with', wear:.65, cash:-5000 },
  jp:{ n:'Japan', e:'🇯🇵', good:'Better radar', bad:'Hull work costs more', radar:1.18, hull:1.4 },
  kr:{ n:'South Korea', e:'🇰🇷', good:'Cheaper engines and generators', bad:'Smaller hold to start with', mech:.78, hold:-1 },
  ph:{ n:'Philippines', e:'🇵🇭', good:'Lower port fees and wages', bad:'Older machinery to start with', fee:.45, wage:.75, cond:70 },
};
// shape = cells in the hold. cold = needs refrigeration, wet = ruined by flooding, frag = ruined by shelling.
const GOODS = {
  fish:{ n:'Frozen tuna', s:[[0,0],[1,0],[0,1],[1,1]], v:1500, w:3, cold:1, c:'#7fb2c9' }, rice:{ n:'Rice', s:[[0,0],[1,0],[0,1],[1,1]], v:1200, w:4, wet:1, c:'#d9cfa6' },
  chips:{ n:'Semiconductor wafers', s:[[0,0]], v:7200, w:1, frag:1, wet:1, c:'#8f7fd0' }, elec:{ n:'Consumer electronics', s:[[0,0],[1,0]], v:3300, w:1, wet:1, c:'#5a8fd8' },
  drug:{ n:'Pharmaceuticals', s:[[0,0],[1,0]], v:4400, w:1, cold:1, c:'#e88ba4' }, pump:{ n:'Industrial pumps', s:[[0,0],[1,0],[2,0],[0,1],[1,1]], v:4200, w:6, c:'#8c9a96' },
  fuel:{ n:'Diesel drums', s:[[0,0],[1,0],[2,0]], v:1500, w:4, c:'#c96a3a' }, rum:{ n:'Good spirits', s:[[0,0],[0,1]], v:2700, w:2, frag:1, c:'#c9983a' },
  med:{ n:'Medical equipment', s:[[0,0],[1,0],[0,1]], v:3700, w:2, frag:1, c:'#e6e9e4' }, tea:{ n:'Coffee and tea', s:[[0,0],[1,0],[2,0],[1,1]], v:2400, w:2, wet:1, c:'#8a5a3c' },
};
const LL = (lon, lat) => [(lon - 100) * 40, (26 - lat) * 40], MW = 1920, MH = 1600;
const PORTS = {
  manila:{ n:'Manila', at:LL(119.3, 14.3), d:'Cheap crew, provisions and ordinary kit.', like:{ drug:1.2, elec:1.12, rice:1.2, fish:.8, chips:.9, tea:1.05 }, crew:.75, prov:.7, up:{ guns:.95 } },
  singapore:{ n:'Singapore', at:LL(104.9, .8), d:'Buys anything, sells anything, charges for parking.', like:{ chips:1.18, elec:1, rum:1.25, fish:1.1, tea:.95, med:1 }, fee:2, up:{ radar:.9, gens:.95 }, odd:3 },
  guam:{ n:'Guam', at:LL(143.9, 13.6), d:'American surplus, sold by the pallet.', like:{ med:1.25, rum:1.35, tea:1.3, drug:1.1, pump:.95, fuel:1.3, chips:1 }, ammo:.65, up:{ guns:.8, hull:.95 } },
  darwin:{ n:'Darwin', at:LL(130.1, -11.4), d:'The best welders in the hemisphere.', like:{ pump:1.4, elec:1.25, tea:1.1, rice:1.05, fuel:1.2, med:1.1, rum:1.15 }, fix:.6, up:{ engines:.82, hull:.85, hold:.85 } },
};
// hull, fight and will are what the guns and the radio wear down. loot = what might be aboard.
const SHIPS = {
  trawler:{ n:'Fishing trawler', hull:36, fight:0, will:22, sp:7, rooms:4, loot:{ fish:8, fuel:1 }, worth:1, sig:[2,3,1] },
  militia:{ n:'Militia trawler', hull:85, fight:45, will:55, sp:10, rooms:6, loot:{ med:3, fuel:3, elec:2, rum:1 }, worth:2, arms:'rocket', dmg:5, sig:[2,3,4] },
  freighter:{ n:'Coastal freighter', hull:95, fight:0, will:38, sp:7.5, rooms:6, loot:{ elec:3, tea:3, rice:3, rum:2, pump:1 }, worth:2, sig:[4,2,2] },
  container:{ n:'Container ship', hull:170, fight:10, will:48, sp:8.4, rooms:9, loot:{ elec:5, chips:1.4, rum:2, med:2, tea:2, pump:2 }, worth:4, arms:'gun', dmg:2, sig:[5,1,3] },
  reefer:{ n:'Refrigerated ship', hull:115, fight:0, will:42, sp:9, rooms:6, loot:{ drug:4, fish:4, med:1 }, worth:3, sig:[3,4,2] },
  transport:{ n:'Industrial transport', hull:150, fight:32, will:62, sp:7, rooms:9, loot:{ pump:5, fuel:3, chips:1.2, elec:1 }, worth:4, arms:'gun', dmg:4, sig:[5,2,5] },
  patrol:{ n:'Navy patrol boat', hull:130, fight:95, will:130, sp:13.5, rooms:6, loot:{ med:3, fuel:3, chips:.6 }, worth:3, arms:'missile', dmg:8, navy:1, sig:[1,5,4] },
  corvette:{ n:'Navy corvette', hull:420, fight:260, will:900, sp:15, rooms:9, loot:{ med:2, chips:2 }, worth:5, arms:'missile', dmg:13, navy:2, sig:[1,5,5] },
  hospital:{ n:'Hospital ship', hull:220, fight:0, will:60, sp:8, rooms:6, loot:{ med:4, drug:3 }, worth:0, sig:[4,4,1] },
  raft:{ n:'People in the water', hull:1, fight:0, will:0, sp:.4, rooms:0, loot:{}, worth:0, sig:[1,1,1] },
};
const NAMES_CN = ['Hai Feng','Jin Yuan 6','Yue Dian 88','Fortune Star','Min Shi 412','Golden Bridge','Xin Hang','Blue Horizon','Hai Xing 9','Zhong Lu 21','Spring River','East Harbour'], NAMES_NEUTRAL = ['Santa Rosalia','Baltic Swift','Aurora Lines 7','Oakhampton','Ocean Tulip','Capricorn','Nordvik','Lady Margaret','Punta Arenas','Medway Trader'], NAMES_MERCY = ['Peace Ark','Good Samaritan'];
const UPS = {
  engines:{ n:'Engines', d:'Faster, and quicker to get there.', mech:1 }, gens:{ n:'Generators', d:'Two more bars of power each time.', mech:1 }, hull:{ n:'Hull and armour', d:'Tougher, and shrugs off more of each hit.', hull:1 },
  hold:{ n:'Cargo hold', d:'Another row of space each time.', hull:1 }, radar:{ n:'Radar and radio', d:'Sees further and makes more sense of it.' }, guns:{ n:'Guns and torpedoes', d:'Hits harder, reloads faster.', gun:1 },
}, UPCOST = [5500, 13000, 30000, 68000, 140000];
// unusual things that turn up in port, or in somebody else's locker
const ODD = {
  kestrel:{ n:'Kestrel Competition Turbines', d:'Built for racing. Drinks like it.', p:38000, spd:.2, burn:.35 }, widow:{ n:'The Widowmaker', d:'An autocannon somebody has been at with a file. Very fast, very hot.', p:34000, rof:.45, hot:1 },
  kobe:{ n:'Kobe Precision Autoloader', d:'Torpedoes reload in half the time. Hums nicely.', p:29000, torp:.5 }, marlin:{ n:'Black Marlin Radar Array', d:'Sees straight through a storm.', p:26000, eye:.2, storm:1 },
  hercules:{ n:'Hercules Industrial Generator', d:'Came out of a cement works. Four more bars, and the stern sits lower.', p:42000, cap:4, wt:10 }, ghost:{ n:'Ghostfin Hull Treatment', d:'The Navy notices you later than it should.', p:36000, sig:.35 },
  arctic:{ n:'Arctic King Refrigeration', d:'Keeps the fish cold on no power at all.', p:21000, cold:1 }, toolbox:{ n:"Bush Mechanic's Toolbox", d:'Mostly wire. Repairs go half as fast again.', p:12000, fix:.5 },
  perseus:{ n:'Perseus Point Defence', d:'Stops one missile in two by itself.', p:48000, pd:.5 }, solomon:{ n:'Solomon Marine Stabiliser', d:'Steadier aim, steadier boarding, steadier lunch.', p:24000, stab:.45 },
  bertha:{ n:'Big Bertha', d:'Second-hand naval gun. Hits like a house, aims like one too.', p:31000, dmg:.6, aim:-.3 }, galley:{ n:'Golden Dragon Luxury Galley', d:'The crew would now die for you, or at least for the dumplings.', p:18000, cheer:1 },
  chair:{ n:"Captain's Italian Leather Chair", d:'Does nothing whatsoever. Reclines.', p:25000 }, lucky:{ n:'Lucky Bastard', d:"An old generator. Nobody can say what it'll do, including the man selling it.", p:9000, dice:1 },
};
const JOBS_ = { rifle:{ n:'Rifleman', d:'Deals with trouble' }, medic:{ n:'Medic', d:'Treats the wounded, theirs included' }, tech:{ n:'Technician', d:'Opens what is shut, stops what is leaking' }, cargo:{ n:'Cargo hand', d:'Finds the good stuff and shifts it' }, hand:{ n:'Engine hand', d:'Fires, floods and repairs' } };
const TRAITS = { seadog:['Sea dog','Unbothered by weather'], clever:['Resourceful','Repairs faster'], coward:['Cowardly','Slow to walk towards trouble'], greedy:['Greedy','Costs more, finds more'], leader:['Natural leader','Everybody works better'], cook:['Gourmet','Provisions last longer'], reckless:['Reckless','Fast, and gets hurt'], home:['Homesick','Needs ports'] };
const FOLK = { us:['Dwayne Kessler','Tammy Ruiz','Cole Bishop','Marcus Hale'], au:['Shazza Doyle','Brett Nolan','Kev Papas','Jules Tran'], ca:['Marc Bouchard','Erin Falk','Denny Roy'], jp:['Kenji Mori','Aya Tanabe','Shun Okada'], kr:['Park Ji-ho','Seo Min-ji','Han Dae-su'], ph:['Jun Bautista','Maricel Reyes','Boyet Cruz','Analyn Santos'], gb:['Pauline Crabb','Terry Mudge','Nigel Oake','Bev Sutcliffe'], xx:['Lars Moen','Ingrid Dahl','Piotr Zielak','Rui Tavares','Femke Bos'] };
const POSTURES = { cruise:['Cruising','Saves fuel'], hunt:['Hunting','Radar works harder'], battle:['Battle stations','Guns reload faster'], board:['Boarding','Everything held steady'], run:['Run for it','Engines first, regrets later'], quiet:['Silent','Slow and hard to notice'] };
const SYS = { prop:['Engines','prop'], guns:['Weapons','guns'], radar:['Radar','radar'], cool:['Cooling','cool'], pump:['Pumps','pump'], reef:['Fridges','reef'], board:['Boarding','board'] }, ROOMS5 = ['Bow','Gun deck','Hold','Engine room','Quarters'], PARTS = { engine:['Engine',3], gen:['Generator',3], cool:['Cooling',3], guns:['Guns',1], radar:['Radar',0], reef:['Fridges',2] };
// what you can shout at another station. An automatic officer does as it's told.
const ASKS = { helm:[['away','Get us out of here!'],['steady','Hold her steady!'],['closer','Get me closer!'],['port','Can we go to port?']], radio:[['who','Who is that?'],['stop','Tell them to stop!'],['jam','Jam them!']], guns:[['fire','Open fire!'],['hold','Cease fire!'],['gentle','Gently! I want to sell that!'],['torp','Torpedo!']], board:[['go','Boarders away!'],['back','Get your people back!']], engine:[['prop','More speed!'],['guns','More power to the guns!'],['radar','More power to the radar!'],['cool','It\'s getting hot down here!'],['reef','Keep the fridges on!']], store:[['dump','Throw something overboard!'],['tidy','Get the deck cleared!'],['where','Where do we sell this?']] };
const CAREER = [[0,'Startup'],[60000,'Established operator'],[200000,'Successful privateer'],[600000,'Elite privateer'],[1500000,'Maritime magnate']];
const SHIPNAMES = ['Dubious Investment','Reasonable Doubt','Plausible Deniability','Liquid Assets','Return on Capital','Third Mortgage','Fiscal Prudence','Minor Irregularity','Gross Tonnage','Hostile Takeover'];
const NEWS = ['Insurers have stopped quoting for the South China Sea.','A coalition spokesman says the war is going to plan. He was not asked which plan.','Shipbuilders report full order books until further notice.','Rice prices are up again in every port in the region.','Privateers took forty-one ships last month, according to a trade magazine for privateers.','Families of missing sailors gathered outside the ministry today.','Two more merchant crews are overdue. Nobody has said from where.','A bank in Singapore now offers a mortgage for warships.','Letters of marque may now be renewed online.','Peace talks have been postponed. The hotel has kept the deposit.'];
if (typeof module !== 'undefined') Object.assign(globalThis, { ST, STN, STDO, FLAGS, GOODS, LL, MW, MH, PORTS, SHIPS, NAMES_CN, NAMES_NEUTRAL, NAMES_MERCY, UPS, UPCOST, ODD, JOBS_, TRAITS, FOLK, POSTURES, SYS, ROOMS5, PARTS, ASKS, CAREER, SHIPNAMES, NEWS });
