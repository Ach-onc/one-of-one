// The design of the movement. Millimetres. x right, y up, z towards the viewer; mainplate top is z=0.
// Everything else (physics, 3D parts, tests) reads from here.
export const TAU = Math.PI * 2;
const polar = (r, deg) => [r * Math.cos(deg * Math.PI / 180), r * Math.sin(deg * Math.PI / 180)];
const len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
// third corner of a triangle: distance ra from a, rb from b, on the given side of a->b
function apex(a, b, ra, rb, side) {
  const d = len(a, b), t = (ra * ra - rb * rb + d * d) / (2 * d), h = Math.sqrt(ra * ra - t * t);
  const ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d;
  return [a[0] + ux * t - uy * h * side, a[1] + uy * t + ux * h * side];
}

// tooth counts
export const N = {
  barrel: 80, centreP: 12, centre: 80, thirdP: 10, third: 75, fourthP: 10, fourth: 84, escapeP: 7, escape: 15,
  cannon: 12, minute: 36, minuteP: 10, hour: 40, ratchet: 52, crown: 26,
};
// modules (pitch diameter / teeth)
export const M = { barrel: .175, centre: .13, third: .115, fourth: .1, cannon: .1, hour: .096, ratchet: .177 };
const gap = (a, b, m) => (N[a] + N[b]) / 2 * M[m];

export const D = {
  barrelCentre: gap('barrel', 'centreP', 'barrel'),
  centreThird: gap('centre', 'thirdP', 'centre'),
  thirdFourth: gap('third', 'fourthP', 'third'),
  fourthEscape: gap('fourth', 'escapeP', 'fourth'),
  cannonMinute: gap('cannon', 'minute', 'cannon'),
  ratchetCrown: gap('ratchet', 'crown', 'ratchet'),
  escapePallet: 0, palletBalance: 3.9,
};
export const ESC = { R: 2.6, beats: 6 };              // 6 beats a second, 21,600 an hour
D.escapePallet = ESC.R / Math.cos(Math.PI / 6);        // pallets span 60 degrees of the wheel

const centre = [0, 0], fourth = [-7.4, -2.6], balance = [0, -10];
const third = apex(centre, fourth, D.centreThird, D.thirdFourth, -1);
const barrel = polar(D.barrelCentre, 45);
const escape = apex(fourth, balance, D.fourthEscape, D.escapePallet + D.palletBalance, -1);
const eb = len(escape, balance);
const pallet = [escape[0] + (balance[0] - escape[0]) * D.escapePallet / eb, escape[1] + (balance[1] - escape[1]) * D.escapePallet / eb];
const crown = [barrel[0] + Math.sqrt(D.ratchetCrown ** 2 - barrel[1] ** 2), 0];
const minute = polar(D.cannonMinute, 200);
export const P = { centre, barrel, third, fourth, escape, pallet, balance, crown, minute };

P.gauge = [-6.4, 8.9];                                 // power gauge
export const R_PLATE = 16.5;
export const BAL = { R: 4.6, w: .55, spring: 2.35 };

