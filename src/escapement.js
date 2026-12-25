// Swiss lever escapement, solved from its real shapes.
// Local frame: escape wheel centre at (0,0), pallet pivot A straight up, balance further up. Wheel turns anticlockwise.
import { ESC, D, TAU } from './calibre.js';
const rad = Math.PI / 180, { cos, sin } = Math;
const R = ESC.R, HEEL = R + .075, A = [0, D.escapePallet], C = D.palletBalance;
export const LIFT = { unlock: 3.5 * rad, release: 4.5 * rad, bank: 5.5 * rad };
export const RJ = .72;                                   // roller jewel radius from the balance staff
const TOOTH = 4.5 * rad, STONE = 6 * rad, DRAW = 13 * rad, STEP = TAU / 15;
const at = (r, a) => [r * sin(a), r * cos(a)];           // angle measured clockwise from straight up
const rot = (p, a, o = [0, 0]) => { const x = p[0] - o[0], y = p[1] - o[1]; return [o[0] + x * cos(a) - y * sin(a), o[1] + x * sin(a) + y * cos(a)]; };

function stone(lockAt, lockPhi, relAt, relPhi, s) {      // corners in the lever's own frame (lever angle 0)
  const L0 = at(R, lockAt), E0 = at(HEEL, relAt), r = [L0[0] / R, L0[1] / R];
  let a = [A[0] - L0[0], A[1] - L0[1]]; const m = Math.hypot(...a); a = [a[0] / m, a[1] / m];
  const f0 = [cos(DRAW) * r[0] + s * sin(DRAW) * a[0], cos(DRAW) * r[1] + s * sin(DRAW) * a[1]];
  const L = rot(L0, -lockPhi, A), E = rot(E0, -relPhi, A), f = rot(f0, -lockPhi), h = 1.05;
  return [L, E, [E[0] + f[0] * h, E[1] + f[1] * h], [L[0] + f[0] * h, L[1] + f[1] * h]];
}
export const entry = stone(30 * rad, -LIFT.unlock, 24 * rad, LIFT.release, 1);
export const exit = stone(-30 * rad, LIFT.unlock, -36 * rad, -LIFT.release, -1);

// One club tooth with its locking corner straight up: locking corner, heel, back, front
export const toothTip = [at(R, 0), at(HEEL, TOOTH), at(R - .32, TOOTH * .95), at(R - .32, TOOTH * .52)];
export const toothOutline = [at(R, 0), at(HEEL, TOOTH), at(R - .16, TOOTH * 1.12), at(R - .55, TOOTH * 2.1), at(R - .75, TOOTH * 3.0)];
export const toothFront = at(R - .75, TOOTH * .95);

function overlap(p, q) {                                 // separating axis test for convex shapes
  for (const [a, b] of [[p, q], [q, p]]) for (let i = 0; i < a.length; i++) {
    const u = a[i], v = a[(i + 1) % a.length], nx = v[1] - u[1], ny = u[0] - v[0];
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
    for (const c of a) { const d = c[0] * nx + c[1] * ny; if (d < a0) a0 = d; if (d > a1) a1 = d; }
    for (const c of b) { const d = c[0] * nx + c[1] * ny; if (d < b0) b0 = d; if (d > b1) b1 = d; }
    if (a1 <= b0 + 1e-9 || b1 <= a0 + 1e-9) return false;
  }
  return true;
}
// How far a tooth can turn before this stone stops it, for a lever angle. Infinity when the stone is out of the way.
function block(st, phi, from) {
  const s = st.map(p => rot(p, phi, A)), hit = a => overlap(toothTip.map(p => rot(p, a)), s);
  const step = .15 * rad; let a = from;
  if (hit(a)) return NaN;
  for (; a < from + 27 * rad; a += step) if (hit(a + step)) {
    let lo = a, hi = a + step; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; hit(m) ? hi = m : lo = m; }
    return lo;
  }
  return Infinity;
}
const NT = 440, bank = LIFT.bank;
export const table = { entry: new Float64Array(NT + 1), exit: new Float64Array(NT + 1) };
for (let i = 0; i <= NT; i++) {
  const phi = -bank + 2 * bank * i / NT;
  table.entry[i] = block(entry, phi, -44 * rad);
  table.exit[i] = block(exit, phi, 16 * rad);
}
// tooth 0's blocking angle on a stone, with a smooth lookup
export function limit(which, phi) {
  const t = table[which], x = Math.min(NT, Math.max(0, (phi + bank) / (2 * bank) * NT)), i = Math.min(NT - 1, x | 0), f = x - i;
  const a = t[i], b = t[i + 1];
  return b === Infinity ? (f > 0 ? Infinity : a) : a === Infinity ? Infinity : a + (b - a) * f;
}
// lever angle while the roller jewel is in the fork
export const forkAngle = th => -Math.atan2(RJ * sin(th), C - RJ * cos(th));
let lo = 0, hi = 60 * rad; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; -forkAngle(m) < bank ? lo = m : hi = m; }
export const LIFT_BAL = lo;                              // half the balance's lift angle
export { STEP, A, C };
