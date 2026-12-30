/* שולחן תלת-ממדי. ציור בלבד: הפיזיקה ב-physics.js והאינטראקציה ב-table.js. */
import * as T from "../vendor/three.custom.js";
const P = window.LincolnPhysics, R = P.R;

export const BALL_HEX = { black: "#0b0a0b", pink: "#e98aa0", blue: "#1c54b4", brown: "#6e3b1c", green: "#0b6a4c", yellow: "#efbd1d", red: "#a80f1c", cue: "#f3ead6" };

const L = { bg: "#0d0b0b", lamp: "#fff4e4", power: 7.5, spread: .40, pen: .55, cloth: "#065035", wood: ["#2a130c", "#120705"], rim: "#c9b7a0", rimP: .03, hemi: .008, exposure: 1.05, env: .55 };

const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(1987);
function canvasTex(w, h, draw, rx, ry, srgb) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; if (srgb) t.colorSpace = T.SRGBColorSpace; return t;
}
const clothTex = () => canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = "#e6e6e6"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) { const v = 200 + rnd() * 55 | 0; g.strokeStyle = `rgba(${v},${v},${v},.35)`; const x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd() * 3 - 1.5, y + 2 + rnd() * 5); g.stroke(); }
}, 5, 10, true);
const woodTex = (a, b) => canvasTex(512, 128, (g, w, h) => {
  g.fillStyle = a; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 130; i++) { const y = rnd() * h; g.strokeStyle = b; g.globalAlpha = .08 + rnd() * .35; g.lineWidth = .5 + rnd() * 2.2; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + rnd() * 10 - 5, w * .6, y + rnd() * 10 - 5, w, y); g.stroke(); }
}, 1.6, 1.6, true);

// מתאר פנימי בכיוון קרניים מהמרכז: מלבן יחד עם עיגולי הכיסים, או בלעדיהם
function radial(hx, hz, mode, grow) {
  const pts = [], N = 1440;
  for (let i = 0; i < N; i++) {
    const a = i / N * Math.PI * 2, ux = Math.cos(a), uz = Math.sin(a);
    let r = Math.min(Math.abs(hx / (ux || 1e-9)), Math.abs(hz / (uz || 1e-9)));
    for (const p of P.POCKETS) {
      const m = p.x * ux + p.z * uz, h2 = p.x * p.x + p.z * p.z - m * m, q = (p.r + grow) ** 2 - h2;
      if (m > 0 && q > 0) { const s = Math.sqrt(q); r = mode === "union" ? Math.max(r, m + s) : Math.min(r, m - s); }
    }
    pts.push([ux * r, uz * r]);
  }
  return pts;
}
const trace = (path, pts) => { pts.forEach(([x, z], i) => i ? path.lineTo(x, -z) : path.moveTo(x, -z)); path.closePath(); return path; };
function rounded(s, hx, hz, r) {
  s.moveTo(-hx + r, -hz); s.lineTo(hx - r, -hz); s.quadraticCurveTo(hx, -hz, hx, -hz + r); s.lineTo(hx, hz - r); s.quadraticCurveTo(hx, hz, hx - r, hz);
  s.lineTo(-hx + r, hz); s.quadraticCurveTo(-hx, hz, -hx, hz - r); s.lineTo(-hx, -hz + r); s.quadraticCurveTo(-hx, -hz, -hx + r, -hz); return s;
}

