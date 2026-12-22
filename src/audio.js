// Seamless music (each file has .25 s of wrap-around on both ends) and tiny synthesised interface sounds.
let ctx, bus, filter, cur = null, want = null, loops = null, muted = false; const cache = {};
try { muted = localStorage.getItem('sy-muted') === '1'; } catch {}
export const isMuted = () => muted;
export function unlock() {
  if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ctx = new AC(); filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 16000; bus = ctx.createGain(); bus.gain.value = muted ? 0 : .5; filter.connect(bus); bus.connect(ctx.destination); }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {}); if (want) play(want);
}
export function setMuted(m) { muted = m; try { localStorage.setItem('sy-muted', m ? '1' : '0'); } catch {} if (bus) bus.gain.setTargetAtTime(m ? 0 : .5, ctx.currentTime, .1); if (!m) unlock(); }
export async function play(name) {
  want = name; if (!ctx || cur?.name === name) return;
  if (!name) { if (cur) { const t = ctx.currentTime; cur.g.gain.cancelScheduledValues(t); cur.g.gain.setValueAtTime(cur.g.gain.value, t); cur.g.gain.linearRampToValueAtTime(0, t + 1.6); cur.src.stop(t + 1.7); cur = null; } return; }   // silence, on purpose
  try {
    loops ||= await (await fetch('assets/music/loops.json')).json();
    cache[name] ||= fetch(`assets/music/${name}.mp3`).then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b)).catch(e => { delete cache[name]; throw e; });
    const buf = await cache[name]; if (want !== name || cur?.name === name) return;
    const src = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime; src.buffer = buf; src.loop = true; src.loopStart = .125; src.loopEnd = .125 + loops[name];
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 1.2); src.connect(g); g.connect(filter); src.start(t, .25);
    if (cur) { cur.g.gain.cancelScheduledValues(t); cur.g.gain.setValueAtTime(cur.g.gain.value, t); cur.g.gain.linearRampToValueAtTime(0, t + 1.2); cur.src.stop(t + 1.3); }
    cur = { name, src, g };
  } catch { /* the game is fully playable without music */ }
}
// the worse things get, the more the tape wears out: 0 = fine, 1 = falling apart
export function wear(x) { if (!ctx) return; filter.frequency.setTargetAtTime(16000 * Math.pow(.11, x), ctx.currentTime, 1.5); if (cur) cur.src.playbackRate.setTargetAtTime(1 - x * .055, ctx.currentTime, 2); }
export function sfx(k) {
  if (!ctx || muted) return; const t = ctx.currentTime, g = ctx.createGain(); g.connect(ctx.destination);
  const tone = (f, d, at = 0, type = 'square', v = .05) => { const o = ctx.createOscillator(), h = ctx.createGain(); o.type = type; o.frequency.value = f; h.gain.setValueAtTime(v, t + at); h.gain.exponentialRampToValueAtTime(.0001, t + at + d); o.connect(h); h.connect(g); o.start(t + at); o.stop(t + at + d); };
  const noise = (d, fc, v) => { const n = ctx.createBufferSource(), b = ctx.createBuffer(1, ctx.sampleRate * d, ctx.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length) ** 3; const f = ctx.createBiquadFilter(), h = ctx.createGain(); f.type = 'lowpass'; f.frequency.value = fc; h.gain.value = v; n.buffer = b; n.connect(f); f.connect(h); h.connect(g); n.start(t); };
  if (k === 'click') tone(660, .05); if (k === 'stamp') { noise(.18, 500, .8); tone(70, .15, 0, 'sine', .4); } if (k === 'paper') noise(.16, 5000, .1); if (k === 'good') { tone(523, .12); tone(784, .2, .09); } if (k === 'bad') { tone(220, .16); tone(165, .3, .12); } if (k === 'turn') { tone(392, .1); tone(523, .1, .08); tone(659, .18, .16); }
}
