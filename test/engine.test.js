import test from 'node:test'; import assert from 'node:assert/strict'; import * as E from '../src/engine.js'; import { ARTICLES } from '../src/content/articles.js'; import { EVENTS } from '../src/content/events.js';
const all = [...ARTICLES, ...EVENTS], by = Object.fromEntries(all.map(e => [e.id, e]));
function run(seed, pick, turn = () => {}) { const s = E.newGame(seed), r = { rng: seed };
  while (s.turn < E.LAST_TURN) { for (const id of E.due(s, all)) { const ev = by[id]; if (ev.target) s.flags.target = ev.target(s); if (!E.choose(s, ev, pick(ev, r))) assert.ok(E.choose(s, ev, ev.options.findIndex(o => !o.cost)), id); } turn(s); E.endQuarter(s);
    for (const k in s.vars) assert.ok(Number.isFinite(s.vars[k]) && s.vars[k] >= 0, k); for (const u of E.UNITS) for (const f of ['trust', 'tension', 'dev']) assert.ok(s.units[u][f] >= 0 && s.units[u][f] <= 100, u + f); assert.ok(s.influence >= 0 && s.influence <= 10); }
  return s; }
const historical = e => Math.max(0, e.options.findIndex(o => o.hist)), any = (e, r) => Math.floor(E.rand(r) * e.options.length), avg = (n, f) => Array.from({ length: n }, (_, i) => f(i * 97 + 1)).reduce((a, b) => a + b) / n;
test('the calendar runs from summer 1973 to spring 1980', () => { assert.deepEqual(E.when(0), { year: 1973, q: 3 }); assert.deepEqual(E.when(E.LAST_TURN), { year: 1980, q: 2 }); });
test('same seed and choices give the same game', () => assert.deepEqual(run(5, any), run(5, any)));
test('random games never leave valid ranges', () => { for (let i = 1; i <= 60; i++) run(i, any); });
test('historical choices reproduce roughly the real debt', () => { const d = avg(12, i => run(i, historical).vars.debt); assert.ok(d > 16 && d < 22, String(d)); });
test('historical choices usually end badly, and not with certainty', () => { const w = avg(12, i => E.project(run(i, historical), 300).warRisk); assert.ok(w > .6 && w < .95, String(w)); });
test('repression alone does not save the country', () => { const w = avg(12, i => E.project(run(i, historical, s => E.act(s, 'crack', E.UNITS.slice().sort((a, b) => s.units[b].tension - s.units[a].tension)[0])), 300).warRisk); assert.ok(w > .75, String(w)); });
test('the constitution decides who can block', () => { const s = E.newGame(); for (const u of E.UNITS) s.units[u].trust = 70; s.units.hr.trust = 20; for (const [v, ok] of [['full', false], ['qualified', true], ['fed', true]]) { s.consti.veto = v; assert.equal(E.vote(s).pass, ok, v); } });
test('effects given as a function are applied', () => { const s = E.newGame(), t = s.vars.debt; E.apply(s, x => ({ debt: x.vars.debt })); assert.equal(s.vars.debt, t * 2); });
test('outcome shares sum to one', () => { const o = E.project(run(3, any)).out; assert.ok(Math.abs(Object.values(o).reduce((a, b) => a + b) - 1) < 1e-9); });
