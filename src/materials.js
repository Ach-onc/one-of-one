// Metals, ruby, enamel, and the finishing patterns (stripes, circular graining, sunbursts), all drawn here in code.
import * as THREE from 'three';
const { sin, cos, hypot, PI, atan2 } = Math;

let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function tex(size, fn, { srgb = false, wrap = true } = {}) {       // fn(x,y in 0..1) -> [r,g,b] 0..1
  const d = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const c = fn(i / size, j / size, i, j), o = (j * size + i) * 4; d[o] = c[0] * 255; d[o + 1] = c[1] * 255; d[o + 2] = c[2] * 255; d[o + 3] = 255; }
  const t = new THREE.DataTexture(d, size, size); t.wrapS = t.wrapT = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}
const nrm = (x, y) => { const z = Math.sqrt(Math.max(.01, 1 - x * x - y * y)); return [x * .5 + .5, y * .5 + .5, z * .5 + .5]; };
const scale = (t, mm, rot = 0, off = [0, 0]) => { t.repeat.set(1 / mm, 1 / mm); t.rotation = rot; t.offset.set(...off); return t; };

// Geneva stripes: slightly tilted bands with fine cross scratches
function stripes() {
  const line = Array.from({ length: 1024 }, () => rnd() - .5);
  return tex(1024, (x, y, i, j) => {
    const b = x * 4, f = b - Math.floor(b), t = f * 2 - 1;
    const arc = Math.round((y + .035 * sin((f - .5) * 2.4)) * 1024 + 2048) % 1024;
    const n = line[arc] * .055, edge = Math.exp(-(1 - Math.abs(t)) * 26) * -Math.sign(t) * .22;
    return nrm(t * .17 + edge, n);
  });
}
const stripeShade = () => tex(512, x => { const f = x * 4 % 1, k = .78 + .22 * f * f * (3 - 2 * f) - (f < .03 ? .12 * (1 - f / .03) : 0); return [k, k, k]; }, { srgb: true });
// Perlage: overlapping rubbed circles. Returns brushing direction and grooves.
function perlage() {
  const K = 4, S = [], r = .185, line = Array.from({ length: 256 }, () => rnd() - .5);
  for (let a = 0; a < K; a++) for (let b = 0; b < K; b++) S.push([(b + (a % 2 ? .5 : 0)) / K, a / K]);
  const top = (x, y) => { let best = null, bo = -1; for (const s of S) { let dx = x - s[0], dy = y - s[1]; dx -= Math.round(dx); dy -= Math.round(dy); const d = hypot(dx, dy); if (d < r) { const o = ((s[1] - y + 1.5) % 1) * 10 + ((s[0] - x + 1.5) % 1); if (o > bo) { bo = o; best = [dx, dy, d]; } } } return best || [0, .01, .01]; };
  const dir = tex(512, (x, y) => { const [dx, dy, d] = top(x, y); return [-dy / (d || 1) * .5 + .5, dx / (d || 1) * .5 + .5, Math.min(1, d / r * 1.6)]; });
  const nor = tex(1024, (x, y) => { const [dx, dy, d] = top(x, y), g = line[(d / r * 90) | 0] * .16 + Math.exp(-(r - d) * 260) * .14 + d / r * .06; return nrm(dx / (d || 1) * g, dy / (d || 1) * g); });
  return { dir, nor };
}
const swirl = (spiral, size = 256) => tex(size, (x, y) => { const dx = x - .5 + .5 / size, dy = y - .5 + .5 / size, d = hypot(dx, dy) || 1, a = atan2(dy, dx) + PI / 2 + spiral * d * 2; return [cos(a) * .5 + .5, sin(a) * .5 + .5, Math.min(1, d * 14)]; }, { wrap: false });
const centred = (t, R) => { const c = t.clone(); c.repeat.set(1 / (2 * R), 1 / (2 * R)); c.offset.set(.5, .5); c.needsUpdate = true; return c; };
function rings() { const l = Array.from({ length: 512 }, () => rnd() - .5); return tex(1024, (x, y) => { const dx = x - .5, dy = y - .5, d = hypot(dx, dy) || 1, g = (l[(d * 1000) | 0] || 0) * .07; return nrm(dx / d * g, dy / d * g); }, { wrap: false }); }
function grain(k, s = 512) {                                        // soft bumps for leather and frosting
  const n = 64, g = Array.from({ length: n * n }, rnd), at = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, f = (a, b) => g[((b % n + n) % n) * n + (a % n + n) % n], U = u * u * (3 - 2 * u), V = v * v * (3 - 2 * v); return (f(i, j) * (1 - U) + f(i + 1, j) * U) * (1 - V) + (f(i, j + 1) * (1 - U) + f(i + 1, j + 1) * U) * V; };
  const h = (x, y) => { let a = at(x * 64, y * 64), b = at(x * 32 + 9, y * 32); return Math.abs(b - .5) * 1.6 + a * .35; };
  return tex(s, (x, y) => { const e = 1 / s; return nrm((h(x - e, y) - h(x + e, y)) * k, (h(x, y - e) - h(x, y + e)) * k); });
}

