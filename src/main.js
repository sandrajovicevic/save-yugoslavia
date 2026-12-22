import * as E from './engine.js';
import { ARTICLES } from './content/articles.js'; import { EVENTS, LATER } from './content/events.js';
import { UNIT, GLOSSARY, SOURCES, BOOKS, ENDINGS, REAL_END, FACTOR } from './content/world.js';
import { EVENTS2, LATER2, NEWS2 } from './content/events2.js'; import { LEADS, VOICE2, CHAR, ENDING2, REAL_END2 } from './content/world2.js';
import { S } from './strings.js'; import { GameMap } from './map.js'; import * as A from './audio.js';

const ALL = [...ARTICLES, ...EVENTS, ...EVENTS2], BY = Object.fromEntries(ALL.map(e => [e.id, e])), $ = q => document.querySelector(q);
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
let L = (store.get('sy-lang') ?? ((navigator.language || '').match(/^(sr|hr|bs|sh|cnr)/) ? 'sh' : 'en')) === 'sh' ? 1 : 0;
let s = null, sel = null, tab = 'unit', mode = 'map', sheet = false, map = null, bg = {}, back = null;
const tr = k => S[k]?.[L] ?? k, esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const rich = (t, u) => esc(u ? t.replaceAll('{u}', UNIT[u].name[L]) : t).replace(/\{(\w+)\|([^}]+)\}/g, (_, k, l) => `<button class="gl" data-gl="${k}">${l}</button>`);
const plain = t => t.replace(/\{\w+\|([^}]+)\}/g, '$1'), num = (x, d = 1) => x.toFixed(d).replace('.', L ? ',' : '.'), stars = n => '★'.repeat(n);
const SEASON = [['Winter', 'Zima'], ['Spring', 'Proleće'], ['Summer', 'Leto'], ['Autumn', 'Jesen']];
const date = t => { const w = E.when(t); if (w.half) return `${S['half' + w.half][L]} ${w.year}${L ? '.' : ''}`; return `${SEASON[w.q - 1][L]} ${w.year}${L ? '.' : ''}`; };
const save = () => { if (s) store.set('sy-save', JSON.stringify(s)); };
const two = () => s?.ch === 2, lead = u => two() ? LEADS[u].filter(x => x[0] <= s.turn).at(-1)[1] : UNIT[u].lead, theme = () => two() ? (s.turn >= E.YEARLY ? 'restrikcije' : 'novi-val') : 'petoletka';
const starsOf = x => { const p = E.price(s, x); return x.cost ? `<em title="${tr('influence')}">${stars(p)}${p < x.cost ? `<s title="${tr('saves')} ${esc(CHAR[s.char].name)}">★</s>` : ''}</em>` : ''; };
const saved = () => { try { const x = JSON.parse(store.get('sy-save')); return x?.v === 1 && x.units?.si ? x : null; } catch { return null; } };

