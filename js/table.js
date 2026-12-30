/* המכה הראשונה: מחבר בין הפיזיקה, הסצנה, הסמן והעמוד. */
(function () {
  "use strict";
  const P = LincolnPhysics, D = LINCOLN, $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const hero = $(".hero"); if (!hero) return;
  const stage = $(".hero__stage"), canvas = $(".hero__canvas"), poster = $(".hero__poster"), labels = $(".hero__labels");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches, q = new URLSearchParams(location.search);
  const byBall = Object.fromEntries(D.branches.map(b => [b.ball, b]));
  const AUTO = { angle: -1.624, speed: 4.6 };            // מכת הפתיחה: נבחרה מהסימולציה, מזיזה 11 כדורים ומכניסה כחול
  const V = window.LincolnView;                          // מצלמה ומיקום, משותף לתמונה הסטטית

  let S = null, balls = P.rack(), mode = "idle", angle = AUTO.angle, power = .8, pull = .04, misses = 0, touched = false;
  let raf = 0, last = 0, acc = 0, visible = true, tint = { hex: null, k: 0, to: 0 }, strike = null, potted = null, winner = null, drops = [], auto = false, dirty = true;
  const cueBall = () => balls.find(b => b.id === "cue"), say = t => ($(".hero__live").textContent = t);

  /* ---------- פריסה ---------- */
  function layout() {
    const w = V.apply(); if (S) { S.resize(w.w, w.h, dpr(), w.win); wake(); } placeLabels();
  }
  let slow = 1; const dpr = () => Math.min(devicePixelRatio || 1, 2) * slow;
  function placeLabels() {
    const taken = [], put = [];
    D.branches.forEach(b => {
      const el = labels.children[D.branches.indexOf(b)], ball = balls.find(x => x.id === b.ball);
      el.hidden = !ball.on; if (!ball.on) return;
      const c = V.project(ball.x, P.R, ball.z), rr = V.project(ball.x + P.R, P.R, ball.z).x - c.x, w = el.offsetWidth, h = el.offsetHeight;
      put.push({ el, c, rr, w, h });
    });
    balls.forEach(b => { if (b.on) { const c = V.project(b.x, P.R, b.z), r = (V.project(b.x + P.R, P.R, b.z).x - c.x); taken.push([c.x - r, c.y - r, c.x + r, c.y + r]); } });
    put.forEach(p => {
      const { c, rr, w, h } = p, opt = [[c.x - w / 2, c.y - rr - h - 2], [c.x + rr + 5, c.y - h / 2], [c.x - rr - 5 - w, c.y - h / 2], [c.x - w / 2, c.y + rr + 3], [c.x + rr, c.y - rr - h], [c.x - rr - w, c.y - rr - h]];
      const cost = ([x, y]) => taken.reduce((s, t) => s + Math.max(0, Math.min(x + w + 3, t[2]) - Math.max(x - 3, t[0])) * Math.max(0, Math.min(y + h, t[3]) - Math.max(y, t[1])), 0) + (x < 4 || x + w > innerWidth - 4 ? 1e4 : 0);
      const best = opt.reduce((m, o) => cost(o) < cost(m) - 1 ? o : m); taken.push([best[0], best[1], best[0] + w, best[1] + h]);
      p.el.style.transform = `translate(${best[0].toFixed(1)}px,${best[1].toFixed(1)}px)`;
    });
  }

  /* ---------- צליל, כבוי כברירת מחדל ---------- */
  let ac = null, sound = false;
  function click(type, v) {
    if (!sound || !ac) return; const t = ac.currentTime, g = ac.createGain(), k = Math.min(1, v / 3);
    if (type === "ball") { const o = ac.createOscillator(); o.type = "triangle"; o.frequency.setValueAtTime(2300 + Math.random() * 500, t); o.frequency.exponentialRampToValueAtTime(900, t + .03); g.gain.setValueAtTime(.32 * k + .02, t); g.gain.exponentialRampToValueAtTime(.0001, t + .06); o.connect(g); o.start(t); o.stop(t + .07); }
    else { const o = ac.createOscillator(); o.type = "sine"; const pot = type === "pot"; o.frequency.setValueAtTime(pot ? 190 : 120, t); o.frequency.exponentialRampToValueAtTime(pot ? 60 : 70, t + (pot ? .22 : .07)); g.gain.setValueAtTime(pot ? .5 : .22 * k, t); g.gain.exponentialRampToValueAtTime(.0001, t + (pot ? .3 : .09)); o.connect(g); o.start(t); o.stop(t + .32); }
    g.connect(ac.destination);
  }
  $(".sound").addEventListener("click", e => {
    sound = !sound; if (sound) { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); click("ball", 3); }
    e.currentTarget.setAttribute("aria-pressed", sound); $(".sound__t").textContent = sound ? "צליל פועל" : "צליל כבוי";
  });

  /* ---------- מכה ---------- */
  function shoot(a, speed, isAuto) {
    if (mode !== "idle" && mode !== "aim") return;
    auto = !!isAuto; potted = null; winner = null;
    if (!isAuto) { // עזרה עדינה, רחבה יותר אחרי החטאה
      const h = P.assist(balls, a, speed, misses ? .34 : .16, 90) || (misses ? P.assist(balls, a, P.VMAX * .82, .34, 90) : null); if (h) { a = h.angle; speed = h.speed; }
    }
    angle = a; mode = "strike"; strike = { t: 0, from: pull, speed }; hero.classList.add("is-rolling"); hero.classList.remove("is-aiming"); S.setAim(null); wake();
  }
  function onHit(type, a, b, v) {
    click(type, type === "pot" ? 3 : v); if (type !== "pot") return;
    drops.push({ id: a.id, p: b, x: a.x, z: a.z, t: 0 });
    if (P.isColour(a.id) && !winner) { winner = a.id; potted = performance.now(); setTint(a.id, auto ? .75 : 1); }
  }
  function settle() {
    mode = "idle"; hero.classList.remove("is-rolling");
    respot(); const w = winner && byBall[winner];
    if (auto) { setTint(null, 0); if (w) say(""); }
    else if (w) { misses = 0; if (!open) openBranch(w, true); }
    else { misses++; say("לא נכנס. נסו שוב, או בחרו סניף מהרשימה."); hint(misses > 1 ? "כמעט. אפשר גם פשוט לבחור כדור" : "כמעט. עוד מכה?"); }
    pull = .04; angle = suggest(); placeLabels(); wake();
  }
  // כמו בסנוקר: צבעוני שנכנס חוזר לנקודה שלו. גם הלבן חוזר.
  function respot() {
    balls.filter(b => !b.on && (P.isColour(b.id) || b.id === "cue")).forEach(b => {
      const s = P.SPOTS[b.id], free = (x, z) => balls.every(o => o === b || !o.on || Math.hypot(o.x - x, o.z - z) > 2 * P.R + .004);
      let [x, z] = s; for (let i = 1; !free(x, z) && i < 60; i++) { x = s[0] + (i % 3 - 1) * .075; z = s[1] + Math.floor(i / 3) * .03 * (s[1] > .5 ? 1 : -1) * (Math.abs(s[1]) > .8 ? -1 : 1); }
      b.x = x; b.z = z; b.vx = b.vz = 0; b.on = true; b.born = performance.now();
    });
    drops = drops.filter(d => d.id.startsWith("red"));
    if (balls.filter(b => b.id.startsWith("red") && b.on).length === 0) rerack();
  }
  function rerack() { balls = P.rack(); balls.forEach(b => (b.born = performance.now())); drops = []; }
  // המקל נח תמיד מול מכה שיש לה סיכוי
  function suggest() {
    const c = cueBall(), t0 = performance.now(); let first = null;
    const cand = balls.filter(b => b.on && P.isColour(b.id)).map(b => Math.atan2(b.z - c.z, b.x - c.x)).sort((a, b) => Math.abs(a + 1.57) - Math.abs(b + 1.57));
    for (const a of cand) { first = first ?? a; const h = P.assist(balls, a, P.VMAX * power, .07, 25); if (h) return h.angle; if (performance.now() - t0 > 60) break; }
    return first ?? AUTO.angle;
  }

  /* ---------- סניף ---------- */
  const panel = $(".branch"); let open = null, opener = null;
  function setTint(ball, k) {
    const hex = ball && getComputedStyle(document.documentElement).getPropertyValue("--ball-" + ball).trim(); if (ball) { tint.hex = SCENE_HEX[ball]; hero.style.setProperty("--room", ball === "black" ? "#cdbb9c" : hex); }
    tint.to = k; hero.style.setProperty("--room-k", ball === "black" ? k * .35 : k); wake();
  }
  let SCENE_HEX = {};
  function openBranch(b, fromShot) {
    if (open !== b) opener = fromShot ? $(".cue-btn") : document.activeElement;
    open = b; const st = LincolnHours.status(b), day = st.shiftDay;
    panel.dataset.ball = b.ball; $(".branch__n", panel).textContent = b.name; $(".branch__v", panel).textContent = b.value;
    $(".branch__tables b", panel).textContent = b.tables; $(".branch__state", panel).textContent = st.text; $(".branch__state", panel).dataset.open = st.open;
    $(".branch__line", panel).textContent = b.line; $(".branch__addr", panel).textContent = b.address + (b.address.includes(b.city) || b.id === "raanana" || b.id === "petah-tikva" ? "" : ", " + b.city);
    $(".branch__addr", panel).href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent("לינקולן ביליארד " + b.address + " " + b.city);
    $(".branch__tel", panel).textContent = b.phone; $(".branch__tel", panel).href = "tel:" + b.phone.replace(/-/g, "");
    $(".branch__hours", panel).textContent = `יום ${LincolnHours.DAYS[day]}: ${b.hours[day][0]}-${b.hours[day][1]}`;
    const go = $(".branch__go", panel); go.href = D.bookingUrl(b); go.dataset.branch = b.id; $(".branch__more", panel).href = "branches/" + b.id + ".html"; $("span", go).textContent = "להזמין שולחן ב" + b.name;
    panel.hidden = false; requestAnimationFrame(() => hero.classList.add("has-branch"));
    $$(".rack__b").forEach(x => x.setAttribute("aria-pressed", x.dataset.id === b.id)); setTint(b.ball, 1);
    $(".branch__n", panel).focus({ preventScroll: true }); say(`${fromShot ? "כדור " + b.ballName + " בפנים. " : ""}סניף ${b.name}, ${st.text}`);
  }
  function closeBranch() {
    if (!open) return; open = null; hero.classList.remove("has-branch"); setTint(null, 0); $$(".rack__b").forEach(x => x.setAttribute("aria-pressed", false));
    setTimeout(() => { if (!open) panel.hidden = true; }, reduced ? 0 : 260); if (opener && opener.isConnected && opener !== document.body) opener.focus({ preventScroll: true });
  }
  $(".branch__x").addEventListener("click", closeBranch);
  addEventListener("keydown", e => { if (e.key === "Escape" && !$("dialog[open]")) closeBranch(); });
  $$(".rack__b").forEach(b => b.addEventListener("click", () => { stopAuto(); open && open.id === b.dataset.id ? closeBranch() : openBranch(D.branches.find(x => x.id === b.dataset.id)); }));
  function states() { $$(".rack__b").forEach(el => { const s = LincolnHours.status(D.branches.find(x => x.id === el.dataset.id)), t = $(".rack__s", el); t.textContent = s.text; t.dataset.open = s.open; }); }
  states(); setInterval(states, 30000);

  /* ---------- כוונה: גרירה לאחור, כמו למשוך מקל ---------- */
  const hint = t => ($(".hero__hint").textContent = t);
  let drag = null; const stopAuto = () => { touched = true; };
  const nearCue = e => { const r = hero.getBoundingClientRect(), c = cueBall(), p = V.project(c.x, 0, c.z); return Math.hypot(e.clientX - r.left - p.x, e.clientY - r.top - p.y) < 64; };
  function hitBall(e) {
    const r = hero.getBoundingClientRect(); let best = null, bd = 1e9;
    balls.forEach(b => { if (!b.on || !P.isColour(b.id)) return; const p = V.project(b.x, P.R, b.z), rr = V.project(b.x + P.R, P.R, b.z).x - p.x, d = Math.hypot(e.clientX - r.left - p.x, e.clientY - r.top - p.y); if (d < Math.max(24, rr * 1.3) && d < bd) { bd = d; best = b; } });
    return best && byBall[best.id];
  }
  const start = e => { drag = { x: e.clientX, y: e.clientY, on: false }; };
  function move(e) {
    if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y, len = Math.hypot(dx, dy);
    if (!drag.on) { if (len < 7) return; if (mode !== "idle" || !S) return; drag.on = true; mode = "aim"; stopAuto(); if (open) closeBranch(); hero.classList.add("is-aiming"); }
    // וקטור הגרירה על מישור השולחן; המכה בכיוון ההפוך
    const c = cueBall(), a = V.project(c.x, 0, c.z), t = V.unproject(a.x + dx, a.y + dy);
    angle = Math.atan2(c.z - t.z, c.x - t.x); power = Math.min(1, Math.max(.12, (len - 7) / Math.min(170, innerHeight * .2))); pull = .03 + power * .2; aim(); wake();
  }
  function aim() { S.setAim(P.cast(balls, angle), cueBall(), power); $(".hero__power").style.setProperty("--p", power); }
  function end(e, cancel) {
    if (!drag) return; const d = drag; drag = null;
    if (d.on) { if (cancel || power < .16) { mode = "idle"; pull = .04; S.setAim(null); hero.classList.remove("is-aiming"); wake(); } else shoot(angle, P.VMAX * (.35 + .65 * power)); return; }
    if (!cancel && mode === "idle") { const b = hitBall(e); if (b) { stopAuto(); openBranch(b); } }
  }
  const pad = $(".hero__pad");
  pad.addEventListener("pointerdown", e => { if (e.pointerType === "touch" || e.button) return; e.preventDefault(); pad.setPointerCapture(e.pointerId); start(e); });
  pad.addEventListener("pointermove", e => {
    if (e.pointerType === "touch") return; if (drag) return move(e); pad.style.cursor = mode === "idle" && hitBall(e) ? "pointer" : "";
  });
  pad.addEventListener("pointerup", e => { if (e.pointerType !== "touch") end(e); }); pad.addEventListener("pointercancel", e => { if (e.pointerType !== "touch") end(e, true); });
  // במגע: משיכה למטה היא מכה (וכשהלבן בצד הרחוק, משיכה ממנו לכל כיוון). החלקה למעלה גוללת את העמוד כרגיל.
  let touch = null;
  pad.addEventListener("touchstart", e => { if (e.touches.length > 1) { if (drag) end(e.touches[0], true); touch = null; return; } const t = e.touches[0]; touch = { x: t.clientX, y: t.clientY, near: nearCue(t) && cueBall().z < .2, own: null }; start(t); }, { passive: true });
  pad.addEventListener("touchmove", e => {
    if (!touch) return; const t = e.touches[0], dx = t.clientX - touch.x, dy = t.clientY - touch.y;
    if (touch.own === null && Math.hypot(dx, dy) > 3) touch.own = !!S && mode === "idle" && !reduced && (touch.near || (scrollY < 40 && dy > -Math.abs(dx) * .5));
    if (touch.own) { if (e.cancelable) e.preventDefault(); move(t); } else if (touch.own === false) drag = null;
  }, { passive: false });
  pad.addEventListener("touchend", e => { if (touch) end(e.changedTouches[0]); touch = null; }); pad.addEventListener("touchcancel", e => { if (drag) end(e.changedTouches[0], true); touch = null; });

  // מקלדת ולחיצה: כפתור המכה
  const cb = $(".cue-btn");
  cb.addEventListener("click", () => { stopAuto(); if (!S || mode !== "idle") return; if (open) closeBranch(); power = Math.max(power, .5); shoot(angle, P.VMAX * (.35 + .65 * power)); });
  cb.addEventListener("keydown", e => {
    const k = { ArrowLeft: [-.02, 0], ArrowRight: [.02, 0], ArrowUp: [0, .08], ArrowDown: [0, -.08] }[e.key]; if (!k || mode !== "idle" || !S) return; e.preventDefault(); stopAuto();
    angle += k[0] * (e.shiftKey ? .25 : 1); power = Math.min(1, Math.max(.15, power + k[1])); pull = .03 + power * .2; aim(); hero.classList.add("is-aiming"); wake();
  });
  cb.addEventListener("blur", () => { if (S && mode === "idle") { S.setAim(null); hero.classList.remove("is-aiming"); pull = .04; wake(); } });

  /* ---------- לולאה: רצה רק כשמשהו זז ומופיע במסך ---------- */
  const ease = t => 1 - Math.pow(1 - t, 3), stats = (window.__lincolnFrames = []);
  function wake() { dirty = true; if (!raf && S && visible && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } }
  function frame(now) {
    raf = 0; const dt = last ? Math.min(.05, (now - last) / 1000) : 1 / 60; if (last && mode === "roll") stats.push(now - last); last = now; let busy = false;
    if (mode === "strike") {
      strike.t += dt / .085; const c = cueBall(); pull = strike.from * (1 - Math.min(1, strike.t) ** 2) - .012; busy = true;
      if (strike.t >= 1) { c.vx = Math.cos(angle) * strike.speed; c.vz = Math.sin(angle) * strike.speed; mode = "roll"; acc = 0; click("ball", 3); strike = null; }
    } else if (mode === "roll") {
      acc += dt; let alive = true; while (acc >= P.DT && alive) { alive = P.step(balls, onHit); acc -= P.DT; } busy = true;
      if (!auto && winner && !open && now - potted > 420) openBranch(byBall[winner], true);
      if (!alive) settle();
    }
    balls.forEach(b => {
      const m = S.meshes[b.id]; let s = 1; if (b.born) { const t = (now - b.born) / 240; if (t < 1) { s = ease(Math.max(0, t)); busy = true; } else b.born = 0; }
      const d = drops.find(x => x.id === b.id);
      if (d) { d.t = Math.min(1, d.t + dt / .22); const e = d.t; m.visible = e < 1; m.position.set(d.x + (d.p.x - d.x) * e, P.R - e * e * .16, d.z + (d.p.z - d.z) * e); m.scale.setScalar(1); if (e < 1) busy = true; }
      else { m.visible = b.on; m.scale.setScalar(s); m.position.set(b.x, P.R * s, b.z); }
    });
    if (Math.abs(tint.to - tint.k) > .002) { tint.k += (tint.to - tint.k) * Math.min(1, dt * 5.5); busy = true; } else tint.k = tint.to;
    S.tint(tint.hex, tint.k);
    const c = cueBall(); S.setCue(c.x, c.z, angle, pull, c.on && mode !== "roll");
    S.render(); dirty = false;
    // מכשיר איטי: מורידים רזולוציה פעם אחת במקום לגמגם
    if (stats.length === 40 && slow === 1 && stats.slice(5).reduce((a, b) => a + b, 0) / 35 > 21) { slow = .7; const w = V.apply(); S.resize(w.w, w.h, dpr(), w.win); }
    if (busy) raf = requestAnimationFrame(frame); else last = 0;
  }

  /* ---------- טעינה ---------- */
  labels.append(...D.branches.map(b => Object.assign(document.createElement("span"), { textContent: b.name })));
  layout(); document.fonts && document.fonts.ready.then(layout);
  let rt = 0; addEventListener("resize", () => { cancelAnimationFrame(rt); rt = requestAnimationFrame(layout); });
  document.addEventListener("visibilitychange", wake);
  new IntersectionObserver(e => { visible = e[0].isIntersecting; if (visible) wake(); else if (raf) { cancelAnimationFrame(raf); raf = 0; last = 0; } }, { threshold: .05 }).observe(stage);

  async function boot() {
    try {
      const m = await import("./scene.js"); SCENE_HEX = m.BALL_HEX;
      const w = V.apply(); S = m.createScene(canvas, V.view(), { mobile: innerWidth < 820, capture: q.has("capture") });
      S.resize(w.w, w.h, dpr(), w.win); frame(performance.now()); hero.classList.add("is-live");
      window.__lincoln = { get mode() { return mode; }, get balls() { return balls; }, get open() { return open && open.id; }, V, shoot: (a, v) => { stopAuto(); shoot(a, v); }, reset() { rerack(); wake(); } };
      if (q.has("capture")) { const p = V.POSTER[V.kind()], k = +q.get("capture") || 1000, W = Math.round((p.r - p.l) * k), h = Math.round((p.t - p.b) * k); window.__poster = () => { S.resize(W, h, 1, p); S.setCue(cueBall().x, cueBall().z, AUTO.angle, .04, true); S.render(); return canvas.toDataURL("image/png"); }; return; }
      if (reduced || q.has("still")) return;
      setTimeout(() => { if (!touched && mode === "idle" && !open && visible && !document.hidden && scrollY < 80) shoot(AUTO.angle, AUTO.speed, true); }, 1500);
    } catch (e) { hero.classList.add("no-3d"); console.info("השולחן נשאר כתמונה:", e.message); }
  }
  // reduced motion: נשארים עם התמונה הסטטית. הכדורים והכפתורים עובדים.
  if (reduced && !q.has("capture")) hero.classList.add("no-3d");
  else if (document.readyState === "complete") setTimeout(boot, 60); else addEventListener("load", () => setTimeout(boot, 60));
})();
