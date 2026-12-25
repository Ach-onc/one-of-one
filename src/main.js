import * as THREE from 'three';
import { computeBoundsTree, disposeBoundsTree, acceleratedRaycast } from 'three-mesh-bvh';
import { makeView } from './view.js';
import { makeMaterials } from './materials.js';
import { buildParts } from './parts.js';
import { dialTexture, engravings } from './dial.js';
import { Movement, PER, FULL } from './physics.js';
import { Sound } from './audio.js';
import { P, TAU, N, D } from './calibre.js';
import { TOUR } from './tour.js';

THREE.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree; THREE.BufferGeometry.prototype.disposeBoundsTree = disposeBoundsTree; THREE.Mesh.prototype.raycast = acceleratedRaycast;
const $ = id => document.getElementById(id), { sin, cos, PI, min, max, abs, exp, hypot, sign } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), ease = t => t * t * (3 - 2 * t), wrap = a => a - TAU * Math.round(a / TAU);
const Q = new URLSearchParams(location.search), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('one:' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('one:' + k, JSON.stringify(v)); } catch { } } };

const start = async () => {
  await Promise.all([document.fonts.load('500 20px Jost'), document.fonts.load('20px "Pinyon Script"')]).catch(() => { });
  await new Promise(r => setTimeout(r, 30));
  const canvas = $('c'), v = makeView(canvas), m = makeMaterials(), mv = new Movement(), snd = new Sound();
  const who = { name: store.get('name', window.OWNER || '') };
  const eng = engravings(who, ['21,600 beats an hour', '46 hours of power', '26 december 2026', 'every tick is physics']);
  const parts = buildParts(m, dialTexture(v.r.capabilities.maxTextureSize >= 8192 && innerWidth > 700 ? 4096 : 2048), eng.cock, eng.back), list = Object.values(parts), watch = new THREE.Group();
  for (const p of list) watch.add(p.group); v.scene.add(watch);

  // ---------- who sits on top of whom, and somewhere to put things down
  const SMALL = new Set(['pallet', 'escape', 'click', 'cannon', 'minuteW', 'hourW', 'secondsHand', 'minuteHand', 'hourHand', 'spring', 'crownW', 'stem']);
  const pick = [];
  for (const p of list) {
    p.out = 0; p.want = 0; p.hop = 0; p.x = 0; p.vis = 0; p.box = new THREE.Box3().setFromObject(p.group);
    p.group.traverse(c => { if (c.isMesh && !c.userData.decal && !c.userData.glass && p.id !== 'spring' && c.geometry !== p.mainspring?.geometry) { c.geometry.computeBoundsTree({ maxLeafSize: 12 }); pick.push(c); } });
  }
  { const g = new THREE.Mesh(new THREE.RingGeometry(.6, 2.5, 40), new THREE.MeshBasicMaterial({ visible: false })); g.position.z = 3.6; g.userData.part = parts.spring; parts.spring.spin.add(g); pick.push(g); }
  parts.stem.box.min.x = 11;
  const over = (a, b) => a.max.x > b.min.x && a.min.x < b.max.x && a.max.y > b.min.y && a.min.y < b.max.y;
  for (const p of list) p.above = list.filter(q => q !== p && !q.keep && q.lift > p.lift && over(p.box, q.box));
  // where parts go when they are out: beside the watch for a few, a neat flat-lay for many
  const FLAT = { bezel: [-59, 0], dial: [-59, 0], hourHand: [-54, 0], minuteHand: [-60, 0], secondsHand: [-49.5, -1], barrel: [-29.5, 15.5], centre: [-29.5, 1.5], third: [-29.5, -10], fourth: [-29.5, -20.3],
    trainBridge: [40, 16], barrelBridge: [35.5, -3.5], balanceCock: [57.5, 1.5], escapeBridge: [58, 11.5], palletBridge: [68.5, 13], balance: [31.5, -21], spring: [41, -21], ratchet: [51.5, -20], crownW: [61.5, -21], escape: [51.5, -9.5], pallet: [59.5, -9.5], click: [67.5, -10.5], gauge: [55, 19.5], minuteW: [69.5, -21], hourW: [69.5, 2.5], cannon: [69.5, -4] };
  // the same on a tall screen: four corners around the watch
  const TALL = { bezel: [-30, 40], dial: [-30, 40], minuteHand: [-31, 40], hourHand: [-25, 40], secondsHand: [-20.5, 39], barrel: [22, 48], centre: [39, 48], third: [23, 33], fourth: [39, 33],
    trainBridge: [-33, -30], barrelBridge: [-35, -52], escapeBridge: [-17, -43], palletBridge: [-16, -57], balanceCock: [32, -28], balance: [19, -41], spring: [31, -41], escape: [42, -41], ratchet: [19, -53], crownW: [31, -52], gauge: [42, -52], pallet: [17, -63], click: [25, -63], cannon: [31, -63], minuteW: [37, -63], hourW: [44, -63] };
  const near = []; for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) for (const q of [-1, 1]) near.push([q * (30 + c * 12), 12 - r * 12]); near.sort((a, b) => abs(a[0]) - abs(b[0]) || abs(a[1]) - abs(b[1]));
  const wide = () => v.w / v.h > 1, BIG = { bezel: [-45, 0], dial: [-45, 0], barrelBridge: [33, 0], trainBridge: [34, 6], balanceCock: [32, -8], barrel: [-29, 6] }; let need = 1;
  function layout() {
    const outs = list.filter(p => p.want), many = outs.length > 5; let w = 0, h = 0, i = 0;
    for (const p of outs) { const q = !wide() ? TALL[p.id] : many ? FLAT[p.id] : BIG[p.id] || null; if (q) p.slot = q; else { if (!p.near) { const used = outs.map(o => o.near); while (used.includes(near[i])) i++; p.near = near[i % near.length]; } p.slot = p.near; } const r = p.box.getSize(new THREE.Vector3()), s = slotOf(p); w = max(w, abs(s[0]) + r.x / 2 + 2); h = max(h, abs(s[1]) + r.y / 2 + 4); }
    for (const p of list) if (!p.want) p.near = null; { const hh = base() * Math.tan(FOV / 2); need = max(1, w / (hh * v.w / v.h), h / hh / (wide() ? 1 : 1 - ($('bar').offsetHeight + 80) / v.h)); }
  }
  const slotOf = p => p.slot;

  // ---------- state
  const cam = { yaw: -.34, pitch: .16, d: 1, x: 0, y: 0, z: 1.5 }, goal = { ...cam }, HOME = { yaw: 0, pitch: 0, d: 1, x: 0, y: 0, z: 1.5 };
  Object.assign(goal, HOME, { yaw: -.16, pitch: .10 });
  let speed = 1, apart = 0, apartGoal = 0, sel = null, hover = null, night = 0, nightGoal = 0, tour = -1, tourLift = new Set(), winding = 0, windRot = 0, idle = 0, lastSpring = -9, shown = 0;
  let level = Q.has('q') ? +Q.get('q') : /NVIDIA|RTX|GTX|Radeon (RX|Pro)|Apple M|Apple GPU/i.test(v.gpu) && min(innerWidth, innerHeight) > 600 ? 0 : 3; const setLevel = n => { level = n; v.quality(n); }; setLevel(level);
  let hand = 0, handGoal = null, sec = 0, secGoal = null, wasRun = false;
  const now = () => { const d = new Date(); return (d.getHours() % 12) * 3600 + d.getMinutes() * 60 + d.getSeconds() + d.getMilliseconds() / 1000; };
  const fixed = Q.has('t') ? +Q.get('t') : null, clock = () => fixed ?? now();
  function sync(fast, when) {                                             // slide the hands to the right time, like pulling the crown
    const s = when ?? clock(), wantM = -s / 3600 * TAU, wantS = -(s % 60) / 60 * TAU; let e = wantM - mv.angle('centre') - hand; e -= 12 * TAU * Math.round(e / (12 * TAU));
    handGoal = hand + e; secGoal = sec + wrap(wantS - mv.angle('fourth') - sec); if (fast) { hand = handGoal; sec = secGoal; handGoal = secGoal = null; }
  }
  // it keeps running down while the page is closed, like the real thing
  let died = null; const last = store.get('last', null); mv.turns = FULL * .92;
  if (last && fixed == null) { const h = (Date.now() - last.t) / 3.6e6; mv.turns = max(0, last.turns - h * 3600 * 6 / 30 / PER.barrel); if (mv.turns < .02) { mv.turns = 0; mv.th = mv.om = 0; mv.amp = 0; const d = new Date(last.t + last.turns * PER.barrel * 5 * 1000); died = (d.getHours() % 12) * 3600 + d.getMinutes() * 60 + d.getSeconds(); } }
  setInterval(() => { if (!mv.gone.size) store.set('last', { t: Date.now(), turns: mv.turns }); }, 5000);
  if (mv.turns > 0) mv.advance(14); sync(true, died);

  let noteT; const note = (s, ms = 4200) => { const n = $('note'); n.textContent = s; n.classList.add('show'); clearTimeout(noteT); noteT = setTimeout(() => n.classList.remove('show'), ms); };

  // ---------- taking parts out and putting them back
  const SAY = {
    pallet: 'Nothing is holding the wheels back now. Watch the hands.', balance: 'No heartbeat, so everything stops.', spring: 'Nothing pulls the balance back any more. It dies out.',
    escape: 'Nothing left to catch the wheels. They run free.', fourth: 'The chain is broken. The spring unwinds into thin air.', third: 'The chain is broken. The spring unwinds into thin air.', centre: 'The chain is broken. The spring lets go all at once.',
    barrel: 'That was the engine.', click: 'The mainspring just let go.', ratchet: 'The mainspring just let go.',
  };
  const CHAINED = { balance: ['spring'], barrelBridge: ['click', 'ratchet', 'crownW'], trainBridge: ['minuteW'] };
  function pull(p, on = p.want === 0, quiet) {
    if (p.keep || p.id === 'stem' || on === !!p.want) return;
    p.want = on ? 1 : 0; for (const q of p.above) if (!q.want) q.hopT = 1; p.hopT = 0; snd.thunk();
    layout(); if (on) { setTimeout(() => { if (!p.want) return; act(p.id, true); }, calm ? 0 : 420); if (!quiet && SAY[p.id]) note(SAY[p.id], 5000); }
    else setTimeout(() => { if (!p.want) act(p.id, false); }, calm ? 0 : 800);
    if (CHAINED[p.id] && on) for (const c of CHAINED[p.id]) pull(parts[c], true, true);
    if (p.id === 'spring' && !on && parts.balance.want) pull(parts.balance, false, true);
    if (p.id === 'balance' && !on) pull(parts.spring, false, true);
    if (['click', 'ratchet', 'crownW'].includes(p.id) && !on && parts.barrelBridge.want) pull(parts.barrelBridge, false, true);
    if (p.id === 'minuteW' && !on && parts.trainBridge.want) pull(parts.trainBridge, false, true);
    refresh();
  }
  const WHEELS = ['barrel', 'centre', 'third', 'fourth', 'escape'];
  function act(id, off) {
    const before = Object.fromEntries(WHEELS.map(w => [w, mv.angle(w) + parts[w].vis])), hadBreak = mv.missing();
    if (off) mv.gone.add(id); else mv.gone.delete(id);
    if (id === 'balance' && off) { mv.om = 0; } if (id === 'balance' && !off) { mv.th = 1.9; mv.om = 0; }
    if (id === 'spring' && !off && abs(mv.th) < 1.5) { mv.th = 1.9; mv.om = 0; }
    if (hadBreak && !mv.missing()) { for (const k in mv.driven) mv.driven[k] = 0; mv.vfree = 0; mv.relock(); mv.th = max(1.9, abs(mv.th)); for (const w of WHEELS) parts[w].vis = wrap(before[w] - mv.angle(w)); }
    if (!mv.gone.size && !off) setTimeout(() => { if (!mv.gone.size && speed === 1) sync(); }, 300);
  }
  let busy = []; const each = (ps, on) => { busy.forEach(clearTimeout); busy = ps.map((p, i) => setTimeout(() => pull(p, on, true), calm ? 0 : i * 95)); };
  const putAll = now => { const ps = list.filter(p => p.want).sort((a, b) => a.lift - b.lift); if (now === true) ps.forEach(p => pull(p, false, true)); else each(ps, false); };
  const layFlat = () => { apartGoal = 0; $('apart').value = 0; Object.assign(goal, HOME); select(null); each(list.filter(p => !p.want && !p.keep && p.id !== 'stem').sort((a, b) => b.lift - a.lift), true); };

  // ---------- highlight
  const glow = new Map(); const lit = (p, k) => p?.group.traverse(c => { if (!c.isMesh || c.userData.decal || c.userData.glass || !c.material.color && !Array.isArray(c.material)) return; const one = x => { if (!glow.has(x)) { const y = x.clone(); y.emissive = new THREE.Color('#ff7a4a'); y.emissiveMap = null; y.emissiveIntensity = .14; glow.set(x, y); } return glow.get(x); }; if (k) { c.userData.mat ??= c.material; c.material = Array.isArray(c.userData.mat) ? c.userData.mat.map(one) : one(c.userData.mat); } else if (c.userData.mat) { c.material = c.userData.mat; c.userData.mat = null; } });
  function select(p) { if (sel === p) return; if (sel) lit(sel, false); sel = p; if (p) { lit(p, true); } refresh(); }
  function refresh() {
    $('card').hidden = !sel || tour >= 0; if (sel) { $('cname').textContent = sel.name; $('ctext').textContent = sel.text; const b = $('pull'); b.hidden = sel.keep || sel.id === 'stem'; b.textContent = sel.want ? 'Put it back' : 'Pull it out'; }
    $('flat').hidden = tour >= 0 || !(apartGoal > .02 || (list.some(p => p.want) && list.filter(p => p.want).length < 12)); $('home').hidden = tour >= 0 || !(list.some(p => p.want) || goal.d < .8 || apartGoal > .02 || abs(goal.x) + abs(goal.y) > 1); $('home').textContent = list.some(p => p.want) ? 'Put everything back' : 'Whole watch';
  }

  // ---------- camera
  const FOV = 24 * PI / 180;
  function base() { const a = v.w / v.h, fit = a > 1 ? 28.5 : 24.5 / a * (a < .7 ? 1.02 : 1.0); return max(fit, 28.5) / Math.tan(FOV / 2); }
  function place(dt) {
    const k = calm ? 1 : 1 - exp(-dt * 5.5); for (const i in cam) cam[i] += (goal[i] - cam[i]) * k;
    apart += (apartGoal - apart) * (calm ? 1 : 1 - exp(-dt * 7));
    idle += dt; sway += ((calm || Q.has('still') || idle < 1.5 ? 0 : 1) - sway) * (1 - exp(-dt * (idle < 1.5 ? 3 : .6))); const sw = sway, t = performance.now() / 1000, any = outEase * (need - 1), e = ease(clamp(apart));
    const y = cam.yaw + sw * .07 * sin(t * .31), p = cam.pitch + sw * .045 * sin(t * .23 + 1), d = base() * cam.d * (1 + any * (1 - min(1, abs(1 - cam.d))) + e * .55), z = cam.z + e * 24;
    // keep the watch centred in whatever space the panels leave free
    const low = tour >= 0 ? $('cap').offsetHeight + 30 : photo ? 0 : $('bar').offsetHeight + 30 + (v.w <= 1180 && !$('card').hidden ? $('card').offsetHeight + 10 : 0); const flat = max(ease(clamp((.3 - cos(y) * cos(p)) / .5)), ease(clamp(e * 3))); strapK += (flat - strapK) * (calm ? 1 : 1 - exp(-dt * 4)); parts.strap.spin.children.forEach(c => { if (c.morphTargetInfluences) c.morphTargetInfluences[0] = strapK; });
    lowS += (low - lowS) * k; const up = -lowS / v.h * d * Math.tan(FOV / 2) * (v.w > 1180 && tour < 0 ? .75 : 1);
    v.cam.position.set(cam.x + d * sin(y) * cos(p), cam.y + d * sin(p), z + d * cos(y) * cos(p)); v.cam.lookAt(cam.x, cam.y, z);
    v.cam.translateY(up); v.back.position.copy(v.cam.position);
    const s = v.key.shadow.camera, R = 26 + 26 * e + max(0, need - 1) * 60 * outEase; if (abs(s.right - R) > .5) { s.left = -R; s.right = R; s.top = R; s.bottom = -R; s.updateProjectionMatrix(); } v.key.target.position.set(0, 0, e * 20); v.key.position.set(-48, 62, 72 + e * 20);
  }
  let sway = 0, strapK = 0, outEase = 0, lowS = 80, photo = null;
  // autofocus on whatever is in the middle
  const mid = new THREE.Vector2(), fr = new THREE.Raycaster(); fr.firstHitOnly = true;
  function autofocus(dt) { if (frames % 5 === 0 || dt > .5) { mid.set(0, lowS / v.h * .8); fr.setFromCamera(mid, v.cam); const h = fr.intersectObjects(pick.filter(c => c.userData.part.group.visible), false)[0], far = v.cam.position.distanceTo(new THREE.Vector3(cam.x, cam.y, cam.z)); want = h && apart < .1 ? h.distance * Math.abs(fr.ray.direction.dot(v.cam.getWorldDirection(new THREE.Vector3()))) : far; } v.focus += (want - v.focus) * (1 - exp(-dt * 6)); }
  let want = 100;
  const home = () => { Object.assign(goal, HOME); apartGoal = 0; $('apart').value = 0; };
  function closer(p) { const b = p.box, c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()); if (p.want) { const q = slotOf(p); c.x = q[0]; c.y = q[1]; } if (p.id === 'stem') c.x = 20; const r = max(s.x, s.y) / 2; goal.x = c.x; goal.y = c.y; goal.d = clamp((r * 1.5 + 1.2) / 28.5, .1, 1); goal.yaw = -.3; goal.pitch = -.3; idle = 0; refresh(); }

  // ---------- moving everything
  const hs = parts.spring.hair, ms = parts.barrel.mainspring, SP = 13 * TAU, S0 = 62 * PI / 180;
  function hairspring(th) { hs.set(u => { const a = S0 - SP * (1 - u) + th * (1 - u), s = sin(PI * u), r = .5 + 1.95 * u + .0145 * th * s, w = .02 * th * s; return [r * cos(a) - w * cos(S0), r * sin(a) - w * sin(S0)]; }); }
  function mainspring() {
    const f = clamp(mv.turns / FULL), n = 1500, r1 = 6.28, A = 18.6, R = new Float64Array(n + 1), W = new Float64Array(n + 1); let a = 0;
    for (let i = 0; i <= n; i++) { const u = i / n, tight = Math.sqrt(1.55 * 1.55 + u * A), loose = Math.sqrt(r1 * r1 - A + u * A), k = ease(clamp((u - (f - .06) * 1.0) / .12)); let r = tight + (loose - tight) * (f > .98 ? ease(clamp((u - .985) / .015)) : k * (1 - f) + (1 - f) * .0 + ease(clamp((u - .97) / .03)) * f); r = max(r, tight); if (u < .02) r = 1.0 + (r - 1.0) * ease(u / .02); R[i] = r; }
    const L = PI * A / .2; for (let i = n - 1; i >= 0; i--) { a -= L / n / ((R[i] + R[i + 1]) / 2) * .62; W[i] = a; } ms.set(u => { const i = Math.round(u * n); return [R[i] * cos(W[i]), R[i] * sin(W[i])]; });
  }
  const rot = (id, a) => { parts[id].spin.rotation.z = a; };
  function pose(dt) {
    for (const w of WHEELS) { const p = parts[w]; p.vis *= exp(-dt * 9); rot(w, (mv.gone.has(w) ? p.rest ??= mv.angle(w) : (p.rest = null, mv.angle(w))) + p.vis + (w === 'escape' ? p.escOff : 0)); }
    rot('pallet', parts.pallet.escOff + mv.phi); rot('balance', parts.balance.escOff + mv.th); hairspring(mv.gone.has('spring') ? 0 : mv.th);
    if (abs(mv.turns - lastSpring) > .012) { mainspring(); lastSpring = mv.turns; }
    const kh = calm ? 1 : 1 - exp(-dt * 6);
    if (handGoal != null) { hand += (handGoal - hand) * kh; sec += (secGoal - sec) * kh; if (abs(handGoal - hand) < 1e-5 && abs(secGoal - sec) < 1e-4) { hand = handGoal; sec = secGoal; handGoal = null; } }
    const a = mv.angle('centre') + parts.centre.vis + hand; rot('minuteHand', a); rot('cannon', a); rot('minuteW', -a * N.cannon / N.minute); rot('hourW', a / 12); rot('hourHand', a / 12); rot('secondsHand', mv.angle('fourth') + parts.fourth.vis + sec);
    for (const id of ['hourHand', 'minuteHand', 'secondsHand']) { const p = parts[id]; if (p.go) p.spin.rotation.z = wrap(p.spin.rotation.z) * (1 - p.go); }
    const wr = windRot - (mv.clickSpin || 0) * TAU; rot('ratchet', wr); rot('crownW', -wr * N.ratchet / N.crown); parts.stem.axis.rotation.x = wr * N.ratchet / 12;
    const tooth = (wr / TAU * N.ratchet % 1 + 1) % 1; rot('click', parts.click.want ? 0 : -.13 * (tooth < .85 ? tooth / .85 : (1 - tooth) / .15));
    parts.gauge.needle.rotation.z = -(-120 + clamp(mv.reserve() / 46) * 240) * PI / 180;
    let anyOut = 0; const e = ease(clamp(apart));
    for (const p of list) {
      const wantOut = p.want || (tourLift.has(p.id) ? 1 : 0); p.out = clamp(p.out + sign(wantOut - p.out) * min(abs(wantOut - p.out), dt / (calm ? .01 : .95))); if (p.hopT > 0) p.hopT = max(0, p.hopT - dt / (calm ? .01 : 1.15));
      const o = p.out, rise = ease(clamp(o / .4)), go = ease(clamp((o - .22) / .78)), hopK = p.hopT ? sin(PI * clamp(1 - p.hopT)) : 0, own = clamp(e * 1.25 - .25 * (1 - p.lift / 60)); anyOut = max(anyOut, p.want ? go : 0); p.go = tourLift.has(p.id) && !p.want ? 0 : go;
      let x = 0, y = 0, z = p.lift * own + hopK * (14 + p.lift * .35) * (1 - o); if (p.side) x = p.side * e;
      if (o > 0) { const g = p.slot ? slotOf(p) : [0, 0]; if (!p.at2) p.at2 = [...g]; const kk = calm ? 1 : 1 - exp(-dt * 5); p.at2[0] += (g[0] - p.at2[0]) * kk; p.at2[1] += (g[1] - p.at2[1]) * kk; const s = p.at2, c = p.cx ??= p.box.getCenter(new THREE.Vector3()); if (tourLift.has(p.id) && !p.want) { z += go * 0; x += go * (c.x >= 0 ? 70 : -70); z += rise * 12; } else { x = x * (1 - go) + (s[0] - c.x) * go; y = (s[1] - c.y) * go; z = z * (1 - go) + sin(PI * clamp(o)) * 16 + go * (2 - p.box.min.z); } }
      else p.at2 = null;
      p.group.position.set(x, y, z); p.group.visible = !(tourLift.has(p.id) && !p.want && o > .97);
    }
    outEase += (anyOut - outEase) * (1 - exp(-dt * 3));
  }

  // ---------- light
  const day = { a: new THREE.Color('#d9a088'), b: new THREE.Color('#8f4a3c') }, dark = { a: new THREE.Color('#141c22'), b: new THREE.Color('#05070a') }, lumes = [0, 1, 2].map(i => {
    const l = new THREE.SpotLight('#5affc4', 0, 60, .74, .25, 1.2), a = 1.2 + i * TAU / 3; l.position.set(8 * cos(a), 8 * sin(a), 24); l.target.position.set(0, 0, 3); v.scene.add(l, l.target); return l;
  });   // the glowing numbers light the inside. Cones, so it doesn't leak through the case
  function light(dt) {
    const was = night; night += (nightGoal - night) * (1 - exp(-dt * 3.2)); if (abs(night - was) < 1e-5 && was !== 0) return; const n = night, d = 1 - n;
    v.scene.environment = n > .5 ? v.envNight : v.envDay; v.scene.environmentIntensity = n > .5 ? clamp((n - .5) * 2) * 1.0 : clamp(1 - n * 1.9, .03, 1);
    v.key.intensity = 1.5 * d * d * d; v.back.material.uniforms.a.value.lerpColors(day.a, dark.a, n); v.back.material.uniforms.b.value.lerpColors(day.b, dark.b, n);
    const g = ease(clamp(n * 1.4 - .4)); m.lume.emissiveIntensity = 1.5 * g; m.dial.emissiveIntensity = 1.15 * g; for (const l of lumes) l.intensity = 7 * g; v.bloom.strength = .07 + .22 * g; v.bloom.threshold = 2.4 - 1.9 * g;
  }

  // ---------- readouts
  const tr = $('trace').getContext('2d');
  function health() {
    if ($('health').hidden) return; const run = mv.amp > 60 && !mv.gone.size && mv.turns > 0, r = Math.round(mv.rate);
    $('hrate').textContent = !run ? 'Stopped' : r === 0 ? 'Spot on' : `${abs(r)} s a day ${r > 0 ? 'fast' : 'slow'}`; $('hamp').textContent = run ? Math.round(mv.amp) + '\u00b0' : '0\u00b0'; $('hpow').textContent = Math.floor(mv.reserve()) + ' hours';
    const c = tr.canvas, L = mv.log; tr.clearRect(0, 0, c.width, c.height); tr.fillStyle = getComputedStyle(document.body).color; const z = L.length ? L[max(0, L.length - 140)] : 0;
    for (let i = max(0, L.length - 140), k = 0; i < L.length; i++, k++) { let y = (L[i] - z) * 2200; y = ((y + 75) % 150 + 150) % 150; tr.fillRect(k * 4, y + (i % 2 ? 5 : -5), 3.4, 3.4); }
  }

  // ---------- input
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(); ray.firstHitOnly = true;
  let hovered = null, seen = 0, hovAt = [0, 0];   // clicking takes the part the label is showing, even if it swung away meanwhile
  function hit(x, y, r = 9) {
    const on = pick.filter(c => c.userData.part.group.visible), at = (x, y) => { mouse.set(x / v.w * 2 - 1, 1 - y / v.h * 2); ray.setFromCamera(mouse, v.cam); return ray.intersectObjects(on, false)[0]?.object.userData.part || null; };
    const p = at(x, y); if (p && !['plate', 'case', 'strap', 'bezel', 'dial'].includes(p.id)) return p;
    // just missed something small? take the nearest small part instead of the big thing behind it
    for (const k of [.5, 1]) for (let i = 0; i < 8; i++) { const q = at(x + r * k * cos(i * PI / 4), y + r * k * sin(i * PI / 4)); if (q && (SMALL.has(q.id))) return q; }
    return p;
  }
  const ptr = new Map(); let moved = 0, pinch = 0, onCrown = false, downPart = null, mx = -1, my = -1;
  const wake = () => { idle = 0; snd.start(); };
  canvas.addEventListener('pointerdown', e => { if (photo) return; wake(); canvas.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; downPart = hovered && e.pointerType !== 'touch' && hypot(e.clientX - hovAt[0], e.clientY - hovAt[1]) < 4 ? hovered : hit(e.clientX, e.clientY, e.pointerType === 'touch' ? 18 : 9); onCrown = downPart?.id === 'stem' && ptr.size === 1; canvas.classList.add('grab'); $('tip').hidden = true; if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = hypot(a[0] - b[0], a[1] - b[1]); } });
  canvas.addEventListener('pointermove', e => {
    mx = e.clientX; my = e.clientY; const o = ptr.get(e.pointerId); if (!o) return; idle = 0; const dx = e.clientX - o[0], dy = e.clientY - o[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]); moved += abs(dx) + abs(dy);
    if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = hypot(a[0] - b[0], a[1] - b[1]); if (pinch) goal.d = clamp(goal.d * pinch / d, .1, 1.7); pinch = d; return; }
    if (onCrown) { wind(max(0, -dy) * .006); return; }
    goal.yaw -= dx * .0062; goal.pitch = clamp(goal.pitch + dy * .0062, -1.35, 1.35);
  });
  const up = e => { if (!ptr.has(e.pointerId)) return; ptr.delete(e.pointerId); pinch = 0; canvas.classList.remove('grab'); if (moved < 7 && e.type === 'pointerup' && tour < 0) { select(downPart === sel ? null : downPart); if (e.pointerType === 'touch') hoverSet(null); } else if (moved > 7 && !onCrown) hinted = true; onCrown = false; refresh(); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('pointerleave', () => { mx = -1; hoverSet(null); });
  canvas.addEventListener('dblclick', e => { if (photo) return; const p = hit(e.clientX, e.clientY); if (p) { select(p); closer(p); } });
  canvas.addEventListener('wheel', e => { e.preventDefault(); idle = 0; const f = exp(clamp(e.deltaY, -120, 120) * .0016), old = goal.d; goal.d = clamp(goal.d * f, .1, 1.7);
    // zoom towards the pointer
    if (f < 1) { const h = base() * Math.tan(FOV / 2) * (old - goal.d), nx = (e.clientX / v.w * 2 - 1) * v.w / v.h, ny = 1 - e.clientY / v.h * 2; goal.x = clamp(goal.x + nx * h * cos(cam.yaw), -20, 20); goal.y = clamp(goal.y + ny * h * cos(cam.pitch), -20, 20); } else { const k = clamp((goal.d - old) / max(.02, 1 - old)); goal.x *= 1 - k; goal.y *= 1 - k; } refresh(); }, { passive: false });
  function hoverSet(p, x, y) { const t = $('tip'); if (p !== hover) { if (hover && hover !== sel) lit(hover, false); hover = p; if (p && p !== sel) lit(p, true); canvas.classList.toggle('part', !!p); t.textContent = p?.name || ''; } t.hidden = !p || ptr.size > 0 || tour >= 0; if (p) t.style.transform = `translate(${min(x + 16, v.w - 170)}px,${max(8, y - 40)}px)`; }
  addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' && e.target.type !== 'range') return; if (e.key === 'Escape') { if (photo) $('resume').click(); else if (tour >= 0) endTour(); else if (sel) select(null); else { putAll(); home(); refresh(); } } if (document.activeElement === canvas) { const s = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, .15], ArrowDown: [0, -.15] }[e.key]; if (s) { goal.yaw += s[0]; goal.pitch = clamp(goal.pitch + s[1], -1.35, 1.35); idle = 0; } } });

  let toothN = 0;
  function wind(a) {
    if (mv.gone.has('barrel') || mv.gone.has('click') || mv.gone.has('ratchet')) return note('It can\u2019t be wound with that part missing.'); const wasDead = mv.turns < .02, got = mv.wind(a); windRot += got * TAU;
    const n = Math.floor(windRot / TAU * N.ratchet); if (n !== toothN) { toothN = n; snd.click(); } if (a > 0 && got === 0 && !fullSaid) { fullSaid = 1; note('Fully wound: 46 hours.'); setTimeout(() => fullSaid = 0, 5000); }
    if (wasDead && mv.turns > .15 || (abs(mv.th) < .3 && mv.amp < 20 && mv.turns > .15 && !mv.gone.size && !kicked)) { kicked = 1; mv.th = 1.9; mv.om = 0; setTimeout(() => { kicked = 0; sync(); }, 1500); note('And it\u2019s alive again.'); }
  }
  let fullSaid = 0, kicked = 0;
  const wb = $('wind'); wb.addEventListener('pointerdown', e => { wake(); winding = 1; wb.setPointerCapture(e.pointerId); if (mv.turns < FULL * .97) note('Hold to wind the mainspring.', 2500); }); for (const t of ['pointerup', 'pointercancel', 'blur']) wb.addEventListener(t, () => winding = 0); wb.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { wake(); winding = 1; } }); wb.addEventListener('keyup', () => winding = 0);
  function setSpeed(s) { const was = speed; speed = s; document.querySelectorAll('[data-s]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.s === s))); if (s === 1 && was !== 1 && !mv.gone.size) setTimeout(() => speed === 1 && sync(), 150); }
  document.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { wake(); setSpeed(+b.dataset.s); });
  $('apart').addEventListener('input', e => { wake(); const x = e.target.value / 1000; if (apartGoal < .02 && x >= .02) Object.assign(goal, wide() ? { yaw: -.95, pitch: .34 } : { yaw: -.5, pitch: -.98 }, { x: 0, y: 0, d: 1, z: 1.5 }); if (x < .02 && apartGoal >= .02) Object.assign(goal, HOME); apartGoal = x; refresh(); });
  $('night').onclick = e => { wake(); nightGoal = nightGoal ? 0 : 1; e.currentTarget.setAttribute('aria-pressed', String(!!nightGoal)); document.body.classList.toggle('dark', !!nightGoal); };
  $('snd').onclick = e => { wake(); snd.set(!snd.on); e.currentTarget.setAttribute('aria-pressed', String(snd.on)); };
  $('hbtn').onclick = e => { wake(); const h = $('health'); h.hidden = !h.hidden; e.currentTarget.setAttribute('aria-pressed', String(!h.hidden)); };
  $('reg').oninput = e => { const x = +e.target.value; mv.trim = TRIM + x * 2 * 1.2 / 86400 * 2; $('regv').textContent = x === 0 ? 'centred' : x > 0 ? 'faster' : 'slower'; }; const TRIM = 8.6e-5; mv.trim = TRIM; $('regv').textContent = 'centred';
  $('pull').onclick = () => sel && pull(sel); $('look').onclick = () => sel && closer(sel); $('flat').onclick = () => { wake(); layFlat(); }; $('home').onclick = () => { if (list.some(p => p.want)) putAll(); else home(); select(null); refresh(); };
  $('engr').onclick = () => { wake(); $('eng').hidden = false; $('ename').value = who.name; $('ename').focus(); select(null); }; $('ecan').onclick = () => $('eng').hidden = true;
  $('eng').onsubmit = e => { e.preventDefault(); who.name = $('ename').value.trim(); store.set('name', who.name); eng.redraw(); $('eng').hidden = true; home(); Object.assign(goal, { x: 5.8, y: -9.8, d: .2, yaw: -.12, pitch: .1 }); refresh(); };

  // ---------- the tour
  function step(i) {
    if (i >= TOUR.length) return endTour(); if (i < 0) return; tour = i; const s = TOUR[i]; select(null); hoverSet(null); putAll(true); apartGoal = 0; $('apart').value = 0; tourLift = new Set(s.away || []); setSpeed(s.speed || 1); Object.assign(goal, HOME, s.cam); if (!wide()) goal.d *= 1.25;
    $('captext').textContent = s.text; $('cap').hidden = false; $('bar').hidden = true; $('tback').hidden = i === 0; $('tnext').textContent = i === TOUR.length - 1 ? 'Done' : 'Next'; tourLit.forEach(p => lit(p, false)); tourLit = (s.lit || []).map(k => parts[k]); tourLit.forEach(p => lit(p, true)); setTimeout(() => { tourLit.forEach(p => lit(p, false)); tourLit = []; }, 1800); refresh();
  }
  let tourLit = [];
  function endTour() { tour = -1; tourLift = new Set(); $('cap').hidden = true; $('bar').hidden = false; setSpeed(1); home(); refresh(); }
  $('tour').onclick = () => { wake(); $('health').hidden = true; $('hbtn').setAttribute('aria-pressed', 'false'); step(0); }; $('tnext').onclick = () => step(tour + 1); $('tback').onclick = () => step(tour - 1); $('tend').onclick = endTour;

  // ---------- run
  const size = () => { if (photo) return; v.resize(); layout(); document.documentElement.style.setProperty('--bar', $('bar').offsetHeight + 'px'); }; addEventListener('resize', size); size();
  let hinted = false, prev = performance.now(), frames = 0, acc = 0, cnt = 0, judge = 0, ceil = 0;
  document.addEventListener('visibilitychange', () => { if (!document.hidden) prev = performance.now() - hiddenGap(); else hid = performance.now(); }); let hid = 0; const hiddenGap = () => hid ? performance.now() - hid : 0;
  // ---------- photo
  async function shoot() {
    wake(); select(null); hoverSet(null); $('health').hidden = true; $('hbtn').setAttribute('aria-pressed', 'false'); $('note').classList.remove('show'); $('bar').hidden = true; $('home').hidden = $('flat').hidden = true; $('dev').hidden = false; $('save').hidden = true; $('devt').textContent = 'Developing';
    const k = min(level > 1 ? 1.25 : 2, 3840 / max(v.w, v.h)), w = Math.round(v.w * k), h = Math.round(v.h * k), n = level > 1 ? 96 : 256; photo = v.exposure(w, h); let i = 0; const run = photo;
    snd.whirr(0); snd.click(1.4);
    while (i < n && photo === run) { const t = performance.now(); do { photo.add(); i++; v.r.getContext().flush(); } while (i < n && performance.now() - t < 24 && i % 4); photo.develop(); $('devt').textContent = `Developing ${Math.round(i / n * 100)}%`; await new Promise(requestAnimationFrame); }
    if (photo !== run) return; photo.develop(); $('devt').textContent = `${w} \u00d7 ${h}`; $('save').hidden = false; window.developed = 1;
  }
  $('photo').onclick = shoot;
  $('resume').onclick = () => { if (!photo) return; photo.done(); photo = null; $('dev').hidden = true; $('bar').hidden = false; prev = performance.now(); refresh(); if (speed === 1 && !mv.gone.size) sync(); frame(); };
  $('save').onclick = () => { photo.develop(); canvas.toBlob(async b => { if (window.claude?.use) { const d = await window.claude.use('downloads').catch(() => null); if (!d) return void ($('devt').textContent = 'Saving is not available here'); try { await d.save({ filename: 'one-of-one.png', data: b }); } catch { } return; } const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'one-of-one.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }); };
  // leave it alone and the controls step aside
  let quiet = 0; for (const t of ['pointermove', 'pointerdown', 'keydown', 'wheel']) addEventListener(t, () => { quiet = 0; document.body.classList.remove('quiet'); }, { passive: true });
  function frame() {
    if (photo || window.film) return;
    // nobody is touching it: 60 a second is plenty
    const t = performance.now(); if (idle > 10 && t - prev < 14.5) return void requestAnimationFrame(frame); let dt = (t - prev) / 1000; prev = t; if (Q.has('dt')) dt = +Q.get('dt');
    if (dt > .4) { mv.skip(dt * speed); if (speed === 1 && !mv.gone.size && mv.turns > 0) sync(true); dt = .016; }
    quiet += dt; if (quiet > 14 && tour < 0 && !sel && $('health').hidden && $('eng').hidden && !winding && !Q.has('still')) document.body.classList.add('quiet');
    if (winding) wind(dt * 1.1);
    const e0 = mv.events.length ? mv.events[mv.events.length - 1].t : 0, mt = mv.t, a0 = mv.al; mv.advance(dt * speed);
    for (const e of mv.events) if (e.t > e0 && e.t >= mt - 1e-9) snd.tick(e, (e.t - mt) / speed, speed);
    snd.whirr(mv.missing() ? (mv.vfree * PER.barrel * .12) : 0);
    if (mx >= 0 && !ptr.size && frames % 3 === 0 && tour < 0) {
      // mouse held still over something that swings: it comes back three times a second, so don't let the label flicker
      const h = hit(mx, my), now = performance.now(), still = hypot(mx - hovAt[0], my - hovAt[1]) < 2; if (h === hovered) seen = now; else if (!still || !hovered || !SMALL.has(hovered.id) || now - seen > 600) { hovered = h; seen = now; }
      hoverSet(hovered, mx, my); hovAt = [mx, my];
    }
    pose(dt); light(dt); place(dt); autofocus(dt); v.render(); if (frames % 6 === 0) health();
    const dead = mv.turns <= 0 && !mv.gone.size; if (dead && !winding && frames % 400 === 60) note('Out of power. Hold Wind to bring it back.', 6000);
    // settle on the best quality this machine can hold
    if (frames > 30 && !document.hidden && !Q.has('dt') && !Q.has('q') && t > judge) {
      acc += dt; cnt++; if (acc > 1.6) { const ms = acc / cnt * 1000; acc = cnt = 0; if (ms > 27 && level < 4) { ceil = level + 1; setLevel(level + 1); judge = t + 700; } else if (ms < 15 && level > ceil) { setLevel(level - 1); judge = t + 700; } }
    }
    if (++frames === 3) { $('load').classList.add('off'); window.ready = 1; if (!Q.has('t')) setTimeout(() => { if (!hinted && !sel && mv.turns > 0) note('Drag to look around. Click any part.', 6000); }, 1200); }
    requestAnimationFrame(frame);
  }
  window.watch = { mv, parts, goal, cam, pull, select, closer, home, setSpeed, step, endTour, sync, v, m, get speed() { return speed; }, set apart(x) { apartGoal = apart = x; }, set night(x) { if (!!x !== !!nightGoal) $('night').click(); night = x ? .999 : .001; }, get level() { return level; }, hand: () => [wrap(parts.hourHand.spin.rotation.z), wrap(parts.minuteHand.spin.rotation.z), wrap(parts.secondsHand.spin.rotation.z)], putAll, layFlat, get frames() { return frames; }, jump() { Object.assign(cam, goal); }, shoot, frame, film: { target() { return new THREE.Vector3(cam.x, cam.y, cam.z + ease(clamp(apart)) * 24); }, centre() { lowS = 0; }, get apart() { return apart; }, dark(x) { nightGoal = x; night = x - .0004; light(.2); }, turn(a) { windRot += a; }, pose, light, place, autofocus, wind, set tourLift(x) { tourLift = new Set(x); }, set idle(x) { idle = x; }, snd } };
  await Promise.race([v.warm().catch(() => { }), new Promise(r => setTimeout(r, 6000))]);
  frame();
};
setTimeout(start, 30);