// ---------- effects as readable chips. good: +1 when a rise is welcome, -1 when it is not, 0 neutral
const GOOD = { standard: 1, debt: -1, unity: 1, jna: 1, legit: 1, east: 1, west: 1, prep: 1, open: 1, grudge: -1, trust: 1, tension: -1, dev: 1, infl: -1, fear: -1 };
function chip(d) {
  const good = d.x * GOOD[d.k] > 0, who = d.u ? (d.u === 'all' ? tr('everyone') : UNIT[d.u].name[L]) + ': ' : '', latent = ['prep', 'open', 'grudge', 'fear'].includes(d.k), name = tr(d.u ? 's_' + d.k : d.k === 'prep' && two() ? 'prep2' : d.k);
  const v = latent ? (d.x > 0 ? '▲' : '▼') : d.k === 'debt' ? `${d.x > 0 ? '+' : '−'}${num(Math.abs(d.x))}` : `${d.x > 0 ? '+' : '−'}${Math.max(1, Math.round(Math.abs(d.x)))}${d.k === 'infl' ? ' %' : ''}`;
  return `<li class="${good ? 'up' : 'down'}">${esc(who)}${esc(who ? name : name)} <b>${v}</b></li>`;
}
function chips(d) { const big = d.slice().sort((a, b) => (a.u ? 1 : 0) - (b.u ? 1 : 0)); return `<ul class="chips">${big.map(chip).join('')}</ul>`; }
// Before choosing: directions only, never numbers; stored-up resentment is deliberately not announced.
function hint(o) {
  const fx = typeof o.fx === 'function' ? o.fx(s) : o.fx || {}, out = [], yes = [], no = [];
  for (const k in fx) { if (k === 'all') { for (const f in fx.all) out.push([tr('everyone') + ': ' + tr('s_' + f), fx.all[f], GOOD[f]]); }
    else if (E.UNITS.includes(k)) { const w = (fx[k].trust || 0) - (fx[k].tension || 0) * .5; if (w > 0) yes.push(UNIT[k].name[L]); else if (w < 0) no.push(UNIT[k].name[L]); }
    else if (GOOD[k] && k !== 'grudge') out.push([tr(k === 'prep' && two() ? 'prep2' : k), fx[k], GOOD[k]]); }
  return (out.length ? `<span class="hints">${out.map(([n, x, g]) => `<i class="${x * g > 0 ? 'up' : 'down'}">${esc(n)} ${x > 0 ? '▲' : '▼'}</i>`).join('')}</span>` : '')
    + (yes.length ? `<span class="sides"><b>${tr('for')}:</b> ${esc(yes.join(', '))}</span>` : '') + (no.length ? `<span class="sides"><b>${tr('against')}:</b> ${esc(no.join(', '))}</span>` : '');
}
const scene = n => `<div class="scene" style="background-color:${bg[n]}"><img src="assets/scenes/${n}.webp" alt="" width="960" height="640"></div>`;
const srcs = e => `<ul class="srcs">${(e.src || []).map(k => SOURCES[k]).filter(Boolean).map(x => `<li>${x[2] ? `<a href="${esc(x[2])}" target="_blank" rel="noopener">${esc(x[1])}</a>` : esc(x[1])}</li>`).join('')}</ul>`;
const history = e => `<p>${rich(e.real[L])}</p>${e.note ? `<p class="note">${rich(e.note[L])}</p>` : ''}<h4>${tr('sources')}</h4>${srcs(e)}`;

// ---------- title
function title() {
  document.body.className = 'at-title'; closeModal(); closeOver(); s = null; const sv = saved(); A.wear(0); A.play('plavi-voz');
  $('#title').innerHTML = `<img class="tscene" src="assets/scenes/title.webp" alt=""><div class="tbox"><h1>${L ? '<span>Spasi</span> <span>Jugoslaviju</span>' : '<span>Save</span> <span>Yugoslavia</span>'}</h1><p>${tr('sub')}</p>
    <nav>${sv ? `<button class="btn red" data-do="cont">${tr('cont')}<small>${sv.over ? (sv.ch === 2 ? '1988' : '1980') : date(sv.turn)}</small></button>` : ''}<button class="btn ${sv ? '' : 'red'}" data-do="new">${tr('play')}<small>1973</small></button><button class="btn two" data-do="from80">${tr('play80')}<small>${tr('play80s')}</small></button>
    <div class="row"><div class="seg" role="group" aria-label="Language / Jezik"><button data-lang="0" aria-pressed="${!L}">English</button><button data-lang="1" aria-pressed="${!!L}">Srpskohrvatski</button></div></div>
    <div class="row"><button class="btn small" data-do="archive">${tr('archive')}</button><button class="btn small" data-do="mute">${tr('music')}: ${A.isMuted() ? tr('off') : tr('on')}</button></div></nav><p class="fine">${tr('slice')}</p></div>`;
}
function setLang(i) { L = i; store.set('sy-lang', L ? 'sh' : 'en'); document.documentElement.lang = L ? 'sh-Latn' : 'en'; if (map) map.lang = L; if (s) { s.lang = L ? 'sh' : 'en'; save(); } }

