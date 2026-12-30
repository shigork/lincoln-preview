/* פיזיקה דו-ממדית של שולחן הסנוקר. דטרמיניסטית: אותה מכה נותנת תמיד אותה תוצאה.
   יחידות: רוחב משטח המשחק = 1, אורך = 2. z=+1 הוא הצד של השחקן, z=-1 הצד של הכדור השחור. */
(function (root) {
  const R = 0.034, DT = 1 / 240, FRICTION = 0.24, DRAG = 0.3, E_BALL = 0.95, E_CUSH = 0.78, VMAX = 4.6;
  const CG = 0.088, SG = 0.068; // חצי פתח בפינה ובאמצע

  const POCKETS = [
    { x: -0.527, z: -1.027, r: 0.074 }, { x: 0.527, z: -1.027, r: 0.074 },
    { x: -0.55, z: 0, r: 0.07 }, { x: 0.55, z: 0, r: 0.07 },
    { x: -0.527, z: 1.027, r: 0.074 }, { x: 0.527, z: 1.027, r: 0.074 }
  ];

  // שש דפנות: אף הדופן (a-b) ושתי הלסתות שנפתחות אל הכיס
  const D = 0.052, CUSHIONS = [];
  const j = (a, b, ja, jb) => CUSHIONS.push([ja, a, b, jb]);
  for (const s of [-1, 1]) {
    const X = s * 0.5, BX = s * (0.5 + D);
    j([X, -1 + CG], [X, -SG], [BX, -1 + CG - D * 0.9], [BX, -SG + D * 0.35]);
    j([X, SG], [X, 1 - CG], [BX, SG - D * 0.35], [BX, 1 - CG + D * 0.9]);
    const Z = s, BZ = s * (1 + D);
    j([-0.5 + CG, Z], [0.5 - CG, Z], [-0.5 + CG - D * 0.9, BZ], [0.5 - CG + D * 0.9, BZ]);
  }
  const SEGS = [];
  CUSHIONS.forEach(p => { for (let i = 0; i < 3; i++) {
    const [ax, az] = p[i], [bx, bz] = p[i + 1], dx = bx - ax, dz = bz - az;
    SEGS.push({ ax, az, dx, dz, l2: dx * dx + dz * dz });
  } });

  const SPOTS = {
    black: [0, -0.818], pink: [0, -0.48], blue: [0, 0], brown: [0, 0.587], green: [-0.23, 0.587], yellow: [0.23, 0.587], cue: [0.115, 0.7]
  };
  const COLOURS = ["black", "pink", "blue", "brown", "green", "yellow"];

  function rack() {
    const b = COLOURS.map(id => ({ id, x: SPOTS[id][0], z: SPOTS[id][1], vx: 0, vz: 0, on: true }));
    let n = 0;
    for (let row = 0; row < 3; row++) for (let k = 0; k <= row; k++)
      b.push({ id: "red" + n++, x: (k - row / 2) * (2 * R + 0.0012), z: SPOTS.pink[1] - (2 * R + 0.003) - row * (R * 1.7321 + 0.001), vx: 0, vz: 0, on: true });
    b.push({ id: "cue", x: SPOTS.cue[0], z: SPOTS.cue[1], vx: 0, vz: 0, on: true });
    return b;
  }

  // צעד אחד. on(type, a, b, strength) מדווח על פגיעות וכיסים.
  function step(balls, on) {
    let moving = false;
    const n = balls.length;
    for (let i = 0; i < n; i++) {
      const b = balls[i]; if (!b.on) continue;
      const v = Math.hypot(b.vx, b.vz); if (v === 0) continue;
      const nv = v - (FRICTION + DRAG * v) * DT;
      if (nv <= 0.004) { b.vx = b.vz = 0; continue; }
      const k = nv / v; b.vx *= k; b.vz *= k; b.x += b.vx * DT; b.z += b.vz * DT; moving = true;
    }
    if (!moving) return false;
    for (let i = 0; i < n; i++) {
      const a = balls[i]; if (!a.on) continue;
      for (let q = i + 1; q < n; q++) {
        const b = balls[q]; if (!b.on) continue;
        const dx = b.x - a.x; if (dx > 2 * R || dx < -2 * R) continue;
        const dz = b.z - a.z, d2 = dx * dx + dz * dz;
        if (d2 >= 4 * R * R || d2 === 0) continue;
        const d = Math.sqrt(d2), nx = dx / d, nz = dz / d, push = (2 * R - d) / 2;
        a.x -= nx * push; a.z -= nz * push; b.x += nx * push; b.z += nz * push;
        const rel = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
        if (rel <= 0) continue;
        const im = rel * (1 + E_BALL) / 2;
        a.vx -= im * nx; a.vz -= im * nz; b.vx += im * nx; b.vz += im * nz;
        if (on) on("ball", a, b, rel);
      }
    }
    for (let i = 0; i < n; i++) {
      const b = balls[i]; if (!b.on || (b.vx === 0 && b.vz === 0)) continue;
      if (Math.abs(b.x) < 0.4 && Math.abs(b.z) < 0.9) continue;
      let potted = null;
      for (const p of POCKETS) if (Math.hypot(b.x - p.x, b.z - p.z) < p.r) { potted = p; break; }
      if (!potted && (Math.abs(b.x) > 0.6 || Math.abs(b.z) > 1.1)) potted = POCKETS.reduce((m, p) => Math.hypot(b.x - p.x, b.z - p.z) < Math.hypot(b.x - m.x, b.z - m.z) ? p : m);
      if (potted) { b.on = false; b.vx = b.vz = 0; b.pocket = potted; if (on) on("pot", b, potted, 0); continue; }
      for (const s of SEGS) {
        let t = ((b.x - s.ax) * s.dx + (b.z - s.az) * s.dz) / s.l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const nx = b.x - (s.ax + t * s.dx), nz = b.z - (s.az + t * s.dz), d = Math.hypot(nx, nz);
        if (d >= R || d === 0) continue;
        const ux = nx / d, uz = nz / d; b.x += ux * (R - d); b.z += uz * (R - d);
        const vn = b.vx * ux + b.vz * uz;
        if (vn < 0) { b.vx -= (1 + E_CUSH) * vn * ux; b.vz -= (1 + E_CUSH) * vn * uz; if (on) on("cushion", b, null, -vn); }
      }
    }
    return true;
  }

  const clone = balls => balls.map(b => ({ id: b.id, x: b.x, z: b.z, vx: 0, vz: 0, on: b.on }));
  const isColour = id => COLOURS.includes(id);

  // מריץ מכה עד הסוף ומחזיר מה נכנס
  function simulate(balls, angle, speed, maxT) {
    const s = clone(balls), c = s.find(b => b.id === "cue"); let first = null, cuePot = false, t = 0;
    c.vx = Math.cos(angle) * speed; c.vz = Math.sin(angle) * speed;
    const on = (type, b) => { if (type === "pot") { if (b.id === "cue") cuePot = true; else if (!first && isColour(b.id)) first = { id: b.id, t }; } };
    const N = (maxT || 9) / DT;
    for (let i = 0; i < N && !cuePot; i++) { t = i * DT; if (!step(s, on)) break; }
    return { first, cuePot, t, balls: s };
  }

  // עזרה עדינה: הכיוון הקרוב ביותר למה שהמבקר כיוון, שמכניס כדור צבעוני
  function assist(balls, angle, speed, range, budgetMs) {
    const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now()), t0 = now();
    const stepA = 0.0105;
    for (let i = 0; i * stepA <= range; i++) for (const s of i ? [1, -1] : [1]) {
      const a = angle + s * i * stepA, r = simulate(balls, a, speed, 6);
      if (r.first && !r.cuePot) return { angle: a, speed, result: r, helped: i > 0 };
      if (now() - t0 > budgetMs) return null;
    }
    return null;
  }

  // קו הכוונה: עד הכדור או הדופן הראשונים
  function cast(balls, angle) {
    const c = balls.find(b => b.id === "cue"), ux = Math.cos(angle), uz = Math.sin(angle);
    let best = Infinity, hit = null;
    for (const b of balls) {
      if (!b.on || b === c) continue;
      const dx = b.x - c.x, dz = b.z - c.z, p = dx * ux + dz * uz; if (p <= 0) continue;
      const h2 = dx * dx + dz * dz - p * p; if (h2 >= 4 * R * R) continue;
      const d = p - Math.sqrt(4 * R * R - h2); if (d < best) { best = d; hit = b; }
    }
    const lx = ux > 0 ? 0.5 - R : -0.5 + R, lz = uz > 0 ? 1 - R : -1 + R;
    const wall = Math.min(ux ? (lx - c.x) / ux : Infinity, uz ? (lz - c.z) / uz : Infinity);
    if (wall < best) { best = Math.max(0, wall); hit = null; }
    return { dist: best, hit, x: c.x + ux * best, z: c.z + uz * best };
  }

  const api = { R, DT, VMAX, POCKETS, CUSHIONS, SPOTS, COLOURS, rack, step, simulate, assist, cast, isColour };
  if (typeof module !== "undefined") module.exports = api; else root.LincolnPhysics = api;
})(typeof window !== "undefined" ? window : globalThis);
