import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readFileSync } from 'node:fs';
import { ARTICLES } from '../src/content/articles.js'; import { EVENTS, LATER } from '../src/content/events.js'; import { UNIT, LANDMARKS, GLOSSARY, SOURCES, ENDINGS, FACTOR, REAL_END } from '../src/content/world.js';
import { EVENTS2, LATER2, NEWS2 } from '../src/content/events2.js'; import { CHAR, VOICE2, LEADS, ENDING2, REAL_END2 } from '../src/content/world2.js';
import { EVENTS3, LATER3, NEWS3 } from '../src/content/events3.js'; import { LEADS3, VOICE3, DANGER, ENDING3, REAL_END3, SOURCES3 } from '../src/content/world3.js';
import { S } from '../src/strings.js'; import { SCENE_FX, moves } from '../src/fx.js'; import * as E from '../src/engine.js';
const all = [...ARTICLES, ...EVENTS, ...EVENTS2, ...EVENTS3], map = JSON.parse(readFileSync('data/map.json')), bg = JSON.parse(readFileSync('data/scenes.json'));
const pair = (p, w) => assert.ok(Array.isArray(p) && p.length === 2 && p.every(x => typeof x === 'string' && x.trim()), 'missing translation: ' + w);
const ROLES = ['inside', 'between', 'outside'];
const perks = new Set(Object.values(E.CHARS).map(c => c.perk));
const fxOf = (o, s) => typeof o.fx === 'function' ? o.fx(s) : o.fx || {};
const known = new Set([...Object.keys(E.newGame().vars), 'prep', 'open', 'grudge', 'influence', 'infl', 'fear', 'all', ...E.UNITS, 'flag', 'map', 'later', 'line', 'arms', 'deal', 'truth', 'war', 'end', 'dead', 'fled', 'leave', 'role']);
test('every string exists in both languages', () => { for (const k in S) pair(S[k], k); for (const k in LATER) pair(LATER[k], k); for (const k in FACTOR) FACTOR[k].forEach(p => pair(p, k)); pair(REAL_END, 'REAL_END');
  for (const k in UNIT) for (const f of ['name', 'full', 'blurb', 'says']) pair(UNIT[k][f], k + f); for (const l of LANDMARKS) pair(l.name, l.spr); for (const k in GLOSSARY) assert.equal(GLOSSARY[k].filter(Boolean).length, 4, k); });
test('chapter 2 texts are complete', () => { for (const o of [LATER2, NEWS2, ENDING2]) for (const k in o) pair(o[k], k); pair(REAL_END2, 'end'); assert.deepEqual(Object.keys(CHAR), Object.keys(E.CHARS));
  for (const k in CHAR) for (const f of ['role', 'who', 'plus', 'minus', 'fate']) pair(CHAR[k][f], k + f); for (const u of E.UNITS) { pair(VOICE2[u].blurb, u); pair(VOICE2[u].says, u); assert.ok(LEADS[u].every((x, i, a) => !i || x[0] > a[i - 1][0]), u); }
  for (const o of [E.ACTIONS2, E.FEDERAL2]) for (const k in o) { const p = o === E.ACTIONS2 ? ['a_', 'ad_'] : ['f_', 'fd_']; for (const x of p) assert.ok(S[x + k], x + k); }
  for (const e of EVENTS2) { assert.equal(e.ch, 2, e.id); for (const o of e.options) for (const fx of [fxOf(o, { flags: { target: 'ba' } })]) for (const l of [].concat(fx.later || [])) assert.ok(LATER2[l.id], 'later ' + l.id); } });
