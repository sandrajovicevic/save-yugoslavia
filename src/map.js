// Isometric map: one pre-rendered terrain picture, an ownership mask, and y-sorted sprites.
import { UNITS, when, away } from './engine.js'; import { UNIT, LANDMARKS } from './content/world.js'; import { S } from './strings.js';
const ID = ['', 'si', 'hr', 'ba', 'rs', 'me', 'mk', 'ks', 'vo'], BOX = [50, 270, 2820, 1030];
const img = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(src)); i.src = src; });
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
export class GameMap {
  constructor(cv, on) { this.cv = cv; this.c = cv.getContext('2d'); this.on = on; this.cam = { x: 1440, y: 650, z: .5 }; this.sel = null; this.mode = 'map'; this.state = null; this.t = 0; this.smoke = []; this.inset = { t: 0, r: 0, b: 0, l: 0 }; this.moved = false; this.fx = []; }
  async load() {
    const m = await (await fetch('data/map.json')).json(); this.m = m; const names = Object.keys(m.sprites);
    const [bg, mask, ...sp] = await Promise.all([img('assets/map/map.webp'), img('assets/map/mask.png'), ...names.map(n => img(`assets/sprites/${n}.png`))]);
    this.pics = { summer: bg }; this.season = 'summer'; this.life(bg); setTimeout(() => ['winter', 'autumn'].forEach(k => img(`assets/map/map_${k}.webp`).then(i => { this.pics[k] = i; }).catch(() => {})), 400);
    this.sp = Object.fromEntries(names.map((n, i) => [n, sp[i]]));
    const c = document.createElement('canvas'); this.mw = c.width = mask.width; this.mh = c.height = mask.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(mask, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data; this.ids = new Uint8Array(c.width * c.height); for (let i = 0; i < this.ids.length; i++) this.ids[i] = Math.min(8, Math.round(d[i * 4] / 28));
    const sum = {}; for (let i = 0; i < this.ids.length; i++) { const k = this.ids[i]; if (k) { const s = sum[k] ||= [0, 0, 0]; s[0] += i % this.mw; s[1] += (i / this.mw) | 0; s[2]++; } }
    this.center = {}; for (const k in sum) this.center[ID[k]] = [sum[k][0] / sum[k][2] * 2, sum[k][1] / sum[k][2] * 2];
    this.ov = document.createElement('canvas'); this.ov.width = this.mw; this.ov.height = this.mh;
    const lens = p => { let L = 0; const a = [0]; for (let i = 1; i < p.length; i++) a.push(L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return a; };
    this.path = Object.fromEntries(Object.entries(m.paths).map(([k, p]) => [k, { p, a: lens(p) }]));
    this.bind(); this.resize(); addEventListener('resize', () => this.resize()); this.paint(); requestAnimationFrame(t => this.frame(t));
  }
  life(bg) {                                          // where the sea is (for glints), and soft clouds
    const w = 480, h = 270, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(bg, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data, S = [], blue = (i, j) => { const k = (j * w + i) * 4; return d[k + 2] > d[k] + 55; };
    for (let j = 2; j < h - 2; j++) for (let i = 4; i < w - 4; i++) if (blue(i, j) && blue(i - 4, j) && blue(i + 4, j) && blue(i, j - 2) && blue(i, j + 2)) S.push([i * 6, j * 6]);
    let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647; this.sea = Array.from({ length: S.length ? 260 : 0 }, () => { const p = S[Math.floor(rnd() * S.length)]; return [p[0] + rnd() * 6, p[1] + rnd() * 6, rnd() * 9, 5 + rnd() * 9]; });
    const k = this.cloud = document.createElement('canvas'); k.width = 420; k.height = 220; const y = k.getContext('2d'); for (let i = 0; i < 16; i++) { const a = 80 + rnd() * 260, b = 75 + rnd() * 70, q = 34 + rnd() * 40, g = y.createRadialGradient(a, b, 0, a, b, q); g.addColorStop(0, 'rgba(24,26,40,.55)'); g.addColorStop(1, 'rgba(24,26,40,0)'); y.fillStyle = g; y.fillRect(0, 0, 420, 220); }
    this.flakes = Array.from({ length: 130 }, () => [rnd(), rnd(), .4 + rnd() * .6]);
  }
  ground(c, q) {                                      // the season's picture, with a slow change-over
    const k = { 0: 'winter', 3: 'autumn' }[q] || 'summer', want = this.pics[k] ? k : this.season; if (want !== this.season) { this.old = this.season; this.season = want; this.turned = this.t; }
    const a = this.old ? Math.min(1, (this.t - this.turned) / (still ? .01 : 1.8)) : 1; if (a < 1) c.drawImage(this.pics[this.old], 0, 0, this.m.w, this.m.h); else this.old = null; c.globalAlpha = a; c.drawImage(this.pics[this.season], 0, 0, this.m.w, this.m.h); c.globalAlpha = 1;
    if (this.season === 'summer' && q === 1) { c.fillStyle = 'rgba(190,235,150,.07)'; c.fillRect(0, 0, this.m.w, this.m.h); }
    c.lineCap = 'round'; c.strokeStyle = '#e9f8ff'; c.lineWidth = 1.6; for (const p of this.sea) { const s = Math.sin((still ? 2 : this.t) * .9 + p[2]); if (s > .1) { c.globalAlpha = (s - .1) * .42; c.beginPath(); c.moveTo(p[0] - p[3], p[1]); c.quadraticCurveTo(p[0], p[1] - 2.4, p[0] + p[3], p[1]); c.stroke(); } } c.globalAlpha = 1;
  }
  sky(c) {                                            // cloud shadows, gulls over the Adriatic, smoke where there is war
    const T = still ? 40 : this.t; c.globalAlpha = .17; for (let i = 0; i < 6; i++) { const w = 620 + i % 3 * 190, x = (T * (7 + i % 3 * 2) + i * 610) % (this.m.w + 1100) - 900; c.drawImage(this.cloud, x, 90 + (i * 397) % 1150, w, w * .5); } c.globalAlpha = 1;
    c.strokeStyle = 'rgba(250,250,246,.95)'; c.lineWidth = 2.2; for (let i = 0; i < 7; i++) { const x = 900 + Math.sin(T * .09 + i * .5) * 420 + i * 26, y = 1065 + Math.cos(T * .13 + i * .5) * 60 + (i % 3) * 17, f = Math.sin(T * 7 + i * 1.3) * 4; c.beginPath(); c.moveTo(x - 9, y - 3 - f); c.quadraticCurveTo(x - 3, y - 3, x, y); c.quadraticCurveTo(x + 3, y - 3, x + 9, y - 3 - f); c.stroke(); }
    for (const u in this.state.war || {}) for (const [n, at] of [UNIT[u].at, ...UNIT[u].sites].slice(0, 4).entries()) { const p = this.m.places[at]; if (!p) continue; for (let i = 0; i < 9; i++) { const a = (T / 11 + i / 9 + n * .21) % 1; c.fillStyle = `rgba(48,42,42,${.30 * (1 - a) * Math.min(1, a * 5) * Math.min(1, .35 + this.state.war[u] / 8)})`; c.beginPath(); c.arc(p[0] + 34 + a * 74 + Math.sin(a * 8 + n) * 7, p[1] - 14 - a * 150, 6 + a * 30, 0, 7); c.fill(); } }
  }
  resize() { if (!this.m) return; const r = this.cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); this.W = r.width; this.H = r.height; this.dpr = d; this.cv.width = r.width * d; this.cv.height = r.height * d; if (!this.moved) this.home(); else this.clampCam(); }
  home() { if (!this.m) return; const i = this.inset, w = Math.max(200, this.W - i.l - i.r), h = Math.max(160, this.H - i.t - i.b), bw = BOX[2] - BOX[0], bh = BOX[3] - BOX[1]; let z = Math.min(w / bw, h / bh); if (this.W < 700) z = Math.max(z, h / bh * .62); z = Math.max(z, this.minZ()); this.cam.z = z; this.cam.x = (BOX[0] + BOX[2]) / 2 - ((i.l - i.r) / 2) / z; this.cam.y = (BOX[1] + BOX[3]) / 2 - ((i.t - i.b) / 2) / z; this.moved = false; this.clampCam(); }
  minZ() { const i = this.inset; return Math.max((this.W - i.l - i.r) / this.m.w, (this.H - i.t - i.b) / this.m.h); }
  clampCam() { const c = this.cam; c.z = Math.max(this.minZ(), Math.min(2, c.z)); const hw = this.W / 2 / c.z, hh = this.H / 2 / c.z, i = this.inset;   // the panels may cover empty space beyond the picture
    c.x = Math.max(hw - i.l / c.z, Math.min(this.m.w - hw + i.r / c.z, c.x)); c.y = Math.max(hh - i.t / c.z, Math.min(this.m.h - hh + i.b / c.z, c.y)); }
  toMap(x, y) { return [(x - this.W / 2) / this.cam.z + this.cam.x, (y - this.H / 2) / this.cam.z + this.cam.y]; }
  unitAt(x, y) { const [a, b] = this.toMap(x, y), i = (a / 2) | 0, j = (b / 2) | 0; return i < 0 || j < 0 || i >= this.mw || j >= this.mh ? null : ID[this.ids[j * this.mw + i]] || null; }
  bind() {
    const cv = this.cv, P = new Map(); let start = null, dist = 0;
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.offsetX, e.offsetY]); start = [e.offsetX, e.offsetY, false]; });
    cv.addEventListener('pointermove', e => {
      const p = P.get(e.pointerId); if (!p) { this.hover(e.offsetX, e.offsetY); return; }
      if (P.size === 2) { const q = [...P.entries()].find(([k]) => k !== e.pointerId)[1], d0 = Math.hypot(p[0] - q[0], p[1] - q[1]), d1 = Math.hypot(e.offsetX - q[0], e.offsetY - q[1]); this.zoom(d1 / (d0 || 1), (e.offsetX + q[0]) / 2, (e.offsetY + q[1]) / 2); start[2] = true; }
      else { if (Math.hypot(e.offsetX - start[0], e.offsetY - start[1]) > 6) start[2] = true; if (start[2]) { this.cam.x -= (e.offsetX - p[0]) / this.cam.z; this.cam.y -= (e.offsetY - p[1]) / this.cam.z; this.moved = true; this.clampCam(); } }
      P.set(e.pointerId, [e.offsetX, e.offsetY]);
    });
    const up = e => { if (P.has(e.pointerId) && P.size === 1 && start && !start[2] && e.type === 'pointerup') this.on.select(this.unitAt(e.offsetX, e.offsetY)); P.delete(e.pointerId); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { e.preventDefault(); this.zoom(Math.exp(-e.deltaY * .0014), e.offsetX, e.offsetY); }, { passive: false }); cv.addEventListener('pointerleave', () => this.on.hover(null));
  }
  zoom(f, x = this.W / 2, y = this.H / 2) { const a = this.toMap(x, y); this.cam.z *= f; this.moved = true; this.clampCam(); const b = this.toMap(x, y); this.cam.x += a[0] - b[0]; this.cam.y += a[1] - b[1]; this.clampCam(); }
  hover(x, y) { const [a, b] = this.toMap(x, y); let h = null; for (const o of this.drawn || []) if (o.name && a > o.x && a < o.x + o.w && b > o.y && b < o.y + o.h) h = o.name; const u = this.unitAt(x, y); this.cv.style.cursor = u ? 'pointer' : 'grab'; this.on.hover(h ? { name: h, x, y } : null); }
  set(state, sel, mode) { this.state = state; this.sel = sel; if (mode) this.mode = mode; this.paint(); }
  paint() {                                           // territory tint, borders, selection
    if (!this.ids || !this.state) return; const x = this.ov.getContext('2d'), im = x.createImageData(this.mw, this.mh), D = im.data, W = this.mw, I = this.ids, col = [null];
    for (let k = 1; k < 9; k++) { const u = this.state.units[ID[k]]; let c = [0, 0, 0, 0]; if (this.mode !== 'map') { const v = u[this.mode] / 100, g = this.mode === 'tension' ? 1 - v : v; c = this.mode === 'dev' ? [250 - 215 * v, 225 - 130 * v, 150 + 20 * v, 165] : g < .5 ? [196, 40 + g * 280, 30, 160] : [196 - (g - .5) * 300, 180 - (g - .5) * 60, 30 + (g - .5) * 50, 160]; } col.push(c); }
    const s = ID.indexOf(this.sel), out = ID.map(k => this.state.units[k]?.out !== undefined), war = ID.map(k => this.state.war?.[k] > 0);
    for (let i = W + 1; i < I.length - W - 1; i++) { const k = I[i]; if (!k) { if (s > 0 && (I[i + 1] === s || I[i - 1] === s || I[i + W] === s || I[i - W] === s)) { D.set([255, 226, 92, 255], i * 4); } continue; }
      const edge = I[i + 1] !== k || I[i - 1] !== k || I[i + W] !== k || I[i - W] !== k; let c = col[k];
      if (war[k] && this.mode === 'map') c = ((i % W) + (i / W | 0)) % 12 < 4 ? [92, 22, 16, 150] : [70, 34, 26, 70];      // hatched: war
      if (edge) c = k === s ? [255, 226, 92, 255] : out[k] || [I[i + 1], I[i - 1], I[i + W], I[i - W]].some(n => out[n]) ? [58, 26, 14, 235] : [255, 244, 214, 185]; else if (k === s && this.mode === 'map') c = [255, 226, 92, 46]; if (c[3]) { D[i * 4] = c[0]; D[i * 4 + 1] = c[1]; D[i * 4 + 2] = c[2]; D[i * 4 + 3] = c[3]; } }
    x.putImageData(im, 0, 0);
  }
  along(name, t) { const { p, a } = this.path[name], L = a[a.length - 1], pp = ((t % 2) + 2) % 2, back = pp > 1, d = (back ? 2 - pp : pp) * L; let i = 1; while (i < a.length - 1 && a[i] < d) i++; const f = (d - a[i - 1]) / (a[i] - a[i - 1] || 1), A = p[i - 1], B = p[i]; let dx = B[0] - A[0], dy = B[1] - A[1]; if (back) { dx = -dx; dy = -dy; } return [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, dx, dy]; }
  dir(dx, dy) { const u = -dy / .577, wx = dx + u, wy = u - dx, h = Math.atan2(wy, wx) * 180 / Math.PI; return ((Math.round((h - 180) / 45) % 8) + 8) % 8; }
  items() {
    const s = this.state, T = still ? 40 : this.t, L = [], P = this.m.places, seen = {};
    const add = (spr, x, y, name, sc = 1, base) => { const m = this.m.sprites[spr]; if (m) L.push({ spr, x: x - m[2] * sc, y: y - m[3] * sc, w: m[0] * sc, h: m[1] * sc, name, key: base ?? y - m[3] * sc + m[1] * sc }); };
    for (const l of LANDMARKS) if (s.turn >= (l.from ?? -1) && s.turn < (l.to ?? 99) && (!l.flag || s.flags[l.flag] !== undefined) && (!l.not || s.flags[l.not] === undefined)) { const p = P[l.at], dy = this.lift(l.spr); add(l.spr, p[0] + (l.spr === 'kiosk' ? 70 : 0), p[1] - dy, l.name); }
    for (const e of s.map) if (e.until > s.turn) { const at = UNITS.includes(e.at) ? UNIT[e.at].at : e.at, p = P[at] || P.belgrade, n = seen[at] = (seen[at] || 0) + 1, ox = [58, -66, 20, -30][(n - 1) % 4], oy = [34, 26, 64, -20][(n - 1) % 4]; add(e.spr, p[0] + ox, p[1] + oy - this.lift(e.spr), null, .82); if (e.spr === 'factory') this.puff(p[0] + ox - 28, p[1] + oy - 108); }
    const mv = (path, sp, t, kind, sc) => { const [x, y, dx, dy] = this.along(path, t); add(kind + '_' + this.dir(dx, dy), x, y, null, sc); };
    const fight = Object.keys(s.war || {}).length > 0;                       // no through trains while there is a war
    if (!fight) mv(s.flags.bar !== undefined ? 'bar' : 'train', 0, T / 62, 'train', .62); for (let i = 0; i < 4; i++) mv(i % 2 ? 'road' : 'road2', 0, T / 75 + i * .47, s.ch >= 2 && i > 1 ? 'yugo' : 'fica', .72);
    if (s.turn < 58) { const [x, y, dx] = this.along('ship', T / 95 + .35); add(dx < 0 ? 'galeb_0' : 'galeb_1', x, y, ['School ship Galeb', 'Školski brod Galeb'], .8); }
    const w = when(s.turn); if (w.q === 2 && w.year <= 1987) { const [x, y] = this.along('train', T / 48); add('relay', x, y - 12, ['Relay of Youth', 'Štafeta mladosti'], .7); }
    return L.sort((a, b) => a.key - b.key);
  }
  lift(k) { return { avala: 62, genex: 66, ljubljana: 32, sutjeska: 18, makedonium: 22, miners: 26, petrovaradin: 18, podgaric: 12, crane: 28, factory: 18, blokovi: 26, bank: 18, silos: 14, kiosk: 6, stage: 10, dubrovnik: 2, svetistefan: 0, starimost: 8, holiday: 16, queue: 8, truck: 8 }[k] ?? 4; }
  puff(x, y) { if (still || this.t - (this.lastPuff?.[x] || 0) < .5) return; (this.lastPuff ||= {})[x] = this.t; this.smoke.push([x, y, this.t]); }
  float(unit, text, good, row = 0) { if (!this.m) return; const c = this.m.places[UNIT[unit].at]; this.fx.push({ x: c[0], y: c[1] - 40 + row * 24 / this.cam.z, text, good, t: this.t }); }
  frame(ms) {
    requestAnimationFrame(t => this.frame(t)); if (document.hidden || !this.state || this.paused) return; if (ms - (this.last || 0) < 30) return; this.last = ms; this.t = ms / 1000;
    const c = this.c, z = this.cam.z * this.dpr, q = when(this.state.turn).q - 1; c.setTransform(z, 0, 0, z, this.cv.width / 2 - this.cam.x * z, this.cv.height / 2 - this.cam.y * z); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'medium';
    c.fillStyle = '#3b1d0e'; c.fillRect(-4000, -4000, 12000, 12000); this.ground(c, q);
    c.drawImage(this.ov, 0, 0, this.m.w, this.m.h); this.drawn = this.items(); for (const o of this.drawn) c.drawImage(this.sp[o.spr], o.x, o.y, o.w, o.h);
    this.smoke = this.smoke.filter(p => this.t - p[2] < 4); for (const p of this.smoke) { const a = (this.t - p[2]) / 4; c.fillStyle = `rgba(235,230,222,${.5 * (1 - a)})`; c.beginPath(); c.arc(p[0] + a * 30, p[1] - a * 46, 4 + a * 13, 0, 7); c.fill(); }
    this.sky(c);
    if (!still) { const k = (this.t / 46) % 1.6; if (k < 1) { const p = this.path.plane.p, x = p[0][0] + (p[1][0] - p[0][0]) * k, y = p[0][1] + (p[1][1] - p[0][1]) * k - 210; c.globalAlpha = .22; c.fillStyle = '#000'; c.beginPath(); c.ellipse(x + 40, y + 190, 40, 8, .1, 0, 7); c.fill(); c.globalAlpha = 1; const m = this.m.sprites.jat; c.drawImage(this.sp.jat, x - m[2], y - m[3]); } }
    const mood = Object.keys(this.state.war || {}).length ? .20 : this.state.ch === 3 && this.state.latent.fear > 6 ? .08 : 0; if (mood) { c.fillStyle = `rgba(44,40,58,${mood})`; c.fillRect(-4000, -4000, 12000, 12000); }
    const u = 1 / this.cam.z, fs = (this.W < 700 ? 13 : 15) * u; c.textAlign = 'center'; c.lineJoin = 'round'; c.font = `${fs}px "Paytone One", sans-serif`;
    for (const k of UNITS) { const p = this.center[k], n = UNIT[k].name[this.lang || 0], o = { hr: [-330, -60], ba: [0, 52], ks: [-6, 58], me: [-24, -52], si: [-30, 112], vo: [30, -46], rs: [40, 74], mk: [30, 128] }[k] || [0, 0], sub = this.mode === 'map' ? null : Math.round(this.state.units[k][this.mode]); c.lineWidth = 4 * u; c.strokeStyle = 'rgba(38,18,10,.82)'; c.fillStyle = k === this.sel ? '#ffe25c' : '#fff6de'; const lines = k === 'ba' && this.W < 700 ? [n.split(/ and | i /)[0]] : [n]; if (sub !== null) lines.push(String(sub)); lines.forEach((l, i) => { c.strokeText(l, p[0] + o[0], p[1] + o[1] + i * fs * 1.1); c.fillText(l, p[0] + o[0], p[1] + o[1] + i * fs * 1.1); });
      if (away(this.state, k) > 0) { const t = S.awayshort[this.lang || 0], f = c.font, y = p[1] + o[1] + lines.length * fs * 1.12; c.font = `600 ${fs * .95}px "Fira Sans Condensed", sans-serif`; const w = c.measureText(t).width + 12 * u; c.fillStyle = '#a3211b'; c.beginPath(); c.roundRect(p[0] + o[0] - w / 2, y - fs * .84, w, fs * 1.16, 3 * u); c.fill(); c.fillStyle = '#fff6de'; c.fillText(t, p[0] + o[0], y); c.font = f; } }
    if (this.season === 'winter' && !still) { c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.fillStyle = 'rgba(255,255,255,.8)'; for (const f of this.flakes) { const y = (f[1] + this.t * .045 * f[2]) % 1, x = (f[0] + Math.sin(this.t * .4 + f[1] * 20) * .01 + 1) % 1; c.beginPath(); c.arc(x * this.W, y * this.H, f[2] * 1.9, 0, 7); c.fill(); } c.setTransform(z, 0, 0, z, this.cv.width / 2 - this.cam.x * z, this.cv.height / 2 - this.cam.y * z); }
    this.fx = this.fx.filter(f => this.t - f.t < 2.2); c.font = `${fs * 1.15}px "Paytone One", sans-serif`; for (const f of this.fx) { const a = (this.t - f.t) / 2.2; c.globalAlpha = 1 - a * a; c.lineWidth = 4 * u; c.strokeStyle = 'rgba(38,18,10,.9)'; c.fillStyle = f.good ? '#c8f07a' : '#ff9a7a'; const y = f.y - (still ? 0 : a * 50 * u); c.strokeText(f.text, f.x, y); c.fillText(f.text, f.x, y); } c.globalAlpha = 1;
  }
}