// ---------- game flow
function start(state) {
  s = state; document.body.className = 'in-game'; sel = null; tab = 'fed'; sheet = false; $('#title').innerHTML = ''; draw(); map.moved = false; insets(); 
  if (s.over) return epilogue(); A.play(theme());
  if (two() && !s.flags.intro2) return intro2(); if (!s.flags.intro) return intro(); s.queue.length ? nextEvent() : (say(news()), draw());
}
function intro() {
  modal(`${scene('office')}<div class="body"><p class="kick">${date(0)}</p><h2 tabindex="-1">${tr('i_title')}</h2><p>${tr('i_text')}</p><p class="lead">${tr('i_goal')}</p><ol class="how"><li>${tr('i_1')}</li><li>${tr('i_2')}</li><li>${tr('i_3')}</li></ol><p class="fine">${tr('drama')}</p><div class="end"><button class="btn red" data-do="begin">${tr('begin')}</button></div></div>`);
}
function choosePerson() {   // who carries on after May 1980
  A.play('epilog'); modal(`${scene('eight')}<div class="body"><p class="kick">1980</p><h2 tabindex="-1">${tr('c_title')}</h2><p>${tr('c_text')}</p><div class="opts">${Object.entries(CHAR).map(([k, c]) => `<button class="opt person" data-person="${k}"><span class="ot">${esc(c.name)}<small>${c.years ? c.years : ''} <span class="stamp ${c.real ? 'documented' : 'counterfactual'}">${tr(c.real ? 'c_real' : 'c_fake')}</span></small></span><span class="od"><b>${esc(c.role[L])}</b></span><span class="od">${esc(c.who[L])}</span><span class="od up">+ ${esc(c.plus[L])}</span><span class="od down">− ${esc(c.minus[L])}</span></button>`).join('')}</div><div class="end"><button class="btn" data-do="menu">${tr('menu')}</button></div></div>`);
}
function intro2() {
  modal(`${scene('eight')}<div class="body"><p class="kick">${esc(CHAR[s.char].name)}, ${date(s.turn)}</p><h2 tabindex="-1">${tr('i2_title')}</h2><p>${tr('i2_text')}</p><p class="lead">${tr('i2_' + (s.consti.succession || 'rotation'))}</p><ul class="how"><li>${tr('i2_1')}</li><li>${tr('i2_2')}</li><li>${tr('i2_3')}</li></ul><p class="fine">${tr('drama')}</p><div class="end"><button class="btn red" data-do="begin2">${tr('begin')}</button></div></div>`);
}
function newYear() { s.over = true; save(); say(''); A.play('epilog'); modal(`${scene('tv')}<div class="body"><p class="kick">${tr('f2_date')}</p><h2 tabindex="-1">${tr('f2_title')}</h2><p class="lead">${tr('f2_text')}</p><div class="end"><button class="btn red" data-do="epi">${tr('d_go')}</button></div></div>`); }
function beginTurn(first) { s.queue = E.due(s, ALL); save(); draw(); if (s.queue.length) return nextEvent(); if (s.turn >= E.endOf(s)) return finale(); say(news()); if (!first) A.play(theme()); }
const finale = () => two() ? newYear() : death();
function nextEvent() {
  const id = s.queue[0]; if (!id) { closeModal(); A.play(theme()); if (s.turn >= E.endOf(s)) return finale(); say(news()); draw(); return; }
  const e = BY[id]; if (!e || s.done.includes(id)) { s.queue.shift(); return nextEvent(); }
  if (e.target && !s.flags.target) { s.flags.target = e.target(s); save(); } const u = s.flags.target && e.target ? s.flags.target : null;
  A.play(e.cond || ['fog', 'hospital', 'quake', 'prison', 'polje', 'kosovo', 'court'].includes(e.scene) && (two() || e.scene !== 'kosovo') ? 'sedam-osmina' : theme()); A.sfx('paper');
  const kick = e.kind === 'article' ? `${tr('article')} ${e.n} ${tr('of')} 6` : e.date ? e.date[L] : `${tr('crisis')}, ${date(s.turn)}`;
  modal(`${scene(e.scene)}<div class="body"><p class="kick">${esc(kick)}</p><h2 tabindex="-1">${rich(e.title[L], u)}</h2><p>${rich((e.as?.[s.char] || e.text)[L], u)}</p><div class="opts">${e.options.map((o, i) => {
    const poor = E.price(s, o) > s.influence, v = o.vote ? E.vote(s) : null;
    return `<button class="opt" data-opt="${i}" ${poor ? 'disabled' : ''}><span class="ot">${rich(o.t[L], u)}${starsOf(o)}</span>${o.d ? `<span class="od">${esc(plain(o.d[L]))}</span>` : ''}${v ? `<span class="od">${tr('needs')}. ${v.pass ? tr('nowyes') : `${tr('nowno')}: ${v.no.map(k => UNIT[k].name[L]).join(', ')}`}.</span>` : ''}${o.check ? `<span class="od">${esc(o.check.need[L])}. <b>${tr(o.check.ok(s) ? 'nowok' : 'nowfail')}.</b></span>` : ''}${poor ? `<span class="od bad">${tr('w_influence')}</span>` : ''}${hint(o)}</button>`; }).join('')}</div></div>`, id);
}
function pick(i) {
  const e = BY[s.queue[0]]; if (!e) return; const u = e.target ? s.flags.target : null, o = e.options[i], r = E.choose(s, e, i); if (!r) return A.sfx('bad');
  s.queue.shift(); if (e.target) s.flags.target = null; save(); draw(r.d); A.sfx('stamp'); if (r.vetoed || r.lost) A.sfx('bad');
  const fake = e.st === 'counterfactual', out = (r.lost ? o.lost : o.out)?.[L];
  modal(`${scene(e.scene)}<div class="body"><p class="kick">${esc(plain(e.title[L]))}</p><h2 tabindex="-1">${r.vetoed ? tr('vetoed') : r.lost ? tr('lost') : rich(o.t[L], u)}</h2>
    ${r.vetoed ? `<p>${tr('vetotext')} <b>${r.vetoed.map(k => `${UNIT[k].name[L]} (${lead(k)})`).join(', ')}</b>.</p><p>${tr('vetowhy')}</p>` : out ? `<p class="out">${rich(out, u)}</p>` : ''}
    ${r.d.length ? `<h3>${tr('changed')}</h3>${chips(r.d)}` : ''}
    <div class="stampbox"><span class="stamp ${e.st}">${tr(e.st)}</span>${fake ? '' : `<span>${o.hist ? tr('same') : tr('differs')}</span>`}</div>
    <details><summary>${tr('real')}</summary>${history(e)}</details><div class="end"><button class="btn red" data-do="after">${tr('go')}</button></div></div>`, e.id + '+');
}
function endTurn() {
  if (!s || s.over || s.queue.length || !$('#modal').hidden) return; const r = E.endQuarter(s); s.map = s.map.filter(m => m.until > s.turn); A.sfx('turn'); s.flags.fired = r.fired.map(f => f.id); draw(r.d); say(''); beginTurn();
}
function news() {
  const f = (s.flags.fired || []).map(id => (LATER[id] || LATER2[id])?.[L]).filter(Boolean), q = E.when(s.turn).q;
  if (two()) { if (NEWS2[s.turn]) f.push(NEWS2[s.turn][L]); return f.join(' ') || tr('quiet2'); }
  if (s.turn === 2) f.push(tr('promulg')); if (q === 2 && s.turn < E.LAST_TURN) f.push(tr('relay')); return f.join(' ') || tr(s.turn < 2 ? 'i_1' : 'quiet');
}
const say = t => { $('#ticker').textContent = t; };
function death() { s.over = true; save(); say(''); A.play('epilog'); modal(`${scene('funeral')}<div class="body"><p class="kick">${tr('d_date')}</p><h2 tabindex="-1">${tr('d_title')}</h2><p class="lead">${tr('d_text')}</p><div class="end"><button class="btn red" data-do="epi">${tr('d_go')}</button></div></div>`); }
const COL = { demo: '#1f6f78', confed: '#4c8f94', peace: '#8fb5a6', grip: '#c9a24a', partial: '#c9673a', war: '#9c1c18' };
function epilogue() {
  A.play('epilog'); const t2 = two(), C = t2 && CHAR[s.char], p = E.project(s), en = ENDINGS[p.ending], ex = t2 && ENDING2[p.ending] || en.x, no = Math.round((1 - p.warRisk) * 1000), row = k => Math.round(p.out[k] * 1000);
  const up = p.factors.filter(f => f.x > .06).slice(0, 5), dn = p.factors.filter(f => f.x < -.06).slice(0, 5), li = (f, i) => `<li>${esc(FACTOR[f.k][i][L])}</li>`;
  modal(`${scene(en.scene)}<div class="body epi"><p class="kick">${t2 ? '1988' : '1980'} → 2000</p><h2 tabindex="-1">${esc(en.t[L])}</h2><p class="lead">${esc(ex[L])}</p>
    <h3>${tr(t2 ? 'e2_head' : 'e_head')}</h3><p class="bignum"><b>${no}</b> ${tr('e_nowar')}</p>
    <table class="odds">${Object.keys(COL).map(k => `<tr><th>${tr('o_' + k)}</th><td><i style="width:${Math.max(.4, p.out[k] * 100)}%;background:${COL[k]}"></i></td><td class="n">${row(k)}</td></tr>`).join('')}</table><p class="fine">${tr(t2 ? 'e2_model' : 'e_model')}</p>
    <div class="cols"><div><h3>${tr('e_helped')}</h3><ul class="plus">${up.map(f => li(f, 0)).join('') || '<li>…</li>'}</ul></div><div><h3>${tr('e_hurt')}</h3><ul class="minus">${dn.map(f => li(f, 1)).join('') || '<li>…</li>'}</ul></div></div>
    <h3>${tr(t2 ? 'e2_yours' : 'e_yours')}</h3>${constitution()}<p>${tr(t2 ? 'e2_debt' : 'e_debt').replace('{x}', num(s.vars.debt)).replace('{i}', Math.round(s.vars.infl))}</p>
    <h3>${tr('e_real')}</h3><p>${esc((t2 ? REAL_END2 : REAL_END)[L])}</p>${C ? `<h3>${tr(C.real ? 'e2_fate' : 'e2_fake')}</h3><p>${esc(C.fate[L])}</p>` : ''}<p class="fine">${tr(t2 ? 'e2_next' : 'e_next')}</p>
    <div class="end"><button class="btn" data-do="copy">${tr('e_copy')}</button><button class="btn" data-do="archive">${tr('archive')}</button><button class="btn" data-do="menu">${tr('menu')}</button><button class="btn ${t2 ? 'red' : ''}" data-do="new">${tr('e_again')}</button>${t2 ? '' : `<button class="btn red" data-do="person">${tr('cont80')}</button>`}</div></div>`);
}
const constitution = () => `<ul class="consti">${ARTICLES.map(a => { const l = s.log.find(x => x.id === a.id); return l ? `<li><span>${esc(a.title[L])}</span> <b>${esc(a.options[l.i].t[L])}</b>${a.options[l.i].hist ? ` <i>${tr('e_asin')}</i>` : ''}</li>` : ''; }).join('')}${s.log.filter(l => l.id === 'amend87' && !l.vetoed && BY.amend87.options[l.i].set).map(l => `<li><span>${tr('amended')}</span> <b>${esc(BY.amend87.options[l.i].t[L])}</b></li>`).join('')}</ul>`;

