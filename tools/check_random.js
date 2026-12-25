// Pull parts out and put them back at random moments, thousands of ways. The spring must never jump and the watch must always restart.
import { Movement, CHAIN } from '../src/physics.js';
let bad = 0, s = 12345; const R = () => (s = s * 16807 % 2147483647) / 2147483647, t0 = performance.now(); let runs = 0;
while (performance.now() - t0 < 25000 && runs < 1500) {
  runs++; const m = new Movement(); m.trim = 8.6e-5; m.advance(.2 + R()); const ids = [...CHAIN.slice(1), 'balance', 'spring'], id = ids[R() * ids.length | 0], id2 = ids[R() * ids.length | 0];
  m.gone.add(id); m.advance(.05 + R() * .5); if (R() < .4) { m.gone.add(id2); m.advance(R() * .3); m.gone.delete(id2); m.advance(R() * .2); }
  const before = m.turns; m.gone.clear(); for (const k in m.driven) m.driven[k] = 0; m.vfree = 0; m.relock(); m.th = Math.max(1.9, Math.abs(m.th)); m.advance(.6); const b = m.beats; m.advance(1); const beats = m.beats - b, used = before - m.turns;
  if (!(used >= 0 && used < .01) || beats < 5 || beats > 7 || !Number.isFinite(m.al)) { if (bad++ < 5) console.log('BAD', id, id2, 'used', used, 'beats', beats, m.al); }
}
console.log(runs, 'random repairs,', bad, 'bad');
