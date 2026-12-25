// Print the enamel dials onto a picture. Returns the colour map and a mask of what glows in the dark.
import * as THREE from 'three';
import { P } from './calibre.js';
export function dialTexture(size = 4096) {
  const mk = bg => { const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, size, size); g.translate(size / 2, size / 2); g.scale(size / 34.4, -size / 34.4); return [c, g]; };
  const [c, g] = mk('#f3eee3'), [cl, l] = mk('#000'), ink = '#1b1d24';
  const text = (q, s, x, y, h, w = 500, fill = ink, sp = 0) => { q.save(); q.translate(x, y); q.scale(1, -1); q.font = `${w} ${h}px Jost, Futura, sans-serif`; if ('letterSpacing' in q) q.letterSpacing = sp + 'px'; q.textAlign = 'center'; q.textBaseline = 'alphabetic'; const m = q.measureText(s); q.fillStyle = fill; q.fillText(s, sp / 2, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); q.restore(); };
  const tick = (cx, cy, a, r0, r1, w, col = ink) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(cx + r0 * Math.sin(a), cy + r0 * Math.cos(a)); g.lineTo(cx + r1 * Math.sin(a), cy + r1 * Math.cos(a)); g.stroke(); };
  const T = Math.PI * 2;
  for (let i = 0; i < 60; i++) tick(0, 0, i / 60 * T, 16.28, 16.78, i % 5 ? .07 : .2);
  g.lineWidth = .05; g.strokeStyle = ink; for (const r of [16.28, 16.78]) { g.beginPath(); g.arc(0, 0, r, 0, T); g.stroke(); }
  for (let h = 1; h <= 12; h++) { const a = h / 12 * T, x = 14.93 * Math.sin(a), y = 14.93 * Math.cos(a); text(g, String(h), x, y, 2.2, 500, h === 12 ? '#b3262e' : ink); text(l, String(h), x, y, 2.2, 500, '#fff'); l.fillStyle = '#fff'; l.beginPath(); l.arc(16.53 * Math.sin(a), 16.53 * Math.cos(a), .13, 0, T); l.fill(); }
  const [fx, fy] = P.fourth;
  for (let i = 0; i < 60; i++) tick(fx, fy, i / 60 * T, i % 5 ? 3.42 : 3.3, 3.6, i % 5 ? .035 : .07);
  for (const s of [60, 15, 30, 45]) { const a = s / 60 * T; text(g, String(s), fx + 2.93 * Math.sin(a), fy + 2.93 * Math.cos(a), .72, 500); text(l, String(s), fx + 2.93 * Math.sin(a), fy + 2.93 * Math.cos(a), .72, 500, '#fff'); }
  // power gauge: 0 to 46 hours over 240 degrees
  { const [x, y] = P.gauge, A = h => (-120 + h / 46 * 240) / 360 * T; for (let h = 0; h <= 46; h += 2) tick(x, y, A(h), h % 12 && h !== 46 ? 1.88 : 1.72, 2.08, h % 12 && h !== 46 ? .04 : .08, h < 8 ? '#b3262e' : ink);
    for (const h of [0, 12, 24, 36, 46]) { const a = A(h), q = [x + 1.33 * Math.sin(a), y + 1.33 * Math.cos(a)]; text(g, String(h), ...q, .58, 500, h ? ink : '#b3262e'); text(l, String(h), ...q, .58, 500, '#fff'); } text(g, 'hours', x, y - 1.45, .5, 500); }
  const t = (c, srgb) => { const x = new THREE.CanvasTexture(c); x.anisotropy = 16; x.colorSpace = THREE.SRGBColorSpace; return x; };
  return { map: t(c), lume: t(cl) };
}
// Lettering cut into metal and filled with gold: the balance cock, and the back of the watch.
const letters = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = g.strokeStyle = '#fff'; g.lineJoin = 'round'; draw(g); const t = new THREE.CanvasTexture(c); t.anisotropy = 16; return { t, draw: () => { g.clearRect(0, 0, w, h); draw(g); t.needsUpdate = true; } }; };
const script = (g, s, x, y, px, max, lw) => { g.textAlign = 'center'; g.textBaseline = 'middle'; const f = p => { g.font = `${p}px "Pinyon Script", cursive`; }; f(px); const w = g.measureText(s).width; if (w > max) f(px * max / w); g.lineWidth = lw; g.strokeText(s, x, y); g.fillText(s, x, y); };
export function engravings(state, facts) {
  const cock = letters(1024, 512, g => { script(g, state.name || 'One of one', 512, 215, 270, 900, 6); g.font = '500 58px Jost, sans-serif'; g.fillText(state.name ? 'one of one' : 'by hand, in code', 512, 420); });
  const back = letters(2048, 2048, g => {
    const c = 1024; g.lineWidth = 3; for (const r of [985, 868]) { g.beginPath(); g.arc(c, c, r, 0, 7); g.stroke(); }
    g.font = '500 62px Jost, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const s = facts.join('   \u00b7   ') + '   \u00b7   ', W = g.measureText(s).width, k = 2 * Math.PI * 926 / W; let x = 0;
    for (const ch of s) { const w = g.measureText(ch).width, a = (x + w / 2) / W * 2 * Math.PI - Math.PI / 2; g.save(); g.translate(c + 926 * Math.cos(a), c + 926 * Math.sin(a)); g.rotate(a + Math.PI / 2); g.fillText(ch, 0, 4); g.restore(); x += w; }
    script(g, state.name || 'One of one', 655, 1230, 330, 760, 6); g.font = '500 60px Jost, sans-serif'; g.fillText(state.name ? 'number one of one' : 'number one', 655, 1470);
  });
  const mat = (t, color = '#c8892e') => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness: .28, alphaMap: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  // alphaMap reads green; the canvas is white on clear, so draw on black for it
  for (const o of [cock, back]) { const d = o.draw; o.draw = d; o.t.premultiplyAlpha = true; }
  return { cock: mat(cock.t), back: mat(back.t, '#4d1f16'), redraw: () => { cock.draw(); back.draw(); } };
}
