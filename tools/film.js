// The film, as keyframes. t in seconds: camera, how far apart, speed of time, darkness, winding.
window.film = 1;
window.FILM = (() => {
  const w = watch, S = 28, K = [
    { t: 0, yaw: -.55, pitch: -.40, d: .20, x: .6, y: -9.2, z: 3.5, sp: .22 }, { t: 4.6, yaw: -.18, pitch: -.36, d: .25, x: -1.6, y: -8.6, z: 3, sp: .22 },
    { t: 5.9, yaw: -.22, pitch: -.2, d: .33, x: 1, y: -2, z: 3, sp: .6 }, { t: 7.2, yaw: -.36, pitch: -.24, d: .30, x: 6.2, y: 4.8, z: 3, sp: 1, wind: 1 }, { t: 9.4, yaw: -.04, pitch: -.34, d: .33, x: 5.4, y: 4.6, z: 3, sp: 1, wind: 1 },
    { t: 11.2, yaw: -.1, pitch: .05, d: 1.07, x: 0, y: 0, z: 2, sp: 1 }, { t: 12.2, yaw: -.35, pitch: .12, d: 1.07, x: 0, y: 0, z: 2, sp: 1 }, { t: 15.4, yaw: -.55, pitch: -.98, d: .92, x: 0, y: 0, z: 2, a: 1, sp: 1 }, { t: 17.6, yaw: -.2, pitch: -1.12, d: .92, x: 0, y: 0, z: 2, a: 1, sp: 1 },
    { t: 20.6, yaw: -.12, pitch: .08, d: 1.05, x: 0, y: 0, z: 2, sp: 1 }, { t: 23.2, yaw: 0, pitch: 0, d: 1.05, x: 0, y: 0, z: 2, sp: 1 }, { t: 24.4, yaw: .06, pitch: -.02, d: 1.05, x: 0, y: 0, z: 2, sp: 1, n: 1 }, { t: 28, yaw: .16, pitch: -.06, d: 1.0, x: 0, y: 0, z: 2, sp: 1, n: 1 }];
  const at = t => { let i = 0; while (i < K.length - 2 && K[i + 1].t <= t) i++; const a = K[i], b = K[i + 1], u = Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))), k = u * u * u * (u * (u * 6 - 15) + 10), o = {}; for (const q of ['yaw', 'pitch', 'd', 'x', 'y', 'z', 'a', 'sp', 'n', 'wind']) o[q] = (a[q] || 0) + ((b[q] || 0) - (a[q] || 0)) * (q === 'yaw' || q === 'pitch' ? u * .35 + k * .65 : k); return o; };
  const ev = [], pulse = []; let t = 0, tooth = 0, first = true;
  function sub(dt, last) {
    const o = at(t), e0 = w.mv.events.length ? w.mv.events[w.mv.events.length - 1].t : 0, m0 = w.mv.t; w.mv.advance(dt * o.sp);
    for (const e of w.mv.events) if (e.t > e0) ev.push([t + (e.t - m0) / o.sp, e.type, e.dir, o.sp]);
    if (o.wind > .02) { const g = w.mv.wind(dt * .22 * o.wind) || dt * .22 * o.wind; w.film.turn(g * 6.283185); tooth += g * 52; if (Math.floor(tooth) !== Math.floor(tooth - g * 52)) ev.push([t, 'click', 0, 1]); }
    t += dt; if (!last) return; const c = { yaw: o.yaw, pitch: o.pitch, d: o.d, x: o.x, y: o.y, z: o.z }; Object.assign(w.cam, c); Object.assign(w.goal, c); w.apart = o.a; w.film.idle = 0; w.film.centre(); w.film.dark(o.n); w.film.pose(dt); w.film.place(1e-5);
  }
  return {
    async init(W, H) { w.mv.turns = 5.4; document.querySelectorAll('nav,#note,#top').forEach(e => e.style.display = 'none'); this.x = w.v.exposure(W, H, { aperture: .55 }); }, seconds: S, ev,
    skip(n, fps) { for (let i = 0; i < n * 8; i++) sub(1 / fps / 8, i === n * 8 - 1); first = true; },
    frame(fps, N) { this.x.clear(); for (let i = 0; i < N; i++) { sub(1 / fps / N, true); if (i === 0) w.v.focus = w.v.cam.position.distanceTo(w.film.target()); this.x.moved(); this.x.add(); } this.x.develop(); return document.getElementById('c').toDataURL('image/jpeg', .96).slice(23); },
  };
})();
