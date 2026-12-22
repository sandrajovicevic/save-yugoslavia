// Chapter 2 (1980-1987): fixed styles, average outcomes. node tools/balance2.mjs [style ...]
import * as E from '../src/engine.js'; import { EVENTS } from '../src/content/events.js'; import { ARTICLES } from '../src/content/articles.js'; import { EVENTS2 } from '../src/content/events2.js';
const all = [...ARTICLES, ...EVENTS, ...EVENTS2], by = Object.fromEntries(all.map(e => [e.id, e])), CH = Object.keys(E.CHARS), clone = s => JSON.parse(JSON.stringify(s));
const sum = o => Object.values(o).reduce((a, b) => a + b, 0), val = s => { const f = E.factors(s); return sum(f.hold) + sum(f.calm) + s.influence * .03; }, sorted = (s, f, d) => E.UNITS.slice().sort((a, b) => d * (s.units[a][f] - s.units[b][f]));
const hist = (s, e) => Math.max(0, e.options.findIndex(o => o.hist));
// "careful": no knowledge of hidden numbers. Prefers decisions whose visible hints look best, talks where trust is lowest, reforms when it can.
const G = { standard: 1, debt: -6, unity: .6, legit: 1, west: .4, jna: .4, prep: 5, open: 3, infl: -.4, fear: -6 };
const careful = (s, e) => { let b = 0, bv = -1e9; e.options.forEach((o, i) => { if (E.price(s, o) > s.influence || o.vote && !E.vote(s).pass || o.check && !o.check.ok(s)) return; const fx = typeof o.fx === 'function' ? o.fx(s) : o.fx; let v = -E.price(s, o) * 1.2; for (const k in fx) { if (G[k]) v += G[k] * fx[k]; else if (k === 'all') v += 3 * ((fx.all.trust || 0) - (fx.all.tension || 0) * .5); else if (E.UNITS.includes(k)) v += ((fx[k].trust || 0) - (fx[k].tension || 0) * .5) * .5; } if (v > bv) { bv = v; b = i; } }); return b; };
const STYLES = {
  hist: { pick: hist, turn() {} },
  histtalk: { pick: hist, turn(s) { E.act(s, 'talks', sorted(s, 'trust', 1)[0]); } },
  random: { pick: (s, e, r) => Math.floor(E.rand(r) * e.options.length), turn(s, r) { for (let k = 0; k < 2; k++) { E.act(s, Object.keys(E.ACTIONS2)[Math.floor(E.rand(r) * 6)], E.UNITS[Math.floor(E.rand(r) * 8)]); } E.fed(s, Object.keys(E.FEDERAL2)[Math.floor(E.rand(r) * 5)]); } },
  iron: { pick: hist, turn(s) { E.act(s, 'crack', sorted(s, 'tension', -1)[0]); } },
  careful: { pick: careful, turn(s) { if (s.influence >= 5) E.fed(s, 'reform'); if (s.influence >= 4) E.fed(s, 'common'); if (s.influence >= 4) E.fed(s, 'reschedule'); if (s.influence >= 3) E.act(s, 'talks', sorted(s, 'trust', 1)[0]); if (s.influence >= 6) E.act(s, 'talks', sorted(s, 'tension', -1)[0]); if (s.line === 'borrow') E.setLine(s, 'balanced'); } },
  search: { pick(s, e) { let b = 0, bv = -1e9; e.options.forEach((o, i) => { const c = clone(s); if (E.choose(c, e, i)) { const v = val(c); if (v > bv) { bv = v; b = i; } } }); return b; },
    turn(s) { for (let k = 0; k < 4 && s.influence >= 4; k++) { let best = null, bv = val(s); const t = (f, a) => { const c = clone(s); if (f(c)) { const v = val(c); if (v > bv) { bv = v; best = a; } } }; for (const f in E.FEDERAL2) t(c => E.fed(c, f), [f]); for (const a of ['talks', 'open', 'invest']) for (const u of E.UNITS) t(c => E.act(c, a, u), [a, u]); if (!best) break; best[1] ? E.act(s, ...best) : E.fed(s, best[0]); } } },
};
for (const [from, F] of [['1973-80 as in history', 0], ['1973-80 played well', 1]]) for (const n of process.argv[2] ? process.argv.slice(2) : Object.keys(STYLES)) {
  const p = STYLES[n], N = n === 'search' ? 7 : 28, tot = {}, v = {}, spread = [];
  for (let i = 1; i <= N; i++) {
    const seed = i * 97; let s = E.historical(seed, all);
    if (F) { s = E.newGame(seed); while (s.turn < E.LAST_TURN) { for (const id of E.due(s, all)) { const e = by[id]; if (e.target) s.flags.target = e.target(s); if (!E.choose(s, e, careful(s, e))) E.choose(s, e, e.options.findIndex(o => !o.cost)); } if (s.turn > 3 && s.line === 'borrow') E.setLine(s, 'balanced'); if (s.influence > 3) E.act(s, 'talks', sorted(s, 'trust', 1)[0]); if (s.influence > 5) E.fed(s, 'successors'); E.endQuarter(s); } }
    E.startSecond(s, CH[i % 7]); const r = { rng: seed * 31 >>> 0 };
    while (s.turn < E.END2) { for (const id of E.due(s, all)) { const e = by[id]; if (e.target) s.flags.target = e.target(s); if (!E.choose(s, e, p.pick(s, e, r))) E.choose(s, e, e.options.findIndex(o => !o.cost)); } p.turn(s, r); E.endQuarter(s); }
    const q = E.project(s, 400); spread.push(q.warRisk); for (const k in q.out) tot[k] = (tot[k] || 0) + q.out[k] / N; const add = (k, x) => v[k] = (v[k] || 0) + x / N; for (const k in s.vars) add(k, s.vars[k]); add('trust', E.avgTrust(s)); add('tens', E.maxTension(s)); add('fear', s.latent.fear); add('grudge', s.latent.grudge); add('prep', s.latent.prep); add('open', s.latent.open); add('ivan', s.flags.ivan !== undefined ? 1 : 0); add('events', s.done.length);
  }
  spread.sort((a, b) => a - b); console.log(from, '|', n, '| WAR', (tot.war + tot.partial).toFixed(2), `(${spread[0].toFixed(2)}-${spread.at(-1).toFixed(2)})`, Object.entries(tot).map(([k, x]) => k + ' ' + x.toFixed(2)).join(' '), '|', Object.entries(v).map(([k, x]) => k + ' ' + x.toFixed(1)).join(' '));
}
