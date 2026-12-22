// Small movements inside the event pictures. Positions are fractions of the picture. Nothing moves in the pictures of the gravest events, apart from candle light.
const still = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
export const SCENE_FX = {
  candles: [['glow', { at: [[0.454,0.811],[0.498,0.771],[0.542,0.748],[0.653,0.684],[0.709,0.646],[0.729,0.647],[0.759,0.593],[0.819,0.572],[0.885,0.53],[0.943,0.467],[0.964,0.461]], r: .035, speed: .5, deep: .25 }]],
  fog: [['fog']], olympic: [['snow']], railway: [['birds']], prison: [['birds']], kosovo: [['birds']], farm: [['birds']], border: [['birds']], ship: [['smoke', { at: [[.56, .21]], size: .8 }], ['birds']],
  works: [['smoke', { at: [[.56, .13], [.68, .19]], col: '245,245,245' }]],
  club: [['beams', { at: [[.2, .16], [.34, .1], [.48, .04]], cols: ['255,90,120', '120,180,255', '255,210,90'], len: .75 }]],
  peace: [['glow', { at: [[.075, .2], [.135, .17], [.2, .13], [.255, .08], [.32, .03]], col: '255,240,210', r: .05, speed: .3 }]],
  polje: [['glow', { at: [[.798, .08], [.3, .455]], col: '255,226,160', r: .08, speed: .2, deep: .1 }]],
  night: [['glow', { at: [[.525, .69], [.75, .41]], col: '90,150,255', r: .10, speed: .8, deep: .8 }]],
  tv: [['glow', { at: [[.33, .34]], col: '170,205,255', r: .16, speed: 1.1, deep: .3 }]],
  hospital: [['glow', { at: [[.62, .57]], col: '255,214,140', r: .10, speed: .12, deep: .1 }]],
  mine: [['dust', { col: '255,214,150' }]], court: [['dust']], office: [['dust']], assembly: [['dust']], congress: [['dust']], eight: [['dust']], summit: [['dust']], studio: [['dust']], ballot: [['dust']], yugo: [['dust']],
};
export const moves = (n, solemn) => !!SCENE_FX[n] && (!solemn || n === 'candles');
const R = (a, b) => a + Math.random() * (b - a); let raf = 0, busy = null;
const MAKE = {
  smoke: ({ at, col = '235,230,222', n = 14, size = 1, drift = .05 }) => { const P = at.flatMap(p => Array.from({ length: n }, (_, i) => ({ p, o: i / n, d: R(-.4, .4) }))); return (c, w, h, t) => { for (const q of P) { const a = (t / 6 + q.o) % 1; c.fillStyle = `rgba(${col},${.34 * (1 - a) * Math.min(1, a * 6)})`; c.beginPath(); c.arc((q.p[0] + a * drift + Math.sin(a * 7 + q.d * 9) * .006) * w, (q.p[1] - a * .24 * size) * h, (.008 + a * .035 * size) * w, 0, 7); c.fill(); } }; },
  snow: ({ n = 90 }) => { const P = Array.from({ length: n }, () => [Math.random(), Math.random(), R(.4, 1)]); return (c, w, h, t) => { c.fillStyle = 'rgba(255,255,255,.85)'; for (const q of P) { const y = (q[1] + t * .06 * q[2]) % 1, x = (q[0] + Math.sin(t * .5 + q[1] * 20) * .012 + 1) % 1; c.beginPath(); c.arc(x * w, y * h, q[2] * w * .0026, 0, 7); c.fill(); } }; },
  dust: ({ n = 26, col = '255,236,190' }) => { const P = Array.from({ length: n }, () => [R(.12, .88), R(.12, .8), R(.4, 1), R(0, 9)]); return (c, w, h, t) => { for (const q of P) { c.fillStyle = `rgba(${col},${(.12 + .26 * Math.max(0, Math.sin(t * .6 + q[3] * 3))) * q[2]})`; c.beginPath(); c.arc((q[0] + Math.sin(t * .11 + q[3]) * .02) * w, (q[1] + Math.cos(t * .09 + q[3]) * .025) * h, q[2] * w * .0022, 0, 7); c.fill(); } }; },
  glow: ({ at, col = '255,196,96', r = .05, speed = 1, deep = .35 }) => { const P = at.map(p => [...p, R(0, 9)]); return (c, w, h, t) => { c.globalCompositeOperation = 'lighter'; for (const q of P) { const k = 1 - deep + deep * Math.sin(t * 5 * speed + q[2]) * Math.sin(t * 2.3 * speed + q[2] * 2), x = q[0] * w, y = q[1] * h, g = c.createRadialGradient(x, y, 0, x, y, r * w); g.addColorStop(0, `rgba(${col},${.42 * k})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - r * w, y - r * w, 2 * r * w, 2 * r * w); } c.globalCompositeOperation = 'source-over'; }; },
  beams: ({ at, cols, len = .5 }) => (c, w, h, t) => { c.globalCompositeOperation = 'lighter'; at.forEach((p, i) => { const a = Math.PI / 2 + Math.sin(t * .7 + i * 1.7) * .45, x = p[0] * w, y = p[1] * h, L = len * h, g = c.createLinearGradient(x, y, x + Math.cos(a) * L, y + Math.sin(a) * L); g.addColorStop(0, `rgba(${cols[i % cols.length]},.30)`); g.addColorStop(1, `rgba(${cols[i % cols.length]},0)`); c.fillStyle = g; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a - .13) * L, y + Math.sin(a - .13) * L); c.lineTo(x + Math.cos(a + .13) * L, y + Math.sin(a + .13) * L); c.fill(); }); c.globalCompositeOperation = 'source-over'; },
  fog: () => { const P = Array.from({ length: 7 }, (_, i) => [i / 7, R(.35, .8), R(.2, .34)]); return (c, w, h, t) => { for (const q of P) { const x = ((q[0] + t * .008) % 1.3 - .15) * w, y = q[1] * h, r = q[2] * w, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(225,230,232,.20)'); g.addColorStop(1, 'rgba(225,230,232,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); } }; },
  birds: () => { const P = Array.from({ length: 5 }, (_, i) => [i * .035 + R(0, .02), R(0, .05), R(0, 6)]); return (c, w, h, t) => { c.strokeStyle = 'rgba(30,26,24,.6)'; c.lineWidth = w * .0022; c.lineCap = 'round'; for (const q of P) { const x = ((t * .035 + q[0]) % 1.5 - .2) * w, y = (.12 + q[1] + Math.sin(t * .5 + q[2]) * .012) * h, f = Math.sin(t * 8 + q[2]) * .006 * w, s = .009 * w; c.beginPath(); c.moveTo(x - s, y - f); c.quadraticCurveTo(x - s * .3, y - s * .3, x, y); c.quadraticCurveTo(x + s * .3, y - s * .3, x + s, y - f); c.stroke(); } }; },
};
export function animate(root) {
  cancelAnimationFrame(raf); busy = null; const cv = root?.querySelector('canvas[data-fx]'), list = cv && SCENE_FX[cv.dataset.fx]; if (!list) return;
  const c = cv.getContext('2d'), F = list.map(([k, o]) => MAKE[k](o || {})), t0 = performance.now(); let last = 0; busy = cv;
  const draw = t => { c.clearRect(0, 0, cv.width, cv.height); for (const f of F) f(c, cv.width, cv.height, t); };
  if (still) return draw(3); const step = ms => { if (busy !== cv || !cv.isConnected) return; raf = requestAnimationFrame(step); if (document.hidden || ms - last < 32) return; last = ms; draw((ms - t0) / 1000 + 3); }; raf = requestAnimationFrame(step);
}
