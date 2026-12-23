// Pure game rules. No DOM, no Date, no Math.random: everything is reproducible from state.seed.
export const UNITS = ['si','hr','ba','rs','me','mk','ks','vo'];
export const FIRST = 1973 * 4 + 2;            // turn 0 = third quarter of 1973
export const LAST_TURN = 27;                  // second quarter of 1980: Tito dies
export const CH2 = 28, YEARLY = 41, END2 = 45;  // chapter 2: half-years from the second half of 1980, quarters again from 1987, ends when 1988 begins
export const CH3 = END2, HALF3 = 65, END3 = 81;    // chapter 3: quarters to the end of 1992, half-years to the end of 2000
export const endOf = s => s.ch === 3 ? END3 : s.ch === 2 ? END2 : LAST_TURN;
export function when(t) {
  if (t < CH2) return { year: Math.floor((FIRST + t) / 4), q: ((FIRST + t) % 4) + 1 };
  if (t < YEARLY) { const h = t - CH2 + 1; return { year: 1980 + (h >> 1), q: h % 2 ? 4 : 2, half: h % 2 ? 2 : 1 }; }
  if (t >= HALF3) { const h = t - HALF3; return { year: 1993 + (h >> 1), q: h % 2 ? 4 : 2, half: h % 2 ? 2 : 1 }; }
  return { year: 1987 + ((t - YEARLY) >> 2), q: (t - YEARLY) % 4 + 1 };
}
export const turnOf = (year, q) => year >= 1993 ? HALF3 + (year - 1993) * 2 + (q > 2 ? 1 : 0) : year >= 1987 ? YEARLY + (year - 1987) * 4 + q - 1 : year * 4 + q - 1 - FIRST < CH2 ? year * 4 + q - 1 - FIRST : CH2 + (year - 1980) * 2 + (q > 2 ? 1 : 0) - 1;
// Difficulty. Judgements, tuned with tools/players.mjs so that a careful first run usually fails and a later one can succeed.
export const TUNE = { mid: 4.8, push: 1, soothe: .45, pushFear: .03, pushArms: .05, pushUnity: .08, grace: 6, away: .1, awayMax: .35, fearSoft: .35, deal: 7.5, pull: .15, armsPull: .15 };
const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));