export function makeMaterials() {
  const P = (o) => new THREE.MeshPhysicalMaterial(o), m = {};
  const st = scale(stripes(), 4.8, .62), sh = scale(stripeShade(), 4.8, .62), pl = perlage(), rg = rings(), circ = swirl(0), snail = swirl(2.6);
  const metal = (color, roughness, o = {}) => P({ color, metalness: 1, roughness, ...o });
  m.silver = metal('#ebe3d6', .24, { map: sh, normalMap: st, anisotropy: .35, anisotropyRotation: PI / 2 });
  m.silverEdge = metal('#fff6e6', .07); m.silverSide = metal('#b9b0a2', .34);
  m.plate = metal('#777372', .3, { normalMap: scale(pl.nor, 3.3), normalScale: new THREE.Vector2(.7, .7), anisotropy: .85, anisotropyMap: scale(pl.dir, 3.3) });
  m.plateSide = metal('#9a9794', .3); m.plateEdge = metal('#dcd8d2', .1);
  m.plateBack = metal('#c9bfae', .3, { anisotropy: .85, anisotropyMap: centred(circ, 17), normalMap: centred(rg, 17), normalScale: new THREE.Vector2(.5, .5) });
  m.brass = R => metal('#e3b264', .27, { anisotropy: .75, anisotropyMap: centred(circ, R), normalMap: centred(rg, R), normalScale: new THREE.Vector2(.6, .6) });
  m.brassEdge = metal('#f6cd86', .1); m.brassSide = metal('#d8a557', .28);
  m.rose = R => metal('#dfa27a', .24, { anisotropy: .7, anisotropyMap: centred(circ, R) }); m.roseEdge = metal('#f2bd97', .09);
  m.gold = metal('#f0c274', .12);
  m.steel = metal('#d4d6da', .09); m.steelSide = metal('#b4b7bc', .25);
  m.snail = R => metal('#cfd1d5', .22, { anisotropy: .9, anisotropyMap: centred(snail, R), normalMap: centred(rg, R), normalScale: new THREE.Vector2(.5, .5) });
  m.blue = metal('#1a38a6', .16); m.blueEdge = metal('#4f76ee', .1);
  m.ruby = P({ color: '#c4083a', metalness: 0, roughness: .04, clearcoat: 1, clearcoatRoughness: .02, ior: 1.77, emissive: '#5a0016', emissiveIntensity: .55 });
  m.dark = metal('#3a3a3d', .4);
  m.hair = metal('#3a62d8', .2);
  m.mainspring = metal('#8fa0b8', .22);
  m.case = metal('#cfcfd0', .06); m.caseBrush = metal('#b9b9bb', .26);
  m.lug = metal('#c4c4c6', .3, { anisotropy: .8, anisotropyRotation: PI / 2 });
  m.enamel = P({ color: '#f4efe4', metalness: 0, roughness: .5, specularIntensity: .55, clearcoat: .22, clearcoatRoughness: .05 });
  m.lume = P({ color: '#e9efd9', metalness: 0, roughness: .6, emissive: '#59ffc0', emissiveIntensity: 0 });
  m.leather = P({ side: THREE.DoubleSide, color: '#43191a', metalness: 0, roughness: .62, normalMap: scale(grain(1.1), 9), sheen: .3, sheenRoughness: .5, sheenColor: new THREE.Color('#a86a5e') });
  m.leatherEdge = P({ color: '#2a0f10', metalness: 0, roughness: .45 });
  m.thread = P({ color: '#e8dcc4', metalness: 0, roughness: .8 });
  m.glass = P({ color: '#000000', metalness: 0, roughness: .01, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, ior: 1.45, specularColor: new THREE.Color('#cfd6ff'), depthWrite: false, side: THREE.FrontSide });
  return m;
}

