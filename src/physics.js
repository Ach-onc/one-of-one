// The watch as physics: mainspring -> gear train -> escapement -> balance and hairspring. SI units and radians.
import { N, TAU } from './calibre.js';
import { limit, forkAngle, LIFT, LIFT_BAL, STEP } from './escapement.js';
const DT = 1 / 20000;
export const FULL = 7.2;                                          // turns of mainspring
const PER = { fourth: N.fourth / N.escapeP };                      // escape wheel turns for one turn of each
PER.third = PER.fourth * N.third / N.fourthP; PER.centre = PER.third * N.centre / N.thirdP; PER.barrel = PER.centre * N.barrel / N.centreP;
export { PER };
const I = 1.4e-9, W0 = TAU * 3, K0 = I * W0 * W0, Q = 235;
export const CHAIN = ['barrel', 'centre', 'third', 'fourth', 'escape', 'pallet'];
const FREE = { ratchet: 0, barrel: 0, centre: 3, third: 1, fourth: .35, escape: .16, pallet: .0125 }; // barrel turns a second when let go

export class Movement {
  constructor() {
    this.turns = FULL * .8; this.t = 0;
    this.th = 4.2; this.om = 0;                                    // balance angle and speed
    this.phi = -LIFT.bank; this.al = 0; this.va = 0;               // lever, escape wheel angle and speed
    this.coast = 0;                                                // wheels cut off from the mainspring
    this.trim = 0; this.gone = new Set(); this.hold = false;
    this.engage('entry', 0);
    this.al = this.lim(); this.beats = 0; this.amp = 240; this.rate = 0; this.beatErr = 0;
    this.cross = []; this.events = []; this.peak = 0; this.acc = 0; this.log = [];
    this.driven = { barrel: 0, centre: 0, third: 0, fourth: 0, escape: 0 };   // extra angle (in escape wheel radians) after the train is split
    this.vfree = 0;
  }
  engage(s, k) { this.stone = s; this.k = k; }
  lim() { return limit(this.stone, this.phi) + this.k * STEP; }
  torque() {                                                       // at the escape wheel, N m
    const n = this.turns; if (n <= 0) return 0;
    return 1.42e-6 * (.74 + .26 * n / FULL) * Math.min(1, n / .35);
  }
  missing() { for (const c of CHAIN) if (this.gone.has(c)) return c; return null; }
  step() {
    const g = this.gone, dt = DT, miss = this.brk;
    const T = miss && miss !== 'pallet' ? 0 : this.torque();
    // --- balance
    let tau = 0;
    const bal = !g.has('balance') && !this.hold, pal = !g.has('pallet');
    if (bal) {
      const k = g.has('spring') ? 0 : K0 * (1 + this.trim);
      const inFork = Math.abs(this.th) < LIFT_BAL && pal;
      if (pal && !g.has('escape')) {
        if (inFork) {
          const p0 = this.phi, p1 = forkAngle(this.th);
          if (!this.was) this.ev('unlock');
          const l0 = this.lim();
          this.phi = p1; const l1 = this.lim();
          const contact = this.al >= l0 - 2e-5;
          if (l1 === Infinity) this.drop();
          else if (contact) {
            // virtual work: what the wheel gains or gives as the lever moves is what the balance feels
            const h = 1e-4 * Math.sign(this.om || 1), a = this.limAt(forkAngle(this.th + h)), b = this.limAt(p1);
            if (a !== Infinity) { const s = (a - b) / h * T; tau = s * this.om > 0 ? s * .72 : s * 1.35; }
            if (!this.imp && (this.stone === 'entry' ? p1 > -LIFT.unlock : p1 < LIFT.unlock)) { this.imp = true; this.ev('impulse'); }
          }
          if (this.al > this.lim()) { this.al = this.lim(); this.va = Math.min(0, this.va); }
        } else {
          this.phi = this.th > 0 ? -LIFT.bank : LIFT.bank;
          if (this.lim() === Infinity) this.drop();
          if (this.al > this.lim()) this.al = this.lim();
        }
        this.was = inFork;
      } else if (inFork) this.phi = forkAngle(this.th); else if (pal) this.phi = this.th > 0 ? -LIFT.bank : LIFT.bank;
      const fr = 1.1e-9 * Math.sign(this.om);
      const acc = (-k * this.th + tau - fr) / I - this.om * W0 / Q;
      if (Math.abs(this.om) < 2e-3 && Math.abs(-k * this.th + tau) < 1.1e-9) this.om = 0;
      else {
        const o0 = this.om, t0 = this.th;
        this.om += acc * dt; this.th += this.om * dt;
        if (g.has('spring') && Math.abs(this.th) > 3) { this.th = 3 * Math.sign(this.th); this.om *= -.6; }
        if (o0 * this.om <= 0) this.peak = Math.abs(this.th);
        if (t0 * this.th < 0) this.zero(this.t + dt * t0 / (t0 - this.th), Math.sign(this.om));
      }
    }
    // --- escape wheel falls until something stops it
    if (!g.has('escape')) {
      if (pal && !(miss && miss !== 'pallet')) {
        const l = this.lim();
        if (this.al < l - 1e-9) {
          this.va += T / 3.2e-12 * dt; this.va *= 1 - 60 * dt; this.al += this.va * dt;
          if (this.al >= l) { this.al = l; if (this.fell) { this.ev('lock'); this.fell = false; } this.va = 0; }
        } else this.va = 0;
      }
    }
    this.t += dt;
  }
  limAt(phi) { const p = this.phi; this.phi = phi; const l = this.lim(); this.phi = p; return l; }
  drop() {
    const s = this.stone === 'entry' ? 'exit' : 'entry'; let k = this.k - 4;
    const l = limit(s, this.phi); if (l === Infinity) return;
    while (l + k * STEP < this.al - .02) k++;
    this.engage(s, k); this.fell = true; this.imp = false; this.beats++;
  }
  ev(type) { this.events.push({ type, t: this.t, amp: this.amp, dir: this.th > 0 ? 1 : 0 }); if (this.events.length > 60) this.events.shift(); }
  zero(t, dir) {
    const c = this.cross; c.push([t, dir]); if (c.length > 26) c.shift();
    this.amp = this.peak * 180 / Math.PI;
    const n = c.length;
    if (n > 2) {
      const last = c[n - 1][0] - c[n - 2][0], prev = c[n - 2][0] - c[n - 3][0];
      this.beatErr = Math.abs(last - prev) / 2 * 1000;
      const span = (n - 1) & ~1, per = (c[n - 1][0] - c[n - 1 - span][0]) / (span / 2);
      this.rate = (1 / 3 / per - 1) * 86400;
      this.log.push((t * 6 % 1)); if (this.log.length > 400) this.log.shift();
    }
  }
  // move forward by real seconds
  advance(sec) {
    this.brk = this.missing(); const a0 = this.al;
    this.acc += sec; let n = Math.floor(this.acc / DT); this.acc -= n * DT;
    while (n-- > 0) this.step();
    // power
    const m = this.brk;
    if ((this.gone.has('click') || this.gone.has('ratchet')) && this.turns > 0 && !this.gone.has('barrel')) { this.turns = Math.max(0, this.turns - sec * (2.2 + this.turns)); this.clickSpin = (this.clickSpin || 0) + sec * (2.2 + this.turns); }
    if (m && this.turns > 0 && m !== 'barrel' || (this.vfree > 1e-4 && m)) {
      const want = this.turns > 0 ? FREE[m] * Math.min(1, .25 + this.turns / 3) : 0;
      this.vfree += (want - this.vfree) * (1 - Math.exp(-sec * (want > this.vfree ? 2.2 : 3)));
      const d = this.vfree * sec; this.turns = Math.max(0, this.turns - d);
      const e = d * PER.barrel * TAU;
      for (const c of CHAIN) { if (c === m) break; if (c in this.driven && c !== 'escape') this.driven[c] += e; else if (c === 'escape') this.al += e; }
      if (m === 'pallet') for (const c in this.driven) this.driven[c] -= c === 'escape' ? 0 : e;   // whole train still joined: only al counts
    } else this.vfree = 0;
    if (!m) this.turns = Math.max(0, this.turns - (this.al - a0) / TAU / PER.barrel);
    this.lastV = (this.al - a0) / Math.max(sec, 1e-6);
  }
  // skip a long gap (tab was asleep) without simulating every swing
  skip(sec) {
    if (this.missing() || this.gone.has('balance') || this.gone.has('spring') || this.hold || this.amp < 90) return;
    const left = this.turns * PER.barrel * 30 / 6, s = Math.min(sec, left);
    const pairs = Math.floor(s * 3); this.al += pairs * STEP; this.k += pairs; this.beats += pairs * 2;
    this.turns = Math.max(0, this.turns - pairs * STEP / TAU / PER.barrel); this.t += pairs / 3; this.cross = [];
  }
  relock() {                                                       // the lever and wheel meet again: find which stone catches, and which tooth
    if (limit(this.stone, this.phi) === Infinity) this.stone = this.stone === 'entry' ? 'exit' : 'entry';
    this.k = Math.ceil((this.al - limit(this.stone, this.phi)) / STEP - 1e-6); this.va = 0; this.fell = true; this.imp = false;
  }
  angle(w) {                                                       // wheel angle, anticlockwise positive
    const a = (this.al + this.driven[w]) / (w === 'escape' ? 1 : PER[w]);
    return { escape: 1, fourth: -1, third: 1, centre: -1, barrel: 1 }[w] * a;
  }
  wind(turns) { const b = this.turns; this.turns = Math.min(FULL, Math.max(0, b + turns)); return this.turns - b; }
  reserve() { return this.turns * PER.barrel * 30 / 6 / 3600; }    // hours
}
