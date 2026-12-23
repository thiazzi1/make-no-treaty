// All drawing. Every figure is drawn in code, then cached as outlined, lit frames.
const TAU = Math.PI * 2;
function rng(seed) { let a = seed | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const mkc = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
const line = (c, pts, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); };
const poly = (c, pts, col) => { c.fillStyle = col; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill(); };
const oval = (c, x, y, a, b, col, r = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, a, b, r, 0, TAU); c.fill(); };
const mixc = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const dk = (c, t = .3) => mixc(c, '#0a1214', t), lt = (c, t = .25) => mixc(c, '#fff6e0', t);

// ---------- people ----------
const LOOK = {
  militia:{ coat:'#4d6b48', trous:'#6b5a43', boot:'#2e5138', bootH:9, skin:'#e3b795', hat:'cap', hatc:'#7a6648', gun:'rifle', skirt:7, scarf:'#b5382f' },
  soldier:{ coat:'#75784f', trous:'#6a6d49', boot:'#33291f', bootH:5, skin:'#d9a883', hat:'helmet', hatc:'#6d7150', gun:'carbine', vest:'#4a4c35', camo:'#4f5638', pack:'#565a3d' },
  gunner:{ coat:'#6f7350', trous:'#5f6344', boot:'#33291f', bootH:5, skin:'#c98f6c', hat:'beret', hatc:'#7e2a2a', gun:'mg', vest:'#403f2e', belt:1, wide:2, beard:'#5b3b25' },
  chaplain:{ coat:'#23252b', trous:'#23252b', boot:'#17181c', bootH:3, skin:'#e6bd9d', hat:'hair', hatc:'#c9c4b8', gun:'cross', skirt:23, stole:'#7b4fa0', collar:1 },
  railgun:{ coat:'#5b6a72', trous:'#4d5a62', boot:'#23292d', bootH:6, skin:'#d9a883', hat:'helmet', hatc:'#56656e', gun:'rail', vest:'#39464d', pack:'#2f3a40', goggles:'#7fe0ff' },
  marcher:{ coat:'#6d7350', trous:'#57503a', boot:'#463a28', bootH:7, skin:'#a9744f', hat:'hood', hatc:'#5d6944', gun:'bow', skirt:10, reeds:1 },
  javelin:{ coat:'#7f6a48', trous:'#5c4c35', boot:'#463a28', bootH:7, skin:'#a26c48', hat:'topknot', hatc:'#241b16', gun:'javelin', skirt:9, quiver:1, bare:1 },
  veteran:{ coat:'#4f5b42', trous:'#4b4331', boot:'#3a3023', bootH:7, skin:'#96633f', hat:'hood', hatc:'#414c36', gun:'bigbow', skirt:12, cloak:'#39452f', beard:'#8e8a80' },
  hunter:{ coat:'#6a5539', trous:'#4b4331', boot:'#3a3023', bootH:8, skin:'#96633f', hat:'topknot', hatc:'#241b16', gun:'longspear', skirt:12, cloak:'#7d7a5b', wide:2, quiver:0 },
  levy:{ coat:'#a4583c', trous:'#7c5b42', boot:'#5b4030', bootH:3, skin:'#9a6644', hat:'band', hatc:'#e0c27a', gun:'bow', skirt:12, trim:'#e0c27a', bare:1 },
  warrior:{ coat:'#7a2f35', trous:'#54302c', boot:'#3d2820', bootH:8, skin:'#925d3d', hat:'crest', hatc:'#c79a55', gun:'spear', skirt:13, trim:'#dfb566', shield:'#30514f', wide:2, cloak:'#3a2a35' },
};
function weapon(c, k, p) { // drawn from the grip, pointing right
  const steel = '#2d3335', wood = '#7a4f2c';
  if (k === 'rifle') { poly(c, [[-11,-1],[0,-2],[0,2],[-11,5]], wood); c.fillStyle = wood; c.fillRect(0, -1.5, 17, 3.4); c.fillStyle = steel; c.fillRect(2, -3, 27, 2); c.fillRect(3, -5, 4, 2); }
  if (k === 'carbine') { c.fillStyle = steel; c.fillRect(-9, -3, 22, 5.5); c.fillRect(12, -2, 12, 2.2); c.fillRect(-2, 2, 4, 7); c.fillRect(1, -7, 9, 3); }
  if (k === 'mg') { c.fillStyle = steel; c.fillRect(-12, -3, 26, 6.5); c.fillRect(13, -2, 22, 2.8); c.fillRect(-1, -6, 12, 2.4); line(c, [[24,1],[20,13]], 1.6, steel); line(c, [[24,1],[29,13]], 1.6, steel); line(c, [[2,3],[1,8],[5,13],[3,18]], 3, '#c79a45'); }
  if (k === 'rail') { c.fillStyle = '#d5dde0'; c.fillRect(-15, -5, 26, 9); c.fillStyle = '#39464d'; c.fillRect(10, -5, 40, 2.6); c.fillRect(10, 0, 40, 2.6); c.fillStyle = '#7fe0ff'; for (let i = 0; i < 6; i++) c.fillRect(13 + i * 6, -2.4, 3, 2.2); line(c, [[24,3],[20,15]], 1.8, '#39464d'); line(c, [[24,3],[30,15]], 1.8, '#39464d'); }
  if (k === 'cross') { c.fillStyle = '#d8b25c'; c.fillRect(-1.6, -27, 3.2, 31); c.fillRect(-7, -20, 14, 3.2); }
  if (k === 'bow' || k === 'bigbow') { const r = k === 'bow' ? 15 : 20, d = p.draw * 9; c.strokeStyle = '#5b3a20'; c.lineWidth = k === 'bow' ? 2.4 : 3; c.beginPath(); c.moveTo(-3, -r); c.quadraticCurveTo(9, -r * .45, 5, 0); c.quadraticCurveTo(9, r * .45, -3, r); c.stroke(); line(c, [[-3,-r],[-3 - d,0],[-3,r]], .9, '#eee3c8'); if (p.draw > .1) { line(c, [[-3 - d,0],[17 - d * .4,0]], 1.5, '#dbc79c'); poly(c, [[21 - d * .4,0],[15 - d * .4,-2.6],[15 - d * .4,2.6]], '#cfd6d3'); } }
  if (k === 'shotgun') { poly(c, [[-11,-1],[0,-2],[0,2],[-11,5]], wood); c.fillStyle = steel; c.fillRect(0, -3, 25, 2.4); c.fillRect(0, -.4, 24, 2.4); c.fillStyle = wood; c.fillRect(8, 1.4, 10, 3); }
  if (k === 'sniper') { poly(c, [[-13,-1],[0,-2],[0,2],[-13,5]], '#4f5a48'); c.fillStyle = '#4f5a48'; c.fillRect(0, -1.6, 18, 3.6); c.fillStyle = steel; c.fillRect(2, -3, 40, 2); c.fillRect(38, -3.8, 5, 3.6); c.fillRect(0, -7.4, 14, 3.6); oval(c, 14, -5.6, 1.6, 2.2, '#9fd8ee'); line(c, [[20,1],[17,9]], 1.4, steel); }
  if (k === 'launcher') { c.fillStyle = '#4f5a3c'; c.fillRect(-26, -7, 52, 7.4); c.fillStyle = '#6d7a52'; c.fillRect(-26, -7, 52, 2.2); poly(c, [[-26,-8],[-33,-11],[-33,4],[-26,1]], '#3a432c'); c.fillStyle = steel; c.fillRect(-2, 0, 3, 7); c.fillRect(8, -11, 4, 4); if (p.shoot < .3) { poly(c, [[44,-3.4],[34,-8],[26,-6],[26,-.6],[34,1.4]], '#a3392c'); } }
  if (k === 'tool') { line(c, [[-20,0],[26,0]], 2.4, '#7a5a38'); for (const a of [-4, 0, 4]) line(c, [[26, a * .6],[38, a]], 1.6, '#8f9894'); line(c, [[26,-3],[26,3]], 2, '#8f9894'); }
  if (k === 'staff') { line(c, [[0,-34],[0,22]], 2.6, '#4a3523'); oval(c, 0, -37, 4.6, 5.4, '#d9cbb0'); oval(c, -1.4, -37.6, 1.1, 1.4, '#1a1210'); oval(c, 1.8, -37.6, 1.1, 1.4, '#1a1210'); line(c, [[0,-28],[-6,-20]], 1.8, '#8c3a2f'); line(c, [[0,-28],[5,-19]], 1.8, '#c9a24b'); }
  if (k === 'bottle') { c.fillStyle = '#5d8a5a'; c.fillRect(-2.6, -10, 5.2, 10); c.fillRect(-1.2, -14, 2.4, 5); oval(c, 0, -17, 2.4, 4, '#ff9a3d'); oval(c, 0, -16, 1.2, 2.2, '#ffe9a0'); }
  if (k === 'spear') { line(c, [[-20,0],[30,0]], 2.4, '#6b4527'); poly(c, [[43,0],[30,-4],[27,0],[30,4]], '#c5cfcc'); line(c, [[27,0],[25,7]], 2, '#c23b32'); }
  if (k === 'longspear') { line(c, [[-28,0],[42,0]], 3, '#5a3b22'); poly(c, [[60,0],[43,-5],[39,0],[43,5]], '#d3dcd9'); poly(c, [[43,-3],[34,-9],[40,-1]], '#d3dcd9'); poly(c, [[43,3],[34,9],[40,1]], '#d3dcd9'); line(c, [[36,0],[33,9]], 2, '#8aa05a'); }
  if (k === 'javelin') { line(c, [[-16,0],[20,0]], 2, '#6b4527'); poly(c, [[30,0],[20,-3],[20,3]], '#d3dcd9'); }
}
function limb(c, a, b, w, col, bend) { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; line(c, [a, [mx - dy / l * bend, my + dx / l * bend], b], w, col); }
function man(c, o, p) {
  if (o.big && !p.sized) { c.save(); c.scale(o.big, o.big); man(c, o, { ...p, sized:1 }); c.restore(); return; }
  const crouch = p.kneel * 7, hip = [0, -27 + crouch + Math.abs(Math.sin(p.walk)) * p.mv * -1.6], lean = p.lean, neck = [lean * 9 + 1, hip[1] - 21], sh = [neck[0] - .5, neck[1] + 4], w = o.wide || 0;
  const foot = i => { const a = p.walk + i * Math.PI; return p.mv ? [Math.sin(a) * 12, -Math.max(0, Math.cos(a)) * 7] : p.kneel ? [i ? -10 : 9, 0] : [i ? -6 : 6, 0]; };
  const leg = (i, col) => { const f = foot(i), h = [hip[0] + (i ? -2 : 2), hip[1]]; limb(c, h, [f[0], f[1] - 3], 7.5, col, p.kneel ? (i ? -5 : -6) : -2.6); line(c, [[f[0] - (h[0] - f[0]) * -.12, f[1] - o.bootH], [f[0], f[1] - 2.5], [f[0] + 4, f[1] - 2]], 5.6, i ? dk(o.boot) : o.boot); };
  if (o.cloak) { const s = Math.sin(p.walk * 1 + 1) * 3 * p.mv; poly(c, [[neck[0] + 2, neck[1] + 1],[neck[0] - 7, neck[1] + 4],[-17 - s - p.mv * 4, hip[1] + 13],[-7 - s, hip[1] + 16],[0, hip[1]]], o.cloak); poly(c, [[neck[0] - 7, neck[1] + 4],[-17 - s - p.mv * 4, hip[1] + 13],[-12 - s, hip[1] + 14]], dk(o.cloak)); }
  if (o.pack) { c.fillStyle = dk(o.pack, .15); c.beginPath(); c.roundRect(sh[0] - 15, sh[1] - 1, 10, 17, 3); c.fill(); }
  if (o.quiver) { c.save(); c.translate(sh[0] - 7, sh[1] + 6); c.rotate(-.5); c.fillStyle = '#5a3b22'; c.fillRect(-3, -8, 6, 18); for (let i = -2; i < 3; i += 2) line(c, [[i, -8],[i, -16]], 1.4, '#d3c39c'); c.restore(); }
  // weapon grip and arms
  const g = o.gun, two = 1, rec = p.shoot; let gx = sh[0] + 9 - rec * 3, gy = sh[1] + 5, ang = p.aim;
  if (g === 'spear' || g === 'longspear' || g === 'tool') { gx = sh[0] + 5 + p.stab * 17; gy = sh[1] + 11; ang = p.mv && !p.stab ? -.22 : -.02; }
  if (g === 'javelin') { gx = sh[0] - 7 + p.stab * 20; gy = sh[1] - 9 + p.stab * 7; ang = -.12; }
  if (g === 'bow' || g === 'bigbow') { gx = sh[0] + 14; gy = sh[1] + 1; ang = p.mv ? .5 : -.06; }
  if (g === 'staff') { gx = sh[0] + 13 + p.stab * 6; gy = sh[1] + 9; ang = p.stab * .9; }
  if (g === 'bottle') { gx = sh[0] - 4 + p.stab * 16; gy = sh[1] - 8 + p.stab * 4; ang = p.stab * .8 - .2; }
  if (g === 'launcher') { gx = sh[0] + 3 - rec * 3; gy = sh[1] - 1; }
  if (g === 'cross') { gx = sh[0] + 12; gy = sh[1] - 2 - p.pray * 5; ang = .06; }
  const G = (x, y) => [gx + Math.cos(ang) * x - Math.sin(ang) * y, gy + Math.sin(ang) * x + Math.cos(ang) * y], sleeve = o.bare ? o.skin : o.coat;
  const far = g === 'cross' ? [sh[0] + 9, sh[1] + 10] : g.includes('bow') ? G(0, 0) : g === 'javelin' || g === 'bottle' ? [sh[0] + 11, sh[1] + 11] : G(g === 'mg' ? 6 : g.includes('spear') || g === 'tool' ? 14 : g === 'staff' ? 0 : 13, 1.5);
  leg(1, dk(o.trous, .28)); limb(c, [sh[0] + 3, sh[1] + 1], far, 5.4, dk(sleeve, .28), 3);
  leg(0, o.trous);
  // torso
  const T = [[neck[0] - 7 - w, neck[1] + 3],[neck[0] + 6 + w, neck[1] + 3],[hip[0] + 6.5 + w * .5, hip[1] + 2],[hip[0] - 6.5 - w * .5, hip[1] + 2]];
  poly(c, T, o.coat); line(c, [T[0], T[1]], 4, o.coat);
  if (o.camo) { c.fillStyle = o.camo; [[-3, 6, 4, 2],[3, 12, 3, 2],[-4, 16, 3, 2]].forEach(a => oval(c, neck[0] + a[0], neck[1] + a[1], a[2], a[3], o.camo, .5)); }
  if (o.skirt) { const s = p.mv * Math.sin(p.walk) * 2.5, y = hip[1] + o.skirt; poly(c, [[hip[0] - 7 - w * .5, hip[1] - 1],[hip[0] + 7 + w * .5, hip[1] - 1],[hip[0] + 9 + s + p.mv * 1, y],[hip[0] - 9 + s - p.mv * 2, y]], o.coat); if (o.trim) line(c, [[hip[0] + 8.5 + s, y - 1],[hip[0] - 8.5 + s, y - 1]], 2, o.trim); }
  poly(c, [[T[0][0], T[0][1]],[T[0][0] + 5, T[0][1]],[hip[0] - 2, hip[1] + 2],[T[3][0], T[3][1]]], dk(o.coat, .22));
  line(c, [[hip[0] - 6.5, hip[1] - 1],[hip[0] + 6.5, hip[1] - 1]], 2.4, o.trim ? o.trim : dk(o.coat, .55));
  if (o.plaid) for (let i = 0; i < 3; i++) { line(c, [[neck[0] - 5, neck[1] + 7 + i * 5],[neck[0] + 6, neck[1] + 7 + i * 5]], 1.2, o.plaid); line(c, [[neck[0] - 3 + i * 4, neck[1] + 4],[hip[0] - 3 + i * 4, hip[1]]], 1.2, o.plaid); }
  if (o.runes) for (let i = 0; i < 3; i++) line(c, [[neck[0] - 1 + i * 3, neck[1] + 7 + i],[neck[0] + 1 + i * 3, neck[1] + 11 + i],[neck[0] - 1 + i * 3, neck[1] + 14 + i]], 1.2, o.coat === o.skin || o.bare ? '#7a3a2e' : '#8d8492');
  if (o.belt2) line(c, [[neck[0] - 8, neck[1] + 4],[hip[0] + 8, hip[1] - 2]], 3, '#6b3f26');
  if (o.vest) { c.fillStyle = o.vest; c.beginPath(); c.roundRect(neck[0] - 5, neck[1] + 5, 12, 13, 2); c.fill(); c.fillStyle = lt(o.vest, .16); c.fillRect(neck[0] + 1, neck[1] + 11, 5, 5); c.fillRect(neck[0] - 4, neck[1] + 11, 4, 5); }
  if (o.stole) { line(c, [[neck[0] + 1, neck[1] + 3],[neck[0] + 3, hip[1] + 13]], 3.2, o.stole); oval(c, neck[0] + 3, hip[1] + 9, 1, 1.6, '#e8cf86'); }
  if (o.reeds) for (let i = 0; i < 4; i++) line(c, [[neck[0] - 5 + i * 1.5, neck[1] + 4],[neck[0] - 12 + i * 3, neck[1] - 6 + i * 2]], 1.3, '#a3a765');
  if (o.shield) { c.save(); c.translate(sh[0] + 11, sh[1] + 12); oval(c, 0, 0, 7, 14, dk(o.shield, .35)); oval(c, 1, 0, 5.8, 12.4, o.shield); line(c, [[1,-11],[1,11]], 1.4, o.trim); line(c, [[-3,-4],[1,-1],[5,-4]], 1.6, o.trim); line(c, [[-3,3],[1,6],[5,3]], 1.6, o.trim); c.restore(); }
  // head
  const h = [neck[0] + 2, neck[1] - 6]; line(c, [neck, [h[0] - .5, h[1] + 2]], 5, dk(o.skin, .2)); oval(c, h[0], h[1], 5.6, 6.4, o.skin); oval(c, h[0] - 2.6, h[1] + 1, 3, 5.2, dk(o.skin, .16));
  poly(c, [[h[0] + 4.6, h[1] - 1.4],[h[0] + 7.4, h[1] + 1.6],[h[0] + 4.8, h[1] + 2]], o.skin); if (o.tat) poly(c, [[h[0] - 1.6, h[1] - 4],[h[0] + 5.2, h[1] - 3.4],[h[0] + 5.6, h[1] + (o.tat > 1 ? 3 : .8)],[h[0] + 2, h[1] + (o.tat > 1 ? 5 : 1.8)],[h[0] - 1.6, h[1] + 1.2]], '#1c1f26'); oval(c, h[0] + 3.1, h[1] - .8, .9, 1.1, o.tat ? '#e9ecea' : '#1c1512');
  if (o.beard) poly(c, [[h[0] - 3, h[1] + 2],[h[0] + 5.6, h[1] + 2.4],[h[0] + 4, h[1] + 8.4],[h[0] - 1, h[1] + 7]], o.beard);
  if (o.scarf) line(c, [[neck[0] - 4, neck[1] + 1],[neck[0] + 4, neck[1] + 2]], 4, o.scarf);
  if (o.collar) { c.fillStyle = '#f4f1e8'; c.fillRect(neck[0] - 1, neck[1] - .6, 5, 2.6); }
  const H = o.hat, hc = o.hatc, x = h[0], y = h[1];
  if (H === 'cap') { poly(c, [[x - 7, y - 1.6],[x - 5, y - 7],[x + 3, y - 8],[x + 7, y - 3]], hc); line(c, [[x + 1, y - 2.6],[x + 10, y - 2]], 2, dk(hc)); }
  if (H === 'helmet') { c.fillStyle = hc; c.beginPath(); c.arc(x - .4, y - 1.6, 7.6, Math.PI, 0); c.lineTo(x + 7.6, y + .2); c.lineTo(x - 8, y + 2.6); c.fill(); line(c, [[x - 8, y + 1.8],[x + 8, y - .8]], 1.6, dk(hc)); line(c, [[x - 1, y + 1],[x + 1.6, y + 6]], 1, dk(hc)); if (o.goggles) { c.fillStyle = o.goggles; c.fillRect(x + 1, y - 2, 6, 2.8); } }
  if (H === 'beret') { poly(c, [[x + 6, y - 3],[x - 6, y - 1.6],[x - 11, y - 4],[x - 5, y - 9],[x + 4, y - 8]], hc); oval(c, x + 3.4, y - 5, 1.2, 1.2, '#d8b25c'); }
  if (H === 'hair') { c.fillStyle = hc; c.beginPath(); c.arc(x - 1, y - 1, 6.8, Math.PI * .9, Math.PI * 1.75); c.lineTo(x - 2, y - 2); c.lineTo(x - 5, y + 4); c.fill(); }
  if (H === 'hood') { c.fillStyle = hc; c.beginPath(); c.moveTo(x + 5, y - 6.6); c.quadraticCurveTo(x - 4, y - 12, x - 9, y - 3); c.quadraticCurveTo(x - 9, y + 6, x - 7, y + 9); c.lineTo(x + 1, y + 7); c.quadraticCurveTo(x - 3, y, x + 5, y - 6.6); c.fill(); }
  if (H === 'topknot') { c.fillStyle = hc; c.beginPath(); c.arc(x - 1, y - 1.4, 6.6, Math.PI * .85, Math.PI * 1.85); c.lineTo(x - 3, y + 3); c.fill(); oval(c, x - 5, y - 8, 3.2, 3, hc); line(c, [[x - 4, y - 3],[x + 5, y - 4]], 1.8, '#9fb06a'); }
  if (H === 'band') { c.fillStyle = '#201712'; c.beginPath(); c.arc(x - 1, y - 1, 6.7, Math.PI * .8, Math.PI * 1.85); c.lineTo(x - 3, y + 4); c.fill(); line(c, [[x - 6, y - 1.4],[x + 5, y - 3.8]], 2.2, hc); }
  if (H === 'crest') { poly(c, [[x - 7, y + 3],[x - 7, y - 5],[x + 2, y - 9],[x + 7, y - 2],[x + 2, y - 1],[x - 2, y + 3]], '#6b4527'); line(c, [[x - 6, y - 2],[x + 6, y - 3]], 1.6, hc); poly(c, [[x + 3, y - 8],[x - 3, y - 17],[x - 9, y - 14],[x - 11, y - 5],[x - 6, y - 5]], hc); line(c, [[x - 1, y - 9],[x - 6, y - 13]], 1.4, '#7a2f35'); }
  if (H === 'longhair') { c.fillStyle = hc; c.beginPath(); c.moveTo(x + 4.6, y - 5); c.quadraticCurveTo(x - 1, y - 10.5, x - 7, y - 4); c.quadraticCurveTo(x - 10 - p.mv * 2, y + 6, x - 8 - p.mv * 4, y + 13); c.lineTo(x - 3 - p.mv * 2, y + 10); c.quadraticCurveTo(x - 3, y + 2, x - 1, y - 3); c.fill(); line(c, [[x - 5, y + 2],[x - 6 - p.mv * 3, y + 10]], 1, dk(hc)); }
  if (H === 'ponytail') { c.fillStyle = hc; c.beginPath(); c.arc(x - 1, y - 1.4, 6.8, Math.PI * .85, Math.PI * 1.85); c.lineTo(x - 3, y + 3); c.fill(); line(c, [[x - 6, y - 3],[x - 11 - p.mv * 2, y + 1],[x - 11 - p.mv * 3, y + 9]], 3.8, hc); }
  if (H === 'ballcap') { c.fillStyle = hc; c.beginPath(); c.arc(x - .6, y - 2, 6.8, Math.PI, 0); c.fill(); line(c, [[x + 1, y - 2.4],[x + 11, y - 1.6]], 2.4, dk(hc, .2)); poly(c, [[x - 6, y - 1],[x - 1, y - 1.6],[x - 3, y + 3],[x - 6, y + 3]], '#6e5138'); }
  if (H === 'toque') { c.fillStyle = hc; c.beginPath(); c.arc(x - .6, y - 2.4, 7, Math.PI, 0); c.fill(); line(c, [[x - 7, y - 2],[x + 6, y - 2.6]], 3.2, lt(hc, .55)); oval(c, x - 2, y - 10, 2.6, 2.6, '#f4efe2'); }
  if (H === 'cowl') { c.fillStyle = hc; c.beginPath(); c.moveTo(x + 6, y - 7); c.quadraticCurveTo(x - 4, y - 14, x - 10, y - 3); c.quadraticCurveTo(x - 11, y + 8, x - 9, y + 13); c.lineTo(x + 2, y + 9); c.quadraticCurveTo(x - 2, y + 1, x + 6, y - 7); c.fill(); }
  if (H === 'shaved') { for (let i = 0; i < 3; i++) line(c, [[x - 4 + i * 2.6, y - 6 + (i === 1 ? -.6 : 0)],[x - 5 + i * 2.6, y - 2]], 1.1, '#2a2730'); }
  if (o.patch) leaf(c, sh[0] - 3, sh[1] + 7, .3);
  // front arm + weapon
  c.save(); c.translate(gx, gy); c.rotate(ang); weapon(c, g, p); c.restore();
  const near = g.includes('bow') ? (p.draw > .1 ? G(-4 - p.draw * 9, 0) : [sh[0] + 8, sh[1] + 9]) : g.includes('spear') || g === 'tool' ? G(-6, 0) : g === 'staff' ? [sh[0] + 4, sh[1] + 13] : G(0, 2);
  limb(c, [sh[0] - 3, sh[1] + 1], near, 5.8, sleeve, 4); oval(c, near[0], near[1], 2.6, 2.6, o.skin); oval(c, far[0], far[1], 2.4, 2.4, dk(o.skin, .15));
}
// ---------- things that are not people any more ----------
function demoniac(c, p) {
  const s = '#a08e79', d = '#5d5045', q = p.mv, b = Math.sin(p.walk * 2) * 2 * q, hip = [-5, -29 + b], neck = [13, -45 + b];
  const leg = (i, col) => { const a = p.walk + i * Math.PI, f = q ? [Math.sin(a) * 17 - 3, -Math.max(0, Math.cos(a)) * 11] : [i ? -13 : 5, 0]; line(c, [hip, [f[0] * .4 + 8, f[1] * .5 - 17], [f[0] - 3, f[1] - 7], [f[0] + 4, f[1] - 1]], 5, col); };
  leg(1, d); const st = p.stab; line(c, [[10, -42 + b],[17 + st * 8, -26 + b - st * 8],[27 + st * 14, -20 + b - st * 14]], 4, d); poly(c, [[25 + st * 14, -22 + b - st * 14],[44 + st * 15, -20 + b - st * 11],[27 + st * 14, -16 + b - st * 13]], '#1b2326');
  leg(0, s); line(c, [hip, [0, -41 + b], neck], 11, s); for (let i = 0; i < 4; i++) line(c, [[1 + i * 3, -46 + b],[4 + i * 3, -36 + b + i * -.6]], 1.3, d); poly(c, [[-12, -31 + b],[2, -32 + b],[4, -17],[-3, -21],[-9, -14],[-13, -20]], '#432a2c');
  line(c, [[-6, -34 + b],[-1, -45 + b],[8, -50 + b]], 2, '#2a1a1c');
  oval(c, 20, -49 + b, 6, 6.6, s, .5); poly(c, [[21, -47 + b],[28, -46 + b],[24, -38 + b - st * 2],[19, -41 + b]], '#2a1112'); poly(c, [[22, -47 + b],[24, -44 + b],[25.5, -47 + b]], '#e9dfc6'); oval(c, 23, -51 + b, 1.7, 1.7, '#f2e9c9'); oval(c, 23.5, -51 + b, .7, .7, '#7d0f12');
  for (let i = 0; i < 5; i++) line(c, [[17 - i, -55 + b + i],[8 - i * 3 - q * 5, -52 + b + i * 4 + Math.sin(p.walk + i) * 2]], 1.8, '#1d1715');
  line(c, [[6, -43 + b],[9 - st * 4, -27 + b - st * 16],[17 + st * 16, -14 + b - st * 24]], 4.6, s); poly(c, [[15 + st * 16, -17 + b - st * 24],[36 + st * 18, -12 + b - st * 16],[16 + st * 16, -11 + b - st * 23]], '#28353a');
}
function lesser(c, p) {
  const s = '#9a8a94', d = '#544a55', fur = '#372f38', q = p.mv, b = Math.sin(p.walk * 2) * 3 * q, st = p.stab;
  const L = (x, i, col, w) => { const a = p.walk + i, f = q ? [x + Math.sin(a) * 20, -Math.max(0, Math.cos(a)) * 13] : [x + (i > 2 ? 5 : -4), 0]; line(c, [[x, -38 + b],[x + (x < 0 ? 9 : -5) + (f[0] - x) * .3, -23 + f[1] * .4],[f[0] - 6, -9 + f[1]],[f[0] + 3, f[1] - 1]], w, col); for (let k = -1; k < 2; k++) line(c, [[f[0] + 3, f[1] - 1],[f[0] + 9, f[1] + k * 1.5 - .5]], 1.3, '#d9d0bd'); };
  L(-18, 3.6, d, 5.5); L(20, .6, d, 5);
  c.fillStyle = s; c.beginPath(); c.moveTo(-27, -36 + b); c.quadraticCurveTo(-20, -58 + b, 2, -55 + b); c.quadraticCurveTo(24, -62 + b, 31, -46 + b); c.quadraticCurveTo(20, -33 + b, 2, -36 + b); c.quadraticCurveTo(-14, -26 + b, -27, -36 + b); c.fill();
  c.fillStyle = fur; c.beginPath(); c.moveTo(-26, -40 + b); for (let i = 0; i < 9; i++) { c.lineTo(-24 + i * 6, -56 + b - (i % 2) * 7 - Math.sin(i / 2.8) * 6); c.lineTo(-20 + i * 6, -51 + b - Math.sin(i / 2.8) * 5); } c.quadraticCurveTo(4, -45 + b, -26, -40 + b); c.fill();
  for (let i = 0; i < 4; i++) line(c, [[4 + i * 5, -48 + b],[2 + i * 5, -38 + b]], 1.4, d);
  L(-14, 0, s, 6.5); if (st > .05) { line(c, [[24, -46 + b],[40, -58 + b + st * 14],[52, -42 + b + st * 18]], 5.5, s); for (let k = 0; k < 3; k++) line(c, [[52, -42 + b + st * 18],[60, -38 + b + st * 22 + k * 3]], 1.6, '#eee4cf'); } else L(24, 3.9, s, 6);
  const hx = 41 + st * 4, hy = -54 + b; line(c, [[27, -50 + b],[hx - 3, hy]], 9, s); poly(c, [[hx - 7, hy - 7],[hx + 5, hy - 6],[hx + 14, hy + 2],[hx + 12, hy + 6],[hx + 1, hy + 6],[hx - 6, hy + 3]], '#d9cbb8'); poly(c, [[hx + 1, hy + 4],[hx + 13, hy + 6],[hx + 7, hy + 13 + st * 2],[hx, hy + 8]], '#4a1c20'); for (let i = 0; i < 4; i++) line(c, [[hx + 3 + i * 2.7, hy + 5],[hx + 3.6 + i * 2.7, hy + 8.4]], 1.1, '#f4ecd8');
  oval(c, hx + 3, hy - 1.6, 2, 2, '#1a1012'); oval(c, hx + 3.4, hy - 1.8, .9, .9, '#ffd36b');
  line(c, [[hx - 3, hy - 6],[hx - 8, hy - 20],[hx - 3, hy - 31]], 2.6, '#bba888'); line(c, [[hx - 7, hy - 17],[hx - 15, hy - 24]], 2, '#bba888'); line(c, [[hx - 5, hy - 25],[hx + 3, hy - 28]], 1.8, '#bba888'); line(c, [[hx + 1, hy - 6],[hx + 3, hy - 13]], 2.4, '#bba888');
}
function greater(c, p) {
  const s = '#6d5157', d = '#38292f', f = '#241b20', q = p.mv, b = Math.sin(p.walk * 2) * 2.4 * q, st = p.stab;
  const leg = (x, i, col) => { const a = p.walk + i * Math.PI, X = x + (q ? Math.sin(a) * 13 : 0), Y = q ? -Math.max(0, Math.cos(a)) * 9 : 0; line(c, [[x, -46 + b],[x + 9, -29 + Y * .5],[X - 2, -11 + Y]], 17, col); line(c, [[X - 2, -12 + Y],[X + 2, -5 + Y]], 11, col); poly(c, [[X - 7, Y - 7],[X + 9, Y - 7],[X + 14, Y],[X - 8, Y]], '#17110f'); };
  leg(-17, 1, d); leg(20, .4, d);
  line(c, [[18, -92 + b],[44 + st * 10, -84 + b - st * 14],[56 + st * 12, -58 + b - st * 14]], 11, d); for (let k = 0; k < 4; k++) line(c, [[56 + st * 12, -58 + b - st * 14],[63 + st * 14, -50 + b + k * 4 - st * 14]], 3, '#cbbba0');
  c.fillStyle = s; c.beginPath(); c.moveTo(-32, -46 + b); c.bezierCurveTo(-54, -78 + b, -34, -122 + b, 2, -118 + b); c.bezierCurveTo(32, -122 + b, 44, -94 + b, 33, -68 + b); c.bezierCurveTo(30, -46 + b, 12, -36 + b, -32, -46 + b); c.fill();
  c.fillStyle = d; c.beginPath(); c.moveTo(-32, -46 + b); c.bezierCurveTo(-54, -78 + b, -34, -122 + b, 2, -118 + b); c.bezierCurveTo(-18, -100 + b, -24, -70 + b, -12, -42 + b); c.fill();
  c.fillStyle = f; c.beginPath(); c.moveTo(-44, -76 + b); for (let i = 0; i < 12; i++) { const a = Math.PI * (1.08 + i * .062), R = 47; c.lineTo(-2 + Math.cos(a) * (R + 11), -78 + b + Math.sin(a) * (R + 7)); c.lineTo(-2 + Math.cos(a + .03) * R * .92, -78 + b + Math.sin(a + .03) * R * .9); } c.quadraticCurveTo(-20, -104 + b, -44, -76 + b); c.fill();
  for (const [x, y, r, a] of [[-6, -66, 6, .3],[14, -58, 5, -.4],[-17, -86, 5, -.2]]) { oval(c, x, y + b, r * .85, r * 1.15, '#a58a80', a); oval(c, x - 1.6, y - 1.6 + b, 1.2, 1.5, '#140c0d'); oval(c, x + 2, y - 1.4 + b, 1.2, 1.5, '#140c0d'); oval(c, x + .3, y + 3 + b, 1.5, 2.4, '#140c0d'); }
  line(c, [[-14, -60 + b],[3, -50 + b],[22, -72 + b]], 1.6, '#c9a77f'); for (let i = 0; i < 5; i++) line(c, [[-9 + i * 6, -60 + b + i],[-7 + i * 6, -50 + b - i * 2]], 1.2, '#c9a77f');
  leg(-22, 0, s); leg(9, 1.4, s);
  // skull head
  const hx = 34 + st * 6, hy = -101 + b + st * 5; line(c, [[14, -98 + b],[hx, hy]], 20, s); poly(c, [[hx - 9, hy - 12],[hx + 5, hy - 13],[hx + 15, hy - 4],[hx + 33, hy + 4],[hx + 32, hy + 11],[hx + 10, hy + 11],[hx - 7, hy + 6]], '#dccfb4'); poly(c, [[hx - 7, hy + 5],[hx + 10, hy + 10],[hx + 32, hy + 11],[hx + 9, hy + 15]], '#a8977c'); poly(c, [[hx - 3, hy + 11],[hx + 28, hy + 15 + st * 5],[hx + 24, hy + 20 + st * 6],[hx, hy + 18]], '#c5b595'); for (let i = 0; i < 6; i++) line(c, [[hx + 9 + i * 3.6, hy + 11],[hx + 9 + i * 3.6, hy + 14.6]], 1.6, '#efe6cf'); oval(c, hx + 6, hy - 3, 4.6, 4, '#120a0b'); oval(c, hx + 7, hy - 3, 1.7, 1.7, '#ff7a3d'); oval(c, hx + 27, hy + 5, 2, 1.3, '#2a1a18');
  line(c, [[hx - 4, hy - 11],[hx - 15, hy - 27],[hx - 11, hy - 43]], 4, '#a8977c'); line(c, [[hx - 13, hy - 23],[hx - 27, hy - 31]], 3, '#a8977c'); line(c, [[hx - 13, hy - 33],[hx - 3, hy - 38]], 2.6, '#a8977c'); line(c, [[hx + 3, hy - 12],[hx + 8, hy - 26],[hx + 19, hy - 33]], 4, '#a8977c'); line(c, [[hx + 8, hy - 25],[hx + 2, hy - 34]], 2.6, '#a8977c');
  // big near arm
  const A = st > .05 ? [[2, -92 + b],[25 + st * 8, -112 + b + st * 30],[54 + st * 12, -98 + b + st * 58]] : [[0, -90 + b],[10, -60 + b],[29 + Math.sin(p.walk) * 6 * q, -34 + b]]; line(c, A, 16, lt(s, .07)); const e = A[2]; for (let k = 0; k < 4; k++) line(c, [e, [e[0] + 13, e[1] + 3 + k * 5 - 3]], 4, '#cbbba0');
}
function guliat(c, p) {
  const o = { coat:'#8d6a4e', trous:'#4a3230', boot:'#33241d', bootH:12, skin:'#a87552', hat:'none', gun:'none', skirt:12, wide:5 }, b = Math.sin(p.walk * 2) * p.mv, st = p.stab;
  c.save(); c.scale(1.82, 1.82); const hip = [0, -29 + b * .5], neck = [3, -53 + b * .5], S = Math.sin;
  poly(c, [[neck[0], neck[1]],[-8, -48],[-19 - p.mv * 4, -8 + S(p.walk) * 2],[-6, -5],[2, -28]], '#5a1f28'); poly(c, [[-8, -48],[-19 - p.mv * 4, -8 + S(p.walk) * 2],[-13, -6]], '#34131a');
  const leg = (i, col) => { const a = p.walk + i * Math.PI, f = p.mv ? [S(a) * 12, -Math.max(0, Math.cos(a)) * 6] : [i ? -8 : 8, 0]; limb(c, [i ? -3 : 3, hip[1]], [f[0], f[1] - 4], 9, col, -2.4); line(c, [[f[0], f[1] - 11],[f[0], f[1] - 3],[f[0] + 5, f[1] - 2]], 6.6, i ? '#6a4a2c' : '#9a6f3f'); };
  leg(1, '#6d4a36'); limb(c, [neck[0] + 6, neck[1] + 6], [22 + st * 6, -36 + st * 3], 6, '#7a523a', 4); leg(0, o.skin);
  poly(c, [[-9, -49 + b * .5],[13, -49 + b * .5],[8, hip[1] + 2],[-7, hip[1] + 2]], o.skin); poly(c, [[-9, -49],[13, -49],[11, -38],[-8, -38]], '#a9783f'); for (let i = 0; i < 5; i++) line(c, [[-7 + i * 4.4, -48],[-6.6 + i * 4, -39]], 1.4, '#6d4a28'); line(c, [[-4, -36],[4, -34]], 1, '#7a4f38'); line(c, [[-4, -33],[3, -31]], 1, '#7a4f38');
  poly(c, [[-9, hip[1] - 2],[9, hip[1] - 2],[11, hip[1] + 13],[2, hip[1] + 10],[-10, hip[1] + 13]], '#6b2630'); line(c, [[-9, hip[1] - 1],[9, hip[1] - 1]], 3, '#d2a254'); oval(c, 4, hip[1] - 1, 2.6, 2.6, '#efd9a0');
  const h = [neck[0] + 2, neck[1] - 6 + b * .4]; line(c, [neck, h], 7, '#8a5d42'); oval(c, h[0], h[1], 5.4, 6.6, o.skin); poly(c, [[h[0] + 4, h[1] - 1],[h[0] + 7, h[1] + 2],[h[0] + 4, h[1] + 2.4]], o.skin); line(c, [[h[0] + 1.4, h[1] - 2.6],[h[0] + 5, h[1] - 1.8]], 1.2, '#241511'); oval(c, h[0] + 3.4, h[1] - .6, .9, .8, '#f3e2b4'); poly(c, [[h[0] - 3, h[1] + 2.6],[h[0] + 5, h[1] + 3],[h[0] + 4, h[1] + 11],[h[0], h[1] + 9]], '#211613'); c.fillStyle = '#211613'; c.beginPath(); c.arc(h[0] - 1, h[1] - 1, 6.5, Math.PI * .8, Math.PI * 1.8); c.lineTo(h[0] - 7, h[1] + 12); c.fill(); line(c, [[h[0] - 6, h[1] - 2],[h[0] + 5, h[1] - 4]], 2.2, '#d2a254');
  oval(c, -5, -48, 7, 5.6, '#c08a45', -.3); oval(c, -5, -49, 4.6, 3, '#deb068', -.3);
  c.save(); c.translate(15 + st * 15, -33 + st * 2); c.rotate(p.mv || st < .05 ? -.95 * (1 - st) - .04 : -.04); line(c, [[-34, 0],[34, 0]], 2.8, '#3f2a1c'); poly(c, [[60, 0],[42, -5.6],[33, 0],[42, 5.6]], '#93a0a0'); poly(c, [[60, 0],[33, 0],[42, 5.6]], '#66736f'); oval(c, 32, 0, 2.6, 3.4, '#d2a254'); line(c, [[30, 1],[28, 10]], 2.4, '#8c2f35'); line(c, [[27, 1],[23, 9]], 2, '#d2a254'); c.restore();
  limb(c, [-4, -45], [15 + st * 8, -33 + st * 2], 7, o.skin, 5); line(c, [[6 + st * 5, -33],[12 + st * 7, -33 + st]], 7, '#a9783f'); c.restore();
}
function bolter(c, p) {
  c.save(); c.translate(-30, 0); man(c, { ...LOOK.levy, coat:'#5f4a55', gun:'none', hat:'crest' }, { ...p, draw:0, shoot:0, stab:0, aim:0, pray:0 }); c.restore();
  const r = p.shoot; oval(c, 2, -11, 11, 11, '#4a301c'); oval(c, 2, -11, 7.5, 7.5, '#8a6238'); for (let i = 0; i < 4; i++) { const a = p.walk * .6 + i * Math.PI / 4; line(c, [[2 - Math.cos(a) * 9, -11 - Math.sin(a) * 9],[2 + Math.cos(a) * 9, -11 + Math.sin(a) * 9]], 2, '#4a301c'); }
  line(c, [[-22, -14],[6, -21],[26, -24]], 5, '#6b4527'); line(c, [[2, -12],[7, -23]], 4, '#54361f'); c.save(); c.translate(6 - r * 4, -26); c.rotate(-.08); c.fillStyle = '#7d532f'; c.fillRect(-24, -3, 50, 6); c.fillStyle = '#a4703c'; c.fillRect(-24, -3, 50, 2); c.strokeStyle = '#3a2516'; c.lineWidth = 4; c.beginPath(); c.moveTo(12, -17); c.quadraticCurveTo(27, -9, 24, 0); c.quadraticCurveTo(27, 8, 12, 14); c.stroke(); line(c, [[12, -17],[-14 + r * 26, -1],[12, 14]], 1.2, '#efe3c5'); if (r < .2) { line(c, [[-14, -3.6],[34, -3.6]], 2.6, '#d9c08b'); poly(c, [[43, -3.6],[33, -8],[33, .8]], '#cdd6d3'); } poly(c, [[-24, -3],[-33, -10],[-30, 0],[-33, 8],[-24, 3]], '#c79a55'); c.restore();
}
const BIG = { greater:[190, 170, 80], guliat:[250, 190, 90], lesser:[150, 110, 62], bolter:[130, 80, 64], demoniac:[120, 82, 44], railgun:[130, 84, 40], hunter:[140, 84, 46] };
let LIGHT = { rim:'#ffe9bf', shade:'#122226', a:.28 };
const frames = new Map();
function setLight(l) { LIGHT = l; frames.clear(); }
// kind: w walk (0-9), s stand (0), a attack (0-5)
function frame(id, kind, i, side, sc) {
  const key = id + kind + i + side + '|' + sc.toFixed(2); let f = frames.get(key); if (f) return f;
  const [w, h, ax] = BIG[id] || [104, 84, 38], W0 = w * sc, H0 = h * sc, a = mkc(W0, H0), c = a.getContext('2d');
  c.scale(sc, sc); c.translate(ax, h - 6);
  const at = kind === 'a' ? [.15, .7, 1, .75, .4, .12][i] : 0, L = LOOK[id], ranged = L && /rifle|carbine|mg|rail|bow|shotgun|sniper|launcher/.test(L.gun), m = UNITS[id].kind === 'M';
  const p = { walk: kind === 'w' ? i / 10 * TAU : .6, mv: kind === 'w' ? 1 : 0, kneel: kind !== 'w' && m && ranged && id !== 'gunner' ? (/bow/.test(L.gun) ? 0 : 1) : 0, lean: kind === 'w' ? .55 : .3 + at * .2, shoot: ranged || UNITS[id].shot && !L ? at : 0, stab: ranged ? 0 : at, draw: kind === 'a' ? [0, 0, .2, .5, .8, 1][i] : kind === 's' ? 1 : 0, aim: kind === 'w' && m ? .32 : 0, pray: kind === 's' ? 1 : 0 };
  if (DRAW[id]) DRAW[id](c, p, W0, H0); else if (id === 'demoniac') demoniac(c, p); else if (id === 'lesser') lesser(c, p); else if (id === 'greater') greater(c, p); else if (id === 'guliat') guliat(c, p); else if (id === 'bolter') bolter(c, p); else man(c, L, p);
  // light from the upper left of the scene, whichever way the figure faces
  const lit = mkc(W0, H0), g = lit.getContext('2d'); if (side) { g.translate(W0, 0); g.scale(-1, 1); } g.drawImage(a, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0);
  const sil = mkc(W0, H0), s = sil.getContext('2d'); s.drawImage(lit, 0, 0); s.globalCompositeOperation = 'source-in'; s.fillStyle = LIGHT.rim; s.fillRect(0, 0, W0, H0);
  const rim = mkc(W0, H0), r = rim.getContext('2d'); r.drawImage(sil, 0, 0); r.globalCompositeOperation = 'destination-out'; r.drawImage(lit, 1.5 * sc, 1.5 * sc); g.globalAlpha = .75; g.globalCompositeOperation = 'source-atop'; g.drawImage(rim, 0, 0); g.globalAlpha = 1;
  const gr = g.createLinearGradient(0, H0 * .15, 0, H0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, LIGHT.shade); g.globalAlpha = LIGHT.a * 1.6; g.fillStyle = gr; g.fillRect(0, 0, W0, H0); g.globalAlpha = 1;
  s.globalCompositeOperation = 'source-in'; s.fillStyle = '#0c1416'; s.fillRect(0, 0, W0, H0);
  const out = mkc(W0, H0), q = out.getContext('2d'), e = Math.max(.8, 1.1 * sc); q.globalAlpha = .85; for (const [x, y] of [[e,0],[-e,0],[0,e],[0,-e]]) q.drawImage(sil, x, y); q.globalAlpha = 1; q.drawImage(lit, 0, 0);
  f = { c:out, ax:(side ? w - ax : ax) * sc, ay:(h - 6) * sc }; frames.set(key, f); return f;
}
function portrait(id, size) { const keep = LIGHT; LIGHT = { rim:'#fff1cf', shade:'#122226', a:.12 }; const [w, h, ax] = BIG[id] || [104, 84, 38], z = size * 2, box = { greater:150, guliat:150, lesser:98, bolter:84, brgreater:160, brlesser:98, tank:190, leopard:196, truck:190, lav:176, ifv:176, humvee:150, pickup:150, tractor:150, rider:118, mortar:78, berserker:82, shaman:86, priest:78, elite:74 }[id] || 66, sc = z / box, saved = frames.size, f = frame(id, 's', 0, 0, sc + .001); LIGHT = keep; const c = mkc(z, z), g = c.getContext('2d'), cx = { greater:12, guliat:14, lesser:8, bolter:-2, railgun:12, tank:10, leopard:10, truck:0, humvee:2, pickup:2, tractor:4, rider:6, lav:0, ifv:0, brgreater:4 }[id] ?? 5; g.drawImage(f.c, z / 2 - f.ax - cx * sc, z * .97 - f.ay); return c.toDataURL(); }

