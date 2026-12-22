// Isometric map: one pre-rendered terrain picture, an ownership mask, and y-sorted sprites.
import { UNITS, when } from './engine.js'; import { UNIT, LANDMARKS } from './content/world.js';
const ID = ['', 'si', 'hr', 'ba', 'rs', 'me', 'mk', 'ks', 'vo'], BOX = [50, 270, 2820, 1030];
const img = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(src)); i.src = src; });
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
export class GameMap {
  constructor(cv, on) { this.cv = cv; this.c = cv.getContext('2d'); this.on = on; this.cam = { x: 1440, y: 650, z: .5 }; this.sel = null; this.mode = 'map'; this.state = null; this.t = 0; this.smoke = []; this.inset = { t: 0, r: 0, b: 0, l: 0 }; this.moved = false; this.fx = []; }
  async load() {
    const m = await (await fetch('data/map.json')).json(); this.m = m; const names = Object.keys(m.sprites);
    const [bg, mask, ...sp] = await Promise.all([img('assets/map/map.webp'), img('assets/map/mask.png'), ...names.map(n => img(`assets/sprites/${n}.png`))]);
    this.bg = bg; this.sp = Object.fromEntries(names.map((n, i) => [n, sp[i]]));
    const c = document.createElement('canvas'); this.mw = c.width = mask.width; this.mh = c.height = mask.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(mask, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data; this.ids = new Uint8Array(c.width * c.height); for (let i = 0; i < this.ids.length; i++) this.ids[i] = Math.min(8, Math.round(d[i * 4] / 28));
    const sum = {}; for (let i = 0; i < this.ids.length; i++) { const k = this.ids[i]; if (k) { const s = sum[k] ||= [0, 0, 0]; s[0] += i % this.mw; s[1] += (i / this.mw) | 0; s[2]++; } }
    this.center = {}; for (const k in sum) this.center[ID[k]] = [sum[k][0] / sum[k][2] * 2, sum[k][1] / sum[k][2] * 2];
    this.ov = document.createElement('canvas'); this.ov.width = this.mw; this.ov.height = this.mh;
    const lens = p => { let L = 0; const a = [0]; for (let i = 1; i < p.length; i++) a.push(L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return a; };
    this.path = Object.fromEntries(Object.entries(m.paths).map(([k, p]) => [k, { p, a: lens(p) }]));
    this.bind(); this.resize(); addEventListener('resize', () => this.resize()); this.paint(); requestAnimationFrame(t => this.frame(t));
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
  float(unit, text, good, row = 0) { const c = this.m.places[UNIT[unit].at]; this.fx.push({ x: c[0], y: c[1] - 40 + row * 24 / this.cam.z, text, good, t: this.t }); }
  frame(ms) {
    requestAnimationFrame(t => this.frame(t)); if (document.hidden || !this.state || this.paused) return; if (ms - (this.last || 0) < 30) return; this.last = ms; this.t = ms / 1000;
    const c = this.c, z = this.cam.z * this.dpr, q = when(this.state.turn).q - 1; c.setTransform(z, 0, 0, z, this.cv.width / 2 - this.cam.x * z, this.cv.height / 2 - this.cam.y * z); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'medium';
    c.fillStyle = '#3b1d0e'; c.fillRect(-4000, -4000, 12000, 12000); c.drawImage(this.bg, 0, 0); const tint = ['rgba(226,236,255,.20)', null, 'rgba(255,205,90,.07)', 'rgba(170,80,20,.13)'][q]; if (tint) { c.fillStyle = tint; c.fillRect(0, 0, this.m.w, this.m.h); }
    c.drawImage(this.ov, 0, 0, this.m.w, this.m.h); this.drawn = this.items(); for (const o of this.drawn) c.drawImage(this.sp[o.spr], o.x, o.y, o.w, o.h);
    this.smoke = this.smoke.filter(p => this.t - p[2] < 4); for (const p of this.smoke) { const a = (this.t - p[2]) / 4; c.fillStyle = `rgba(235,230,222,${.5 * (1 - a)})`; c.beginPath(); c.arc(p[0] + a * 30, p[1] - a * 46, 4 + a * 13, 0, 7); c.fill(); }
    if (!still) { const k = (this.t / 46) % 1.6; if (k < 1) { const p = this.path.plane.p, x = p[0][0] + (p[1][0] - p[0][0]) * k, y = p[0][1] + (p[1][1] - p[0][1]) * k - 210; c.globalAlpha = .22; c.fillStyle = '#000'; c.beginPath(); c.ellipse(x + 40, y + 190, 40, 8, .1, 0, 7); c.fill(); c.globalAlpha = 1; const m = this.m.sprites.jat; c.drawImage(this.sp.jat, x - m[2], y - m[3]); } }
    const u = 1 / this.cam.z, fs = (this.W < 700 ? 13 : 15) * u; c.textAlign = 'center'; c.lineJoin = 'round'; c.font = `${fs}px "Paytone One", sans-serif`;
    for (const k of UNITS) { const p = this.center[k], n = UNIT[k].name[this.lang || 0], o = { hr: [-330, -60], ba: [0, 40], ks: [-6, 58], me: [-24, -52], si: [-30, 70], vo: [30, -46], rs: [40, 74], mk: [30, 60] }[k] || [0, 0], sub = this.mode === 'map' ? null : Math.round(this.state.units[k][this.mode]); c.lineWidth = 4 * u; c.strokeStyle = 'rgba(38,18,10,.82)'; c.fillStyle = k === this.sel ? '#ffe25c' : '#fff6de'; const lines = k === 'ba' && this.W < 700 ? [n.split(/ and | i /)[0]] : [n]; if (sub !== null) lines.push(String(sub)); lines.forEach((l, i) => { c.strokeText(l, p[0] + o[0], p[1] + o[1] + i * fs * 1.1); c.fillText(l, p[0] + o[0], p[1] + o[1] + i * fs * 1.1); }); }
    this.fx = this.fx.filter(f => this.t - f.t < 2.2); c.font = `${fs * 1.15}px "Paytone One", sans-serif`; for (const f of this.fx) { const a = (this.t - f.t) / 2.2; c.globalAlpha = 1 - a * a; c.lineWidth = 4 * u; c.strokeStyle = 'rgba(38,18,10,.9)'; c.fillStyle = f.good ? '#c8f07a' : '#ff9a7a'; const y = f.y - (still ? 0 : a * 50 * u); c.strokeText(f.text, f.x, y); c.fillText(f.text, f.x, y); } c.globalAlpha = 1;
  }
}
