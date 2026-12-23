// The interface in a real browser. Skipped, and reported as skipped, where Playwright is not installed.
import test, { before, after } from 'node:test'; import assert from 'node:assert/strict'; import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import { createRequire } from 'node:module'; import { extname, join, normalize } from 'node:path'; import { fileURLToPath } from 'node:url';
let chromium; try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch {}
const ROOT = fileURLToPath(new URL('..', import.meta.url)), TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
let server, browser, URL0;
before(async () => {
  if (!chromium) return;
  server = createServer(async (q, a) => { const p = normalize(decodeURIComponent(q.url.split('?')[0])); try { const f = await readFile(join(ROOT, p === '/' ? 'index.html' : p)); a.writeHead(200, { 'content-type': TYPE[extname(p)] || 'text/html' }); a.end(f); } catch { a.writeHead(404); a.end(); } });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok)); URL0 = `http://127.0.0.1:${server.address().port}/`; browser = await chromium.launch();
});
after(async () => { await browser?.close(); server?.close(); });
const ui = (name, fn) => test(name, { skip: !chromium && 'Playwright is not installed', timeout: 60000 }, fn);

async function open({ lang = 0, w = 1366, h = 768, save, route } = {}) {
  const cx = await browser.newContext({ viewport: { width: w, height: h } }), p = await cx.newPage(); p.setDefaultTimeout(8000); p.errors = [];
  p.on('pageerror', e => p.errors.push(e.message)); p.on('response', r => r.status() >= 400 && p.errors.push(r.status() + ' ' + r.url())); if (route) await p.route(...route);
  await p.goto(URL0); await p.waitForSelector('#title [data-lang]'); if (save) { await p.evaluate(s => localStorage.setItem('sy-save', JSON.stringify(s)), save); await p.reload(); } await p.click(`#title [data-lang="${lang}"]`); return p;
}
const saved = p => p.evaluate(() => JSON.parse(localStorage.getItem('sy-save')));
const mark = async p => { const s = await saved(p); return s && [s.ch, s.char, s.turn, s.over, s.seed].join(); };
// a click without waiting for the picture to settle, for the long loops; false when the button is missing or switched off
const tap = (p, q) => p.evaluate(q => { const b = document.querySelector(q); if (!b || b.disabled) return false; b.click(); return true; }, q);
async function answer(p) { for (let i = 0; i < 60; i++) { if (!await tap(p, '#modal [data-do=after], #modal [data-opt]:not(:disabled)')) return; } throw new Error('events never end'); }
// a saved game in each chapter, played by the rules alone, with goodwill and stars to spare
async function state(ch, edit) {
  const E = await import('../src/engine.js'), all = [...(await import('../src/content/articles.js')).ARTICLES, ...(await import('../src/content/events.js')).EVENTS, ...(await import('../src/content/events2.js')).EVENTS2, ...(await import('../src/content/events3.js')).EVENTS3];
  let s = ch === 3 ? E.startThird(E.historical2(5, all, 'jasna')) : E.historical(5, all); if (ch === 2) E.startSecond(s, 'jasna'); if (ch === 1) { s.over = false; s.turn = 20; }
  for (const u of E.UNITS) Object.assign(s.units[u], { trust: 60, tension: 50 }); Object.assign(s.flags, { intro: 1, intro2: 1, intro3: 1 }); for (const k in s.flags) if (k.startsWith('fed_')) delete s.flags[k]; s.influence = 9; s.queue = []; edit?.(s, E); return JSON.parse(JSON.stringify(s));
}
const WRONG = /.{0,30}(undefined|NaN|\[object|\{[a-z]\}|\b(?:s|f|fd|a|ad|w|l2|ld2|st|e2|e3|i2|i3|m|o|q)_\w+).{0,30}/;
const clean = async (p, where) => { const t = await p.evaluate(() => document.body.innerText); assert.equal(t.match(WRONG)?.[0], undefined, where); assert.deepEqual(p.errors, [], where); };

ui('going back from a later start keeps the saved game', async () => {
  for (const from of ['from80', 'from88']) { const p = await open({ save: await state(2) }), m = await mark(p); await p.click(`[data-do=${from}]`); await p.click('#over [data-sure]'); await p.waitForSelector('[data-person]'); assert.equal(await mark(p), m); await p.click('#modal [data-do=menu]'); assert.equal(await mark(p), m, from); await p.click('[data-do=cont]'); assert.equal(await mark(p), m, from); await p.context().close(); }
});
ui('a new start asks before it replaces a saved game', async () => {
  for (const lang of [0, 1]) { const p = await open({ lang, save: await state(1) }), m = await mark(p), gone = () => p.evaluate(() => document.querySelector('#over').hidden);
    for (const go of ['new', 'from80', 'from88']) { await p.click(`[data-do=${go}]`); await p.waitForSelector('#over .ask'); await clean(p, go); assert.ok(!(await p.textContent('#askt')).includes('..')); assert.equal(await p.evaluate(() => document.activeElement.dataset.do), 'closeover', 'the safe answer has the focus'); if (go === 'new') await p.keyboard.press('Escape'); else await p.click('#over [data-do=closeover]'); assert.ok(await gone()); assert.equal(await mark(p), m); }
    await p.click('[data-do=new]'); await p.click('#over [data-sure=new]'); await p.click('[data-do=begin]'); assert.ok(await gone()); assert.notEqual(await mark(p), m); await p.context().close(); }
});
ui('the 1988 start says how late it is', async () => { for (const [lang, w] of [[0, 1366], [1, 1366], [1, 320]]) { const p = await open({ lang, w, save: await state(1) }), b = p.locator('[data-do=from88]'); assert.match(await b.textContent(), /hardly avoided|teško da se izbegne/); assert.doesNotMatch(await p.textContent('[data-do=from80]'), /avoided|izbegne/); if (w > 1000) assert.ok(await p.locator('#title [data-do=archive]').evaluate(x => x.getBoundingClientRect().bottom <= innerHeight), 'the last buttons are on the screen'); assert.ok(await b.evaluate(x => x.scrollWidth <= x.clientWidth + 1 && x.scrollHeight <= x.clientHeight + 1), 'fits'); await clean(p, 'title'); await p.context().close(); } });
ui('nothing is asked when there is nothing to lose', async () => {
  const p = await open(); await p.click('[data-do=new]'); await p.waitForSelector('[data-do=begin]'); await p.context().close();
  const q = await open({ save: await state(3, s => { s.over = true; s.turn = 81; }) }); await q.click('[data-do=new]'); await q.waitForSelector('[data-do=begin]'); await q.context().close();
});
ui('every order has a readable result in the news line', async () => {
  const E = await import('../src/engine.js'), cases = [[1], [2], [3], [3, (s, E) => { s.turn = 60; s.flags.gone = 58; s.war = { ba: 5 }; s.toll = { dead: 20, fled: 900 }; for (const u of ['si', 'hr', 'ba', 'mk']) s.units[u].out = 58; }]];
  await Promise.all(cases.map(async ([ch, edit], i) => { const st = await state(ch, edit), p = await open({ lang: i % 2, w: 900, h: 600, save: st }), stars = async () => { await tap(p, '.in-game .plaque'); await p.evaluate(s => localStorage.setItem('sy-save', JSON.stringify(s)), st); assert.ok(await tap(p, '[data-do=cont]')); };
    for (const f of Object.keys(E.federal(st))) { await stars(); await tap(p, '#side [data-tab=fed]'); assert.ok(await tap(p, `[data-fed=${f}]`), f); assert.match(await p.textContent('#ticker'), /[▲▼]/, f); await clean(p, `${ch} ${f}`); if (f === 'reform') assert.match(await p.textContent('#ticker'), /Progress of reform|Napredak reforme/); }
    let used = 0; for (const u of ['hr', 'ba', 'ks']) for (const a of Object.keys(E.actions(st, u))) { await stars(); await p.evaluate(() => document.querySelector('#side [data-tab=unit]').click()); assert.ok(await tap(p, `#side [data-unit=${u}]`)); if (await tap(p, `[data-act=${a}]`)) used++; await clean(p, `${ch} ${u} ${a}`); }
    assert.ok(used > 6, 'orders used: ' + used); await p.context().close(); }));
});
ui('the title archive shows what the saved game has seen', async () => { const st = await state(1), p = await open({ save: st }); await p.click('#title [data-do=archive]'); assert.equal(await p.locator('#over details').count(), st.done.length); await p.context().close(); });
ui('the figures at the top fit on narrow phones', async () => {
  await Promise.all([320, 360, 390].flatMap(w => [0, 1].map(async lang => { const p = await open({ lang, w, h: 700, save: await state(2, s => { s.vars.debt = 20.8; s.vars.infl = 188; }) }); await p.click('[data-do=cont]');
    const cut = await p.evaluate(async () => { await document.fonts.ready; for (const g of document.querySelectorAll('#hud .g')) if (!g.querySelector('em')) g.insertAdjacentHTML('beforeend', '<em class="down">▲</em>'); return [...document.querySelectorAll('#hud .g')].filter(g => g.scrollWidth > g.clientWidth + 1).map(g => g.innerText).concat(document.documentElement.scrollWidth > innerWidth ? 'page' : []); }); assert.deepEqual(cut, [], `${w} px, ${lang}`); await p.context().close(); })));
});
ui('orders work even if the map never loads', async () => { const p = await open({ save: await state(2), route: ['**/data/map.json', r => new Promise(() => {})] }); await p.click('[data-do=cont]'); await p.evaluate(() => document.querySelector('#side [data-tab=unit]').click()); await p.click('#side [data-unit=ba]'); await p.click('[data-act=talks]'); await p.waitForTimeout(400); assert.deepEqual(p.errors, []); await p.context().close(); });
// Fixed random numbers, so a failure can be repeated. Closing and reopening the page at any moment must not lose or break the game.
ui('random play with sudden reloads stays readable, in both languages', async () => {
  await Promise.all([[1, 0, 900], [2, 1, 360], [3, 0, 360], [3, 1, 900]].map(async ([ch, lang, w], n) => { let r = 101 + n * 7; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647, p = await open({ lang, w, h: 700, save: await state(ch, s => { s.influence = 5; }) }); await p.click('[data-do=cont]'); const t0 = (await saved(p)).turn;
    for (let i = 0; i < 10; i++) { await answer(p); for (let k = 0; k < 3; k++) await p.evaluate(x => { const q = [...document.querySelectorAll('#side button:not(:disabled),#modes button')]; q[Math.floor(x * q.length)].click(); }, rnd()); await clean(p, `chapter ${ch}, step ${i}`);
      if (await p.locator('#modal [data-do=epi]').count()) break; await p.evaluate(() => document.querySelector('#next').click()); await clean(p, `chapter ${ch}, after turn ${i}`);
      if (rnd() < .4) { const m = await mark(p); await p.reload(); await p.click('[data-do=cont]'); assert.equal(await mark(p), m); await clean(p, 'after a reload'); if (await p.locator('#modal .epi').count()) break; } }
    assert.ok((await saved(p)).turn > t0 + 4, 'turns were played'); await p.context().close(); }));
});
ui('answers show who is for and against, not what will happen; neglect and opposition are visible', async () => {
  const p = await open({ save: await state(2, s => { s.latent.push = 6; for (const u of Object.keys(s.units)) s.units[u].seen = s.turn; s.units.mk.seen = s.turn - 12; }) }); await p.click('[data-do=cont]'); await answer(p);
  await tap(p, '#side [data-tab=fed]'); const t = await p.textContent('#side'); assert.match(t, /Organised opposition/); assert.match(t, /Nobody has visited for a long time: Macedonia/); await tap(p, '#side [data-tab=unit]'); await tap(p, '#side [data-unit=mk]'); assert.match(await p.textContent('#side'), /Nobody from the federation has been here/);
  await tap(p, '#side [data-act=talks]'); assert.doesNotMatch(await p.textContent('#side'), /Nobody from the federation/); let seen = 0;
  for (let i = 0; i < 8; i++) { await tap(p, '#next'); for (const x of await p.locator('#modal [data-opt]').allTextContents()) { seen++; assert.doesNotMatch(x, /[▲▼]/); } await answer(p); } assert.ok(seen > 5); await clean(p, 'after the turns'); await p.context().close();
});
ui('warnings are visible without opening the panel', async () => {
  for (const [ch, lang, w] of [[1, 0, 1366], [2, 1, 1366], [2, 1, 360], [3, 0, 360]]) { const p = await open({ lang, w, save: await state(ch, s => { s.latent.push = 6; for (const u of Object.keys(s.units)) s.units[u].seen = s.turn; s.units.mk.seen = s.turn - 12; }) }); await p.click('[data-do=cont]'); await answer(p);
    assert.match(await p.textContent('#hud'), /Opposition|Otpor/); assert.equal((await p.textContent(w < 900 ? '#fedbtn .alarm' : '#side .alarm')).trim(), '2'); assert.ok(await p.locator('#hud .g').count() <= 8, 'two rows on a phone'); await clean(p, `chapter ${ch}`); await p.context().close(); }
});
ui('tunes take turns, with a rest between them', async () => {
  const p = await open({ save: await state(1) }); await p.evaluate(() => { const d = Object.getOwnPropertyDescriptor(BaseAudioContext.prototype, 'currentTime'); window.skip = 0; Object.defineProperty(BaseAudioContext.prototype, 'currentTime', { get() { return d.get.call(this) + window.skip; } }); window.heard = []; const f = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { if (this.loop && this.buffer.duration > 40) window.heard.push(Math.round(this.buffer.duration)); return f.apply(this, [0, ...a.slice(1)]); }; });
  await p.click('[data-do=cont]'); await answer(p); await p.waitForFunction(() => window.heard.length); const n = await p.evaluate(() => window.heard.length), skip = x => p.evaluate(x => { window.skip += x; }, x);
  await p.waitForTimeout(1500); await skip(170); await p.waitForTimeout(1500); assert.equal(await p.evaluate(() => window.heard.length), n, 'a rest'); await skip(40); await p.waitForFunction(n => window.heard.length > n, n); const h = await p.evaluate(() => window.heard); assert.notEqual(h.at(-1), h.at(-2)); await clean(p, 'after the music'); await p.context().close();
});