// ---------- places ----------
const SCENES = {
  coast:{ sky:['#6f97a0','#b9cbbf','#f0dcb0'], sun:[.72,.7,'#fff0c4'], hills:['#8fabab','#66878a','#436468'], tree:'#2b4a48', ground:['#7d8a5e','#5d6f4c'], dirt:'#a1946a', feat:'port', light:{rim:'#fff0c8',shade:'#1a3335',a:.22}, rain:0 },
  river:{ sky:['#7fa9b8','#c4d8cf','#f5ead0'], sun:[.3,.55,'#fffbe6'], hills:['#9dbab8','#73988f','#4d7568'], tree:'#2f5a48', ground:['#84965a','#66804c'], dirt:'#b0a274', feat:'river', light:{rim:'#fffbe0',shade:'#1d3c33',a:.2}, rain:0 },
  forest:{ sky:['#2f4a4b','#587168','#93a386'], sun:[.55,.8,'#cfd8a8'], hills:['#5d766c','#3f5b53','#294540'], tree:'#152e2b', ground:['#4c5d3b','#36482f'], dirt:'#6c6442', feat:'pines', light:{rim:'#dbe6b4',shade:'#0d2320',a:.34}, fog:.5 },
  marsh:{ sky:['#8d9b8c','#c0c1a0','#e6d9ac'], sun:[.4,.85,'#fff3c4'], hills:['#a7ae94','#858f74','#646f56'], tree:'#3f4f3e', ground:['#77784a','#5b633f'], dirt:'#5f7a78', feat:'marsh', light:{rim:'#fff3c9',shade:'#2a3524',a:.24}, fog:.6, rain:1 },
  city:{ sky:['#5b5a6e','#c08a6a','#f6c787'], sun:[.62,.9,'#ffe0a0'], hills:['#94786f','#6d5a5c','#4c4349'], tree:'#2e3338', ground:['#8c7a55','#6e6146'], dirt:'#a98f63', feat:'fort', light:{rim:'#ffd79a',shade:'#2a2028',a:.3} },
  night:{ sky:['#0d1a2b','#1f3548','#41586a'], sun:[.2,.3,'#dfeaf0'], hills:['#2c4354','#1f3342','#152531'], tree:'#0d1a22', ground:['#34463f','#24352f'], dirt:'#4a4d3c', feat:'village', light:{rim:'#ffcf85',shade:'#07121c',a:.42}, rain:1, moon:1 },
  terrace:{ sky:['#6fa6bd','#bcdcd4','#fdf0c6'], sun:[.25,.4,'#fffbe0'], hills:['#a3c0a0','#7ca676','#5c8a56'], tree:'#3a6642', ground:['#a1a352','#7f9148'], dirt:'#c0a868', feat:'terrace', light:{rim:'#fffbe0',shade:'#2f4426',a:.18} },
  mountain:{ sky:['#7e95ab','#bccad3','#eef0ec'], sun:[.7,.35,'#ffffff'], hills:['#b4c3cd','#879aa8','#5f7484'], tree:'#344a55', ground:['#c5cdca','#9dabac'], dirt:'#8a9294', feat:'peaks', light:{rim:'#ffffff',shade:'#24384a',a:.26}, snow:1 },
  massif:{ sky:['#4a3f4f','#a1615a','#eba877'], sun:[.5,.95,'#ffd0a0'], hills:['#80605f','#5c474d','#40353f'], tree:'#241f28', ground:['#6d6253','#514a43'], dirt:'#84715a', feat:'idols', light:{rim:'#ffc99a',shade:'#1c1620',a:.36}, fog:.3 },
  capital:{ sky:['#37303c','#8c4b3f','#e8964f'], sun:[.45,.95,'#ffc777'], hills:['#6a4a48','#4b383e','#332a33'], tree:'#1e1a22', ground:['#7a6650','#594b3f'], dirt:'#977a58', feat:'city', light:{rim:'#ffbf7a',shade:'#1c1218',a:.38}, ember:1 },
  sanctum:{ sky:['#0d1416','#1c2a2a','#3d4a3f'], sun:[.5,.78,'#d9c987'], hills:['#2c3a39','#1f2b2c','#141d1f'], tree:'#0c1315', ground:['#4a4c43','#33372f'], dirt:'#5d5a49', feat:'door', light:{rim:'#ffd98c',shade:'#050b0c',a:.46}, ember:1, fog:.35 },
};
function ridge(c, w, y, amp, col, r, rough = 7) { const p = []; let n = 9; const ph = [...Array(rough)].map(() => r() * TAU); c.fillStyle = col; c.beginPath(); c.moveTo(0, y + amp * 3); for (let x = 0; x <= w; x += 4) { let v = 0; for (let k = 1; k < rough; k++) v += Math.sin(x / w * TAU * k * .8 + ph[k]) / k; c.lineTo(x, y - v * amp * .55 - Math.abs(Math.sin(x / w * 23 + ph[0])) * amp * .22); } c.lineTo(w, y + amp * 3); c.fill(); }
function pine(c, x, y, h, col) { c.fillStyle = col; c.beginPath(); for (let k = 0; k < 4; k++) { const t = y - h + h * k * .21, w = h * (.09 + k * .055); c.moveTo(x, t - h * .06); c.lineTo(x + w, t + h * .27); c.lineTo(x - w, t + h * .27); } c.fill(); c.fillRect(x - h * .02, y - h * .2, h * .04, h * .2); }
function feature(c, w, hz, S, r) {
  const H = hz, lit = '#ffd27a', dark = S.tree, k = Math.min(w, 900) / 900 + .25;
  const box = (x, y, a, b, col) => { c.fillStyle = col; c.fillRect(x, y - b, a, b); };
  const hut = (x, s, wall, roof, win) => { box(x, H, 40 * s, 22 * s, wall); poly(c, [[x - 5 * s, H - 21 * s],[x + 20 * s, H - 42 * s],[x + 45 * s, H - 21 * s]], roof); if (win) { box(x + 8 * s, H - 7 * s, 6 * s, 8 * s, lit); box(x + 24 * s, H - 7 * s, 6 * s, 8 * s, lit); } };
  const F = S.feat; if (typeof FEAT2 !== 'undefined') FEAT2(c, w, H, S, k, box);
  if (F === 'port') { c.fillStyle = '#7fa5a8'; c.fillRect(0, H - 16 * k, w, 18 * k); for (let i = 0; i < 9; i++) line(c, [[r() * w, H - r() * 13 * k],[r() * w * .1 + r() * w, H - r() * 13 * k]], 1, 'rgba(255,255,255,.18)'); for (let i = 0; i < 6; i++) { const x = w * (.05 + i * .07); box(x, H, 16 * k, (18 + r() * 34) * k, mixc('#8a8370', dark, .25 + r() * .2)); } line(c, [[w * .56, H],[w * .6, H - 62 * k]], 3 * k, dark); line(c, [[w * .575, H - 22 * k],[w * .66, H - 42 * k]], 2, dark); poly(c, [[w * .5, H],[w * .52, H - 13 * k],[w * .7, H - 10 * k],[w * .68, H]], mixc(dark, '#5a4030', .5)); }
  if (F === 'river') { c.fillStyle = '#9cc4c6'; c.beginPath(); c.moveTo(w * .52, H - 26 * k); c.quadraticCurveTo(w * .66, H - 12 * k, w * .5, H + 2); c.lineTo(w * .84, H + 2); c.quadraticCurveTo(w * .7, H - 14 * k, w * .56, H - 26 * k); c.fill(); box(w * .42, H - 12 * k, w * .42, 5 * k, '#6d5538'); for (let i = 0; i < 7; i++) box(w * (.43 + i * .065), H, 4 * k, 24 * k, '#5a452d'); hut(w * .1, k, '#8b7a58', '#6a4b33'); hut(w * .17, k * 1.2, '#9a8862', '#75533a'); }
  if (F === 'marsh') { for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(214,222,196,.5)'; c.beginPath(); c.ellipse(w * (.12 + i * .26), H - 5 * k, w * .13, 5 * k, 0, 0, TAU); c.fill(); } for (let i = 0; i < 3; i++) { const x = w * (.2 + i * .27); for (let j = 0; j < 4; j++) line(c, [[x + j * 11 * k, H],[x + j * 11 * k, H - 22 * k]], 2 * k, '#4a4430'); c.fillStyle = '#6e6540'; c.beginPath(); c.moveTo(x - 8 * k, H - 20 * k); c.quadraticCurveTo(x + 17 * k, H - 66 * k, x + 42 * k, H - 20 * k); c.fill(); } }
  if (F === 'fort' || F === 'city') { const col = F === 'fort' ? '#7a6858' : '#5b4644'; for (let i = 0; i < 9; i++) { const x = w * (.3 + i * .08), h = (34 + (i * 37 % 50)) * k; box(x, H, w * .085, h, mixc(col, S.hills[2], .25 + (i % 3) * .12)); for (let j = 0; j < 4; j++) box(x + j * w * .023, H - h, w * .012, 5 * k, mixc(col, S.hills[2], .25 + (i % 3) * .12)); if (i % 2) box(x + w * .035, H - h * .4, 4 * k, 9 * k, lit); } if (F === 'city') { for (let i = 0; i < 6; i++) box(w * .55 - (62 - i * 9) * k, H - i * 17 * k - 30 * k, (124 - i * 18) * k, 18 * k, mixc('#6e5049', '#2c2229', i % 2 * .22)); box(w * .55 - 5 * k, H - 132 * k, 10 * k, 15 * k, '#ff9a4a'); } }
  if (F === 'village') { for (let i = 0; i < 6; i++) hut(w * (.03 + i * .075), k * (.8 + (i % 3) * .2), '#3c4540', '#222d2f', 1); const x = w * .56; box(x, H, 60 * k, 32 * k, '#46504a'); poly(c, [[x - 4 * k, H - 31 * k],[x + 30 * k, H - 56 * k],[x + 64 * k, H - 31 * k]], '#27333a'); box(x - 18 * k, H, 22 * k, 62 * k, '#4d5851'); poly(c, [[x - 21 * k, H - 61 * k],[x - 7 * k, H - 98 * k],[x + 7 * k, H - 61 * k]], '#27333a'); line(c, [[x - 7 * k, H - 98 * k],[x - 7 * k, H - 112 * k]], 2, '#d8c48a'); line(c, [[x - 11 * k, H - 107 * k],[x - 3 * k, H - 107 * k]], 2, '#d8c48a'); for (let i = 0; i < 3; i++) box(x + (10 + i * 17) * k, H - 8 * k, 7 * k, 14 * k, lit); }
  if (F === 'terrace') { for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#b8b25a' : '#86a453'; c.beginPath(); c.moveTo(w * (.35 + i * .03), H - (62 - i * 11) * k); c.quadraticCurveTo(w * .7, H - (90 - i * 13) * k, w, H - (70 - i * 12) * k); c.lineTo(w, H); c.lineTo(w * (.2 + i * .02), H); c.fill(); line(c, [[w * (.35 + i * .03), H - (62 - i * 11) * k],[w * .62, H - (74 - i * 12) * k]], 1.5, 'rgba(80,70,40,.35)'); } hut(w * .1, k, '#a8925f', '#7a5836'); hut(w * .7, k * .8, '#b39c68', '#80603c'); }
  if (F === 'peaks') { for (const [x, h, s] of [[.2, 130, 1],[.55, 170, 1.2],[.86, 120, 1]]) { const X = w * x, a = 110 * k * s; poly(c, [[X - a, H],[X, H - h * k],[X + a, H]], '#6e8292'); poly(c, [[X, H - h * k],[X + a, H],[X + a * .2, H]], '#566a7b'); poly(c, [[X - a * .36, H - h * k * .64],[X, H - h * k],[X + a * .34, H - h * k * .66],[X + a * .14, H - h * k * .58],[X, H - h * k * .7],[X - a * .16, H - h * k * .55]], '#f4f8f8'); } }
  if (F === 'idols') for (const [x, s] of [[.16, 1],[.5, 1.5],[.82, 1.1]]) { const X = w * x, z = s * k; poly(c, [[X - 16 * z, H],[X - 12 * z, H - 62 * z],[X + 12 * z, H - 62 * z],[X + 16 * z, H]], '#3a3038'); box(X - 15 * z, H - 58 * z, 30 * z, 7 * z, '#50414a'); oval(c, X - 5 * z, H - 45 * z, 3 * z, 4 * z, '#ff8a4a'); oval(c, X + 5 * z, H - 45 * z, 3 * z, 4 * z, '#ff8a4a'); poly(c, [[X - 9 * z, H - 32 * z],[X + 9 * z, H - 32 * z],[X + 6 * z, H - 18 * z],[X - 6 * z, H - 18 * z]], '#1a1318'); line(c, [[X - 9 * z, H - 64 * z],[X - 20 * z, H - 86 * z]], 4 * z, '#3a3038'); line(c, [[X + 9 * z, H - 64 * z],[X + 20 * z, H - 86 * z]], 4 * z, '#3a3038'); }
  if (F === 'door') { const X = w * .5; poly(c, [[X - 100 * k, H],[X - 74 * k, H - 128 * k],[X + 74 * k, H - 128 * k],[X + 100 * k, H]], '#263032'); poly(c, [[X - 52 * k, H],[X - 40 * k, H - 100 * k],[X + 40 * k, H - 100 * k],[X + 52 * k, H]], '#070b0c'); const g = c.createRadialGradient(X, H - 30 * k, 2, X, H - 30 * k, 60 * k); g.addColorStop(0, 'rgba(230,190,95,.55)'); g.addColorStop(1, 'rgba(230,190,95,0)'); c.fillStyle = g; c.fillRect(X - 52 * k, H - 100 * k, 104 * k, 100 * k); for (let i = -1; i < 2; i += 2) for (let j = 0; j < 5; j++) oval(c, X + i * (62 + j * 4) * k, H - (108 - j * 22) * k, 4 * k, 5 * k, '#4d5a57'); }
}
function drawScene(w, h, hz, laneH, key, dpr, ground = {}) {
  const S = SCENES[key], cv = mkc(w * dpr, h * dpr), c = cv.getContext('2d'), r = rng(key.length * 977 + key.charCodeAt(0) * 31); c.scale(dpr, dpr);
  let g = c.createLinearGradient(0, 0, 0, hz); S.sky.forEach((k, i) => g.addColorStop(i / 2, k)); c.fillStyle = g; c.fillRect(0, 0, w, hz + 2);
  if (S.moon) for (let i = 0; i < 60; i++) { c.globalAlpha = r(); c.fillStyle = '#fff'; c.fillRect(r() * w, r() * hz * .7, 1.2, 1.2); } c.globalAlpha = 1;
  const sx = S.sun[0] * w, sy = S.sun[1] * hz; g = c.createRadialGradient(sx, sy, 3, sx, sy, hz * 1.5); g.addColorStop(0, S.sun[2]); g.addColorStop(.12, S.sun[2] + '88'); g.addColorStop(1, S.sun[2] + '00'); c.fillStyle = g; c.fillRect(0, 0, w, hz); oval(c, sx, sy, hz * .1, hz * .1, S.sun[2]);
  const fog = (y, t, a) => { const f = c.createLinearGradient(0, y - t, 0, y + t); f.addColorStop(0, S.sky[2] + '00'); f.addColorStop(.6, S.sky[2] + Math.round(a * 255).toString(16).padStart(2, '0')); f.addColorStop(1, S.sky[2] + '00'); c.fillStyle = f; c.fillRect(0, y - t, w, t * 2); };
  ridge(c, w, hz * .62, hz * .3, S.hills[0], r); fog(hz * .75, hz * .25, .45); ridge(c, w, hz * .8, hz * .2, S.hills[1], r); fog(hz * .92, hz * .18, .35);
  ridge(c, w, hz * .95, hz * .11, S.hills[2], r); feature(c, w, hz, S, r);
  if (!S.nopine && !['peaks','terrace','door','city','slope','banff'].includes(S.feat)) for (let i = 0, n = S.feat === 'pines' ? 70 : 26; i < n; i++) { const x = r() * w; if (S.feat !== 'pines' && x > w * .18 && x < w * .86 && r() < .8) continue; pine(c, x, hz + 2, hz * (.2 + r() * (S.feat === 'pines' ? .75 : .32)), mixc(S.tree, S.hills[1], r() * .45)); }
  fog(hz, hz * .16, S.fog || .25);
  g = c.createLinearGradient(0, hz, 0, h); g.addColorStop(0, lt(S.ground[0], .12)); g.addColorStop(.25, S.ground[0]); g.addColorStop(1, S.ground[1]); c.fillStyle = g; c.fillRect(0, hz, w, h - hz);
  for (let l = 0; l < 5; l++) { // a trodden path along each lane
    const y = hz + laneH * (l + .8); c.fillStyle = S.dirt; c.globalAlpha = .34; c.beginPath(); c.moveTo(0, y - laneH * .13); for (let x = 0; x <= w; x += 24) c.lineTo(x, y - laneH * (.13 + r() * .06)); for (let x = w; x >= 0; x -= 24) c.lineTo(x, y + laneH * (.1 + r() * .05)); c.fill(); c.globalAlpha = 1;
    line(c, [[0, hz + laneH * (l + 1)],[w, hz + laneH * (l + 1)]], 1, 'rgba(0,0,0,.07)');
    for (let i = 0; i < w / 13; i++) { const x = r() * w, yy = hz + laneH * (l + r()), z = .6 + laneH / 90; if (Math.abs(yy - y) < laneH * .1) continue; const q = r(); if (S.snow) oval(c, x, yy, 7 * z * r(), 1.6 * z, q > .5 ? '#eef2f0' : '#aab7b8'); else if (q < .62) for (let k = -1; k < 2; k++) line(c, [[x, yy],[x + k * 3 * z, yy - (4 + r() * 5) * z]], 1.1, q < .3 ? lt(S.ground[0], .18) : dk(S.ground[1], .22)); else if (q < .8) { oval(c, x, yy, (2 + r() * 3) * z, 1.8 * z, dk(S.ground[1], .16)); oval(c, x - .6, yy - .8, 2 * z, 1 * z, lt(S.dirt, .2)); } else if (S.feat === 'marsh') { oval(c, x, yy, 17 * z, 3 * z, 'rgba(186,203,190,.38)'); } }
  }
  if (ground.mud) for (const l of ground.mud) { const y = hz + laneH * l; c.fillStyle = 'rgba(58,44,28,.5)'; c.beginPath(); c.moveTo(0, y + 4); for (let x = 0; x <= w; x += 30) c.lineTo(x, y + 3 + r() * 6); c.lineTo(w, y + laneH - 3); for (let x = w; x >= 0; x -= 30) c.lineTo(x, y + laneH - 2 - r() * 6); c.fill(); for (let i = 0; i < w / 40; i++) { const x = r() * w, yy = y + laneH * (.15 + r() * .75), z = 9 + r() * 20; oval(c, x, yy, z, z * .2, 'rgba(158,176,172,.5)'); oval(c, x - z * .2, yy - 1, z * .5, z * .07, 'rgba(235,244,240,.55)'); } }
  g = c.createRadialGradient(w / 2, h * .55, Math.min(w, h) * .35, w / 2, h * .55, Math.max(w, h) * .75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(4,12,14,.42)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  return cv;
}
function drawCover(c, k, x, y, s, S) {
  c.save(); c.translate(x, y); c.scale(s, s); oval(c, 2, 0, 22, 4, 'rgba(0,0,0,.28)'); const o = '#10191b';
  if (k === 'bags') { [[-12,-4],[0,-4],[12,-4],[-6,-11],[6,-11],[0,-18]].forEach(([a, b], i) => { oval(c, a, b, 8, 4.6, o); oval(c, a, b, 7, 3.8, i % 2 ? '#b39d6b' : '#a48f60'); oval(c, a - 1.4, b - 1.2, 4, 1.2, '#d0bb88'); }); }
  if (k === 'wall') { const r = rng(5); for (let j = 0; j < 4; j++) for (let i = 0; i < 4 - (j > 2 ? 2 : 0); i++) { const a = -18 + i * 9 + (j % 2) * 3; c.fillStyle = o; c.fillRect(a - .8, -7 - j * 6.4 - .6, 10, 7.6); c.fillStyle = mixc('#8e8b7e', S.tree, .1 + r() * .3); c.fillRect(a, -6.6 - j * 6.4, 8.4, 6); c.fillStyle = 'rgba(255,255,240,.2)'; c.fillRect(a, -6.6 - j * 6.4, 8.4, 1.4); } }
  if (k === 'crate') { for (const [a, b, z] of [[-14, 0, 17],[4, 0, 15],[-8, -17, 14]]) { c.fillStyle = o; c.fillRect(a - 1, b - z - 1, z + 2, z + 2); c.fillStyle = '#8f6c42'; c.fillRect(a, b - z, z, z); line(c, [[a + 1, b - z + 1],[a + z - 1, b - 1]], 1.6, '#6b4e2d'); c.fillStyle = '#b08856'; c.fillRect(a, b - z, z, 2); } }
  if (k === 'car') { poly(c, [[-27,-3],[-27,-15],[-15,-17],[-10,-27],[13,-27],[17,-15],[26,-13],[26,-3]], o); poly(c, [[-25,-4],[-25,-14],[-14,-15.5],[-9,-25],[12,-25],[15.6,-14],[24,-12],[24,-4]], '#77806a'); poly(c, [[-11,-16],[-7.6,-23],[1,-23],[1,-16]], '#263437'); poly(c, [[3,-16],[3,-23],[10.6,-23],[13,-16]], '#263437'); oval(c, -4, -9, 7, 3, '#8d5a38'); for (const a of [-16, 15]) { oval(c, a, -3, 6, 6, o); oval(c, a, -3, 2.6, 2.6, '#6d6d62'); } }
  if (k === 'rock') { poly(c, [[-22,0],[-19,-13],[-8,-22],[7,-20],[18,-11],[22,0]], o); poly(c, [[-20,-1],[-17,-12],[-7,-20],[6,-18],[16,-10],[20,-1]], mixc('#8a8d86', S.hills[2], .35)); poly(c, [[-17,-12],[-7,-20],[6,-18],[-2,-11]], S.snow ? '#f2f6f5' : mixc('#b4b5a6', S.hills[1], .2)); }
  if (k === 'log') { line(c, [[-23,-7],[21,-8]], 16, o); line(c, [[-23,-7],[21,-8]], 13.6, '#5f4630'); line(c, [[-22,-11],[19,-12]], 3, '#6f8a4a'); oval(c, 22, -8, 4.4, 6.6, '#b8935f'); oval(c, 22, -8, 2.2, 3.6, '#8a683e'); line(c, [[-8,-13],[-13,-24]], 3.4, '#5f4630'); }
  if (k === 'tree') { poly(c, [[-14,1],[-8,-8],[-8,-58],[8,-58],[8,-8],[15,1]], o); poly(c, [[-11,0],[-6.6,-8],[-6.6,-57],[6.6,-57],[6.6,-8],[12,0]], '#4f3f30'); poly(c, [[-11,0],[-6.6,-8],[-6.6,-57],[-2,-57],[-2,-6]], '#76604a'); for (const [a, b] of [[4,-40],[-5,-30],[3,-22]]) line(c, [[a,b],[a + 2,b + 7]], 1.4, '#33281f'); }
  if (k === 'drums') { for (const [a, b] of [[-15,0],[13,0],[-1,2]]) { oval(c, a, b - 1, 9, 3.4, o); c.fillStyle = o; c.fillRect(a - 9, b - 25, 18, 24); c.fillStyle = '#b5382c'; c.fillRect(a - 7.6, b - 24, 15.2, 22); c.fillStyle = '#d9614f'; c.fillRect(a - 7.6, b - 24, 4, 22); c.fillStyle = '#7f241c'; c.fillRect(a - 7.6, b - 17, 15.2, 1.6); c.fillRect(a - 7.6, b - 9, 15.2, 1.6); oval(c, a, b - 24, 7.6, 2.8, '#cf5444'); } poly(c, [[-1,-19],[4,-10],[-6,-10]], '#f1c84b'); }
  if (k === 'reeds') { const r = rng(9); for (let i = 0; i < 18; i++) { const a = -21 + i * 2.5, h = 22 + r() * 17; line(c, [[a, 0],[a + 3 + r() * 4, -h]], 2, i % 3 ? '#7e8248' : '#a7a45e'); if (i % 4 === 1) line(c, [[a + 3, -h + 2],[a + 4.4, -h - 5]], 3.4, '#6b4527'); } }
  if (k === 'pillar') { c.fillStyle = o; c.fillRect(-12, -44, 24, 45); c.fillStyle = '#6a6e64'; c.fillRect(-10, -42, 20, 42); c.fillStyle = '#8d8f7f'; c.fillRect(-10, -42, 6, 42); c.fillStyle = o; for (let i = 0; i < 4; i++) c.fillRect(-10, -34 + i * 10, 20, 1.4); poly(c, [[-14,-42],[-9,-50],[3,-46],[14,-42]], '#7c8073'); c.fillStyle = '#6a6e64'; c.fillRect(-14, -5, 28, 5); }
  c.restore();
}
