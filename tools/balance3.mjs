// Chapter 3 (1988-2000): fixed styles, what became of the country. node tools/balance3.mjs [hist|careful|cautious|random|peace ...]
import * as E from '../src/engine.js'; import { EVENTS } from '../src/content/events.js'; import { ARTICLES } from '../src/content/articles.js'; import { EVENTS2 } from '../src/content/events2.js'; import { EVENTS3 } from '../src/content/events3.js';
export const all = [...ARTICLES, ...EVENTS, ...EVENTS2, ...EVENTS3], by = Object.fromEntries(all.map(e => [e.id, e])), CH = Object.keys(E.CHARS);
const sorted = (s, f, d) => E.UNITS.slice().sort((a, b) => d * (s.units[a][f] - s.units[b][f])), hot = s => sorted(s, 'tension', -1), wars = s => Object.keys(s.war).sort((a, b) => s.war[b] - s.war[a]);
const hist = (s, e) => { const i = e.options.findIndex(o => o.hist); return i < 0 ? e.options.findIndex(o => !o.cost) : i; };
// "careful": only what the player sees. Prefers options whose visible hints look best; respects printed conditions.
const G = { standard: 1, debt: -6, unity: .4, legit: 1, west: .3, jna: .3, prep: 4, open: 2, infl: -.03, fear: -7, arms: -7, deal: 6, truth: 2, fled: -.05, dead: -6 };
const careful = (s, e) => { let b = 0, bv = -1e9; e.options.forEach((o, i) => { if (E.price(s, o) > s.influence || o.vote && !E.vote(s).pass || o.check && !o.check.ok(s)) return; const fx = typeof o.fx === 'function' ? o.fx(s) : o.fx; let v = -E.price(s, o) * 1.2; for (const k in fx) { if (G[k]) v += G[k] * fx[k]; else if (k === 'war') for (const w in fx.war) v -= 8 * fx.war[w]; else if (k === 'all') v += 3 * ((fx.all.trust || 0) - (fx.all.tension || 0) * .5); else if (E.UNITS.includes(k)) v += ((fx[k].trust || 0) - (fx[k].tension || 0) * .5) * .5; } if (v > bv) { bv = v; b = i; } }); return b; };
const usable = (s, f) => s.influence >= 3 && E.fed(s, f);
export const STYLES = {
  hist: { pick: hist, turn() {} },
  random: { pick: (s, e, r) => Math.floor(E.rand(r) * e.options.length), turn(s, r) { for (let k = 0; k < 2; k++) { const u = E.UNITS[Math.floor(E.rand(r) * 8)], a = Object.keys(E.actions(s, u)); E.act(s, a[Math.floor(E.rand(r) * a.length)], u); } const f = Object.keys(E.federal(s)); E.fed(s, f[Math.floor(E.rand(r) * f.length)]); } },
  // reads the texts, spends what is left on whoever is unhappiest, does not study the danger meter
  careful: { pick: careful, turn(s) { if (wars(s)[0] && s.influence >= 2) E.act(s, 'truce', wars(s)[0]); if (s.influence >= 3) E.act(s, 'talks', sorted(s, 'trust', 1).find(u => !E.atWar(s, u))); if (s.influence >= 5) E.fed(s, 'reform'); } },
  // works against the danger meter every turn: negotiations, weapons, neighbours
  peace: { pick: careful, turn(s) { for (const w of wars(s)) E.act(s, 'truce', w); usable(s, E.gone(s) ? 'conference' : 'deal'); usable(s, 'disarm'); usable(s, 'common'); for (const u of hot(s)) if (s.influence >= 3 && !E.atWar(s, u)) E.act(s, 'guard', u); } },
};
const talks = s => E.act(s, 'talks', sorted(s, 'trust', 1)[0]);
export function base(seed, good, ch) {
  if (!good) return E.startThird(E.historical2(seed, all, ch));
  const s = E.newGame(seed), step = () => { for (const id of E.due(s, all)) { const e = by[id]; if (e.target) s.flags.target = e.target(s); if (!E.choose(s, e, careful(s, e))) E.choose(s, e, e.options.findIndex(o => !o.cost)); } };
  while (s.turn < E.LAST_TURN) { step(); if (s.turn > 3 && s.line === 'borrow') E.setLine(s, 'balanced'); if (s.influence > 3) talks(s); if (s.influence > 5) E.fed(s, 'successors'); E.endQuarter(s); } step(); s.over = true;
  E.startSecond(s, ch); while (s.turn < E.END2) { step(); if (s.influence >= 5) E.fed(s, 'reform'); if (s.influence >= 4) E.fed(s, 'common'); if (s.influence >= 3) talks(s); if (s.line === 'borrow') E.setLine(s, 'balanced'); E.endQuarter(s); } step(); s.over = true; return E.startThird(s);
}
export function play(s, p, seed, each) {
  const r = { rng: seed * 31 >>> 0 };
  for (;;) { for (const id of E.due(s, all)) { const e = by[id]; if (e.target) s.flags.target = e.target(s); if (!E.choose(s, e, p.pick(s, e, r))) E.choose(s, e, e.options.findIndex(o => !o.cost)); } each?.(s); if (s.turn >= E.END3 - 1) break; p.turn(s, r); E.endQuarter(s); }
  E.endQuarter(s); s.over = true; return s;
}
if (process.argv[1].endsWith('balance3.mjs')) for (const good of [0, 1]) for (const n of process.argv[2] ? process.argv.slice(2) : Object.keys(STYLES)) {
  const N = 42, tot = {}, v = {}, dead = [], add = (k, x) => v[k] = (v[k] || 0) + x / N, dz = {};
  for (let i = 1; i <= N; i++) { const s = play(base(i * 97, good, CH[i % 7]), STYLES[n], i * 97, x => { if ([45, 54, 58, 61, 75].includes(x.turn)) dz[x.turn] = (dz[x.turn] || 0) + E.danger(x, x.turn < 59 ? 'hr' : x.turn < 65 ? 'ba' : 'ks').v / N; }), o = E.outcome(s); tot[o.ending] = (tot[o.ending] || 0) + 1 / N; dead.push(o.dead); add('dead', o.dead); add('fled', o.fled); for (const k of ['hr', 'ba', 'ks']) add('W' + k, s.done.some(d => d === { hr: 'june91', ba: 'april92', ks: 'drenica98' }[k]) ? 1 : 0); for (const k in s.vars) add(k, s.vars[k]); for (const k of ['fear', 'arms', 'deal', 'truth', 'open']) add(k, s.latent[k]); add('ev', s.done.length); add('inf', s.influence); }
  dead.sort((a, b) => a - b); console.log(good ? 'played well before' : 'history before', '|', n, '|', Object.entries(tot).map(([k, x]) => k + ' ' + x.toFixed(2)).join(' '), `| dead ${dead[0].toFixed(1)}-${dead[N >> 1].toFixed(1)}-${dead.at(-1).toFixed(1)} | danger`, Object.entries(dz).map(([k, x]) => k + ':' + x.toFixed(1)).join(' '), '|', Object.entries(v).map(([k, x]) => k + ' ' + x.toFixed(1)).join(' '));
}