test('chapter 3 texts are complete', () => { for (const o of [LATER3, DANGER]) for (const k in o) pair(o[k], k); for (const k in NEWS3) for (const v in NEWS3[k]) { assert.ok(['x', 'calm', 'war'].includes(v), v); pair(NEWS3[k][v], 'news ' + k); }
  for (const k in ENDING3) { pair(ENDING3[k].t, k); pair(ENDING3[k].x, k); assert.ok(bg[ENDING3[k].scene], k); } pair(REAL_END3, 'end');
  for (const u of E.UNITS) { pair(VOICE3[u].blurb, u); pair(VOICE3[u].says, u); assert.ok(LEADS3[u][0][0] <= E.CH3 && LEADS3[u].every((x, i, a) => !i || x[0] > a[i - 1][0]), u); }
  for (const o of [E.ACTIONS3, E.ACTIONS_OUT, E.ACTIONS_WAR]) for (const k in o) assert.ok(S['a_' + k] && S['ad_' + k], k); for (const o of [E.FEDERAL3, E.FEDERAL4]) for (const k in o) assert.ok(S['f_' + k] && S['fd_' + k], k);
  for (const k in SOURCES3) { assert.ok(['c', 'r', 'b'].includes(SOURCES3[k][0]), k); if (SOURCES3[k][2]) assert.doesNotThrow(() => new URL(SOURCES3[k][2]), k); }
  for (const e of EVENTS3) { assert.equal(e.ch, 3, e.id); for (const o of e.options) for (const l of [].concat(fxOf(o, { flags: { target: 'ba' }, war: {}, units: E.newGame().units, latent: {}, vars: E.newGame().vars, toll: {} }).later || [])) assert.ok(LATER3[l.id], 'later ' + l.id); } });
test('genocide is called genocide, and the gravest events carry no score', () => { const e = EVENTS3.find(x => x.id === 'srebrenica95'); assert.match(e.real[0], /genocide/); assert.match(e.real[1], /genocid/); assert.match(REAL_END3[0], /genocide/); assert.match(REAL_END3[1], /genocid/);
  for (const id of ['vukovar91', 'camps92', 'srebrenica95', 'storm95', 'expelled99']) assert.ok(EVENTS3.find(x => x.id === id).solemn, id); });
