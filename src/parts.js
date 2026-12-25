// Every part of the watch, built from the calibre. Each part is a group you can lift out on its own.
import * as THREE from 'three';
import { P, N, M, Z, D, BAL, ESC, wheels, TAU, R_PLATE } from './calibre.js';
import { entry, exit, toothOutline, toothFront, A as PA, C as PB, RJ, STEP } from './escapement.js';
import { circle, extrude, lathe, gear, mate, spokes, rounded, sd, contour, merge, Ribbon, xf } from './geo.js';
const { cos, sin, PI, hypot, atan2 } = Math;
const pol = (c, r, deg) => [c[0] + r * cos(deg * PI / 180), c[1] + r * sin(deg * PI / 180)];

// ---- tooth alignment: every gear is built already in mesh
const ph = { barrel: 0 };
ph.centreP = mate(P.barrel, N.barrel, ph.barrel, P.centre, N.centreP);
ph.centre = 0; ph.thirdP = mate(P.centre, N.centre, 0, P.third, N.thirdP);
ph.third = 0; ph.fourthP = mate(P.third, N.third, 0, P.fourth, N.fourthP);
ph.fourth = 0; ph.escapeP = mate(P.fourth, N.fourth, 0, P.escape, N.escapeP);
ph.cannon = 0; ph.minute = mate(P.centre, N.cannon, 0, P.minute, N.minute);
ph.minuteP = 0; ph.hour = mate(P.minute, N.minuteP, 0, P.centre, N.hour);
ph.ratchet = 0; ph.crownW = mate(P.barrel, N.ratchet, 0, P.crown, N.crown);
export const phases = ph;

// ---- bridge shapes as distance fields. feet = where they stand on the mainplate
export const feet = { b1: [14.1, -3.6], b2: [-2.0, 14.2], t1: [-13.1, 5.4], t2: [5.25, -4.05], t3: [-13.4, -4.4], e1: [-11.7, -9.0], k1: [10.6, -9.9], k2: [11.7, -7.1], p1: [-2.3, -12.6], p2: [-1.75, -4.75] };
const rim = sd.circle(0, 0, 16.0), F = feet;
export const bridges = {
  barrelBridge: { z: Z.bridge, feet: [['b1', 1.75], ['b2', 1.8]], f: sd.cut(.5, sd.and(.3, sd.or(3.2, sd.circle(...P.barrel, 3.3), sd.cap(P.barrel, F.b2, 2.3, 2.0), sd.cap(P.crown, F.b1, 2.5, 1.85), sd.cap(P.barrel, P.crown, 2.8, 2.6)), rim), sd.cap([11.0, 0], [18, 0], 1.0)) },
  trainBridge: { z: Z.bridge, feet: [['t1', 1.5], ['t2', 1.05], ['t3', 1.35]], f: sd.and(.3, sd.or(1.8, sd.cap(F.t1, P.third, 1.6, 1.2), sd.cap(P.third, P.centre, 1.15, 1.5), sd.cap(P.third, P.fourth, 1.15, 1.15), sd.cap(P.fourth, F.t3, 1.15, 1.45), sd.cap(P.centre, F.t2, 1.35, 1.15), sd.circle(...P.minute, 1.0)), rim) },
  escapeBridge: { z: Z.bridge, feet: [['e1', 1.35]], f: sd.and(.3, sd.or(1.6, sd.circle(...P.escape, 1.05), sd.cap(P.escape, F.e1, .7, 1.5)), rim) },
  balanceCock: { z: Z.cock, feet: [['k1', 2.3], ['k2', 1.7]], f: sd.and(.3, sd.or(2.4, sd.circle(...P.balance, 1.55), sd.cap(P.balance, F.k1, 1.15, 2.3), sd.cap(F.k1, F.k2, 2.4, 1.75)), rim) },
  palletBridge: { z: Z.palletBridge, feet: [['p1', .75], ['p2', .7]], f: sd.or(.9, sd.circle(...P.pallet, .78), sd.cap(P.pallet, F.p1, .55, .8), sd.cap(P.pallet, F.p2, .55, .75)) },
};
export const footField = b => sd.and(.2, b.f, sd.or(.4, ...b.feet.map(([k, r]) => sd.circle(...F[k], r))));

