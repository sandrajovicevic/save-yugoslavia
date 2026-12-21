// Plays many games with fixed styles and prints average outcomes: node tools/balance.mjs
import * as E from '../src/engine.js';import {EVENTS} from '../src/content/events.js';import {ARTICLES} from '../src/content/articles.js';
const all=[...ARTICLES,...EVENTS];const by=Object.fromEntries(all.map(e=>[e.id,e]));
export function play(seed,pol){const s=E.newGame(seed);const r={rng:seed*31>>>0};
 while(s.turn<E.LAST_TURN){for(const id of E.due(s,all)){const ev=by[id];if(ev.target)s.flags.target=ev.target(s);let i=pol.pick(s,ev,r);let res=E.choose(s,ev,i);if(!res){i=ev.options.findIndex(o=>!o.cost);res=E.choose(s,ev,i)}if(!res)throw id}pol.turn(s,r);E.endQuarter(s);}
 return s}
const hist={pick:(s,e)=>Math.max(0,e.options.findIndex(o=>o.hist)),turn(){}};
const histAct={pick:hist.pick,turn(s){ // passive-ish: a talk per turn
  const u=E.UNITS.slice().sort((a,b)=>s.units[a].trust-s.units[b].trust)[0];E.act(s,'talks',u)}};
const rnd={pick:(s,e,r)=>Math.floor(E.rand(r)*e.options.length),turn(s,r){for(let k=0;k<2;k++){const a=Object.keys(E.ACTIONS)[Math.floor(E.rand(r)*5)];E.act(s,a,E.UNITS[Math.floor(E.rand(r)*8)])}}};
function clone(s){return JSON.parse(JSON.stringify(s))}
function val(s){const f=E.factors(s);const c=s.consti.veto&&s.consti.succession;return Object.values(f.hold).reduce((a,b)=>a+b)+Object.values(f.calm).reduce((a,b)=>a+b)+s.influence*.02}
const good={pick(s,e){let b=0,bv=-1e9;e.options.forEach((o,i)=>{const c=clone(s);c.flags.target=s.flags.target;if(E.choose(c,e,i)){const v=val(c);if(v>bv){bv=v;b=i}}});return b},
 turn(s){if(s.turn>3&&s.line==='borrow')E.setLine(s,'balanced');for(let k=0;k<4;k++){if(s.influence<4)break;let best=null,bv=val(s);if(!E.canFed(s,'successors')){E.fed(s,'successors');continue}for(const a of['talks','invest','open'])for(const u of E.UNITS){const c=clone(s);if(E.act(c,a,u)){const v=val(c);if(v>bv){bv=v;best=[a,u]}}}if(!best)break;E.act(s,...best)}}};
const iron={pick:hist.pick,turn(s){const u=E.UNITS.slice().sort((a,b)=>s.units[b].tension-s.units[a].tension)[0];E.act(s,'crack',u)}};
for(const [n,p] of Object.entries({hist,histAct,rnd,iron,good})){const N=n==='good'?8:40;const tot={},e={};let v={};for(let i=1;i<=N;i++){const s=play(i*97,p),r=E.project(s,500);for(const k in r.out)tot[k]=(tot[k]||0)+r.out[k]/N;e[r.ending]=(e[r.ending]||0)+1;for(const k in s.vars)v[k]=(v[k]||0)+s.vars[k]/N;v.trust=(v.trust||0)+E.avgTrust(s)/N;v.tens=(v.tens||0)+E.maxTension(s)/N;v.gr=(v.gr||0)+s.latent.grudge/N;v.op=(v.op||0)+s.latent.open/N;v.inf=(v.inf||0)+s.influence/N;v.ev=(v.ev||0)+s.done.length/N;if(i===1&&process.argv[2])console.log(r.factors.map(f=>f.k+':'+f.x.toFixed(2)).join(' '))}
 console.log(n,JSON.stringify(e),Object.entries(tot).map(([k,x])=>k+' '+x.toFixed(2)).join(' '),'|',Object.entries(v).map(([k,x])=>k+' '+x.toFixed(1)).join(' '))}
