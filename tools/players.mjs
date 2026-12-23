// Whole runs, 1973-2000, by different kinds of player. node tools/players.mjs [runs] [style ...]
import * as E from '../src/engine.js'; import { EVENTS } from '../src/content/events.js'; import { ARTICLES } from '../src/content/articles.js'; import { EVENTS2 } from '../src/content/events2.js'; import { EVENTS3 } from '../src/content/events3.js';
const all = [...ARTICLES, ...EVENTS, ...EVENTS2, ...EVENTS3], by = Object.fromEntries(all.map(e => [e.id, e])), CH = Object.keys(E.CHARS), least = (s, f, d = 1) => E.UNITS.slice().sort((a, b) => d * (s.units[a][f] - s.units[b][f]));
const open = (s, e) => e.options.map((o, i) => i).filter(i => { const o = e.options[i]; return E.price(s, o) <= s.influence && !(o.vote && !E.vote(s).pass) && !(o.check && !o.check.ok(s)); });
const top = (xs, f) => xs.reduce((a, b) => f(b) > f(a) ? b : a), fxOf = (s, o) => (typeof o.fx === 'function' ? o.fx(s) : o.fx) || {};
// what an answer is really worth: nothing on the screen tells you this
const G = { standard: 1, debt: -6, unity: .4, legit: 1, west: .3, jna: .3, prep: 4, open: 2, infl: -.03, fear: -7, arms: -7, deal: 6, truth: 2, fled: -.05, dead: -6, grudge: -3 };
const worth = (s, o) => { const fx = fxOf(s, o); let v = -E.price(s, o) * 1.2; for (const k in fx) { if (G[k]) v += G[k] * fx[k]; else if (k === 'war') for (const w in fx.war) v -= 8 * fx.war[w]; else if (k === 'all') v += 3 * ((fx.all.trust || 0) - (fx.all.tension || 0) * .5); else if (E.UNITS.includes(k)) v += ((fx[k].trust || 0) - (fx[k].tension || 0) * .5) * .5; } return v; };
// experts also watch the opposition gauge: when it is high they let a costly change wait
const wise = (s, o) => worth(s, o) - (o.cost || 0) * (s.latent.push || 0) * .9;
// the arrows the first version printed on every answer, counted
const SIGN = { standard: 1, debt: -1, unity: 1, jna: 1, legit: 1, east: 1, west: 1, prep: 1, open: 1, infl: -1, fear: -1, arms: -1, deal: 1, truth: 1 };
const arrows = (s, o) => { const fx = fxOf(s, o); let v = 0; for (const k in fx) { if (SIGN[k]) v += Math.sign(fx[k]) * SIGN[k]; else if (k === 'all') v += Math.sign(fx.all.trust || 0) - Math.sign(fx.all.tension || 0); else if (E.UNITS.includes(k)) v += Math.sign((fx[k].trust || 0) - (fx[k].tension || 0) * .5) * .6; else if (k === 'war') for (const w in fx.war) v -= 2 * Math.sign(fx.war[w]); } return v; };
const sides = (s, o) => { const x = E.sides(s, o); return x.yes.length - x.no.length - (x.debt > 0 ? 1 : 0); };
// a reasonable first run: watches the map, keeps some stars for decisions
const novice = s => { const keep = 3; for (const w of Object.keys(s.war || {})) if (s.influence >= 2) E.act(s, 'truce', w); if (s.influence > keep) E.act(s, 'talks', least(s, 'trust')[0]); if (s.influence > keep + 1 && s.ch === 3) E.act(s, 'guard', least(s, 'tension', -1)[0]); if (s.influence > keep + 2) for (const f of s.ch === 3 ? ['common', 'deal', 'disarm'] : s.ch === 2 ? ['common', 'reform'] : ['successors']) if (s.influence > keep + 2) E.fed(s, f); if (s.line === 'borrow' && s.vars.debt > 13) E.setLine(s, 'balanced'); };
const expert = s => { const keep = 2; for (const w of Object.keys(s.war || {})) E.act(s, 'truce', w); if (s.line === 'borrow' && s.turn > 3) E.setLine(s, 'balanced');
  for (const f of s.ch === 3 ? E.gone(s) ? ['conference', 'common'] : ['deal', 'disarm', 'common'] : s.ch === 2 ? ['common', 'reform'] : ['successors']) if (s.influence > keep) E.fed(s, f);
  const old = E.UNITS.slice().sort((a, b) => (E.away?.(s, b) || 0) - (E.away?.(s, a) || 0) || s.units[a].trust - s.units[b].trust); for (const u of old) if (s.influence > keep) E.act(s, s.ch === 3 && s.units[u].tension > 50 ? 'guard' : 'talks', u); };
