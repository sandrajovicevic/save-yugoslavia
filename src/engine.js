// Pure game rules. No DOM, no Date, no Math.random: everything is reproducible from state.seed.
export const UNITS = ['si','hr','ba','rs','me','mk','ks','vo'];
export const FIRST = 1973 * 4 + 2;            // turn 0 = third quarter of 1973
export const LAST_TURN = 27;                  // second quarter of 1980: Tito dies
export const when = t => ({ year: Math.floor((FIRST + t) / 4), q: ((FIRST + t) % 4) + 1 });
export const turnOf = (year, q) => year * 4 + q - 1 - FIRST;
const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));

// Starting values are game-scale judgements, not statistics. Their ORDER follows published regional data;
// debt (billions of US$) is the one real figure: about 4.7 in 1973, about 19 in 1980.
export function newGame(seed = 1974, lang = 'en') {
  const u = (trust, dev, tension) => ({ trust, dev, tension, purge: -99, talks: 0 });
  return { v: 1, seed, rng: seed >>> 0, lang, turn: 0, influence: 7, line: 'borrow', lineTurn: -9,
    vars: { standard: 56, debt: 4.7, unity: 60, jna: 74, legit: 72, east: 48, west: 56 },
    units: { si: u(60, 84, 26), hr: u(46, 66, 46), ba: u(68, 40, 24), rs: u(56, 54, 36), me: u(71, 40, 18), mk: u(66, 38, 24), ks: u(47, 18, 44), vo: u(64, 64, 20) },
    latent: { prep: 0, open: 0, grudge: 0 }, consti: {}, flags: {}, queue: [], done: [], later: [], map: [], log: [], history: [], over: false };
}
export function rand(s) { s.rng = (s.rng + 0x6D2B79F5) >>> 0; let t = s.rng; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
export const avgTrust = s => UNITS.reduce((a, k) => a + s.units[k].trust, 0) / 8;
export const maxTension = s => Math.max(...UNITS.map(k => s.units[k].tension));

export function snapshot(s) { return { vars: { ...s.vars }, latent: { ...s.latent }, units: Object.fromEntries(UNITS.map(k => [k, { trust: s.units[k].trust, dev: s.units[k].dev, tension: s.units[k].tension }])) }; }
export function diff(a, b) {
  const d = []; for (const k in b.vars) { const x = b.vars[k] - a.vars[k]; if (Math.abs(x) >= (k === 'debt' ? .05 : .5)) d.push({ k, x }); }
  for (const k in b.latent) { const x = b.latent[k] - a.latent[k]; if (x) d.push({ k, x }); }
  for (const f of ['trust', 'tension', 'dev']) {
    const xs = UNITS.map(u => [u, b.units[u][f] - a.units[u][f]]).filter(e => Math.abs(e[1]) >= .5);
    if (xs.length === 8 && xs.every(e => Math.abs(e[1] - xs[0][1]) < .6)) d.push({ k: f, x: xs[0][1], u: 'all' }); else for (const [u, x] of xs) d.push({ k: f, x, u });
  }
  return d;
}
// fx: {standard:3, debt:.5, all:{trust:-1}, hr:{trust:4,tension:-2}, prep:1, influence:-1, flag:'x', map:[{spr,at,for}], later:{in:4, id:'x', fx:{}}}
export function apply(s, fx = {}) {
  if (typeof fx === 'function') fx = fx(s);
  for (const k in fx) {
    const x = fx[k];
    if (k === 'debt') s.vars.debt = Math.max(0, s.vars.debt + x);
    else if (k in s.vars) s.vars[k] = clamp(s.vars[k] + soft(s.vars[k], x));
    else if (k in s.latent) s.latent[k] += x;
    else if (k === 'influence') s.influence = clamp(s.influence + x, 0, 10);
    else if (k === 'all') for (const u of UNITS) unit(s, u, x);
    else if (UNITS.includes(k)) unit(s, k, x);
    else if (k === 'flag') for (const f of [].concat(x)) s.flags[f] = s.turn;
    else if (k === 'map') for (const m of x) s.map.push({ spr: m.spr, at: m.at, until: m.for ? s.turn + m.for : 999 });
    else if (k === 'later') for (const l of [].concat(x)) s.later.push({ turn: s.turn + l.in, id: l.id, fx: l.fx });
    else if (k === 'line') s.line = x;
  }
}
// Goodwill is easier to lose than to gain: gains shrink as a value gets high, and calm is harder to deepen than to break.
const soft = (v, x) => x > 0 ? x * clamp((104 - v) / 48, .1, 1) : x;
function unit(s, u, x) { for (const f in x) { const v = s.units[u][f]; s.units[u][f] = clamp(v + (f === 'trust' ? soft(v, x[f]) : f === 'tension' && x[f] < 0 ? x[f] * clamp(v / 40, .15, 1) : x[f])); } }

// ---------- federal bargaining: the constitution you wrote decides who can say no
export function vote(s) {
  const no = UNITS.filter(u => s.units[u].trust < (s.consti.veto === 'full' ? 42 : 45));
  if (s.consti.veto === 'fed') return { pass: true, no };
  if (s.consti.veto === 'qualified') return { pass: no.length <= 2, no };
  return { pass: no.length === 0, no };          // full consensus (and before adoption, custom since the 1971 amendments)
}
// ---------- map actions
export const ACTIONS = {
  invest: { cost: 2, fx: (s, u) => ({ debt: .22, standard: .6, [u]: { trust: 5, dev: 6, tension: -3 }, ...(['si', 'hr', 'vo'].includes(u) ? {} : rich(u)) }) },
  talks: { cost: 1, fx: (s, u) => { const k = Math.max(.5, 4 - s.units[u].talks); return { [u]: { trust: k, tension: -k / 2 } }; } },
  open: { cost: 1, fx: (s, u) => ({ legit: 1, west: 1, unity: -4, open: .5, [u]: { trust: 4, tension: s.units[u].tension > 55 ? 5 : 2 } }) },
  crack: { cost: 1, fx: (s, u) => ({ legit: -2, west: -2, unity: 1, grudge: 1, [u]: { tension: -12, trust: -7 }, map: [{ spr: 'police', at: u, for: 2 }] }) },
  purge: { cost: 3, fx: (s, u) => ({ unity: 6, legit: -2, grudge: 1, prep: -.5, [u]: { trust: -9, tension: -6 } }) },
};
function rich(u) { const o = {}; for (const r of ['si', 'hr']) if (r !== u) o[r] = { trust: -1 }; return o; }
export function canAct(s, id, u) {
  const a = ACTIONS[id]; if (s.over || !s.consti.veto || !s.consti.succession) return 'draft';
  if (s.influence < a.cost) return 'influence';
  if (id === 'talks' && s.units[u].trust < 22) return 'refuse';
  if (id === 'invest' && s.line === 'austerity') return 'austerity';
  if (id === 'purge' && s.turn - s.units[u].purge < 8) return 'recent';
  if (id === 'crack' && s.units[u].tension < 25) return 'calm';
  return null;
}
export function act(s, id, u) {
  if (canAct(s, id, u)) return null; const b = snapshot(s); apply(s, ACTIONS[id].fx(s, u)); s.influence -= ACTIONS[id].cost;
  if (id === 'talks') s.units[u].talks += 1; if (id === 'purge') s.units[u].purge = s.turn;
  return diff(b, snapshot(s));
}
export const FEDERAL = {
  exercise: { cost: 1, every: 4, fx: () => ({ jna: 6, east: -2, all: { tension: -1 }, map: [{ spr: 'army', at: 'ba', for: 1 }] }) },
  moscow: { cost: 1, every: 3, fx: () => ({ east: 6, west: -2 }) },
  washington: { cost: 1, every: 3, fx: () => ({ west: 6, east: -2 }) },
  successors: { cost: 3, every: 6, fx: () => ({ prep: .6, unity: -2 }) },
};
export function canFed(s, id) {
  if (s.over || !s.consti.succession) return 'draft'; const f = FEDERAL[id]; if (s.influence < f.cost) return 'influence';
  return s.turn - (s.flags['fed_' + id] ?? -99) < f.every ? 'recent' : null;
}
export function fed(s, id) { if (canFed(s, id)) return null; const b = snapshot(s); apply(s, FEDERAL[id].fx()); s.influence -= FEDERAL[id].cost; s.flags['fed_' + id] = s.turn; return diff(b, snapshot(s)); }
export function setLine(s, line) {
  if (line === s.line) return { ok: true }; if (!s.consti.succession) return { ok: false, why: 'draft' }; if (s.turn - s.lineTurn < 4) return { ok: false, why: 'recent' };
  const v = vote(s); s.lineTurn = s.turn;
  if (!v.pass && line !== 'borrow') return { ok: false, why: 'veto', no: v.no };   // everyone agrees to spend; not everyone agrees to stop
  s.line = line; return { ok: true };
}
// ---------- quarter tick
export function endQuarter(s) {
  const b = snapshot(s), v = s.vars, c = s.consti;
  const line = { borrow: [.36, 74], balanced: [.12, 57], austerity: [-.12, 40] }[s.line];
  let add = line[0] + v.debt * .009;
  if (c.bank === 'republics' && s.line === 'borrow') add += .1; if (c.bank === 'ceiling') add = Math.min(add, .1 + Math.max(0, 14 - v.debt) * .035);
  v.debt = Math.max(0, v.debt + add);
  v.standard = clamp(v.standard + (line[1] - (c.bank === 'ceiling' ? 3 : 0) - Math.max(0, v.debt - 12) * 1.1 - v.standard) * .07);
  for (const k of UNITS) {
    const u = s.units[k];
    u.trust = clamp(u.trust + (v.standard - 56) * .016 + (v.legit - 62) * .01 - (u.trust - 50) * .036 - .12 + (rand(s) - .5) * 1.4);
    if (u.dev < 45) u.trust = clamp(u.trust - (45 - u.dev) * .008);
    u.tension = clamp(u.tension + (36 + (56 - u.trust) * 1.1 + (55 - v.standard) * .4 + s.turn * .25 - u.tension) * .06 + (rand(s) - .5) * 1.8);
    u.talks = Math.max(0, u.talks - .14);
  }
  if (s.line === 'austerity') v.legit = clamp(v.legit - .7);
  v.legit = clamp(v.legit + (v.standard - 55) * .02 - (v.legit - 60) * .035);
  v.unity = clamp(v.unity + (avgTrust(s) - 56) * .02 - (v.unity - 60) * .03 - (c.veto === 'full' ? .15 : 0));
  v.east += (50 - v.east) * .03; v.west += (54 - v.west) * .03;
  s.turn += 1;
  const old = when(s.turn).year >= 1979 ? 1 : 0;
  s.influence = Math.min(9, s.influence + 2 + (v.unity > 66 ? 1 : 0) + (v.legit > 72 ? 1 : 0) - old);
  const fired = []; s.later = s.later.filter(l => { if (l.turn > s.turn) return true; const x = snapshot(s); apply(s, l.fx); fired.push({ id: l.id, d: diff(x, snapshot(s)) }); return false; });
  s.history.push({ t: s.turn, standard: v.standard, debt: v.debt, trust: avgTrust(s), tension: maxTension(s) });
  return { d: diff(b, snapshot(s)), fired };
}
// ---------- which events come up now
export function due(s, events) {
  const ready = events.filter(e => !s.done.includes(e.id) && (e.turn !== undefined ? e.turn === s.turn : false) && (!e.if || e.if(s)));
  const free = events.filter(e => e.cond && !s.done.includes(e.id) && s.turn >= 4 && s.turn < LAST_TURN && e.cond(s));
  if (free.length && ready.length < 2 && s.turn - (s.flags.lastCrisis ?? -9) >= 2) { ready.push(free[Math.floor(rand(s) * free.length)]); s.flags.lastCrisis = s.turn; }
  return ready.map(e => e.id);
}
export function choose(s, ev, i) {
  const o = ev.options[i]; if (o.cost && s.influence < o.cost) return null;
  if (o.vote && !vote(s).pass) { const no = vote(s).no; const b = snapshot(s); apply(s, o.fail || { unity: -2 }); s.done.push(ev.id); s.log.push({ t: s.turn, id: ev.id, i, vetoed: no }); return { vetoed: no, d: diff(b, snapshot(s)) }; }
  const b = snapshot(s); s.influence -= o.cost || 0; if (o.set) Object.assign(s.consti, o.set); apply(s, o.fx); s.done.push(ev.id); s.log.push({ t: s.turn, id: ev.id, i });
  if (ev.target) s.flags.target = null; return { d: diff(b, snapshot(s)) };
}
// ---------- what you left behind: an openly speculative model of 1980-2000
const sig = x => 1 / (1 + Math.exp(-x));
export function factors(s) {
  const v = s.vars, c = s.consti, l = s.latent, T = avgTrust(s), low = Math.min(...UNITS.map(k => s.units[k].trust)), gap = Math.max(...UNITS.map(k => s.units[k].dev)) - Math.min(...UNITS.map(k => s.units[k].dev));
  // positive = helps hold together / avoid war
  return {
    hold: { trust: (T - 57) * .055, weakest: (low - 45) * .018, debt: -(v.debt - 10.5) * .125, standard: (v.standard - 57) * .022, veto: { full: -.5, qualified: .4, fed: -.15 }[c.veto] ?? 0, succession: ({ rotation: -.3, chair: .25, elect: .3 }[c.succession] ?? 0) + Math.min(3, Math.max(-1, l.prep)) * .17, bank: { republics: -.35, guarantee: -.2, ceiling: .3 }[c.bank] ?? 0, legit: (v.legit - 62) * .014, unity: v.unity < 45 ? -(45 - v.unity) * .035 : Math.min(.2, (v.unity - 45) * .01), open: Math.max(-2, Math.min(3.5, l.open)) * .1, gap: -(gap - 50) * .012 },
    calm: { tension: -(maxTension(s) - 46) * .03, grudge: -Math.max(-3, Math.min(9, l.grudge)) * .13, exit: { silent: -.45, procedure: .75, none: -.35 }[c.secession] ?? 0, army: { split: -.45, single: -.1, balanced: .55 }[c.army] ?? 0, provinces: { full: -.1, serbia: 0, republic: .1 }[c.provinces] ?? 0, open: Math.max(-2, Math.min(3.5, l.open)) * .1, trust: (T - 57) * .035, jna: (v.jna - 72) * .008 },
  };
}
export function project(s, n = 1000) {
  const f = factors(s), H = Object.values(f.hold).reduce((a, b) => a + b, 0), C = Object.values(f.calm).reduce((a, b) => a + b, 0);
  const r = { rng: (s.seed * 7919 + 1980) >>> 0 }, out = { war: 0, partial: 0, peace: 0, confed: 0, demo: 0, grip: 0 };
  for (let i = 0; i < n; i++) {
    const world = (rand(r) + rand(r) + rand(r) - 1.5) * 2.1;                       // luck: people, prices, the timing of 1989
    const h = H - .95 + world, k = C - .05 + (rand(r) + rand(r) - 1) * 2;
    if (rand(r) < sig(h * 1.35)) {
      const op = Math.min(5, s.latent.open) * .28 + (s.consti.succession === 'elect' ? 1.4 : s.consti.succession === 'chair' ? .3 : 0) - s.latent.grudge * .25 + rand(r) * 1.6 - .8;
      if (op > .9) out.demo++; else if (s.consti.veto === 'full' || op > .1) out.confed++; else out.grip++;
    } else if (rand(r) < sig(k * 1.35)) out.peace++; else if (rand(r) < sig(k * 1.1 + .25)) out.partial++; else out.war++;
  }
  for (const k in out) out[k] /= n;
  const warRisk = out.war + out.partial;
  const best = warRisk > .5 ? (out.war >= out.partial ? 'war' : 'partial') : Object.keys(out).filter(k => k !== 'war' && k !== 'partial').reduce((a, b) => out[a] >= out[b] ? a : b);
  const list = []; for (const g of ['hold', 'calm']) for (const k in f[g]) list.push({ k: g + '.' + k, x: f[g][k] });
  list.sort((a, b) => Math.abs(b.x) - Math.abs(a.x));
  return { out, warRisk, ending: best, factors: list };
}
