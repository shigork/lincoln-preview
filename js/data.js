(function (root) {
  const week = (sunWed, thu, friSat) => [sunWed, sunWed, sunWed, sunWed, thu, friSat, friSat];
  const BOOKING = "https://booking.lincoln.co.il/";

  const branches = [
    { id: "tel-aviv", name: "תל אביב", ball: "black", ballName: "שחור", value: 7, tables: 40,
      address: "לינקולן 18", city: "תל אביב", phone: "03-561-1146",
      mix: { snooker: 17, pool: 23, star: 0 }, smallPhoto: true, photos: [["tlv-cups", "גביעים וצ'ייסרים על הבר בסניף תל אביב"], ["tlv-league", "ערב ליגת פול בסניף תל אביב"]],
      has: ["חדר VIP עם שני שולחנות", "קומת לאונג עם ספות ומסכים, פתוחה מ-2005", "בר, מטבח ולובי שקט ונפרד", "ליגת פול פעם בשבוע"],
      hours: week(["13:00", "03:30"], ["13:00", "04:30"], ["12:00", "04:30"]),
      line: "כאן הכול התחיל ב-1987. 23 שולחנות פול, 17 סנוקר וקומת לאונג." },
    { id: "jerusalem", name: "ירושלים", ball: "pink", ballName: "ורוד", value: 6, tables: 45,
      address: "יד חרוצים 22, תלפיות", city: "ירושלים", phone: "02-678-3277",
      mix: { snooker: 37, pool: 3, star: 5 }, photos: [["jerusalem-pro", "שולחנות מתחם ה-PRO בסניף ירושלים, זה אחר זה מתחת למנורה"], ["jerusalem-aisle", "אולם הסנוקר בסניף ירושלים"], ["jerusalem-hall", "מבט על השולחנות בסניף ירושלים"]],
      has: ["מתחם PRO בלי מוזיקה, עם שולחנות Star מחוממים 12 פיט", "שישה חדרי VIP, באחד מהם שני שולחנות", "מתחם עישון נפרד", "בר עם 15 מקומות ומטבח לאורך כל שעות הפעילות"],
      hours: week(["16:00", "03:30"], ["16:00", "04:00"], ["14:00", "04:00"]),
      line: "הסניף הגדול ברשת. שישה חדרי VIP, ומתחם PRO בלי מוזיקה למי שבא להתרכז." },
    { id: "rishon", name: "ראשון לציון", ball: "blue", ballName: "כחול", value: 5, tables: 41,
      address: "ז'בוטינסקי 65", city: "ראשון לציון", phone: "03-950-2210",
      mix: { snooker: 20, pool: 21, star: 0 }, smallPhoto: true, photos: [],
      has: ["מתחם מעשנים נפרד עם 10 שולחנות ומסך ענק", "אירועים עד 120 אורחים", "שני חדרי VIP", "בר עם 20 מקומות", "חניה חינם"],
      hours: week(["15:00", "03:30"], ["15:00", "04:30"], ["14:00", "04:30"]),
      line: "20 שולחנות סנוקר, 21 פול, ומתחם מעשנים נפרד עם מסך ענק." },
    { id: "raanana", name: "רעננה", ball: "brown", ballName: "חום", value: 4, tables: 44,
      address: "המלאכה 1, גג קניון רננים", city: "רעננה", phone: "09-746-7056",
      mix: { snooker: 42, pool: 2, star: 0 }, photos: [["raanana-bar", "הבר בסניף רעננה"], ["raanana-hall", "האולם המרכזי בסניף רעננה"], ["raanana-lobby", "הלובי בסניף רעננה"]],
      has: ["קומת אירועים עד 100 אורחים, עם מרפסת", "לובי נפרד עם שישה שולחנות, עד 40 אורחים", "חדרי VIP עד 10 אורחים", "בר עם 25 מקומות", "חניה חינם"],
      hours: week(["14:00", "03:00"], ["14:00", "04:00"], ["13:00", "04:00"]),
      line: "על הגג של קניון רננים, עם קומת אירועים, מרפסת וחניה חינם." },
    { id: "petah-tikva", name: "פתח תקווה", ball: "green", ballName: "ירוק", value: 3, tables: 42,
      address: "בן ציון גליס 30, B סנטר", city: "פתח תקווה", phone: "03-911-2330",
      mix: { snooker: 32, pool: 4, star: 6 }, smallPhoto: true, photos: [],
      has: ["מתחם PRO נפרד עם שישה שולחנות Star מחוממים 12 פיט", "צגים דיגיטליים לספירת נקודות", "בר, קוקטיילים ומטבח", "חניה חינם, 24 שעות ביממה"],
      hours: week(["16:00", "03:00"], ["16:00", "04:00"], ["14:00", "04:00"]),
      line: "הסניף החדש. שישה שולחנות Star מחוממים במתחם PRO עם ניקוד דיגיטלי." },
    { id: "holon", name: "חולון", ball: "yellow", ballName: "צהוב", value: 2, tables: 29,
      address: "הבנאי 14", city: "חולון", phone: "03-556-0113",
      mix: { snooker: 23, pool: 6, star: 0 }, smallPhoto: true, photos: [],
      has: ["ארבעה חדרי VIP מרווחים", "שולחנות 12 פיט למי שאוהב דיוק", "בר עם 15 מקומות", "מטבח לאורך כל שעות הפעילות"],
      hours: week(["15:30", "02:30"], ["15:30", "03:30"], ["13:00", "03:30"]),
      line: "הסניף השקט ברשת. ארבעה חדרי VIP ובר עם 15 מקומות." }
  ];
  const events = {
    phone: "054-774-4761", min: 20, noticeHours: 72, weekendExtra: 25, snack: 50,
    packages: [
      { id: "classic", name: "CLASSIC", price: 70, what: "שתייה קלה וחמה ללא הגבלה" },
      { id: "premium", name: "PREMIUM", price: 100, what: "שני משקאות אלכוהוליים לאורח: בירה, יין או צ'ייסר", adult: true },
      { id: "vip", name: "VIP", price: 180, what: "אלכוהול ללא הגבלה", adult: true }
    ],
    types: [["birthday", "יום הולדת"], ["company", "גיבוש או אירוע חברה"], ["bachelor", "רווקים או רווקות"], ["army", "מסיבת שחרור"], ["launch", "השקה"], ["kids", "ילדים ובני נוער"]]
  };
  const bookingUrl = b => b ? BOOKING + "?branch=" + encodeURIComponent("סניף " + b.name) : BOOKING;

  const api = { branches, events, bookingUrl, totalTables: branches.reduce((s, b) => s + b.tables, 0), founded: 1987 };
  if (typeof module !== "undefined") module.exports = api; else root.LINCOLN = api;
})(typeof window !== "undefined" ? window : globalThis);