// insight and attention are drawn once per run, evenly between the two bounds
const person = (a, b, c, d, turn, eyes = worth) => ({ pick(s, e, r) { r.wit ??= a + (b - a) * E.rand(r); r.eye ??= c + (d - c) * E.rand(r); return E.rand(r) < r.wit ? top(open(s, e), i => eyes(s, e.options[i])) : top(open(s, e), i => sides(s, e.options[i])); }, turn(s, r) { if (E.rand(r) < r.eye) turn(s); } });
export const STYLES = {
  history: { pick: (s, e) => Math.max(0, e.options.findIndex(o => o.hist)) },
  random: { pick: (s, e, r) => Math.floor(E.rand(r) * e.options.length) },
  arrows: { pick: (s, e) => top(open(s, e), i => arrows(s, e.options[i])) },                                       // follows the old arrows, never opens the map
  crowd: { pick: (s, e) => top(open(s, e), i => sides(s, e.options[i])) },                                         // always the answer with most on its side, never opens the map
  first: person(.3, .8, .3, .9, novice), second: person(.6, .95, .7, 1, s => s.seed % 2 ? expert(s) : novice(s), wise),      // people differ: how often they see through a decision, how often they look at the map
  expert: { pick: (s, e) => top(open(s, e), i => wise(s, e.options[i])), turn: expert },
  nomap: { pick: (s, e) => top(open(s, e), i => worth(s, e.options[i])) },                                         // understands every decision, never opens the map
};
// from: 1973, or the later starts, which begin after the decisions that were really made
export function run(seed, p, see = () => {}, from = 1973) {
  const ch = CH[seed % 7], s = from === 1988 ? E.historical2(seed, all, ch) : from === 1980 ? E.historical(seed, all) : E.newGame(seed), r = { rng: seed * 31 >>> 0 }, part = () => { for (;;) { for (const id of E.due(s, all)) { const e = by[id]; if (e.target) s.flags.target = e.target(s); if (!E.choose(s, e, p.pick(s, e, r))) E.choose(s, e, e.options.findIndex(o => !o.cost)); } see(s); if (s.turn >= E.endOf(s)) return; p.turn?.(s, r); E.endQuarter(s); if (s.ch === 3 && s.turn >= E.END3) return; } };
  if (from < 1980) { part(); s.over = true; } if (from < 1988) { E.startSecond(s, ch); part(); s.over = true; } E.startThird(s); part(); return s;
}
if (process.argv[1].endsWith('players.mjs')) { Object.assign(E.TUNE, JSON.parse(process.env.TUNE || '{}')); const N = +process.argv[2] || 60;
  for (const n of process.argv[3] ? process.argv.slice(3) : Object.keys(STYLES)) { const who = {}, end = {}, dz = {}, pt = {}; let T = 0, st = 0;
    for (let i = 1; i <= N; i++) { const o = E.outcome(run((i + (+process.env.SKIP || 0)) * 97, STYLES[n], s => { if ([58, 61, 75].includes(s.turn)) { const u = { 58: 'hr', 61: 'ba', 75: 'ks' }[s.turn], d = E.danger(s, u); dz[u] = (dz[u] || 0) + d.v / N; if (s.turn === 58) for (const k in d.parts) pt[k] = (pt[k] || 0) + d.parts[k] / N; } if (s.turn === 57) T += E.avgTrust(s) / N; st += s.influence / N / 81; }, +process.env.FROM || 1973)); end[o.ending] = (end[o.ending] || 0) + 1 / N; const c = CH[(i + (+process.env.SKIP || 0)) * 97 % 7]; who[c] = (who[c] || 0) + (o.dead > .005 ? 7 / N : 0); }
    console.log(n.padEnd(8), 'any war', (((end.war || 0) + (end.stopped || 0) + (end.partial || 0)) * 100).toFixed(0) + '%', Object.entries(end).map(([k, x]) => k + ' ' + (x * 100).toFixed(0)).join(' '), '| war by successor', Object.entries(who).map(([k, x]) => k + ' ' + (x * 100).toFixed(0)).join(' '), '| danger', Object.entries(dz).map(([k, x]) => k + ' ' + x.toFixed(1)).join(' '), '| 1991:', Object.entries(pt).map(([k, x]) => k + ' ' + x.toFixed(1)).join(' '), '| trust91', T.toFixed(0), 'stars', st.toFixed(1)); } }