// Starting values are game-scale judgements, not statistics. Their ORDER follows published regional data;
// debt (billions of US$) is the one real figure: about 4.7 in 1973, about 19 in 1980.
export function newGame(seed = 1974, lang = 'en') {
  const u = (trust, dev, tension) => ({ trust, dev, tension, purge: -99, talks: 0 });
  return { v: 1, seed, rng: seed >>> 0, lang, turn: 0, influence: 7, line: 'borrow', lineTurn: -9,
    vars: { standard: 56, debt: 4.7, unity: 60, jna: 74, legit: 72, east: 48, west: 56 },
    units: { si: u(60, 84, 26), hr: u(46, 66, 46), ba: u(68, 40, 24), rs: u(56, 54, 36), me: u(71, 40, 18), mk: u(66, 38, 24), ks: u(47, 18, 44), vo: u(64, 64, 20) },
    latent: { prep: 0, open: 0, grudge: 0, push: 0 }, consti: {}, flags: {}, queue: [], done: [], later: [], map: [], log: [], history: [], over: false };
}
// ---------- chapter 2: the successor. Everyone real on this list is dead and none was indicted for war crimes; one person is invented.
// The game gives them a stronger seat than they had. The stars they save (perk) and the start values are game judgements.
export const CHARS = {
  planinc: { unit: 'hr', perk: 'debt', fx: { west: 5, unity: 2, hr: { trust: -4 } } },
  markovic: { unit: 'hr', perk: 'market', fx: { west: 3, unity: -5, hr: { trust: 3 } } },
  mikulic: { unit: 'ba', perk: 'order', fx: { unity: 3, west: -3, ba: { trust: 6, tension: -4 } } },
  gligorov: { unit: 'mk', perk: 'reform', fx: { influence: -1, mk: { trust: 6 }, si: { trust: 2 } } },
  dolanc: { unit: 'si', perk: 'network', fx: { influence: 2, unity: 6, jna: 4, legit: -3, grudge: 1 } },
  stambolic: { unit: 'rs', perk: 'serbia', fx: { rs: { trust: 6, tension: -3 }, vo: { trust: -2 }, ks: { trust: -2 } } },
  jasna: { unit: null, perk: 'outsider', fx: { influence: -1, legit: 4, unity: -4, open: .5, all: { trust: 1 } } },
};
export const LINE2 = ['borrow', 'balanced', 'austerity'];
export function startSecond(s, char) {
  s.ch = 2; s.char = char; s.over = false; s.turn = CH2; s.queue = []; s.later = []; s.map = s.map.filter(m => m.until === 999); s.flags.target = null; s.flags.fired = []; s.flags.intro2 = 0; s.flags.lastCrisis = CH2;
  s.vars.infl = Math.round(24 + s.vars.debt * .35); s.latent.fear = 0; s.influence = s.consti.succession === 'elect' ? 7 : s.consti.succession === 'chair' ? 6 : 5; s.lineTurn = -9;
  for (const u of UNITS) { s.units[u].ally = -99; s.units[u].talks = 0; s.units[u].purge = -99; }
  apply(s, CHARS[char].fx); return s;
}
// the later starts repeat the real decisions, not a neglect that the player never chose
const visited = s => { for (const u of UNITS) s.units[u].seen = s.turn; };
// For players without a finished first chapter: 1973-1980 with the decisions that were really made.
export function historical(seed, events) {
  const s = newGame(seed), by = Object.fromEntries(events.map(e => [e.id, e]));
  while (s.turn < LAST_TURN) { for (const id of due(s, events)) { const e = by[id]; if (e.target) s.flags.target = e.target(s); choose(s, e, Math.max(0, e.options.findIndex(o => o.hist))); } visited(s); endQuarter(s); }
  s.over = true; s.flags.intro = 1; return s;
}
// 1980-1987 with the decisions that were really made, for players who start in 1988
export function historical2(seed, events, char) {
  const s = startSecond(historical(seed, events), char), by = Object.fromEntries(events.map(e => [e.id, e]));
  while (s.turn < END2) { for (const id of due(s, events)) { const e = by[id]; if (e.target) s.flags.target = e.target(s); if (!choose(s, e, Math.max(0, e.options.findIndex(o => o.hist)))) choose(s, e, e.options.findIndex(o => !o.cost)); } visited(s); endQuarter(s); }
  s.over = true; return s;
}
// ---------- chapter 3: 1988-2000. The same rules until the common state ends; then war (if it came), tolls, and what is left to do.
export function startThird(s) {
  s.ch = 3; s.over = false; s.turn = CH3; s.queue = []; s.map = s.map.filter(m => m.until === 999); s.flags.target = null; s.flags.fired = []; s.flags.intro3 = 0; s.flags.lastCrisis = CH3;
  s.war = {}; s.toll = { dead: 0, fled: 0 };             // thousands of people
  s.latent.arms = clamp(.5 + ({ split: 1.2, single: .3, balanced: 0 }[s.consti.army] ?? .5) + s.latent.grudge * .08, 0, 10); s.latent.deal = clamp(Math.min(1.5, s.latent.prep * .2) + (s.consti.secession === 'procedure' ? 1 : 0), 0, 10); s.latent.truth = 0;
  s.influence = Math.max(5, Math.min(8, s.influence)); return s;
}
export const gone = s => s.flags.gone !== undefined, atWar = (s, k) => k ? (s.war?.[k] || 0) > 0 : Object.values(s.war || {}).some(x => x > 0), warSum = s => Object.values(s.war || {}).reduce((a, b) => a + b, 0);
// How close is war? Every part is shown to the player. Above WARLINE, give or take one point, a crossroads turns into a war.
export const WARLINE = 5;
export function danger(s, at) {
  const l = s.latent, v = s.vars, ten = at ? s.units[at].tension : Math.max(s.units.hr.tension, s.units.ba.tension, s.units.ks.tension);
  const parts = { fear: l.fear * .6, arms: l.arms * .55, tension: (ten - 50) * .05, army: gone(s) ? 0 : (62 - v.jna) * .04 + (s.flags.armyside !== undefined ? 1.2 : 0), legit: (48 - v.legit) * .03, exit: s.consti.secession === 'procedure' ? -.8 : .3, deal: -l.deal * .55, near: at !== 'hr' && ((s.war?.hr || 0) > 0 || s.toll?.dead > 5) ? 1.2 : 0 };
  const raw = Object.values(parts).reduce((a, b) => a + b, 0); return { v: 10 / (1 + Math.exp((TUNE.mid - raw) / 3.2)), raw, parts };
}
export function breaks(s, at) { const r = { rng: (s.seed * 131 + at.charCodeAt(0) * 977) >>> 0 }; rand(r); return danger(s, at).v > WARLINE - 1 + rand(r) * 2; }
// stars after the discount your character has for this kind of decision
export const price = (s, x) => Math.max(0, (x.cost || 0) - (x.cost && x.good && s.ch >= 2 && ([].concat(x.good).includes(CHARS[s.char]?.perk) || [].concat(x.good).includes(s.flags.role)) ? 1 : 0));
export function rand(s) { s.rng = (s.rng + 0x6D2B79F5) >>> 0; let t = s.rng; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
export const avgTrust = s => UNITS.reduce((a, k) => a + s.units[k].trust, 0) / 8;
export const maxTension = s => Math.max(...UNITS.map(k => s.units[k].tension));

export function snapshot(s) { return { war: { ...s.war }, toll: { ...s.toll }, vars: { ...s.vars }, latent: { ...s.latent }, units: Object.fromEntries(UNITS.map(k => [k, { trust: s.units[k].trust, dev: s.units[k].dev, tension: s.units[k].tension }])) }; }
export function diff(a, b) {
  const d = []; for (const k in b.vars) { const x = b.vars[k] - a.vars[k]; if (Math.abs(x) >= (k === 'debt' ? .05 : .5)) d.push({ k, x }); }
  for (const k in b.latent) { const x = b.latent[k] - a.latent[k]; if (x) d.push({ k, x }); }
  for (const k of new Set([...Object.keys(a.war || {}), ...Object.keys(b.war || {})])) { const x = (b.war[k] || 0) - (a.war[k] || 0); if (Math.abs(x) >= .05) d.push({ k: 'war', x, u: k }); }
  for (const k in b.toll || {}) { const x = b.toll[k] - (a.toll[k] || 0); if (x > .005) d.push({ k, x }); }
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
    if (k === 'debt' || k === 'infl') { if (k in s.vars) s.vars[k] = Math.max(k === 'infl' ? 5 : 0, s.vars[k] + x); }
    else if (k in s.vars) s.vars[k] = clamp(s.vars[k] + soft(s.vars[k], x));
    else if (k === 'fear') { if ('fear' in s.latent) s.latent.fear = clamp(s.latent.fear + (x < 0 ? x * Math.min(1, TUNE.fearSoft + s.latent.fear / 8) : x), 0, 10); }
    else if (k === 'push') s.latent.push = clamp((s.latent.push || 0) + x, 0, 10);
    else if (['arms', 'deal', 'truth'].includes(k)) { if (k in s.latent) s.latent[k] = clamp(s.latent[k] + (k === 'deal' && x > 0 ? x * Math.max(0, 1 - s.latent[k] / TUNE.deal) : k === 'arms' && x < 0 ? x * Math.min(1, .25 + s.latent[k] / 6) : x), 0, 10); }      // the last steps are the hardest
    else if (k === 'war') { for (const w in x) if (s.war) { const n = clamp((s.war[w] || 0) + x[w], 0, 10); if (n > .2) s.war[w] = n; else delete s.war[w]; } }      // intensity by place
    else if (k === 'end') { for (const w of [].concat(x)) if (s.war) { delete s.war[w]; s.flags['peace_' + w] = s.turn; } }
    else if (k === 'dead' || k === 'fled') { if (s.toll) s.toll[k] += x; }
    else if (k === 'leave') { for (const u of [].concat(x)) s.units[u].out ??= s.turn; }
    else if (k in s.latent) s.latent[k] += x;
    else if (k === 'influence') s.influence = clamp(s.influence + x, 0, 10);
    else if (k === 'all') for (const u of UNITS) unit(s, u, x);
    else if (UNITS.includes(k)) unit(s, k, x);
    else if (k === 'flag') for (const f of [].concat(x)) s.flags[f] = s.turn;
    else if (k === 'role') s.flags.role = x;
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
  if (s.ch === 3 && gone(s)) return { pass: true, no: [] };
  const bar = (s.consti.veto === 'full' ? 42 : 45) - (s.ch >= 2 ? 4 : 0), no = UNITS.filter(u => s.units[u].out === undefined && s.units[u].trust < bar - (s.ch >= 2 && s.turn - s.units[u].ally < 4 ? 12 : 0));
  if (s.consti.veto === 'fed') return { pass: true, no };
  if (s.consti.veto === 'qualified') return { pass: no.length <= 2, no };
  return { pass: no.length === 0, no };          // full consensus (and before adoption, custom since the 1971 amendments)
}
// ---------- what good intentions cost. Every change somebody pays for makes opponents, and they organise unless someone goes and talks to them.
// And a republic that nobody from the federation visits drifts away.
export const away = (s, u) => s.units[u].out !== undefined || s.ch === 3 && gone(s) || !s.consti.succession ? 0 : Math.max(0, s.turn - (s.units[u].seen ?? s.turn) - TUNE.grace);
function drift(s, h) {
  const l = s.latent, p = l.push || 0, over = s.ch === 3 && gone(s); for (const u of UNITS) { s.units[u].seen ??= s.turn; const x = Math.min(TUNE.awayMax, away(s, u) * TUNE.away) * h; if (x) { s.units[u].trust = clamp(s.units[u].trust - x); s.units[u].tension = clamp(s.units[u].tension + x); } }
  if (over) { l.push = 0; return; }
  s.vars.unity = clamp(s.vars.unity - p * TUNE.pushUnity * h); if ('fear' in l) l.fear = clamp(l.fear + p * TUNE.pushFear * h, 0, 10); if (s.ch === 3) l.arms = clamp(l.arms + p * TUNE.pushArms * h, 0, 10); l.push = clamp(p - .06 * h, 0, 10);
}
// ---------- map actions
export const ACTIONS = {
  invest: { cost: 2, fx: (s, u) => ({ debt: .22, standard: .6, [u]: { trust: 5, dev: 6, tension: -3 }, ...(['si', 'hr', 'vo'].includes(u) ? {} : rich(u)) }) },
  talks: { cost: 1, fx: (s, u) => { const k = Math.max(.5, 4 - s.units[u].talks); return { [u]: { trust: k, tension: -k / 2 } }; } },
  open: { cost: 1, fx: (s, u) => ({ legit: 1, west: 1, unity: -4, open: .5, [u]: { trust: 4, tension: s.units[u].tension > 55 ? 5 : 2 } }) },
  crack: { cost: 1, fx: (s, u) => ({ legit: -2, west: -2, unity: 1, grudge: 1, [u]: { tension: -12, trust: -7 }, map: [{ spr: 'police', at: u, for: 2 }] }) },
  purge: { cost: 3, fx: (s, u) => ({ unity: 6, legit: -2, grudge: 1, prep: -.5, [u]: { trust: -9, tension: -6 } }) },
};
// after Tito the levers change: nobody can sack a republic's leaders any more, but you can win allies before a vote
export const ACTIONS2 = {
  talks: { cost: 1, fx: (s, u) => { const k = Math.max(.5, 4 - s.units[u].talks) * (s.char && (CHARS[s.char].unit === u || CHARS[s.char].perk === 'serbia' && (u === 'ks' || u === 'vo')) ? 1.6 : 1); return { [u]: { trust: k, tension: -k / 2 } }; } },
  ally: { cost: 2, good: 'network', fx: (s, u) => ({ [u]: { trust: 2 } }) },
  invest: { cost: 2, good: 'market', fx: (s, u) => ({ debt: .3, infl: 2, standard: .6, [u]: { trust: 5, dev: 5, tension: -3 }, ...(['si', 'hr', 'vo'].includes(u) ? {} : rich(u)) }) },
  open: { cost: 1, good: 'outsider', fx: (s, u) => ({ legit: 1.5, west: 1, unity: -3, open: .5, [u]: { trust: 4, tension: s.units[u].tension > 60 ? 4 : 1 } }) },
  crack: { cost: 2, good: 'order', fx: (s, u) => ({ legit: -3, west: -3, unity: 1, grudge: 1, fear: .4, [u]: { tension: -12, trust: -8 }, map: [{ spr: 'police', at: u, for: 2 }] }) },
  purge: { cost: 3, fx: () => ({}) },
};
export const ACTIONS3 = {
  talks: ACTIONS2.talks, ally: ACTIONS2.ally, invest: ACTIONS2.invest,
  guard: { cost: 1, good: ['order', 'serbia'], fx: (s, u) => ({ arms: -.25, fear: -.12, [u]: { tension: -7, trust: 1.5 } }) },
  open: ACTIONS2.open, crack: { cost: 2, good: 'order', fx: (s, u) => ({ legit: -3, west: -3, grudge: 1, fear: .6, arms: .3, jna: 1, [u]: { tension: -10, trust: -9 }, map: [{ spr: 'police', at: u, for: 2 }] }) },
};
export const ACTIONS_OUT = {      // a neighbour now, not a member
  talks: ACTIONS2.talks,
  trade: { cost: 2, good: 'market', fx: (s, u) => ({ standard: 1, fear: -.25, [u]: { trust: 5, tension: -4 } }) },
  shelter: { cost: 1, good: 'outsider', fx: (s, u) => ({ legit: 1.5, fear: -.2, [u]: { trust: 3 }, map: [{ spr: 'tents', at: u, for: 2 }] }) },
};
export const ACTIONS_WAR = {
  truce: { cost: 2, good: ['network', 'between'], fx: (s, u) => ({ war: { [u]: -(.7 + Math.min(1, s.units[u].trust / 60)) }, [u]: { tension: -2 } }) },
  convoy: { cost: 1, good: ['debt', 'outside'], fx: (s, u) => ({ legit: 1, [u]: { trust: 3 }, map: [{ spr: 'uncon', at: u, for: 1 }] }) },
  record: { cost: 1, good: ['outsider', 'outside'], fx: () => ({ truth: .6 }) },
};
export const actions = (s, u) => s.ch === 3 ? (u && atWar(s, u) ? ACTIONS_WAR : u && (s.units[u].out !== undefined || gone(s)) ? ACTIONS_OUT : ACTIONS3) : s.ch === 2 ? ACTIONS2 : ACTIONS;
function rich(u) { const o = {}; for (const r of ['si', 'hr']) if (r !== u) o[r] = { trust: -1 }; return o; }
export function canAct(s, id, u) {
  const a = actions(s, u)[id]; if (!a || s.over || !s.consti.veto || !s.consti.succession) return 'draft';
  if (id === 'purge' && s.ch === 2) return 'tito';
  if (s.influence < price(s, a)) return 'influence';
  if (['truce', 'convoy', 'record', 'guard'].includes(id) && s.flags[id + '_' + u] === s.turn) return 'recent';
  if (id === 'shelter' && (s.toll.fled < 20 || s.flags['shelter_' + u] === s.turn)) return s.toll.fled < 20 ? 'none' : 'recent';
  if (id === 'talks' && s.units[u].trust < 22 && s.char !== 'jasna') return 'refuse';
  if (id === 'ally' && s.units[u].trust < 26) return 'refuse'; if (id === 'ally' && s.turn - s.units[u].ally < 4) return 'recent';
  if (id === 'invest' && s.line === 'austerity') return 'austerity';
  if (id === 'purge' && s.turn - s.units[u].purge < 8) return 'recent';
  if (id === 'crack' && s.units[u].tension < 25) return 'calm';
  return null;
}
export function act(s, id, u) {
  if (canAct(s, id, u)) return null; const b = snapshot(s), a = actions(s, u)[id]; apply(s, a.fx(s, u)); s.influence -= price(s, a); s.flags[id + '_' + u] = s.turn; if (id === 'ally') s.units[u].ally = s.turn; if (id !== 'crack' && id !== 'purge') { s.units[u].seen = s.turn; if (s.latent.push) s.latent.push = clamp(s.latent.push - TUNE.soothe, 0, 10); }
  if (id === 'talks') s.units[u].talks += 1; if (id === 'purge') s.units[u].purge = s.turn;
  return diff(b, snapshot(s));
}
export const FEDERAL = {
  exercise: { cost: 1, every: 4, fx: () => ({ jna: 6, east: -2, all: { tension: -1 }, map: [{ spr: 'army', at: 'ba', for: 1 }] }) },
  moscow: { cost: 1, every: 3, fx: () => ({ east: 6, west: -2 }) },
  washington: { cost: 1, every: 3, fx: () => ({ west: 6, east: -2 }) },
  successors: { cost: 3, every: 6, fx: () => ({ prep: .6, unity: -2 }) },
};
export const FEDERAL2 = {
  reschedule: { cost: 2, every: 3, good: 'debt', fx: () => ({ debt: -.6, standard: -2, west: 2, legit: -1 }) },
  reform: { cost: 3, every: 3, good: ['reform', 'market'], vote: true, fx: () => ({ prep: .8, infl: -4, standard: -2, unity: -3, west: 2, ks: { trust: -1 }, me: { trust: -1 }, mk: { trust: -1 } }) },
  common: { cost: 2, every: 3, good: 'outsider', fx: () => ({ fear: -.8, legit: 1.5, all: { tension: -1.5 } }) },
  exercise: { cost: 1, every: 4, fx: () => ({ jna: 6, east: -2, all: { tension: -1 }, map: [{ spr: 'army', at: 'ba', for: 1 }] }) },
  washington: { cost: 1, every: 3, fx: () => ({ west: 6, east: -2 }) },
};
export const FEDERAL3 = {
  deal: { cost: 3, every: 2, good: ['reform', 'network'], fx: () => ({ deal: 1, unity: -1, legit: 1 }) },
  disarm: { cost: 2, every: 2, good: ['order', 'serbia'], fx: () => ({ arms: -1.1, jna: 1, all: { trust: -.5 } }) },
  common: { cost: 2, every: 3, good: 'outsider', fx: () => ({ fear: -.8, legit: 1.5, all: { tension: -1.5 } }) },
  reform: FEDERAL2.reform, reschedule: FEDERAL2.reschedule,
  brussels: { cost: 1, every: 3, fx: () => ({ west: 6, deal: .3, east: -1 }) },
};
export const FEDERAL4 = {         // after the common state
  conference: { cost: 2, every: 1, good: ['network', 'between'], fx: s => ({ deal: .6, west: 1, war: Object.fromEntries(Object.keys(s.war).map(k => [k, -.4])) }) },
  court: { cost: 1, every: 2, good: ['reform', 'outside'], fx: () => ({ truth: .8, west: 3 }) },
  common: { cost: 2, every: 2, good: 'outsider', fx: () => ({ fear: -.7, legit: 1, all: { tension: -1.5, trust: 1 } }) },
  brussels: { cost: 1, every: 3, fx: () => ({ west: 6, standard: 1 }) },
};
export const federal = s => s.ch === 3 ? (gone(s) ? FEDERAL4 : FEDERAL3) : s.ch === 2 ? FEDERAL2 : FEDERAL;
export function canFed(s, id) {
  const f = federal(s)[id]; if (!f || s.over || !s.consti.succession) return 'draft'; if (s.influence < price(s, f)) return 'influence'; if (f.vote && !vote(s).pass) return 'veto';
  return s.turn - (s.flags['fed_' + id] ?? -99) < f.every ? 'recent' : null;
}
export function fed(s, id) { if (canFed(s, id)) return null; const b = snapshot(s); const f = federal(s)[id]; apply(s, f.fx(s)); s.influence -= price(s, f); s.flags['fed_' + id] = s.turn; return diff(b, snapshot(s)); }
export function setLine(s, line) {
  if (line === s.line) return { ok: true }; if (!s.consti.succession) return { ok: false, why: 'draft' }; if (s.turn - s.lineTurn < 4) return { ok: false, why: 'recent' };
  const v = vote(s); s.lineTurn = s.turn;
  if (!v.pass && line !== 'borrow') return { ok: false, why: 'veto', no: v.no };   // everyone agrees to spend; not everyone agrees to stop
  s.line = line; return { ok: true };
}
// ---------- quarter tick
export function endQuarter(s) {
  if (s.ch >= 2) return endPeriod(s);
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
  drift(s, 1); s.turn += 1;
  const old = when(s.turn).year >= 1979 ? 1 : 0;
  s.influence = Math.min(9, s.influence + 2 + (v.unity > 66 ? 1 : 0) + (v.legit > 72 ? 1 : 0) - old);
  const fired = []; s.later = s.later.filter(l => { if (l.turn > s.turn) return true; const x = snapshot(s); apply(s, l.fx); fired.push({ id: l.id, d: diff(x, snapshot(s)) }); return false; });
  s.history.push({ t: s.turn, standard: v.standard, debt: v.debt, trust: avgTrust(s), tension: maxTension(s) });
  return { d: diff(b, snapshot(s)), fired };
}
// Chapter 2. Loans have dried up: "postpone" now mostly means printing money. One period is two quarters until 1987, then one.
function endPeriod(s) {
  const b = snapshot(s), v = s.vars, c = s.consti, l = s.latent, h = when(s.turn).half ? 2 : 1, third = s.ch === 3, w = third ? warSum(s) : 0, sanc = third && s.flags.sanctions !== undefined && s.flags.relief === undefined, over = third && gone(s);
  for (let i = 0; i < h; i++) {
    const [dd, std, inf] = { borrow: [.15, 47, 128], balanced: [.05, 43, 64], austerity: [-.05, 36, 38] }[s.line], ref = Math.min(4, Math.max(-1, l.prep));
    v.debt = Math.max(0, v.debt + dd + (v.debt - 19) * .006 - (c.bank === 'ceiling' ? .04 : 0) - ref * .012);
    v.infl = Math.max(5, v.infl + (inf + (v.debt - 15) * 2.2 - ref * 5 + (c.bank === 'republics' ? 8 : 0) + (third && s.turn < 53 ? 260 : 0) + (sanc ? 420 : 0) + w * 9 - (over ? 40 : 0) - v.infl) * .1 + (rand(s) - .5) * 3);
    v.standard = clamp(v.standard + (std + ref * 1.8 - (v.debt - 14) * .7 - Math.min(9, Math.max(0, v.infl - 40) * .07) - w * 1.1 - (sanc ? 7 : 0) + (over && !w ? 5 : 0) - v.standard) * .08);
    for (const k of UNITS) {
      const u = s.units[k];
      u.trust = clamp(u.trust + (v.standard - 46) * .02 + (v.legit - 58) * .01 - (u.trust - 48) * .03 - l.fear * .09 - .1 - (third && s.turn < 58 ? .45 : 0) + (rand(s) - .5) * 1.3);
      if (u.dev < 45) u.trust = clamp(u.trust - (45 - u.dev) * .008);
      u.tension = clamp(u.tension + (38 + (52 - u.trust) * 1.0 + (48 - v.standard) * .5 + l.fear * 2.4 - u.tension) * .06 + (rand(s) - .5) * 1.8);
      u.talks = Math.max(0, u.talks - .16);
    }
    l.fear = clamp(l.fear + Math.max(-.05, (maxTension(s) - 58) * .005) + Math.min(.12, Math.max(0, v.infl - 60) * .0012) - Math.max(0, third ? Math.min(4, l.open) : l.open) * .006 + (third && s.turn < 58 ? (8 - l.fear) * TUNE.pull : 0) + (third ? w * .012 - (w ? 0 : over || s.flags.union !== undefined ? .12 : 0) : 0), 0, 10);
    if (third) { if (!over) l.arms = clamp(l.arms + (s.turn >= 51 && s.turn < 58 ? Math.max(0, 7 - l.arms) * TUNE.armsPull : .03) + Math.max(0, l.fear - 4.5) * .03, 0, 10); bleed(s); }
    if (s.line === 'austerity') v.legit = clamp(v.legit - .5);
    v.legit = clamp(v.legit + (v.standard - 45) * .02 - (v.legit - 55) * .03 - Math.min(.6, Math.max(0, v.infl - 60) * .006));
    v.unity = clamp(v.unity + (avgTrust(s) - 52) * .025 - (v.unity - 54) * .03 - l.fear * .06 - (c.veto === 'full' ? .15 : 0));
    v.jna = clamp(v.jna - (v.jna - 66) * .02); v.east += (50 - v.east) * .03; v.west += (54 - v.west) * .03;
  }
  drift(s, h); s.turn += 1;
  const pay = { rotation: 3, chair: 4, elect: 5 }[c.succession] ?? 3;                   // the office you wrote for your successor
  if (over) s.influence = Math.min(9, s.influence + ({ inside: 4, between: 3, outside: 2 }[s.flags.role] ?? 3) + (h === 2 ? 1 : 0) + (v.legit > 60 ? 1 : 0));
  else s.influence = Math.min(9, s.influence + (h === 1 ? Math.max(2, pay - 1) : pay) + (v.unity > 62 ? 1 : 0) + (v.legit > 66 ? 1 : 0) - (s.char === 'jasna' && h === 2 ? 1 : 0));
  const fired = []; s.later = s.later.filter(x => { if (x.turn > s.turn) return true; const y = snapshot(s); apply(s, x.fx); fired.push({ id: x.id, d: diff(y, snapshot(s)) }); return false; });
  s.history.push({ t: s.turn, standard: v.standard, debt: v.debt, infl: v.infl, trust: avgTrust(s), tension: maxTension(s), fear: l.fear, ...(third ? { dead: s.toll.dead, fled: s.toll.fled, danger: danger(s).v } : {}) });
  return { d: diff(b, snapshot(s)), fired };
}
// One quarter of war. Calibrated so that a run that follows history ends near the documented totals (about 130,000-140,000 killed, about four million driven out).
const KILL = { si: .02, hr: .15, ba: .245, ks: .075 }, FLEE = { si: .05, hr: 3.4, ba: 4.8, ks: 2.6 };
function bleed(s) {
  for (const k in s.war) {
    const i = s.war[k], help = s.flags['convoy_' + k] === s.turn ? .8 : 1; s.toll.dead += KILL[k] * i * i * help; s.toll.fled += FLEE[k] * i * i;
    s.units[k].trust = clamp(s.units[k].trust - i * .25); s.units[k].tension = clamp(s.units[k].tension + i * .5); s.units[k].dev = clamp(s.units[k].dev - i * .12); s.war[k] = Math.max(.5, i * .95);
  }
}
// What the years 1988-2000 became. No projection any more: this is the count of what happened in this game.
export function outcome(s) {
  const out = UNITS.filter(u => s.units[u].out !== undefined), dead = s.toll.dead, fled = s.toll.fled;
  const ending = dead >= 60 ? 'war' : dead >= 8 ? 'stopped' : dead > .005 ? 'partial' : s.flags.union !== undefined && out.length < 3 ? (s.flags.vote90 !== undefined && !out.length ? 'demo' : 'confed') : 'peace';
  return { ending, dead, fled, out, truth: s.latent.truth };
}
// ---------- which events come up now
export function due(s, events) {
  const ready = events.filter(e => !s.done.includes(e.id) && (e.turn !== undefined ? e.turn === s.turn : false) && (!e.if || e.if(s)));
  const free = events.filter(e => e.cond && !s.done.includes(e.id) && ((e.ch || 1) === (s.ch || 1) || s.ch === 3 && e.ch === 2 && !gone(s) && s.turn < 57) && s.turn >= (s.ch === 3 ? CH3 + 1 : s.ch === 2 ? CH2 + 2 : 4) && s.turn < endOf(s) && e.cond(s));
  if (free.length && ready.length < 2 && s.turn - (s.flags.lastCrisis ?? -9) >= 2) { ready.push(free[Math.floor(rand(s) * free.length)]); s.flags.lastCrisis = s.turn; }
  return ready.map(e => e.id);
}
// All the player is told before choosing: who is for it, who is against it, and whether it is paid with borrowed money.
export function sides(s, o) {
  const fx = (typeof o.fx === 'function' ? o.fx(s) : o.fx) || {}, x = { yes: [], no: [], debt: fx.debt || 0 };
  for (const u of UNITS) { const w = f => fx[f] ? (fx[f].trust || 0) - (fx[f].tension || 0) * .5 : 0, v = w(u) + w('all'); if (v > 0) x.yes.push(u); else if (v < 0) x.no.push(u); }
  return x;
}
export function choose(s, ev, i) {
  const o = ev.options[i], cost = price(s, o); if (s.influence < cost) return null;
  if (o.vote && !vote(s).pass) { const no = vote(s).no; const b = snapshot(s); apply(s, o.fail || { unity: -2 }); s.done.push(ev.id); s.log.push({ t: s.turn, id: ev.id, i, vetoed: no }); return { vetoed: no, d: diff(b, snapshot(s)) }; }
  if (o.check && !o.check.ok(s)) { const b = snapshot(s); s.influence -= cost; apply(s, o.fail); s.done.push(ev.id); s.log.push({ t: s.turn, id: ev.id, i, lost: 1 }); if (ev.target) s.flags.target = null; return { lost: true, d: diff(b, snapshot(s)) }; }
  const b = snapshot(s); s.influence -= cost; if (o.set) Object.assign(s.consti, o.set); apply(s, o.fx); if (o.cost && !ev.solemn && !(s.ch === 3 && gone(s))) apply(s, { push: o.cost * TUNE.push }); s.done.push(ev.id); s.log.push({ t: s.turn, id: ev.id, i });
  if (ev.target) s.flags.target = null; return { d: diff(b, snapshot(s)) };
}
// ---------- what you left behind: an openly speculative model of 1980-2000
const sig = x => 1 / (1 + Math.exp(-x));
export function factors(s) {
  if (s.ch === 2) return factors2(s);
  const v = s.vars, c = s.consti, l = s.latent, T = avgTrust(s), low = Math.min(...UNITS.map(k => s.units[k].trust)), gap = Math.max(...UNITS.map(k => s.units[k].dev)) - Math.min(...UNITS.map(k => s.units[k].dev));
  // positive = helps hold together / avoid war
  return {
    hold: { trust: (T - 57) * .055, weakest: (low - 45) * .018, debt: -(v.debt - 10.5) * .125, standard: (v.standard - 57) * .022, veto: { full: -.5, qualified: .4, fed: -.15 }[c.veto] ?? 0, succession: ({ rotation: -.3, chair: .25, elect: .3 }[c.succession] ?? 0) + Math.min(3, Math.max(-1, l.prep)) * .17, bank: { republics: -.35, guarantee: -.2, ceiling: .3 }[c.bank] ?? 0, legit: (v.legit - 62) * .014, unity: v.unity < 45 ? -(45 - v.unity) * .035 : Math.min(.2, (v.unity - 45) * .01), open: Math.max(-2, Math.min(3.5, l.open)) * .1, gap: -(gap - 50) * .012 },
    calm: { tension: -(maxTension(s) - 46) * .03, grudge: -Math.max(-3, Math.min(9, l.grudge)) * .13, exit: { silent: -.45, procedure: .75, none: -.35 }[c.secession] ?? 0, army: { split: -.45, single: -.1, balanced: .55 }[c.army] ?? 0, provinces: { full: -.1, serbia: 0, republic: .1 }[c.provinces] ?? 0, open: Math.max(-2, Math.min(3.5, l.open)) * .1, trust: (T - 57) * .035, jna: (v.jna - 72) * .008, push: -(l.push || 0) * .06 },
  };
}
// The same questions asked again at the start of 1988, against the poorer and angrier country of the late eighties.
function factors2(s) {
  const v = s.vars, c = s.consti, l = s.latent, T = avgTrust(s), low = Math.min(...UNITS.map(k => s.units[k].trust)), gap = Math.max(...UNITS.map(k => s.units[k].dev)) - Math.min(...UNITS.map(k => s.units[k].dev)), open = Math.max(-2, Math.min(4, l.open)) * .1;
  return {
    hold: { trust: (T - 46) * .05, weakest: (low - 34) * .018, debt: -(v.debt - 18) * .07, infl: -(v.infl - 65) * .008, standard: (v.standard - 38) * .025, veto: { full: -.45, qualified: .4, fed: -.15 }[c.veto] ?? 0, reform: Math.min(4, Math.max(-1, l.prep) - .8) * .2, succession: { rotation: -.2, chair: .1, elect: .25 }[c.succession] ?? 0, legit: (v.legit - 52) * .014, unity: Math.max(-1.2, Math.min(.25, (v.unity - 45) * .03)), open, gap: -(gap - 50) * .01 },
    calm: { fear: -(l.fear - 4) * .13, serbia: s.flags.ivan !== undefined ? .5 : s.flags.slobo !== undefined ? -.5 : 0, tension: -(maxTension(s) - 58) * .025, grudge: -Math.max(-3, Math.min(9, l.grudge - 4)) * .1, exit: { silent: -.4, procedure: .75, none: -.35 }[c.secession] ?? 0, army: { split: -.4, single: -.1, balanced: .5 }[c.army] ?? 0, provinces: { full: -.1, serbia: 0, republic: .1 }[c.provinces] ?? 0, open, trust: (T - 46) * .03, jna: (v.jna - 68) * .008, push: -(l.push || 0) * .06 },
  };
}
export function project(s, n = 1000) {
  const f = factors(s), H = Object.values(f.hold).reduce((a, b) => a + b, 0), C = Object.values(f.calm).reduce((a, b) => a + b, 0);
  const r = { rng: (s.seed * 7919 + (s.ch === 2 ? 1988 : 1980)) >>> 0 }, out = { war: 0, partial: 0, peace: 0, confed: 0, demo: 0, grip: 0 };
  for (let i = 0; i < n; i++) {
    const world = (rand(r) + rand(r) + rand(r) - 1.5) * 2.1;                       // luck: people, prices, the timing of 1989
    const h = (s.ch === 2 ? H * .55 - .92 : H - .95) + world, k = (s.ch === 2 ? C * .55 - .3 : C - .05) + (rand(r) + rand(r) - 1) * 2;   // by 1988 much is out of any one politician's hands, so scores count for less
    if (rand(r) < sig(h * 1.35)) {
      const op = Math.min(5, s.latent.open) * .28 + (s.consti.succession === 'elect' ? 1.4 : s.consti.succession === 'chair' ? .3 : 0) - (s.ch === 2 ? Math.max(0, s.latent.grudge - 5) : s.latent.grudge) * .25 + rand(r) * 1.6 - .8;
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