export function buildParts(m, dialTex, sign, backTex) {
  const parts = {}, T = THREE;
  function part(id, o) {
    const g = new T.Group(); g.name = id; const bag = new Map(), p = parts[id] = { id, group: g, spin: new T.Group(), at: o.at || [0, 0], ...o };
    g.add(p.spin); p.spin.position.set(...p.at, 0); g.userData.part = p;
    // add geometry given in watch coordinates (or relative to the part's axis when it spins)
    p.add = (mat, geo, x = 0, y = 0, z = 0, rz = 0) => { if (rz) geo.rotateZ(rz); if (x || y || z) geo.translate(x, y, z); if (Array.isArray(mat)) { const me = new T.Mesh(geo, mat); p.spin.add(me); return p; } if (!bag.has(mat)) bag.set(mat, []); bag.get(mat).push(geo); return p; };
    p.done = () => { for (const [mat, gs] of bag) p.spin.add(new T.Mesh(gs.length > 1 ? merge(gs) : gs[0], mat)); g.traverse(c => { if (c.isMesh) { c.castShadow = c.receiveShadow = !c.userData.decal; c.userData.part = p; } }); return p; };
    return p;
  }
  const SIL = [m.silver, m.silverEdge, m.silverSide, m.silverSide], ST = [m.steel, m.steel, m.steelSide, m.steelSide];
  const brass = R => [m.brass(R), m.brassEdge, m.brassSide, m.brassSide], rose = R => [m.rose(R), m.roseEdge, m.roseEdge, m.roseEdge];
  const cyl = (r, z0, z1, b = .03, seg = 40) => lathe([[0, z0], [r - b, z0], [r, z0 + b], [r, z1 - b], [r - b, z1], [0, z1]], seg);
  const tube = (r0, r1, z0, z1, b = .03, seg = 64) => lathe([[r0, z0], [r1 - b, z0], [r1, z0 + b], [r1, z1 - b], [r1 - b, z1], [r0 + b, z1], [r0, z1 - b], [r0, z0]], seg);
  // --- small repeated things
  function screw(p, x, y, z, r = .62, mat = m.blue) {
    const a = (x * 7.3 + y * 3.1) % PI, w = r * .15, d = .13, h = [];
    for (const s of [0, PI]) { const c = [], a0 = Math.asin(w / r); for (let i = 0; i <= 26; i++) { const t = a0 + (PI - 2 * a0) * i / 26; c.push([r * cos(t), r * sin(t)]); } h.push(extrude([xf(c, s)], 0, d, { bevel: .045, bottomBevel: 0 })); }
    p.add(mat, merge(h), x, y, z, a); p.add(mat, cyl(r, -.1, .012, .01, 36), x, y, z);
    p.add(m.dark, lathe([[r + .07, .012], [r, .012]], 36), x, y, z);
  }
  function jewel(p, x, y, z, r = .52, chaton = true) {              // z = top surface of the bridge
    const h = .34;
    p.add(m.ruby, lathe([[r, -h], [r, -.05], [r - .03, -.02], [r * .62, -.02], [r * .27, -.15], [.1, -.15], [.1, -h]], 48), x, y, z);
    if (chaton) p.add(m.gold, lathe([[r + .27, -h], [r + .27, .02], [r + .22, .06], [r + .07, .06], [r, -.03], [r, -h]], 56), x, y, z);
  }
  const holeFor = (x, y, r) => circle(x, y, r, 56);
  function bridge(p, key, holes = []) {
    const b = bridges[key], [z0, z1] = b.z, small = key === 'palletBridge', st = small ? .05 : .1;
    const L = contour(b.f, 17, st); p.add(SIL, extrude([L[0], ...L.slice(1), ...holes], z0, z1, { bevel: small ? .07 : .17, bottomBevel: .04 }));
    for (const f of contour(footField(b), 17, st).filter((l, i, a) => true)) p.add(m.silverSide, extrude([f], 0, z0 + .05, { bevel: 0, bottomBevel: 0 }));
  }
  const pivot = (p, z0, z1, r = .09) => p.add(m.steel, cyl(r, z0, z1, .025, 20));
  function wheel(p, key, mat, n = 5, hub = .75, rimW = .55, bend = 0) {
    const w = wheels[key], ri = w.r - w.m * 1.3 - rimW;
    p.add(mat, extrude([gear(w.n, w.m, ph[key]), ...spokes(n, hub, ri, hub * .62, hub * .42, .28, .3, bend), circle(0, 0, .16, 20)], ...w.z, { bevel: .025 }));
  }
  const pinion = (p, key) => p.add(m.steel, extrude([gear(wheels[key].n, wheels[key].m, ph[key])], ...wheels[key].z, { bevel: .03 }));

  // ================= the parts =================
  let p = part('plate', { name: 'Mainplate', text: 'The floor of the watch. Everything stands on it. The overlapping circles were traditionally rubbed on by hand, one at a time.', lift: 0, keep: true });
  { const wells = [circle(...P.barrel, 1.0), circle(...P.balance, .7), ...['centre', 'third', 'fourth', 'escape', 'pallet'].map(k => circle(...P[k], .56, 40))];
    p.add([m.plate, m.plateEdge, m.plateSide, m.plateBack], extrude([circle(0, 0, R_PLATE, 256), ...wells], ...Z.plate, { bevel: .15 }));
    for (const k of ['centre', 'third', 'fourth', 'escape', 'pallet']) { jewel(p, ...P[k], 0, .5, false); }
    jewel(p, ...P.balance, 0, .42); jewel(p, ...P.barrel, 0, .73);
    for (const [k, r] of [['centre', .52], ['third', .52], ['fourth', .52], ['escape', .52], ['pallet', .52]]) p.add(m.ruby, lathe([[r * .3, -1.62], [.0, -1.62]].reverse(), 24), ...P[k]);
    // a raised rail around the balance, so it sits in its own stage
    p.add(m.plateSide, lathe([[5.12, 0], [5.12, .1], [5.04, .16], [4.96, .1], [4.96, 0]], 160), ...P.balance);
    for (const a of [28, 118, 208, 298]) screw(p, ...pol([0, 0], 15.5, a), 0, .5);
    { const q = new T.PlaneGeometry(31, 31); q.rotateY(PI); const me = new T.Mesh(q, backTex); me.position.z = Z.plate[0] - .006; me.userData.decal = true; p.spin.add(me); }
  } p.done();

  p = part('barrel', { name: 'Mainspring barrel', text: 'The battery. A long steel ribbon coiled inside pushes this drum around once every 6 hours 40 minutes.', at: P.barrel, lift: 10, wheel: 'barrel' });
  p.add(brass(7), extrude([gear(N.barrel, M.barrel, 0), circle(0, 0, .8, 40)], ...Z.barrelTeeth, { bevel: .04 }));
  p.add(m.brassSide, lathe([[6.45, .8], [6.6, .85], [6.6, 2.2], [6.5, 2.3], [6.35, 2.3], [6.35, .85]], 160));
  p.add(rose(6.6), extrude([circle(0, 0, 6.36, 200), ...spokes(6, 2.0, 5.75, .9, .75, .3, .2, .35), circle(0, 0, .8, 40)], 2.1, 2.28, { bevel: .05 }));
  p.done();
  const ms = new Ribbon(1500, .95, 2.0, .12); const msMesh = new T.Mesh(ms.geometry, m.mainspring); msMesh.frustumCulled = false; msMesh.castShadow = msMesh.receiveShadow = true; msMesh.userData.part = p; p.spin.add(msMesh); p.mainspring = ms;

  p = part('centre', { name: 'Centre wheel', text: 'Turns once an hour. The minute hand is simply sitting on the end of it.', at: P.centre, lift: 15, wheel: 'centre' });
  wheel(p, 'centre', brass(5.4), 5, .95, .5); pinion(p, 'centreP'); p.add(m.steel, cyl(.34, -.3, 3.75)); p.add(m.steel, cyl(.24, 3.7, 5.95)); p.done();

  p = part('third', { name: 'Third wheel', text: 'The go-between. It turns one lap an hour into one lap a minute, together with its neighbour.', at: P.third, lift: 8, wheel: 'third' });
  wheel(p, 'third', brass(4.5), 5, .8, .45); pinion(p, 'thirdP'); p.add(m.steel, cyl(.2, 0, 3.0)); pivot(p, -.3, 3.6); p.done();

  p = part('fourth', { name: 'Fourth wheel', text: 'Exactly one turn a minute, so the seconds hand sits right on it.', at: P.fourth, lift: 12, wheel: 'fourth' });
  wheel(p, 'fourth', brass(4.3), 5, .75, .45); pinion(p, 'fourthP'); p.add(m.steel, cyl(.19, 0, 3.0)); pivot(p, -.3, 5.1); p.done();

  p = part('escape', { name: 'Escape wheel', text: 'Fifteen hooked teeth, let go one at a time, six ticks a second. This is where the ticking comes from.', at: P.escape, lift: 7, wheel: 'escape' });
  { const o = []; for (let i = 0; i < 15; i++) { const a = i * STEP, q = [...toothOutline].reverse(); o.push(...xf([...q, toothFront], a)); }
    p.escOff = atan2(P.balance[1] - P.escape[1], P.balance[0] - P.escape[0]) - PI / 2;
    p.add([m.snail(2.9), m.steel, m.steelSide, m.steelSide], extrude([o, ...spokes(4, .5, ESC.R - 1.12, .36, .3, .16, .2), circle(0, 0, .14, 20)], ...Z.escape, { bevel: .022, crease: .4 })); pinion(p, 'escapeP'); p.add(m.steel, cyl(.17, 0, 3.0)); pivot(p, -.3, 3.6); } p.done();

  const ang = p.escOff;
  p = part('pallet', { name: 'Pallet fork', text: 'The gatekeeper. Two rubies take turns catching the wheel. Pull it out and the whole watch unwinds in a blur.', at: P.pallet, lift: 11 });
  p.escOff = ang;
  { const loc = s => s.map(q => [q[0] - PA[0], q[1] - PA[1]]), en = loc(entry), ex = loc(exit), mid = (s, u) => [(s[0][0] + s[1][0]) / 2 * (1 - u) + (s[2][0] + s[3][0]) / 2 * u, (s[0][1] + s[1][1]) / 2 * (1 - u) + (s[2][1] + s[3][1]) / 2 * u];
    const y = PB - RJ; const body = sd.cut(.03, sd.or(.35, sd.circle(0, 0, .42), sd.cap([0, .05], mid(en, .62), .2, .27), sd.cap([0, .05], mid(ex, .62), .2, .27), sd.cap([0, 0], [0, y - .45], .2, .13), sd.cap([-.27, y - .1], [.27, y - .1], .2), sd.cap([-.36, y - .1], [-.40, y + .16], .13, .07), sd.cap([.36, y - .1], [.40, y + .16], .13, .07)), sd.cap([0, y - .05], [0, y + .6], .16));
    p.add(ST, extrude([contour(body, 4, .035)[0]], ...Z.fork, { bevel: .04 }));
    for (const s of [en, ex]) p.add(m.ruby, extrude([s], ...Z.pallet, { bevel: .015 }));
    p.add(m.gold, extrude([rounded([[-.05, y - .5], [.05, y - .5], [.035, y + .02], [-.035, y + .02]], .02)], 1.15, 1.3, { bevel: .015 }));
    p.add(m.steel, cyl(.15, 0, 1.75)); pivot(p, -.3, 2.05); } p.done();

  p = part('balance', { name: 'Balance wheel', text: 'The heartbeat. It swings three times a second, and that steady swing is the only thing keeping time.', at: P.balance, lift: 24 });
  { const ri = 3.72, ro = 4.28; const arms = spokes(3, .85, ri, .75, .5, .35, PI / 2 + .0);
    p.add(rose(4.6), extrude([circle(0, 0, ro, 200), ...arms, circle(0, 0, .2, 20)], 2.72, 3.12, { bevel: .06 }));
    for (let i = 0; i < 18; i++) { const a = PI / 2 + (i + .5) / 18 * TAU; const g = lathe([[0, 0], [.13, 0], [.13, .06], [.2, .06], [.2, .27], [.17, .3], [0, .3]], 20); g.rotateX(-PI / 2); g.rotateZ(PI); g.rotateY(0); g.rotateZ(PI); g.translate(0, ro - .02, 2.92); g.rotateZ(a - PI / 2); p.add(m.gold, g); }
    p.add(m.steel, cyl(.3, 1.0, 3.4)); p.add(m.steel, cyl(.17, -.1, 4.1)); pivot(p, -.3, 4.55, .08); p.add(m.steel, cyl(.62, 3.12, 3.3)); p.add(m.gold, tube(.18, .5, 3.38, 3.8));
    const roll = contour(sd.cut(.06, sd.circle(0, 0, .95), sd.circle(0, -1.15, .22)), 1.4, .03)[0]; p.add(m.steel, extrude([roll], ...Z.roller, { bevel: .025 }));
    p.add(m.steel, extrude([contour(sd.cut(.05, sd.circle(0, 0, .5), sd.circle(0, -.62, .2)), 1, .03)[0]], ...Z.safety, { bevel: .02 }));
    p.add(m.ruby, extrude([contour(sd.cut(.03, sd.circle(0, -RJ, .125), sd.circle(0, -RJ - .2, .12)), 1, .02)[0]], .92, 1.5, { bevel: .015 })); p.escOff = ang; } p.done();

  p = part('spring', { name: 'Hairspring', text: 'Thinner than a hair. It pulls the balance back every swing, the way gravity pulls a pendulum.', at: P.balance, lift: 30 });
  p.done(); const hs = new Ribbon(760, ...Z.spring, .045); const hm = new T.Mesh(hs.geometry, m.hair); hm.frustumCulled = false; hm.castShadow = hm.receiveShadow = true; hm.userData.part = p; p.spin.add(hm); p.hair = hs;
  { const q = pol([0, 0], BAL.spring + .12, 62); const st = new T.Mesh(cyl(.2, 3.42, 4.02), m.gold); st.position.set(q[0], q[1], 0); st.userData.part = p; st.castShadow = true; p.spin.add(st); }

  p = part('palletBridge', { name: 'Pallet bridge', text: 'Holds the pallet fork by a pin thinner than a pencil lead.', lift: 17 });
  bridge(p, 'palletBridge', [holeFor(...P.pallet, .42)]); jewel(p, ...P.pallet, Z.palletBridge[1], .42, false); for (const k of ['p1', 'p2']) screw(p, ...F[k], Z.palletBridge[1] - .06, .4); p.done();

  p = part('escapeBridge', { name: 'Escape bridge', text: 'Holds the escape wheel steady. The ruby is there because steel on ruby barely wears.', lift: 21 });
  bridge(p, 'escapeBridge', [holeFor(...P.escape, .7)]); jewel(p, ...P.escape, Z.bridge[1], .45); screw(p, ...F.e1, Z.bridge[1], .7); p.done();

  p = part('trainBridge', { name: 'Train bridge', text: 'Keeps three wheels standing upright at once. The bright rim is cut and polished at 45 degrees.', lift: 21 });
  bridge(p, 'trainBridge', [holeFor(0, 0, .9), holeFor(...P.third, .76), holeFor(...P.fourth, .76)]); jewel(p, 0, 0, Z.bridge[1], .63); jewel(p, ...P.third, Z.bridge[1], .5); jewel(p, ...P.fourth, Z.bridge[1], .5);
  for (const k of ['t1', 't2', 't3']) screw(p, ...F[k], Z.bridge[1], k === 't2' ? .55 : .7); p.add(m.steel, cyl(.3, 3.6, 4.9), ...P.minute); p.done();

  p = part('barrelBridge', { name: 'Barrel bridge', text: 'Holds down the mainspring barrel, the strongest thing in here.', lift: 21 });
  bridge(p, 'barrelBridge', [holeFor(...P.barrel, .9)]); for (const k of ['b1', 'b2']) screw(p, ...F[k], Z.bridge[1], .75); screw(p, ...pol(P.barrel, 6.1, 146), Z.bridge[1], .45); p.done();

  p = part('ratchet', { name: 'Ratchet wheel', text: 'Winding the crown turns this wheel, which coils the mainspring tighter.', at: P.barrel, lift: 27 });
  p.add([m.snail(4.8), m.steel, m.steelSide, m.steelSide], extrude([gear(N.ratchet, M.ratchet, 0, false), circle(0, 0, .5, 40)], ...Z.ratchet, { bevel: .06 }));
  p.add(m.steel, cyl(.78, .2, 3.75)); p.add(m.steel, lathe([[1.5, 4.1], [1.5, 4.13], [1.42, 4.13]], 64)); { const q = { add: p.add }; screw(q, 0, 0, 4.12, 1.15); } p.done();

  p = part('crownW', { name: 'Crown wheel', text: 'Takes the twist from the crown and turns it round a corner.', at: P.crown, lift: 27 });
  p.add([m.snail(2.5), m.steel, m.steelSide, m.steelSide], extrude([gear(N.crown, M.ratchet, ph.crownW, false), circle(0, 0, .3, 40)], ...Z.crownW, { bevel: .06 })); screw({ add: p.add }, 0, 0, 4.12, .8); p.done();

  const cp = pol(P.barrel, 6.45, 128);
  p = part('click', { name: 'Click', text: 'A tiny hook that stops the spring from unwinding backwards. It makes the clicking when you wind a watch.', at: cp, lift: 28 });
  { const tip = pol(P.barrel, 4.47, 143), d = [tip[0] - cp[0], tip[1] - cp[1]], n = hypot(...d), u = [d[0] / n, d[1] / n];
    const f = sd.or(.3, sd.circle(0, 0, .72), sd.cap([0, 0], [u[0] * (n - .25), u[1] * (n - .25)], .5, .16), sd.cap([0, 0], [-u[0] * 1.1, -u[1] * 1.1], .4, .28));
    p.add(ST, extrude([contour(f, 3.4, .04)[0]], 3.72, 4.0, { bevel: .07 })); screw({ add: p.add }, 0, 0, 4.0, .48);
    const w = new Ribbon(60, 3.76, 3.94, .13), c0 = [-u[0] * 1.2, -u[1] * 1.2]; w.set(t => { const a = t * 2.5; return [c0[0] + 1.35 * sin(a) * .9 + .2, c0[1] + 1.2 * (1 - cos(a)) * .9 + .15]; }); p.add(m.steel, w.geometry); } p.done();

  p = part('balanceCock', { name: 'Balance cock', text: 'The arm over the heartbeat. Makers have always signed their work here.', lift: 36 });
  bridge(p, 'balanceCock', [holeFor(...P.balance, .84)]); jewel(p, ...P.balance, Z.cock[1], .57);
  { const w = new Ribbon(50, 4.74, 4.8, .1), s = []; for (const k of [1, -1]) { const r = new Ribbon(40, 4.74, 4.81, .09); r.set(t => { const a = t * 2.4 - .2; return [k * (.18 + .42 * sin(a)), -.55 + t * 1.15 - .08 * sin(a * 2)]; }); s.push(r.geometry); } p.add(m.gold, merge(s), ...P.balance); }
  { const q = new T.PlaneGeometry(6.3, 3.15), me = new T.Mesh(q, sign); me.position.set(5.75, -9.82, Z.cock[1] + .006); me.userData.decal = true; p.spin.add(me); }
  screw(p, 10.9, -10.3, Z.cock[1], .85); screw(p, 12.35, -6.7, Z.cock[1], .45); p.done();

  p = part('stem', { name: 'Crown and stem', text: 'Drag it, or hold the wind button, to wind the watch by hand.', lift: 0, side: 9 });
  { const x = (g, px, pz = 2.88) => { g.rotateY(PI / 2); g.translate(px, 0, pz); return g; };
    p.axis = new T.Group(); const S = [], K = [], G = [];
    S.push(x(cyl(.36, 0, 9.6), 10.9)); K.push(x(extrude([gear(12, .125, 0)], 0, 1.3, { bevel: .1 }), 11.15));
    const kn = []; for (let i = 0; i < 30; i++) { const a = i / 30 * TAU, b = TAU / 30; kn.push([3.35 * cos(a), 3.35 * sin(a)], [3.35 * cos(a + b * .45), 3.35 * sin(a + b * .45)], [3.12 * cos(a + b * .6), 3.12 * sin(a + b * .6)], [3.12 * cos(a + b * .85), 3.12 * sin(a + b * .85)]); }
    G.push(x(extrude([kn], 0, 3.3, { bevel: .3, bottomBevel: .3 }), 21.0)); G.push(x(cyl(2.2, 0, .8), 20.3)); G.push(x(lathe([[2.75, 3.28], [2.6, 3.42], [0, 3.55]], 64), 21.0));
    const mk = (g, mt) => { const me = new T.Mesh(merge(g), mt); me.geometry.translate(0, 0, -2.88); me.userData.part = p; me.castShadow = me.receiveShadow = true; p.axis.add(me); }; mk(S, m.steel); mk(K, m.steel); mk(G, m.case); p.axis.position.z = 2.88; p.spin.add(p.axis); }

  p = part('minuteW', { name: 'Motion works', text: 'Gears that slow the minute hand down twelve times to drive the hour hand.', at: P.minute, lift: 33 });
  p.add(brass(1.9), extrude([gear(N.minute, M.cannon, ph.minute), ...spokes(4, .62, 1.3, .3, .25, .14), circle(0, 0, .3, 20)], ...Z.minute, { bevel: .02 })); p.add(m.steel, extrude([gear(N.minuteP, M.hour, 0), circle(0, 0, .3, 20)], ...Z.minuteP, { bevel: .025 })); p.done();

  p = part('hourW', { name: 'Hour wheel', text: 'Two turns a day. It carries the hour hand.', at: P.centre, lift: 38 });
  p.add(brass(2), extrude([gear(N.hour, M.hour, ph.hour), ...spokes(4, .85, 1.45, .3, .25, .14), circle(0, 0, .5, 30)], ...Z.hour, { bevel: .02 })); p.add(m.brassSide, tube(.48, .7, 4.6, 5.45)); p.done();

  p = part('cannon', { name: 'Cannon pinion', text: 'Grips the centre wheel by friction, so you can set the hands without stopping the watch.', at: P.centre, lift: 34 });
  p.add(m.steel, extrude([gear(N.cannon, M.cannon, 0), circle(0, 0, .25, 24)], 3.8, 4.15, { bevel: .025 })); p.add(m.steel, tube(.25, .44, 4.1, 5.75)); p.done();

  // hands
  const hand = (p, L, w, tail, z, eye) => {
    const o = [[-w * .32, eye], [-w, eye + (L - eye) * .16], [-w * .8, L * .84], [0, L], [w * .8, L * .84], [w, eye + (L - eye) * .16], [w * .32, eye]];
    const f = sd.or(.35, sd.circle(0, 0, eye), sd.cap([0, 0], [0, -tail], w * .5, w * .75)); const slot = [[-w * .55, eye + (L - eye) * .2], [-w * .42, L * .8], [w * .42, L * .8], [w * .55, eye + (L - eye) * .2]];
    const M2 = [m.blue, m.blueEdge, m.blue, m.blue];
    p.add(M2, extrude([rounded(o, .12), rounded(slot, .12)], ...z, { bevel: .045, bottomBevel: 0 })); p.add(M2, extrude([contour(f, tail + 2, .05)[0], circle(0, 0, .22, 30)], z[0] - .004, z[1] + .006, { bevel: .045, bottomBevel: 0 }));
    p.add(m.lume, extrude([rounded(slot, .1)], z[0], z[1] - .03, { bevel: 0, bottomBevel: 0 }));
  };
  p = part('hourHand', { name: 'Hour hand', text: 'Blue because the steel was heated to about 300 degrees. No paint.', at: P.centre, lift: 46 }); hand(p, 9.6, .62, 2.2, Z.hourHand, .95); p.done();
  p = part('minuteHand', { name: 'Minute hand', text: 'Rides on the centre wheel. It is showing your real local time.', at: P.centre, lift: 49 }); hand(p, 14.5, .52, 3.0, Z.minuteHand, .8); p.add(m.steel, cyl(.34, 5.8, 6.02, .06), 0, 0, 0); p.done();
  p = part('secondsHand', { name: 'Seconds hand', text: 'Six tiny steps a second. Slow time down and you can count them.', at: P.fourth, lift: 46 });
  { const f = sd.or(.2, sd.circle(0, 0, .34), sd.cap([0, 0], [0, 3.05], .09, .035), sd.cap([0, 0], [0, -.9], .09, .2)); p.add([m.blue, m.blueEdge, m.blue, m.blue], extrude([contour(f, 3.4, .03)[0]], 5.14, 5.22, { bevel: .025, bottomBevel: 0 })); p.add(m.steel, cyl(.14, 5.1, 5.28)); } p.done();

  // dial
  const enamel = m.enamel.clone(); if (dialTex) { enamel.map = dialTex.map; enamel.emissive = new T.Color('#59ffc0'); enamel.emissiveMap = dialTex.lume; enamel.emissiveIntensity = 0; enamel.color.set('#d9d6d0'); } m.dial = enamel;
  p = part('dial', { name: 'Enamel dial', text: 'White enamel is powdered glass, melted onto metal in a kiln.', lift: 41 });
  p.add([enamel, m.case, m.case, m.steelSide], extrude([circle(0, 0, 17.0, 256), circle(0, 0, 13.55, 256)], 4.95, 5.18, { bevel: .06 }));
  { const [fx, fy] = P.fourth; p.add([enamel, m.case, m.case, m.steelSide], extrude([circle(fx, fy, 3.75, 160), circle(fx, fy, 2.5, 128)], 4.86, 5.04, { bevel: .05 })); }
  p.done(); p.group.traverse(c => { if (c.isMesh) { const u = c.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 34.4 + .5, u.getY(i) / 34.4 + .5); } });

  p = part('gauge', { name: 'Power gauge', text: 'Hours left before it needs winding. Hold Wind and watch it climb.', lift: 26 });
  { const [gx, gy] = P.gauge, uvd = g => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 34.4 + .5, u.getY(i) / 34.4 + .5); return g; };
    p.add([enamel, m.case, m.case, m.steelSide], uvd(extrude([circle(gx, gy, 2.35, 120)], 3.55, 3.78, { bevel: .05 }))); p.add(m.steel, tube(2.3, 2.48, 3.4, 3.86, .04, 120), gx, gy); p.add(m.silver, cyl(2.0, 3.2, 3.56), gx, gy); p.add(m.silverSide, cyl(.6, 0, 3.25), gx, gy);
    p.needle = new T.Group(); p.needle.position.set(gx, gy, 0); const f = sd.or(.15, sd.circle(0, 0, .22), sd.cap([0, 0], [0, 1.85], .08, .03), sd.cap([0, 0], [0, -.5], .07, .13)); const me = new T.Mesh(merge([extrude([contour(f, 2.2, .025)[0]], 3.94, 4.0, { bevel: .02, bottomBevel: 0 }), cyl(.1, 3.7, 4.06)]), m.blue); p.needle.add(me); p.spin.add(p.needle); } p.done();

  // case, glass, strap
  p = part('case', { name: 'Case', text: 'Forty-one millimetres of polished steel.', lift: 0, keep: true });
  p.add(m.case, lathe([[17.35, -2.4], [17.9, -3.0], [18.9, -3.0], [19.9, -1.9], [20.1, -1.3]], 200));
  p.add(m.caseBrush, lathe([[20.1, -1.3], [20.45, -.9], [20.45, 4.2], [20.1, 4.68]], 200));
  { const lug = s => { const a = []; for (const sx of [-1, 1]) { const o = rounded([[sx * 9.9, s * 14], [sx * 13.6, s * 13], [sx * 13.3, s * 21], [sx * 12.6, s * 24.4], [sx * 10.2, s * 24.4], [sx * 9.9, s * 20]], [0, 0, 6, 1.1, .8, 3], 12); const g = extrude([o], -1, 3.4, { bevel: .8, bottomBevel: .2 }); const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const y = Math.abs(q.getY(i)), t = Math.max(0, y - 16); q.setZ(i, q.getZ(i) - t * t * .045); } g.computeVertexNormals; a.push(g); } return a; };
    for (const g of [...lug(1), ...lug(-1)]) { g.deleteAttribute('color'); p.add([m.lug, m.case, m.caseBrush, m.case], g); }
    for (const s of [-1, 1]) { const g = cyl(.75, -10, 10); g.rotateY(PI / 2); p.add(m.steelSide, g, 0, s * 22.6, -1.2); } }
  p.add(m.steelSide, lathe([[17.36, -1.5], [17.36, -.35], [16.62, -.35], [16.62, -1.5], [17.36, -1.5]], 200)); // ring that seats the movement
  p.add(m.case, lathe([[20.1, 4.68], [17.35, 4.7]], 200)); p.add(m.steelSide, lathe([[17.35, 4.7], [17.35, -2.4]], 160)); p.done();
  p = part('bezel', { name: 'Bezel and sapphire', text: 'Clear sapphire, second only to diamond for scratches.', lift: 58, keep: false });
  p.add(m.case, lathe([[17.4, 4.7], [20.0, 4.7], [20.0, 5.0], [19.75, 5.2], [19.55, 6.3], [18.9, 7.0], [18.0, 7.25], [17.5, 7.1], [17.42, 6.9]], 200)); p.add(m.caseBrush, lathe([[17.42, 6.9], [17.05, 5.3], [17.4, 5.2], [17.4, 4.7]], 200)); p.done();
  { const g = []; const R = 62, n = 24; for (let i = 0; i <= n; i++) { const r = 17.5 * (1 - i / n); g.push([r, 7.0 + Math.sqrt(R * R - r * r) - Math.sqrt(R * R - 17.5 * 17.5)]); } const me = new T.Mesh(lathe(g, 120, { crease: 1 }), m.glass); me.userData.part = p; me.userData.glass = true; me.renderOrder = 10; p.spin.add(me); }
  p = part('strap', { name: 'Strap', text: 'Leather, stitched along both sides.', lift: 0, keep: true }); { strap(p, m, false); p.done(); const q = { list: new Map(), add(mat, g, x = 0, y = 0, z = 0) { g.translate(x, y, z); if (!this.list.has(mat)) this.list.set(mat, []); this.list.get(mat).push(g); } }; strap(q, m, true); // the same strap laid open, to blend towards
    p.spin.traverse(c => { if (!c.isMesh) return; const g = merge(q.list.get(c.material)); c.geometry.morphAttributes.position = [g.attributes.position]; c.geometry.morphAttributes.normal = [g.attributes.normal]; c.updateMorphTargets(); c.frustumCulled = false; }); }
  return parts;
}

