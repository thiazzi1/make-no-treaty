// The village at night: rooms, paths, what blocks walking and what blocks sight. Shared by every device and by the tests.
const Town = (() => {
  const C = 40, W = 67, H = 44, R = 12;
  const ROOMS = { // name, x, y, w, h (in cells)
    radio:['Radio Room',3,4,10,8], clarion:['Clarion Office',17,3,10,9], hall:['Village Hall',30,3,13,13], church:['Church',47,3,9,11], sick:['Sick Bay',58,4,7,9],
    generator:['Generator Shed',3,31,9,9], workshop:['Workshop',16,30,12,11], stores:['The Stores',31,29,11,10], canteen:['Canteen',45,29,9,9], allot:['Allotments',56,27,9,14],
    street:['High Street',2,20,63,5],
  };
  const LINKS = [[7,12,2,8],[21,12,2,8],[35,16,3,4],[51,14,2,6],[60,13,2,7],[13,7,4,2],[27,8,3,2],[43,8,4,2],[56,8,2,2],[6,25,2,6],[20,25,3,5],[36,25,2,4],[48,25,2,4],[59,25,3,2],[12,35,4,2],[28,34,3,2],[42,33,3,2],[54,33,2,2]];
  const LOW = [[35,8,3,2],[49,6,2,1],[53,6,2,1],[49,8,2,1],[53,8,2,1],[49,10,2,1],[53,10,2,1],[20,5,3,2],[6,6,3,1],[20,34,5,2],[33,31,3,1],[37,33,3,1],[33,35,3,1],[47,31,1,4],[50,34,2,2],[61,6,2,1],[61,9,2,1],[6,34,3,2],[27,22,2,1],[58,30,2,3],[61,30,2,3],[58,35,2,3],[13,22,1,1],[44,21,1,1],[33,13,1,1],[39,13,1,1]];
  const wall = new Uint8Array(W * H).fill(1), low = new Uint8Array(W * H), room = new Array(W * H).fill('');
  const each = (x, y, w, h, f) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) f(j * W + i); };
  for (const k in ROOMS) { const [, x, y, w, h] = ROOMS[k]; each(x, y, w, h, i => { wall[i] = 0; room[i] = k; }); }
  for (const l of LINKS) each(...l, i => { wall[i] = 0; }); for (const l of LOW) each(...l, i => { low[i] = 1; });
  const at = (x, y) => [x * C, y * C];
  const JOBS = { tune:['Tune the radio','radio',...at(4.6,5)], type:['Set the headline','clarion',...at(25.3,4.4)], chairs:['Put the chairs away','hall',...at(41.4,14)], candles:['Light the candles','church',...at(51.9,4.5)], pills:['Sort the medicines','sick',...at(64,5.6)], cord:['Start the spare generator','generator',...at(4.6,38.4)],
    nuts:['Tighten the wheel nuts','workshop',...at(22,37)], boots:['Count the left boots','stores',...at(40.6,30.4)], tea:['Pour the tea','canteen',...at(52.6,30)], carrots:['Dig up the carrots','allot',...at(60.4,34)], water:['Fill the bucket','street',...at(28,23.7)], nails:['Mend the palisade','street',...at(3,22.4)],
    goat:['Feed the goat','allot',...at(62.4,37.7)], ring:['Ring the church bell','church',...at(48.2,4.4)], dishes:['Wash the dishes','canteen',...at(49.8,36.8)], lock:['Open the safe','stores',...at(31.9,33.4)],
    stew:['Take the stew to the Sick Bay','canteen',...at(45.9,30.2),'sick',...at(59.2,6.6)], post:['Take the post to the Village Hall','clarion',...at(18.4,4.8),'hall',...at(31.5,5.2)], oil:['Take the oil to the generator','stores',...at(40.3,35.6),'generator',...at(8.2,37.4)] }; // the last three are deliveries, with somewhere to take it
  const jobAt = (id, st) => { const J = JOBS[id]; return st && J[4] ? [J[4], J[5], J[6]] : [J[1], J[2], J[3]]; };
  const FIX = { lights:[['generator',...at(10.8,32.2)]], radio:[['radio',...at(11.6,10.4)]], boiler:[['canteen',...at(46.2,36.6)],['workshop',...at(26.6,31.4)]] };
  const HOLES = [[...at(11.7,5.5),1],[...at(10.7,38.7),0],[...at(18.4,10.6),3],[...at(17.4,31.4),4],[...at(32.4,37.6),2],[...at(48.4,12.6),6],[...at(53,36.8),5],[...at(59.4,11.8),8],[...at(57.3,39.6),7]].map(([x, y, to]) => ({ x, y, to }));
  const GATES = [['West Gate', ...at(3.2, 22.5)],['East Gate', ...at(63.7, 22.5)]];
  const BELL = at(36.5, 10.8);
  const cell = (x, y) => Math.floor(y / C) * W + Math.floor(x / C), solid = (x, y) => x < 0 || y < 0 || x >= W * C || y >= H * C || wall[cell(x, y)], blocked = (x, y) => solid(x, y) || low[cell(x, y)];
  const free = (x, y) => !blocked(x - R, y - R * .6) && !blocked(x + R, y - R * .6) && !blocked(x - R, y + R * .6) && !blocked(x + R, y + R * .6);
  function move(x, y, dx, dy) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 10)); dx /= n; dy /= n; for (let i = 0; i < n; i++) { if (free(x + dx, y)) x += dx; if (free(x, y + dy)) y += dy; } return [x, y]; }
  function sees(ax, ay, bx, by, far = 1e9) { const d = Math.hypot(bx - ax, by - ay); if (d > far) return false; const n = Math.ceil(d / 12); for (let i = 1; i < n; i++) if (solid(ax + (bx - ax) * i / n, ay + (by - ay) * i / n)) return false; return true; }
  const roomAt = (x, y) => room[cell(x, y)] || 'path', roomName = k => k === 'path' ? 'alley' : ROOMS[k][0];
  // walking distance from everywhere to one spot, worked out once and kept
  const fields = new Map();
  function field(x, y) {
    const s = cell(x, y); let f = fields.get(s); if (f) return f; if (fields.size > 120) fields.delete(fields.keys().next().value); f = new Float32Array(W * H).fill(1e9); f[s] = 0; let q = [s];
    while (q.length) { const n = []; for (const i of q) { const cx = i % W, cy = (i / W) | 0; for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { if (!dx && !dy) continue; const a = cx + dx, b = cy + dy, j = b * W + a; if (a < 0 || b < 0 || a >= W || b >= H || wall[j] || low[j]) continue; if (dx && dy) { const p = cy * W + a, r = b * W + cx; if (wall[p] || low[p] || wall[r] || low[r]) continue; } const d = f[i] + (dx && dy ? 1.414 : 1); if (d < f[j] - 1e-3) { f[j] = d; n.push(j); } } } q = n; }
    fields.set(s, f); return f;
  }
  const dist = (x, y, tx, ty) => field(tx, ty)[cell(x, y)] * C;
  function step(x, y, tx, ty, len) { // one stride towards a spot, round corners
    const f = field(tx, ty), i = cell(x, y); let gx = tx, gy = ty;
    if (f[i] > 1.5) { let c = i; for (let k = 0; k < 2; k++) { const cx = c % W, cy = (c / W) | 0; let b = f[c], n = c; for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { const j = (cy + dy) * W + cx + dx; if (f[j] < b && !(dx && dy && (f[cy * W + cx + dx] > 1e8 || f[(cy + dy) * W + cx] > 1e8))) { b = f[j]; n = j; } } if (k === 1) { const mx = (n % W + .5) * C, my = (((n / W) | 0) + .5) * C; const d = Math.hypot(mx - x, my - y), m = move(x, y, (mx - x) / d * 24, (my - y) / d * 24); if (Math.hypot(m[0] - x, m[1] - y) < 20) break; } c = n; } gx = (c % W + .5) * C; gy = (((c / W) | 0) + .5) * C; }
    const d = Math.hypot(gx - x, gy - y); if (d < 1) return [x, y]; const l = Math.min(len, d), m = move(x, y, (gx - x) / d * l, (gy - y) / d * l);
    if (Math.hypot(m[0] - x, m[1] - y) < l * .3) { const cx = (i % W + .5) * C, cy = (((i / W) | 0) + .5) * C, e = Math.hypot(cx - x, cy - y) || 1; return move(x, y, (cx - x) / e * l, (cy - y) / e * l); } return m;
  }
  // wall edges, for working out what you can see
  const SEGS = []; { const w = (x, y) => x < 0 || y < 0 || x >= W || y >= H || wall[y * W + x]; for (let y = 1; y < H; y++) for (let s = -1, x = 0; x <= W; x++) { const e = x < W && !!w(x, y) !== !!w(x, y - 1); if (e && s < 0) s = x; if (!e && s >= 0) { SEGS.push([s * C, y * C, x * C, y * C]); s = -1; } } for (let x = 1; x < W; x++) for (let s = -1, y = 0; y <= H; y++) { const e = y < H && !!w(x, y) !== !!w(x - 1, y); if (e && s < 0) s = y; if (!e && s >= 0) { SEGS.push([x * C, s * C, x * C, y * C]); s = -1; } } }
  return { C, W, H, R, ROOMS, LINKS, LOW, JOBS, jobAt, FIX, HOLES, BELL, GATES, wall, low, free, move, sees, roomAt, roomName, dist, step, field, SEGS, solid };
})();
if (typeof module !== 'undefined') { module.exports = Town; global.Town = Town; }