export function createScene(canvas, view, opts) {
  const mobile = opts.mobile;
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: !!opts.capture });
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = L.exposure;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(); scene.background = new T.Color(L.bg); scene.fog = new T.Fog(L.bg, view.fog[0], view.fog[1]); scene.environmentIntensity = L.env;
  const cam = new T.PerspectiveCamera(40, 1, .1, 30);
  cam.position.set(...view.pos); cam.lookAt(...view.at); cam.updateMatrixWorld();

  // סביבה להשתקפות: חדר חשוך עם אותן מנורות
  {
    const env = new T.Scene(), add = (geo, col, k, x, y, z, rx) => { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: new T.Color(col).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.rotation.x = rx || 0; env.add(m); };
    add(new T.BoxGeometry(12, 6, 12), L.bg, 1.4, 0, 1, 0);
    add(new T.PlaneGeometry(1.1, 2.1), L.cloth, .5, 0, -.35, 0, Math.PI / 2);
    add(new T.PlaneGeometry(.34, 3.6), L.lamp, 34, 0, 1.7, 0, Math.PI / 2);
    add(new T.PlaneGeometry(9, .5), L.rim, 1.4 * L.rimP + .3, 0, 1.2, -5.8);
    const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(env, 0, .1, 30).texture; pm.dispose();
  }

  const cast = (m, c, r) => { m.castShadow = c; m.receiveShadow = r; scene.add(m); return m; };
  const H = R * 1.32, OX = .655, OZ = 1.155;

  // בד
  const clothMat = new T.MeshStandardMaterial({ color: L.cloth, roughness: 1, envMapIntensity: .08, map: clothTex() });
  const bed = new T.Mesh(new T.ShapeGeometry(trace(new T.Shape(), radial(.56, 1.06, "cut", -.004)), 1), clothMat); bed.rotation.x = -Math.PI / 2; cast(bed, false, true);
  const uv = bed.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 1.1, uv.getY(i) / 2.2);

  // קו הבסיס וה-D
  const chalk = new T.MeshBasicMaterial({ color: "#dfe9d8", transparent: true, opacity: .34 });
  const line = new T.Mesh(new T.PlaneGeometry(1, .0045), chalk); line.rotation.x = -Math.PI / 2; line.position.set(0, .0012, P.SPOTS.brown[1]); scene.add(line);
  const arc = new T.Mesh(new T.TorusGeometry(P.SPOTS.yellow[0], .0022, 4, 60, Math.PI), chalk); arc.rotation.x = Math.PI / 2; arc.scale.z = .1; arc.position.set(0, .0012, P.SPOTS.brown[1]); scene.add(arc);
  const spotG = new T.CircleGeometry(.007, 16);
  P.COLOURS.forEach(c => { const m = new T.Mesh(spotG, chalk); m.rotation.x = -Math.PI / 2; m.position.set(P.SPOTS[c][0], .0014, P.SPOTS[c][1]); scene.add(m); });

  // דפנות
  const cushMat = new T.MeshStandardMaterial({ color: new T.Color(L.cloth).multiplyScalar(.92), roughness: .95, envMapIntensity: .1 });
  P.CUSHIONS.forEach(p => {
    const s = new T.Shape(); p.forEach(([x, z], i) => i ? s.lineTo(x, -z) : s.moveTo(x, -z)); s.closePath();
    const m = new T.Mesh(new T.ExtrudeGeometry(s, { depth: H * .62, bevelEnabled: true, bevelThickness: H * .2, bevelSize: .004, bevelOffset: -.004, bevelSegments: 3 }), cushMat);
    m.rotation.x = -Math.PI / 2; m.position.y = H * .2; cast(m, true, true);
  });

  // מסגרת עץ
  const wood = new T.MeshPhysicalMaterial({ map: woodTex(L.wood[0], L.wood[1]), roughness: .42, clearcoat: .7, clearcoatRoughness: .22, envMapIntensity: .55 });
  const frame = rounded(new T.Shape(), OX, OZ, .07); frame.holes.push(trace(new T.Path(), radial(.548, 1.048, "union", .004)));
  const fr = new T.Mesh(new T.ExtrudeGeometry(frame, { depth: .1, bevelEnabled: true, bevelThickness: .012, bevelSize: .012, bevelSegments: 4, curveSegments: 10 }), wood);
  fr.rotation.x = -Math.PI / 2; fr.position.y = H - .112 + .004; cast(fr, true, true);
  const apron = new T.Mesh(new T.BoxGeometry(OX * 2 - .09, .15, OZ * 2 - .09), wood); apron.position.y = -.155; cast(apron, true, true);
  const legG = new T.LatheGeometry([[.05, 0], [.055, -.06], [.075, -.1], [.06, -.16], [.08, -.24], [.078, -.36], [.045, -.5], [.06, -.55], [.05, -.6]].map(([a, b]) => new T.Vector2(a, b)), 28);
  [-1, 1].forEach(x => [-1, 0, 1].forEach(z => { const m = new T.Mesh(legG, wood); m.position.set(x * .53, -.22, z * 1.02); cast(m, true, true); }));

  // כיסים: חור, וטבעת פליז בצד החיצוני
  const hole = new T.MeshBasicMaterial({ color: "#020101" }), brass = new T.MeshStandardMaterial({ color: "#b98a45", metalness: 1, roughness: .28, envMapIntensity: 1.5 });
  P.POCKETS.forEach(p => {
    const w = new T.Mesh(new T.CylinderGeometry(p.r + .002, p.r * .85, .13, 40, 1, true), new T.MeshStandardMaterial({ color: "#1a0f0a", roughness: .9, side: T.BackSide })); w.position.set(p.x, -.066, p.z); scene.add(w);
    const d = new T.Mesh(new T.CircleGeometry(p.r, 32), hole); d.rotation.x = -Math.PI / 2; d.position.set(p.x, -.06, p.z); scene.add(d);
    const corner = p.z !== 0, span = corner ? Math.PI * 1.12 : Math.PI * .86, dir = Math.atan2(-p.z, p.x);
    const t = new T.Mesh(new T.TorusGeometry(p.r + .01, .012, 12, 40, span), brass); t.rotation.x = -Math.PI / 2; t.rotation.z = dir - span / 2; t.position.set(p.x, H + .004, p.z); cast(t, true, false);
  });

  // רצפה
  const floor = new T.Mesh(new T.PlaneGeometry(16, 16), new T.MeshStandardMaterial({ color: "#6a5a50", map: woodTex("#2a1810", "#120905"), roughness: .6, envMapIntensity: .05 }));
  floor.material.map.repeat.set(5, 14); floor.rotation.x = -Math.PI / 2; floor.position.y = -.82; cast(floor, false, true);

  // אור
  const spots = [], lampCol = new T.Color(L.lamp);
  [-.62, .62].forEach((z, i) => {
    const s = new T.SpotLight(L.lamp, L.power, 6, L.spread, L.pen, 1.7);
    s.position.set(0, 1.75, z); s.target.position.set(0, 0, z * 1.02); scene.add(s, s.target);
    s.castShadow = !mobile || i < 2; s.shadow.mapSize.set(1024, 1024); s.shadow.radius = 6; s.shadow.bias = -.0004; s.shadow.normalBias = .004; s.shadow.camera.near = .5; s.shadow.camera.far = 4; spots.push(s);
  });
  const hemi = new T.HemisphereLight(L.lamp, "#2a1408", L.hemi); scene.add(hemi);
  const rims = [[-2.4, .5, -2.6], [2.4, .5, -2.6]].map(p => { const l = new T.PointLight(L.rim, L.rimP * 5, 7, 1.6); l.position.set(...p); scene.add(l); return l; });

  // המנורה עצמה נראית רק במבט הנמוך של המחשב
  if (view.lamps) {
    const y = view.lampY, w = .09, h = .05, len = 1.9, s = new T.Shape();
    s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w * .62, h); s.lineTo(-w * .62, h); s.closePath();
    const shade = new T.Mesh(new T.ExtrudeGeometry(s, { depth: len, bevelEnabled: false }), new T.MeshPhysicalMaterial({ color: "#1b1614", roughness: .3, clearcoat: .8, envMapIntensity: .9, side: T.DoubleSide })); shade.position.set(0, y, -len / 2); scene.add(shade);
    const u = new T.Mesh(new T.BoxGeometry(w * 2.02, .008, len + .01), new T.MeshBasicMaterial({ color: new T.Color(L.lamp).multiplyScalar(3) })); u.position.set(0, y - .003, 0); scene.add(u);
    [-.7, .7].forEach(z => { const r = new T.Mesh(new T.CylinderGeometry(.005, .005, 2, 8), brass); r.position.set(0, y + 1 + h, z); scene.add(r); });
  }

  // כדורים
  const ballG = new T.SphereGeometry(R, 48, 32), meshes = {};
  P.rack().forEach(b => {
    const key = b.id.startsWith("red") ? "red" : b.id;
    const m = new T.Mesh(ballG, new T.MeshPhysicalMaterial({ color: BALL_HEX[key], roughness: .16, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: key === "cue" ? .55 : key === "black" ? 1.15 : .85 }));
    m.castShadow = true; m.receiveShadow = true; m.position.set(b.x, R, b.z); scene.add(m); meshes[b.id] = m;
  });

  // מקל
  const cue = new T.Group(); {
    const part = (r1, r2, len, at, mat) => { const m = new T.Mesh(new T.CylinderGeometry(r1, r2, len, 24), mat); m.rotation.z = Math.PI / 2; m.position.x = -(at + len / 2); m.castShadow = true; cue.add(m); };
    const m = (color, rough) => new T.MeshPhysicalMaterial({ color, roughness: rough, clearcoat: .6, clearcoatRoughness: .2, envMapIntensity: .6 });
    part(.0075, .0078, .008, 0, m("#3f79a8", .95)); part(.0078, .008, .022, .008, m("#efe6d2", .4));
    part(.008, .0125, .82, .03, m("#c99a5c", .4)); part(.0125, .0135, .02, .85, brass); part(.0135, .0175, .42, .87, m("#24110b", .3));
  }
  scene.add(cue);

  // קו כוונה בנקודות גיר
  const dots = new T.InstancedMesh(new T.CircleGeometry(.0052, 12), new T.MeshBasicMaterial({ color: "#fff6e2", transparent: true, opacity: .8, depthWrite: false }), 70); dots.count = 0; dots.frustumCulled = false; scene.add(dots);
  const ghost = new T.Mesh(new T.TorusGeometry(R, .0022, 6, 48), new T.MeshBasicMaterial({ color: "#fff6e2", transparent: true, opacity: .75 })); ghost.rotation.x = Math.PI / 2; ghost.visible = false; scene.add(ghost);
  const o = new T.Object3D(); o.rotation.x = -Math.PI / 2;

  const white = new T.Color(L.lamp), rimBase = new T.Color(L.rim), hemiBase = L.hemi, tmp = new T.Color();
  return {
    renderer, meshes, cue,
    resize(w, h, dpr, win) {
      renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
      cam.projectionMatrix.makePerspective(win.l * .1, win.r * .1, win.t * .1, win.b * .1, .1, 30); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    },
    setCue(x, z, angle, pull, visible) {
      cue.visible = visible; if (!visible) return;
      const tilt = .15, back = R + .012 + pull;
      cue.rotation.set(0, -angle, 0); cue.rotateZ(-tilt);
      cue.position.set(x - Math.cos(angle) * back, R + .004 + Math.sin(tilt) * back * .55, z - Math.sin(angle) * back);
    },
    setAim(c, from, k) {
      if (!c) { dots.count = 0; ghost.visible = false; return; }
      const dx = c.x - from.x, dz = c.z - from.z, d = Math.hypot(dx, dz), n = Math.min(44, Math.floor((d - R * 2) / .034)); let q = 0;
      const put = (x, z, s) => { o.position.set(x, .002, z); o.scale.setScalar(s); o.updateMatrix(); dots.setMatrixAt(q++, o.matrix); };
      for (let i = 0; i < n; i++) { const t = (R * 1.6 + i * .034) / d; put(from.x + dx * t, from.z + dz * t, 1); }
      if (c.hit) { const hx = c.hit.x - c.x, hz = c.hit.z - c.z, l = Math.hypot(hx, hz); for (let i = 1; i <= 3 + k * 6; i++) put(c.hit.x + hx / l * (R + i * .034), c.hit.z + hz / l * (R + i * .034), 1 - i * .07); }
      dots.count = q; dots.instanceMatrix.needsUpdate = true; ghost.visible = true; ghost.position.set(c.x, R, c.z);
    },
    // k: 0 אור רגיל, 1 החדר בצבע הסניף
    tint(hex, k) {
      tmp.set(hex || L.lamp); const dark = hex === BALL_HEX.black; if (dark) tmp.set("#ffe9c8");
      spots.forEach((s, i) => { s.color.copy(white).lerp(tmp, k * (dark ? .2 : .34)); s.intensity = L.power * (1 - k * (dark ? .45 : .3)); });
      rims.forEach(r => { r.color.copy(rimBase).lerp(tmp, k); r.intensity = L.rimP * 5 + k * (dark ? 2 : 16); });
      hemi.color.copy(white).lerp(tmp, k); hemi.intensity = hemiBase + k * (dark ? 0 : .22);
    },
    render() { renderer.render(scene, cam); },
    dispose() { renderer.dispose(); }
  };
}