// z ranges
export const Z = {
  plate: [-1.6, 0],
  barrelTeeth: [.35, .85], barrelDrum: [.35, 2.3], centreP: [.25, .95], centre: [2.45, 2.68],
  thirdP: [2.25, 2.85], third: [1.05, 1.25], fourthP: [.85, 1.45], fourth: [1.75, 1.93],
  escapeP: [1.55, 2.15], escape: [.95, 1.15], pallet: [.93, 1.17], fork: [.95, 1.15],
  roller: [1.45, 1.6], safety: [1.22, 1.34], balance: [2.55, 3.2], spring: [3.5, 3.72],
  bridge: [2.95, 3.65], cock: [4.0, 4.7], palletBridge: [1.7, 2.1],
  ratchet: [3.72, 4.1], crownW: [3.72, 4.1],
  cannon: [3.8, 5.0], minute: [3.85, 4.05], minuteP: [3.85, 4.75], hour: [4.4, 4.62],
  dial: [4.95, 5.2], hourHand: [5.4, 5.52], minuteHand: [5.7, 5.82], secondsHand: [5.0, 5.08],
};
export const wheels = {
  barrel: { at: 'barrel', n: N.barrel, m: M.barrel, z: Z.barrelTeeth },
  centreP: { at: 'centre', n: N.centreP, m: M.barrel, z: Z.centreP },
  centre: { at: 'centre', n: N.centre, m: M.centre, z: Z.centre },
  thirdP: { at: 'third', n: N.thirdP, m: M.centre, z: Z.thirdP },
  third: { at: 'third', n: N.third, m: M.third, z: Z.third },
  fourthP: { at: 'fourth', n: N.fourthP, m: M.third, z: Z.fourthP },
  fourth: { at: 'fourth', n: N.fourth, m: M.fourth, z: Z.fourth },
  escapeP: { at: 'escape', n: N.escapeP, m: M.fourth, z: Z.escapeP },
  cannon: { at: 'centre', n: N.cannon, m: M.cannon, z: [3.8, 4.1] },
  minute: { at: 'minute', n: N.minute, m: M.cannon, z: Z.minute },
  minuteP: { at: 'minute', n: N.minuteP, m: M.hour, z: Z.minuteP },
  hour: { at: 'centre', n: N.hour, m: M.hour, z: Z.hour },
  ratchet: { at: 'barrel', n: N.ratchet, m: M.ratchet, z: Z.ratchet },
  crownW: { at: 'crown', n: N.crown, m: M.ratchet, z: Z.crownW },
};
for (const w of Object.values(wheels)) { w.r = w.n * w.m / 2; w.ro = w.r + w.m * (w.n < 20 ? .95 : 1); w.p = P[w.at]; }
export const meshes = [['barrel', 'centreP'], ['centre', 'thirdP'], ['third', 'fourthP'], ['fourth', 'escapeP'], ['cannon', 'minute'], ['minuteP', 'hour'], ['ratchet', 'crownW']];

// Solid cylinders for the clearance check: [name, x, y, r, z0, z1, arbor it belongs to]
export function solids() {
  const s = [];
  for (const [k, w] of Object.entries(wheels)) s.push([k, ...w.p, w.ro, ...w.z, w.at === 'barrel' && k === 'ratchet' ? 'barrel' : w.at]);
  s.push(['drum', ...P.barrel, 6.6, ...Z.barrelDrum, 'barrel'], ['escape', ...P.escape, ESC.R, ...Z.escape, 'escape'],
    ['rim', ...P.balance, BAL.R, ...Z.balance, 'balance'], ['spring', ...P.balance, BAL.spring, ...Z.spring, 'balance'],
    ['roller', ...P.balance, .95, ...Z.roller, 'balance'],
    ['centre arbor', ...P.centre, .35, 0, 5.8, 'centre'], ['third arbor', ...P.third, .22, 0, 2.95, 'third'],
    ['fourth arbor', ...P.fourth, .2, 0, 5.0, 'fourth'], ['escape arbor', ...P.escape, .18, 0, 2.95, 'escape'],
    ['gauge', ...P.gauge, 2.35, 3.3, 4.2, 'gauge'], ['gauge post', ...P.gauge, .6, 0, 3.3, 'gauge'], ['pallet arbor', ...P.pallet, .18, 0, 1.9, 'pallet'], ['balance staff', ...P.balance, .2, 0, 4.1, 'balance']);
  return s;
}
export function clearances(min = .05) {
  const s = solids(), bad = [];
  for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) {
    const a = s[i], b = s[j]; if (a[6] === b[6]) continue;
    if (meshes.some(([p, q]) => (p === a[0] && q === b[0]) || (p === b[0] && q === a[0]))) continue;
    const dz = Math.max(a[4] - b[5], b[4] - a[5]), dr = Math.hypot(a[1] - b[1], a[2] - b[2]) - a[3] - b[3];
    if (dz < min && dr < min) bad.push(`${a[0]} / ${b[0]}  plan ${dr.toFixed(2)}  height ${dz.toFixed(2)}`);
  }
  for (const a of s) { const e = Math.hypot(a[1], a[2]) + a[3]; if (e > R_PLATE - .2) bad.push(`${a[0]} past the edge ${e.toFixed(2)}`); }
  return bad;
}
