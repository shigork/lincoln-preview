/* מצלמה אחת לתמונה הסטטית ולתלת-ממד. המצלמה קבועה; רק חלון התמונה זז וגדל, ולכן התמונה והקנבס חופפים בכל גודל מסך. */
(function () {
  const VIEWS = {
    wide: { pos: [1.35, 1.42, 2.45], at: [0, .02, -.05], lamps: true, lampY: .98, fog: [3.1, 5.2], box: [-.68, 0, -1.18, .68, 0, 1.18], top: .22 },
    tall: { pos: [0, 3.05, 2.1], at: [0, 0, 0], lamps: false, fog: [4.1, 6.4], box: [-.69, 0, -1.19, .69, 0, 1.19], top: 0 }
  };
  // גבולות התמונה הסטטית במישור התמונה
  const POSTER = { wide: { l: -1.3, r: 1.3, t: .7, b: -.6 }, tall: { l: -.62, r: .62, t: .95, b: -.95 } };
  const hero = document.querySelector(".hero"), stage = hero.querySelector(".hero__stage"), poster = hero.querySelector(".hero__poster");
  const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = Math.hypot(...a); return a.map(v => v / l); };
  let k, f, r, u, s, cx, cy, uc, vc;
  const kind = () => matchMedia("(min-width: 900px) and (min-aspect-ratio: 1/1)").matches ? "wide" : "tall";
  function setup() { k = kind(); const v = VIEWS[k]; f = norm(sub(v.at, v.pos)); r = norm(cross(f, [0, 1, 0])); u = cross(r, f); }
  const plane = (x, y, z) => { const d = sub([x, y, z], VIEWS[k].pos), w = dot(d, f); return [dot(d, r) / w, dot(d, u) / w]; };
  function apply() {
    setup(); const v = VIEWS[k], b = v.box, pts = [[b[0], b[2]], [b[3], b[2]], [b[0], b[5]], [b[3], b[5]]].map(([x, z]) => plane(x, .05, z));
    const us = pts.map(p => p[0]), vs = pts.map(p => p[1]), u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs) + v.top;
    const H = hero.getBoundingClientRect(), B = stage.getBoundingClientRect(); s = Math.min(B.width / (u1 - u0), B.height / (v1 - v0));
    cx = B.left - H.left + B.width / 2; cy = B.top - H.top + B.height / 2; uc = (u0 + u1) / 2; vc = (v0 + v1) / 2;
    const p = POSTER[k]; Object.assign(poster.style, { left: cx + (p.l - uc) * s + "px", top: cy - (p.t - vc) * s + "px", width: (p.r - p.l) * s + "px", height: (p.t - p.b) * s + "px" });
    return { w: H.width, h: H.height, win: { l: -cx / s + uc, r: (H.width - cx) / s + uc, t: cy / s + vc, b: (cy - H.height) / s + vc } };
  }
  window.LincolnView = {
    apply, view: () => VIEWS[k], kind, POSTER,
    project(x, y, z) { const [a, b] = plane(x, y, z); return { x: cx + (a - uc) * s, y: cy - (b - vc) * s }; },
    unproject(px, py) { const a = (px - cx) / s + uc, b = (cy - py) / s + vc, d = f.map((q, i) => q + r[i] * a + u[i] * b), p = VIEWS[k].pos, t = -p[1] / d[1]; return { x: p[0] + d[0] * t, z: p[2] + d[2] * t }; }
  };
  apply();
})();
