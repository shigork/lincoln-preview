/* המלצת סניף והערכת מחיר לאירוע. כל הכללים מהעובדות באתר שלהם. */
(function (root) {
  const D = typeof module !== "undefined" ? require("./data.js") : root.LINCOLN;
  function plan({ type, guests, pack, weekend, snack }) {
    const E = D.events, kids = type === "kids", p = E.packages.find(x => x.id === (kids ? "classic" : pack)) || E.packages[0];
    const per = p.price + (weekend ? E.weekendExtra : 0) + (snack ? E.snack : 0), out = { guests, pack: p, per, total: per * guests, tables: Math.ceil(guests / 5), kids };
    if (guests < E.min) return { ...out, small: true, branches: ["raanana", "jerusalem", "holon"], why: "אירוע מתחיל מ-20 אורחים. לקבוצה קטנה יותר מתקשרים לסניף ושומרים שולחנות, או שואלים על חדר VIP." };
    if (guests <= 40) return { ...out, branches: kids ? ["raanana"] : ["raanana", "rishon"], why: "ברעננה יש לובי נפרד לעד 40 אורחים, עם שישה שולחנות משלו." };
    if (guests <= 100) return { ...out, branches: kids ? ["raanana"] : ["raanana", "rishon"], why: "ברעננה יש קומת אירועים פרטית לעד 100 אורחים, עם מרפסת." };
    // המתחם בראשון הוא מתחם מעשנים, מגיל 18 בכל שעה: לא לילדים
    if (guests <= 120 && !kids) return { ...out, branches: ["rishon"], why: "מתחם המעשנים הנפרד בראשון לציון מארח עד 120 אורחים, עם מסך ענק ובר. הכניסה אליו מגיל 18." };
    return { ...out, big: true, branches: [], why: "לכמות כזאת צריך לתכנן יחד. דברו עם צוות האירועים." };
  }
  if (typeof module !== "undefined") module.exports = { plan }; else root.LincolnEvents = { plan };
})(typeof window !== "undefined" ? window : globalThis);
