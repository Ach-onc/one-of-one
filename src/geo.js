// Geometry tools: bevelled extrusion with proper smooth normals, gears, contours from distance fields.
import * as THREE from 'three';
import { TAU } from './calibre.js';
const { cos, sin, hypot, PI } = Math;

export const circle = (x, y, r, n = 48, ccw = true) => Array.from({ length: n }, (_, i) => { const a = (ccw ? 1 : -1) * i / n * TAU; return [x + r * cos(a), y + r * sin(a)]; });
export const area = p => { let s = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return s / 2; };
export const xf = (p, a = 0, x = 0, y = 0, s = 1) => p.map(([u, v]) => [x + s * (u * cos(a) - v * sin(a)), y + s * (u * sin(a) + v * cos(a))]);

// round the corners of a polygon; r is a number or one radius per corner
export function rounded(pts, r, seg = 6) {
  const out = [], n = pts.length;
  pts.forEach((p, i) => {
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], ri = Array.isArray(r) ? r[i] : r;
    let ax = a[0] - p[0], ay = a[1] - p[1], bx = b[0] - p[0], by = b[1] - p[1];
    const la = hypot(ax, ay), lb = hypot(bx, by), t = Math.min(ri, la * .49, lb * .49);
    if (t < 1e-4) { out.push(p); return; }
    ax /= la; ay /= la; bx /= lb; by /= lb;
    for (let k = 0; k <= seg; k++) { const u = k / seg, w = 1 - u; out.push([p[0] + ax * t * w * w + bx * t * u * u, p[1] + ay * t * w * w + by * t * u * u]); }
  });
  return out;
}

