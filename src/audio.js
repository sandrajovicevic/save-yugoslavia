// Two channels: music, and the sound of the place you are looking at. Every loop file has .25 s of wrap-around on both ends.
// Interface sounds are short files too. The game is fully playable without any of it.
let ctx, master, filter, room, want = {}, cur = {}, mode = 0; const cache = {}, loops = {}, LEVEL = { music: .62, place: .55 }, GAIN = { sea: .5, rain: .66, train: .8, square: .8, field: .88, wind: .91, city: .93 },      // evens out the recordings: measured loudness brought down to about -21 LUFS
  TURNS = 2, REST = [18, 32], DIR = { music: 'assets/music/', place: 'assets/sound/' };
try { mode = localStorage.getItem('sy-sound') !== null ? +localStorage.getItem('sy-sound') || 0 : localStorage.getItem('sy-muted') === '1' ? 2 : 0; } catch {}
export const level = () => mode;                          // 0 everything, 1 sounds without music, 2 silence
const load = url => cache[url] ||= fetch(url).then(r => { if (!r.ok) throw new Error(url); return r.arrayBuffer(); }).then(b => ctx.decodeAudioData(b)).catch(e => { delete cache[url]; throw e; });
export function unlock() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ctx = new AC();
    master = ctx.createDynamicsCompressor(); master.threshold.value = -10; master.ratio.value = 3; master.connect(ctx.destination);
    filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 18000; filter.connect(master); room = ctx.createGain(); room.connect(master);
    setInterval(turn, 1000);
    document.addEventListener('visibilitychange', () => document.hidden ? ctx.suspend() : ctx.resume());
    for (const k of ['click', 'stamp', 'paper', 'good', 'bad', 'turn']) load(`assets/sound/fx_${k}.mp3`).catch(() => {});
  }
  if (ctx.state === 'suspended' && !document.hidden) ctx.resume().catch(() => {}); for (const ch in want) if (ch !== 'music' || !resting) start(ch, want[ch]);
}
export function cycle() { mode = (mode + 1) % 3; resting = false; try { localStorage.setItem('sy-sound', String(mode)); } catch {} unlock(); for (const ch of ['music', 'place']) start(ch, want[ch]); }
function stop(ch, d) { const c = cur[ch]; if (!c) return; const t = ctx.currentTime; c.g.gain.cancelScheduledValues(t); c.g.gain.setValueAtTime(c.g.gain.value, t); c.g.gain.linearRampToValueAtTime(0, t + d); c.src.stop(t + d + .1); cur[ch] = null; }
// A few tunes take turns. Each is heard twice, then only the place is heard for a while. After an interruption the next one follows.
let list = [], at = {}, until = 0, resting = false;
export const next = (names, last) => names[(names.indexOf(last) + 1) % names.length];
export function play(names) {
  names = [].concat(names ?? []); const key = names.join(), same = key === list.join() && (resting || names.includes(want.music)); list = names; if (same) return; resting = false;
  start('music', names.length ? at[key] = next(names, at[key]) : null);
}
function turn() {
  if (!ctx || ctx.state !== 'running' || mode || !list.length) return;
  if (resting) { if (ctx.currentTime >= until) { resting = false; const key = list.join(); start('music', at[key] = next(list, at[key])); } }
  else if (cur.music && ctx.currentTime >= cur.music.end) { stop('music', 5); resting = true; until = ctx.currentTime + REST[0] + Math.random() * (REST[1] - REST[0]); }
}
async function start(ch, name) {
  want[ch] = name; if (!ctx) return; const on = () => name && want[ch] === name && mode < (ch === 'music' ? 1 : 2);
  if (!on()) return stop(ch, 1.4); if (cur[ch]?.name === name) return;
  try {
    loops[ch] ||= await (await fetch(DIR[ch] + 'loops.json')).json(); const buf = await load(`${DIR[ch]}${name}.mp3`); if (!on() || cur[ch]?.name === name) return;
    const src = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime; src.buffer = buf; src.loop = true; src.loopStart = .125; src.loopEnd = .125 + loops[ch][name];
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(LEVEL[ch] * (ch === 'place' && GAIN[name] || 1), t + 1.6); src.connect(g); g.connect(ch === 'music' ? filter : room); src.start(t, .25); stop(ch, 1.6); cur[ch] = { name, src, g, end: t + loops[ch][name] * TURNS };
  } catch { /* no sound, no problem */ }
}
export const place = name => start('place', name);
// the worse things get, the more the tape wears out: 0 = fine, 1 = falling apart
export function wear(x) { if (!ctx) return; filter.frequency.setTargetAtTime(18000 * Math.pow(.13, x), ctx.currentTime, 1.5); if (cur.music) cur.music.src.playbackRate.setTargetAtTime(1 - x * .05, ctx.currentTime, 2); }
export async function sfx(k, v = 1) {
  if (!ctx || mode === 2) return; try { const b = await load(`assets/sound/fx_${k}.mp3`), n = ctx.createBufferSource(), g = ctx.createGain(); n.buffer = b; n.playbackRate.value = .97 + Math.random() * .06; g.gain.value = v; n.connect(g); g.connect(master); n.start(); } catch {}
}
