import { P, D, clearances, N, wheels } from '../src/calibre.js';
console.log(Object.entries(P).map(([k, p]) => k + ' ' + p.map(v => v.toFixed(2))).join(' | '));
console.log('minutes hand turns per hour ratio', N.centre / N.thirdP * N.third / N.fourthP, 'beats/h', N.fourth / N.escapeP * 60 * N.escape * 2, 'motion', N.minute / N.cannon * N.hour / N.minuteP);
console.log(clearances().join('\n') || 'no clashes');
// do the teeth of meshing gears cut into each other? Deepest overlap over a full tooth cycle, in mm.
import { gear } from '../src/geo.js';
import { phases, bridges, footField, feet } from '../src/parts.js';
import { meshes, solids } from '../src/calibre.js';
const inside = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const edge = (p, x, y) => { let d = 9; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const ax = p[j][0], ay = p[j][1], bx = p[i][0] - ax, by = p[i][1] - ay, t = Math.max(0, Math.min(1, ((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by))); d = Math.min(d, Math.hypot(x - ax - bx * t, y - ay - by * t)); } return d; };
const turn = (p, a, c) => p.map(([x, y]) => [c[0] + x * Math.cos(a) - y * Math.sin(a), c[1] + x * Math.sin(a) + y * Math.cos(a)]);
for (const [a, b] of meshes) {
  const A = wheels[a], B = wheels[b], ga = gear(A.n, A.m, phases[a] || 0, a === 'ratchet' ? false : undefined), gb = gear(B.n, B.m, phases[b], b === 'crownW' ? false : undefined); let worst = 0;
  for (let k = 0; k < 12; k++) { const t = k / 12 * 6.28318 / A.n, X = turn(ga, t, A.p), Y = turn(gb, -t * A.n / B.n, B.p); const near = (P, c, r) => P.filter(q => Math.hypot(q[0] - c[0], q[1] - c[1]) < r); for (const q of near(X, B.p, B.ro + .05)) if (inside(Y, ...q)) worst = Math.max(worst, edge(Y, ...q)); for (const q of near(Y, A.p, A.ro + .05)) if (inside(X, ...q)) worst = Math.max(worst, edge(X, ...q)); }
  console.log(`${a} / ${b}: deepest overlap ${(worst * 1000).toFixed(0)} microns (tooth height ${(A.m * 2.25 * 1000).toFixed(0)})`);
}
// bridges and their feet against every turning thing
for (const [k, b] of Object.entries(bridges)) for (const [what, f, z0, z1] of [['bridge', b.f, ...b.z], ['feet', footField(b), 0, b.z[0]]]) for (const s of solids()) {
  if (Math.max(z0 - s[5], s[4] - z1) >= .02) continue; if (/arbor|staff|post/.test(s[0]) && what === 'bridge') continue; let d = 9; for (let i = 0; i < 180; i++) for (const r of [0, .5, 1]) { const t = i / 180 * 6.28318; d = Math.min(d, f(s[1] + s[3] * r * Math.cos(t), s[2] + s[3] * r * Math.sin(t))); } if (d < .05) console.log('CLASH', k, what, s[0], d.toFixed(2)); }
console.log('bridges checked');