// loops[0] is the outline, the rest are holes. Groups: 0 top, 1 polished edge, 2 side, 3 bottom.
export function extrude(loops, z0, z1, { bevel = .03, bottomBevel = bevel, crease = .6 } = {}) {
  loops = loops.map((l, i) => { const c = l.filter((p, k) => { const q = l[(k + 1) % l.length]; return hypot(p[0] - q[0], p[1] - q[1]) > 1e-5; }); return (area(c) > 0) === (i === 0) ? c : c.slice().reverse(); });
  const pos = [], nor = [], uv = [], idx = [[], [], [], []];
  const push = (x, y, z, nx, ny, nz) => { pos.push(x, y, z); nor.push(nx, ny, nz); uv.push(x, y); return pos.length / 3 - 1; };
  const info = loops.map(l => {
    const n = l.length, e = l.map((p, i) => { const q = l[(i + 1) % n], d = hypot(q[0] - p[0], q[1] - p[1]); return [(q[1] - p[1]) / d, -(q[0] - p[0]) / d]; });
    return l.map((p, i) => {
      const a = e[(i + n - 1) % n], b = e[i], dot = a[0] * b[0] + a[1] * b[1];
      let mx = a[0] + b[0], my = a[1] + b[1]; const m = hypot(mx, my) || 1; mx /= m; my /= m;
      const k = Math.min(1.8, 1 / Math.max(.3, mx * b[0] + my * b[1]));
      return { p, mx, my, k, a, b, sharp: dot < cos(crease) };
    });
  });
  const inset = (v, b) => [v.p[0] - v.mx * v.k * b, v.p[1] - v.my * v.k * b];
  const cap = (b, z, nz, g) => {
    const L = info.map(l => l.map(v => inset(v, b))), V = L.map(l => l.map(p => new THREE.Vector2(...p)));
    const base = pos.length / 3; L.flat().forEach(p => push(p[0], p[1], z, 0, 0, nz));
    for (const t of THREE.ShapeUtils.triangulateShape(V[0], V.slice(1))) nz > 0 ? idx[g].push(base + t[0], base + t[1], base + t[2]) : idx[g].push(base + t[2], base + t[1], base + t[0]);
  };
  cap(bevel, z1, 1, 0); cap(bottomBevel, z0, -1, 3);
  const strip = (l, bA, zA, nA, bB, zB, nB, g) => {               // A is the lower ring; n = [outward, up]
    const n = l.length, v = (V, side, b, z, nn) => { const e = V.sharp ? (side ? V.b : V.a) : [V.mx, V.my], p = inset(V, b); return push(p[0], p[1], z, e[0] * nn[0], e[1] * nn[0], nn[1]); };
    for (let i = 0; i < n; i++) {
      const P = l[i], Q = l[(i + 1) % n];
      const a = v(P, 1, bA, zA, nA), b = v(Q, 0, bA, zA, nA), c = v(Q, 0, bB, zB, nB), d = v(P, 1, bB, zB, nB);
      idx[g].push(a, b, c, a, c, d);
    }
  };
  const s = Math.SQRT1_2, c1 = [.86, .5], c2 = [.5, .86];
  for (const l of info) {
    strip(l, 0, z0 + bottomBevel, [1, 0], 0, z1 - bevel, [1, 0], 2);
    if (bevel) strip(l, 0, z1 - bevel, c1, bevel, z1, c2, 1);
    if (bottomBevel) strip(l, bottomBevel, z0, [s, -s], 0, z0 + bottomBevel, [s, -s], 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx.flat()); let o = 0; idx.forEach((a, i) => { if (a.length) g.addGroup(o, a.length, i); o += a.length; });
  return g;
}

// profile: [[radius, z], ...] walked so the outside is on the left when z goes up. Sharp corners stay sharp.
export function lathe(prof, seg = 96, { crease = .5, arc = TAU } = {}) {
  const pos = [], nor = [], uv = [], idx = [], n = prof.length;
  const e = []; for (let i = 0; i < n - 1; i++) { const [r0, z0] = prof[i], [r1, z1] = prof[i + 1], d = hypot(r1 - r0, z1 - z0) || 1; e.push([(z1 - z0) / d, -(r1 - r0) / d]); }
  const avg = (a, b) => { if (!a) return b; if (!b) return a; if (a[0] * b[0] + a[1] * b[1] < cos(crease)) return null; const x = a[0] + b[0], y = a[1] + b[1], d = hypot(x, y); return [x / d, y / d]; };
  let v = 0;
  for (let i = 0; i < n - 1; i++) {
    const na = avg(e[i - 1], e[i]) || e[i], nb = avg(e[i], e[i + 1]) || e[i];
    for (let k = 0; k <= seg; k++) {
      const a = k / seg * arc, c = cos(a), s = sin(a);
      for (const [p, m] of [[prof[i], na], [prof[i + 1], nb]]) { pos.push(p[0] * c, p[0] * s, p[1]); nor.push(m[0] * c, m[0] * s, m[1]); uv.push(p[0] * c, p[0] * s); }
      if (k < seg) { const q = v + k * 2; idx.push(q, q + 2, q + 3, q, q + 3, q + 1); }
    }
    v += (seg + 1) * 2;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}

// Watch gears: straight radial flanks and a pointed-arch tip. phase = angle of one tooth's centre.
export function gear(n, m, phase = 0, pinion = n < 20) {
  const r = n * m / 2, pts = [], ha = PI / n * (pinion ? .40 : .47), root = r - m * (pinion ? 1.35 : 1.3), tip = r + m * (pinion ? .8 : .95);
  for (let i = 0; i < n; i++) {
    const c = phase + i / n * TAU, pt = (R, a) => pts.push([R * cos(c + a), R * sin(c + a)]);
    const gapA = PI / n - ha, wr = ha * r / root * .92;
    if (pinion) { const wide = ha * 1.0; pt(root, -PI / n); pt(root + m * .1, -PI / n + gapA * .75); pt(r, -wide); }
    else { pt(root, -PI / n + gapA * .35); pt(root + m * .12, -PI / n + gapA * .9); pt(r, -ha); }
    for (let k = 1; k < 8; k++) { const u = k / 8 * 2 - 1, f = 1 - Math.pow(Math.abs(u), pinion ? 2.2 : 1.7); pt(r + (tip - r) * f, ha * u); }
    pt(r, ha);
    if (pinion) pt(root + m * .1, PI / n - gapA * .75); else { pt(root + m * .12, PI / n - gapA * .9); pt(root, PI / n - gapA * .35); }
  }
  return pts;
}
// phase for gear B so its gap faces A's tooth. a/b = [centre, teeth], pa = A's phase
export function mate(ca, na, pa, cb, nb) {
  const b = Math.atan2(cb[1] - ca[1], cb[0] - ca[0]), pitch = TAU / na;
  let e = (pa - b) % pitch; if (e < 0) e += pitch;
  return b + PI + PI / nb - e * na / nb;
}
// windows between spokes
export function spokes(n, r0, r1, w0, w1, round = .25, phase = 0, bend = 0) {
  const holes = [];
  for (let i = 0; i < n; i++) {
    const a = phase + i / n * TAU, b = a + TAU / n, p = [], S = 14;
    const edge = (ang, sgn, R, w, bd) => { const d = Math.asin(Math.min(.95, w / 2 / R)); return ang + sgn * d + bd * (R - r0) / (r1 - r0); };
    const a0 = edge(a, 1, r0, w0, bend), a1 = edge(a, 1, r1, w1, bend), b1 = edge(b, -1, r1, w1, bend), b0 = edge(b, -1, r0, w0, bend);
    const side = (x0, x1, up, sg) => { for (let k = 1; k < 8; k++) { const u = up ? k / 8 : 1 - k / 8, R = r0 + (r1 - r0) * u, w = w0 + (w1 - w0) * u; const ang = edge(sg > 0 ? a : b, sg, R, w, bend); p.push([R * cos(ang), R * sin(ang), 0]); } };
    p.push([r0 * cos(a0), r0 * sin(a0), 1]); side(a0, a1, true, 1);
    p.push([r1 * cos(a1), r1 * sin(a1), 1]); for (let k = 1; k < S; k++) { const t = a1 + (b1 - a1) * k / S; p.push([r1 * cos(t), r1 * sin(t), 0]); }
    p.push([r1 * cos(b1), r1 * sin(b1), 1]); side(b0, b1, false, -1);
    p.push([r0 * cos(b0), r0 * sin(b0), 1]); for (let k = 1; k < 5; k++) { const t = b0 + (a0 - b0) * k / 5; p.push([r0 * cos(t), r0 * sin(t), 0]); }
    holes.push(roundMarked(p, round));
  }
  return holes;
}
// round only the marked corners, by walking back along the path
function roundMarked(p, r, seg = 7) {
  const n = p.length, L = []; let tot = 0; for (let i = 0; i < n; i++) { L.push(tot); const q = p[(i + 1) % n]; tot += hypot(q[0] - p[i][0], q[1] - p[i][1]); }
  const point = s => { s = (s % tot + tot) % tot; let i = 0; while (i < n - 1 && L[i + 1] <= s) i++; const q = p[(i + 1) % n], d = hypot(q[0] - p[i][0], q[1] - p[i][1]) || 1, u = (s - L[i]) / d; return [p[i][0] + (q[0] - p[i][0]) * u, p[i][1] + (q[1] - p[i][1]) * u]; };
  const out = [], cs = p.map((q, i) => q[2] ? L[i] : -1).filter(s => s >= 0);
  const near = s => cs.some(c => { const d = Math.abs(s - c); return Math.min(d, tot - d) < r * .98; });
  p.forEach((q, i) => {
    if (q[2]) { const a = point(L[i] - r), b = point(L[i] + r); for (let k = 0; k <= seg; k++) { const u = k / seg, w = 1 - u; out.push([a[0] * w * w + 2 * q[0] * u * w + b[0] * u * u, a[1] * w * w + 2 * q[1] * u * w + b[1] * u * u]); } }
    else if (!near(L[i])) out.push([q[0], q[1]]);
  });
  return out;
}

// --- distance fields, for flowing bridge outlines
export const sd = {
  circle: (x, y, r) => (px, py) => hypot(px - x, py - y) - r,
  cap: (a, b, ra, rb = ra) => (px, py) => { const dx = b[0] - a[0], dy = b[1] - a[1]; const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy))); return hypot(px - a[0] - dx * t, py - a[1] - dy * t) - (ra + (rb - ra) * t); },
  or: (k, ...f) => (x, y) => { let d = f[0](x, y); for (let i = 1; i < f.length; i++) { const e = f[i](x, y), h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k / 4; } return d; },
  cut: (k, a, ...f) => (x, y) => { let d = a(x, y); for (const g of f) { const e = -g(x, y), h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.max(d, e) + h * h * k / 4; } return d; },
  and: (k, a, b) => (x, y) => { const d = a(x, y), e = b(x, y), h = Math.max(k - Math.abs(d - e), 0) / k; return Math.max(d, e) + h * h * k / 4; },
};
// Trace the zero line of a field into closed loops, biggest first (holes follow).
export function contour(f, box = 17, step = .11) {
  const n = Math.ceil(2 * box / step), g = new Float32Array((n + 1) ** 2), X = i => -box + i * step;
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) g[j * (n + 1) + i] = f(X(i), X(j)) || 1e-9;
  const next = new Map(), key = (i, j, h) => (j * (n + 1) + i) * 2 + h, pt = new Map();
  const cross = (i, j, h) => { const k = key(i, j, h); if (!pt.has(k)) { const a = g[j * (n + 1) + i], b = h ? g[(j + 1) * (n + 1) + i] : g[j * (n + 1) + i + 1], t = a / (a - b); pt.set(k, h ? [X(i), X(j) + t * step] : [X(i) + t * step, X(j)]); } return k; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const a = g[j * (n + 1) + i] < 0, b = g[j * (n + 1) + i + 1] < 0, c = g[(j + 1) * (n + 1) + i + 1] < 0, d = g[(j + 1) * (n + 1) + i] < 0, m = a | b << 1 | c << 2 | d << 3;
    if (!m || m === 15) continue;
    const B = () => cross(i, j, 0), R = () => cross(i + 1, j, 1), T = () => cross(i, j + 1, 0), Lf = () => cross(i, j, 1), seg = (p, q) => next.set(p, q);
    switch (m) { case 1: seg(B(), Lf()); break; case 2: seg(R(), B()); break; case 3: seg(R(), Lf()); break; case 4: seg(T(), R()); break; case 5: seg(B(), Lf()); seg(T(), R()); break; case 6: seg(T(), B()); break; case 7: seg(T(), Lf()); break; case 8: seg(Lf(), T()); break; case 9: seg(B(), T()); break; case 10: seg(R(), B()); seg(Lf(), T()); break; case 11: seg(R(), T()); break; case 12: seg(Lf(), R()); break; case 13: seg(B(), R()); break; case 14: seg(Lf(), B()); break; }
  }
  const loops = [];
  while (next.size) { const s = next.keys().next().value, l = []; let k = s; while (next.has(k)) { l.push(pt.get(k)); const q = next.get(k); next.delete(k); k = q; } if (l.length > 8) loops.push(smooth(l, step * 1.6)); }
  return loops.filter(l => Math.abs(area(l)) > .02).sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)));
}
function smooth(l, d) {                                            // even spacing, then a light blur
  let t = 0; const L = l.map((p, i) => { const s = t, q = l[(i + 1) % l.length]; t += hypot(q[0] - p[0], q[1] - p[1]); return s; });
  const n = Math.max(12, Math.round(t / d)), o = []; let i = 0;
  for (let k = 0; k < n; k++) { const s = k / n * t; while (i < l.length - 1 && L[i + 1] <= s) i++; const q = l[(i + 1) % l.length], e = (i < l.length - 1 ? L[i + 1] : t) - L[i] || 1, u = (s - L[i]) / e; o.push([l[i][0] + (q[0] - l[i][0]) * u, l[i][1] + (q[1] - l[i][1]) * u]); }
  let r = o; for (let z = 0; z < 2; z++) r = r.map((p, i) => { const a = r[(i + n - 1) % n], b = r[(i + 1) % n]; return [(a[0] + b[0]) * .25 + p[0] * .5, (a[1] + b[1]) * .25 + p[1] * .5]; });
  return r;
}