// ---------- interface around the map
const G = [['standard', 'std'], ['debt'], ['unity'], ['jna'], ['legit'], ['east'], ['west']];
function draw(d) {
  if (!s) return; const v = s.vars, dd = {}; for (const x of d || []) if (!x.u) dd[x.k] = x.x;
  $('#hud').innerHTML = `<button class="plaque" data-do="menu" title="${tr('menu')}"><b>${date(s.turn)}</b><small>${Math.max(0, E.endOf(s) - s.turn)} ${tr(two() ? 'left2' : 'left')}</small></button>
    <div class="infl" title="${tr('influence')}"><small>${tr('influence')}</small><span role="img" aria-label="${Math.floor(s.influence)}">${Array.from({ length: 10 }, (_, i) => `<i class="${i < Math.floor(s.influence) ? 'on' : ''}">★</i>`).join('')}</span></div>
    <div class="gauges">${(two() ? [...G.slice(0, 2), ['infl'], ...G.slice(2)] : G).map(([k]) => { const debt = k === 'debt', inf = k === 'infl', p = debt ? Math.min(100, v.debt * (two() ? 3.3 : 4)) : inf ? Math.min(100, v.infl * .6) : v[k], x = dd[k] ?? 0, bad = debt ? v.debt > (two() ? 21 : 14) : inf ? v.infl > 60 : v[k] < (two() && k === 'standard' ? 34 : 38); return `<div class="g ${bad ? 'bad' : ''}"><small>${tr(k)}</small><span class="bar"><i style="width:${p}%"></i></span><b>${debt ? num(v.debt) + ' ' + tr('bn') : Math.round(v[k]) + (inf ? ' %' : '')}</b>${Math.abs(x) >= (debt ? .05 : .5) ? `<em class="${x * GOOD[k] > 0 ? 'up' : 'down'}">${x > 0 ? '▲' : '▼'}</em>` : ''}</div>`; }).join('')}</div>
    <div class="tools"><button data-do="archive" class="btn small">${tr('archive')}</button><button data-do="mute" title="${tr('music')}" class="btn small" aria-pressed="${!A.isMuted()}">♫<span> ${A.isMuted() ? tr('off') : tr('on')}</span></button></div>`;
  $('#modes').innerHTML = [['map', 'm_map'], ['trust', 's_trust'], ['tension', 's_tension'], ['dev', 's_dev']].map(([m, k]) => `<button data-mode="${m}" aria-pressed="${mode === m}">${tr(k)}</button>`).join('');
  $('#next').textContent = tr(two() && s.turn < E.YEARLY ? 'next2' : 'next'); $('#fedbtn').textContent = tr('fed'); side(); map?.set(s, sel, mode); if (map) map.lang = L; document.body.classList.toggle('sheet', sheet);
  A.wear(Math.min(1, Math.max(0, (E.maxTension(s) - 58) / 40) * .7 + Math.max(0, (v.debt - 15) / 15) * .4) * (two() ? .6 : 1) + (two() ? s.latent.fear * .05 : 0));
}
const meter = (k, v, inv) => `<div class="m"><span>${tr(k)}</span><span class="bar ${inv ? 'inv' : ''}"><i style="width:${v}%"></i></span><b>${Math.round(v)}</b></div>`;
const cmd = (attr, name, desc, x, why) => `<button class="cmd" ${attr} ${why ? 'disabled' : ''}><span class="ot">${name}${starsOf(x)}</span><span class="od">${why ? `<b>${tr('w_' + why)}</b>` : desc}</span></button>`;
function side() {
  const u = sel && s.units[sel], U = sel && UNIT[sel]; let h = `<div class="tabs"><button data-tab="unit" aria-pressed="${tab === 'unit'}">${sel ? esc(U.name[L]) : tr('unit')}</button><button data-tab="fed" aria-pressed="${tab === 'fed'}">${tr('fed')}</button><button class="x" data-do="sheet" aria-label="${tr('close')}">×</button></div><div class="in">`;
  if (tab === 'unit') { const V = two() && sel ? VOICE2[sel] : U, own = two() && sel && lead(sel) === CHAR[s.char].name; h += !sel ? `<p class="empty">${tr('pick')}</p><div class="list">${E.UNITS.map(k => `<button data-unit="${k}"><i style="background:${UNIT[k].col}"></i>${esc(UNIT[k].name[L])}<b>${Math.round(s.units[k].trust)}</b></button>`).join('')}</div>`
    : `<div class="who" style="--c:${U.col}"><p>${esc(U.full[L])}</p><p class="cap">${esc(U.cap)}</p></div>${two() ? `<p>${tr('leadnow')}: <b>${esc(lead(sel))}</b>${own ? ` (${tr('you').toLowerCase()})` : ''}${s.turn - u.ally < 4 ? ` <span class="stamp">${tr('allied')}</span>` : ''}</p>` : ''}<p>${esc(V.blurb[L])}</p><blockquote title="${tr('quote')}">${L ? '„' : '“'}${esc(V.says[L])}${L ? '“' : '”'}<cite>${two() ? '' : esc(U.lead) + ', '}<small>${two() ? '' : tr('lead').toLowerCase().replace(/\.$/, '') + '. '}${tr('quote')}.</small></cite></blockquote>${meter('trust', u.trust)}${meter('tension', u.tension, 1)}${meter('dev', u.dev)}
      <div class="cmds">${Object.keys(E.actions(s)).map(a => cmd(`data-act="${a}"`, tr('a_' + a), tr('ad_' + a), E.actions(s)[a], E.canAct(s, a, sel))).join('')}</div>`; }
  else { const lat = s.latent, pips = x => Array.from({ length: 5 }, (_, i) => `<i class="${i < Math.round(Math.max(0, Math.min(5, x))) ? 'on' : ''}"></i>`).join('');
    h += `<h3>${tr('line')}</h3><div class="seg">${['borrow', 'balanced', 'austerity'].map(l => `<button data-line="${l}" aria-pressed="${s.line === l}" ${!s.consti.succession ? 'disabled' : ''}>${tr((two() ? 'l2_' : 'l_') + l)}</button>`).join('')}</div><p class="od">${tr((two() ? 'ld2_' : 'ld_') + s.line)}</p>
      <div class="cmds">${Object.keys(E.federal(s)).map(f => cmd(`data-fed="${f}"`, tr('f_' + f), tr('fd_' + f), E.federal(s)[f], E.canFed(s, f))).join('')}</div>
      <div class="lat">${two() ? `<p><span>${tr('fear')}</span><span class="pips dark">${pips(lat.fear / 2)}</span></p>` : ''}<p><span>${tr(two() ? 'prep2' : 'prep')}</span><span class="pips">${pips(lat.prep * 1.4)}</span></p><p><span>${tr('open')}</span><span class="pips">${pips(1 + lat.open * .7)}</span></p><p><span>${tr('grudge')}</span><span class="pips dark">${pips(1 + lat.grudge * .5)}</span></p></div>${s.consti.veto ? `<h3>${tr('e_yours')}</h3>${constitution()}` : ''}`; }
  const el = $('#side'), y = el.dataset.k === tab + sel ? el.querySelector('.in')?.scrollTop : 0; el.innerHTML = h + '</div>'; el.dataset.k = tab + sel; el.querySelector('.in').scrollTop = y || 0;
}
function after(d, unit) { if (!d) return A.sfx('bad'); A.sfx('good'); save(); draw(d); const own = d.filter(x => x.u === unit && x.k !== 'dev'); own.forEach((x, i) => setTimeout(() => map.float(unit, `${tr('s_' + x.k)} ${x.x > 0 ? '+' : '−'}${Math.max(1, Math.round(Math.abs(x.x)))}`, x.x * GOOD[x.k] > 0, i), i * 120)); say(d.slice(0, 6).map(x => `${x.u && x.u !== unit ? UNIT[x.u]?.name[L] + ': ' : ''}${tr(x.u ? 's_' + x.k : x.k)} ${x.x > 0 ? '▲' : '▼'}`).join('   ')); }
function doAct(a) {
  const u = sel, d = E.act(s, a, u); if (d && a === 'invest') { const n = s.flags['inv_' + u] = (s.flags['inv_' + u] || 0) + 1, U = UNIT[u]; if (n <= U.sites.length) s.map.push({ spr: U.build[n - 1], at: U.sites[n - 1], until: 999 }); }
  after(d, u);
}
function doLine(l) { const r = E.setLine(s, l); save(); draw(); if (r.ok) { A.sfx('good'); say(`${tr('lineok')}: ${tr((two() ? 'l2_' : 'l_') + l)}. ${tr((two() ? 'ld2_' : 'ld_') + l)}`); } else { A.sfx('bad'); say(r.why === 'veto' ? `${tr('vetotext')} ${r.no.map(k => UNIT[k].name[L]).join(', ')}.` : tr('w_' + r.why)); } }