test('ids are unique', () => assert.equal(new Set(all.map(e => e.id)).size, all.length));
for (const e of all) test('content: ' + e.id, () => {
  for (const f of ['title', 'text', 'real']) pair(e[f], e.id + '.' + f); if (e.date) pair(e.date, 'date'); if (e.note) pair(e.note, 'note');
  assert.ok(['documented', 'disputed', 'counterfactual'].includes(e.st)); assert.ok(e.src.length); for (const k of e.src) assert.ok(SOURCES[k], 'unknown source ' + k);
  assert.ok(bg[e.scene] && existsSync(`assets/scenes/${e.scene}.webp`), 'scene ' + e.scene); assert.ok(e.options.length >= 2); assert.ok(e.options.some(o => !o.cost), 'needs a free option');
  if (e.st !== 'counterfactual') assert.equal(e.options.filter(o => o.hist).length, 1, 'exactly one historical option'); assert.equal(e.turn === undefined, !!e.cond);
  const s = E.newGame(); s.flags.target = 'ba'; if (e.ch === 3) { s.ch = 3; s.war = {}; s.toll = { dead: 0, fled: 0 }; Object.assign(s.latent, { arms: 5, deal: 5, truth: 0 }); } if (e.alt) { pair(e.alt.text, 'alt'); assert.equal(typeof e.alt.if, 'function'); }
  for (const o of e.options) { pair(o.t, 'option'); if (o.out) pair(o.out, 'out'); if (o.d) pair(o.d, 'd'); if (o.vote || o.check) assert.ok(o.fail, 'no fail branch'); if (o.check) { pair(o.check.need, 'need'); pair(o.lost, 'lost'); } for (const g of [].concat(o.good || [])) assert.ok(perks.has(g) || ROLES.includes(g), 'perk ' + g);
    for (const fx of [fxOf(o, s), o.fail || {}]) { for (const k in fx) assert.ok(known.has(k), `unknown effect ${k}`); for (const m of fx.map || []) { assert.ok(map.sprites[m.spr], 'sprite ' + m.spr); assert.ok(map.places[m.at] || UNIT[m.at], 'place ' + m.at); } for (const l of [].concat(fx.later || [])) assert.ok(l.in > 0); } }
  for (const k in e.as || {}) { assert.ok(E.CHARS[k], k); pair(e.as[k], 'as'); }
  for (const t of [...Object.values(e.as || {}).flat(), ...e.options.flatMap(o => [...o.t, ...o.out]), ...e.text, ...(e.alt?.text || []), ...e.real, ...(e.note || [])]) for (const m of t.matchAll(/\{(\w+)\|/g)) assert.ok(GLOSSARY[m[1]], 'glossary ' + m[1]);
});
test('files the map and music need exist', () => {
  for (const k in map.sprites) assert.ok(existsSync(`assets/sprites/${k}.png`), k); for (const l of LANDMARKS) { assert.ok(map.sprites[l.spr], l.spr); assert.ok(map.places[l.at], l.at); }
  for (const k in UNIT) { assert.ok(map.places[UNIT[k].at]); UNIT[k].sites.forEach((p, i) => { assert.ok(map.places[p], p); assert.ok(map.sprites[UNIT[k].build[i]]); }); }
  for (const k of Object.keys(JSON.parse(readFileSync('assets/music/loops.json')))) assert.ok(existsSync(`assets/music/${k}.mp3`), k);
  for (const k of Object.keys(JSON.parse(readFileSync('assets/sound/loops.json')))) assert.ok(existsSync(`assets/sound/${k}.mp3`), k); for (const k of ['click', 'stamp', 'paper', 'good', 'bad', 'turn', 'phone', 'type']) assert.ok(existsSync(`assets/sound/fx_${k}.mp3`), k); for (const k of ['map', 'map_winter', 'map_autumn']) assert.ok(existsSync(`assets/map/${k}.webp`), k);
  for (const k in ENDINGS) { pair(ENDINGS[k].t, k); pair(ENDINGS[k].x, k); assert.ok(bg[ENDINGS[k].scene]); }
});
test('every cause named by the model has words for both directions', () => { const s = E.newGame(); Object.assign(s.consti, { veto: 'full', bank: 'republics' }); for (const f of E.project(s, 10).factors) assert.equal(FACTOR[f.k]?.length, 2, f.k); E.startSecond(s, 'jasna'); for (const f of E.project(s, 10).factors) assert.equal(FACTOR[f.k]?.length, 2, f.k); });
test('pictures of the gravest events do not move, apart from candle light', () => { for (const e of all.filter(e => e.solemn)) assert.ok(!moves(e.scene, e.solemn) || e.scene === 'candles', `${e.id}: ${e.scene}`); for (const k in SCENE_FX) assert.ok(bg[k], k); assert.equal((readFileSync('src/main.js', 'utf8').match(/scene\(e\.scene\)/g) || []).length, 0); });

test('no note in chapter 3 rests on an unconfirmed claim, and every source is used', () => {
  const all = JSON.stringify(EVENTS3);
  assert.ok(!/general knowledge|not confirmed in|iz opšteg znanja|nije potvrđen/.test(all));
  const used = new Set(EVENTS3.flatMap(e => e.src));
  for (const k of ['siol90', 'gaspari', 'wpplitvice', 'upipanic', 'ictyhalil', 'unhcrba', 'wpedu96', 'wpalb97', 'ictysain', 'wpbataj', 'alisic']) assert.ok(used.has(k) && SOURCES3[k], k);
});
test('no note in chapters 1 and 2 rests on an unconfirmed claim, and their added sources are used', () => {
  const early = [...EVENTS, ...EVENTS2], used = new Set(early.flatMap(e => e.src));
  assert.ok(!/general knowledge|general accounts|not verified|not checked|opštih prikaza|nije provereno|nisu proverene/.test(JSON.stringify(early)));
  for (const k of ['nikolictito', 'dodis83', 'nzz83', 'selinic', 'guard88', 'labin87', 'strikes87', 'borovo88', 'wpbob']) assert.ok(used.has(k) && SOURCES[k], k);
  const ks = LEADS.ks.filter(([t]) => t <= E.turnOf(1985, 1)).at(-1); assert.equal(ks[1], 'Svetislav Dolašević');
});
test('every tune named in the game exists, and they take turns', async () => { const { next } = await import('../src/audio.js'), { readFileSync } = await import('node:fs'), src = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), loops = JSON.parse(readFileSync(new URL('../assets/music/loops.json', import.meta.url))); const line = src.match(/const theme = .*/)[0], names = [...line.matchAll(/'([a-z-]+)'/g)].map(m => m[1]); assert.ok(names.length > 8); for (const n of names) assert.ok(loops[n], n); assert.equal(next(['a', 'b']), 'a'); assert.equal(next(['a', 'b'], 'a'), 'b'); assert.equal(next(['a', 'b'], 'b'), 'a'); });
