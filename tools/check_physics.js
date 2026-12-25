import { table, LIFT_BAL, LIFT } from '../src/escapement.js';
import { Movement, FULL } from '../src/physics.js';
const d = 180 / Math.PI;
const show = t => [...t].filter((_, i) => i % 40 === 0).map(v => (v * d).toFixed(2)).join(' ');
console.log('entry', show(table.entry)); console.log('exit ', show(table.exit)); console.log('lift', (LIFT_BAL * 2 * d).toFixed(1));
const run = (f, s) => { const m = new Movement(); f(m); const b = m.beats, t0 = performance.now(); m.advance(s); return { m, ms: performance.now() - t0, b: m.beats - b }; };
let r = run(() => { }, 60); console.log('60s: beats', r.b, 'amp', r.m.amp.toFixed(1), 'rate', r.m.rate.toFixed(1), 'beatErr', r.m.beatErr.toFixed(3), 'cpu ms per s', (r.ms / 60).toFixed(2), 'escape deg', (r.m.al * d).toFixed(1));
console.log(r.m.events.slice(-9).map(e => e.type + '@' + (e.t * 1000).toFixed(1)).join(' '));
for (const w of [1, .5, .1, .02]) { r = run(m => { m.turns = FULL * w; }, 40); console.log('wound', w, 'amp', r.m.amp.toFixed(0), 'rate', r.m.rate.toFixed(1), 'beats', r.b); }
r = run(m => { m.th = .9; m.amp = 50 }, 30); console.log('from a small push: amp', r.m.amp.toFixed(0), 'beats', r.b);
for (const g of ['pallet', 'balance', 'spring', 'escape', 'fourth', 'third', 'centre', 'click']) { r = run(m => m.gone.add(g), 4); console.log('without', g, 'turns', r.m.turns.toFixed(2), 'beats', r.b, 'minute hand turned', (r.m.angle('centre') / 6.283).toFixed(2), 'amp', r.m.amp.toFixed(0)); }
// drop: how far the wheel falls freely at each release
{ const m = new Movement(); m.advance(20); let last = m.al, mx = []; let st = m.stone; for (let i = 0; i < 20000; i++) { const s0 = m.stone, a0 = m.al; m.brk = null; m.step(); if (m.stone !== s0) mx.push(((m.lim() - a0) * d).toFixed(2)); } console.log('drop deg', mx.join(' ')); }