function strap(p, m, open) {
  // walk along a curve that leaves the lugs and falls away behind the watch
  for (const s of [1, -1]) {
    // the bend is solved so both halves meet behind the watch, as if it were buckled
    const L = 84, n = 130, pos = [], nor = [], uv = [], ix = [], sec = 22;
    const walk = p => { let y = 21.9, z = -1.2; const r = []; for (let i = 0; i <= n; i++) { const t = i / n, a = open ? .10 + .42 * t : .12 + (PI - .12) * Math.pow(t, p); r.push([y, z, a, t]); y += cos(a) * L / n; z -= sin(a) * L / n; } return r; };
    let lo = .1, hi = 1; for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; walk(m)[n][0] > 0 ? hi = m : lo = m; } const rows = walk(lo);
    rows.forEach(([y, z, a, t], i) => {
      const W = 9.75 - 1.4 * Math.min(1, t * 1.4), H = 1.75 - .75 * Math.min(1, t * 2.4);
      for (let k = 0; k <= sec; k++) { const u = k / sec * 2 - 1, e = Math.pow(Math.abs(u), 5), x = u * W, h = H * (1 - e * .62) + (Math.abs(u) > .86 && Math.abs(u) < .9 ? 0 : 0), ny = sin(a), nz = cos(a); pos.push(x, s * (y + ny * h), z + nz * h); const tilt = Math.sign(u) * Math.pow(Math.abs(u), 6) * .8; nor.push(tilt, s * ny, nz); uv.push(x, t * L * s); }
      if (i < n) for (let k = 0; k < sec; k++) { const q = i * (sec + 1) + k, r = q + sec + 1; s > 0 ? ix.push(q, q + 1, r + 1, q, r + 1, r) : ix.push(q, r + 1, q + 1, q, r, r + 1); }
    });
    const mk = (pos, nor, uv, ix) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g; };
    p.add(m.leather, mk(pos, nor, uv, ix));
    { const pos = [], nor = [], uv = [], ix = []; let v = 0; for (const sx of [-1, 1]) { rows.forEach(([y, z, a, t], i) => { const W = 9.75 - 1.4 * Math.min(1, t * 1.4), H = (1.75 - .75 * Math.min(1, t * 2.4)) * .38; for (const h of [H, -.75]) { pos.push(sx * W, s * (y + sin(a) * h), z + cos(a) * h); nor.push(sx, 0, 0); uv.push(h, t * L); } if (i < n) { const q = v + i * 2; (sx * s > 0) ? ix.push(q, q + 1, q + 3, q, q + 3, q + 2) : ix.push(q, q + 3, q + 1, q, q + 2, q + 3); } }); v += rows.length * 2; } p.add(m.leatherEdge, mk(pos, nor, uv, ix)); }
    const st = []; for (let i = 2; i < n - 1; i += 1) for (const sx of [-1, 1]) { const [y, z, a, t] = rows[i], W = 9.75 - 1.4 * Math.min(1, t * 1.4), H = 1.75 - .75 * Math.min(1, t * 2.4), u = .86, h = H * (1 - Math.pow(u, 5) * .62) + .04; const g = lathe([[0, -.24], [.09, -.2], [.11, 0], [.09, .2], [0, .24]], 7, { crease: 1.5 }); g.rotateX(-PI / 2 * s); g.rotateX(-s * a); g.translate(sx * W * u, s * (y + sin(a) * h), z + cos(a) * h); st.push(g); } p.add(m.thread, merge(st));
    // keeper end piece at the lugs
    const g = lathe([[0, -9.75], [1.55, -9.75], [1.7, -9.6], [1.7, 9.6], [1.55, 9.75], [0, 9.75]], 30); g.rotateY(PI / 2); p.add(m.leather, g, 0, s * 22.35, -.95);
  }
}