// ---------- windows
function modal(h, k) { const m = $('#modal'); m.innerHTML = `<div class="win" role="dialog" aria-modal="true">${h}</div>`; m.hidden = false; document.body.classList.add('busy'); sheet = false; document.body.classList.remove('sheet'); m.querySelector('.win').scrollTop = 0; m.querySelector('h2')?.focus({ preventScroll: true }); if (map) map.paused = false; }
function closeModal() { $('#modal').hidden = true; $('#modal').innerHTML = ''; document.body.classList.remove('busy'); }
function closeOver() { $('#over').hidden = true; $('#over').innerHTML = ''; back?.focus?.(); back = null; }
let at = 'events';
function archive(t = at) {
  at = t; const seen = s ? s.done : JSON.parse(store.get('sy-seen') || '[]'), o = $('#over'); if (o.hidden) back = document.activeElement; let h;
  if (t === 'events') h = `<p>${tr('a_status')}</p>` + ALL.map(e => seen.includes(e.id) ? `<details><summary><span class="stamp ${e.st}">${tr(e.st)}</span> ${esc(plain(e.title[L]).replace('{u}', ''))}<small>${e.date ? esc(e.date[L]) : ''}</small></summary>${history(e)}</details>` : '').join('') + (seen.length < ALL.length ? `<p class="fine">${ALL.length - seen.filter(i => BY[i]).length} × ${tr('locked')}</p>` : '');
  else if (t === 'terms') h = `<dl>${Object.values(GLOSSARY).map(g => `<dt>${esc(g[L])}</dt><dd>${esc(g[2 + L])}</dd>`).join('')}</dl>`;
  else h = `<p>${tr('a_method')}</p><p>${tr('drama')}</p><p>${tr('a_lang')}</p><h3>${tr('a_books')}</h3><ul>${BOOKS.map(b => `<li>${esc(b)}</li>`).join('')}</ul><h3>${tr('sources')}</h3><ul class="srcs">${Object.values(SOURCES).filter(x => x[0] === 'c').map(x => `<li><a href="${esc(x[2])}" target="_blank" rel="noopener">${esc(x[1])}</a></li>`).join('')}</ul><p class="fine">${tr('a_credits')}</p>`;
  o.innerHTML = `<div class="win arch" role="dialog" aria-modal="true"><div class="tabs">${[['events', 't_events'], ['terms', 't_terms'], ['about', 't_about']].map(([k, n]) => `<button data-arch="${k}" aria-pressed="${k === t}">${tr(n)}</button>`).join('')}<button class="x" data-do="closeover" aria-label="${tr('close')}">×</button></div><div class="body">${h}</div></div>`; o.hidden = false; o.querySelector(`[data-arch="${t}"]`).focus();
}
function gloss(k, el) { const g = GLOSSARY[k], b = $('#gloss'); if (!g) return; b.innerHTML = `<b>${esc(g[L])}</b><p>${esc(g[2 + L])}</p>`; b.hidden = false; const r = el.getBoundingClientRect(), w = b.offsetWidth, h = b.offsetHeight; b.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left)) + 'px'; b.style.top = (r.bottom + h + 12 > innerHeight ? Math.max(8, r.top - h - 6) : r.bottom + 6) + 'px'; }
async function copy(btn) {
  const p = E.project(s), t = `${tr('title')}: ${ENDINGS[p.ending].t[L]}\n${Math.round((1 - p.warRisk) * 1000)} ${tr('e_nowar')}`; let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); try { ok = document.execCommand('copy'); } catch {} a.remove(); } if (ok) btn.textContent = tr('e_copied');
}
function insets() { if (!map) return; const w = innerWidth, hud = $('#hud').offsetHeight; document.documentElement.style.setProperty('--hud', hud + 'px'); map.inset = w >= 900 ? { t: hud, r: 348, b: 56, l: 0 } : { t: hud, r: 0, b: 110, l: 0 }; if (!map.moved) map.home(); }
const keep = () => { const o = s || saved(); if (o) store.set('sy-seen', JSON.stringify([...new Set([...JSON.parse(store.get('sy-seen') || '[]'), ...o.done])])); };
const DO = {
  new() { keep(); start(E.newGame((Math.random() * 1e9) | 0, L ? 'sh' : 'en')); }, cont() { const x = saved(); x ? start(x) : title(); }, person: choosePerson, begin2() { s.flags.intro2 = 1; closeModal(); beginTurn(1); }, from80() { keep(); s = E.historical((Math.random() * 1e9) | 0, ALL); s.lang = L ? 'sh' : 'en'; save(); document.body.className = 'in-game'; $('#title').innerHTML = ''; sel = null; tab = 'fed'; map && (map.moved = false); draw(); insets(); choosePerson(); }, begin() { s.flags.intro = 1; closeModal(); beginTurn(1); }, after() { nextEvent(); }, epi: epilogue, menu() { save(); title(); }, archive: () => archive(), closeover: closeOver,
  mute() { A.setMuted(!A.isMuted()); s && document.body.classList.contains('in-game') ? draw() : title(); }, copy, sheet() { sheet = !sheet; document.body.classList.toggle('sheet', sheet); },
};
document.addEventListener('click', e => {
  A.unlock(); const b = e.target.closest('button'); if (!e.target.closest('#gloss')) $('#gloss').hidden = true; if (!b) { if (e.target.id === 'over') closeOver(); return; } const d = b.dataset;
  if (d.gl) return gloss(d.gl, b); if (b.id === 'next') return endTurn(); if (!d.opt && !d.act) A.sfx('click');
  if (d.lang) { setLang(+d.lang); title(); } else if (d.do) DO[d.do]?.(b); else if (d.opt) pick(+d.opt); else if (d.person) { E.startSecond(s, d.person); save(); closeModal(); start(s); } else if (d.tab) { tab = d.tab; sheet = true; draw(); } else if (d.mode) { mode = d.mode; draw(); } else if (d.unit) choose(d.unit); else if (d.act) doAct(d.act); else if (d.fed) after(E.fed(s, d.fed)); else if (d.line) doLine(d.line); else if (d.arch) archive(d.arch);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (!$('#gloss').hidden) $('#gloss').hidden = true; else if (!$('#over').hidden) closeOver(); else if (sheet) DO.sheet(); return; }
  if (e.key === 'Tab') { const w = !$('#over').hidden ? $('#over') : !$('#modal').hidden ? $('#modal') : null; if (w) { const f = [...w.querySelectorAll('button:not(:disabled),summary,a')], i = f.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0]?.focus(); } } return; }
  if (!$('#over').hidden || e.ctrlKey || e.metaKey || e.altKey) return; const o = /^[1-3]$/.test(e.key) && document.querySelector(`#modal [data-opt="${e.key - 1}"]:not(:disabled)`); if (o) o.click();
});
function choose(u) { sel = u; tab = 'unit'; sheet = !!u; if (u) A.sfx('click'); draw(); }
addEventListener('resize', insets);
(async () => {
  setLang(L); try { bg = await (await fetch('data/scenes.json')).json(); } catch {}
  title(); map = new GameMap($('#map'), { select: u => { if (s) choose(u === sel ? null : u); }, hover: h => { const t = $('#tip'); if (!h) { t.hidden = true; return; } t.textContent = h.name[L]; t.hidden = false; t.style.left = h.x + 14 + 'px'; t.style.top = h.y + 14 + 'px'; } });
  try { const p = map.load(); await p; map.lang = L; if (s) { draw(); insets(); } } catch (err) { console.error(err); const f = $('#title .fine'); if (f) f.textContent = tr('failed'); }
})();
