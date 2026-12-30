/* כל מה שמחוץ לשולחן: מוצא שולחן, ציר הלילה, פול/סנוקר, מתכנן אירועים, טפסים. */
(function () {
  "use strict";
  const D = LINCOLN, H = LincolnHours, $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const branch = id => D.branches.find(b => b.id === id), root = document.body.dataset.root || "";

  /* ---------- תפריט ---------- */
  const nav = $(".nav"); if (nav) {
    addEventListener("click", e => { if (nav.open && !nav.contains(e.target)) nav.open = false; else if (e.target.closest(".nav a")) nav.open = false; });
    addEventListener("keydown", e => { if (e.key === "Escape" && nav.open) { nav.open = false; $("summary", nav).focus(); } });
  }

  /* ---------- מוצא שולחן ---------- */
  const dlg = document.createElement("dialog"); dlg.className = "finder"; dlg.setAttribute("aria-labelledby", "finder-h");
  dlg.innerHTML = `<form method="dialog"><header><h2 id="finder-h">להזמין שולחן</h2><button class="finder__x" type="button">סגירה</button></header><div class="finder__body">
    <fieldset class="f-branch"><legend>איפה?</legend><div>${D.branches.map(b => `<label data-ball="${b.ball}"><input type="radio" name="b" value="${b.id}"><span class="ball" aria-hidden="true"><i>${b.value}</i></span><span>${b.name}</span></label>`).join("")}</div></fieldset>
    <fieldset class="f-game"><legend>מה משחקים?</legend><div><label class="pick"><input type="radio" name="g" value="סנוקר" checked><span>סנוקר</span></label><label class="pick"><input type="radio" name="g" value="פול"><span>פול</span></label></div></fieldset>
    <fieldset class="f-day"><legend>מתי?</legend><p class="f-first">קודם בחרו סניף, השעות תלויות בו.</p><div class="f-days"></div><label class="f-time"><span>שעת התחלה</span><select name="t"></select></label><p class="f-18" hidden>בשעה הזאת הכניסה מגיל 18, עם תעודה מזהה פיזית.</p></fieldset>
    <fieldset class="f-n"><legend>כמה תהיו?</legend><div><button type="button" data-d="-1" aria-label="פחות אנשים"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12"/></svg></button><output aria-live="polite">2</output><button type="button" data-d="1" aria-label="עוד אנשים"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12M10 4v12"/></svg></button></div><p class="f-ev" hidden>20 ומעלה זה כבר אירוע. <a href="${root}events.html">לתכנון אירוע</a></p></fieldset>
    </div><footer><p class="finder__sum" aria-live="polite"></p><a class="cta finder__go">להמשיך להזמנה</a><p class="finder__note"></p></footer></form>`;
  document.body.append(dlg);
  const F = { n: 2, day: 0, evs: [] }, f = $("form", dlg);
  function days() {
    const b = branch(f.b.value) || D.branches[0], old = F.evs[F.day], oldT = f.t.value; F.evs = H.evenings(b); F.day = Math.max(0, F.evs.findIndex(e => old && e.key === old.key));
    $(".f-days", dlg).innerHTML = F.evs.map((e, i) => `<label class="pick"><input type="radio" name="d" value="${i}" ${i === F.day ? "checked" : ""}><span>${e.label}<small>${e.dm}</small></span></label>`).join(""); times(oldT);
  }
  function times(keep) {
    const s = F.evs[F.day].slots, pref = s.find(x => x.time === keep) || s.find(x => x.min >= 1200) || s[0];
    f.t.innerHTML = s.map(x => `<option ${x === pref ? "selected" : ""}>${x.time}</option>`).join(""); sum();
  }
  function sum() {
    const b = branch(f.b.value), e = F.evs[F.day], s = e.slots[f.t.selectedIndex], go = $(".finder__go", dlg);
    $(".f-day", dlg).disabled = !b; $(".f-first", dlg).hidden = !!b; $(".f-18", dlg).hidden = !b || !s.adult; $(".f-ev", dlg).hidden = F.n < D.events.min; $("output", dlg).textContent = F.n;
    $(".finder__sum", dlg).textContent = b ? `${b.name}, ${f.g.value}, ${e.label} ב-${s.time}, ${F.n === 1 ? "אדם אחד" : F.n + " אנשים"}` : "בחרו סניף כדי להמשיך";
    go.href = D.bookingUrl(b); go.toggleAttribute("aria-disabled", !b);
    $(".finder__note", dlg).textContent = b ? "עוברים למערכת ההזמנות של לינקולן. הסניף כבר יהיה מסומן, ואת שאר הפרטים בוחרים שם." : "";
    if (b) dlg.dataset.ball = b.ball; else delete dlg.dataset.ball;
  }
  f.addEventListener("change", e => { if (e.target.name === "b") days(); else if (e.target.name === "d") { F.day = +e.target.value; times(f.t.value); } else sum(); });
  $$(".f-n button", dlg).forEach(b => b.addEventListener("click", () => { F.n = Math.min(20, Math.max(1, F.n + +b.dataset.d)); sum(); }));
  $(".finder__go", dlg).addEventListener("click", e => { if (!branch(f.b.value)) { e.preventDefault(); $("input[name=b]", dlg).focus(); } });
  $(".finder__x", dlg).addEventListener("click", () => dlg.close()); f.addEventListener("submit", e => e.preventDefault());
  dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
  function openFinder(o) {
    if (o.branch) f.b.value = o.branch; if (o.game) f.g.value = o.game; days(); dlg.showModal(); $(".finder__body", dlg).scrollTop = 0;
    const c = $("input[name=b]:checked", dlg) || $("input[name=b]", dlg); c.focus();
  }
  addEventListener("click", e => { const a = e.target.closest("[data-book]"); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); openFinder({ branch: a.dataset.branch || document.body.dataset.branch, game: a.dataset.game }); });

  // הכפתור הקבוע מופיע רק כשאין כפתור הזמנה אחר על המסך
  const bar = $(".book-bar"), seen = new Set();
  if (bar) { const io = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)); const hide = seen.size > 0; bar.classList.toggle("is-on", !hide); bar.inert = hide; }); $$("main .cta[data-book], .foot").forEach(c => io.observe(c)); }

  /* ---------- ציר הלילה ---------- */
  const night = $(".night"), T0 = 720, T1 = 1740;
  function paint() {
    const now = H.israelNow(), m = now.min < 360 ? now.min + 1440 : now.min, day = now.min < 360 ? (now.day + 6) % 7 : now.day;
    $$("[data-state]").forEach(el => { const s = H.status(branch(el.dataset.state)); el.textContent = s.text; el.dataset.open = s.open; });
    $$("[data-hours-day]").forEach(el => el.toggleAttribute("aria-current", +el.dataset.hoursDay === day));
    if (!night) return;
    const pc = x => (Math.min(T1, Math.max(T0, x)) - T0) / (T1 - T0) * 100;
    D.branches.forEach(b => { const r = $(`[data-row="${b.id}"]`, night), [o, c] = b.hours[day].map(H.toMin), e = c <= o ? c + 1440 : c, bar = $(".night__bar", r); bar.style.insetInlineStart = pc(o) + "%"; bar.style.width = pc(e) - pc(o) + "%"; $(".night__o", r).textContent = b.hours[day][0]; $(".night__c", r).textContent = b.hours[day][1]; r.classList.toggle("is-open", H.status(b).open); });
    const on = m >= T0 && m <= T1, l = $(".night__now", night); l.hidden = !on; night.classList.toggle("has-now", on); if (on) { night.style.setProperty("--now", pc(m) + "%"); l.style.insetInlineStart = pc(m) + "%"; l.dataset.edge = pc(m) > 85 ? "end" : pc(m) < 12 ? "start" : ""; $("span", l).textContent = H.hhmm(now.min); }
    const n = D.branches.filter(b => H.status(b).open).length; $(".night__h", night).textContent = n === 6 ? "כל הסניפים פתוחים עכשיו" : n ? (n === 1 ? "סניף אחד פתוח עכשיו" : n + " סניפים פתוחים עכשיו") : "עכשיו סגור, הערב פתוח";
    $(".night__day", night).textContent = (now.min < 360 ? "הלילה של יום " : "יום ") + H.DAYS[day];
  }
  paint(); setInterval(paint, 30000);

  /* ---------- פול או סנוקר ---------- */
  const game = $(".game"); if (game) $$("input", game).forEach(i => i.addEventListener("change", () => { game.dataset.game = i.value; }));

  /* ---------- אירועים ---------- */
  const pl = $(".plan"); if (pl) {
    const P = $("form", pl), out = $(".plan__out", pl), nf = new Intl.NumberFormat("he-IL");
    const draw = () => {
      const guests = +P.guests.value, r = LincolnEvents.plan({ type: P.type.value, guests, pack: P.pack.value, weekend: P.weekend.checked, snack: P.snack.checked });
      $(".plan__n", pl).textContent = guests; P.guests.style.setProperty("--v", (guests - 10) / 140 * 100 + "%"); P.guests.setAttribute("aria-valuetext", guests + " אורחים");
      $$("[name=pack]", P).forEach(x => { x.disabled = r.kids && x.value !== "classic"; }); if (r.kids && P.pack.value !== "classic") P.pack.value = "classic";
      const b = r.branches.map(branch); out.dataset.ball = b[0] ? b[0].ball : "";
      $(".plan__where", pl).innerHTML = r.small ? "שומרים שולחנות" : r.big ? "בואו נדבר" : `<span class="ball ball--xl" aria-hidden="true"><i>${b[0].value}</i></span>${b[0].name}`;
      $(".plan__why", pl).textContent = r.why + (r.kids ? " ילדים מגיל 10, ומסיימים לפני 21:00." : "");
      $(".plan__sum", pl).hidden = r.small || r.big; $(".plan__total", pl).textContent = nf.format(r.total) + " ש\"ח";
      $(".plan__calc", pl).textContent = `${guests} אורחים, ${r.per} ש"ח לאורח, ${r.tables} שולחנות לשעתיים`;
      $(".plan__also", pl).innerHTML = b.length > (r.small ? 0 : 1) ? (r.small ? "חדרי VIP יש למשל ב" : "מתאים גם: ") + b.slice(r.small ? 0 : 1).map(x => `<a href="${root}branches/${x.id}.html">${x.name}</a>`).join(", ") : "";
    };
    P.addEventListener("input", draw); P.addEventListener("submit", e => e.preventDefault()); draw();
  }

  /* ---------- טפסים: בהדגמה לא נשלח כלום ---------- */
  $$("form[data-lead]").forEach(fm => { fm.noValidate = true;
    const err = (i, t) => { const e = $("#" + i.id + "-e"); e.textContent = t; i.setAttribute("aria-invalid", !!t); return !t; };
    const check = i => i.name === "phone" ? err(i, /^0\d{8,9}$/.test(i.value.replace(/[\s-]/g, "")) ? "" : "צריך מספר טלפון ישראלי, למשל 050-1234567") : i.required ? err(i, i.value.trim() ? "" : i.dataset.miss) : true;
    fm.addEventListener("focusout", e => { if (e.target.getAttribute("aria-invalid") === "true") check(e.target); });
    fm.addEventListener("submit", e => { e.preventDefault(); const bad = $$("input", fm).filter(i => !check(i)); if (bad[0]) return bad[0].focus(); const d = $(".lead__done", fm); d.hidden = false; d.focus(); $("button", fm).hidden = true; });
  });
})();