// The studio: a few big soft lights around the watch, as a picture the metal reflects.
export function studio(bg = [.24, .20, .18], lights = 1) {
  const W = 1024, H = 512, d = new Float32Array(W * H * 4), norm = v => { const l = hypot(...v); return v.map(x => x / l); };
  const box = (dir, up, w, h, soft, col) => { const n = norm(dir), u0 = norm(up), r = norm([u0[1] * n[2] - u0[2] * n[1], u0[2] * n[0] - u0[0] * n[2], u0[0] * n[1] - u0[1] * n[0]]), u = [n[1] * r[2] - n[2] * r[1], n[2] * r[0] - n[0] * r[2], n[0] * r[1] - n[1] * r[0]]; return { n, r, u, w, h, soft, col }; };
  const L = [
    box([-.75, .95, .85], [0, 0, 1], .62, .5, .10, [3.4, 3.15, 2.85]),      // key, up and to the left
    box([1.3, .15, .62], [0, 1, 0], .16, .95, .05, [2.6, 2.8, 3.1]),      // tall strip on the right
    box([-1.25, -.55, .5], [0, 1, 0], .12, .6, .06, [1.4, 1.4, 1.55]),
    box([.25, -1.2, .75], [0, 0, 1], .6, .16, .08, [1.1, 1.0, .9]),      // low bounce
    box([-.34, .42, 1], [0, 1, 0], .30, .26, .26, [1.5, 1.45, 1.38]),      // soft card in front: gives flat faces a gradient
    box([-.7, .6, -1], [0, 1, 0], .5, .5, .3, [1.7, 1.6, 1.5]),
    box([.5, -.42, 1], [.3, 1, 0], .05, .5, .05, [.55, .6, .7]),
  ];
  const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const phi = (i + .5) / W * 2 * PI - PI, th = (j + .5) / H * PI - PI / 2, v = [cos(th) * cos(phi), sin(th), cos(th) * sin(phi)];
    const g = .30 + .55 * ss(-.8, 1, v[1]) + .25 * ss(-1, .4, v[2]), c = [bg[0] * g, bg[1] * g, bg[2] * g];
    for (const l of L) { const f = v[0] * l.n[0] + v[1] * l.n[1] + v[2] * l.n[2]; if (f < .15) continue; const x = Math.abs((v[0] * l.r[0] + v[1] * l.r[1] + v[2] * l.r[2]) / f), y = Math.abs((v[0] * l.u[0] + v[1] * l.u[1] + v[2] * l.u[2]) / f); const k = ss(l.w + l.soft, l.w - l.soft, x) * ss(l.h + l.soft, l.h - l.soft, y); if (k > 0) for (let q = 0; q < 3; q++) c[q] += l.col[q] * k * lights; }
    const o = (j * W + i) * 4; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 1;
  }
  const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.FloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; return t;
}
