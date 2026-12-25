// The tick, made from scratch. A watch tick is really three tiny knocks: jewel hits fork, tooth pushes, tooth lands.
export class Sound {
  constructor() { this.on = true; }
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = this.ctx = new A();
    this.out = c.createGain(); this.out.gain.value = this.on ? .5 : 0; const comp = c.createDynamicsCompressor(); this.out.connect(comp).connect(c.destination);
    const n = c.sampleRate, b = this.noise = c.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    // the case: a very short, bright room
    const L = n * .16 | 0, ir = c.createBuffer(2, L, n); for (let k = 0; k < 2; k++) { const q = ir.getChannelData(k); for (let i = 0; i < L; i++) q[i] = (Math.random() * 2 - 1) * Math.exp(-i / n * 48) * .5; }
    const v = this.room = c.createConvolver(); v.buffer = ir; const g = c.createGain(); g.gain.value = .35; v.connect(g).connect(this.out);
    this.wsrc = c.createBufferSource(); this.wsrc.buffer = b; this.wsrc.loop = true; this.wf = c.createBiquadFilter(); this.wf.type = 'bandpass'; this.wf.Q.value = 3; this.wg = c.createGain(); this.wg.gain.value = 0; this.wsrc.connect(this.wf).connect(this.wg).connect(this.out); this.wsrc.start();
  }
  set(on) { this.on = on; if (this.ctx) this.out.gain.setTargetAtTime(on ? .5 : 0, this.ctx.currentTime, .03); }
  knock(t, vol, freqs, dur, noiseF, slow = 1) {
    const c = this.ctx; if (!c || !this.on || c.state !== 'running') return; t = Math.max(t, c.currentTime);
    const s = c.createBufferSource(); s.buffer = this.noise; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = noiseF / slow; f.Q.value = 1.1; const g = c.createGain();
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(1e-4, t + dur * .5 * slow); s.connect(f).connect(g); g.connect(this.out); g.connect(this.room); s.start(t, Math.random() * .8); s.stop(t + dur * slow);
    for (const [fr, a] of freqs) { const o = c.createOscillator(), q = c.createGain(); o.frequency.value = fr / slow; q.gain.setValueAtTime(vol * a, t); q.gain.exponentialRampToValueAtTime(1e-4, t + dur * slow); o.connect(q); q.connect(this.out); q.connect(this.room); o.start(t); o.stop(t + dur * slow + .01); }
  }
  // e: {type, dir}; when: seconds from now; slow stretches the sound with time
  tick(e, when, speed) {
    if (!this.ctx) return; const t = this.ctx.currentTime + .02 + when, s = speed > .5 ? 1 : speed > .05 ? 1.7 : 2.6, up = e.dir ? 1 : 1.07;
    if (e.type === 'unlock') this.knock(t, .16, [[3150 * up, .25], [5200, .12]], .012, 4200, s);
    if (e.type === 'impulse') this.knock(t, .10, [[4100 * up, .2]], .010, 6100, s);
    if (e.type === 'lock') this.knock(t, .34, [[2480 * up, .32], [4350 * up, .22], [6900, .10]], .028, 5200, s);
  }
  click(v = 1) { if (this.ctx) this.knock(this.ctx.currentTime, .22 * v, [[1750, .5], [3300, .3]], .03, 2600); }
  thunk() { if (this.ctx) this.knock(this.ctx.currentTime, .3, [[420, .5], [1240, .25]], .06, 1500); }
  whirr(v) { if (!this.ctx) return; const t = this.ctx.currentTime; this.wg.gain.setTargetAtTime(Math.min(.16, v * .0035), t, .08); this.wf.frequency.setTargetAtTime(300 + Math.min(5200, v * 75), t, .1); }
}