export function merge(list) {                                      // join geometries, keep nothing but the basics, one group
  let vc = 0, ic = 0; for (const g of list) { vc += g.attributes.position.count; ic += g.index.count; }
  const p = new Float32Array(vc * 3), n = new Float32Array(vc * 3), u = new Float32Array(vc * 2), ix = new Uint32Array(ic); let v = 0, i = 0;
  for (const g of list) { p.set(g.attributes.position.array, v * 3); n.set(g.attributes.normal.array, v * 3); u.set(g.attributes.uv.array, v * 2); const a = g.index.array; for (let k = 0; k < a.length; k++) ix[i + k] = a[k] + v; v += g.attributes.position.count; i += a.length; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); g.setIndex(new THREE.BufferAttribute(ix, 1));
  return g;
}

// flat ribbon along a changing curve (hairspring, mainspring)
export class Ribbon {
  constructor(n, z0, z1, w) {
    this.n = n; this.z0 = z0; this.z1 = z1; this.w = w / 2; const g = this.geometry = new THREE.BufferGeometry(), c = (n + 1) * 8;
    this.p = new Float32Array(c * 3); this.q = new Float32Array(c * 3); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.q, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(c * 2), 2));
    const ix = []; for (let i = 0; i < n; i++) for (let f = 0; f < 4; f++) { const a = i * 8 + f * 2, b = a + 8; ix.push(a, b, b + 1, a, b + 1, a + 1); } g.setIndex(ix); this.x = new Float64Array((n + 1) * 2);
  }
  set(fn, zf) {
    const { n, x, p, q, w } = this; for (let i = 0; i <= n; i++) { const r = fn(i / n); x[i * 2] = r[0]; x[i * 2 + 1] = r[1]; }
    for (let i = 0; i <= n; i++) {
      const a = Math.max(0, i - 1), b = Math.min(n, i + 1); let tx = x[b * 2] - x[a * 2], ty = x[b * 2 + 1] - x[a * 2 + 1]; const d = hypot(tx, ty) || 1; tx /= d; ty /= d;
      const nx = ty, ny = -tx, X = x[i * 2], Y = x[i * 2 + 1], dz = zf ? zf(i / n) : 0, z0 = this.z0 + dz, z1 = this.z1 + dz;
      const V = [[nx, ny, z0, nx, ny, 0], [nx, ny, z1, nx, ny, 0], [nx, ny, z1, 0, 0, 1], [-nx, -ny, z1, 0, 0, 1], [-nx, -ny, z1, -nx, -ny, 0], [-nx, -ny, z0, -nx, -ny, 0], [-nx, -ny, z0, 0, 0, -1], [nx, ny, z0, 0, 0, -1]];
      for (let k = 0; k < 8; k++) { const o = (i * 8 + k) * 3, v = V[k]; p[o] = X + v[0] * w; p[o + 1] = Y + v[1] * w; p[o + 2] = v[2]; q[o] = v[3]; q[o + 1] = v[4]; q[o + 2] = v[5]; }
    }
    this.geometry.attributes.position.needsUpdate = this.geometry.attributes.normal.needsUpdate = true;
  }
}
