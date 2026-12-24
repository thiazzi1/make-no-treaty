// Music in two layers (calm and intense) and a small pool of sound effects.
const Sound = (() => {
  let ac, mg, sg, meta = [], cur = null, want = null, last = {}, on = { music:true, sfx:true };
  const buf = new Map();
  const load = p => { if (!buf.has(p)) buf.set(p, fetch(p).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => new Promise((ok, no) => ac.decodeAudioData(b, ok, no))).catch(() => { buf.delete(p); return null; })); return buf.get(p); };
  const metaP = fetch('audio/music.json').then(r => r.json()).then(j => meta = j).catch(() => {});
  function start() {
    if (ac) { if (ac.state !== 'running') ac.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); const cmp = ac.createDynamicsCompressor(); cmp.threshold.value = -14; cmp.ratio.value = 4; cmp.connect(ac.destination);
    mg = ac.createGain(); mg.gain.value = on.music ? .55 : 0; mg.connect(cmp); sg = ac.createGain(); sg.gain.value = on.sfx ? .8 : 0; sg.connect(cmp); if (want) music(want);
  }
  async function music(id) {
    want = id; if (!ac || (cur && cur.id === id)) return; await metaP; const m = meta.find(x => x.id === id); if (!m) return;
    const [a, b] = await Promise.all([load('audio/music/' + m.files.base), m.files.intense ? load('audio/music/' + m.files.intense) : null]); if (want !== id || !a || (cur && cur.id === id)) return;
    stop(1); const t = ac.currentTime + .05, g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + (m.loop ? 1.2 : .02)); g.connect(mg);
    const play = (x, v) => { if (!x) return null; const s = ac.createBufferSource(), k = ac.createGain(); s.buffer = x; s.loop = m.loop; s.loopStart = m.loopStart; s.loopEnd = m.loopEnd; k.gain.value = v; s.connect(k).connect(g); s.start(t, m.loop ? m.loopStart : 0); return { s, k }; };
    cur = { id, g, a:play(a, 1), b:play(b, 0) };
    const keep = [m.files.base, m.files.intense].map(f => 'audio/music/' + f); for (const k of [...buf.keys()]) if (k.startsWith('audio/music/') && !keep.includes(k)) buf.delete(k); // decoded music is huge, and phones run out of memory
  }
  function stop(f = .6) { if (!cur) return; const c = cur, t = ac.currentTime; cur = null; c.g.gain.cancelScheduledValues(t); c.g.gain.setValueAtTime(c.g.gain.value, t); c.g.gain.linearRampToValueAtTime(0, t + f); [c.a, c.b].forEach(x => x && x.s.stop(t + f + .1)); }
  const intensity = v => { if (cur && cur.b) cur.b.k.gain.setTargetAtTime(v, ac.currentTime, 1.2); };
  async function sfx(n, { v = 1, r = 1, pan = 0, gap = 55 } = {}) {
    if (!ac || !on.sfx || ac.state !== 'running') return; const now = performance.now(); if (now - (last[n] || 0) < gap) return; last[n] = now;
    const b = await load('audio/sfx/' + n + '.mp3'); if (!b || performance.now() - now > 400) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = r * (.95 + Math.random() * .1); g.gain.value = v; s.connect(g);
    if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-.8, Math.min(.8, pan)); g.connect(p).connect(sg); } else g.connect(sg); s.start();
  }
  const set = (k, v) => { on[k] = v; if (ac) (k === 'music' ? mg : sg).gain.setTargetAtTime(v ? (k === 'music' ? .55 : .8) : 0, ac.currentTime, .1); };
  const warm = list => ac && list.forEach(n => load('audio/sfx/' + n + '.mp3'));
  document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
  return { start, music, stop, intensity, sfx, set, on, warm, get bus() { return ac && [ac, sg]; } };
})();
