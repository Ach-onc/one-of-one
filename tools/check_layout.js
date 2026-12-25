import { P, D, clearances, N, wheels } from '../src/calibre.js';
console.log(Object.entries(P).map(([k, p]) => k + ' ' + p.map(v => v.toFixed(2))).join(' | '));
console.log('minutes hand turns per hour ratio', N.centre / N.thirdP * N.third / N.fourthP, 'beats/h', N.fourth / N.escapeP * 60 * N.escape * 2, 'motion', N.minute / N.cannon * N.hour / N.minuteP);
console.log(clearances().join('\n') || 'no clashes');
