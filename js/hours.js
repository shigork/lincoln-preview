/* "פתוח עכשיו" לפי שעון ישראל. משמרת שייכת ליום שבו נפתחה, גם אחרי חצות. */
(function (root) {
  const DAYS = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];
  const toMin = t => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
  const fmt = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Jerusalem", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

  function israelNow(date) {
    const p = {}; fmt.formatToParts(date || new Date()).forEach(x => (p[x.type] = x.value));
    return { day: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday), min: +p.hour * 60 + +p.minute };
  }

  function status(branch, date) {
    const { day, min } = israelNow(date), prev = (day + 6) % 7;
    const [yo, yc] = branch.hours[prev].map(toMin);
    if (yc <= yo && min < yc) return { open: true, shiftDay: prev, text: "פתוח עד " + branch.hours[prev][1] };
    const [o, c] = branch.hours[day].map(toMin);
    if (min >= o && (c <= o || min < c)) return { open: true, shiftDay: day, text: "פתוח עד " + branch.hours[day][1] };
    if (min < o) return { open: false, shiftDay: day, text: "נפתח ב-" + branch.hours[day][0] };
    const next = (day + 1) % 7;
    return { open: false, shiftDay: next, text: "נפתח מחר ב-" + branch.hours[next][0] };
  }

  const hhmm = m => String(Math.floor(m / 60) % 24).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");

  /* שבעת הערבים הקרובים, עם שעות התחלה כל חצי שעה ועד שעה לפני הסגירה.
     אחרי חצות, כשהסניף עוד פתוח, הערב הראשון הוא המשמרת שהתחילה אתמול. */
  function evenings(branch, date) {
    const now = israelNow(date), base = date ? new Date(date) : new Date(), prev = (now.day + 6) % 7;
    const [po, pc] = branch.hours[prev].map(toMin), late = pc <= po && now.min < pc, out = [];
    for (let i = late ? -1 : 0; out.length < 7 && i < 9; i++) {
      const day = (now.day + i + 7) % 7, [o, c0] = branch.hours[day].map(toMin), c = c0 <= o ? c0 + 1440 : c0, cur = now.min - i * 1440, slots = [];
      for (let m = o; m <= c - 60; m += 30) if (m > cur) slots.push({ time: hhmm(m), min: m, adult: m >= 21 * 60 });
      if (!slots.length) continue;
      const d = new Date(base.getTime() + i * 864e5), dm = new Intl.DateTimeFormat("he-IL", { timeZone: "Asia/Jerusalem", day: "numeric", month: "numeric" }).format(d);
      out.push({ key: i, day, dm, label: i <= 0 && (late ? i === -1 : i === 0) ? "הערב" : i === 1 ? "מחר" : "יום " + DAYS[day], slots });
    }
    return out;
  }

  const api = { status, israelNow, evenings, toMin, hhmm, DAYS };
  if (typeof module !== "undefined") module.exports = api; else root.LincolnHours = api;
})(typeof window !== "undefined" ? window : globalThis);
