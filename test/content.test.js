import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readFileSync } from 'node:fs';
import { ARTICLES } from '../src/content/articles.js'; import { EVENTS, LATER } from '../src/content/events.js'; import { UNIT, LANDMARKS, GLOSSARY, SOURCES, ENDINGS, FACTOR, REAL_END } from '../src/content/world.js';
import { EVENTS2, LATER2, NEWS2 } from '../src/content/events2.js'; import { CHAR, VOICE2, LEADS, ENDING2, REAL_END2 } from '../src/content/world2.js';
import { S } from '../src/strings.js'; import * as E from '../src/engine.js';
const all = [...ARTICLES, ...EVENTS, ...EVENTS2], map = JSON.parse(readFileSync('data/map.json')), bg = JSON.parse(readFileSync('data/scenes.json'));
const pair = (p, w) => assert.ok(Array.isArray(p) && p.length === 2 && p.every(x => typeof x === 'string' && x.trim()), 'missing translation: ' + w);
const perks = new Set(Object.values(E.CHARS).map(c => c.perk));
const fxOf = (o, s) => typeof o.fx === 'function' ? o.fx(s) : o.fx || {};
const known = new Set([...Object.keys(E.newGame().vars), 'prep', 'open', 'grudge', 'influence', 'infl', 'fear', 'all', ...E.UNITS, 'flag', 'map', 'later', 'line']);
test('every string exists in both languages', () => { for (const k in S) pair(S[k], k); for (const k in LATER) pair(LATER[k], k); for (const k in FACTOR) FACTOR[k].forEach(p => pair(p, k)); pair(REAL_END, 'REAL_END');
  for (const k in UNIT) for (const f of ['name', 'full', 'blurb', 'says']) pair(UNIT[k][f], k + f); for (const l of LANDMARKS) pair(l.name, l.spr); for (const k in GLOSSARY) assert.equal(GLOSSARY[k].filter(Boolean).length, 4, k); });
test('chapter 2 texts are complete', () => { for (const o of [LATER2, NEWS2, ENDING2]) for (const k in o) pair(o[k], k); pair(REAL_END2, 'end'); assert.deepEqual(Object.keys(CHAR), Object.keys(E.CHARS));
  for (const k in CHAR) for (const f of ['role', 'who', 'plus', 'minus', 'fate']) pair(CHAR[k][f], k + f); for (const u of E.UNITS) { pair(VOICE2[u].blurb, u); pair(VOICE2[u].says, u); assert.ok(LEADS[u].every((x, i, a) => !i || x[0] > a[i - 1][0]), u); }
  for (const o of [E.ACTIONS2, E.FEDERAL2]) for (const k in o) { const p = o === E.ACTIONS2 ? ['a_', 'ad_'] : ['f_', 'fd_']; for (const x of p) assert.ok(S[x + k], x + k); }
  for (const e of EVENTS2) { assert.equal(e.ch, 2, e.id); for (const o of e.options) for (const fx of [fxOf(o, { flags: { target: 'ba' } })]) for (const l of [].concat(fx.later || [])) assert.ok(LATER2[l.id], 'later ' + l.id); } });
test('ids are unique', () => assert.equal(new Set(all.map(e => e.id)).size, all.length));
for (const e of all) test('content: ' + e.id, () => {
  for (const f of ['title', 'text', 'real']) pair(e[f], e.id + '.' + f); if (e.date) pair(e.date, 'date'); if (e.note) pair(e.note, 'note');
  assert.ok(['documented', 'disputed', 'counterfactual'].includes(e.st)); assert.ok(e.src.length); for (const k of e.src) assert.ok(SOURCES[k], 'unknown source ' + k);
  assert.ok(bg[e.scene] && existsSync(`assets/scenes/${e.scene}.webp`), 'scene ' + e.scene); assert.ok(e.options.length >= 2); assert.ok(e.options.some(o => !o.cost), 'needs a free option');
  if (e.st !== 'counterfactual') assert.equal(e.options.filter(o => o.hist).length, 1, 'exactly one historical option'); assert.equal(e.turn === undefined, !!e.cond);
  const s = E.newGame(); s.flags.target = 'ba';
  for (const o of e.options) { pair(o.t, 'option'); if (o.out) pair(o.out, 'out'); if (o.d) pair(o.d, 'd'); if (o.vote || o.check) assert.ok(o.fail, 'no fail branch'); if (o.check) { pair(o.check.need, 'need'); pair(o.lost, 'lost'); } for (const g of [].concat(o.good || [])) assert.ok(perks.has(g), 'perk ' + g);
    for (const fx of [fxOf(o, s), o.fail || {}]) { for (const k in fx) assert.ok(known.has(k), `unknown effect ${k}`); for (const m of fx.map || []) { assert.ok(map.sprites[m.spr], 'sprite ' + m.spr); assert.ok(map.places[m.at] || UNIT[m.at], 'place ' + m.at); } for (const l of [].concat(fx.later || [])) assert.ok(l.in > 0); } }
  for (const k in e.as || {}) { assert.ok(E.CHARS[k], k); pair(e.as[k], 'as'); }
  for (const t of [...Object.values(e.as || {}).flat(), ...e.options.flatMap(o => [...o.t, ...o.out]), ...e.text, ...e.real, ...(e.note || [])]) for (const m of t.matchAll(/\{(\w+)\|/g)) assert.ok(GLOSSARY[m[1]], 'glossary ' + m[1]);
});
test('files the map and music need exist', () => {
  for (const k in map.sprites) assert.ok(existsSync(`assets/sprites/${k}.png`), k); for (const l of LANDMARKS) { assert.ok(map.sprites[l.spr], l.spr); assert.ok(map.places[l.at], l.at); }
  for (const k in UNIT) { assert.ok(map.places[UNIT[k].at]); UNIT[k].sites.forEach((p, i) => { assert.ok(map.places[p], p); assert.ok(map.sprites[UNIT[k].build[i]]); }); }
  for (const k of Object.keys(JSON.parse(readFileSync('assets/music/loops.json')))) assert.ok(existsSync(`assets/music/${k}.mp3`), k); for (const k in ENDINGS) { pair(ENDINGS[k].t, k); pair(ENDINGS[k].x, k); assert.ok(bg[ENDINGS[k].scene]); }
});
test('every cause named by the model has words for both directions', () => { const s = E.newGame(); Object.assign(s.consti, { veto: 'full', bank: 'republics' }); for (const f of E.project(s, 10).factors) assert.equal(FACTOR[f.k]?.length, 2, f.k); E.startSecond(s, 'jasna'); for (const f of E.project(s, 10).factors) assert.equal(FACTOR[f.k]?.length, 2, f.k); });
